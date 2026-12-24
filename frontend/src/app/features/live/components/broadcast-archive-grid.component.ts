import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { PublicBroadcast } from '../models/live.models';

@Component({
  selector: 'app-broadcast-archive-grid',
  standalone: true,
  imports: [DatePipe, RouterLink, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="archive-header">
      <div>
        <span class="public-eyebrow">ARCHIVO DE TRANSMISIONES</span>
        <h2 class="public-heading">Prédicas y cultos anteriores</h2>
      </div>
      <div class="archive-search">
        <label for="archive-search-input" class="sr-only">Buscar prédica o serie</label>
        <input
          id="archive-search-input"
          type="search"
          class="input"
          [value]="searchTerm()"
          (input)="onSearchInput($event)"
          placeholder="Buscar por título, serie o pasaje" />
      </div>
    </div>

    @if (items().length === 0) {
      @if (searchTerm().trim()) {
        <app-empty-state
          title="Sin resultados para tu búsqueda"
          description="Intenta con otro título, serie bíblica o nombre de predicador." />
      } @else {
        <div class="card archive-welcome">
          <div class="welcome-copy">
            <h3 class="welcome-title">Nuestra videoteca de transmisiones se irá llenando aquí</h3>
            <p class="welcome-text">
              Cada culto transmitido en vivo quedará guardado automáticamente en este archivo con sus notas, pasaje bíblico y marcadores de tiempo.
            </p>
          </div>
          <div class="welcome-actions">
            <a class="btn btn-primary btn-sm" routerLink="/sermones">Explorar sermones</a>
            <a class="btn btn-secondary btn-sm" routerLink="/" fragment="eventos">Próximos eventos</a>
          </div>
        </div>
      }
    } @else {
      <div class="grid-3">
        @for (item of items(); track item.id) {
          <article class="card archive-card">
            <a
              class="thumb-link"
              [routerLink]="['/envivo', item.slug]"
              [attr.aria-label]="'Ver replay: ' + item.title">
              @if (item.thumbnailUrl) {
                <img class="card-thumb" [src]="item.thumbnailUrl" [alt]="item.title" loading="lazy" decoding="async" />
              } @else {
                <div class="card-thumb thumb-fallback">{{ item.seriesName || 'REPLAY' }}</div>
              }
              <div class="thumb-scrim" aria-hidden="true">
                @if (item.scriptureReference) {
                  <span class="thumb-pill">{{ item.scriptureReference }}</span>
                }
                <span class="thumb-play">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                    <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                  </svg>
                </span>
              </div>
            </a>

            <div class="card-body">
              <div class="card-kicker">
                <span>{{ item.seriesName || 'Transmisión' }}</span>
                @if (item.endedAtUtc || item.actualStartUtc) {
                  <span>{{ (item.endedAtUtc || item.actualStartUtc) | date: 'dd MMM yyyy' }}</span>
                }
              </div>

              <h3 class="card-title">
                <a [routerLink]="['/envivo', item.slug]">{{ item.title }}</a>
              </h3>

              @if (item.description) {
                <p class="card-desc">{{ item.description }}</p>
              }
            </div>

            <footer class="card-footer">
              <span class="card-meta">{{ item.speakerName || 'Equipo Pastoral' }}</span>
              <a class="watch-link" [routerLink]="['/envivo', item.slug]">Ver replay &rarr;</a>
            </footer>
          </article>
        }
      </div>
    }
  `,
  styles: [`
    .archive-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: var(--space-4);
      flex-wrap: wrap;
      margin-bottom: var(--space-5);
    }

    .archive-search { width: min(380px, 100%); }
    .archive-search .input { width: 100%; }

    .archive-welcome {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-5);
      flex-wrap: wrap;
      padding: var(--space-6);
    }

    .welcome-copy { display: flex; flex-direction: column; gap: var(--space-2); max-width: 62ch; }
    .welcome-title { margin: 0; font-size: 1.1rem; color: var(--text-primary); }
    .welcome-text { margin: 0; color: var(--text-secondary); line-height: 1.6; }
    .welcome-actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }

    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }

    .archive-card {
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform var(--transition-fast), box-shadow var(--transition-fast);
    }
    .archive-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }

    .thumb-link {
      position: relative;
      display: block;
      aspect-ratio: 16 / 9;
      background: var(--brand-navy);
      overflow: hidden;
    }

    .card-thumb {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 350ms ease;
    }
    .archive-card:hover .card-thumb { transform: scale(1.035); }

    .thumb-fallback {
      color: var(--brand-white);
      display: grid;
      place-items: center;
      font: 700 .78rem/1 var(--font-heading);
      letter-spacing: .08em;
      text-transform: uppercase;
    }

    .thumb-scrim {
      position: absolute;
      inset: 0;
      padding: var(--space-3);
      background: linear-gradient(to top, rgba(var(--scrim-rgb), .64) 0%, transparent 52%, rgba(var(--scrim-rgb), .32) 100%);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
    }

    .thumb-pill {
      padding: .24rem .68rem;
      border-radius: var(--radius-pill);
      background: rgba(var(--scrim-rgb), .76);
      backdrop-filter: blur(6px);
      font: 700 .66rem/1 var(--font-heading);
      letter-spacing: .07em;
      text-transform: uppercase;
      color: var(--brand-white);
    }

    .thumb-play {
      align-self: flex-end;
      width: 38px;
      height: 38px;
      border-radius: var(--radius-pill);
      background: rgba(255, 255, 255, .94);
      color: var(--brand-navy);
      display: grid;
      place-items: center;
      box-shadow: var(--shadow-sm);
      transition: transform var(--transition-fast), background-color var(--transition-fast);
    }
    .archive-card:hover .thumb-play { transform: scale(1.08); background: var(--brand-gold); }

    .card-body { padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-2); flex: 1; }

    .card-kicker {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-2);
      font: 600 .7rem/1 var(--font-heading);
      letter-spacing: .07em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    .card-title { margin: 0; font-size: 1.05rem; line-height: 1.32; }
    .card-title a { color: var(--text-primary); text-decoration: none; }
    .card-title a:hover { color: var(--accent-primary); }

    .card-desc {
      margin: 0;
      font-size: .875rem;
      color: var(--text-secondary);
      line-height: 1.58;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card-footer {
      padding: var(--space-3) var(--space-5);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-2);
      font-size: .8rem;
    }

    .card-meta { color: var(--text-secondary); }
    .watch-link { font: 700 .78rem/1 var(--font-heading); color: var(--accent-primary); text-decoration: none; white-space: nowrap; }

    @media (prefers-reduced-motion: reduce) {
      .archive-card, .card-thumb, .thumb-play { transition: none; }
    }
  `]
})
export class BroadcastArchiveGridComponent {
  readonly items = input.required<readonly PublicBroadcast[]>();
  readonly searchTerm = input<string>('');
  readonly searchChanged = output<string>();

  protected onSearchInput(event: Event): void {
    this.searchChanged.emit((event.target as HTMLInputElement).value);
  }
}
