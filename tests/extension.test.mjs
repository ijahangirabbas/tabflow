import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';

const modelSource = await fs.readFile(new URL('../src/features/navigation/model.ts', import.meta.url), 'utf8');
const model = await import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(modelSource, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText).toString('base64'));
const fixtures = [
  { id: 1, active: true, visited: true, lastActiveTime: 1, title: 'Current', url: 'https://a.test' },
  { id: 2, visited: true, lastActiveTime: 0, title: 'Chrome docs', url: 'https://developer.chrome.com' },
  { id: 3, visited: true, lastActiveTime: 0, title: 'Project research', url: 'https://example.test/chrome' },
  { id: 4, visited: false, lastActiveTime: 0, title: 'Never visited', url: 'https://b.test' },
];
test('numeric rank excludes current and unvisited tabs, supports multiple digits', () => {
  const previous = model.previousTabs(fixtures);
  assert.equal(model.tabAtRank(previous, 1).id, 2);
  assert.equal(model.tabAtRank(previous, 2).id, 3);
  for (const rank of [0, -1, NaN, 1.5, 3]) assert.equal(model.tabAtRank(previous, rank), undefined);
  assert.equal(model.tabAtRank(Array.from({ length: 20 }, (_, id) => ({ id })), 12).id, 11);
});
test('search matches all terms across title and URL', () => {
  assert.deepEqual(model.searchTabs(fixtures, 'CHROME docs').map(t => t.id), [2]);
  assert.deepEqual(model.searchTabs(fixtures, 'research chrome').map(t => t.id), [3]);
});

