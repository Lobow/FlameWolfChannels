/**
 * IPC contract shared by the main process and the preload script.
 * Keep in sync with frontend/src/app/core/bridge/desktop-bridge.ts.
 */
export const IpcChannel = {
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

/** A newer release published on GitHub. */
export interface UpdateInfo {
  version: string;
  currentVersion: string;
  /** Release page on github.com (downloads are there). */
  url: string;
  /** Release notes (Markdown). */
  notes: string;
  publishedAt: string;
}

/** Result of the native "save backup" dialog. */
export type SaveBackupResult = 'saved' | 'cancelled';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequest {
  method: HttpMethod;
  path: string;
  body?: unknown;
}

export interface ApiResponse<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
}

export interface AppInfo {
  version: string;
  platform: NodeJS.Platform;
}

export type WebAppsAppearance = 'light' | 'dark' | 'system';

export type ShellLanguage = 'pt-BR' | 'en-US';

export interface ShellPreferences {
  /** Resolved UI language (never 'system'): the renderer already applied the OS fallback. */
  language: ShellLanguage;
  doNotDisturb: boolean;
  minimizeToTray: boolean;
  webAppsAppearance: WebAppsAppearance;
}

/** Electron session partitions owned by the app (see backend domain.PartitionPrefix). */
export const PARTITION_PATTERN = /^persist:fwc-(acc|app)-[a-f0-9-]{8,64}$/;
