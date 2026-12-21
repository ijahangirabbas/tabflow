import { useState } from 'react';
import { ArrowUpRight, Keyboard, ShieldCheck } from 'lucide-react';
import { usePortal } from '../dashboard/components/usePortal';
import { previousTabs } from '../features/navigation/model';
import { getDomainFromUrl } from '../shared/storage';
import { request } from '../shared/client';
import { useTheme } from '../shared/useTheme';
import './popup.css';
export function Popup() {
  const portal = usePortal();
  const [error, setError] = useState('');
  useTheme(portal.data.settings.theme);
  const open = (section?: string) => { request('openDashboard', section ? { section } : undefined).then(() => window.close()).catch(e => setError(e.message)); };
  return <div className="popup"><header><img className="brand-logo" src="/icons/icon-128.png" width="35" height="35" alt="" /><strong>TabFlow</strong><span className="local">On this device</span></header><div className="popup-intro"><h1>Back in your flow.</h1><p>Your recent tabs, one shortcut away.</p></div><div className="shortcut"><Keyboard size={15} /><span>Previous tab</span><kbd>{portal.commands.find(c => c.name === 'toggle-tab')?.shortcut || 'Unassigned'}</kbd></div><h2>Recently used</h2><div className="recent-list">{previousTabs(portal.tabs).slice(0, 4).map((tab, i) => <button key={tab.id} onClick={() => { request('switchToTab', { tabId: tab.id }).then(() => window.close()).catch(() => open()); }}><kbd>{i + 1}</kbd><span><strong>{tab.title}</strong><small>{getDomainFromUrl(tab.url)}</small></span><ArrowUpRight size={15} /></button>)}{!previousTabs(portal.tabs).length && <p className="empty">Visit a few tabs to start your trail.</p>}</div>{(portal.error || error) && <p role="alert">{error || portal.error}</p>}<button className="open-portal" onClick={() => open()}>Open dashboard<ArrowUpRight size={16} /></button><footer><ShieldCheck size={14} /><span>Activity tracking is {portal.data.settings.analyticsEnabled ? 'on' : 'off'}</span><button onClick={() => open('settings')}>Settings</button></footer></div>;
}
