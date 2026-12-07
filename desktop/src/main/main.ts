import path from 'node:path';
import { app, BrowserWindow, dialog, Menu, MenuItemConstructorOptions, nativeTheme } from 'electron';
import { ShellPreferences } from '../shared/ipc-contract';
import { ApiProxy } from './api-proxy';
import { APP_ORIGIN, registerAppScheme, serveRenderer } from './app-protocol';
import { BackendProcess } from './backend-process';
import { registerIpcHandlers } from './ipc-handlers';
import { createMainWindow } from './main-window';
import { applySecurityPolicies } from './security';
import { SessionManager } from './session-manager';
import { TrayController } from './tray';
import { setShellLanguage, strings } from './i18n';

/**
 * Composition root of the desktop shell.
 * Dev:  FWC_DEV_SERVER_URL=http://localhost:4200 electron .
 * Prod: the Angular build is served from resources/renderer via app://renderer.
 */
const devServerUrl = app.isPackaged ? undefined : process.env['FWC_DEV_SERVER_URL'];
const rendererUrl = devServerUrl ?? `${APP_ORIGIN}/index.html`;
const isAppUrl = (url: string): boolean => {
  try {
    return new URL(url).origin === new URL(rendererUrl).origin;
  } catch {
    return false;
  }
};

let mainWindow: BrowserWindow | undefined;
let quitting = false;
// language is a placeholder until the UI sends the real preferences; the menu and
// tray read i18n.shellLanguage(), which falls back to the OS locale meanwhile.
const prefs: ShellPreferences = { language: 'en-US', doNotDisturb: false, minimizeToTray: true, webAppsAppearance: 'light' };

const backend = new BackendProcess();
const sessions = new SessionManager();
const tray = new TrayController(() => mainWindow, () => quit());

function quit(): void {
  quitting = true;
  app.quit();
}

function buildMenu(): void {
  const template: MenuItemConstructorOptions[] = [
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' } as MenuItemConstructorOptions] : []),
    { role: 'editMenu' },
    {
      label: strings().viewMenu,
      submenu: [
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        ...(app.isPackaged ? [] : ([{ role: 'reload' }, { role: 'toggleDevTools' }] as MenuItemConstructorOptions[])),
      ],
    },
    { role: 'windowMenu' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function bootstrap(): Promise<void> {
  // Web apps render with their own colors. The UI theme never reaches them;
  // only the user's "web apps appearance" preference drives the
  // prefers-color-scheme they see (default: light, like a fresh browser).
  nativeTheme.themeSource = prefs.webAppsAppearance;

  if (!devServerUrl) {
    const rendererDir = app.isPackaged
      ? path.join(process.resourcesPath, 'renderer')
      : path.resolve(__dirname, '../../../frontend/dist/frontend/browser');
    serveRenderer(rendererDir);
  }

  applySecurityPolicies({ sessions, isAppUrl, getMainWindow: () => mainWindow });

  try {
    await backend.start();
  } catch (err) {
    dialog.showErrorBox('Flame Wolf Channels', `${strings().backendFailed}\n\n${(err as Error).message}`);
    quit();
    return;
  }

  registerIpcHandlers({
    api: new ApiProxy(backend),
    sessions,
    tray,
    isAppUrl,
    getMainWindow: () => mainWindow,
    onPreferences: (next) => {
      Object.assign(prefs, next);
      if (nativeTheme.themeSource !== next.webAppsAppearance) nativeTheme.themeSource = next.webAppsAppearance;
      if (setShellLanguage(next.language)) {
        buildMenu();
        tray.refreshTexts();
      }
    },
  });

  buildMenu();
  tray.create();
  mainWindow = createMainWindow({
    url: rendererUrl,
    startHidden: process.argv.includes('--hidden'),
    shouldHideOnClose: () => !quitting && prefs.minimizeToTray,
  });
}

// ---- lifecycle --------------------------------------------------------------

app.enableSandbox();
registerAppScheme();
app.setAppUserModelId('app.flamewolf.channels');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => tray.showWindow());
  app.whenReady().then(bootstrap).catch((err: unknown) => {
    console.error(err);
    quit();
  });
  app.on('activate', () => tray.showWindow());
  app.on('before-quit', () => {
    quitting = true;
    backend.stop();
    tray.destroy();
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') quit();
  });
}
