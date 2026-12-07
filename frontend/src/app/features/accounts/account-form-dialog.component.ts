import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Account, AccountPatch } from '../../core/models/account.model';
import { ACCOUNT_SWITCHES, AccountSwitch, isSwitchOn, switchPatch } from './account-switches';
import { WorkspaceStore } from '../../core/state/workspace.store';
import { ConfirmService } from '../../core/services/confirm.service';
import { ModalComponent } from '../../shared/ui/modal.component';
import { ToastService } from '../../core/services/toast.service';
import { AVATAR_ACCEPT, AvatarImageError, toAvatarPng } from '../../shared/utils/avatar-image';
import { I18nService, TranslatePipe } from '../../core/i18n/i18n.service';

export const ACCOUNT_COLORS = ['#ff6a1a', '#e53935', '#ffb300', '#43a047', '#00acc1', '#1e88e5', '#5e35b1', '#d81b60', '#6d4c41', '#546e7a', '#ffffff'];

/** Create / edit / delete an account (a Google account or any identity). */
@Component({
  selector: 'app-account-form-dialog',
  imports: [ReactiveFormsModule, ModalComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="(account() ? 'account.edit' : 'account.new') | t" (closed)="closed.emit()">
      <form id="account-form" [formGroup]="form" (ngSubmit)="submit()">
        <p class="hint">{{ 'account.hint' | t }}</p>
        <div class="field">
          <span>{{ 'account.photo' | t }}</span>
          <div class="photo">
            <span class="preview" [style.background]="form.controls.color.value">
              @if (avatar()) {
                <img [src]="avatar()" alt="" />
              } @else {
                {{ initials() }}
              }
            </span>
            <div class="photo-actions">
              <input #picker type="file" hidden [accept]="accept" (change)="pick(picker)" />
              <button class="btn ghost" type="button" (click)="picker.click()" [disabled]="busy()">
                {{ (avatar() ? 'account.photoChange' : 'account.photoUpload') | t }}
              </button>
              @if (avatar()) {
                <button class="btn ghost danger" type="button" (click)="clearAvatar()" [disabled]="busy()">{{ 'common.remove' | t }}</button>
              }
            </div>
          </div>
        </div>
        <label class="field">
          <span>{{ 'common.name' | t }}</span>
          <input formControlName="name" maxlength="64" [placeholder]="'account.namePlaceholder' | t" autofocus />
        </label>
        <label class="field">
          <span>{{ 'account.email' | t }}</span>
          <input formControlName="email" type="email" maxlength="254" [placeholder]="'account.emailPlaceholder' | t" />
        </label>
        <div class="field">
          <span>{{ 'common.color' | t }}</span>
          <div class="swatches">
            @for (c of colors; track c) {
              <button type="button" class="swatch" [style.background]="c" [class.selected]="form.controls.color.value === c"
                      (click)="form.controls.color.setValue(c)" [attr.aria-label]="'account.colorOption' | t: { color: c }"></button>
            }
          </div>
        </div>
        <div class="field">
          <span>{{ 'account.options' | t }}</span>
          <div class="switches">
            @for (s of switchList; track s.key) {
              <label class="switch">
                <span><strong>{{ s.label | t }}</strong><small>{{ s.help | t }}</small></span>
                <input type="checkbox" role="switch" [checked]="isOn(s.key)" (change)="toggle(s.key)" />
              </label>
            }
          </div>
        </div>
      </form>
      <ng-container modal-actions>
        @if (account()) {
          <button class="btn danger ghost" type="button" (click)="remove()" [disabled]="busy()">{{ 'account.delete' | t }}</button>
          <span class="spacer"></span>
        }
        <button class="btn ghost" type="button" (click)="closed.emit()">{{ 'common.cancel' | t }}</button>
        <button class="btn" type="submit" form="account-form" [disabled]="form.invalid || busy()">{{ 'common.save' | t }}</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .hint { margin: 0 0 16px; color: var(--fw-text-muted); font-size: .9rem; line-height: 1.45; }
    .swatches { display: flex; flex-wrap: wrap; gap: 8px; }
    .swatch { width: 28px; height: 28px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; }
    .swatch.selected { border-color: var(--fw-text); box-shadow: 0 0 0 2px var(--fw-surface) inset; }
    .spacer { flex: 1; }
    .photo { display: flex; align-items: center; gap: 14px; }
    .preview { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; overflow: hidden; flex: none;
      color: #fff; font-weight: 700; font-size: 1.3rem; text-shadow: 0 1px 2px rgb(0 0 0 / .35); }
    .preview img { width: 100%; height: 100%; object-fit: cover; }
    .photo-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .switches { display: flex; flex-direction: column; gap: 6px; }
    .switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; border-radius: 10px;
      background: var(--fw-surface-alt); cursor: pointer; }
    .switch small { display: block; color: var(--fw-text-muted); font-size: .8rem; margin-top: 2px; line-height: 1.35; }
  `,
})
export class AccountFormDialogComponent implements OnInit {
  readonly account = input<Account | null>(null);
  readonly closed = output<void>();

  private readonly store = inject(WorkspaceStore);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  protected readonly accept = AVATAR_ACCEPT;
  /** Picture shown in the dialog: PNG data URL or '' (none). */
  protected readonly avatar = signal('');
  private avatarChanged = false;
  protected readonly colors = ACCOUNT_COLORS;
  protected readonly switchList = ACCOUNT_SWITCHES;
  /** Switch values being edited; saved together with the form. */
  protected readonly switches = signal<Required<AccountPatch>>({ muted: false, notificationsEnabled: true, enabled: true });
  protected readonly busy = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(64)]],
    email: ['', [Validators.email, Validators.maxLength(254)]],
    color: [ACCOUNT_COLORS[0], Validators.required],
  });

  private readonly name = toSignal(this.form.controls.name.valueChanges, { initialValue: '' });
  protected readonly initials = computed(() => {
    const parts = (this.name() ?? '').trim().split(/\s+/);
    return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
  });

  ngOnInit(): void {
    const a = this.account();
    if (a) {
      this.form.setValue({ name: a.name, email: a.email, color: a.color });
      this.avatar.set(a.avatar ?? '');
      this.switches.set({ muted: a.muted, notificationsEnabled: a.notificationsEnabled, enabled: a.enabled });
    }
    else this.form.controls.color.setValue(ACCOUNT_COLORS[this.store.accounts().length % ACCOUNT_COLORS.length]);
  }

  protected async pick(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = ''; // picking the same file again must fire (change) again
    if (!file) return;
    try {
      this.avatar.set(await toAvatarPng(file));
      this.avatarChanged = true;
    } catch (err) {
      this.toast.error(err, err instanceof AvatarImageError ? this.i18n.t(err.key) : undefined);
    }
  }

  protected isOn(key: AccountSwitch): boolean {
    return isSwitchOn(this.switches(), key);
  }

  protected toggle(key: AccountSwitch): void {
    this.switches.update((s) => ({ ...s, ...switchPatch(key, !isSwitchOn(s, key)) }));
  }

  /** Only the switches that differ from the saved account (or from a new account's defaults). */
  private changedSwitches(): AccountPatch | null {
    const before = this.account() ?? { muted: false, notificationsEnabled: true, enabled: true };
    const now = this.switches();
    const patch: AccountPatch = {};
    for (const key of Object.keys(now) as AccountSwitch[]) {
      if (now[key] !== before[key]) patch[key] = now[key];
    }
    return Object.keys(patch).length ? patch : null;
  }

  protected clearAvatar(): void {
    this.avatar.set('');
    this.avatarChanged = true;
  }

  async submit(): Promise<void> {
    if (this.form.invalid) return;
    this.busy.set(true);
    const value = this.form.getRawValue();
    const a = this.account();
    let id: string | undefined = a?.id;
    if (a) {
      if (!(await this.store.updateAccount(a.id, value))) id = undefined;
    } else {
      id = (await this.store.createAccount(value))?.id;
    }
    // The picture and switches are saved after the account exists (a new account needs its id).
    const switches = this.changedSwitches();
    const ok =
      !!id &&
      (!this.avatarChanged || (await this.store.setAccountAvatar(id, this.avatar() || null))) &&
      (!switches || (await this.store.patchAccount(id, switches)));
    this.busy.set(false);
    // A new account is kept even if only its picture failed (the error was shown).
    if (ok || (id && !a)) this.closed.emit();
  }

  async remove(): Promise<void> {
    const a = this.account();
    if (!a) return;
    const ok = await this.confirm.ask(this.i18n.t('account.delete'), this.i18n.t('account.deleteMessage', { name: a.name }), {
      confirmLabel: this.i18n.t('account.deleteConfirm'),
      danger: true,
    });
    if (!ok) return;
    this.busy.set(true);
    await this.store.removeAccount(a.id);
    this.busy.set(false);
    this.closed.emit();
  }
}
