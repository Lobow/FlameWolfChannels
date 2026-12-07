import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { releaseHighlights, UpdateService } from '../../core/services/update.service';
import { IconComponent } from './icon.component';
import { ModalComponent } from './modal.component';

/** Pop-up announcing a newer release published on GitHub. */
@Component({
  selector: 'app-update-dialog',
  imports: [ModalComponent, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (updates.available(); as update) {
      <app-modal [title]="'update.title' | t" width="520px" (closed)="updates.later()">
        <div class="versions">
          <img src="logo.png" alt="" />
          <div>
            <strong>{{ 'update.available' | t: { version: update.version } }}</strong>
            <small>{{ 'update.current' | t: { version: update.currentVersion } }}</small>
          </div>
        </div>
        @if (highlights().length) {
          <h3>{{ 'update.whatsNew' | t }}</h3>
          <ul>
            @for (item of highlights(); track $index) { <li>{{ item }}</li> }
          </ul>
        }
        <p class="hint">{{ 'update.hint' | t }}</p>
        <ng-container modal-actions>
          <button class="btn ghost" type="button" (click)="updates.skip()">{{ 'update.skip' | t }}</button>
          <span class="spacer"></span>
          <button class="btn ghost" type="button" (click)="updates.later()">{{ 'update.later' | t }}</button>
          <button class="btn" type="button" (click)="updates.download()"><app-icon name="download" /> {{ 'update.download' | t }}</button>
        </ng-container>
      </app-modal>
    }
  `,
  styles: `
    .versions { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
    .versions img { width: 56px; height: 56px; border-radius: 14px; }
    .versions strong { display: block; font-size: 1.05rem; }
    .versions small { color: var(--fw-text-muted); }
    h3 { margin: 6px 0 8px; font-size: .95rem; }
    ul { margin: 0; padding-left: 20px; max-height: 220px; overflow-y: auto; line-height: 1.55; }
    .hint { margin: 14px 0 0; color: var(--fw-text-muted); font-size: .88rem; line-height: 1.5; }
    .spacer { flex: 1; }
  `,
})
export class UpdateDialogComponent {
  protected readonly updates = inject(UpdateService);
  protected readonly highlights = computed(() => releaseHighlights(this.updates.available()?.notes ?? ''));
}
