export interface Account {
  id: string;
  name: string;
  email: string;
  color: string;
  position: number;
  partition: string;
  /** Silences every web app of the account. */
  muted: boolean;
  /** false blocks notifications (and unread counters) of every web app of the account. */
  notificationsEnabled: boolean;
  /** false keeps the account listed (dimmed) but does not load its web apps. */
  enabled: boolean;
  /** Account picture as a PNG data URL, or '' when unset. */
  avatar: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccountInput {
  name: string;
  email: string;
  color: string;
}

export type AccountPatch = Partial<Pick<Account, 'muted' | 'notificationsEnabled' | 'enabled'>>;

export interface DeleteResult {
  purgedPartitions: string[];
}

/** Exported configuration file (see backend httpapi.backupDTO). Opaque to the UI. */
export interface Backup {
  format: 'flame-wolf-channels-backup';
  version: number;
  exportedAt: string;
  [key: string]: unknown;
}
