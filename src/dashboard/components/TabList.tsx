import { ArrowUpRight, Pin, Volume2 } from 'lucide-react';
import type { TabItem } from '../../shared/types';
import { getDomainFromUrl } from '../../shared/storage';
export function TabList({ tabs, onSelect, numbered = false, rankOf }: { tabs: TabItem[]; onSelect: (tab: TabItem) => void; numbered?: boolean; rankOf?: (tab: TabItem) => number }) {
  if (!tabs.length) return <div className="empty"><strong>No tabs here yet</strong><p>Visit a few tabs, then return here. Your recent tabs will appear in order.</p></div>;
  return <div className="tab-rows">{tabs.map((tab, index) => <button className="tab-row" key={tab.id} onClick={() => onSelect(tab)}>
    {numbered && <kbd className="rank">{rankOf ? rankOf(tab) : index + 1}</kbd>}
    <span className="site-mark">{getDomainFromUrl(tab.url).slice(0, 1).toUpperCase()}</span>
    <span className="tab-copy"><strong>{tab.title}</strong><small>{getDomainFromUrl(tab.url)}</small></span>
    {tab.active && <span className="tag">Current</span>}{tab.pinned && <Pin size={14} aria-label="Pinned" />}{tab.audible && <Volume2 size={14} aria-label="Playing audio" />}
    <ArrowUpRight size={16} className="row-arrow" />
  </button>)}</div>;
}
