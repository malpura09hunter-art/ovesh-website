const { app, BrowserWindow, ipcMain, dialog, shell, Tray, Menu, nativeImage, session } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const https = require('https');
const crypto = require('crypto');
const chokidar = require('chokidar');

const CLOUD_ORIGIN = (process.env.OV_CLOUD_ORIGIN || 'https://oveshmalpura.tech').replace(/\/$/, '');
const CLOUD_HOME = CLOUD_ORIGIN + '/oveshcloud/';
const API_URL = CLOUD_ORIGIN + '/api/oveshcloud-pc-backup';
const MAX_FILE_BYTES = 5 * 1024 * 1024 * 1024;
app.setName('OV Desktop');

let mainWindow;
let loginWindow;
let tray;
let watchers = new Map();
let queue = new Map();
let processing = false;
let quotaBlocked = false;
let state = {
  folders: [],
  paused: false,
  synced: {},
  storage: { quotaBytes: 10_000_000_000, usedBytes: 0, remainingBytes: 10_000_000_000, fileCount: 0 },
  syncStatus: 'Not connected',
  currentFile: '',
  lastError: '',
  lastSyncedAt: null
};

function stateFile() { return path.join(app.getPath('userData'), 'backup-state.json'); }
async function loadState() {
  try {
    const saved = JSON.parse(await fsp.readFile(stateFile(), 'utf8'));
    state = { ...state, ...saved, folders: Array.isArray(saved.folders) ? saved.folders : [], synced: saved.synced || {} };
  } catch {}
}
async function saveState() {
  await fsp.mkdir(path.dirname(stateFile()), { recursive: true });
  const temp = stateFile() + '.tmp';
  await fsp.writeFile(temp, JSON.stringify(state, null, 2), { mode: 0o600 });
  await fsp.rename(temp, stateFile());
}
function publicState() {
  return {
    folders: state.folders,
    paused: state.paused,
    storage: state.storage,
    syncStatus: state.syncStatus,
    currentFile: state.currentFile,
    lastError: state.lastError,
    lastSyncedAt: state.lastSyncedAt,
    queuedCount: queue.size
  };
}
function emitState() {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('backup:state', publicState());
  if (tray) tray.setToolTip('OV Desktop — ' + state.syncStatus);
}
async function cloudCookie() {
  const cookies = await session.defaultSession.cookies.get({ url: CLOUD_ORIGIN, name: 'ovesh_cloud_session' });
  return cookies[0] || null;
}
async function apiRequest(body) {
  const cookie = await cloudCookie();
  if (!cookie) throw new Error('Sign in to OV CLOUD to continue.');
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie.name + '=' + cookie.value },
    body: JSON.stringify(body)
  });
  let data;
  try { data = await response.json(); } catch { throw new Error('OV CLOUD returned an unreadable response.'); }
  if (!response.ok || data.ok === false) {
    const error = new Error(data.error || 'OV CLOUD request failed.');
    error.code = data.code || '';
    error.status = response.status;
    throw error;
  }
  return data;
}
async function refreshStorage() {
  const result = await apiRequest({ action: 'status' });
  state.storage = result.storage;
  quotaBlocked = false;
  await saveState();
  emitState();
  return result.storage;
}
function httpsPut(urlString, filePath, size, contentType) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlString);
    const request = https.request(url, {
      method: 'PUT',
      headers: { 'Content-Type': contentType || 'application/octet-stream', 'Content-Length': String(size) }
    }, response => {
      response.resume();
      if (response.statusCode >= 200 && response.statusCode < 300) resolve();
      else reject(new Error('Storage upload failed (HTTP ' + response.statusCode + ').'));
    });
    request.on('error', reject);
    const stream = fs.createReadStream(filePath);
    stream.on('error', reject);
    stream.pipe(request);
  });
}
async function waitUntilStable(filePath) {
  let previous = -1, stable = 0;
  for (let i = 0; i < 12; i++) {
    const stat = await fsp.stat(filePath);
    if (!stat.isFile()) throw new Error('Not a regular file.');
    if (stat.size === previous) stable++;
    else stable = 0;
    if (stable >= 2) return stat;
    previous = stat.size;
    await new Promise(resolve => setTimeout(resolve, 700));
  }
  return fsp.stat(filePath);
}
function enqueue(filePath, root, folder) {
  if (state.paused || quotaBlocked) return;
  queue.set(filePath, { filePath, root, folder, attempts: 0 });
  emitState();
  processQueue().catch(err => console.error('OV CLOUD queue:', err));
}
async function uploadEntry(entry) {
  const stat = await waitUntilStable(entry.filePath);
  if (stat.size > MAX_FILE_BYTES) throw new Error('This file is over the 5 GB single-file upload limit.');
  const previous = state.synced[entry.filePath];
  if (previous && previous.size === stat.size && previous.mtimeMs === stat.mtimeMs) return;
  const relativePath = path.relative(entry.root, entry.filePath).split(path.sep).join('/');
  if (!relativePath || relativePath.startsWith('../')) return;
  state.currentFile = path.basename(entry.filePath);
  state.syncStatus = 'Uploading';
  state.lastError = '';
  emitState();

  const signed = await apiRequest({
    action: 'presign',
    folderName: entry.folder,
    relativePath,
    size: stat.size
  });
  await httpsPut(signed.uploadUrl, entry.filePath, stat.size, signed.contentType);
  const verified = await apiRequest({ action: 'verify', objectKey: signed.objectKey, size: stat.size });
  if (!verified.verified) throw new Error('OV CLOUD could not verify the uploaded file.');

  state.synced[entry.filePath] = {
    size: stat.size,
    mtimeMs: stat.mtimeMs,
    objectKey: signed.objectKey,
    uploadedAt: new Date().toISOString()
  };
  state.lastSyncedAt = new Date().toISOString();
  const snapshot = signed.storage || state.storage;
  const usedBytes = Number(snapshot.usedBytes || 0) + stat.size;
  const quotaBytes = Number(snapshot.quotaBytes || 10_000_000_000);
  state.storage = {
    ...snapshot,
    usedBytes,
    remainingBytes: Math.max(0, quotaBytes - usedBytes),
    fileCount: Number(snapshot.fileCount || 0) + 1
  };
  await saveState();
  emitState();
}
async function processQueue() {
  if (processing || state.paused || quotaBlocked) return;
  processing = true;
  try {
    while (queue.size && !state.paused && !quotaBlocked) {
      const [key, entry] = queue.entries().next().value;
      queue.delete(key);
      if (entry.retryAt && entry.retryAt > Date.now()) {
        await new Promise(resolve => setTimeout(resolve, entry.retryAt - Date.now()));
      }
      if (state.paused) { queue.set(key, entry); break; }
      try {
        await uploadEntry(entry);
      } catch (error) {
        state.lastError = error.message || 'Backup failed.';
        if (error.code === 'STORAGE_QUOTA_EXCEEDED') {
          quotaBlocked = true;
          state.syncStatus = 'Storage full';
          queue.set(key, entry);
        } else {
          console.error('OV CLOUD file backup failed:', error);
          const attempts = Number(entry.attempts || 0) + 1;
          if (attempts < 4) {
            queue.set(key, { ...entry, attempts, retryAt: Date.now() + Math.min(30000, 2000 * (2 ** attempts)) });
          }
          state.syncStatus = 'Needs attention';
        }
        emitState();
        await saveState();
      }
    }
  } finally {
    processing = false;
    if (!state.paused && !quotaBlocked && queue.size === 0) {
      state.currentFile = '';
      if (!state.lastError) state.syncStatus = 'Up to date';
      emitState();
    }
  }
}
async function walkFolder(root, folder) {
  const stack = [root];
  while (stack.length) {
    const current = stack.pop();
    let entries;
    try { entries = await fsp.readdir(current, { withFileTypes: true }); }
    catch (error) { state.lastError = 'Cannot read ' + current + ': ' + error.message; continue; }
    for (const item of entries) {
      const full = path.join(current, item.name);
      if (item.isSymbolicLink()) continue;
      if (item.isDirectory()) stack.push(full);
      else if (item.isFile()) enqueue(full, root, folder);
    }
  }
}
function attachWatcher(folder) {
  if (watchers.has(folder.id)) return;
  const watcher = chokidar.watch(folder.path, {
    ignoreInitial: true,
    persistent: true,
    followSymlinks: false,
    awaitWriteFinish: { stabilityThreshold: 1400, pollInterval: 250 },
    ignored: p => p === folder.path + path.sep + 'System Volume Information'
  });
  watcher.on('add', file => enqueue(file, folder.path, folder.name));
  watcher.on('change', file => enqueue(file, folder.path, folder.name));
  watcher.on('error', error => {
    state.lastError = 'Folder watcher: ' + error.message;
    folder.available = false;
    saveState().catch(() => {});
    watchers.delete(folder.id);
    watcher.close().catch(() => {});
    emitState();
  });
  watchers.set(folder.id, watcher);
}
async function startBackup() {
  const cookie = await cloudCookie();
  if (!cookie) {
    state.syncStatus = 'Sign in required';
    emitState();
    return;
  }
  try {
    await refreshStorage();
    for (const folder of state.folders) {
      try {
        await fsp.access(folder.path);
        attachWatcher(folder);
        await walkFolder(folder.path, folder.name);
      } catch {
        folder.available = false;
      }
    }
    state.syncStatus = state.paused ? 'Paused' : (queue.size ? 'Scanning and backing up' : 'Up to date');
    await saveState();
    emitState();
    processQueue();
  } catch (error) {
    state.syncStatus = 'Needs attention';
    state.lastError = error.message;
    emitState();
  }
}
async function signIn() {
  if (loginWindow && !loginWindow.isDestroyed()) {
    loginWindow.focus();
    return false;
  }
  loginWindow = new BrowserWindow({
    width: 1120, height: 780, minWidth: 760, minHeight: 600,
    title: 'Sign in to OV CLOUD',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  loginWindow.loadURL(CLOUD_HOME);
  return new Promise(resolve => {
    let finished = false;
    const finish = async success => {
      if (finished) return;
      finished = true;
      clearInterval(checker);
      if (loginWindow && !loginWindow.isDestroyed()) loginWindow.close();
      loginWindow = null;
      if (success) {
        await startBackup();
        resolve(true);
      } else resolve(false);
    };
    const checker = setInterval(async () => {
      try {
        const cookie = await cloudCookie();
        if (cookie) {
          const status = await apiRequest({ action: 'status' });
          if (status.ok) finish(true);
        }
      } catch {}
    }, 1200);
    loginWindow.on('closed', () => finish(false));
    setTimeout(() => finish(false), 5 * 60 * 1000);
  });
}
async function chooseFolder() {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Choose a folder to back up to OV CLOUD',
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || !result.filePaths[0]) return publicState();
  const selectedPath = path.resolve(result.filePaths[0]);
  const duplicate = state.folders.some(f => path.resolve(f.path).toLowerCase() === selectedPath.toLowerCase());
  if (duplicate) return publicState();
  const base = path.basename(selectedPath) || selectedPath.replace(/[:\\]/g, '');
  let name = base;
  let suffix = 2;
  while (state.folders.some(f => f.name.toLowerCase() === name.toLowerCase())) name = base + ' (' + suffix++ + ')';
  const folder = { id: crypto.randomUUID(), name, path: selectedPath, addedAt: new Date().toISOString(), available: true };
  state.folders.push(folder);
  await saveState();
  attachWatcher(folder);
  await walkFolder(folder.path, folder.name);
  state.syncStatus = 'Scanning and backing up';
  emitState();
  processQueue();
  return publicState();
}
async function removeFolder(id) {
  const folder = state.folders.find(f => f.id === id);
  if (!folder) return publicState();
  const watcher = watchers.get(id);
  if (watcher) await watcher.close();
  watchers.delete(id);
  state.folders = state.folders.filter(f => f.id !== id);
  for (const [key, entry] of queue.entries()) {
    if (path.resolve(entry.root).toLowerCase() === path.resolve(folder.path).toLowerCase()) queue.delete(key);
  }
  await saveState();
  // Deliberately retain the cloud copy and local sync history.
  emitState();
  return publicState();
}
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1040, height: 760, minWidth: 760, minHeight: 600,
    title: 'OV Desktop',
    backgroundColor: '#080d16',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.on('close', event => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}
function createTray() {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect x="1" y="1" width="30" height="30" rx="9" fill="#111b2c"/><path d="M16 5.5 26 16 16 26.5 6 16Z" fill="none" stroke="#78aaff" stroke-width="2.2"/><circle cx="16" cy="16" r="3" fill="#78aaff"/></svg>';
  tray = new Tray(nativeImage.createFromDataURL('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')));
  tray.setToolTip('OV Desktop');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open OV Desktop', click: () => mainWindow?.show() },
    { label: 'Back up now', click: () => { for (const folder of state.folders) walkFolder(folder.path, folder.name); } },
    { label: state.paused ? 'Resume backup' : 'Pause backup', click: async () => { state.paused = !state.paused; await saveState(); if (!state.paused) { for (const folder of state.folders) walkFolder(folder.path, folder.name); processQueue(); } emitState(); } },
    { type: 'separator' },
    { label: 'Open OV CLOUD', click: () => shell.openExternal(CLOUD_HOME) },
    { label: 'Quit', click: () => { app.isQuitting = true; app.quit(); } }
  ]));
  tray.on('double-click', () => mainWindow?.show());
}
ipcMain.handle('backup:get-state', () => publicState());
ipcMain.handle('backup:choose-folder', () => chooseFolder());
ipcMain.handle('backup:remove-folder', (_event, id) => removeFolder(id));
ipcMain.handle('backup:set-paused', async (_event, paused) => {
  state.paused = Boolean(paused);
  if (!state.paused) {
    quotaBlocked = false;
    await refreshStorage().catch(() => {});
    for (const folder of state.folders) await walkFolder(folder.path, folder.name);
    processQueue();
  } else state.syncStatus = 'Paused';
  await saveState(); emitState(); return publicState();
});
ipcMain.handle('backup:sign-in', () => signIn());
ipcMain.handle('backup:sync-now', async () => {
  quotaBlocked = false;
  await refreshStorage();
  for (const folder of state.folders) await walkFolder(folder.path, folder.name);
  processQueue();
  return publicState();
});
ipcMain.handle('backup:open-cloud', () => shell.openExternal(CLOUD_HOME));

app.whenReady().then(async () => {
  await loadState();
  app.setLoginItemSettings({ openAtLogin: true });
  createWindow();
  createTray();
  startBackup();
});
app.on('activate', () => { if (!mainWindow) createWindow(); else mainWindow.show(); });
setInterval(async () => {
  if (state.paused || !await cloudCookie().catch(() => null)) return;
  for (const folder of state.folders) {
    if (watchers.has(folder.id)) continue;
    try {
      await fsp.access(folder.path);
      folder.available = true;
      attachWatcher(folder);
      await walkFolder(folder.path, folder.name);
      await saveState();
      emitState();
      processQueue();
    } catch {
      if (folder.available !== false) {
        folder.available = false;
        await saveState();
        emitState();
      }
    }
  }
}, 30000);
app.on('before-quit', async () => {
  app.isQuitting = true;
  for (const watcher of watchers.values()) await watcher.close().catch(() => {});
});
app.on('window-all-closed', event => { /* Keep the tray agent running on Windows. */ });