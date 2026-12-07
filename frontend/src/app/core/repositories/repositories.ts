import { Account, AccountInput, AccountPatch, Backup, DeleteResult } from '../models/account.model';
import { Settings, Theme } from '../models/settings.model';
import { CatalogApp, WebApp, WebAppInput, WebAppPatch } from '../models/webapp.model';

/*
 * Abstract repositories (ports). Stores depend on these abstractions and the
 * concrete adapters are bound in app.config.ts (Dependency Inversion).
 */

export abstract class AccountRepository {
  abstract list(): Promise<Account[]>;
  abstract create(input: AccountInput): Promise<Account>;
  abstract update(id: string, input: AccountInput): Promise<Account>;
  /** Changes the account switches (sound, notifications, enabled). */
  abstract patch(id: string, patch: AccountPatch): Promise<Account>;
  abstract remove(id: string): Promise<DeleteResult>;
  abstract reorder(ids: string[]): Promise<void>;
  /** Stores the account picture (PNG data URL); saved next to the database. */
  abstract setAvatar(id: string, pngDataUrl: string): Promise<Account>;
  abstract removeAvatar(id: string): Promise<Account>;
}

export abstract class WebAppRepository {
  abstract listAll(): Promise<WebApp[]>;
  abstract create(accountId: string, input: WebAppInput): Promise<WebApp>;
  abstract update(id: string, patch: WebAppPatch): Promise<WebApp>;
  abstract remove(id: string): Promise<DeleteResult>;
  abstract reorder(accountId: string, ids: string[]): Promise<void>;
}

export abstract class SettingsRepository {
  abstract get(): Promise<Settings>;
  abstract save(settings: Settings): Promise<Settings>;
}

export abstract class CatalogRepository {
  abstract apps(): Promise<CatalogApp[]>;
  abstract themes(): Promise<Theme[]>;
}

export abstract class BackupRepository {
  /** The whole configuration (settings, accounts with pictures, web apps). */
  abstract export(): Promise<Backup>;
  /** Replaces the whole configuration; returns the partitions to wipe. */
  abstract import(backup: unknown): Promise<DeleteResult>;
}
