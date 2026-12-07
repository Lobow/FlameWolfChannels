import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '../../shared/ui/icon.component';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { BACKUP_ACCEPT } from '../../core/services/backup.service';

export type WelcomeMode = 'no-account' | 'no-apps' | 'account-disabled';

/** Empty states: no account yet, an account without web apps, or a disabled account. */
@Component({
  selector: 'app-welcome',
  imports: [IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <img src="logo.png" alt="" [class.dim]="mode() === 'account-disabled'" />
      @switch (mode()) {
        @case ('no-account') {
          <h1>{{ 'welcome.title' | t }}</h1>
          <p>{{ 'welcome.text' | t }}</p>
          <button class="btn big" type="button" (click)="action.emit()"><app-icon name="plus" /> {{ 'welcome.createFirst' | t }}</button>
          <div class="or"><span>{{ 'welcome.or' | t }}</span></div>
          <input #picker type="file" hidden [accept]="accept" (change)="pick(picker)" />
          <button class="btn ghost" type="button" (click)="picker.click()"><app-icon name="upload" /> {{ 'welcome.import' | t }}</button>
        }
        @case ('no-apps') {
          <h1>{{ 'welcome.noAppsTitle' | t }}</h1>
          <p>{{ 'welcome.noAppsText' | t }}</p>
          <button class="btn big" type="button" (click)="action.emit()"><app-icon name="plus" /> {{ 'welcome.addApp' | t }}</button>
        }
        @case ('account-disabled') {
          <h1>{{ 'account.disabledTitle' | t }}</h1>
          <p>{{ 'account.disabledText' | t: { name: accountName() } }}</p>
          <button class="btn big" type="button" (click)="action.emit()"><app-icon name="power" /> {{ 'account.enable' | t }}</button>
        }
      }
    </div>
  `,
  styles: `
    :host { position: absolute; inset: 0; display: grid; place-items: center; z-index: 2;
      background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--fw-primary) 14%, var(--fw-bg)), var(--fw-bg) 60%); }
    .card { max-width: 520px; text-align: center; padding: 24px; display: flex; flex-direction: column; align-items: center; }
    img { width: 140px; height: 140px; border-radius: 32px; filter: drop-shadow(0 12px 32px color-mix(in srgb, var(--fw-primary) 45%, transparent));
      animation: float 4s ease-in-out infinite; }
    img.dim { filter: grayscale(1); opacity: .5; animation: none; }
    h1 { margin: 24px 0 8px; font-size: 1.6rem; }
    p { color: var(--fw-text-muted); line-height: 1.6; margin: 0 0 24px; }
    .or { display: flex; align-items: center; gap: 12px; width: 260px; margin: 18px 0; color: var(--fw-text-muted); font-size: .85rem;
      text-transform: uppercase; letter-spacing: .08em; }
    .or::before, .or::after { content: ''; flex: 1; height: 1px; background: var(--fw-border); }
    @keyframes float { 50% { transform: translateY(-8px) } }
  `,
})
export class WelcomeComponent {
  readonly mode = input.required<WelcomeMode>();
  /** Name shown in the disabled-account state. */
  readonly accountName = input('');
  readonly action = output<void>();
  /** A backup file picked in the no-account state. */
  readonly importFile = output<File>();
  protected readonly accept = BACKUP_ACCEPT;

  protected pick(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = ''; // picking the same file again must fire (change) again
    if (file) this.importFile.emit(file);
  }
}
