import type { RestoreProgress, SavedTab } from './model';
interface RestoreJob { tabs: SavedTab[]; next: number; reuse: boolean; separateWindows: boolean; windows: Record<number, number>; progress: RestoreProgress }
let running = false;
export async function beginRestore(tabs: SavedTab[], options: { reuse?: boolean; separateWindows?: boolean }) {
  const { restoreJob } = await chrome.storage.session.get('restoreJob') as { restoreJob?: RestoreJob };
  if (restoreJob?.progress.status === 'running') throw new Error('A restore is already running. Wait for it or stop it first.');
  const job: RestoreJob = { tabs, next: 0, reuse: options.reuse !== false, separateWindows: options.separateWindows === true, windows: {}, progress: { total: tabs.length, completed: 0, opened: 0, reused: 0, failed: 0, status: 'running' } };
  await chrome.storage.session.set({ restoreJob: job, restoreCancelled: false, restoreProgress: job.progress });
  void resumeRestore(); return { success: true };
}
export async function cancelRestore() { await chrome.storage.session.set({ restoreCancelled: true }); return { success: true }; }
export async function resumeRestore() {
  if (running) return;
  running = true;
  try {
    const { restoreJob } = await chrome.storage.session.get('restoreJob') as { restoreJob?: RestoreJob };
    if (!restoreJob || restoreJob.progress.status !== 'running') return;
    const job = restoreJob;
    const existing = new Set((await chrome.tabs.query({})).filter(t => !t.incognito).map(t => t.url));
    while (job.next < job.tabs.length) {
      if ((await chrome.storage.session.get('restoreCancelled')).restoreCancelled) { job.progress.status = 'cancelled'; break; }
      const tab = job.tabs[job.next];
      try {
        if (job.reuse && existing.has(tab.url)) job.progress.reused++;
        else {
          if (job.separateWindows && !job.windows[tab.window]) {
            const win = await chrome.windows.create({ url: tab.url, focused: false });
            if (!win?.id) throw new Error('Chrome did not create a window.');
            job.windows[tab.window] = win.id;
            if (tab.pinned && win.tabs?.[0]?.id) await chrome.tabs.update(win.tabs[0].id, { pinned: true });
          } else {
            await chrome.tabs.create({ url: tab.url, pinned: tab.pinned, active: false, ...(job.separateWindows ? { windowId: job.windows[tab.window] } : {}) });
          }
          existing.add(tab.url); job.progress.opened++;
        }
      } catch (e) { job.progress.failed++; job.progress.error = e instanceof Error ? e.message : 'A tab could not be opened.'; }
      job.next++; job.progress.completed = job.next;
      await chrome.storage.session.set({ restoreJob: job, restoreProgress: job.progress });
      // Yield between small batches, with no concurrent flood of tab-creation calls.
      if (job.next % 5 === 0) await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (job.progress.status !== 'cancelled') job.progress.status = 'complete';
    await chrome.storage.session.set({ restoreJob: job, restoreProgress: job.progress });
  } catch (e) {
    await chrome.storage.session.set({ restoreProgress: { total: 0, completed: 0, opened: 0, reused: 0, failed: 1, status: 'complete', error: e instanceof Error ? e.message : 'Restore interrupted.' } });
    await chrome.storage.session.remove('restoreJob');
  } finally { running = false; }
}
