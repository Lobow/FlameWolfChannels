import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { WorkspaceStore } from '../../core/state/workspace.store';
import { WebAppViewComponent } from './webapp-view.component';

/**
 * Keeps every opened web app alive (so chats keep receiving messages) and
 * reveals the ones on screen: the active app, or the split-screen panes side
 * by side. Panes are laid out by position only: a <webview> moved to another
 * place in the DOM reloads its page.
 */
@Component({
  selector: 'app-webview-stack',
  imports: [WebAppViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (app of store.mountedApps(); track app.id) {
      @let pane = store.panes().indexOf(app.id);
      <app-webapp-view [app]="app" [inSplit]="split() && pane >= 0"
                       [class.visible]="pane >= 0" [class.divided]="pane > 0"
                       [class.focused]="split() && app.id === store.activeAppId()"
                       [style.left.%]="pane > 0 ? (pane * 100) / count() : 0"
                       [style.width.%]="pane >= 0 ? 100 / count() : 100" />
    }
  `,
  styles: `
    :host { position: absolute; inset: 0; }
    app-webapp-view { visibility: hidden; z-index: 0; }
    app-webapp-view.visible { visibility: visible; z-index: 1; }
  `,
})
export class WebviewStackComponent {
  protected readonly store = inject(WorkspaceStore);
  protected readonly count = computed(() => Math.max(1, this.store.panes().length));
  protected readonly split = computed(() => this.store.panes().length > 1);
}
