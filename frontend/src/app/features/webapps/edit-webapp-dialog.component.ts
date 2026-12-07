import { ChangeDetectionStrategy, Component, inject, input, OnInit, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { WebApp } from '../../core/models/webapp.model';
import { WorkspaceStore } from '../../core/state/workspace.store';
import { ModalComponent } from '../../shared/ui/modal.component';
import { TranslatePipe } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-edit-webapp-dialog',
  imports: [ReactiveFormsModule, ModalComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="'editApp.title' | t" (closed)="closed.emit()">
      <form id="edit-app" [formGroup]="form" (ngSubmit)="save()">
        <label class="field"><span>{{ 'common.name' | t }}</span><input formControlName="name" maxlength="64" /></label>
        <label class="field"><span>{{ 'common.urlHttps' | t }}</span><input formControlName="url" maxlength="2048" /></label>
        <label class="field"><span>{{ 'common.color' | t }}</span><input type="color" formControlName="color" class="color" /></label>
        <label class="toggle"><input type="checkbox" formControlName="notificationsEnabled" /> {{ 'editApp.notifications' | t }}</label>
        <label class="toggle"><input type="checkbox" formControlName="muted" /> {{ 'editApp.muted' | t }}</label>
        <label class="toggle"><input type="checkbox" formControlName="enabled" /> {{ 'editApp.enabled' | t }}</label>
        <p class="hint">{{ 'editApp.session' | t }} <strong>{{ (app().isolated ? 'editApp.sessionIsolated' : 'editApp.sessionShared') | t }}</strong></p>
      </form>
      <ng-container modal-actions>
        <button class="btn ghost" type="button" (click)="closed.emit()">{{ 'common.cancel' | t }}</button>
        <button class="btn" type="submit" form="edit-app" [disabled]="form.invalid">{{ 'common.save' | t }}</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .color { width: 64px; height: 36px; padding: 2px; }
    .hint { color: var(--fw-text-muted); font-size: .88rem; }
  `,
})
export class EditWebAppDialogComponent implements OnInit {
  readonly app = input.required<WebApp>();
  readonly closed = output<void>();
  private readonly store = inject(WorkspaceStore);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(64)]],
    url: ['', [Validators.required, Validators.pattern(/^https:\/\/\S+$/i)]],
    color: ['#ff6a1a'],
    notificationsEnabled: [true],
    muted: [false],
    enabled: [true],
  });

  ngOnInit(): void {
    const { name, url, color, notificationsEnabled, muted, enabled } = this.app();
    this.form.setValue({ name, url, color, notificationsEnabled, muted, enabled });
  }

  async save(): Promise<void> {
    if (await this.store.updateWebApp(this.app().id, this.form.getRawValue())) this.closed.emit();
  }
}
