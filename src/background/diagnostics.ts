import { getStorage } from '../shared/storage';
export async function diagnostics() {
  const [data, commands, checkpoint, userSettings, session] = await Promise.all([
    getStorage(), chrome.commands.getAll(), chrome.alarms.get('checkpoint'),
    chrome.action.getUserSettings().catch(() => null), chrome.storage.session.get('lastCommand'),
  ]);
  return { version: chrome.runtime.getManifest().version, extensionId: chrome.runtime.id, checkpointReady: !!checkpoint,
    pinned: userSettings?.isOnToolbar ?? null, recentTabCount: data.mru.length, commands: commands.map(({ name, shortcut }) => ({ name, shortcut })), lastCommand: session.lastCommand || null };
}
