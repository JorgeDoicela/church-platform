import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { VisitMap3dComponent } from '../../../shared/components/visit-map-3d/visit-map-3d.component';
import { TransportModeId, VisitPageContent } from '../models/visit.models';

type MapViewMode = 'google' | '3d';

@Component({
  selector: 'app-visit-map-hub',
  standalone: true,
  imports: [VisitMap3dComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hub-grid">
      <div class="map-panel card-elevated">
        <div class="map-mode-switch surface-glass-card" role="tablist" aria-label="Tipo de mapa">
          <button
            type="button"
            role="tab"
            class="map-mode-btn"
            [class.is-active]="mapMode() === 'google'"
            [attr.aria-selected]="mapMode() === 'google'"
            (click)="mapMode.set('google')">
            Google Maps
          </button>
          <button
            type="button"
            role="tab"
            class="map-mode-btn"
            [class.is-active]="mapMode() === '3d'"
            [attr.aria-selected]="mapMode() === '3d'"
            (click)="mapMode.set('3d')">
            Mapa 3D
          </button>
        </div>

        @if (mapMode() === '3d') {
          @defer (on viewport) {
            <app-visit-map-3d
              class="map-3d-view"
              [theme]="theme()"
              [label]="content().churchFullName"
              overlayLayout="hub" />
          } @placeholder {
            <div class="map-placeholder" aria-hidden="true"></div>
          }
        } @else {
          <iframe
            class="map-frame"
            [src]="safeEmbedUrl()"
            [title]="'Mapa interactivo — ' + content().churchFullName"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen></iframe>
        }

        <div class="map-pin-card surface-glass-card">
          <p class="pin-address">{{ content().addressFull }}</p>

          <button type="button" class="btn btn-secondary btn-sm" (click)="copyCoordsRequested.emit()">
            {{ coordsCopied() ? 'GPS copiado' : 'Copiar GPS' }}
          </button>
        </div>
      </div>

      <aside class="card guide-panel" aria-label="Guía paso a paso de cómo llegar">
        <div class="guide-top">
          <span class="eyebrow">Guía de llegada</span>
          <h3 class="guide-heading">Cómo encontrarnos</h3>
        </div>

        <div class="mode-tabs" role="tablist" aria-label="Medio de transporte">
          @for (guide of content().transportGuides; track guide.id) {
            <button
              type="button"
              role="tab"
              class="mode-tab"
              [class.is-active]="activeTransport() === guide.id"
              [attr.aria-selected]="activeTransport() === guide.id"
              (click)="activeTransport.set(guide.id)">
              {{ guide.label }}
            </button>
          }
        </div>

        @if (selectedGuide(); as guide) {
          <ol class="steps-list">
            @for (step of guide.steps; track step.title; let i = $index) {
              <li class="step-item">
                <span class="step-num font-heading" aria-hidden="true">0{{ i + 1 }}</span>
                <div class="step-body">
                  <strong class="step-title">{{ step.title }}</strong>
                  <p class="step-detail text-muted">{{ step.detail }}</p>
                </div>
              </li>
            }
          </ol>
        }

        <div class="guide-footer">
          <a
            class="btn btn-primary btn-sm"
            [href]="content().googleDirectionsUrl"
            target="_blank"
            rel="noopener noreferrer">
            <span>Ruta en Google Maps</span>
            <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </a>
          <a
            class="btn btn-secondary btn-sm"
            [href]="content().wazeUrl"
            target="_blank"
            rel="noopener noreferrer">
            Abrir en Waze
          </a>
        </div>
      </aside>
    </div>
  `,
  styles: [`
    .hub-grid {
      display: grid;
      grid-template-columns: 1.25fr 0.95fr;
      gap: clamp(1.5rem, 3vw, 2.5rem);
      align-items: stretch;
    }

    .map-panel {
      position: relative;
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-subtle);
      overflow: hidden;
      min-height: 540px;
      background-color: var(--surface-elevated);
    }

    .map-frame,
    .map-3d-view,
    .map-placeholder {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }

    .map-mode-switch {
      position: absolute;
      top: var(--space-5);
      left: var(--space-5);
      z-index: 3;
      padding: 4px;
      border-radius: var(--radius-pill);
      display: inline-flex;
      gap: 4px;
    }

    .map-mode-btn {
      border: 0;
      background: transparent;
      color: var(--text-secondary);
      padding: 0.45rem 1rem;
      border-radius: var(--radius-pill);
      font-family: var(--font-heading);
      font-size: 0.76rem;
      font-weight: 700;
      cursor: pointer;
      transition: background-color var(--transition-fast), color var(--transition-fast);
    }

    .map-mode-btn.is-active {
      background-color: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    .map-pin-card {
      position: absolute;
      left: var(--space-5);
      right: var(--space-5);
      bottom: var(--space-5);
      z-index: 3;
      padding: var(--space-4) var(--space-5);
      border-radius: var(--radius-lg);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .pin-address {
      margin: 0;
      font-size: 0.85rem;
      font-weight: 500;
      color: var(--text-primary);
      line-height: 1.45;
      flex: 1;
      min-width: 0;
    }

    .guide-panel {
      padding: clamp(1.75rem, 3vw, 2.5rem);
      border-radius: var(--radius-xl);
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .guide-heading {
      font-size: 1.4rem;
      color: var(--text-primary);
      margin-top: var(--space-1);
    }

    .mode-tabs {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
      padding-bottom: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
    }

    .mode-tab {
      padding: 0.45rem 1rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: transparent;
      color: var(--text-secondary);
      font-family: var(--font-heading);
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast);
    }

    .mode-tab:hover {
      border-color: var(--accent-primary);
      color: var(--text-primary);
    }

    .mode-tab.is-active {
      background-color: var(--accent-primary);
      border-color: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    .steps-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
      flex: 1;
    }

    .step-item {
      display: grid;
      grid-template-columns: 32px 1fr;
      gap: var(--space-3);
      align-items: start;
    }

    .step-num {
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--status-warning-text);
      padding-top: 2px;
    }

    .step-body {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .step-title {
      font-size: 0.94rem;
      color: var(--text-primary);
    }

    .step-detail {
      font-size: 0.875rem;
      line-height: 1.65;
    }

    .guide-footer {
      display: flex;
      gap: var(--space-3);
      flex-wrap: wrap;
      padding-top: var(--space-5);
      border-top: 1px solid var(--border-subtle);
    }

    @media (max-width: 1024px) {
      .hub-grid {
        grid-template-columns: 1fr;
      }

      .map-panel {
        min-height: 440px;
      }
    }

    @media (max-width: 640px) {
      .map-panel {
        min-height: 0;
        border-radius: var(--radius-lg);
        display: flex;
        flex-direction: column;
      }

      .map-frame,
      .map-3d-view,
      .map-placeholder {
        position: relative;
        inset: auto;
        height: 340px;
      }

      .map-mode-switch {
        top: var(--space-3);
        left: var(--space-3);
      }

      .map-mode-btn {
        padding: 0.38rem 0.78rem;
        font-size: 0.72rem;
      }

      .map-pin-card {
        position: static;
        border-radius: 0;
        border: 0;
        border-top: 1px solid var(--border-subtle);
        box-shadow: none;
        padding: var(--space-3) var(--space-4);
        gap: var(--space-3);
      }

      .pin-address {
        font-size: 0.82rem;
      }

      .guide-panel {
        padding: var(--space-5);
        border-radius: var(--radius-lg);
        gap: var(--space-4);
      }

      .guide-heading {
        font-size: 1.2rem;
      }
    }
  `]
})
export class VisitMapHubComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly content = input.required<VisitPageContent>();
  readonly theme = input<'light' | 'dark'>('light');
  readonly coordsCopied = input(false);
  readonly copyCoordsRequested = output<void>();

  protected readonly mapMode = signal<MapViewMode>('google');
  protected readonly activeTransport = signal<TransportModeId>('car');

  protected readonly safeEmbedUrl = computed<SafeResourceUrl>(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(this.content().googleEmbedUrl)
  );

  protected readonly selectedGuide = computed(
    () =>
      this.content().transportGuides.find((g) => g.id === this.activeTransport()) ??
      this.content().transportGuides[0] ??
      null
  );
}
