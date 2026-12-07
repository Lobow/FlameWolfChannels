import { LanguageSetting } from '../i18n/i18n.service';

export interface Settings {
  themeId: string;
  /** UI language, or 'system' to follow the operating system. */
  language: LanguageSetting;
  doNotDisturb: boolean;
  compactSidebar: boolean;
  startMinimized: boolean;
  minimizeToTray: boolean;
  lazyLoadApps: boolean;
  /** How web apps render (prefers-color-scheme). The UI theme never applies inside them. */
  webAppsAppearance: WebAppsAppearance;
}

export type WebAppsAppearance = 'light' | 'dark' | 'system';

export interface Theme {
  id: string;
  name: string;
  dark: boolean;
  colors: Record<string, string>;
}
