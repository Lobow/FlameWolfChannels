import { computed, inject, Injectable, signal } from '@angular/core';
import { DESKTOP_BRIDGE } from '../bridge/desktop-bridge';
import { Settings, Theme } from '../models/settings.model';
import { CatalogRepository, SettingsRepository } from '../repositories/repositories';
import { ThemeService } from '../services/theme.service';
import { ToastService } from '../services/toast.service';
import { I18nService } from '../i18n/i18n.service';

/** Global preferences and theme state. */
@Injectable({ providedIn: 'root' })
export class SettingsStore {
  private readonly repo = inject(SettingsRepository);
  private readonly catalog = inject(CatalogRepository);
  private readonly themeService = inject(ThemeService);
  private readonly bridge = inject(DESKTOP_BRIDGE);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly settings = signal<Settings | null>(null);
  readonly themes = signal<Theme[]>([]);
  readonly activeTheme = computed(() => {
    const id = this.settings()?.themeId;
    return this.themes().find((t) => t.id === id) ?? this.themes()[0];
  });

  async load(): Promise<void> {
    const [settings, themes] = await Promise.all([this.repo.get(), this.catalog.themes()]);
    this.themes.set(themes);
    this.settings.set(settings);
    this.applySideEffects(settings);
  }

  async update(patch: Partial<Settings>): Promise<void> {
    const current = this.settings();
    if (!current) return;
    const next = { ...current, ...patch };
    this.settings.set(next); // optimistic: instant theme preview
    this.applySideEffects(next);
    try {
      this.settings.set(await this.repo.save(next));
    } catch (err) {
      this.settings.set(current);
      this.applySideEffects(current);
      this.toast.error(err);
    }
  }

  private applySideEffects(settings: Settings): void {
    const theme = this.themes().find((t) => t.id === settings.themeId);
    if (theme) this.themeService.apply(theme);
    this.i18n.setting.set(settings.language);
    void this.bridge.app.setPreferences({
      language: this.i18n.language(),
      doNotDisturb: settings.doNotDisturb,
      minimizeToTray: settings.minimizeToTray,
      webAppsAppearance: settings.webAppsAppearance,
    });
  }
}
