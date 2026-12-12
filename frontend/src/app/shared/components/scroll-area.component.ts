import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type ScrollAxis = 'vertical' | 'horizontal' | 'both';
export type ScrollTone = 'surface' | 'dark';
export type ScrollSize = 'thin' | 'compact';

@Component({
  selector: 'app-scroll-area',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="scroll-area"
      [class.axis-vertical]="axis() === 'vertical'"
      [class.axis-horizontal]="axis() === 'horizontal'"
      [class.axis-both]="axis() === 'both'"
      [class.tone-dark]="tone() === 'dark'"
      [class.size-compact]="size() === 'compact'"
      [style.max-height]="maxHeight()"
      [attr.aria-label]="ariaLabel()"
      [attr.role]="ariaLabel() ? 'region' : null"
      [attr.tabindex]="ariaLabel() ? 0 : null">
      <ng-content />
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 0;
      min-width: 0;
    }

    .scroll-area {
      width: 100%;
      height: 100%;
      overscroll-behavior: contain;
      scroll-behavior: smooth;
      --sa-size: var(--scrollbar-size);
      --sa-thumb: var(--scrollbar-thumb);
      --sa-thumb-hover: var(--scrollbar-thumb-hover);
    }

    .axis-vertical {
      overflow-y: auto;
      overflow-x: hidden;
    }

    .axis-horizontal {
      overflow-x: auto;
      overflow-y: hidden;
    }

    .axis-both {
      overflow: auto;
    }

    .tone-dark {
      --sa-thumb: var(--scrollbar-thumb-on-dark);
      --sa-thumb-hover: var(--scrollbar-thumb-on-dark-hover);
    }

    .size-compact {
      --sa-size: var(--scrollbar-size-compact);
    }

    .scroll-area::-webkit-scrollbar {
      width: var(--sa-size);
      height: var(--sa-size);
    }

    .scroll-area::-webkit-scrollbar-track {
      background: var(--scrollbar-track);
    }

    .scroll-area::-webkit-scrollbar-thumb {
      background-color: var(--sa-thumb);
      border-radius: var(--radius-pill);
    }

    .scroll-area::-webkit-scrollbar-thumb:hover {
      background-color: var(--sa-thumb-hover);
    }

    .scroll-area::-webkit-scrollbar-button,
    .scroll-area::-webkit-scrollbar-corner {
      display: none;
      background: transparent;
    }

    @supports not selector(::-webkit-scrollbar) {
      .scroll-area {
        scrollbar-width: thin;
        scrollbar-color: var(--sa-thumb) var(--scrollbar-track);
      }
    }
  `]
})
export class ScrollAreaComponent {
  readonly axis = input<ScrollAxis>('vertical');
  readonly maxHeight = input<string | null>(null);
  readonly tone = input<ScrollTone>('surface');
  readonly size = input<ScrollSize>('thin');
  readonly ariaLabel = input<string | null>(null);
}
