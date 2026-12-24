import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { PublicSermonSummary } from '../models/sermons.models';
import { DEFAULT_SERMON_COVER } from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-billboard-rail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rail" aria-label="Selección de sermones destacados">
      <div class="rail-header">
        <span class="rail-label">Destacados</span>
        <div class="rail-nav">
          <button type="button" class="rail-arrow" aria-label="Sermón anterior" (click)="stepped.emit(-1)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <button type="button" class="rail-arrow" aria-label="Siguiente sermón" (click)="stepped.emit(1)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      <div class="rail-thumbs" role="tablist" aria-label="Cambiar sermón destacado">
        @for (item of slides(); track item.id; let idx = $index) {
          <button
            type="button"
            role="tab"
            class="rail-thumb"
            [class.is-active]="idx === activeIndex()"
            [attr.aria-selected]="idx === activeIndex()"
            [attr.aria-label]="'Ver: ' + item.title"
            (click)="selected.emit(idx)">
            <img
              class="thumb-img"
              [src]="item.thumbnailUrl || defaultCover"
              [alt]="item.title"
              loading="lazy"
              decoding="async" />
            <span class="thumb-scrim" aria-hidden="true"></span>
            <span class="thumb-title">{{ item.title }}</span>
            @if (idx === activeIndex()) {
              <span class="thumb-bar" [class.is-paused]="paused()" aria-hidden="true"></span>
            }
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; max-width: 560px; }
    .rail { display: flex; flex-direction: column; gap: var(--space-2); }
    .rail-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
    .rail-label { font: 700 .68rem/1 var(--font-heading); letter-spacing: .12em; text-transform: uppercase; color: rgba(255, 255, 255, .64); }
    .rail-nav { display: flex; gap: var(--space-2); }
    .rail-arrow {
      width: 32px; height: 32px; border-radius: var(--radius-pill);
      border: 1px solid rgba(255, 255, 255, .24); background: rgba(var(--brand-navy-rgb), .52);
      color: var(--brand-white); display: grid; place-items: center; cursor: pointer;
      transition: var(--transition-fast);
    }
    .rail-arrow:hover { background: rgba(255, 255, 255, .18); border-color: var(--brand-white); }
    .rail-arrow svg { width: 15px; height: 15px; }
    .rail-thumbs { display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); gap: var(--space-2); }
    .rail-thumb {
      position: relative; aspect-ratio: 16 / 9; border-radius: var(--radius-md); overflow: hidden;
      border: 1.5px solid rgba(255, 255, 255, .2); background: var(--brand-navy); padding: 0;
      cursor: pointer; text-align: left; opacity: .68;
      transition: opacity var(--transition-fast), border-color var(--transition-fast), transform var(--transition-fast);
    }
    .rail-thumb:hover { opacity: .94; transform: translateY(-2px); }
    .rail-thumb.is-active { opacity: 1; border-color: var(--brand-white); box-shadow: 0 8px 20px rgba(0, 0, 0, .45); }
    .thumb-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .thumb-scrim { position: absolute; inset: 0; background: linear-gradient(to top, rgba(var(--brand-navy-rgb), .88) 0%, transparent 65%); }
    .thumb-title {
      position: absolute; inset: auto .5rem .45rem; z-index: 1;
      font: 600 .68rem/1.2 var(--font-heading); color: var(--brand-white);
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .thumb-bar { position: absolute; inset: auto 0 0; height: 2.5px; background: var(--brand-gold); transform-origin: left center; animation: railProgress 8s linear forwards; }
    .thumb-bar.is-paused { animation-play-state: paused; }
    @keyframes railProgress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @media (max-width: 1024px) { :host { max-width: 100%; } }
    @media (max-width: 640px) { .rail-thumbs { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (prefers-reduced-motion: reduce) { .rail-thumb { transition: none; } .thumb-bar { animation: none; } }
  `]
})
export class SermonBillboardRailComponent {
  readonly slides = input.required<readonly PublicSermonSummary[]>();
  readonly activeIndex = input.required<number>();
  readonly paused = input(false);

  readonly selected = output<number>();
  readonly stepped = output<number>();

  protected readonly defaultCover = DEFAULT_SERMON_COVER;
}
