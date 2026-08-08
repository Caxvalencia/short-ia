'use strict';
Object.defineProperty(exports, '__esModule', { value: true });

const electron_1 = require('../electron');

electron_1.contextBridge.exposeInMainWorld('electronAPI', {
  isDesktop: true,
  selectOutputFolder: () => electron_1.ipcRenderer.invoke('desktop:select-output-folder'),
  openPath: (targetPath) => electron_1.ipcRenderer.invoke('desktop:open-path', targetPath),
  showItemInFolder: (targetPath) =>
    electron_1.ipcRenderer.invoke('desktop:show-item-in-folder', targetPath),
  openExternal: (targetUrl) => electron_1.ipcRenderer.invoke('desktop:open-external', targetUrl),
  storeSecret: (key, value) => electron_1.ipcRenderer.invoke('secure-store-set', key, value),
  getSecret: (key, encryptedBase64) =>
    electron_1.ipcRenderer.invoke('secure-store-get', key, encryptedBase64),
});
//# sourceMappingURL=preload.js.map
