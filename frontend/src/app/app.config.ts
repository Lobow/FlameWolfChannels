import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  HttpAccountRepository, HttpCatalogRepository, HttpSettingsRepository, HttpWebAppRepository,
} from './core/repositories/http-repositories';
import {
  AccountRepository, CatalogRepository, SettingsRepository, WebAppRepository,
} from './core/repositories/repositories';
import { SettingsStore } from './core/state/settings.store';
import { WorkspaceStore } from './core/state/workspace.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Ports → adapters (swap here for mocks / another transport).
    { provide: AccountRepository, useClass: HttpAccountRepository },
    { provide: WebAppRepository, useClass: HttpWebAppRepository },
    { provide: SettingsRepository, useClass: HttpSettingsRepository },
    { provide: CatalogRepository, useClass: HttpCatalogRepository },
    provideAppInitializer(async () => {
      const settings = inject(SettingsStore);
      const workspace = inject(WorkspaceStore);
      await settings.load();
      await workspace.load(!(settings.settings()?.lazyLoadApps ?? true));
    }),
  ],
};
