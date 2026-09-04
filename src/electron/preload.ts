import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  isDesktop: true,
  selectOutputFolder: () => ipcRenderer.invoke('desktop:select-output-folder'),
  openPath: (targetPath: string) => ipcRenderer.invoke('desktop:open-path', targetPath),
  showItemInFolder: (targetPath: string) =>
    ipcRenderer.invoke('desktop:show-item-in-folder', targetPath),
  openExternal: (targetUrl: string) => ipcRenderer.invoke('desktop:open-external', targetUrl),
  reloadMenu: () => ipcRenderer.invoke('desktop:reload-menu'),
  promptBiometrics: (reason?: string) => ipcRenderer.invoke('desktop:prompt-biometrics', reason),
  copyToClipboard: (text: string) => ipcRenderer.invoke('desktop:copy-to-clipboard', text),
  extractExtension: () => ipcRenderer.invoke('desktop:extract-extension'),
  getVersion: () => ipcRenderer.invoke('desktop:get-version'),
  storeSecret: (key: string, value: string) => ipcRenderer.invoke('secure-store-set', key, value),
  getSecret: (key: string, encryptedBase64: string) =>
    ipcRenderer.invoke('secure-store-get', key, encryptedBase64),
});

contextBridge.exposeInMainWorld('bootstrapAPI', {
  checkStatus: () => ipcRenderer.invoke('bootstrap:check-status'),
  activateLicense: (licenseKey: string) =>
    ipcRenderer.invoke('bootstrap:activate-license', licenseKey),
  checkForUpdates: () => ipcRenderer.invoke('bootstrap:check-update'),
  downloadUpdate: () => ipcRenderer.invoke('bootstrap:download-update'),
  installUpdate: () => ipcRenderer.invoke('bootstrap:install-update'),
  downloadAssets: () => ipcRenderer.invoke('bootstrap:download-assets'),
  launchApp: () => ipcRenderer.invoke('bootstrap:launch-app'),
  startDownload: () => ipcRenderer.invoke('bootstrap:start-download'),
  openExternal: (url: string) => ipcRenderer.invoke('desktop:open-external', url),
  copyToClipboard: (text: string) => ipcRenderer.invoke('desktop:copy-to-clipboard', text),
  onProgress: (callback: (data: any) => void) => {
    const subscription = (_event: any, value: any) => callback(value);
    ipcRenderer.on('bootstrap:progress', subscription);

    return () => ipcRenderer.removeListener('bootstrap:progress', subscription);
  },
  onLog: (callback: (message: string) => void) => {
    const subscription = (_event: any, value: string) => callback(value);
    ipcRenderer.on('bootstrap:log', subscription);

    return () => ipcRenderer.removeListener('bootstrap:log', subscription);
  },
});

contextBridge.exposeInMainWorld('env', {
  NODE_ENV: process.env['NODE_ENV'] || 'production',
  PORT: process.env['PORT'] || '3030',
  UPDATE_SERVER_URL: process.env['UPDATE_SERVER_URL'] || '',
  RESOURCES_DOWNLOAD_URL: process.env['RESOURCES_DOWNLOAD_URL'] || '',
});
