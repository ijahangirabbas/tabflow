/** Serialize event mutations so read/modify/write operations cannot overwrite each other. */
let pending: Promise<unknown> = Promise.resolve();
export function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = pending.then(task);
  pending = result.catch(error => console.error('[TabFlow]', error));
  return result;
}
