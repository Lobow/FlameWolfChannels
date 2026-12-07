import { app, BrowserWindow, dialog, ipcMain, IpcMainInvokeEvent } from 'electron';
import { writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { AppInfo, IpcChannel, SaveBackupResult, ShellPreferences } from '../shared/ipc-contract';
import { ApiProxy } from './api-proxy';
import { openExternalSafely } from './security';
import { SessionManager } from './session-manager';
import { TrayController } from './tray';
import { checkForUpdate } from './update-checker';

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
  handle(IpcChannel.BlockNotifications, (partitions) => deps.sessions.setBlockedNotifications(partitions));
  handle<Promise<SaveBackupResult>>(IpcChannel.SaveBackup, (fileName, content) => saveBackup(deps, fileName, content));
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
  handle(IpcChannel.CheckUpdate, (force) => checkForUpdate(force === true));
  handle<AppInfo>(IpcChannel.GetInfo, () => ({ version: app.getVersion(), platform: process.platform }));
}

const MAX_BACKUP_BYTES = 32 * 1024 * 1024;

/**
 * Asks where to save an exported configuration and writes it. The renderer
 * only suggests a file name; the user picks the location in a native dialog.
 */
async function saveBackup(deps: IpcDeps, fileName: unknown, content: unknown): Promise<SaveBackupResult> {
  if (typeof content !== 'string' || Buffer.byteLength(content) > MAX_BACKUP_BYTES) throw new Error('Invalid backup');
  const name = typeof fileName === 'string' && /^[\w .-]{1,128}\.json$/.test(fileName) ? basename(fileName) : 'flame-wolf-channels-backup.json';
  const options = {
    defaultPath: join(app.getPath('documents'), name),
    filters: [{ name: 'JSON', extensions: ['json'] }],
  };
  const win = deps.getMainWindow();
  const result = win ? await dialog.showSaveDialog(win, options) : await dialog.showSaveDialog(options);
  if (result.canceled || !result.filePath) return 'cancelled';
  // Owner-only: the file lists the user's accounts and e-mails.
  await writeFile(result.filePath, content, { encoding: 'utf8', mode: 0o600 });
  return 'saved';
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
