import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { TopNavbarComponent } from '../../../shared/components/top-navbar/top-navbar.component';
import { NavbarBrand, NavbarItem } from '../../../shared/components/top-navbar/top-navbar.models';
import { EventsGridComponent } from '../components/events-grid.component';
import { FeaturedSermonCardComponent } from '../components/featured-sermon-card.component';
import { InvolvementCardsComponent } from '../components/involvement-cards.component';
import { LandingFooterComponent } from '../components/landing-footer.component';
import { LandingHeroComponent } from '../components/landing-hero.component';
import { QuoteBannerComponent } from '../components/quote-banner.component';
import { RecentSermonsGridComponent } from '../components/recent-sermons-grid.component';
import { VisitSectionComponent } from '../components/visit-section.component';
import { DEFAULT_LANDING_CONTENT } from '../data/landing.content';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    LandingHeroComponent,
    InvolvementCardsComponent,
    FeaturedSermonCardComponent,
    EventsGridComponent,
    QuoteBannerComponent,
    RecentSermonsGridComponent,
    VisitSectionComponent,
    LandingFooterComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-top-navbar
      [brand]="navbarBrand()"
      [items]="navItems"
      behavior="smart-hide"
      [compactOnScroll]="true"
      [showProgress]="true"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()">
      @if (authService.isAuthenticated()) {
        <a navbarActions class="btn btn-primary btn-sm" routerLink="/communications">Portal Ministerios</a>
      } @else {
        <a navbarActions class="btn btn-primary btn-sm" routerLink="/auth/login">Ingresar</a>
      }
    </app-top-navbar>

    <main>
      <app-landing-hero [slides]="content().heroSlides" />

      <section id="involucrate" class="section section-white" aria-labelledby="involvement-heading">
        <div class="container stack-lg">
          <div class="section-header-center">
            <h2 id="involvement-heading" class="section-heading">{{ content().involvementTitle }}</h2>
            <p class="section-subtitle">{{ content().involvementSubtitle }}</p>
          </div>
          <app-involvement-cards [cards]="content().involvementCards" />
        </div>
      </section>

      <section id="ultimo-sermon" class="section section-tinted" aria-labelledby="featured-sermon-heading">
        <div class="container stack-lg">
          <div class="section-header-center">
            <span class="section-eyebrow">{{ content().featuredSermonEyebrow }}</span>
            <h2 id="featured-sermon-heading" class="section-heading">{{ content().featuredSermonHeading }}</h2>
          </div>
          <app-featured-sermon-card [sermon]="content().featuredSermon" />
        </div>
      </section>

      <section id="eventos" class="section section-white" aria-labelledby="events-heading">
        <div class="container stack-lg">
          <div class="section-header-center">
            <span class="section-eyebrow">{{ content().eventsEyebrow }}</span>
            <h2 id="events-heading" class="section-heading">{{ content().eventsHeading }}</h2>
            <p class="section-subtitle">{{ content().eventsSubtitle }}</p>
          </div>
          <app-events-grid [events]="content().events" />
        </div>
      </section>

      <app-quote-banner
        [quoteText]="content().quoteText"
        [attribution]="content().quoteAttribution"
        [backgroundUrl]="content().quoteBackgroundUrl" />

      <section id="sermones" class="section section-tinted" aria-labelledby="recent-heading">
        <div class="container stack-lg">
          <div class="section-header-center">
            <span class="section-eyebrow">ENSEÑANZA BÍBLICA</span>
            <h2 id="recent-heading" class="section-heading">Nuestros sermones recientes</h2>
          </div>
          <app-recent-sermons-grid [sermons]="content().recentSermons" />
        </div>
      </section>

      <section id="visitanos" class="section section-white" aria-labelledby="visit-heading">
        <div class="container">
          <app-visit-section [info]="content().visitInfo" />
        </div>
      </section>
    </main>

    <app-landing-footer
      [churchName]="content().churchFullName"
      [address]="content().visitInfo.address"
      [serviceTimes]="content().serviceTimes" />
  `,
  styles: [`
    .section {
      padding: clamp(3.5rem, 6vw, 5.5rem) clamp(1.25rem, 3.5vw, 3.5rem);
    }

    .section-white {
      background-color: var(--surface-card);
    }

    .section-tinted {
      background-color: var(--surface-canvas);
    }

    .container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
    }

    .section-header-center {
      max-width: 680px;
      margin: 0 auto;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
    }

    .section-eyebrow {
      font-family: var(--font-heading);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--status-warning-text);
    }

    .section-heading {
      font-size: clamp(1.75rem, 3vw, 2.35rem);
      color: var(--accent-primary);
      letter-spacing: -0.02em;
    }

    .section-subtitle {
      color: var(--text-secondary);
      font-size: 1rem;
      font-weight: 300;
      line-height: 1.7;
    }
  `]
})
export class LandingPageComponent {
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  protected readonly content = signal(DEFAULT_LANDING_CONTENT);

  protected readonly navbarBrand = computed<NavbarBrand>(() => ({
    shortName: this.content().churchShortName,
    fullName: this.content().churchFullName,
    logoUrl: '/images/brand/logo.webp',
    logoAlt: 'Logo oficial Iglesia Bautista Soberano Señor (IBSS)',
    route: '/',
    ariaLabel: 'Inicio'
  }));

  protected readonly navItems: readonly NavbarItem[] = [
    { id: 'involucrate', kind: 'anchor', label: 'Involúcrate', href: '#involucrate' },
    { id: 'ultimo-sermon', kind: 'anchor', label: 'Prédica', href: '#ultimo-sermon' },
    { id: 'eventos', kind: 'anchor', label: 'Eventos', href: '#eventos' },
    { id: 'sermones', kind: 'anchor', label: 'Sermones', href: '#sermones' },
    { id: 'visitanos', kind: 'anchor', label: 'Visítanos', href: '#visitanos' },
    { id: 'en-vivo', kind: 'anchor', label: 'En vivo', href: '#ultimo-sermon', indicator: 'live', emphasized: true }
  ];
}
