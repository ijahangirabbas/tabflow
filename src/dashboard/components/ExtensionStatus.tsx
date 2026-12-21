import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, CheckCircle2, AlertCircle, Keyboard } from 'lucide-react';
import { isExtension, request } from '../../shared/client';
interface Status { version: string; extensionId: string; checkpointReady: boolean; pinned: boolean | null; recentTabCount: number; commands: { name: string; shortcut: string }[]; lastCommand: { name: string; status: string; error?: string } | null }
export function ExtensionStatus() {
  const [status, setStatus] = useState<Status>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const refresh = useCallback(async () => {
    if (!isExtension()) return;
    setLoading(true);
    try { setStatus(await request<Status>('getDiagnostics')); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'The background worker did not respond.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void refresh();
    const changed = () => { void refresh(); };
    const commandChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'session' && changes.lastCommand) void refresh();
    };
    window.addEventListener('focus', changed);
    if (isExtension()) chrome.storage.onChanged.addListener(commandChanged);
    return () => {
      window.removeEventListener('focus', changed);
      if (isExtension()) chrome.storage.onChanged.removeListener(commandChanged);
    };
  }, [refresh]);
  const previousKey = status?.commands.find(command => command.name === 'toggle-tab')?.shortcut;
  return <section className="extension-status"><div className="extension-status-heading"><h2>Extension status</h2><button className="button" disabled={loading || !isExtension()} onClick={() => void refresh()}><RefreshCw size={14} />Check again</button></div>{!isExtension() && <p>Browser preview only. Open the installed extension using its toolbar icon or Alt+Shift+D to use your real tabs.</p>}{error && <p role="alert" className="status-warning"><AlertCircle size={15} />{error}</p>}{status && <><div className="status-facts"><span><CheckCircle2 size={15} />Background worker responding</span><span>Version {status.version}</span><span>{status.recentTabCount} tabs in recent history</span><span>{status.checkpointReady ? 'Checkpoint alarm ready' : 'Checkpoint alarm missing'}</span></div><p className={previousKey ? 'status-last-command' : 'status-warning'}><Keyboard size={15} />Previous tab: {previousKey || 'Unassigned'}.{!previousKey ? ' Assign Alt+S using Configure shortcuts below.' : previousKey.replaceAll(' ', '').toLowerCase() !== 'alt+s' ? ' To use Alt+S, change this assignment using Configure shortcuts below.' : ' Press again to toggle back.'}</p>{status.pinned === false && <p className="status-warning"><AlertCircle size={15} />The toolbar icon is not pinned. Open Chrome’s puzzle-piece menu and pin TabFlow.</p>}{status.commands.some(command => command.name === 'open-dashboard' && !command.shortcut) && <p className="status-warning"><Keyboard size={15} />The dashboard shortcut is unassigned. Assign Alt+Shift+D using Configure shortcuts below.</p>}{status.lastCommand && <p className={status.lastCommand.error ? 'status-warning' : 'status-last-command'}>Last command: {status.lastCommand.name} — {status.lastCommand.error || status.lastCommand.status}</p>}<p className="status-id">Extension ID: {status.extensionId}</p></>}</section>;
}
