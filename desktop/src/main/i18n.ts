import { app } from 'electron';
import { ShellLanguage } from '../shared/ipc-contract';

/**
 * Strings of the native shell (menu, tray, dialogs). The UI chooses the
 * language and sends it with the preferences; until then the OS locale is used.
 */
const STRINGS = {
  'pt-BR': {
    viewMenu: 'Exibir',
    trayShow: 'Mostrar',
    trayQuit: 'Sair',
    unreadTooltip: (n: number) => `${n} não lida(s)`,
    unreadOverlay: (n: number) => `${n} não lidas`,
    backendFailed: 'Não foi possível iniciar o backend.',
  },
  'en-US': {
    viewMenu: 'View',
    trayShow: 'Show',
    trayQuit: 'Quit',
    unreadTooltip: (n: number) => `${n} unread`,
    unreadOverlay: (n: number) => `${n} unread`,
    backendFailed: 'Could not start the backend.',
  },
} satisfies Record<ShellLanguage, unknown>;

export type ShellStrings = (typeof STRINGS)[ShellLanguage];

let current: ShellLanguage | undefined;

/** Supported language closest to the OS locale (same rule as the UI). */
function osLanguage(): ShellLanguage {
  const locale = app.getLocale().toLowerCase();
  return locale.startsWith('pt') ? 'pt-BR' : 'en-US';
}

export function setShellLanguage(lang: ShellLanguage): boolean {
  const changed = lang !== shellLanguage();
  current = lang;
  return changed;
}

export function shellLanguage(): ShellLanguage {
  return current ?? osLanguage();
}

export function strings(): ShellStrings {
  return STRINGS[shellLanguage()];
}
