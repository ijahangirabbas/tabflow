import { Pin, Globe2 } from 'lucide-react';
import { getDomainFromUrl } from '../../shared/storage';
import type { SavedTab } from '../../features/library/model';
export function SavedTabs({ tabs, selected, onToggle }: { tabs: SavedTab[]; selected?: Set<number>; onToggle?: (index: number) => void }) {
  let previousWindow = -1;
  return <div className="saved-tabs">{tabs.map((tab, index) => {
    const showWindow = tab.window !== previousWindow; previousWindow = tab.window;
    return <div key={`${index}-${tab.url}`}>{showWindow && <div className="window-divider"><Globe2 size={12} />Window {tab.window + 1}</div>}<label className="saved-tab">{onToggle && <input type="checkbox" checked={selected?.has(index) || false} onChange={() => onToggle(index)} />}<span className="domain-tile">{getDomainFromUrl(tab.url).slice(0, 1).toUpperCase()}</span><span className="saved-tab-copy"><strong>{tab.title}</strong><small>{getDomainFromUrl(tab.url)}</small></span>{tab.pinned && <Pin size={13} aria-label="Pinned tab" />}</label></div>;
  })}</div>;
}
