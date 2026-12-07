import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (t of toast.toasts(); track t.id) {
      <div class="toast" [class]="t.kind" role="status" (click)="toast.dismiss(t.id)">{{ t.message }}</div>
    }
  `,
  styles: `
    :host { position: fixed; right: 20px; bottom: 20px; z-index: 200; display: flex; flex-direction: column; gap: 8px; }
    .toast { min-width: 240px; max-width: 380px; padding: 12px 16px; border-radius: 12px; cursor: pointer;
      background: var(--fw-surface); color: var(--fw-text); border: 1px solid var(--fw-border);
      border-left: 4px solid var(--fw-primary); box-shadow: 0 8px 24px rgb(0 0 0 / .35); animation: in .2s ease-out; }
    .error { border-left-color: var(--fw-danger); }
    .success { border-left-color: var(--fw-success); }
    @keyframes in { from { opacity: 0; transform: translateX(16px) } }
  `,
})
export class ToastHostComponent {
  protected readonly toast = inject(ToastService);
}
