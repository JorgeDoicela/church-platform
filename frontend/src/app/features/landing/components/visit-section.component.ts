import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';
import { VisitMap3dComponent } from '../../../shared/components/visit-map-3d/visit-map-3d.component';
import { VisitInfo } from '../models/landing.models';

type MapViewMode = 'google' | '3d';

@Component({
  selector: 'app-visit-section',
  standalone: true,
  imports: [RouterLink, VisitMap3dComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="visit-layout">
      <div class="visit-header grid-2">
        <div class="visit-intro">
          <span class="visit-eyebrow">{{ info().eyebrow }}</span>
          <h2 id="visit-heading" class="visit-title">{{ info().title }}</h2>
          <p class="visit-subtitle">{{ info().subtitle }}</p>
          <div class="visit-cta">
            <a class="btn btn-primary" routerLink="/visitanos">
              <span>Guía completa de visita</span>
              <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </a>
            <a
              class="btn btn-secondary"
              [href]="info().directionsUrl ?? info().mapsUrl"
              target="_blank"
              rel="noopener noreferrer">
              Cómo llegar
            </a>
          </div>
        </div>

        <dl class="contact-list">
          <div class="contact-row">
            <dt class="contact-term">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>Ubicación</span>
            </dt>
            <dd class="contact-value">
              <a [href]="info().mapsUrl" target="_blank" rel="noopener noreferrer">
                {{ info().address }}
              </a>
            </dd>
          </div>

          <div class="contact-row">
            <dt class="contact-term">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
              <span>Horarios</span>
            </dt>
            <dd class="contact-value">{{ info().scheduleSummary }}</dd>
          </div>
        </dl>
      </div>

      <div class="map-panel card card-elevated">
        <div class="map-grid-bg" aria-hidden="true"></div>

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
              [theme]="themeService.theme()"
              label="Iglesia Bautista Soberano Señor" />
          } @placeholder {
            <div class="map-3d-placeholder" aria-hidden="true"></div>
          }
        } @else if (safeEmbedUrl(); as embedUrl) {
          <iframe
            class="map-frame"
            [src]="embedUrl"
            title="Mapa interactivo de ubicación — Iglesia Bautista Soberano Señor"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen></iframe>
        }

        <div class="map-pin-card surface-glass-card">
          <p class="map-pin-address">{{ info().address }}</p>

          <div class="map-pin-actions">
            <a
              class="btn btn-primary btn-sm"
              [href]="info().directionsUrl ?? info().mapsUrl"
              target="_blank"
              rel="noopener noreferrer">
              Cómo llegar
            </a>
            <a
              class="btn btn-secondary btn-sm"
              [href]="info().mapsUrl"
              target="_blank"
              rel="noopener noreferrer">
              Abrir mapa
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .visit-layout {
      display: flex;
      flex-direction: column;
      gap: var(--space-8);
    }

    .visit-header {
      align-items: start;
      gap: var(--space-8);
    }

    .visit-intro {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .visit-eyebrow {
      font-family: var(--font-heading);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--status-warning-text);
    }

    .visit-title {
      font-size: clamp(1.9rem, 3.2vw, 2.6rem);
      font-weight: 700;
      color: var(--accent-primary);
      letter-spacing: -0.02em;
    }

    .visit-subtitle {
      font-size: 1rem;
      font-weight: 300;
      color: var(--text-secondary);
      line-height: 1.65;
    }

    .visit-cta {
      margin-top: var(--space-2);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-3);
    }

    .contact-list {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .contact-row {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .contact-term {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      font-family: var(--font-heading);
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .contact-term svg {
      width: 18px;
      height: 18px;
      color: var(--accent-primary);
      flex-shrink: 0;
    }

    .contact-value {
      margin: 0;
      padding-left: calc(18px + var(--space-2));
      font-size: 0.94rem;
      color: var(--text-secondary);
      line-height: 1.6;
    }

    .contact-value a {
      text-decoration: underline;
      text-underline-offset: 3px;
      color: var(--text-secondary);
      transition: color var(--transition-fast);
    }

    .contact-value a:hover {
      color: var(--accent-primary);
    }

    .map-panel {
      position: relative;
      min-height: 540px;
      padding: 0;
      border-radius: var(--radius-xl);
      overflow: hidden;
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      box-shadow: var(--shadow-md);
    }

    .map-grid-bg {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, var(--border-subtle) 1px, transparent 1px),
        linear-gradient(to bottom, var(--border-subtle) 1px, transparent 1px);
      background-size: 36px 36px;
      opacity: 0.45;
      pointer-events: none;
    }

    .map-frame {
      position: relative;
      z-index: 1;
      width: 100%;
      height: 540px;
      border: 0;
      display: block;
      transition: filter var(--transition-base);
    }

    .map-3d-view,
    .map-3d-placeholder {
      position: relative;
      z-index: 1;
      width: 100%;
      height: 540px;
      display: block;
    }

    .map-3d-placeholder {
      display: grid;
      place-items: center;
    }

    .map-mode-switch {
      position: absolute;
      top: var(--space-4);
      right: var(--space-4);
      z-index: 5;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px;
      border-radius: var(--radius-pill);
    }

    .map-mode-btn {
      border: 0;
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font-heading);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      padding: 0.45rem 0.95rem;
      border-radius: var(--radius-pill);
      cursor: pointer;
      transition: background-color var(--transition-fast), color var(--transition-fast);
    }

    .map-mode-btn:hover:not(.is-active) {
      color: var(--text-primary);
      background: var(--surface-elevated);
    }

    .map-mode-btn.is-active {
      background: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    :host-context([data-theme='dark']) .map-frame {
      filter: invert(92%) hue-rotate(180deg) brightness(94%) contrast(92%) saturate(85%);
    }

    .map-pin-card {
      position: absolute;
      top: var(--space-4);
      left: var(--space-4);
      z-index: 2;
      border-radius: var(--radius-lg);
      padding: var(--space-4) var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      max-width: min(440px, calc(100% - var(--space-8)));
    }

    .map-pin-address {
      margin: 0;
      font-size: 0.86rem;
      font-weight: 500;
      color: var(--text-primary);
      line-height: 1.45;
    }

    .map-pin-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    @media (max-width: 640px) {
      .visit-layout,
      .visit-header {
        gap: var(--space-5);
      }

      .visit-title {
        font-size: 1.55rem;
      }

      .visit-subtitle {
        font-size: 0.9rem;
      }

      .contact-list {
        gap: var(--space-4);
      }

      .contact-value {
        font-size: 0.88rem;
      }

      .map-panel {
        min-height: 0;
        border-radius: var(--radius-lg);
        display: flex;
        flex-direction: column;
      }

      .map-frame,
      .map-3d-view,
      .map-3d-placeholder {
        height: 340px;
      }

      .map-mode-switch {
        top: var(--space-3);
        left: var(--space-3);
        right: auto;
        bottom: auto;
      }

      .map-mode-btn {
        padding: 0.38rem 0.78rem;
        font-size: 0.72rem;
      }

      .map-pin-card {
        position: static;
        max-width: none;
        border-radius: 0;
        border: 0;
        border-top: 1px solid var(--border-subtle);
        box-shadow: none;
        padding: var(--space-3) var(--space-4);
        gap: var(--space-3);
      }

      .map-pin-address {
        font-size: 0.82rem;
      }
    }
  `]
})
export class VisitSectionComponent {
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly themeService = inject(ThemeService);

  readonly info = input.required<VisitInfo>();
  protected readonly mapMode = signal<MapViewMode>('google');

  readonly safeEmbedUrl = computed<SafeResourceUrl | null>(() => {
    const rawUrl = this.info().mapEmbedUrl?.trim();
    if (!rawUrl) {
      return null;
    }

    const isAllowedGoogleMapsUrl =
      rawUrl.startsWith('https://maps.google.com/maps?') ||
      rawUrl.startsWith('https://www.google.com/maps/embed');

    if (!isAllowedGoogleMapsUrl) {
      return null;
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);
  });
}
