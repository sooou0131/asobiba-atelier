import { app, BrowserWindow, ipcMain, Notification, shell } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

let mainWindow: BrowserWindow | null = null;

function createMainWindow(): void {
  const isMac = process.platform === 'darwin';
  const iconPath = path.join(__dirname, '../build/icon.png');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 620,
    title: 'sooou`s vlog',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    trafficLightPosition: isMac ? { x: 14, y: 14 } : undefined,
    transparent: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createMainWindow();

  ipcMain.handle(
    'set-liquid-glass',
    (_event, payload: { enabled: boolean; polarity: 'light' | 'dark' }) => {
      if (!mainWindow) return;
      try {
        if (process.platform === 'darwin') {
          mainWindow.setVibrancy(
            payload.enabled ? (payload.polarity === 'dark' ? 'hud' : 'sidebar') : null
          );
        } else if (process.platform === 'win32') {
          const winAny = mainWindow as unknown as {
            setBackgroundMaterial?: (mat: string) => void;
          };
          winAny.setBackgroundMaterial?.(payload.enabled ? 'acrylic' : 'none');
        }
      } catch {
        // Ignore unsupported platform vibrancy calls
      }
    }
  );

  ipcMain.handle('notify', (_event, payload: { title: string; body: string }) => {
    if (Notification.isSupported()) {
      new Notification({ title: payload.title, body: payload.body }).show();
    }
  });

  ipcMain.handle('save-vault-backup', (_event, jsonContent: string) => {
    try {
      const vaultDir = path.join(app.getPath('userData'), 'vault');
      fs.mkdirSync(vaultDir, { recursive: true });
      const fileName = `asobiba-vault-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      const fullPath = path.join(vaultDir, fileName);
      fs.writeFileSync(fullPath, jsonContent, 'utf-8');
      return { ok: true, path: fullPath };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('load-latest-vault-backup', () => {
    try {
      const vaultDir = path.join(app.getPath('userData'), 'vault');
      if (!fs.existsSync(vaultDir)) return { ok: false };
      const files = fs
        .readdirSync(vaultDir)
        .filter((f) => f.endsWith('.json'))
        .sort()
        .reverse();
      if (files.length === 0) return { ok: false };
      const latestPath = path.join(vaultDir, files[0]);
      const content = fs.readFileSync(latestPath, 'utf-8');
      return { ok: true, content, path: latestPath };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('open-external', async (_event, url: string) => {
    if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
      await shell.openExternal(url);
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
