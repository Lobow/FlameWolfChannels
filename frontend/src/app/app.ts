import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ShellComponent } from './features/shell/shell.component';
import { ConfirmHostComponent } from './shared/ui/confirm-host.component';
import { ToastHostComponent } from './shared/ui/toast-host.component';

@Component({
  selector: 'app-root',
  imports: [ShellComponent, ToastHostComponent, ConfirmHostComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-shell />
    <app-confirm-host />
    <app-toast-host />
  `,
})
export class App {}
