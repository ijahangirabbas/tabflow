import { getDomainFromUrl, getStorage, getTodayDateString, setStorage, pruneOldAnalytics } from '../shared/storage';
import type { DailyStats } from '../shared/types';

const emptyDay = (): DailyStats => ({ switches: 0, focusedTime: 0, openedCount: 0, closedCount: 0, peakTabs: 0, uniqueDomainsCount: 0 });
type Focus = { id: number; url: string; title: string; since: number };

export async function commitFocus() {
  const { focus } = await chrome.storage.session.get('focus') as { focus?: Focus };
  if (!focus) return;
  const now = Date.now();
  await chrome.storage.session.set({ focus: { ...focus, since: now } });
  const data = await getStorage();
  if (!data.settings.analyticsEnabled || !/^https?:/.test(focus.url)) return;
  // Checkpoint each minute. Bound gaps after browser suspension to avoid counting sleep.
  let start = Math.max(focus.since, now - 90_000);
  const domain = getDomainFromUrl(focus.url);
  const days = data.analyticsDays || {};
  while (start < now) {
    const date = getTodayDateString(new Date(start));
    const midnight = new Date(start); midnight.setHours(24, 0, 0, 0);
    const end = Math.min(now, midnight.getTime());
    const duration = end - start;
    const day = days[date] ||= { tabs: {}, domains: {} };
    const page = day.tabs[focus.url] ||= { url: focus.url, title: focus.title, favIconUrl: '', duration: 0, switches: 0 };
    page.duration += duration;
    const site = day.domains[domain] ||= { domain, duration: 0 }; site.duration += duration;
    const stats = data.dailyHistory[date] ||= emptyDay();
    stats.focusedTime += duration; stats.uniqueDomainsCount = Object.keys(day.domains).length;
    start = end;
  }
  await setStorage({ analyticsDays: days, dailyHistory: data.dailyHistory });
  await pruneOldAnalytics(data.settings.retentionDays);
}
export async function refreshFocus(countSwitch = false) {
  await commitFocus();
  const data = await getStorage();
  if (!data.settings.analyticsEnabled) {
    await chrome.storage.session.remove(['focus', 'lastActiveTabId', 'sessionStartTime']);
    return;
  }
  const [win, idle] = await Promise.all([chrome.windows.getLastFocused(), chrome.idle.queryState(60)]);
  const tabs = win.id === undefined ? [] : await chrome.tabs.query({ active: true, windowId: win.id });
  const tab = tabs[0];
  if (!win.focused || idle !== 'active' || !tab?.id || tab.incognito) {
    await chrome.storage.session.remove(['focus', 'lastActiveTabId', 'sessionStartTime']); return;
  }
  const previous = data.lastActiveTabId;
  if (countSwitch && previous && previous !== tab.id && data.settings.analyticsEnabled) {
    const day = data.dailyHistory[getTodayDateString()] ||= emptyDay(); day.switches++;
    const previousTab = await chrome.tabs.get(previous).catch(() => null);
    if (previousTab?.url && tab.url && /^https?:/.test(previousTab.url) && /^https?:/.test(tab.url)) {
      data.timeline.unshift({ timestamp: Date.now(), fromDomain: getDomainFromUrl(previousTab.url), fromTitle: previousTab.title || '', toDomain: getDomainFromUrl(tab.url), toTitle: tab.title || '' });
    }
    await setStorage({ dailyHistory: data.dailyHistory, timeline: data.timeline.slice(0, 100) });
  }
  await setStorage({ lastActiveTabId: tab.id, sessionStartTime: Date.now() });
  // Keep only origin and pathname; never store query strings, fragments or credentials in analytics.
  const url = tab.url && /^https?:/.test(tab.url) ? new URL(tab.url) : null;
  await chrome.storage.session.set({ focus: { id: tab.id, url: url ? url.origin + url.pathname : '', title: tab.title || 'Untitled', since: Date.now() } });
}
export async function updateCounts(opened = 0, closed = 0) {
  const data = await getStorage(); if (!data.settings.analyticsEnabled) return;
  const tabs = await chrome.tabs.query({});
  const day = data.dailyHistory[getTodayDateString()] ||= emptyDay();
  day.openedCount += opened; day.closedCount += closed;
  day.peakTabs = Math.max(day.peakTabs, tabs.filter(t => !t.incognito).length);
  await setStorage({ dailyHistory: data.dailyHistory });
}
