import { setStorage } from '../shared/storage';
import { DEFAULT_SETTINGS, type Settings } from '../shared/types';
async function navigationState() {
  const [local, session] = await Promise.all([chrome.storage.local.get('settings'), chrome.storage.session.get('mru')]);
  return { settings: { ...DEFAULT_SETTINGS, ...(local.settings as Partial<Settings> | undefined) }, mru: Array.isArray(session.mru) ? session.mru.filter((id): id is number => Number.isSafeInteger(id)) : [] };
}

export const isDashboardTab = (tab: chrome.tabs.Tab) => tab.url?.split(/[?#]/)[0] === chrome.runtime.getURL('dashboard.html');

/** Navigation is independent of optional analytics and the machine's idle state. */
export async function trackTab(tabId: number) {
  const [tab, win, data] = await Promise.all([
    chrome.tabs.get(tabId).catch(() => null), chrome.windows.getLastFocused().catch(() => null), navigationState(),
  ]);
  if (!tab || tab.incognito || isDashboardTab(tab) || (win?.id !== undefined && tab.windowId !== win.id)) return;
  const mru = [tabId, ...data.mru.filter(id => id !== tabId)].slice(0, data.settings.maxHistorySize);
  if (mru.length !== data.mru.length || mru.some((id, i) => id !== data.mru[i])) await setStorage({ mru });
}
export async function trackFocusedWindow(windowId?: number) {
  const tabs = await chrome.tabs.query(windowId === undefined ? { active: true, lastFocusedWindow: true } : { active: true, windowId });
  if (tabs[0]?.id !== undefined) await trackTab(tabs[0].id);
}
export async function reconcileNavigation() {
  const [data, tabs] = await Promise.all([navigationState(), chrome.tabs.query({})]);
  const valid = tabs.filter(tab => tab.id !== undefined && !tab.incognito && !isDashboardTab(tab));
  const ids = new Set(valid.map(tab => tab.id!));
  let mru = data.mru.filter(id => ids.has(id));
  // Chrome 121+ exposes real last-accessed timestamps; never invent an order from tab position.
  if (!mru.length) mru = valid.filter(tab => typeof tab.lastAccessed === 'number').sort((a, b) => b.lastAccessed! - a.lastAccessed!).map(tab => tab.id!);
  await setStorage({ mru: mru.slice(0, data.settings.maxHistorySize) });
  await trackFocusedWindow();
}
