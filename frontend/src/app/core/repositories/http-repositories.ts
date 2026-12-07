import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client';
import { Account, AccountInput, AccountPatch, Backup, DeleteResult } from '../models/account.model';
import { Settings, Theme } from '../models/settings.model';
import { CatalogApp, WebApp, WebAppInput, WebAppPatch } from '../models/webapp.model';
import { AccountRepository, BackupRepository, CatalogRepository, SettingsRepository, WebAppRepository } from './repositories';

/** Encodes a single path segment defensively (ids are UUIDs). */
const seg = (value: string) => encodeURIComponent(value);

@Injectable()
export class HttpAccountRepository extends AccountRepository {
  private readonly api = inject(ApiClient);
  list() {
    return this.api.get<Account[]>('/api/accounts');
  }
  create(input: AccountInput) {
    return this.api.post<Account>('/api/accounts', input);
  }
  update(id: string, input: AccountInput) {
    return this.api.put<Account>(`/api/accounts/${seg(id)}`, input);
  }
  patch(id: string, patch: AccountPatch) {
    return this.api.patch<Account>(`/api/accounts/${seg(id)}`, patch);
  }
  remove(id: string) {
    return this.api.delete<DeleteResult>(`/api/accounts/${seg(id)}`);
  }
  reorder(ids: string[]) {
    return this.api.put<void>('/api/accounts/order', { ids });
  }
  setAvatar(id: string, pngDataUrl: string) {
    return this.api.put<Account>(`/api/accounts/${seg(id)}/avatar`, { image: pngDataUrl });
  }
  removeAvatar(id: string) {
    return this.api.delete<Account>(`/api/accounts/${seg(id)}/avatar`);
  }
}

@Injectable()
export class HttpWebAppRepository extends WebAppRepository {
  private readonly api = inject(ApiClient);
  listAll() {
    return this.api.get<WebApp[]>('/api/webapps');
  }
  create(accountId: string, input: WebAppInput) {
    return this.api.post<WebApp>(`/api/accounts/${seg(accountId)}/webapps`, input);
  }
  update(id: string, patch: WebAppPatch) {
    return this.api.patch<WebApp>(`/api/webapps/${seg(id)}`, patch);
  }
  remove(id: string) {
    return this.api.delete<DeleteResult>(`/api/webapps/${seg(id)}`);
  }
  reorder(accountId: string, ids: string[]) {
    return this.api.put<void>(`/api/accounts/${seg(accountId)}/webapps/order`, { ids });
  }
}

@Injectable()
export class HttpSettingsRepository extends SettingsRepository {
  private readonly api = inject(ApiClient);
  get() {
    return this.api.get<Settings>('/api/settings');
  }
  save(settings: Settings) {
    return this.api.put<Settings>('/api/settings', settings);
  }
}

@Injectable()
export class HttpCatalogRepository extends CatalogRepository {
  private readonly api = inject(ApiClient);
  apps() {
    return this.api.get<CatalogApp[]>('/api/catalog/apps');
  }
  themes() {
    return this.api.get<Theme[]>('/api/catalog/themes');
  }
}

@Injectable()
export class HttpBackupRepository extends BackupRepository {
  private readonly api = inject(ApiClient);
  export() {
    return this.api.get<Backup>('/api/backup');
  }
  import(backup: unknown) {
    return this.api.post<DeleteResult>('/api/backup', backup);
  }
}
