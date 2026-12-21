import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, type StorageData, type TabItem } from '../../shared/types';
import { EMPTY_LIBRARY, type LibraryData, type RestoreProgress } from '../../features/library/model';
import { getStorage } from '../../shared/storage';
import { isExtension, request } from '../../shared/client';
const empty: StorageData = { settings: DEFAULT_SETTINGS, mru: [], dailyHistory: {}, tabsAnalytics: {}, domainsAnalytics: {}, switchPairs: {}, timeline: [] };
export function usePortal() {
  const [data, setData] = useState(empty);
  const [tabs, setTabs] = useState<TabItem[]>([]);
  const [library, setLibrary] = useState<LibraryData>(EMPTY_LIBRARY);
  const [restoreProgress, setRestoreProgress] = useState<RestoreProgress>();
  const [commands, setCommands] = useState<chrome.commands.Command[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(isExtension());
  const refreshVersion = useRef(0);
  const refresh = useCallback(async () => {
    if (!isExtension()) return;
    const version = ++refreshVersion.current;
    try {
      const [storage, recent, shortcuts, saved] = await Promise.allSettled([getStorage(), request<{ tabs: TabItem[] }>('getRecentTabs'), chrome.commands.getAll(), request<{ library: LibraryData; restoreProgress?: RestoreProgress }>('getLibrary')]);
      if (version !== refreshVersion.current) return;
      if (storage.status === 'fulfilled') setData(storage.value);
      if (recent.status === 'fulfilled') setTabs(recent.value.tabs);
      if (shortcuts.status === 'fulfilled') setCommands(shortcuts.value);
      if (saved.status === 'fulfilled') { setLibrary(saved.value.library); setRestoreProgress(saved.value.restoreProgress); }
      const errors = [storage, recent, shortcuts, saved].flatMap((result, index) => result.status === 'rejected' ? [`${['Preferences', 'Tab navigation', 'Shortcuts', 'Saved library'][index]}: ${result.reason instanceof Error ? result.reason.message : 'could not load'}`] : []);
      setError(errors.join(' '));
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your tabs'); }
    finally { if (version === refreshVersion.current) setLoading(false); }
  }, []);
  useEffect(() => {
    void refresh(); if (!isExtension()) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      if (timer !== undefined) return;
      timer = setTimeout(() => { timer = undefined; void refresh(); }, 250);
    };
    const storageChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'session') {
        if (changes.restoreProgress) setRestoreProgress(changes.restoreProgress.newValue as RestoreProgress);
        if (!changes.mru) return;
      }
      update();
    };
    chrome.storage.onChanged.addListener(storageChanged); chrome.tabs.onUpdated.addListener(update); chrome.tabs.onRemoved.addListener(update); chrome.tabs.onCreated.addListener(update);
    window.addEventListener('focus', update);
    return () => { clearTimeout(timer); chrome.storage.onChanged.removeListener(storageChanged); chrome.tabs.onUpdated.removeListener(update); chrome.tabs.onRemoved.removeListener(update); chrome.tabs.onCreated.removeListener(update); window.removeEventListener('focus', update); };
  }, [refresh]);
  return { data, tabs, library, restoreProgress, commands, error, loading, refresh };
}
