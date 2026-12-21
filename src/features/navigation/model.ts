import type { TabItem } from '../../shared/types';

/** Rank 1 means the first previous distinct open tab, never the current tab. */
export function previousTabs(tabs: TabItem[]): TabItem[] { return tabs.filter(tab => tab.visited && !tab.active && tab.lastActiveTime === 0); }
export function tabAtRank(tabs: TabItem[], rank: number): TabItem | undefined {
  return Number.isSafeInteger(rank) && rank > 0 ? tabs[rank - 1] : undefined;
}
export function searchTabs(tabs: TabItem[], query: string): TabItem[] {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return tabs.filter(tab => terms.every(term => `${tab.title} ${tab.url}`.toLowerCase().includes(term)));
}
