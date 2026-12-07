import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { brandIconClass } from './brand-icons';

/**
 * Square tile for a web app. Priority: Flaticon brand glyph (catalog apps) on
 * its brand color, then the page favicon, then the name's initial.
 */
@Component({
  selector: 'app-tile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tile" [style.background]="showFavicon() ? 'var(--fw-surface)' : color()" [style.width.px]="size()" [style.height.px]="size()">
      @if (brand(); as brand) {
        <i [class]="brand" [style.font-size.px]="size() * 0.55" aria-hidden="true"></i>
      } @else if (showFavicon()) {
        <img [src]="icon()" alt="" (error)="iconOk.set(false)" referrerpolicy="no-referrer" />
      } @else {
        <span [style.font-size.px]="size() * 0.45">{{ initial() }}</span>
      }
    </div>
  `,
  styles: `
    .tile { border-radius: 30%; display: grid; place-items: center; overflow: hidden; color: #fff;
      font-weight: 700; box-shadow: 0 2px 6px rgb(0 0 0 / .25); }
    img { width: 70%; height: 70%; object-fit: contain; }
    i { display: flex; line-height: 1; }
  `,
})
export class AppTileComponent {
  readonly name = input.required<string>();
  readonly color = input('#ff6a1a');
  readonly icon = input<string | undefined>();
  /** Catalog app id; selects a Flaticon brand glyph when one exists. */
  readonly catalogId = input<string | undefined>();
  readonly size = input(40);
  protected readonly iconOk = signal(true);
  protected readonly brand = computed(() => brandIconClass(this.catalogId()));
  protected readonly showFavicon = computed(() => !this.brand() && !!this.icon() && this.iconOk());
  protected readonly initial = computed(() => this.name().trim().charAt(0).toUpperCase() || '?');
}
