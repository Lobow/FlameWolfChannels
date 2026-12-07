import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConfirmService } from '../../core/services/confirm.service';
import { ModalComponent } from './modal.component';
import { TranslatePipe } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-confirm-host',
  imports: [ModalComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (confirm.pending(); as req) {
      <app-modal [title]="req.title" width="420px" (closed)="req.resolve(false)">
        <p class="msg">{{ req.message }}</p>
        <ng-container modal-actions>
          <button class="btn ghost" type="button" (click)="req.resolve(false)">{{ 'common.cancel' | t }}</button>
          <button class="btn" [class.danger]="req.danger" type="button" (click)="req.resolve(true)">{{ req.confirmLabel }}</button>
        </ng-container>
      </app-modal>
    }
  `,
  styles: `.msg { margin: 0; color: var(--fw-text-muted); line-height: 1.5; }`,
})
export class ConfirmHostComponent {
  protected readonly confirm = inject(ConfirmService);
}
