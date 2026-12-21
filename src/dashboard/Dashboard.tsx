import { useEffect, useState } from 'react';
import { Search, Keyboard, ShieldCheck, ArrowUpRight, Settings2, FolderOpen, ChevronRight, CircleHelp, Download, X, CircleCheck, AlertCircle, ArrowRight, Plus, Moon, Sun } from 'lucide-react';
import { isExtension, request } from '../shared/client';
import type { Settings, TabItem } from '../shared/types';
import { previousTabs, searchTabs, tabAtRank } from '../features/navigation/model';
import { usePortal } from './components/usePortal';
import { TabList } from './components/TabList';
import { downloadJson } from './components/format';
import { views } from './views/registry';
import { useTheme } from '../shared/useTheme';
import './dashboard.css';

export function Dashboard() {
  const portal = usePortal();
  const [hash, setHash] = useState(location.hash.slice(1) || 'workspaces');
  const [query, setQuery] = useState('');
  const [rank, setRank] = useState('');
  const [scope, setScope] = useState('all');
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [dismissRestore, setDismissRestore] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<Settings['theme']>();
  const selected = views.find(item => item.id === hash) || views[0];
  const view = selected.id;
  const FeatureView = selected.component;
  const recent = previousTabs(portal.tabs);
  const windows = [...new Set(portal.tabs.map(tab => tab.windowId))];
  const tabs = searchTabs(view === 'recent' ? recent : portal.tabs, query).filter(tab => scope === 'all' || tab.windowId === Number(scope));
  const settings = { ...portal.data.settings, theme: previewTheme || portal.data.settings.theme };
  const resolvedTheme = useTheme(settings.theme);
  const progress = portal.restoreProgress;
  useEffect(() => { const update = () => { setHash(location.hash.slice(1) || 'workspaces'); setQuery(''); setScope('all'); setNotice(undefined); }; window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update); }, []);
  useEffect(() => { if (progress?.status === 'running') setDismissRestore(false); }, [progress?.status]);
  async function run(task: () => Promise<unknown>, success = '') {
    setBusy(true); setNotice(undefined);
    try { await task(); await portal.refresh(); if (success) setNotice({ text: success }); }
    catch (e) { setNotice({ text: e instanceof Error ? e.message : 'Could not complete this action. Try again.', error: true }); }
    finally { setBusy(false); }
  }
  const selectTab = (tab: TabItem) => void run(() => request('switchToTab', { tabId: tab.id }));
  const save = (patch: Partial<Settings>) => {
    if (!isExtension() && patch.theme) {
      setPreviewTheme(patch.theme); setNotice({ text: 'Appearance updated for this preview. Install TabFlow to save your preferences.' }); return;
    }
    void run(() => request('saveSettings', { ...settings, ...patch }), 'Preferences saved');
  };
  const shortcut = (name: string, fallback: string) => isExtension() ? portal.commands.find(c => c.name === name)?.shortcut || 'Unassigned' : fallback;
  const exportData = () => downloadJson(`tabflow-activity-${new Date().toISOString().slice(0, 10)}.json`, { version: 1, exportedAt: new Date().toISOString(), settings, dailyHistory: portal.data.dailyHistory, domainsAnalytics: portal.data.domainsAnalytics, tabsAnalytics: portal.data.tabsAnalytics, timeline: portal.data.timeline });
  const shortcuts = () => { if (isExtension()) void run(() => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })); else setNotice({ text: 'Shortcut configuration is available when TabFlow is installed in Chrome.' }); };
  return <div className="portal">
    <div className="ambient-layer" aria-hidden="true"><span className="ambient-orb orb-1" /><span className="ambient-orb orb-2" /><span className="ambient-orb orb-3" /></div>
    <aside className="sidebar">
      <a className="brand" href="#workspaces"><img src="/icons/icon-128.png" width="34" height="34" alt="" className="brand-logo" /><span>TabFlow</span></a>
      <div className="browser-identity"><span className="browser-avatar"><FolderOpen size={17} /></span><div><strong>My browser</strong><small>Local library</small></div><ShieldCheck size={14} /></div>
      <nav aria-label="Main navigation">{(['Library', 'Browser', 'Preferences'] as const).map(group => <div className="nav-group" key={group}><span className="nav-group-label">{group}</span>{views.filter(item => item.group === group).map(item => <a key={item.id} href={`#${item.id}`} aria-current={view === item.id ? 'page' : undefined} className={`nav-link ${view === item.id ? 'selected' : ''}`}><item.icon size={17} /><span>{item.label}</span>{item.id === 'workspaces' && <span className="nav-count">{portal.library.workspaces.length}</span>}{item.id === 'search' && <span className="nav-count">{portal.tabs.length}</span>}</a>)}</div>)}</nav>
      <div className="sidebar-bottom"><span className="connection-indicator" /><div><strong>{isExtension() ? 'Connected to Chrome' : 'Dashboard preview'}</strong><small>{isExtension() ? `${portal.tabs.length} tabs across ${windows.length} windows` : 'Connect Chrome to use your tabs'}</small></div></div><a className="recovery-sidebar" href="#recovery"><ShieldCheck size={14} />Recovery {portal.library.recovery.enabled ? 'enabled' : 'off'}<ChevronRight size={13} /></a>
    </aside>
    <div className="main-shell"><header className="topbar"><div className="breadcrumbs"><span>My browser</span><ChevronRight size={13} /><strong>{selected.label}</strong></div><div className="topbar-actions"><button className="icon-button theme-toggle" aria-label="Toggle dark mode" aria-pressed={resolvedTheme === 'dark'} title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} disabled={busy} onClick={() => save({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })}>{resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button><button className="icon-button" aria-label="Export saved library" title="Export saved library" onClick={() => downloadJson('tabflow-library.json', { version: 1, type: 'tabflow-library', exportedAt: new Date().toISOString(), library: portal.library })}><Download size={17} /></button><button className={`icon-button ${showHelp ? 'is-active' : ''}`} aria-label="Dashboard help" aria-expanded={showHelp} onClick={() => setShowHelp(value => !value)}><CircleHelp size={18} /></button><a href="#settings" className="icon-button" aria-label="Settings"><Settings2 size={18} /></a><span className="topbar-divider" /><span className="profile-avatar" title="TabFlow — local extension profile"><img src="/icons/icon-128.png" width="30" height="30" alt="TabFlow" /></span></div></header>
      <main>
        {!isExtension() && <div className="preview-banner"><AlertCircle size={15} /><span>Preview mode. Load the <strong>dist</strong> folder at chrome://extensions to connect your browser. No sample tabs are shown as real data.</span></div>}
        {showHelp && <div className="help-panel"><CircleHelp size={20} /><div><strong>Everything starts in your browser.</strong><p>Workspaces save the tabs you choose. Recovery keeps dated snapshots. Open tabs and Recent trail help you navigate. Duplicates closes only the copies you review.</p><a href="#shortcuts">View keyboard shortcuts<ArrowUpRight size={13} /></a></div><button className="icon-button" aria-label="Close help" onClick={() => setShowHelp(false)}><X size={16} /></button></div>}
        <div className="page-heading"><div><h1>{selected.label}</h1><p>{selected.description}</p></div><span className="device-label"><ShieldCheck size={14} />Only on this device</span></div>
        {(portal.error || notice) && <div className={`notice ${portal.error || notice?.error ? 'notice-error' : 'notice-success'}`} role={portal.error || notice?.error ? 'alert' : 'status'}>{portal.error || notice?.error ? <AlertCircle size={16} /> : <CircleCheck size={16} />}<span>{portal.error || notice?.text}</span>{portal.error ? <button className="text-button" onClick={() => void portal.refresh()}>Retry</button> : <button className="icon-button" aria-label="Dismiss message" onClick={() => setNotice(undefined)}><X size={15} /></button>}</div>}
        {progress && !dismissRestore && <div className={`restore-progress ${progress.failed ? 'has-error' : ''}`} role="status"><div><strong>{progress.status === 'running' ? 'Opening your saved tabs' : progress.status === 'cancelled' ? 'Restore stopped' : 'Restore finished'}</strong><span>{progress.opened} opened, {progress.reused} already open{progress.failed ? `, ${progress.failed} failed` : ''}</span>{progress.error && <small>{progress.error}</small>}</div>{progress.status === 'running' && <progress value={progress.completed} max={progress.total} aria-label="Restore progress" />}{progress.status === 'running' ? <button className="button" onClick={() => void run(() => request('cancelRestore'))}>Stop restoring</button> : <button className="icon-button" aria-label="Dismiss restore result" onClick={() => setDismissRestore(true)}><X size={16} /></button>}</div>}
        {(view === 'recent' || view === 'search') && <><div className="view-toolbar"><div className="view-tabs"><a className={`view-tab ${view === 'search' ? 'active' : ''}`} href="#search">All open tabs<span>{portal.tabs.length}</span></a><a className={`view-tab ${view === 'recent' ? 'active' : ''}`} href="#recent">Recent trail<span>{recent.length}</span></a></div><button className="button" onClick={shortcuts}><Keyboard size={15} />Customize keys</button></div><section className="open-tabs-panel"><div className="filters"><label className="search-field"><Search size={17} /><input aria-label="Search tabs" autoFocus={view === 'search'} placeholder="Search by title or website…" value={query} onChange={e => setQuery(e.target.value)} /></label><select aria-label="Filter by window" value={scope} onChange={e => setScope(e.target.value)}><option value="all">All windows</option>{windows.map((id, i) => <option key={id} value={id}>Window {i + 1}</option>)}</select>{view === 'recent' && <form className="inline-jump" onSubmit={e => { e.preventDefault(); const tab = tabAtRank(recent, Number(rank)); if (tab) selectTab(tab); else setNotice({ text: 'Choose a number from the recent trail.', error: true }); }}><input aria-label="Recent tab number" type="number" min="1" max={recent.length || 1} placeholder="Tab #" value={rank} onChange={e => setRank(e.target.value)} required /><button className="icon-button" aria-label="Jump to tab number" disabled={busy}><ArrowRight size={17} /></button></form>}</div>{portal.loading ? <div className="loading-state"><span className="loading-dot" />Loading open tabs…</div> : <TabList tabs={tabs} numbered={view === 'recent'} rankOf={tab => recent.findIndex(t => t.id === tab.id) + 1} onSelect={selectTab} />}{query && !tabs.length && <p className="search-empty">Try another title or website.</p>}<div className="list-footer"><span>{tabs.length} tabs shown</span><span>Updates as you browse</span></div></section><div className="navigation-note"><Keyboard size={15} /><span>Previous tab <kbd>{shortcut('toggle-tab', 'Alt + S')}</kbd></span><span>Second previous <kbd>{shortcut('jump-back-2', 'Alt + Shift + 2')}</kbd></span><a href="#workspaces"><Plus size={14} />Save a workspace</a></div></>}
        {FeatureView && <FeatureView portal={portal} settings={settings} busy={busy} confirmClear={confirmClear} setConfirmClear={setConfirmClear} save={save} shortcut={shortcut} exportData={exportData} run={run} />}
      </main><footer className="app-footer"><span>TabFlow<span className="footer-version">v1.0.2</span></span><span><ShieldCheck size={12} />Local storage. No account required.</span><a href="#settings">Privacy & data</a></footer>
    </div>
  </div>;
}
