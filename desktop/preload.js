const { contextBridge, ipcRenderer } = require('electron');

// dpsDesktop: lets live/ know it is running inside the Getting Even Cattier! wrap.
contextBridge.exposeInMainWorld('dpsDesktop', {
  host: 'electron',
  product: 'Getting Even Cattier!',
});

// cattierSaves (v3.18): atomic file saves under %APPDATA% for Steam Auto-Cloud.
// Only whitelisted keys are honoured by the main process.
contextBridge.exposeInMainWorld('cattierSaves', {
  readAll: () => ipcRenderer.sendSync('saves:readAll'),
  write: (key, value) => ipcRenderer.send('saves:write', String(key), String(value)),
});
