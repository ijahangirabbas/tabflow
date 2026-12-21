import { getStorage, setStorage, validateSettings, pruneOldAnalytics } from '../shared/storage';
import { activateTab, recentTabs, openDashboard } from './tabs';
import { commitFocus, refreshFocus } from './analytics';
import { previousTabs, tabAtRank } from '../features/navigation/model';
import { getLibrary, saveWorkspace, deleteCollection, takeSnapshot, configureRecovery, restoreCollection } from '../features/library/service';
import { beginRestore, cancelRestore } from '../features/library/restore';
import { closeDuplicates, recentlyClosed, restoreClosed } from '../features/library/cleanup';
import { diagnostics } from './diagnostics';

type Handler = (data: any) => Promise<unknown>;
// Add a feature's handler here; navigation and analytics stay independent.
export const handlers: Record<string, Handler> = {
  openDashboard: async data => { await openDashboard(data?.section); return { success: true }; },
  getDiagnostics: diagnostics,
  getLibrary: async () => ({ library: await getLibrary(), ...(await chrome.storage.session.get('restoreProgress')) }),
  saveWorkspace,
  deleteCollection,
  takeSnapshot: () => takeSnapshot('manual'),
  configureRecovery,
  restoreCollection: async value => { const { tabs } = await restoreCollection(value); return beginRestore(tabs, value); },
  cancelRestore,
  closeDuplicates,
  recentlyClosed,
  restoreClosed,
  getRecentTabs: async () => ({ tabs: await recentTabs() }),
  getSettings: async () => ({ settings: (await getStorage()).settings }),
  switchToTab: async data => { await activateTab(data?.tabId); return { success: true }; },
  jumpBack: async data => {
    const tab = tabAtRank(previousTabs(await recentTabs()), data?.rank);
    if (!tab) throw new Error('No previous tab at that number');
    await activateTab(tab.id); return { success: true };
  },
  saveSettings: async value => {
    const settings = validateSettings(value);
    await commitFocus(); await setStorage({ settings });
    await pruneOldAnalytics(settings.retentionDays); await refreshFocus();
    return { success: true };
  },
  clearAllData: async () => {
    await setStorage({ dailyHistory: {}, tabsAnalytics: {}, domainsAnalytics: {}, analyticsDays: {}, timeline: [], switchPairs: {} });
    await chrome.storage.session.remove('focus'); await refreshFocus();
    return { success: true };
  },
};
export const pageOnlyActions = new Set(['openDashboard', 'getDiagnostics', 'saveSettings', 'clearAllData', 'getLibrary', 'saveWorkspace', 'deleteCollection', 'takeSnapshot', 'configureRecovery', 'restoreCollection', 'cancelRestore', 'closeDuplicates', 'recentlyClosed', 'restoreClosed']);

export function isTrustedPage(sender: chrome.runtime.MessageSender): boolean {
  // A legitimate extension page may have a tab descriptor. Authorize its exact URL instead.
  const page = sender.url?.split(/[?#]/)[0];
  return sender.id === chrome.runtime.id && (page === chrome.runtime.getURL('dashboard.html') || page === chrome.runtime.getURL('popup.html'));
}
