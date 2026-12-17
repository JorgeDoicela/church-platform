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
            <a class="btn btn-primary btn-sm" routerLink="/" fragment="sermones">Ver sermones destacados</a>
            <a class="btn btn-secondary btn-sm" routerLink="/" fragment="eventos">Próximos eventos</a>
          </div>
        </div>
      }
    } @else {
      <div class="grid-3">
        @for (item of items(); track item.id) {
          <article class="card archive-card">
            <a class="thumb-link" [routerLink]="['/envivo', item.slug]">
              @if (item.thumbnailUrl) {
                <img class="card-thumb" [src]="item.thumbnailUrl" [alt]="item.title" loading="lazy" />
              } @else {
                <div class="card-thumb thumb-fallback">{{ item.seriesName || 'PRÉDICA' }}</div>
              }
            </a>

            <div class="card-body">
              <div class="card-tags">
                @if (item.seriesName) {
                  <span class="badge badge-neutral">{{ item.seriesName }}</span>
                }
                @if (item.scriptureReference) {
                  <span class="badge badge-info">{{ item.scriptureReference }}</span>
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
              <span class="card-meta">
                {{ item.speakerName || 'Equipo Pastoral' }}
                @if (item.endedAtUtc || item.actualStartUtc) {
                  · {{ (item.endedAtUtc || item.actualStartUtc) | date: 'dd MMM yyyy' }}
                }
              </span>
              <a class="watch-link" [routerLink]="['/envivo', item.slug]">Ver replay →</a>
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

    .archive-search {
      width: min(380px, 100%);
    }

    .archive-search .input {
      width: 100%;
    }

    .archive-welcome {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-5);
      flex-wrap: wrap;
      padding: var(--space-6);
    }

    .welcome-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      max-width: 62ch;
    }

    .welcome-title {
      margin: 0;
      font-size: 1.1rem;
      color: var(--text-primary);
    }

    .welcome-text {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.6;
    }

    .welcome-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
    }

    .archive-card {
      padding: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .thumb-link {
      display: block;
    }

    .card-thumb {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      display: block;
    }

    .thumb-fallback {
      background-color: var(--brand-navy);
      color: var(--brand-white);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--font-heading);
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .card-body {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      flex: 1;
    }

    .card-tags {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .card-title {
      margin: 0;
      font-size: 1.08rem;
    }

    .card-title a {
      color: var(--text-primary);
      text-decoration: none;
    }

    .card-title a:hover {
      color: var(--accent-primary-hover);
    }

    .card-desc {
      margin: 0;
      font-size: 0.88rem;
      color: var(--text-secondary);
      line-height: 1.55;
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
      font-size: 0.82rem;
    }

    .card-meta {
      color: var(--text-secondary);
    }

    .watch-link {
      font-family: var(--font-heading);
      font-weight: 600;
      color: var(--accent-primary);
      text-decoration: none;
      white-space: nowrap;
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
