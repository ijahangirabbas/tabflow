export interface SavedTab { url: string; title: string; pinned: boolean; window: number }
export type WorkspaceColor = 'blue' | 'violet' | 'teal' | 'amber' | 'rose';
export interface Workspace { id: string; name: string; note: string; color: WorkspaceColor; tabs: SavedTab[]; createdAt: number; updatedAt: number }
export interface Snapshot { id: string; createdAt: number; reason: 'automatic' | 'manual' | 'cleanup'; tabs: SavedTab[] }
export interface LibraryData { version: 1; workspaces: Workspace[]; snapshots: Snapshot[]; recovery: { enabled: boolean; intervalMinutes: number; retentionDays: number; lastError?: string } }
export interface RestoreProgress { total: number; completed: number; opened: number; reused: number; failed: number; status: 'running' | 'complete' | 'cancelled'; error?: string }
export interface ClosedEntry { id: string; title: string; closedAt: number; tabs: SavedTab[]; isWindow: boolean }
export const EMPTY_LIBRARY: LibraryData = { version: 1, workspaces: [], snapshots: [], recovery: { enabled: false, intervalMinutes: 15, retentionDays: 7 } };
export const COLORS: WorkspaceColor[] = ['blue', 'violet', 'teal', 'amber', 'rose'];
export function safeUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 8192) return null;
  try { const url = new URL(value); return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : null; } catch { return null; }
}
export function validateSavedTabs(value: unknown): SavedTab[] {
  if (!Array.isArray(value) || !value.length || value.length > 200) throw new Error('Select between 1 and 200 web tabs.');
  return value.map(tab => {
    const url = safeUrl(tab?.url);
    if (!url || typeof tab?.title !== 'string' || typeof tab?.pinned !== 'boolean' || !Number.isInteger(tab?.window) || tab.window < 0 || tab.window > 199) throw new Error('This collection contains an invalid tab.');
    return { url, title: tab.title.slice(0, 200), pinned: tab.pinned, window: tab.window };
  });
}
export function snapshotSignature(tabs: SavedTab[]): string { return JSON.stringify(tabs.map(({ url, pinned, window }) => [url, pinned, window])); }
export function pruneSnapshots(snapshots: Snapshot[], retentionDays: number, now = Date.now()): Snapshot[] {
  return snapshots.filter(s => s.createdAt >= now - retentionDays * 86400000).sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
}
export function duplicateGroups<T extends { id: number; url: string; pinned?: boolean; audible?: boolean; active?: boolean }>(tabs: T[]): T[][] {
  const groups = new Map<string, T[]>();
  for (const tab of tabs) { const url = safeUrl(tab.url); if (url) groups.set(url, [...(groups.get(url) || []), tab]); }
  return [...groups.values()].filter(group => group.length > 1).map(group => group.sort((a, b) => Number(!!b.pinned || !!b.audible || !!b.active) - Number(!!a.pinned || !!a.audible || !!a.active)));
}
