import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from './icon.component';
import { TranslatePipe } from '../../core/i18n/i18n.service';

/** Accessible modal shell. Closes on backdrop click and Escape. */
@Component({
  selector: 'app-modal',
  imports: [IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div class="backdrop" (click)="closed.emit()"></div>
    <section class="modal" role="dialog" aria-modal="true" [attr.aria-label]="title()" [style.width]="width()">
      <header>
        <h2>{{ title() }}</h2>
        <button class="icon-btn" type="button" (click)="closed.emit()" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button>
      </header>
      <div class="body"><ng-content /></div>
      <footer><ng-content select="[modal-actions]" /></footer>
    </section>
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; }
    .backdrop { position: absolute; inset: 0; background: rgb(0 0 0 / .55); backdrop-filter: blur(3px); animation: fade .15s; }
    .modal { position: relative; max-width: calc(100vw - 48px); max-height: calc(100vh - 48px); display: flex; flex-direction: column;
      background: var(--fw-surface); color: var(--fw-text); border: 1px solid var(--fw-border); border-radius: 16px;
      box-shadow: 0 24px 64px rgb(0 0 0 / .45); animation: pop .18s ease-out; }
    header { display: flex; align-items: center; justify-content: space-between; padding: 18px 20px 8px; }
    h2 { margin: 0; font-size: 1.15rem; }
    .body { padding: 8px 20px; overflow: auto; }
    footer { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px 18px; }
    footer:empty { display: none; }
    @keyframes fade { from { opacity: 0 } }
    @keyframes pop { from { opacity: 0; transform: translateY(8px) scale(.98) } }
  `,
})
export class ModalComponent {
  readonly title = input.required<string>();
  readonly width = input('480px');
  readonly closed = output<void>();
}
