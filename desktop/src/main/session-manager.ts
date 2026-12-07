import { app, session, Session } from 'electron';
import { PARTITION_PATTERN } from '../shared/ipc-contract';

/** Permissions a web app may obtain (camera/mic for calls, notifications...). */
const ALLOWED_PERMISSIONS = new Set([
  'notifications',
  'media',
  'mediaKeySystem',
  'fullscreen',
  'clipboard-sanitized-write',
  'display-capture',
]);

/** Browser product tokens kept in the user agent; Electron/app tokens are removed. */
const STANDARD_UA_TOKENS = /^(Mozilla|AppleWebKit|Chrome|Safari|Gecko|Version|Mobile)\//;

/**
 * Creates and hardens the persistent session of each account / isolated app.
 * Each partition has its own cookie jar, cache and storage, which is what
 * allows several Google accounts to be logged in at the same time.
 */
export class SessionManager {
  private readonly configured = new Set<string>();
  private doNotDisturb = false;
  readonly userAgent = SessionManager.buildUserAgent();

  static isValidPartition(partition: unknown): partition is string {
    return typeof partition === 'string' && PARTITION_PATTERN.test(partition);
  }

  setDoNotDisturb(value: boolean): void {
    this.doNotDisturb = value;
  }

  /** Idempotently configures a partition. Throws for partitions the app does not own. */
  configure(partition: string): Session {
    if (!SessionManager.isValidPartition(partition)) throw new Error(`Refusing partition ${partition}`);
    const ses = session.fromPartition(partition);
    if (this.configured.has(partition)) return ses;

    ses.setUserAgent(this.userAgent);
    ses.setPermissionRequestHandler((_wc, permission, callback) => callback(this.isPermissionAllowed(permission)));
    ses.setPermissionCheckHandler((_wc, permission) => this.isPermissionAllowed(permission));
    ses.setDevicePermissionHandler(() => false); // no raw USB/HID/serial access
    this.configured.add(partition);
    return ses;
  }

  /** Wipes every byte (cookies, storage, cache) of the given partitions. */
  async purge(partitions: unknown): Promise<void> {
    if (!Array.isArray(partitions)) throw new Error('partitions must be an array');
    for (const partition of partitions) {
      if (!SessionManager.isValidPartition(partition)) continue;
      const ses = session.fromPartition(partition);
      await ses.clearStorageData();
      await ses.clearCache();
      await ses.clearAuthCache();
      this.configured.delete(partition);
    }
  }

  private isPermissionAllowed(permission: string): boolean {
    if (permission === 'notifications' && this.doNotDisturb) return false;
    return ALLOWED_PERMISSIONS.has(permission);
  }

  /**
   * Google (and others) block sign-in from user agents that look embedded.
   * We present the exact Chromium UA Electron is built on, minus the
   * "Electron/x" and app tokens.
   */
  private static buildUserAgent(): string {
    return app.userAgentFallback
      .split(' ')
      .filter((token) => !token.includes('/') || STANDARD_UA_TOKENS.test(token))
      .join(' ');
  }
}
