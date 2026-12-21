import type { ViewProps } from './types';
import { Keyboard } from 'lucide-react';
import { isExtension } from '../../shared/client';
import { ExtensionStatus } from '../components/ExtensionStatus';
export function ShortcutsView({ shortcut, run }: ViewProps) {
  const shortcuts = [
    ['open-dashboard', 'Open dashboard', 'Open TabFlow or focus the dashboard that is already open.', 'Alt + Shift + D'],
    ['toggle-tab', 'Previous tab', 'Return to the last tab you used. Press again to toggle back.', 'Alt + S'],
    ['jump-back-2', 'Previous tab 2', 'Jump directly to the second tab in your recent trail.', 'Alt + Shift + 2'],
    ['jump-back-3', 'Previous tab 3', 'Jump directly to the third tab in your recent trail.', 'Alt + Shift + 3'],
    ['jump-back-1', 'Previous tab · alternate key', 'Optionally assign Alt+Shift+1 alongside Alt+S.', 'Unassigned'],
    ['show-recent', 'Open tab trail', 'Optionally assign Alt+Shift+Space. Type a number, then Enter.', 'Unassigned'],
    ...Array.from({ length: 6 }, (_, i) => [`jump-back-${i + 4}`, `Previous tab ${i + 4}`, `Assign Alt+Shift+${i + 4} in Chrome to enable this direct jump.`, 'Unassigned']),
    ['show-search', 'Find any tab', 'Search titles and websites across your windows. Assign any free shortcut in Chrome.', 'Unassigned'],
  ];
  return <><ExtensionStatus /><section className="surface"><h2>Your keyboard, your way.</h2><p>Alt+S returns to your previous tab. Alt+Shift+2 or 3 jumps further back. The current tab is excluded. Numbers follow the most recently used order, which changes as you switch.</p><p>The four defaults are Alt+S, Alt+Shift+2, Alt+Shift+3, and Alt+Shift+D. The alternate first-tab key, trail, jumps 4–9, and search can be assigned using Configure shortcuts. If a shortcut conflicts with Chrome, your system, or another extension, choose a free combination.</p><button className="button" disabled={!isExtension()} onClick={() => void run(() => chrome.tabs.create({url: 'chrome://extensions/shortcuts'}))}><Keyboard size={15} />Configure shortcuts</button><div className="shortcut-rows">{shortcuts.map(([name, title, detail, key]) => <div className="setting-row" key={name}><div><strong>{title}</strong><p>{detail}</p></div><kbd>{shortcut(name, key)}</kbd></div>)}</div><p className="help-note">Direct number shortcuts work without opening the trail. The full trail falls back to this portal on restricted pages. Shortcuts work while Chrome has focus. If a command cannot run, its reason appears in Extension status above. Tab navigation runs in the background while the dashboard is closed.</p></section></>;
}
