import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../../environments/environment';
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
import { SermonItem } from '../models/landing.models';

interface PublicBroadcastSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly speakerName: string;
  readonly seriesName: string;
  readonly scriptureReference: string;
  readonly thumbnailUrl: string | null;
  readonly endedAtUtc: string | null;
  readonly actualStartUtc: string | null;
}

interface PublicArchivePayload {
  readonly items: readonly PublicBroadcastSummary[];
}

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
      [items]="navItems()"
      behavior="smart-hide"
      [compactOnScroll]="true"
      maxWidth="calc(var(--public-container-max) + 2 * var(--public-section-x))"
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

      <section id="involucrate" class="public-section public-section-white" aria-labelledby="involvement-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <h2 id="involvement-heading" class="public-heading">{{ content().involvementTitle }}</h2>
            <p class="public-subtitle">{{ content().involvementSubtitle }}</p>
          </div>
          <app-involvement-cards [cards]="content().involvementCards" />
        </div>
      </section>

      <section id="ultimo-sermon" class="public-section public-section-tinted" aria-labelledby="featured-sermon-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <span class="public-eyebrow">{{ content().featuredSermonEyebrow }}</span>
            <h2 id="featured-sermon-heading" class="public-heading">{{ content().featuredSermonHeading }}</h2>
          </div>
          <app-featured-sermon-card [sermon]="content().featuredSermon" />
        </div>
      </section>

      <section id="eventos" class="public-section public-section-white" aria-labelledby="events-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <span class="public-eyebrow">{{ content().eventsEyebrow }}</span>
            <h2 id="events-heading" class="public-heading">{{ content().eventsHeading }}</h2>
            <p class="public-subtitle">{{ content().eventsSubtitle }}</p>
          </div>
          <app-events-grid [events]="content().events" />
        </div>
      </section>

      <app-quote-banner
        [quoteText]="content().quoteText"
        [attribution]="content().quoteAttribution"
        [backgroundUrl]="content().quoteBackgroundUrl" />

      <section id="sermones" class="public-section public-section-tinted" aria-labelledby="recent-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <span class="public-eyebrow">ENSEÑANZA BÍBLICA</span>
            <h2 id="recent-heading" class="public-heading">Nuestros sermones recientes</h2>
          </div>
          <app-recent-sermons-grid [sermons]="content().recentSermons" />
        </div>
      </section>

      <section id="visitanos" class="public-section public-section-white" aria-labelledby="visit-heading">
        <div class="public-container">
          <app-visit-section [info]="content().visitInfo" />
        </div>
      </section>
    </main>

    <app-landing-footer
      [churchShortName]="content().churchShortName"
      [churchName]="content().churchFullName"
      [address]="content().visitInfo.address"
      [mapsUrl]="content().visitInfo.mapsUrl"
      [serviceTimes]="content().serviceTimes" />
  `
})
export class LandingPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  protected readonly content = signal(DEFAULT_LANDING_CONTENT);
  protected readonly hasLiveNow = signal(false);

  ngOnInit(): void {
    this.http
      .get<{ hasLiveNow: boolean }>(`${environment.apiBaseUrl}/public/broadcasts/active`)
      .subscribe({
        next: (res) => this.hasLiveNow.set(Boolean(res.hasLiveNow)),
        error: () => this.hasLiveNow.set(false)
      });

    this.http
      .get<PublicArchivePayload>(`${environment.apiBaseUrl}/public/broadcasts/archive?page=1&pageSize=4`)
      .subscribe({
        next: (res) => {
          if (!res.items || res.items.length === 0) {
            return;
          }
          const mapped = res.items.map((item) => this.mapBroadcastToSermon(item));
          const [first, ...rest] = mapped;
          this.content.update((current) => ({
            ...current,
            featuredSermon: first,
            recentSermons: rest.length > 0 ? rest : current.recentSermons
          }));
        },
        error: () => {
          // Keep static fallback content if public archive is unavailable
        }
      });
  }

  private mapBroadcastToSermon(item: PublicBroadcastSummary): SermonItem {
    const rawDate = item.endedAtUtc ?? item.actualStartUtc;
    const dateLabel = rawDate
      ? new Intl.DateTimeFormat('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
          .format(new Date(rawDate))
          .toUpperCase()
      : 'RECIENTE';

    return {
      id: item.slug,
      seriesTag: item.seriesName ? item.seriesName.toUpperCase() : 'TRANSMISIÓN',
      title: item.title,
      excerpt: item.description || 'Mira la transmisión completa de este servicio en nuestra sección En vivo.',
      preacher: item.speakerName || 'Equipo Pastoral',
      preacherRole: 'Pastor',
      dateLabel,
      scriptureRef: item.scriptureReference ? item.scriptureReference.toUpperCase() : 'ENSEÑANZA BÍBLICA',
      imageUrl: item.thumbnailUrl || '/images/landing/community/15-biblia-pulpito-coliseo.webp',
      imageAlt: item.title
    };
  }

  protected readonly navbarBrand = computed<NavbarBrand>(() => ({
    shortName: this.content().churchShortName,
    fullName: this.content().churchFullName,
    logoUrl: '/images/brand/logo.webp',
    logoAlt: 'Logo oficial Iglesia Bautista Soberano Señor (IBSS)',
    route: '/',
    ariaLabel: 'Inicio'
  }));

  protected readonly navItems = computed<readonly NavbarItem[]>(() => [
    { id: 'involucrate', kind: 'anchor', label: 'Involúcrate', href: '#involucrate' },
    { id: 'ultimo-sermon', kind: 'anchor', label: 'Prédica', href: '#ultimo-sermon' },
    { id: 'eventos', kind: 'anchor', label: 'Eventos', href: '#eventos' },
    { id: 'sermones', kind: 'anchor', label: 'Sermones', href: '#sermones' },
    { id: 'visitanos', kind: 'anchor', label: 'Visítanos', href: '#visitanos' },
    {
      id: 'en-vivo',
      kind: 'route',
      label: this.hasLiveNow() ? 'En vivo ahora' : 'En vivo',
      route: '/en-vivo',
      emphasized: true
    }
  ]);
}
