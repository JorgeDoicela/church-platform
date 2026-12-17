import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { VisitInfo } from '../models/landing.models';

@Component({
  selector: 'app-visit-section',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="visit-layout">
      <div class="visit-header grid-2">
        <div class="visit-intro">
          <span class="visit-eyebrow">{{ info().eyebrow }}</span>
          <h2 id="visit-heading" class="visit-title">{{ info().title }}</h2>
          <p class="visit-subtitle">{{ info().subtitle }}</p>
          <div class="visit-cta">
            <a
              class="btn btn-primary"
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

          <div class="contact-row">
            <dt class="contact-term">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z" />
              </svg>
              <span>Teléfono</span>
            </dt>
            <dd class="contact-value">
              <a [href]="'tel:' + info().phone">{{ info().phone }}</a>
            </dd>
          </div>

          <div class="contact-row">
            <dt class="contact-term">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              <span>Correo</span>
            </dt>
            <dd class="contact-value">
              <a [href]="'mailto:' + info().email">{{ info().email }}</a>
            </dd>
          </div>
        </dl>
      </div>

      <div class="map-panel card card-elevated">
        <div class="map-grid-bg" aria-hidden="true"></div>

        @if (safeEmbedUrl(); as embedUrl) {
          <iframe
            class="map-frame"
            [src]="embedUrl"
            title="Mapa interactivo de ubicación — Iglesia Bautista Soberano Señor"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen></iframe>
        }

        <div class="map-pin-card">
          <div class="map-pin-header">
            <span class="map-pin-dot" aria-hidden="true"></span>
            <div class="map-pin-copy">
              <strong class="font-heading">{{ info().mapCoordinatesLabel }}</strong>
              <span>{{ info().address }}</span>
              @if (info().coordinatesText) {
                <span class="map-coords mono">{{ info().coordinatesText }}</span>
              }
            </div>
          </div>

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
      min-height: 440px;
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
      height: 440px;
      border: 0;
      display: block;
      transition: filter var(--transition-base);
    }

    :host-context([data-theme='dark']) .map-frame {
      filter: invert(92%) hue-rotate(180deg) brightness(94%) contrast(92%) saturate(85%);
    }

    .map-pin-card {
      position: absolute;
      left: var(--space-5);
      bottom: var(--space-5);
      z-index: 2;
      background-color: color-mix(in srgb, var(--surface-card) 94%, transparent);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-md);
      padding: var(--space-4) var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      max-width: min(440px, calc(100% - var(--space-10)));
    }

    .map-pin-header {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .map-pin-dot {
      width: 12px;
      height: 12px;
      margin-top: 0.3rem;
      border-radius: var(--radius-pill);
      background-color: var(--brand-gold);
      box-shadow: 0 0 0 5px color-mix(in srgb, var(--brand-gold) 25%, transparent);
      flex-shrink: 0;
    }

    .map-pin-copy {
      display: flex;
      flex-direction: column;
      gap: 0.18rem;
    }

    .map-pin-copy strong {
      font-size: 0.95rem;
      color: var(--text-primary);
      line-height: 1.3;
    }

    .map-pin-copy span {
      font-size: 0.84rem;
      color: var(--text-secondary);
      line-height: 1.45;
    }

    .map-coords {
      font-size: 0.74rem;
      letter-spacing: 0.03em;
      color: var(--text-muted, var(--text-secondary));
      opacity: 0.85;
    }

    .map-pin-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      padding-left: calc(12px + var(--space-3));
    }

    @media (max-width: 640px) {
      .map-panel {
        min-height: 460px;
      }

      .map-frame {
        height: 460px;
      }

      .map-pin-card {
        left: var(--space-3);
        right: var(--space-3);
        bottom: var(--space-3);
        max-width: none;
        padding: var(--space-4);
      }

      .map-pin-actions {
        padding-left: 0;
      }
    }
  `]
})
export class VisitSectionComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly info = input.required<VisitInfo>();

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
