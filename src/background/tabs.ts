import type { TabItem } from '../shared/types';
import { getStorage } from '../shared/storage';
import { isDashboardTab } from './navigation';

/** All entry points reuse an existing dashboard instead of accumulating tabs. */
export async function openDashboard(section?: string): Promise<void> {
  const tabs = await chrome.tabs.query({});
  const existing = tabs.find(tab => !tab.incognito && tab.active && isDashboardTab(tab)) || tabs.find(tab => !tab.incognito && isDashboardTab(tab));
  if (section !== undefined && !['workspaces', 'recovery', 'search', 'recent', 'duplicates', 'closed', 'insights', 'shortcuts', 'settings'].includes(section)) throw new Error('Invalid dashboard section');
  if (existing?.id !== undefined) {
    await chrome.tabs.update(existing.id, { active: true, ...(section ? { url: chrome.runtime.getURL(`dashboard.html#${section}`) } : {}) });
    await chrome.windows.update(existing.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url: chrome.runtime.getURL(`dashboard.html#${section || 'workspaces'}`) });
  }
}
export async function recentTabs(): Promise<TabItem[]> {
  const [data, tabs, focused] = await Promise.all([getStorage(), chrome.tabs.query({}), chrome.tabs.query({ active: true, lastFocusedWindow: true })]);
  const visible = tabs.filter(t => !t.incognito && t.id !== undefined);
  const byId = new Map(visible.map(t => [t.id!, t]));
  const ids = [...new Set([...data.mru, ...visible.map(t => t.id!)])];
  return ids.flatMap(id => {
    const tab = byId.get(id);
    return tab ? [{ id, windowId: tab.windowId, title: tab.title || 'Untitled', url: tab.url || '', favIconUrl: tab.favIconUrl || '',
      lastActiveTime: focused[0]?.id === id ? Date.now() : 0, active: focused[0]?.id === id, activeInWindow: tab.active, pinned: tab.pinned, audible: tab.audible, visited: data.mru.includes(id) }] : [];
  });
}
export async function activateTab(id: number): Promise<void> {
  if (!Number.isSafeInteger(id)) throw new Error('Invalid tab');
  const tab = await chrome.tabs.get(id);
  if (tab.incognito) throw new Error('Private tabs are excluded');
  await chrome.windows.update(tab.windowId, { focused: true });
  await chrome.tabs.update(id, { active: true });
}
export async function openSwitcher(type: 'recent' | 'search'): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  try {
    if (!tab?.id || tab.incognito) throw new Error('No supported tab');
    const message = { action: type === 'recent' ? 'toggleRecentTabs' : 'toggleSearchPalette' };
    try {
      const response = await chrome.tabs.sendMessage(tab.id, message);
      if (!response?.ok) throw new Error('Overlay did not acknowledge');
    } catch {
      // A command grants activeTab. Load the overlay only after a user invokes it.
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
      const response = await chrome.tabs.sendMessage(tab.id, message);
      if (!response?.ok) throw new Error('Overlay could not be opened');
    }
  } catch {
    await openDashboard(type);
  }
}
