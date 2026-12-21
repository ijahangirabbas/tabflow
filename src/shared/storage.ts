import { DEFAULT_SETTINGS, type StorageData, type Settings } from './types';

export function getDomainFromUrl(value: string): string {
  try { const url = new URL(value); return /^https?:$/.test(url.protocol) ? url.hostname.replace(/^www\./, '') : 'browser-internal'; }
  catch { return 'unknown'; }
}
export function getTodayDateString(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export async function getStorage(): Promise<StorageData> {
  const [raw, rawSession] = await Promise.all([chrome.storage.local.get(['settings', 'dailyHistory', 'tabsAnalytics', 'domainsAnalytics', 'switchPairs', 'timeline', 'analyticsDays']), chrome.storage.session.get(['mru', 'lastActiveTabId', 'sessionStartTime'])]);
  const data = raw as Partial<StorageData>;
  const session = rawSession as Partial<StorageData>;
  return {
    mru: session.mru || [], settings: { ...DEFAULT_SETTINGS, ...data.settings },
    dailyHistory: data.dailyHistory || {}, tabsAnalytics: data.tabsAnalytics || {},
    domainsAnalytics: data.domainsAnalytics || {}, switchPairs: data.switchPairs || {}, timeline: data.timeline || [],
    analyticsDays: data.analyticsDays || {}, ...session,
  };
}
export async function setStorage(data: Partial<StorageData>): Promise<void> {
  const { mru: _mru, lastActiveTabId: _lastActiveTabId, sessionStartTime: _sessionStartTime, ...persistent } = data;
  if (Object.keys(persistent).length) await chrome.storage.local.set(persistent);
  const session: Record<string, unknown> = {};
  for (const key of ['mru', 'lastActiveTabId', 'sessionStartTime'] as const) {
    if (key in data) session[key] = data[key] ?? null;
  }
  if (Object.keys(session).length) await chrome.storage.session.set(session);
}
export async function getSettings(): Promise<Settings> { return (await getStorage()).settings; }
export async function saveSettings(settings: Settings): Promise<void> { await setStorage({ settings }); }
export async function clearAllData(): Promise<void> {
  await chrome.runtime.sendMessage({ action: 'clearAllData' });
}
export function validateSettings(value: unknown): Settings {
  if (!value || typeof value !== 'object') throw new Error('Invalid settings');
  const s = value as Settings;
  if (!Number.isInteger(s.maxHistorySize) || s.maxHistorySize < 10 || s.maxHistorySize > 500 ||
      !Number.isInteger(s.retentionDays) || s.retentionDays < 1 || s.retentionDays > 90 ||
      typeof s.analyticsEnabled !== 'boolean' || !['system', 'light', 'dark'].includes(s.theme)) throw new Error('Invalid settings');
  return { maxHistorySize: s.maxHistorySize, retentionDays: s.retentionDays, analyticsEnabled: s.analyticsEnabled, theme: s.theme };
}
export async function pruneOldAnalytics(retentionDays: number): Promise<void> {
  const data = await getStorage();
  const cutoff = new Date(); cutoff.setHours(0, 0, 0, 0); cutoff.setDate(cutoff.getDate() - retentionDays + 1);
  const dateKey = getTodayDateString(cutoff);
  const dailyHistory = Object.fromEntries(Object.entries(data.dailyHistory).filter(([date]) => date >= dateKey));
  const analyticsDays = Object.fromEntries(Object.entries(data.analyticsDays || {}).filter(([date]) => date >= dateKey));
  const tabsAnalytics: StorageData['tabsAnalytics'] = {};
  const domainsAnalytics: StorageData['domainsAnalytics'] = {};
  for (const day of Object.values(analyticsDays)) {
    for (const [key, tab] of Object.entries(day.tabs)) {
      const existing = tabsAnalytics[key];
      tabsAnalytics[key] = { ...tab, duration: (existing?.duration || 0) + tab.duration, switches: (existing?.switches || 0) + tab.switches };
    }
    for (const [key, domain] of Object.entries(day.domains)) domainsAnalytics[key] = { ...domain, duration: (domainsAnalytics[key]?.duration || 0) + domain.duration };
  }
  await setStorage({ dailyHistory, analyticsDays, tabsAnalytics, domainsAnalytics, switchPairs: {}, timeline: data.timeline.filter(e => e.timestamp >= cutoff.getTime()).slice(0, 100) });
}
