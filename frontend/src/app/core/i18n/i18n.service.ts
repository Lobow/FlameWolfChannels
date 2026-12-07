import { computed, DOCUMENT, effect, inject, Injectable, Pipe, PipeTransform, signal } from '@angular/core';
import { CatalogApp } from '../models/webapp.model';
import { CATALOG_TEXTS, DICTIONARIES, Language, LANGUAGES, THEME_NAMES, TranslationKey } from './translations';

/** What the user picked in Settings: a language, or follow the OS. */
export type LanguageSetting = Language | 'system';
export type TranslationParams = Readonly<Record<string, string | number>>;

/** Best supported match for the OS languages (Electron reports them via navigator). */
export function detectSystemLanguage(preferred: readonly string[] = navigator.languages ?? [navigator.language]): Language {
  for (const tag of preferred) {
    const lower = tag.toLowerCase();
    const exact = LANGUAGES.find((l) => l.toLowerCase() === lower);
    if (exact) return exact;
    const base = LANGUAGES.find((l) => l.slice(0, 2) === lower.slice(0, 2));
    if (base) return base;
  }
  return 'en-US';
}

export function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

/**
 * Runtime translations. Changing `setting` re-renders every template that
 * uses the `t` pipe or calls `t()`, with no reload.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly setting = signal<LanguageSetting>('system');
  readonly systemLanguage = detectSystemLanguage();
  readonly language = computed<Language>(() => {
    const s = this.setting();
    return s === 'system' ? this.systemLanguage : s;
  });

  constructor() {
    const doc = inject(DOCUMENT);
    effect(() => (doc.documentElement.lang = this.language()));
  }

  t(key: TranslationKey, params?: TranslationParams): string {
    const template = DICTIONARIES[this.language()][key] ?? DICTIONARIES['pt-BR'][key] ?? key;
    return interpolate(template, params);
  }

  catalogName(app: Pick<CatalogApp, 'id' | 'name'>): string {
    return CATALOG_TEXTS[this.language()][app.id]?.name ?? app.name;
  }

  catalogDescription(app: Pick<CatalogApp, 'id' | 'description'>): string {
    return CATALOG_TEXTS[this.language()][app.id]?.description ?? app.description;
  }

  category(key: string): string {
    const k = `category.${key}` as TranslationKey;
    return k in DICTIONARIES[this.language()] ? this.t(k) : key;
  }

  themeName(theme: { id: string; name: string }): string {
    return THEME_NAMES[this.language()][theme.id] ?? theme.name;
  }
}

/** `{{ 'key' | t }}` / `{{ 'key' | t: { name: x } }}`. Impure so it follows language changes. */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(key: TranslationKey, params?: TranslationParams): string {
    return this.i18n.t(key, params);
  }
}
