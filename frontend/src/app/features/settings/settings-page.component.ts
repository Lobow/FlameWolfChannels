import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DESKTOP_BRIDGE } from '../../core/bridge/desktop-bridge';
import { Settings, Theme, WebAppsAppearance } from '../../core/models/settings.model';
import { SettingsStore } from '../../core/state/settings.store';
import { IconComponent } from '../../shared/ui/icon.component';
import { I18nService, LanguageSetting, TranslatePipe } from '../../core/i18n/i18n.service';
import { LANGUAGES, NATIVE_LANGUAGE_NAMES, TranslationKey } from '../../core/i18n/translations';

/** Opens in the system browser (never inside the app). */
import { SUPPORT_URL } from '../../core/links';
import { BACKUP_ACCEPT, BackupService } from '../../core/services/backup.service';
import { UpdateService } from '../../core/services/update.service';

type BooleanSetting = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

@Component({
  selector: 'app-settings-page',
  imports: [IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="hero">
        <img src="logo.png" alt="" />
        <div>
          <h1>{{ 'settings.title' | t }}</h1>
          <p>Flame Wolf Channels {{ version() }}</p>
        </div>
        <button type="button" class="check-update" (click)="updates.check(true)" [disabled]="updates.checking()">
          <app-icon name="refresh" [size]="16" /> {{ 'update.check' | t }}
        </button>
      </header>

      <section>
        <h2><app-icon name="globe" /> {{ 'settings.language' | t }}</h2>
        <p class="note">{{ 'settings.languageNote' | t }}</p>
        <div class="segmented" role="radiogroup" [attr.aria-label]="'settings.language' | t">
          @for (opt of languages(); track opt.value) {
            <button type="button" role="radio" [class.selected]="store.settings()?.language === opt.value"
                    [attr.aria-checked]="store.settings()?.language === opt.value" [attr.lang]="opt.lang"
                    (click)="store.update({ language: opt.value })">
              <strong>{{ opt.label }}</strong><small>{{ opt.help }}</small>
            </button>
          }
        </div>
      </section>

      <section>
        <h2><app-icon name="palette" /> {{ 'settings.themes' | t }}</h2>
        <div class="themes">
          @for (theme of store.themes(); track theme.id) {
            <button type="button" class="theme" [class.selected]="theme.id === store.settings()?.themeId"
                    (click)="store.update({ themeId: theme.id })" [attr.aria-pressed]="theme.id === store.settings()?.themeId">
              <div class="preview" [style.background]="c(theme, 'bg')">
                <span class="rail" [style.background]="c(theme, 'rail')">
                  <i [style.background]="c(theme, 'primary')"></i><i [style.background]="c(theme, 'accent')"></i>
                </span>
                <span class="side" [style.background]="c(theme, 'sidebar')">
                  <b [style.background]="c(theme, 'surface-alt')"></b><b [style.background]="c(theme, 'surface-alt')"></b>
                </span>
                <span class="content">
                  <em [style.background]="'linear-gradient(90deg,' + c(theme, 'gradient-from') + ',' + c(theme, 'gradient-to') + ')'"></em>
                  <em [style.background]="c(theme, 'surface')"></em>
                </span>
              </div>
              <span class="label">
                {{ i18n.themeName(theme) }}
                @if (theme.id === store.settings()?.themeId) { <app-icon name="check" [size]="16" /> }
              </span>
            </button>
          }
        </div>
      </section>

      <section>
        <h2><app-icon name="globe" /> {{ 'settings.appearance' | t }}</h2>
        <p class="note">{{ 'settings.appearanceNote' | t }}</p>
        <div class="segmented" role="radiogroup" [attr.aria-label]="'settings.appearance' | t">
          @for (opt of appearances; track opt.value) {
            <button type="button" role="radio" [class.selected]="store.settings()?.webAppsAppearance === opt.value"
                    [attr.aria-checked]="store.settings()?.webAppsAppearance === opt.value"
                    (click)="store.update({ webAppsAppearance: opt.value })">
              <strong>{{ opt.label | t }}</strong><small>{{ opt.help | t }}</small>
            </button>
          }
        </div>
      </section>

      <section>
        <h2><app-icon name="settings" /> {{ 'settings.general' | t }}</h2>
        @for (opt of options; track opt.key) {
          <label class="switch">
            <div><strong>{{ opt.label | t }}</strong><small>{{ opt.help | t }}</small></div>
            <input type="checkbox" role="switch" [checked]="store.settings()?.[opt.key]" (change)="toggle(opt.key)" />
          </label>
        }
      </section>

      <section>
        <h2><app-icon name="download" /> {{ 'backup.title' | t }}</h2>
        <div class="backup">
          <p>{{ 'backup.text' | t }}</p>
          <div class="backup-actions">
            <button type="button" class="btn" (click)="backup.exportToFile()"><app-icon name="download" /> {{ 'backup.export' | t }}</button>
            <input #picker type="file" hidden [accept]="backupAccept" (change)="importFrom(picker)" />
            <button type="button" class="btn ghost" (click)="picker.click()"><app-icon name="upload" /> {{ 'backup.import' | t }}</button>
          </div>
        </div>
      </section>

      <section>
        <h2><app-icon name="lock" /> {{ 'settings.privacy' | t }}</h2>
        <ul class="facts">
          <li>{{ 'settings.privacy1' | t }}</li>
          <li>{{ 'settings.privacy2' | t }}</li>
          <li>{{ 'settings.privacy3' | t }}</li>
          <li>{{ 'settings.privacy4' | t }}</li>
        </ul>
      </section>

      <section>
        <h2><app-icon name="coffee" /> {{ 'settings.support' | t }}</h2>
        <div class="support">
          <p>{{ 'settings.supportText' | t }}</p>
          <button type="button" class="coffee" (click)="openSupport()">
            <app-icon name="coffee" /> {{ 'settings.supportButton' | t }}
          </button>
        </div>
      </section>
    </div>
  `,
  styles: `
    :host { position: absolute; inset: 0; overflow-y: auto; background: var(--fw-bg); z-index: 5; }
    .page { max-width: 980px; margin: 0 auto; padding: 32px 32px 64px; }
    .hero { display: flex; align-items: center; gap: 18px; padding: 24px; border-radius: 20px; margin-bottom: 28px; color: #fff;
      background: linear-gradient(120deg, var(--fw-gradient-from), var(--fw-gradient-to)); box-shadow: 0 16px 40px rgb(0 0 0 / .25); }
    .hero img { width: 72px; height: 72px; border-radius: 18px; box-shadow: 0 6px 18px rgb(0 0 0 / .3); }
    .hero h1 { margin: 0; font-size: 1.7rem; text-shadow: 0 2px 8px rgb(0 0 0 / .25); }
    .hero p { margin: 4px 0 0; opacity: .9; }
    .check-update { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px; border-radius: 10px;
      border: 1px solid rgb(255 255 255 / .45); background: rgb(0 0 0 / .18); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
    .check-update:hover { background: rgb(0 0 0 / .28); }
    .check-update:disabled { opacity: .6; cursor: progress; }
    section { margin-bottom: 32px; }
    h2 { display: flex; align-items: center; gap: 8px; font-size: 1.05rem; margin: 0 0 14px; }
    h2 app-icon { color: var(--fw-primary); }
    .themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 14px; }
    .theme { padding: 0; border-radius: 14px; overflow: hidden; cursor: pointer; text-align: left; background: var(--fw-surface);
      border: 2px solid var(--fw-border); color: var(--fw-text); transition: transform .12s, border-color .12s; }
    .theme:hover { transform: translateY(-2px); }
    .theme.selected { border-color: var(--fw-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--fw-primary) 30%, transparent); }
    .preview { display: flex; height: 92px; }
    .rail { width: 18%; display: flex; flex-direction: column; align-items: center; gap: 5px; padding-top: 8px; }
    .rail i { width: 12px; height: 12px; border-radius: 50%; }
    .side { width: 28%; display: flex; flex-direction: column; gap: 5px; padding: 8px 6px; }
    .side b { height: 8px; border-radius: 4px; }
    .content { flex: 1; display: flex; flex-direction: column; gap: 6px; padding: 8px; }
    .content em:first-child { height: 14px; border-radius: 6px; }
    .content em:last-child { flex: 1; border-radius: 6px; }
    .label { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; font-weight: 600; font-size: .9rem; }
    .label app-icon { color: var(--fw-primary); }
    .switch { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px; margin-bottom: 8px;
      border-radius: 12px; background: var(--fw-surface); border: 1px solid var(--fw-border); cursor: pointer; }
    .switch small { display: block; color: var(--fw-text-muted); margin-top: 3px; }
    .note { margin: -4px 0 12px; color: var(--fw-text-muted); line-height: 1.5; }
    .segmented { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .segmented button { text-align: left; padding: 12px 14px; border-radius: 12px; cursor: pointer; font: inherit;
      background: var(--fw-surface); color: var(--fw-text); border: 2px solid var(--fw-border); }
    .segmented button.selected { border-color: var(--fw-primary); }
    .segmented small { display: block; color: var(--fw-text-muted); margin-top: 3px; }
    .backup { display: flex; align-items: center; gap: 16px; padding: 16px; border-radius: 12px; background: var(--fw-surface);
      border: 1px solid var(--fw-border); }
    .backup p { flex: 1; margin: 0; color: var(--fw-text-muted); line-height: 1.5; }
    .backup-actions { display: flex; gap: 8px; flex: none; }
    .support { display: flex; align-items: center; gap: 16px; padding: 16px; border-radius: 12px; background: var(--fw-surface);
      border: 1px solid var(--fw-border); }
    .support p { flex: 1; margin: 0; color: var(--fw-text-muted); line-height: 1.5; }
    /* Buy Me a Coffee brand colors, so the button is recognizable in every theme. */
    .coffee { display: inline-flex; align-items: center; gap: 8px; flex: none; padding: 10px 16px; border: 0; border-radius: 10px;
      background: #ffdd00; color: #000; font: inherit; font-weight: 700; cursor: pointer; }
    .coffee:hover { filter: brightness(.95); }
    .facts { margin: 0; padding: 16px 16px 16px 36px; border-radius: 12px; background: var(--fw-surface); border: 1px solid var(--fw-border);
      color: var(--fw-text-muted); line-height: 1.7; }
  `,
})
export class SettingsPageComponent {
  protected readonly store = inject(SettingsStore);
  private readonly bridge = inject(DESKTOP_BRIDGE);
  protected readonly i18n = inject(I18nService);
  protected readonly backup = inject(BackupService);
  protected readonly updates = inject(UpdateService);
  protected readonly backupAccept = BACKUP_ACCEPT;
  protected readonly version = signal('');
  /** "Automatic" first, then each language under its own name (readable whatever the current UI language). */
  protected readonly languages = computed(() => {
    const t = (key: TranslationKey, params?: Record<string, string>) => this.i18n.t(key, params);
    const options: { value: LanguageSetting; lang?: string; label: string; help: string }[] = [
      {
        value: 'system',
        label: t('settings.languageSystem'),
        help: t('settings.languageSystemHelp', { language: NATIVE_LANGUAGE_NAMES[this.i18n.systemLanguage] }),
      },
    ];
    for (const lang of LANGUAGES) {
      options.push({ value: lang, lang, label: NATIVE_LANGUAGE_NAMES[lang], help: t(`language.${lang}`) });
    }
    return options;
  });
  protected readonly appearances: { value: WebAppsAppearance; label: TranslationKey; help: TranslationKey }[] = [
    { value: 'light', label: 'settings.appearanceLight', help: 'settings.appearanceLightHelp' },
    { value: 'system', label: 'settings.appearanceSystem', help: 'settings.appearanceSystemHelp' },
    { value: 'dark', label: 'settings.appearanceDark', help: 'settings.appearanceDarkHelp' },
  ];
  protected readonly options: { key: BooleanSetting; label: TranslationKey; help: TranslationKey }[] = [
    { key: 'doNotDisturb', label: 'settings.dnd', help: 'settings.dndHelp' },
    { key: 'compactSidebar', label: 'settings.compact', help: 'settings.compactHelp' },
    { key: 'lazyLoadApps', label: 'settings.lazy', help: 'settings.lazyHelp' },
    { key: 'minimizeToTray', label: 'settings.tray', help: 'settings.trayHelp' },
  ];

  constructor() {
    void this.bridge.app.info().then((info) => this.version.set(`v${info.version}`));
  }

  protected importFrom(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = ''; // picking the same file again must fire (change) again
    if (file) void this.backup.importFile(file);
  }

  protected openSupport(): void {
    void this.bridge.app.openExternal(SUPPORT_URL);
  }

  protected c(theme: Theme, key: string): string {
    return theme.colors[key] ?? 'transparent';
  }

  protected toggle(key: BooleanSetting): void {
    void this.store.update({ [key]: !this.store.settings()?.[key] });
  }
}
