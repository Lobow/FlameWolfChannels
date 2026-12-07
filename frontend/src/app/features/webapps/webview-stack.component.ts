import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WorkspaceStore } from '../../core/state/workspace.store';
import { WebAppViewComponent } from './webapp-view.component';

/**
 * Keeps every opened web app alive (so chats keep receiving messages) and
 * only reveals the active one.
 */
@Component({
  selector: 'app-webview-stack',
  imports: [WebAppViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (app of store.mountedApps(); track app.id) {
      <app-webapp-view [app]="app" [class.visible]="app.id === store.activeAppId()" />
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
}
