import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing-footer',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer id="contacto" class="footer">
      <div class="public-container">
        <div class="footer-grid">
          <div class="footer-col footer-brand-col">
            <div class="footer-brand">
              <span class="footer-logo-badge">
                <img
                  class="footer-logo"
                  src="/images/brand/logo.webp"
                  alt="Logo oficial Iglesia Bautista Soberano Señor (IBSS)"
                  width="40"
                  height="48"
                  loading="lazy"
                  decoding="async" />
              </span>
              <div class="footer-brand-names">
                <strong class="footer-brand-short font-heading">{{ churchShortName() }}</strong>
                <span class="footer-brand-full">{{ churchName() }}</span>
              </div>
            </div>

            <p class="footer-lead">
              Enseñanza bíblica expositiva, adoración y comunión en familia en el sur de Quito.
            </p>

            @if (mapsUrl(); as url) {
              <a
                class="footer-address-link"
                [href]="url"
                target="_blank"
                rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{{ address() }}</span>
              </a>
            } @else {
              <p class="footer-text">{{ address() }}</p>
            }
          </div>

          <nav class="footer-col" aria-label="Navegación del pie de página">
            <h3 class="footer-heading">Explora</h3>
            <ul class="footer-links">
              <li><a href="#involucrate">Involúcrate</a></li>
              <li><a href="#ultimo-sermon">Última prédica</a></li>
              <li><a href="#eventos">Eventos</a></li>
              <li><a href="#sermones">Sermones</a></li>
              <li><a href="#visitanos">Visítanos</a></li>
            </ul>
          </nav>

          <div class="footer-col">
            <h3 class="footer-heading">Horarios de Reunión</h3>
            <ul class="footer-schedule">
              @for (time of serviceTimes(); track time) {
                <li>{{ time }}</li>
              }
            </ul>
          </div>

          <div class="footer-col">
            <h3 class="footer-heading">Equipo y Ministerios</h3>
            <p class="footer-text">
              Portal interno para líderes, pastores y servidores de la congregación.
            </p>
            <div class="footer-actions">
              <a class="btn btn-outline-light btn-sm" routerLink="/auth/login">Acceder al Portal</a>
            </div>
          </div>
        </div>

        <div class="footer-bottom">
          <p class="footer-copy">© {{ currentYear }} {{ churchName() }}. Todos los derechos reservados.</p>
          <a class="footer-top-link" href="#">
            <span>Volver arriba</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              <path d="M12 19V5m0 0-6 6m6-6 6 6" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      padding: clamp(3.25rem, 5.5vw, 4.75rem) var(--public-section-x) var(--space-6);
    }

    .footer-grid {
      display: grid;
      grid-template-columns: 1.55fr 0.85fr 1.15fr 1.15fr;
      gap: clamp(2rem, 4vw, 3.5rem);
      align-items: start;
    }

    .footer-col {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .footer-brand-col {
      max-width: 380px;
    }

    .footer-brand {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .footer-logo-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background-color: var(--brand-white);
      border-radius: var(--radius-md);
      padding: 0.35rem 0.5rem;
      flex-shrink: 0;
    }

    .footer-logo {
      height: 40px;
      width: auto;
      object-fit: contain;
      display: block;
    }

    .footer-brand-names {
      display: flex;
      flex-direction: column;
      gap: 0.12rem;
    }

    .footer-brand-short {
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: var(--text-on-dark);
      line-height: 1.2;
    }

    .footer-brand-full {
      font-size: 0.8rem;
      color: var(--text-muted-on-dark);
      line-height: 1.3;
    }

    .footer-lead {
      font-size: 0.875rem;
      line-height: 1.65;
      color: var(--text-muted-on-dark);
    }

    .footer-address-link {
      display: inline-flex;
      align-items: flex-start;
      gap: var(--space-2);
      font-size: 0.84rem;
      line-height: 1.55;
      color: var(--text-muted-on-dark);
      transition: color var(--transition-fast);
    }

    .footer-address-link svg {
      width: 16px;
      height: 16px;
      margin-top: 0.18rem;
      color: var(--brand-sky);
      flex-shrink: 0;
    }

    .footer-address-link:hover {
      color: var(--text-on-dark);
    }

    .footer-heading {
      font-family: var(--font-heading);
      font-size: 0.74rem;
      font-weight: 700;
      color: var(--brand-sky);
      text-transform: uppercase;
      letter-spacing: 0.11em;
    }

    .footer-links,
    .footer-schedule {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .footer-links a {
      font-size: 0.875rem;
      color: var(--text-muted-on-dark);
      transition: color var(--transition-fast);
    }

    .footer-links a:hover {
      color: var(--text-on-dark);
    }

    .footer-schedule li,
    .footer-text {
      font-size: 0.875rem;
      line-height: 1.6;
      color: var(--text-muted-on-dark);
    }

    .footer-actions {
      padding-top: var(--space-1);
    }

    .footer-bottom {
      margin-top: clamp(2.5rem, 4vw, 3.5rem);
      padding-top: var(--space-5);
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .footer-copy {
      font-size: 0.8rem;
      color: var(--text-muted-on-dark);
    }

    .footer-top-link {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      font-family: var(--font-heading);
      font-size: 0.76rem;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--text-muted-on-dark);
      transition: color var(--transition-fast);
    }

    .footer-top-link svg {
      width: 14px;
      height: 14px;
    }

    .footer-top-link:hover {
      color: var(--brand-sky);
    }

    @media (max-width: 1024px) {
      .footer-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .footer-grid {
        grid-template-columns: 1fr;
      }

      .footer-bottom {
        flex-direction: column;
        align-items: flex-start;
      }
    }
  `]
})
export class LandingFooterComponent {
  readonly churchShortName = input('IBSS');
  readonly churchName = input.required<string>();
  readonly address = input.required<string>();
  readonly mapsUrl = input<string | null>(null);
  readonly serviceTimes = input.required<readonly string[]>();
  protected readonly currentYear = new Date().getFullYear();
}
