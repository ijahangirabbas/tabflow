import { captureTabs, takeSnapshot } from './service';
import { safeUrl, type ClosedEntry } from './model';
export async function closeDuplicates(value: any) {
  if (!Array.isArray(value?.tabs) || !value.tabs.length || value.tabs.length > 200) throw new Error('Select up to 200 duplicate tabs.');
  const all = await chrome.tabs.query({});
  const requested = new Map<number, string>();
  for (const item of value.tabs) {
    if (!Number.isSafeInteger(item?.id) || !safeUrl(item?.url)) throw new Error('Invalid tab selection.');
    requested.set(item.id, item.url);
  }
  const safe = all.filter(tab => requested.get(tab.id!) === tab.url && !tab.incognito && !tab.pinned && !tab.audible && !tab.active && all.some(other => other.id !== tab.id && other.url === tab.url && !requested.has(other.id!)));
  if (!safe.length) throw new Error('No selected duplicates can be closed safely. Refresh the list; active, pinned and audio tabs are protected.');
  // Snapshot must succeed before closing anything. Never silently skip the recovery copy.
  await takeSnapshot('cleanup');
  let closed = 0;
  for (const tab of safe) {
    const latest = await chrome.tabs.get(tab.id!).catch(() => null);
    if (!latest || latest.url !== tab.url || latest.pinned || latest.audible || latest.active || latest.incognito) continue;
    // tabs.query({url}) interprets Chrome match patterns, not literal addresses.
    const survivors = await chrome.tabs.query({});
    if (!survivors.some(other => other.url === tab.url && other.id !== tab.id && !requested.has(other.id!) && !other.incognito)) continue;
    try { await chrome.tabs.remove(tab.id!); closed++; } catch { /* A tab can disappear after review. */ }
  }
  return { closed, skipped: requested.size - closed };
}
async function hasSessions() { return chrome.permissions.contains({ permissions: ['sessions'] }); }
export async function recentlyClosed() {
  if (!await hasSessions()) return { granted: false, entries: [] };
  const sessions = await chrome.sessions.getRecentlyClosed({ maxResults: 25 });
  const entries: ClosedEntry[] = sessions.flatMap(session => {
    const source = session.window?.tabs || (session.tab ? [session.tab] : []);
    if (session.window?.incognito || source.length > 200 || source.some(tab => tab.incognito || !safeUrl(tab.url))) return [];
    const tabs = source.filter(tab => safeUrl(tab.url)).map(tab => ({ url: safeUrl(tab.url)!, title: tab.title || 'Untitled', pinned: !!tab.pinned, window: 0 }));
    const id = session.window?.sessionId || session.tab?.sessionId;
    if (!id || !tabs.length) return [];
    return [{ id, title: session.window ? `${tabs.length} tabs in a closed window` : tabs[0].title, tabs, closedAt: session.lastModified * 1000, isWindow: !!session.window }];
  });
  return { granted: true, entries };
}
export async function restoreClosed(value: any) {
  const { entries } = await recentlyClosed();
  if (typeof value?.id !== 'string' || !entries.some(entry => entry.id === value.id)) throw new Error('This session is no longer available. Refresh the list.');
  await chrome.sessions.restore(value.id); return { success: true };
}
// Keep snapshot capture separate from optional Chrome session history.
export { captureTabs };
