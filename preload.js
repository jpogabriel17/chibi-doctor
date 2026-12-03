const { contextBridge, ipcRenderer } = require('electron');
const on = (ch) => (cb) => ipcRenderer.on(ch, (_e, d) => cb(d));
contextBridge.exposeInMainWorld('bridge', {
  onKey: on('key'), onMove: on('move'), onClick: on('click'), onPanel: on('panel'), onTop: on('top'),
  togglePanel: () => ipcRenderer.send('toggle-panel'),
  settings: (s) => ipcRenderer.send('settings', s),
  quit: () => ipcRenderer.send('quit')
});
