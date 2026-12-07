const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ovCloud', {
  getState: () => ipcRenderer.invoke('backup:get-state'),
  chooseFolder: () => ipcRenderer.invoke('backup:choose-folder'),
  removeFolder: (id) => ipcRenderer.invoke('backup:remove-folder', id),
  setPaused: (paused) => ipcRenderer.invoke('backup:set-paused', paused),
  signIn: () => ipcRenderer.invoke('backup:sign-in'),
  syncNow: () => ipcRenderer.invoke('backup:sync-now'),
  openCloud: () => ipcRenderer.invoke('backup:open-cloud'),
  onState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('backup:state', listener);
    return () => ipcRenderer.removeListener('backup:state', listener);
  }
});