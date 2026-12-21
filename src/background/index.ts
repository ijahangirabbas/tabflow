import { getStorage, setStorage, pruneOldAnalytics } from '../shared/storage';
import { commitFocus, refreshFocus, updateCounts } from './analytics';
import { activateTab, recentTabs, openSwitcher, openDashboard } from './tabs';
import { previousTabs } from '../features/navigation/model';
import { handlers, pageOnlyActions, isTrustedPage } from './messages';
import { enqueue } from './queue';
import { getLibrary, takeSnapshot, pruneLibrary } from '../features/library/service';
import { resumeRestore } from '../features/library/restore';
import { trackTab, trackFocusedWindow, reconcileNavigation } from './navigation';

chrome.tabs.onActivated.addListener(info => { void enqueue(async () => { await trackTab(info.tabId); await refreshFocus(true); }); });
chrome.windows.onFocusChanged.addListener(windowId => { void enqueue(async () => { if (windowId >= 0) await trackFocusedWindow(windowId); await refreshFocus(true); }); });
chrome.idle.onStateChanged.addListener(() => { void enqueue(() => refreshFocus()); });
chrome.tabs.onCreated.addListener(tab => { if (!tab.incognito) void enqueue(() => updateCounts(1)); });
chrome.tabs.onRemoved.addListener(id => { void enqueue(async () => {
  await commitFocus(); const data = await getStorage();
  await setStorage({ mru: data.mru.filter(tab => tab !== id) }); await updateCounts(0, 1); await refreshFocus();
}); });
chrome.tabs.onUpdated.addListener((_id, info) => { if (info.url) void enqueue(() => refreshFocus()); });
const commands: Record<string, () => Promise<unknown>> = {
  'open-dashboard': () => openDashboard(),
  'toggle-tab': async () => { const tab = previousTabs(await recentTabs())[0]; if (!tab) throw new Error('No previous tab yet. Visit another tab first.'); await activateTab(tab.id); },
  'show-recent': () => openSwitcher('recent'),
  'show-search': () => openSwitcher('search'),
};
chrome.commands.onCommand.addListener(command => {
  const match = /^jump-back-([1-9])$/.exec(command);
  const action = match ? async () => {
    const tab = previousTabs(await recentTabs())[Number(match[1]) - 1];
    if (!tab) throw new Error(`No previous tab number ${match[1]} yet. Visit more tabs first.`);
    await activateTab(tab.id);
  } : commands[command];
  if (!action) return;
  void enqueue(async () => {
    const at = Date.now();
    try {
      await action();
      await chrome.storage.session.set({ lastCommand: { name: command, at, status: 'completed' } });
    } catch (e) {
      await chrome.storage.session.set({ lastCommand: { name: command, at, status: 'failed', error: e instanceof Error ? e.message : 'Command failed' } });
    }
  });
});
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !message || typeof message.action !== 'string' || !Object.hasOwn(handlers, message.action)) return false;
  if (pageOnlyActions.has(message.action) && !isTrustedPage(sender)) {
    respond({ error: 'Open TabFlow settings to make this change' }); return false;
  }
  enqueue(() => handlers[message.action](message.data)).then(respond, error => respond({ error: error instanceof Error ? error.message : 'Operation failed' }));
  return true;
});
async function initialize() {
  await chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
  // Remove legacy persisted tab IDs and session clocks; IDs are only valid this browser session.
  await chrome.storage.local.remove(['mru', 'lastActiveTabId', 'sessionStartTime']);
  const data = await getStorage();
  await setStorage({ settings: data.settings });
  await reconcileNavigation();
  await chrome.storage.session.remove('focus');
  await refreshFocus(); await updateCounts(); await pruneOldAnalytics(data.settings.retentionDays);
  await chrome.alarms.create('checkpoint', { periodInMinutes: 1 });
  const library = await getLibrary();
  if (library.recovery.enabled) await chrome.alarms.create('recovery-snapshot', { periodInMinutes: library.recovery.intervalMinutes });
}
chrome.runtime.onInstalled.addListener(details => { void enqueue(async () => {
  await initialize(); if (details.reason === 'install') await openDashboard('shortcuts');
}); });
chrome.runtime.onStartup.addListener(() => { void enqueue(initialize); });
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === 'checkpoint') { void enqueue(async () => { await refreshFocus(); await pruneLibrary(); }); void resumeRestore(); }
  if (alarm.name === 'recovery-snapshot') void enqueue(async () => {
    try { await takeSnapshot('automatic'); }
    catch (e) {
      const library = await getLibrary();
      library.recovery.lastError = e instanceof Error ? e.message : 'Snapshot could not be saved.';
      await chrome.storage.local.set({ library });
    }
  });
});

// Worker wakeups must repair missing alarms without depending on a dashboard tab.
void enqueue(async () => {
  await chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
  await reconcileNavigation();
  if (!await chrome.alarms.get('checkpoint')) await chrome.alarms.create('checkpoint', { periodInMinutes: 1 });
  try {
    const library = await getLibrary();
    if (library.recovery.enabled && !await chrome.alarms.get('recovery-snapshot')) await chrome.alarms.create('recovery-snapshot', { periodInMinutes: library.recovery.intervalMinutes });
  } catch (e) { console.error('[TabFlow] Could not initialize optional recovery:', e); }
});
