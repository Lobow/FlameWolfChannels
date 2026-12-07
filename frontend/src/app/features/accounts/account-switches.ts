import { TranslationKey } from '../../core/i18n/translations';
import { Account, AccountPatch } from '../../core/models/account.model';

export type AccountSwitch = keyof AccountPatch;

/** The account switches, as the UI presents them ("Sound" on = not muted). */
export const ACCOUNT_SWITCHES: readonly { key: AccountSwitch; label: TranslationKey; help: TranslationKey }[] = [
  { key: 'muted', label: 'account.sound', help: 'account.soundHelp' },
  { key: 'notificationsEnabled', label: 'account.notifications', help: 'account.notificationsHelp' },
  { key: 'enabled', label: 'account.enabled', help: 'account.enabledHelp' },
];

export function isSwitchOn(account: Pick<Account, AccountSwitch>, key: AccountSwitch): boolean {
  return key === 'muted' ? !account.muted : account[key];
}

export function switchPatch(key: AccountSwitch, on: boolean): AccountPatch {
  return { [key]: key === 'muted' ? !on : on };
}
