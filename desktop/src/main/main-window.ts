import path from 'node:path';
import { app, BrowserWindow, nativeImage } from 'electron';

export const ASSETS_DIR = path.resolve(__dirname, '../../assets');

export interface MainWindowOptions {
  url: string;
  startHidden: boolean;
  shouldHideOnClose: () => boolean;
}

/** Creates the single application window with hardened web preferences. */
export function createMainWindow({ url, startHidden, shouldHideOnClose }: MainWindowOptions): BrowserWindow {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 900,
    minHeight: 560,
    show: false,
    title: 'Flame Wolf Channels',
    icon: nativeImage.createFromPath(path.join(ASSETS_DIR, 'icon.png')),
    backgroundColor: '#18181b',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      webviewTag: true,
      spellcheck: true,
      devTools: !app.isPackaged,
    },
  });

  win.once('ready-to-show', () => {
    if (!startHidden) win.show();
  });

  win.on('close', (event) => {
    if (shouldHideOnClose()) {
      event.preventDefault();
      win.hide();
    }
  });

  void win.loadURL(url);
  return win;
}
