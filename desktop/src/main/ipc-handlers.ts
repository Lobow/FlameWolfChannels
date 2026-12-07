import { app, BrowserWindow, ipcMain, IpcMainInvokeEvent } from 'electron';
import { AppInfo, IpcChannel, ShellPreferences } from '../shared/ipc-contract';
import { ApiProxy } from './api-proxy';
import { openExternalSafely } from './security';
import { SessionManager } from './session-manager';
import { TrayController } from './tray';

interface IpcDeps {
  api: ApiProxy;
  sessions: SessionManager;
  tray: TrayController;
  getMainWindow: () => BrowserWindow | undefined;
  isAppUrl: (url: string) => boolean;
  onPreferences: (prefs: ShellPreferences) => void;
}

/**
 * Registers every IPC handler. Each handler first verifies that the message
 * comes from the main window's top frame loaded from the app origin.
 */
export function registerIpcHandlers(deps: IpcDeps): void {
  const handle = <T>(channel: string, fn: (...args: unknown[]) => T | Promise<T>) => {
    ipcMain.handle(channel, (event: IpcMainInvokeEvent, ...args: unknown[]) => {
      assertTrustedSender(event, deps);
      return fn(...args);
    });
  };

  handle(IpcChannel.ApiRequest, (req) => deps.api.forward(req));
  handle(IpcChannel.PurgeSessions, (partitions) => deps.sessions.purge(partitions));
  handle(IpcChannel.SetBadge, (count) => deps.tray.setUnread(Number(count)));
  handle(IpcChannel.OpenExternal, (url) => {
    if (typeof url === 'string') openExternalSafely(url);
  });
  handle(IpcChannel.SetPreferences, (prefs) => {
    const p = (prefs ?? {}) as Partial<ShellPreferences>;
    const sanitized: ShellPreferences = {
      language: p.language === 'en-US' ? 'en-US' : 'pt-BR',
      doNotDisturb: p.doNotDisturb === true,
      minimizeToTray: p.minimizeToTray !== false,
      webAppsAppearance: p.webAppsAppearance === 'dark' || p.webAppsAppearance === 'system' ? p.webAppsAppearance : 'light',
    };
    deps.sessions.setDoNotDisturb(sanitized.doNotDisturb);
    deps.onPreferences(sanitized);
  });
  handle<AppInfo>(IpcChannel.GetInfo, () => ({ version: app.getVersion(), platform: process.platform }));
}

function assertTrustedSender(event: IpcMainInvokeEvent, deps: IpcDeps): void {
  const main = deps.getMainWindow();
  const frame = event.senderFrame;
  const trusted =
    !!main &&
    event.sender === main.webContents &&
    !!frame &&
    frame === main.webContents.mainFrame &&
    deps.isAppUrl(frame.url);
  if (!trusted) throw new Error('Untrusted IPC sender');
}
