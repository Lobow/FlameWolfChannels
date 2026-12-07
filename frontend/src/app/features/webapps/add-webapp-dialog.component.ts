import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Account } from '../../core/models/account.model';
import { CatalogApp } from '../../core/models/webapp.model';
import { WorkspaceStore } from '../../core/state/workspace.store';
import { AppTileComponent } from '../../shared/ui/app-tile.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { ModalComponent } from '../../shared/ui/modal.component';
import { I18nService, TranslatePipe } from '../../core/i18n/i18n.service';

const HTTPS_URL = /^https:\/\/[^\s/$.?#].[^\s]*$/i;

/** Pick a web app from the catalog (or a custom URL) and its session mode. */
@Component({
  selector: 'app-add-webapp-dialog',
  imports: [ReactiveFormsModule, ModalComponent, IconComponent, AppTileComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="'addApp.title' | t: { account: account().name }" width="760px" (closed)="closed.emit()">
      <div class="session">
        <button type="button" class="mode" [class.selected]="!isolated()" (click)="isolated.set(false)">
          <app-icon name="users" />
          <div><strong>{{ 'addApp.sharedTitle' | t }}</strong><small>{{ 'addApp.sharedHelp' | t }}</small></div>
        </button>
        <button type="button" class="mode" [class.selected]="isolated()" (click)="isolated.set(true)">
          <app-icon name="lock" />
          <div><strong>{{ 'addApp.isolatedTitle' | t }}</strong><small>{{ 'addApp.isolatedHelp' | t }}</small></div>
        </button>
      </div>

      <div class="tabs" role="tablist">
        <button type="button" role="tab" [class.active]="tab() === 'catalog'" (click)="tab.set('catalog')">{{ 'addApp.catalog' | t }}</button>
        <button type="button" role="tab" [class.active]="tab() === 'custom'" (click)="tab.set('custom')">{{ 'addApp.custom' | t }}</button>
      </div>

      @if (tab() === 'catalog') {
        <label class="search">
          <app-icon name="search" />
          <input [placeholder]="'addApp.search' | t" [value]="query()" (input)="query.set($any($event.target).value)" />
        </label>
        @for (group of groups(); track group.category) {
          <h3>{{ group.label }}</h3>
          <div class="grid">
            @for (app of group.apps; track app.id) {
              <button type="button" class="card" [disabled]="busy()" (click)="addFromCatalog(app)">
                <app-tile [name]="app.name" [color]="app.color" [catalogId]="app.id" [size]="38" />
                <span class="name">{{ app.name }}</span>
                <small>{{ app.description }}</small>
              </button>
            }
          </div>
        } @empty {
          <p class="empty">{{ 'addApp.empty' | t }}</p>
        }
      } @else {
        <form id="custom-app" [formGroup]="custom" (ngSubmit)="addCustom()">
          <label class="field"><span>{{ 'common.name' | t }}</span><input formControlName="name" maxlength="64" [placeholder]="'addApp.namePlaceholder' | t" /></label>
          <label class="field"><span>{{ 'common.urlHttps' | t }}</span><input formControlName="url" maxlength="2048" placeholder="https://..." /></label>
          <label class="field color"><span>{{ 'common.color' | t }}</span><input type="color" formControlName="color" /></label>
        </form>
      }
      <ng-container modal-actions>
        @if (tab() === 'custom') {
          <button class="btn" type="submit" form="custom-app" [disabled]="custom.invalid || busy()">{{ 'common.add' | t }}</button>
        }
      </ng-container>
    </app-modal>
  `,
  styles: `
    .session { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .mode { display: flex; gap: 12px; align-items: flex-start; text-align: left; padding: 12px; border-radius: 12px; cursor: pointer;
      background: var(--fw-surface-alt); color: var(--fw-text); border: 2px solid transparent; }
    .mode.selected { border-color: var(--fw-primary); }
    .mode app-icon { color: var(--fw-primary); margin-top: 2px; }
    .mode small { display: block; color: var(--fw-text-muted); margin-top: 4px; line-height: 1.35; }
    .tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--fw-border); margin-bottom: 12px; }
    .tabs button { background: none; border: 0; padding: 8px 14px; color: var(--fw-text-muted); cursor: pointer; border-bottom: 2px solid transparent; font: inherit; }
    .tabs button.active { color: var(--fw-text); border-bottom-color: var(--fw-primary); }
    .search { display: flex; align-items: center; gap: 8px; padding: 0 12px; border-radius: 10px; background: var(--fw-surface-alt); color: var(--fw-text-muted); }
    .search input { flex: 1; border: 0; background: none; padding: 10px 0; color: var(--fw-text); outline: none; font: inherit; }
    h3 { font-size: .78rem; text-transform: uppercase; letter-spacing: .06em; color: var(--fw-text-muted); margin: 16px 0 8px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
    .card { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 8px; border-radius: 12px; cursor: pointer;
      background: var(--fw-surface-alt); border: 1px solid transparent; color: var(--fw-text); transition: transform .12s, border-color .12s; }
    .card:hover { transform: translateY(-2px); border-color: var(--fw-primary); }
    .card small { color: var(--fw-text-muted); font-size: .75rem; text-align: center; }
    .name { font-weight: 600; }
    .color input { width: 64px; height: 36px; padding: 2px; }
    .empty { color: var(--fw-text-muted); }
  `,
})
export class AddWebAppDialogComponent {
  readonly account = input.required<Account>();
  readonly closed = output<void>();

  private readonly store = inject(WorkspaceStore);
  private readonly i18n = inject(I18nService);
  protected readonly tab = signal<'catalog' | 'custom'>('catalog');
  protected readonly isolated = signal(false);
  protected readonly query = signal('');
  protected readonly busy = signal(false);
  protected readonly custom = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(64)]],
    url: ['https://', [Validators.required, Validators.pattern(HTTPS_URL)]],
    color: ['#ff6a1a'],
  });

  /** Catalog in the UI language, grouped by category and filtered by the search box. */
  protected readonly groups = computed(() => {
    this.i18n.language(); // re-group when the language changes
    const q = this.query().trim().toLowerCase();
    const map = new Map<string, CatalogApp[]>();
    for (const raw of this.store.catalog()) {
      const app = { ...raw, name: this.i18n.catalogName(raw), description: this.i18n.catalogDescription(raw) };
      const label = this.i18n.category(app.category);
      if (q && !`${app.name} ${app.description} ${label}`.toLowerCase().includes(q)) continue;
      map.set(app.category, [...(map.get(app.category) ?? []), app]);
    }
    return [...map].map(([category, apps]) => ({ category, label: this.i18n.category(category), apps }));
  });

  async addFromCatalog(app: CatalogApp): Promise<void> {
    // app.name is already in the UI language (e.g. "Google Agenda" / "Google Calendar").
    await this.add({ catalogId: app.id, name: app.name, isolated: this.isolated() });
  }

  async addCustom(): Promise<void> {
    if (this.custom.invalid) return;
    await this.add({ ...this.custom.getRawValue(), isolated: this.isolated() });
  }

  private async add(input: Parameters<WorkspaceStore['addWebApp']>[1]): Promise<void> {
    this.busy.set(true);
    const ok = await this.store.addWebApp(this.account().id, input);
    this.busy.set(false);
    if (ok) this.closed.emit();
  }
}
