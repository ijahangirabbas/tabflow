export async function request<T = { success?: boolean }>(action: string, data?: unknown): Promise<T> {
  if (!isExtension()) throw new Error('Load the dist folder in Chrome to use your real tabs and save changes.');
  const result = await chrome.runtime.sendMessage({ action, data });
  if (!result) throw new Error('TabFlow did not respond. Reload the extension and try again.');
  if (result.error) throw new Error(result.error);
  return result as T;
}
export const isExtension = () => typeof chrome !== 'undefined' && !!chrome.runtime?.id;
