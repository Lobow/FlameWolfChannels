/**
 * Preload script (sandboxed). Exposes a minimal, typed API to the Angular UI
 * through contextBridge. Raw ipcRenderer is never exposed.
 */
import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';

// Sandboxed preloads cannot require local modules, so channel names are inlined.
// Keep in sync with src/shared/ipc-contract.ts.
const Channel = {
  ApiRequest: 'api:request',
  PurgeSessions: 'sessions:purge',
  SetBadge: 'app:set-badge',
  SetPreferences: 'app:set-preferences',
  GetInfo: 'app:info',
  OpenExternal: 'app:open-external',
  ShortcutSwitchApp: 'shortcut:switch-app',
  BlockNotifications: 'sessions:block-notifications',
  SaveBackup: 'backup:save',
  CheckUpdate: 'app:check-update',
} as const;

const bridge = {
  api: {
    request: (method: string, path: string, body?: unknown) =>
      ipcRenderer.invoke(Channel.ApiRequest, { method, path, body }),
  },
  sessions: {
    purge: (partitions: string[]) => ipcRenderer.invoke(Channel.PurgeSessions, partitions),
    blockNotifications: (partitions: string[]) => ipcRenderer.invoke(Channel.BlockNotifications, partitions),
  },
  backup: {
    save: (fileName: string, content: string) => ipcRenderer.invoke(Channel.SaveBackup, fileName, content),
  },
  app: {
    info: () => ipcRenderer.invoke(Channel.GetInfo),
    setBadge: (count: number) => ipcRenderer.invoke(Channel.SetBadge, count),
    setPreferences: (prefs: { language: string; doNotDisturb: boolean; minimizeToTray: boolean; webAppsAppearance: string }) =>
      ipcRenderer.invoke(Channel.SetPreferences, prefs),
    openExternal: (url: string) => ipcRenderer.invoke(Channel.OpenExternal, url),
    checkForUpdate: (force: boolean) => ipcRenderer.invoke(Channel.CheckUpdate, force),
    onSwitchApp: (callback: (index: number) => void) => {
      const listener = (_e: IpcRendererEvent, index: unknown) => {
        if (typeof index === 'number') callback(index);
      };
      ipcRenderer.on(Channel.ShortcutSwitchApp, listener);
      return () => ipcRenderer.removeListener(Channel.ShortcutSwitchApp, listener);
    },
  },
};

contextBridge.exposeInMainWorld('fwc', bridge);
