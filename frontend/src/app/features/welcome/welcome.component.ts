import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '../../shared/ui/icon.component';
import { TranslatePipe } from '../../core/i18n/i18n.service';

/** Empty states: no account yet, or an account without web apps. */
@Component({
  selector: 'app-welcome',
  imports: [IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <img src="logo.png" alt="" />
      @if (mode() === 'no-account') {
        <h1>{{ 'welcome.title' | t }}</h1>
        <p>{{ 'welcome.text' | t }}</p>
        <button class="btn big" type="button" (click)="action.emit()"><app-icon name="plus" /> {{ 'welcome.createFirst' | t }}</button>
      } @else {
        <h1>{{ 'welcome.noAppsTitle' | t }}</h1>
        <p>{{ 'welcome.noAppsText' | t }}</p>
        <button class="btn big" type="button" (click)="action.emit()"><app-icon name="plus" /> {{ 'welcome.addApp' | t }}</button>
      }
    </div>
  `,
  styles: `
    :host { position: absolute; inset: 0; display: grid; place-items: center; z-index: 2;
      background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--fw-primary) 14%, var(--fw-bg)), var(--fw-bg) 60%); }
    .card { max-width: 520px; text-align: center; padding: 24px; }
    img { width: 140px; height: 140px; border-radius: 32px; filter: drop-shadow(0 12px 32px color-mix(in srgb, var(--fw-primary) 45%, transparent));
      animation: float 4s ease-in-out infinite; }
    h1 { margin: 24px 0 8px; font-size: 1.6rem; }
    p { color: var(--fw-text-muted); line-height: 1.6; margin: 0 0 24px; }
    @keyframes float { 50% { transform: translateY(-8px) } }
  `,
})
export class WelcomeComponent {
  readonly mode = input.required<'no-account' | 'no-apps'>();
  readonly action = output<void>();
}
