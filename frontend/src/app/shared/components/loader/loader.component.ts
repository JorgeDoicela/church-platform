import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LoaderMode, LoaderSize, LoaderTone } from './loader.models';

@Component({
  selector: 'app-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.mode-inline]': 'mode() === "inline"',
    '[class.mode-block]': 'mode() === "block"',
    '[class.mode-container]': 'mode() === "container"',
    '[class.mode-fullscreen]': 'mode() === "fullscreen"',
    '[class.with-backdrop]': 'hasBackdrop()'
  },
  template: `
    <div
      class="loader-shell"
      [class.surface-glass-card]="hasCard()"
      [class.loader-card]="hasCard()"
      [class.loader-inline-layout]="mode() === 'inline'"
      role="status"
      aria-live="polite"
      [attr.aria-label]="resolvedAriaLabel()">
      <div
        class="bars"
        [class.size-xs]="size() === 'xs'"
        [class.size-sm]="size() === 'sm'"
        [class.size-md]="size() === 'md'"
        [class.size-lg]="size() === 'lg'"
        [class.tone-brand]="tone() === 'brand'"
        [class.tone-primary]="tone() === 'primary'"
        [class.tone-light]="tone() === 'light'"
        [class.tone-inherit]="tone() === 'inherit'"
        aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </div>

      @if (label() || sublabel()) {
        <div class="loader-copy">
          @if (label(); as text) {
            <span class="loader-label" [class.loader-label-light]="tone() === 'light'">{{ text }}</span>
          }
          @if (sublabel(); as detail) {
            <span class="loader-sublabel" [class.loader-sublabel-light]="tone() === 'light'">{{ detail }}</span>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    :host(.mode-block) {
      display: flex;
      width: 100%;
      padding: var(--space-8) var(--space-4);
    }

    :host(.mode-container) {
      position: absolute;
      inset: 0;
      z-index: 20;
      display: grid;
      place-items: center;
      padding: var(--space-4);
      border-radius: inherit;
    }

    :host(.mode-fullscreen) {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: grid;
      place-items: center;
      padding: var(--space-4);
    }

    :host(.with-backdrop) {
      background-color: rgba(var(--scrim-rgb), 0.36);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
    }

    .loader-shell {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--space-3);
      text-align: center;
    }

    .loader-inline-layout {
      flex-direction: row;
      gap: var(--space-2);
      text-align: left;
    }

    .loader-card {
      min-width: min(300px, calc(100vw - var(--space-8)));
      padding: var(--space-8) var(--space-6);
      border-radius: var(--radius-xl);
    }

    .bars {
      --bar-w: 6px;
      --bar-h: 36px;
      --bar-gap: 6px;
      display: inline-flex;
      align-items: center;
      gap: var(--bar-gap);
      height: var(--bar-h);
      flex-shrink: 0;
    }

    .size-xs { --bar-w: 3px; --bar-h: 14px; --bar-gap: 3px; }
    .size-sm { --bar-w: 4px; --bar-h: 22px; --bar-gap: 4px; }
    .size-md { --bar-w: 6px; --bar-h: 36px; --bar-gap: 6px; }
    .size-lg { --bar-w: 8px; --bar-h: 48px; --bar-gap: 8px; }

    .bars span {
      width: var(--bar-w);
      height: var(--bar-h);
      border-radius: var(--radius-pill);
      transform-origin: center;
      will-change: transform, opacity;
      animation: loader-harmonic 1.05s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
    }

    .bars span:nth-child(2) { animation-delay: 140ms; }
    .bars span:nth-child(3) { animation-delay: 280ms; }
    .bars span:nth-child(4) { animation-delay: 420ms; }

    .tone-brand span:nth-child(1),
    .tone-brand span:nth-child(4),
    .tone-primary span {
      background-color: var(--accent-primary);
    }

    .tone-brand span:nth-child(2) {
      background-color: var(--brand-sky);
    }

    .tone-brand span:nth-child(3) {
      background-color: var(--brand-gold);
    }

    .tone-light span {
      background-color: var(--brand-white);
    }

    .tone-inherit span {
      background-color: currentColor;
    }

    .loader-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .loader-label {
      font-family: var(--font-heading);
      font-size: 0.78rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-primary);
    }

    .loader-sublabel {
      font-size: 0.84rem;
      color: var(--text-secondary);
      line-height: 1.45;
    }

    .loader-label-light {
      color: var(--brand-white);
    }

    .loader-sublabel-light {
      color: var(--text-muted-on-dark);
    }

    @keyframes loader-harmonic {
      0%, 100% {
        transform: scaleY(0.32);
        opacity: 0.52;
      }
      50% {
        transform: scaleY(1);
        opacity: 1;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .bars span {
        animation: none;
        transform: scaleY(0.7);
        opacity: 0.85;
      }
    }
  `]
})
export class LoaderComponent {
  readonly mode = input<LoaderMode>('inline');
  readonly size = input<LoaderSize>('md');
  readonly tone = input<LoaderTone>('brand');
  readonly label = input<string | null>(null);
  readonly sublabel = input<string | null>(null);
  readonly backdrop = input<boolean | null>(null);
  readonly card = input<boolean | null>(null);
  readonly ariaLabel = input<string | null>(null);

  protected readonly hasBackdrop = computed(() => {
    const explicit = this.backdrop();
    if (explicit !== null) {
      return explicit;
    }
    return this.mode() === 'fullscreen' || this.mode() === 'container';
  });

  protected readonly hasCard = computed(() => {
    const explicit = this.card();
    if (explicit !== null) {
      return explicit;
    }
    return this.mode() === 'fullscreen';
  });

  protected readonly resolvedAriaLabel = computed(
    () => this.ariaLabel() ?? this.label() ?? 'Cargando...'
  );
}
