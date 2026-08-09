import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  isDesktop: true,
  selectOutputFolder: () => ipcRenderer.invoke('desktop:select-output-folder'),
  openPath: (targetPath: string) => ipcRenderer.invoke('desktop:open-path', targetPath),
  showItemInFolder: (targetPath: string) =>
    ipcRenderer.invoke('desktop:show-item-in-folder', targetPath),
  openExternal: (targetUrl: string) => ipcRenderer.invoke('desktop:open-external', targetUrl),
  reloadMenu: () => ipcRenderer.invoke('desktop:reload-menu'),
  storeSecret: (key: string, value: string) => ipcRenderer.invoke('secure-store-set', key, value),
  getSecret: (key: string, encryptedBase64: string) =>
    ipcRenderer.invoke('secure-store-get', key, encryptedBase64),
});
