import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing-footer',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer id="contacto" class="footer">
      <div class="footer-inner grid-3">
        <div class="stack-sm">
          <div class="footer-brand">
            <span class="footer-logo-badge">
              <img
                class="footer-logo"
                src="/images/brand/logo.webp"
                alt="Logo oficial Iglesia Bautista Soberano Señor (IBSS)"
                width="44"
                height="52"
                loading="lazy"
                decoding="async" />
            </span>
            <h3 class="footer-title">{{ churchName() }}</h3>
          </div>
          <p class="footer-text">{{ address() }}</p>
        </div>

        <div class="stack-sm">
          <h3 class="footer-title">Horarios de Reunión</h3>
          @for (time of serviceTimes(); track time) {
            <p class="footer-text">{{ time }}</p>
          }
        </div>

        <div class="stack-sm">
          <h3 class="footer-title">Equipo y Ministerios</h3>
          <p class="footer-text">Acceso para líderes y servidores de la congregación.</p>
          <div>
            <a class="btn btn-outline-light btn-sm" routerLink="/auth/login">Acceder al Portal</a>
          </div>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      padding: var(--space-8) clamp(1.25rem, 3.5vw, 3.5rem);
    }

    .footer-inner {
      width: 100%;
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
      padding: var(--space-1) var(--space-2);
      flex-shrink: 0;
    }

    .footer-logo {
      height: 44px;
      width: auto;
      object-fit: contain;
      display: block;
    }

    .footer-title {
      font-size: 0.95rem;
      color: var(--brand-sky);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .footer-text {
      font-size: 0.875rem;
      color: var(--text-muted-on-dark);
    }
  `]
})
export class LandingFooterComponent {
  readonly churchName = input.required<string>();
  readonly address = input.required<string>();
  readonly serviceTimes = input.required<readonly string[]>();
}
