import { InjectionToken } from '@angular/core';

/**
 * API exposed by the Electron preload script (desktop/src/preload/preload.ts).
 * The UI depends on this abstraction only, never on Electron itself.
 */
export interface RawApiResponse {
  ok: boolean;
  status: number;
  data: unknown;
}

export interface DesktopBridge {
  api: {
    request(method: string, path: string, body?: unknown): Promise<RawApiResponse>;
  };
  sessions: {
    purge(partitions: string[]): Promise<void>;
    /** Partitions that may not show notifications (checked by the main process on every notification). */
    blockNotifications(partitions: string[]): Promise<void>;
  };
  backup: {
    /** Opens the native save dialog and writes the file. */
    save(fileName: string, content: string): Promise<'saved' | 'cancelled'>;
  };
  app: {
    info(): Promise<{ version: string; platform: string }>;
    setBadge(count: number): Promise<void>;
    setPreferences(prefs: { language: string; doNotDisturb: boolean; minimizeToTray: boolean; webAppsAppearance: string }): Promise<void>;
    openExternal(url: string): Promise<void>;
    onSwitchApp(callback: (index: number) => void): () => void;
  };
}

declare global {
  interface Window {
    fwc?: DesktopBridge;
  }
}

export const DESKTOP_BRIDGE = new InjectionToken<DesktopBridge>('DESKTOP_BRIDGE', {
  providedIn: 'root',
  factory: () => {
    if (!window.fwc) {
      throw new Error('Flame Wolf Channels must run inside the desktop shell (Electron).');
    }
    return window.fwc;
  },
});
