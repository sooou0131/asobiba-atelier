import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('asobibaDesktop', {
  isDesktop: true,
  platform: process.platform,
  setLiquidGlass: (enabled: boolean, polarity: 'light' | 'dark') =>
    ipcRenderer.invoke('set-liquid-glass', { enabled, polarity }),
  notify: (title: string, body: string) =>
    ipcRenderer.invoke('notify', { title, body }),
  saveVaultBackup: (jsonContent: string) =>
    ipcRenderer.invoke('save-vault-backup', jsonContent),
  loadLatestVaultBackup: () => ipcRenderer.invoke('load-latest-vault-backup'),
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url),
});
