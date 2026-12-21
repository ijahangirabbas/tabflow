// Dev-only UI fixture. Not included in the extension build. Every tab below is synthetic.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Dashboard } from '../src/dashboard/Dashboard';
import { DEFAULT_SETTINGS } from '../src/shared/types';
import type { LibraryData, SavedTab } from '../src/features/library/model';
const now = Date.now();
const pages = [
  ['Designing a better tab manager', 'https://example.com/research'],
  ['Chrome Extensions documentation', 'https://developer.chrome.com/docs/extensions'],
  ['TabFlow / Issues', 'https://github.com/example/tabflow/issues'],
  ['Keyboard navigation guidelines', 'https://www.w3.org/WAI/ARIA/apg/'],
  ['Project notes', 'https://example.com/notes'],
  ['Reading queue', 'https://example.com/reading'],
];
const tabs = pages.map(([title, url], index) => ({ id: index + 1, title, url, windowId: index < 4 ? 1 : 2, favIconUrl: '', active: index === 0, activeInWindow: index === 0 || index === 4, visited: true, pinned: index === 1, lastActiveTime: index === 0 ? now : 0 }));
tabs.push({ ...tabs[1], id: 7, title: 'Chrome Extensions documentation (extra copy)', active: false, activeInWindow: false, pinned: false });
const savedTabs: SavedTab[] = tabs.slice(0, 6).map((tab, i) => ({ url: tab.url, title: tab.title, pinned: tab.pinned, window: i < 4 ? 0 : 1 }));
const library: LibraryData = { version: 1, workspaces: [
  { id: 'research', name: 'Product research', note: 'References, browser APIs, and the decisions behind the next release.', color: 'blue', tabs: savedTabs, createdAt: now - 86400000, updatedAt: now - 3600000 },
  { id: 'development', name: 'TabFlow development', note: 'Build, test, and release.', color: 'violet', tabs: savedTabs.slice(1, 4), createdAt: now, updatedAt: now - 7200000 },
  { id: 'reading', name: 'Weekend reading', note: 'A few things to come back to.', color: 'teal', tabs: savedTabs.slice(4), createdAt: now, updatedAt: now - 86400000 },
], snapshots: [0, 1, 2].map((n) => ({ id: `snapshot-${n}`, createdAt: now - n * 3600000, reason: n === 1 ? 'manual' : 'automatic', tabs: savedTabs })), recovery: { enabled: true, intervalMinutes: 15, retentionDays: 7 } };
const storage: Record<string, unknown> = { settings: { ...DEFAULT_SETTINGS, theme: 'light' }, library };
const event = () => { const listeners = new Set<(...args: any[]) => void>(); return { addListener: (fn: (...args: any[]) => void) => listeners.add(fn), removeListener: (fn: (...args: any[]) => void) => listeners.delete(fn), emit: () => listeners.forEach(fn => fn()) }; };
const changed = event();
const read = async (keys: string[] | string | null) => structuredClone(keys === null ? storage : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter(key => key in storage).map(key => [key, storage[key]])));
const chromeMock = {
  runtime: { id: 'ui-fixture', getURL: (file: string) => file, sendMessage: async ({ action, data }: any) => {
    if (action === 'getDiagnostics') return { version: '1.0.2', extensionId: 'ui-fixture', checkpointReady: true, pinned: true, recentTabCount: tabs.length - 1, commands: [{ name: 'open-dashboard', shortcut: 'Alt+Shift+D' }, { name: 'toggle-tab', shortcut: 'Alt+S' }, { name: 'jump-back-2', shortcut: 'Alt+Shift+2' }, { name: 'jump-back-3', shortcut: 'Alt+Shift+3' }, { name: 'show-recent', shortcut: '' }], lastCommand: null };
    if (action === 'getRecentTabs') return { tabs };
    if (action === 'getLibrary') return { library, restoreProgress: storage.restoreProgress };
    if (action === 'saveSettings') { storage.settings = data; changed.emit(); return { success: true }; }
    if (action === 'saveWorkspace') {
      const existing = library.workspaces.find(w => w.id === data.id);
      const workspace = { ...data, id: data.id || crypto.randomUUID(), createdAt: existing?.createdAt || now, updatedAt: Date.now(), tabs: data.tabIds ? tabs.filter(tab => data.tabIds.includes(tab.id)).map(tab => ({ url: tab.url, title: tab.title, pinned: !!tab.pinned, window: tab.windowId - 1 })) : existing?.tabs };
      library.workspaces = [workspace, ...library.workspaces.filter(w => w.id !== workspace.id)]; changed.emit(); return { workspace };
    }
    if (action === 'configureRecovery') { library.recovery = data; changed.emit(); return { success: true }; }
    if (action === 'takeSnapshot') { library.snapshots.unshift({ id: crypto.randomUUID(), createdAt: Date.now(), reason: 'manual', tabs: savedTabs }); changed.emit(); return { success: true }; }
    if (action === 'restoreCollection') { storage.restoreProgress = { total: data.indices.length, completed: data.indices.length, opened: 0, reused: data.indices.length, failed: 0, status: 'complete' }; changed.emit(); return { success: true }; }
    if (action === 'recentlyClosed') return { granted: true, entries: [{ id: 'closed', title: 'Chrome Extensions documentation', closedAt: now - 1800000, tabs: [savedTabs[1]], isWindow: false }] };
    return { success: true };
  } },
  storage: { local: { get: read }, session: { get: async () => ({}) }, onChanged: changed },
  tabs: { onUpdated: event(), onRemoved: event(), onCreated: event(), create: async () => ({}) },
  commands: { getAll: async () => [{ name: 'open-dashboard', shortcut: 'Alt+Shift+D' }, { name: 'toggle-tab', shortcut: 'Alt+S' }, { name: 'jump-back-2', shortcut: 'Alt+Shift+2' }, { name: 'jump-back-3', shortcut: 'Alt+Shift+3' }, { name: 'show-recent', shortcut: '' }] },
};
Object.defineProperty(window, 'chrome', { configurable: true, value: chromeMock });
createRoot(document.getElementById('root')!).render(<React.StrictMode><div className="qa-fixture-banner">UI verification fixture — synthetic tabs and workspaces, not your browsing data</div><Dashboard /></React.StrictMode>);
const style = document.createElement('style'); style.textContent = '.qa-fixture-banner{position:relative;z-index:20;padding:7px 15px;background:rgba(234,240,254,.82);backdrop-filter:blur(12px);color:#2a4273;font:11px "Segoe UI Variable Text","Segoe UI",sans-serif;text-align:center;border-bottom:1px solid rgba(43,89,230,.18)}:root[data-theme=dark] .qa-fixture-banner{background:rgba(13,22,40,.88);color:#9eb8e8;border-bottom-color:rgba(205,224,255,.12)}.sidebar{height:calc(100vh - 30px);top:0}.portal{min-height:calc(100vh - 30px)}@media(max-width:760px){.sidebar{height:auto}}'; document.head.append(style);
