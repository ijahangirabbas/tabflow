import { COLORS, EMPTY_LIBRARY, pruneSnapshots, safeUrl, snapshotSignature, validateSavedTabs, type LibraryData, type SavedTab, type Workspace } from './model';
export async function getLibrary(): Promise<LibraryData> {
  const { library } = await chrome.storage.local.get('library');
  const data = library as LibraryData | undefined;
  return data?.version === 1 ? { ...data, snapshots: pruneSnapshots(data.snapshots, data.recovery.retentionDays) } : structuredClone(EMPTY_LIBRARY);
}
async function putLibrary(data: LibraryData) {
  if (new TextEncoder().encode(JSON.stringify(data)).length > 3_000_000) throw new Error('Your library is full. Export and remove older workspaces or snapshots before saving more.');
  await chrome.storage.local.set({ library: data });
}
export async function captureTabs(ids?: number[]): Promise<SavedTab[]> {
  const tabs = await chrome.tabs.query({});
  const windows = new Map<number, number>();
  return tabs.filter(tab => !tab.incognito && safeUrl(tab.url) && (!ids || ids.includes(tab.id!))).sort((a, b) => a.windowId - b.windowId || a.index - b.index).map(tab => {
    if (!windows.has(tab.windowId)) windows.set(tab.windowId, windows.size);
    return { url: safeUrl(tab.url)!, title: (tab.title || 'Untitled').slice(0, 200), pinned: !!tab.pinned, window: windows.get(tab.windowId)! };
  });
}
export async function saveWorkspace(value: any) {
  if (typeof value?.name !== 'string' || !value.name.trim() || value.name.trim().length > 60 || typeof value.note !== 'string' || value.note.length > 240 || !COLORS.includes(value.color)) throw new Error('Use a workspace name of 1–60 characters, a note up to 240 characters, and a valid color.');
  const data = await getLibrary();
  const existing = value.id ? data.workspaces.find(w => w.id === value.id) : undefined;
  if (value.id && !existing) throw new Error('This workspace no longer exists. Refresh and try again.');
  if (!existing && data.workspaces.length >= 30) throw new Error('You can save up to 30 workspaces.');
  let tabs = existing?.tabs;
  if (value.tabIds !== undefined) {
    if (!Array.isArray(value.tabIds) || !value.tabIds.every(Number.isSafeInteger)) throw new Error('Invalid tab selection.');
    const captured = await captureTabs(value.tabIds);
    if (captured.length !== new Set(value.tabIds).size) throw new Error('Some selected tabs changed or closed. Refresh your selection before saving.');
    tabs = validateSavedTabs(captured);
  }
  if (!tabs) throw new Error('Select at least one web tab.');
  const workspace: Workspace = { id: existing?.id || crypto.randomUUID(), name: value.name.trim(), note: value.note.trim(), color: value.color, tabs, createdAt: existing?.createdAt || Date.now(), updatedAt: Date.now() };
  data.workspaces = [workspace, ...data.workspaces.filter(w => w.id !== workspace.id)];
  await putLibrary(data); return { workspace };
}
export async function deleteCollection(value: any) {
  const data = await getLibrary();
  if (value?.kind === 'workspace') data.workspaces = data.workspaces.filter(w => w.id !== value.id);
  else if (value?.kind === 'snapshot') data.snapshots = data.snapshots.filter(s => s.id !== value.id);
  else throw new Error('Invalid collection.');
  await putLibrary(data); return { success: true };
}
export async function takeSnapshot(reason: 'automatic' | 'manual' | 'cleanup' = 'manual') {
  const data = await getLibrary();
  if (reason === 'automatic' && !data.recovery.enabled) return { skipped: true };
  const tabs = await captureTabs();
  if (!tabs.length) return { skipped: true };
  if (tabs.length > 200) {
    if (reason === 'automatic') { data.recovery.lastError = 'Automatic backup paused: more than 200 web tabs are open. Save selected tabs as workspaces.'; await putLibrary(data); return { skipped: true }; }
    throw new Error('Snapshots support up to 200 web tabs. Save selected tabs as workspaces instead.');
  }
  if (reason === 'automatic' && data.snapshots[0] && snapshotSignature(tabs) === snapshotSignature(data.snapshots[0].tabs)) {
    if (data.recovery.lastError) { delete data.recovery.lastError; await putLibrary(data); }
    return { skipped: true };
  }
  const snapshot = { id: crypto.randomUUID(), createdAt: Date.now(), reason, tabs };
  data.snapshots = pruneSnapshots([snapshot, ...data.snapshots], data.recovery.retentionDays);
  delete data.recovery.lastError;
  await putLibrary(data); return { snapshot };
}
export async function configureRecovery(value: any) {
  if (typeof value?.enabled !== 'boolean' || ![5, 15, 30, 60].includes(value.intervalMinutes) || ![1, 7, 14, 30].includes(value.retentionDays)) throw new Error('Invalid recovery preferences.');
  const data = await getLibrary();
  data.recovery = { enabled: value.enabled, intervalMinutes: value.intervalMinutes, retentionDays: value.retentionDays };
  data.snapshots = pruneSnapshots(data.snapshots, value.retentionDays);
  await putLibrary(data);
  await chrome.alarms.clear('recovery-snapshot');
  if (value.enabled) { await chrome.alarms.create('recovery-snapshot', { periodInMinutes: value.intervalMinutes }); await takeSnapshot('automatic'); }
  return { success: true };
}
export async function restoreCollection(value: any) {
  const data = await getLibrary();
  const collection = value?.kind === 'workspace' ? data.workspaces.find(w => w.id === value.id) : value?.kind === 'snapshot' ? data.snapshots.find(s => s.id === value.id) : undefined;
  if (!collection || !Array.isArray(value.indices) || !value.indices.length || !value.indices.every((i: unknown) => Number.isSafeInteger(i) && Number(i) >= 0 && Number(i) < collection.tabs.length)) throw new Error('Select valid tabs from an existing collection.');
  return { tabs: validateSavedTabs([...new Set<number>(value.indices)].map(i => collection.tabs[i])) };
}
export async function pruneLibrary() {
  const { library } = await chrome.storage.local.get('library') as { library?: LibraryData };
  if (library?.version !== 1) return;
  const snapshots = pruneSnapshots(library.snapshots, library.recovery.retentionDays);
  if (snapshots.length !== library.snapshots.length) await putLibrary({ ...library, snapshots });
}
