import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, LockKeyhole, RefreshCw, AppWindow, Globe2 } from 'lucide-react';
import type { ViewProps } from './types';
import type { ClosedEntry } from '../../features/library/model';
import { isExtension, request } from '../../shared/client';
import { dateTime } from '../components/format';
import { Modal } from '../components/Modal';
import { SavedTabs } from '../components/SavedTabs';
export function ClosedTabsView({ portal, run, busy }: ViewProps) {
  const [granted, setGranted] = useState(false);
  const [entries, setEntries] = useState<ClosedEntry[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(isExtension());
  const [restoring, setRestoring] = useState<ClosedEntry | null>(null);
  const load = useCallback(async () => {
    if (!isExtension()) return;
    try { const response = await request<{ granted: boolean; entries: ClosedEntry[] }>('recentlyClosed'); setGranted(response.granted); setEntries(response.entries); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Recently closed tabs could not be loaded.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load, portal.tabs]);
  return <>{error && <p className="notice" role="alert">{error}</p>}{!granted ? <section className="permission-surface"><span className="large-empty-icon"><RotateCcw size={36} /></span><h2>Closed a tab too soon?</h2><p>Let TabFlow read Chrome’s recently closed tabs and windows so you can review and reopen them here.</p><div className="permission-detail"><LockKeyhole size={18} /><div><strong>Optional access to recent sessions</strong><p>Requested only when you enable this feature. TabFlow uses your local recently closed list and doesn’t upload it.</p></div></div><button className="button primary" disabled={busy || loading || !isExtension()} onClick={() => {
    // This must remain directly inside a user gesture for Chrome's permission prompt.
    void chrome.permissions.request({ permissions: ['sessions'] }).then(allowed => { if (allowed) return load(); setError('Access was not granted. You can enable this later.'); }).catch(e => setError(e.message));
  }}>Enable recently closed tabs</button><small>You can remove this permission here at any time.</small></section> : <><div className="view-toolbar"><div className="view-tabs"><span className="view-tab active">Recently closed<span>{entries.length}</span></span></div><div className="toolbar-actions"><button className="text-button" disabled={busy} onClick={() => void run(async () => { await chrome.permissions.remove({ permissions: ['sessions'] }); setGranted(false); setEntries([]); })}>Remove access</button><button className="button" onClick={() => void load()}><RefreshCw size={15} />Refresh</button></div></div><section className="closed-list">{entries.map(entry => <button className="closed-entry" key={entry.id} onClick={() => setRestoring(entry)}><span className="closed-icon">{entry.isWindow ? <AppWindow size={20} /> : <Globe2 size={20} />}</span><span><strong>{entry.title}</strong><small>{entry.isWindow ? `${entry.tabs.length} web tabs` : new URL(entry.tabs[0].url).hostname}</small></span><time>{dateTime(entry.closedAt)}</time><span className="restore-label"><RotateCcw size={14} />Review</span></button>)}{!entries.length && <div className="recovery-empty"><RotateCcw size={32} /><h2>No recent web tabs to restore</h2><p>Chrome’s available closed tabs and windows will appear here.</p></div>}</section><p className="fine-print">Chrome provides up to 25 recent sessions. Private sessions and windows containing unsupported addresses are excluded. Availability depends on Chrome’s session history.</p></>}{restoring && <Modal title={restoring.isWindow ? 'Reopen this window?' : 'Reopen this tab?'} description="Chrome will restore this recent session. Your current tabs stay open." onClose={() => setRestoring(null)} wide><div className="restore-list"><SavedTabs tabs={restoring.tabs} /></div><div className="modal-footer"><button className="button" onClick={() => setRestoring(null)}>Cancel</button><button className="button primary" disabled={busy} onClick={() => void run(async () => { await request('restoreClosed', { id: restoring.id }); setRestoring(null); await load(); }, 'Session reopened')}><RotateCcw size={15} />Reopen {restoring.isWindow ? 'window' : 'tab'}</button></div></Modal>}</>;
}
