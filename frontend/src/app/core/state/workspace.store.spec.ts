import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { isSwitchOn, switchPatch } from '../../features/accounts/account-switches';
import { DESKTOP_BRIDGE, DesktopBridge } from '../bridge/desktop-bridge';
import { Account, AccountPatch } from '../models/account.model';
import { WebApp } from '../models/webapp.model';
import { AccountRepository, CatalogRepository, WebAppRepository } from '../repositories/repositories';
import { MAX_SPLIT_PANES, WorkspaceStore } from './workspace.store';

const account = (id: string, extra: Partial<Account> = {}): Account => ({
  id, name: id, email: '', color: '#ff6a1a', position: 0, partition: `persist:fwc-acc-${id}`, avatar: '',
  muted: false, notificationsEnabled: true, enabled: true, createdAt: '', updatedAt: '', ...extra,
});

const app = (id: string, accountId: string, extra: Partial<WebApp> = {}): WebApp => ({
  id, accountId, catalogId: '', name: id, url: `https://${id}.example.com`, color: '#123456', isolated: false,
  muted: false, notificationsEnabled: true, enabled: true, position: 0, partition: `persist:fwc-acc-${accountId}`,
  createdAt: '', updatedAt: '', ...extra,
});

describe('WorkspaceStore', () => {
  let store: WorkspaceStore;
  let accounts: Account[];
  let blocked: string[][];

  beforeEach(async () => {
    accounts = [account('a1'), account('a2')];
    const apps = [app('w1', 'a1'), app('w2', 'a1'), app('w3', 'a1'), app('w4', 'a1'), app('w5', 'a1'), app('x1', 'a2', { isolated: true, partition: 'persist:fwc-app-x1' })];
    blocked = [];
    const bridge = {
      app: { setBadge: async () => undefined },
      sessions: { blockNotifications: async (p: string[]) => void blocked.push(p), purge: async () => undefined },
    } as unknown as DesktopBridge;
    TestBed.configureTestingModule({
      providers: [
        { provide: DESKTOP_BRIDGE, useValue: bridge },
        { provide: AccountRepository, useValue: {
          list: async () => accounts,
          patch: async (id: string, p: AccountPatch) => ({ ...accounts.find((a) => a.id === id)!, ...p }),
        } },
        { provide: WebAppRepository, useValue: { listAll: async () => apps } },
        { provide: CatalogRepository, useValue: { apps: async () => [] } },
      ],
    });
    store = TestBed.inject(WorkspaceStore);
    await store.load(false);
  });

  it('opens the first account with one app on screen', () => {
    expect(store.activeAccountId()).toBe('a1');
    expect(store.panes()).toEqual(['w1']);
  });

  it('splits, swaps the focused pane and collapses back to one app', () => {
    store.addToSplit('w2');
    expect(store.panes()).toEqual(['w1', 'w2']);
    expect(store.activeAppId()).toBe('w2');

    store.selectApp('w3'); // not on screen: replaces the focused pane
    expect(store.panes()).toEqual(['w1', 'w3']);

    store.selectApp('w1'); // on screen: only moves focus
    expect(store.panes()).toEqual(['w1', 'w3']);
    expect(store.activeAppId()).toBe('w1');

    store.removeFromSplit('w1');
    expect(store.panes()).toEqual(['w3']);
    expect(store.activeAppId()).toBe('w3');
  });

  it(`caps the split screen at ${MAX_SPLIT_PANES} panes and ignores other accounts' apps`, () => {
    for (const id of ['w2', 'w3', 'w4', 'w5']) store.addToSplit(id);
    expect(store.panes()).toEqual(['w1', 'w2', 'w3', 'w4']);
    store.addToSplit('x1');
    expect(store.panes()).not.toContain('x1');
  });

  it('keeps each account split separately', () => {
    store.addToSplit('w2');
    store.selectAccount('a2');
    expect(store.panes()).toEqual(['x1']);
    store.selectAccount('a1');
    expect(store.panes()).toEqual(['w1', 'w2']);
  });

  it('applies account switches to every app of the account', async () => {
    const w1 = store.webApps().find((w) => w.id === 'w1')!;
    expect(store.isMuted(w1)).toBe(false);
    await store.patchAccount('a1', { muted: true, notificationsEnabled: false });
    expect(store.isMuted(w1)).toBe(true);
    expect(store.notificationsAllowed(w1)).toBe(false);
    TestBed.tick();
    expect(blocked.at(-1)).toEqual(['persist:fwc-acc-a1']);
  });

  it('stops a disabled account: nothing on screen and no live web views', async () => {
    store.addToSplit('w2');
    expect(store.mountedApps().map((w) => w.id)).toEqual(['w1', 'w2']);
    await store.patchAccount('a1', { enabled: false });
    expect(store.panes()).toEqual([]);
    expect(store.mountedApps()).toEqual([]);
    TestBed.tick();
    expect(blocked.at(-1)).toContain('persist:fwc-acc-a1');
  });
});

describe('account switches', () => {
  it('presents "Sound" as the inverse of muted', () => {
    expect(isSwitchOn({ muted: true, notificationsEnabled: true, enabled: true }, 'muted')).toBe(false);
    expect(switchPatch('muted', true)).toEqual({ muted: false });
    expect(switchPatch('enabled', false)).toEqual({ enabled: false });
  });
});