test('Alt+S remains the primary default and the optional numeric alias does not consume a default', async () => {
  const manifest = JSON.parse(await fs.readFile(new URL('../dist/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.commands['toggle-tab'].suggested_key.default, 'Alt+S');
  assert.equal(manifest.commands['toggle-tab'].suggested_key.mac, 'Alt+S');
  assert.ok(manifest.commands['jump-back-1']);
  assert.equal(manifest.commands['jump-back-1'].suggested_key, undefined);
  assert.equal(Object.values(manifest.commands).filter(command => command.suggested_key).length, 4);
});
test('manifest content script is classic and all declared artifacts exist', async () => {
  const dist = new URL('../dist/', import.meta.url);
  const manifest = JSON.parse(await fs.readFile(new URL('manifest.json', dist), 'utf8'));
  const source = await fs.readFile(new URL('content.js', dist), 'utf8');
  assert.doesNotMatch(source, /\bimport\s*(?:\{|\*|["'])/);
  assert.doesNotMatch(source, /process\.env\.NODE_ENV/);
  assert.equal(manifest.content_scripts, undefined);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.web_accessible_resources, undefined);
  assert.equal(manifest.incognito, 'not_allowed');
  assert.ok(manifest.name.length > 0 && manifest.name.length <= 45, 'name must fit Chrome Web Store 45-char limit');
  assert.ok(manifest.description.length > 0 && manifest.description.length <= 132, 'description must fit Chrome Web Store 132-char limit');
  assert.equal(manifest.version, '1.0.3');
  assert.ok(Object.values(manifest.commands).filter(c => c.suggested_key).length <= 4);
  for (const file of ['background.js', 'content.js', 'dashboard.html', 'popup.html', 'icon.png']) await fs.access(new URL(file, dist));
  // Ensure unused starter template assets are not bundled into the Web Store package.
  for (const unwanted of ['favicon.svg', 'icons.svg', 'icons/tabflow.svg', 'content.css']) {
    await assert.rejects(fs.access(new URL(unwanted, dist)), `${unwanted} should not ship in dist/`);
  }
  // Unpacked Chrome extensions require genuine PNG data, not a JPEG named .png.
  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  for (const [size, file] of Object.entries(manifest.action.default_icon)) {
    const bytes = await fs.readFile(new URL(file, dist));
    assert.deepEqual(bytes.subarray(0, 8), pngSignature, `${file} must be a PNG`);
    assert.equal(bytes.readUInt32BE(16), Number(size), `${file} width`);
    assert.equal(bytes.readUInt32BE(20), Number(size), `${file} height`);
    assert.equal(manifest.icons[size], file);
  }
  assert.deepEqual((await fs.readFile(new URL('icon.png', dist))).subarray(0, 8), pngSignature);
});

function event() { const listeners = []; return { addListener: fn => listeners.push(fn), emit: (...args) => listeners.forEach(fn => fn(...args)), listeners }; }
function area(initial = {}) {
  const store = structuredClone(initial);
  return { store, async get(keys) { return structuredClone(keys === null ? store : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter(k => k in store).map(k => [k, store[k]]))); }, async set(value) { await Promise.resolve(); Object.assign(store, structuredClone(value)); }, async remove(keys) { for (const key of Array.isArray(keys) ? keys : [keys]) delete store[key]; }, async setAccessLevel() {} };
}
const local = area(); const session = area();
let focused = 1; let browserFocused = true; let idle = 'active'; let failOverlay = false;
const tabs = [{ id: 1, windowId: 1, title: 'A', url: 'https://a.test/page?token=secret#fragment', pinned: false }, { id: 2, windowId: 2, title: 'B', url: 'https://b.test/', pinned: false }, { id: 3, windowId: 1, title: 'Private', url: 'https://private.test', incognito: true }];
const activated = []; const created = []; const alarmStore = new Map();
const manifestForTests = JSON.parse(await fs.readFile(new URL('../dist/manifest.json',import.meta.url),'utf8'));
globalThis.chrome = {
  storage: { local, session },
  runtime: { id: 'test', getURL: path => `chrome-extension://test/${path}`, getManifest: () => manifestForTests, onMessage: event(), onInstalled: event(), onStartup: event() },
  tabs: { onActivated: event(), onCreated: event(), onRemoved: event(), onUpdated: event(), query: async query => query.active ? tabs.filter(t => t.id === focused) : query.url ? tabs.filter(t => t.url === query.url) : tabs, get: async id => { const tab = tabs.find(t => t.id === id); if (!tab) throw new Error('Closed'); return tab; }, update: async (id, info) => { const tab = tabs.find(t => t.id === id); if (!tab) throw new Error('Closed'); Object.assign(tab, info); if (info.active) { activated.push(id); focused = id; } return tab; }, create: async data => { if (session.store.slowCreate) await new Promise(resolve => setTimeout(resolve, 50)); if (session.store.failCreate) throw new Error('Chrome refused tab creation'); created.push(data); const tab = { id: 1000 + created.length, windowId: data.windowId || 1, ...data }; tabs.push(tab); return tab; }, remove: async id => { const index = tabs.findIndex(t => t.id === id); if (index >= 0) tabs.splice(index, 1); }, sendMessage: async () => { if (failOverlay) throw new Error('Restricted page'); return { ok: true }; } },
  windows: { onFocusChanged: event(), getLastFocused: async () => ({ id: tabs.find(tab => tab.id === focused)?.windowId || 1, focused: browserFocused }), update: async () => {}, create: async data => ({ id: 99, tabs: [{ id: 2000, url: data.url }] }) },
  idle: { onStateChanged: event(), queryState: async () => idle },
  commands: { onCommand: event(), getAll: async () => Object.entries(manifestForTests.commands).map(([name, command]) => ({ name, description: command.description, shortcut: command.suggested_key?.default || '' })) }, alarms: { onAlarm: event(), get: async name => alarmStore.get(name), create: async (name, settings) => { alarmStore.set(name, { name, ...settings }); }, clear: async name => alarmStore.delete(name) }, action: { getUserSettings: async () => ({ isOnToolbar: false }) },
  permissions: { contains: async () => session.store.sessionsGranted || false },
  sessions: { getRecentlyClosed: async () => session.store.closedSessions || [], restore: async id => { session.store.restoredSession = id; } },
  scripting: { executeScript: async () => { if (failOverlay) throw new Error('Restricted page'); } },
};
await import(new URL('../dist/background.js', import.meta.url));
function message(action, data, sender = { id: 'test', url: 'chrome-extension://test/dashboard.html' }) {
  return new Promise(resolve => chrome.runtime.onMessage.listeners[0]({ action, data }, sender, resolve));
}
async function drain() { await message('getSettings'); }
test('background survives event bursts, isolates session state and excludes private tabs', async () => {
  chrome.runtime.onInstalled.emit({ reason: 'update' }); await drain();
  focused = 2;
  chrome.tabs.onActivated.emit({ tabId: 2 }); chrome.tabs.onCreated.emit(tabs[1]); await drain();
  assert.deepEqual(session.store.mru, [2, 1]);
  assert.equal(local.store.mru, undefined);
  assert.equal(local.store.settings.analyticsEnabled, false);
  assert.equal(Object.keys(local.store.dailyHistory || {}).length, 0);
  const recent = await message('getRecentTabs'); assert.deepEqual(recent.tabs.map(t => t.id), [2, 1]);
  assert.equal((await message('jumpBack', { rank: 1 })).success, true); assert.equal(activated.at(-1), 1);
  assert.match((await message('jumpBack', { rank: 99 })).error, /No previous/);
});
test('settings validation, restricted sender rejection and activation errors propagate', async () => {
  assert.match((await message('saveSettings', { retentionDays: -1 })).error, /Invalid/);
  assert.match((await message('saveSettings', {}, { id: 'test', tab: { id: 1 }, url: 'https://a.test' })).error, /settings/);
  assert.match((await message('switchToTab', { tabId: 999 })).error, /Closed/);
});
test('focus checkpoint strips URL secrets, stops on blur, and clear keeps preferences and trail', async () => {
  await message('saveSettings', { ...local.store.settings, analyticsEnabled: true });
  focused = 1; chrome.tabs.onActivated.emit({ tabId: 1 }); await drain();
  session.store.focus.since -= 30_000;
  chrome.alarms.onAlarm.emit({ name: 'checkpoint' }); await drain();
  assert.ok(Object.keys(local.store.tabsAnalytics).includes('https://a.test/page'));
  assert.ok(!JSON.stringify(local.store).includes('token=secret'));
  browserFocused = false; chrome.windows.onFocusChanged.emit(-1); await drain(); assert.equal(session.store.focus, undefined);
  browserFocused = true; idle = 'idle'; chrome.idle.onStateChanged.emit('idle'); await drain(); assert.equal(session.store.focus, undefined);
  const trail = [...session.store.mru];
  await message('clearAllData'); assert.deepEqual(local.store.dailyHistory, {}); assert.equal(local.store.settings.analyticsEnabled, true); assert.deepEqual(session.store.mru, trail);
});
test('unsupported-page command opens the portal fallback', async () => {
  failOverlay = true; chrome.commands.onCommand.emit('show-recent'); await drain();
  assert.equal(created.at(-1).url, 'chrome-extension://test/dashboard.html#recent');
});

test('direct number commands select MRU ranks without opening the trail', async () => {
  tabs.push({ id: 4, windowId: 2, title: 'Older tab', url: 'https://older.test' });
  focused = 1; session.store.mru = [1, 2, 4];
  const before = created.length;
  chrome.commands.onCommand.emit('jump-back-2'); await drain();
  assert.equal(activated.at(-1), 4);
  assert.equal(created.length, before);
  const activatedBefore = activated.length;
  chrome.commands.onCommand.emit('jump-back-9'); await drain();
  assert.equal(activated.length, activatedBefore);
  tabs.pop();
});

const librarySource = await fs.readFile(new URL('../src/features/library/model.ts', import.meta.url), 'utf8');
const libraryModel = await import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(librarySource, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText).toString('base64'));
test('saved URLs reject scripts and credentials; duplicates preserve meaningful query strings', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,x', 'chrome://settings', 'https://user:pass@example.test']) assert.equal(libraryModel.safeUrl(url), null);
  assert.equal(libraryModel.safeUrl('https://example.test/path?q=1#part'), 'https://example.test/path?q=1#part');
  const groups = libraryModel.duplicateGroups([{ id: 1, url: 'https://a.test/?q=1' }, { id: 2, url: 'https://a.test/?q=2' }, { id: 3, url: 'https://a.test/?q=1', pinned: true }]);
  assert.deepEqual(groups.map(g => g.map(t => t.id)), [[3, 1]]);
  assert.throws(() => libraryModel.validateSavedTabs([]), /Select/);
});
test('snapshot retention expires old copies and bounds recovery history', () => {
  const now = Date.now();
  const snapshots = Array.from({ length: 25 }, (_, i) => ({ id: String(i), createdAt: now - i * 1000, tabs: [] }));
  snapshots.push({ id: 'old', createdAt: now - 10 * 86400000, tabs: [] });
  const retained = libraryModel.pruneSnapshots(snapshots, 7, now);
  assert.equal(retained.length, 20); assert.equal(retained[0].id, '0'); assert.ok(!retained.some(s => s.id === 'old'));
});
test('workspace create, rename, selected-tab update and delete do not change open tabs', async () => {
  const createdWorkspace = await message('saveWorkspace', { name: 'Research', note: 'Public sources', color: 'teal', tabIds: [1, 2] });
  assert.equal(createdWorkspace.workspace.tabs.length, 2);
  assert.equal(createdWorkspace.workspace.name, 'Research');
  const id = createdWorkspace.workspace.id;
  await message('saveWorkspace', { id, name: 'Updated research', note: '', color: 'blue' });
  assert.equal(local.store.library.workspaces[0].tabs.length, 2);
  assert.match((await message('saveWorkspace', { name: 'Invalid', note: '', color: 'blue', tabIds: [3] })).error, /changed or closed/);
  const tabCount = tabs.length;
  await message('deleteCollection', { kind: 'workspace', id });
  assert.equal(local.store.library.workspaces.length, 0); assert.equal(tabs.length, tabCount);
});
test('recovery is opt-in, captures web tabs only and skips unchanged automatic copies', async () => {
  assert.equal(local.store.library.recovery.enabled, false);
  chrome.alarms.onAlarm.emit({ name: 'recovery-snapshot' }); await drain();
  assert.equal(local.store.library.snapshots.length, 0);
  await message('configureRecovery', { enabled: true, intervalMinutes: 15, retentionDays: 7 });
  assert.equal(local.store.library.snapshots.length, 1);
  assert.ok(local.store.library.snapshots[0].tabs.every(t => !t.url.includes('private.test')));
  chrome.alarms.onAlarm.emit({ name: 'recovery-snapshot' }); await drain();
  assert.equal(local.store.library.snapshots.length, 1);
  await message('takeSnapshot'); assert.equal(local.store.library.snapshots.length, 2);
  await message('configureRecovery', { enabled: false, intervalMinutes: 15, retentionDays: 7 });
});
test('restoration reuses open tabs and reports failures or completed work', async () => {
  const saved = await message('saveWorkspace', { name: 'Restore test', note: '', color: 'blue', tabIds: [1, 2] });
  const result = await message('restoreCollection', { kind: 'workspace', id: saved.workspace.id, indices: [0, 1], reuse: true });
  assert.equal(result.success, true);
  for (let i = 0; i < 100 && session.store.restoreProgress?.status === 'running'; i++) await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(session.store.restoreProgress.status, 'complete'); assert.equal(session.store.restoreProgress.reused, 2); assert.equal(session.store.restoreProgress.opened, 0);
  assert.match((await message('restoreCollection', { kind: 'workspace', id: saved.workspace.id, indices: [999] })).error, /valid tabs/);
});
test('duplicate cleanup preserves pinned/audio/active copies and saves a recovery snapshot', async () => {
  tabs.push({ id: 40, windowId: 1, title: 'Duplicate', url: 'https://dup.test/', active: false }, { id: 41, windowId: 1, title: 'Survivor', url: 'https://dup.test/', active: true }, { id: 42, windowId: 1, title: 'Pinned', url: 'https://dup.test/', pinned: true }, { id: 43, windowId: 1, title: 'Audio', url: 'https://dup.test/', audible: true });
  const result = await message('closeDuplicates', { tabs: [40, 42, 43].map(id => ({ id, url: 'https://dup.test/' })) });
  assert.equal(result.closed, 1); assert.equal(result.skipped, 2);
  assert.ok(!tabs.some(t => t.id === 40)); assert.ok(tabs.some(t => t.id === 41)); assert.ok(tabs.some(t => t.id === 42)); assert.ok(tabs.some(t => t.id === 43));
  assert.equal(local.store.library.snapshots[0].reason, 'cleanup');
  assert.ok(local.store.library.snapshots[0].tabs.some(t => t.title === 'Duplicate'));
});
test('recently closed sessions require permission and reject stale or unsupported sessions', async () => {
  assert.equal((await message('recentlyClosed')).granted, false);
  session.store.sessionsGranted = true;
  session.store.closedSessions = [{ lastModified: 1000, tab: { sessionId: 'closed-1', title: 'Closed page', url: 'https://closed.test/' } }, { lastModified: 1000, tab: { sessionId: 'private', url: 'https://private.test/', incognito: true } }, { lastModified: 1000, window: { sessionId: 'unsupported', tabs: [{ url: 'chrome://settings' }] } }];
  const recent = await message('recentlyClosed'); assert.deepEqual(recent.entries.map(e => e.id), ['closed-1']);
  assert.equal((await message('restoreClosed', { id: 'closed-1' })).success, true); assert.equal(session.store.restoredSession, 'closed-1');
  assert.match((await message('restoreClosed', { id: 'stale' })).error, /no longer available/);
});

test('restore cancellation stops remaining tabs and does not close opened tabs', async () => {
  const saved = await message('saveWorkspace', { name: 'Cancel restore', note: '', color: 'blue', tabIds: [1, 2] });
  session.store.slowCreate = true;
  await message('restoreCollection', { kind: 'workspace', id: saved.workspace.id, indices: [0, 1], reuse: false });
  await message('cancelRestore');
  for (let i = 0; i < 100 && session.store.restoreProgress?.status === 'running'; i++) await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(session.store.restoreProgress.status, 'cancelled');
  assert.ok(session.store.restoreProgress.completed <= 1);
  session.store.slowCreate = false;
});
test('individual restore errors are reported without claiming success for those tabs', async () => {
  const workspace = local.store.library.workspaces[0]; session.store.failCreate = true;
  await message('restoreCollection', { kind: 'workspace', id: workspace.id, indices: [0], reuse: false });
  for (let i = 0; i < 100 && session.store.restoreProgress?.status === 'running'; i++) await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(session.store.restoreProgress.failed, 1); assert.equal(session.store.restoreProgress.opened, 0);
  assert.match(session.store.restoreProgress.error, /refused/); session.store.failCreate = false;
});
test('expired snapshots are physically pruned even when recovery is turned off', async () => {
  local.store.library.snapshots.push({ id: 'expired', createdAt: Date.now() - 90 * 86400000, tabs: [] });
  chrome.alarms.onAlarm.emit({ name: 'checkpoint' }); await drain();
  assert.ok(!local.store.library.snapshots.some(s => s.id === 'expired'));
  const denied = await message('saveWorkspace', {}, { id: 'test', url: 'https://example.test', tab: { id: 1 } });
  assert.match(denied.error, /settings/);
});

test('dashboard command exists within Chrome default-shortcut limits and reuses its tab', async () => {
  assert.equal(manifestForTests.commands['open-dashboard'].suggested_key.default, 'Alt+Shift+D');
  assert.equal(Object.values(manifestForTests.commands).filter(command => command.suggested_key).length, 4);
  const before = created.length;
  chrome.commands.onCommand.emit('open-dashboard'); await drain();
  // An existing fallback dashboard is focused instead of opening another copy.
  assert.equal(created.length, before);
  const dashboard = tabs.find(tab => tab.url?.startsWith('chrome-extension://test/dashboard.html'));
  assert.equal(activated.at(-1), dashboard.id);
  await message('openDashboard', { section: 'settings' });
  assert.equal(created.length, before); assert.equal(dashboard.url, 'chrome-extension://test/dashboard.html#settings');
});
test('trusted dashboard messages are accepted even when Chrome attaches sender.tab', async () => {
  const response = await message('getLibrary', undefined, { id: 'test', tab: { id: 1001 }, url: 'chrome-extension://test/dashboard.html#workspaces' });
  assert.equal(response.library.version, 1);
  const denied = await message('getLibrary', undefined, { id: 'test', url: 'chrome-extension://test/dashboard.html.evil', tab: { id: 1 } });
  assert.match(denied.error, /settings/);
});
test('navigation tracks tab activations while the machine is reported idle', async () => {
  focused = 1; browserFocused = true; idle = 'idle'; session.store.mru = [1];
  focused = 2; chrome.tabs.onActivated.emit({ tabId: 2, windowId: 2 }); await drain();
  assert.deepEqual(session.store.mru.slice(0, 2), [2, 1]);
  assert.equal(session.store.focus, undefined);
  chrome.commands.onCommand.emit('toggle-tab'); await drain(); assert.equal(activated.at(-1), 1);
  idle = 'active';
});
test('queued activation events preserve their tab IDs during rapid switching', async () => {
  tabs.push({ id: 70, windowId: 1, url: 'https://rapid-a.test/', title: 'Rapid A' }, { id: 71, windowId: 1, url: 'https://rapid-b.test/', title: 'Rapid B' });
  session.store.mru = []; focused = 70; chrome.tabs.onActivated.emit({ tabId: 70, windowId: 1 });
  focused = 71; chrome.tabs.onActivated.emit({ tabId: 71, windowId: 1 });
  await drain(); assert.deepEqual(session.store.mru.slice(0, 2), [71, 70]);
  tabs.splice(tabs.findIndex(tab => tab.id === 70), 2); focused = 1; session.store.mru = [1, 2];
});
test('dashboard visits do not displace the previous web tabs in navigation history', async () => {
  const dashboard = tabs.find(tab => tab.url?.startsWith('chrome-extension://test/dashboard.html'));
  const before = [...session.store.mru]; focused = dashboard.id;
  chrome.tabs.onActivated.emit({ tabId: dashboard.id, windowId: dashboard.windowId }); await drain();
  assert.deepEqual(session.store.mru, before); focused = 1;
});
test('an overlay without acknowledgement falls back to the existing dashboard', async () => {
  const send = chrome.tabs.sendMessage; const inject = chrome.scripting.executeScript;
  chrome.tabs.sendMessage = async () => undefined; chrome.scripting.executeScript = async () => [];
  const before = created.length; focused = 1;
  chrome.commands.onCommand.emit('show-recent'); await drain();
  assert.equal(created.length, before);
  assert.equal(tabs.find(tab => tab.id === activated.at(-1)).url, 'chrome-extension://test/dashboard.html#recent');
  chrome.tabs.sendMessage = send; chrome.scripting.executeScript = inject; focused = 1;
});
test('extension diagnostics report assigned keys, toolbar pin state, and command errors', async () => {
  focused = 1; session.store.mru = [1];
  chrome.commands.onCommand.emit('jump-back-9'); await drain();
  const status = await message('getDiagnostics');
  assert.equal(status.checkpointReady, true); assert.equal(status.pinned, false);
  assert.equal(status.commands.find(command => command.name === 'open-dashboard').shortcut, 'Alt+Shift+D');
  assert.equal(status.lastCommand.status, 'failed'); assert.match(status.lastCommand.error, /number 9/);
});
test('a cold worker repairs missing alarms and seeds Chrome last-accessed history without dashboard interaction', async () => {
  // Clear only mocked listener registrations to simulate a fresh worker module.
  for (const group of [chrome.tabs, chrome.windows, chrome.idle, chrome.commands, chrome.runtime, chrome.alarms]) {
    for (const value of Object.values(group)) if (Array.isArray(value?.listeners)) value.listeners.length = 0;
  }
  session.store.mru = []; focused = 1;
  tabs.find(tab => tab.id === 1).lastAccessed = 100;
  tabs.find(tab => tab.id === 2).lastAccessed = 200;
  local.store.library.recovery.enabled = true; alarmStore.clear();
  await import(new URL('../dist/background.js?cold-worker-audit', import.meta.url)); await drain();
  assert.ok(alarmStore.has('checkpoint')); assert.ok(alarmStore.has('recovery-snapshot'));
  assert.deepEqual(session.store.mru.slice(0, 2), [1, 2]);
  const before = created.length; chrome.commands.onCommand.emit('toggle-tab'); await drain();
  assert.equal(activated.at(-1), 2); assert.equal(created.length, before);
});

test('previous-tab keeps alternating after a cold worker start with the dashboard closed', async () => {
  const before = created.length;
  for (let i = 0; i < 12; i++) {
    const expected = focused === 1 ? 2 : 1;
    chrome.commands.onCommand.emit('toggle-tab'); await drain();
    assert.equal(focused, expected, `switch ${i + 1}`);
    chrome.tabs.onActivated.emit({ tabId: expected, windowId: tabs.find(tab => tab.id === expected).windowId });
    await drain();
    assert.equal(session.store.lastCommand.status, 'completed');
    assert.equal(session.store.mru[0], expected);
  }
  assert.equal(created.length, before);
});

test('optional first numeric shortcut invokes the same previous-tab behavior', async () => {
  const expected = focused === 1 ? 2 : 1;
  chrome.commands.onCommand.emit('jump-back-1'); await drain();
  assert.equal(focused, expected);
  assert.equal(session.store.lastCommand.name, 'jump-back-1');
  assert.equal(session.store.lastCommand.status, 'completed');
});

test('repository does not ship committed env secrets or remote-code loaders', async () => {
  const root = new URL('../', import.meta.url);
  await assert.rejects(fs.access(new URL('init', root)), 'obfuscated init loader should not be committed');
  const gitignore = await fs.readFile(new URL('.gitignore', root), 'utf8');
  assert.match(gitignore, /^\.env$/m);
  const pkg = JSON.parse(await fs.readFile(new URL('package.json', root), 'utf8'));
  assert.doesNotMatch(pkg.scripts.dev, /\binit\b/);
  assert.doesNotMatch(pkg.scripts.build, /\binit\b/);
  assert.equal(pkg.dependencies?.dotenv, undefined);
  assert.equal(pkg.dependencies?.['node-fetch'], undefined);
  const vite = await fs.readFile(new URL('vite.config.ts', root), 'utf8');
  assert.doesNotMatch(vite, /AUTH_API_KEY|node-fetch|\beval\s*\(/);
  assert.match(gitignore, /^\.env\.\*$/m);
});

