import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import {
  buildFooterServiceTimes,
  buildHeroBadgeFromSchedules,
  buildScheduleSummary
} from '../../../shared/schedules/public-schedule.utils';
import { PublicSchedulesService } from '../../../shared/schedules/public-schedules.service';
import { PublicBroadcastActiveService } from '../../../shared/broadcasts/public-broadcast-active.service';
import {
  IBSS_NAVBAR_BRAND,
  NavbarActionButton,
  NavbarAnnouncement,
  NavbarBrand,
  NavbarItem,
  NavbarUserMenuItem,
  PUBLIC_USER_MENU_ITEMS,
  TopNavbarComponent,
  toNavbarUser
} from '../../../shared/components/top-navbar';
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

interface PublicSermonSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly speakerName: string;
  readonly speakerRole: string;
  readonly preachedOn: string;
  readonly scriptureReference: string;
  readonly seriesTitle: string | null;
  readonly videoEmbedUrl: string | null;
  readonly thumbnailUrl: string | null;
  readonly durationSeconds: number | null;
}

interface PublicFeaturedSermonsPayload {
  readonly featured: PublicSermonSummary | null;
  readonly recent: readonly PublicSermonSummary[];
}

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
      [actions]="navActions()"
      [announcement]="liveAnnouncement()"
      [user]="navbarUser()"
      [userMenuItems]="userMenuItems"
      behavior="smart-hide"
      variant="glass"
      [elevatedOnScroll]="true"
      [scrollSpy]="true"
      [revealOnTopHover]="true"
      maxWidth="var(--public-navbar-max)"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()"
      (userMenuSelected)="onUserMenuSelected($event)">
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

      <section id="sermones" class="public-section public-section-white" aria-labelledby="recent-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <span class="public-eyebrow">ENSEÑANZA BÍBLICA</span>
            <h2 id="recent-heading" class="public-heading">Nuestros sermones recientes</h2>
          </div>
          <app-recent-sermons-grid [sermons]="content().recentSermons" />
        </div>
      </section>

      <app-quote-banner
        [quoteText]="content().quoteText"
        [attribution]="content().quoteAttribution"
        [backgroundUrl]="content().quoteBackgroundUrl" />

      <section id="eventos" class="public-section public-section-tinted" aria-labelledby="events-heading">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <span class="public-eyebrow">{{ content().eventsEyebrow }}</span>
            <h2 id="events-heading" class="public-heading">{{ content().eventsHeading }}</h2>
            <p class="public-subtitle">{{ content().eventsSubtitle }}</p>
          </div>
          <app-events-grid [events]="content().events" />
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly publicBroadcastActive = inject(PublicBroadcastActiveService);
  private readonly publicSchedulesService = inject(PublicSchedulesService);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  protected readonly content = signal(DEFAULT_LANDING_CONTENT);
  protected readonly hasLiveNow = signal(false);

  ngOnInit(): void {
    this.publicBroadcastActive
      .getActive()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.hasLiveNow.set(Boolean(res.hasLiveNow)),
        error: () => this.hasLiveNow.set(false)
      });

    this.publicSchedulesService
      .listPublic()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (schedules) => {
        if (schedules.length === 0) {
          return;
        }
        this.content.update((current) => {
          const heroSlides = current.heroSlides.map((slide, index) =>
            index === 0
              ? { ...slide, badge: buildHeroBadgeFromSchedules(schedules, slide.badge) }
              : slide
          );
          return {
            ...current,
            heroSlides,
            visitInfo: {
              ...current.visitInfo,
              scheduleSummary: buildScheduleSummary(schedules, current.visitInfo.scheduleSummary)
            },
            serviceTimes: buildFooterServiceTimes(schedules, current.serviceTimes)
          };
        });
      },
      error: () => {
        // Keep default fallback content if schedules API is unavailable
      }
    });

    this.http
      .get<PublicFeaturedSermonsPayload>(`${environment.apiBaseUrl}/public/sermons/featured?recentCount=3`)
      .subscribe({
        next: (res) => {
          if (res.featured || (res.recent && res.recent.length > 0)) {
            this.content.update((current) => ({
              ...current,
              featuredSermon: res.featured ? this.mapSermonToCard(res.featured) : current.featuredSermon,
              recentSermons:
                res.recent && res.recent.length > 0
                  ? res.recent.map((s) => this.mapSermonToCard(s))
                  : current.recentSermons
            }));
            return;
          }
          this.loadBroadcastArchiveFallback();
        },
        error: () => this.loadBroadcastArchiveFallback()
      });
  }

  private loadBroadcastArchiveFallback(): void {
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

  private mapSermonToCard(item: PublicSermonSummary): SermonItem {
    const parts = item.preachedOn.split('-').map((n) => Number(n));
    const dateLabel =
      parts.length === 3 && !parts.some((n) => Number.isNaN(n))
        ? new Intl.DateTimeFormat('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
            .format(new Date(parts[0], parts[1] - 1, parts[2]))
            .toUpperCase()
        : 'RECIENTE';

    const durationLabel =
      item.durationSeconds && item.durationSeconds > 0
        ? `${Math.round(item.durationSeconds / 60)} min`
        : undefined;

    return {
      id: item.id,
      slug: item.slug,
      seriesTag: item.seriesTitle ? item.seriesTitle.toUpperCase() : 'ÚLTIMA PREDICACIÓN',
      title: item.title,
      excerpt: item.summary || 'Escucha y estudia este sermón en nuestra biblioteca de predicaciones.',
      preacher: item.speakerName || 'Pastor Adrián Muñoz',
      preacherRole: item.speakerRole || 'Pastor',
      dateLabel,
      scriptureRef: item.scriptureReference ? item.scriptureReference.toUpperCase() : 'ENSEÑANZA BÍBLICA',
      durationLabel,
      videoEmbedUrl: item.videoEmbedUrl,
      imageUrl: item.thumbnailUrl || '/images/landing/community/15-biblia-pulpito-coliseo.webp',
      imageAlt: item.title
    };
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
      preacher: item.speakerName || 'Pastor Adrián Muñoz',
      preacherRole: 'Pastor',
      dateLabel,
      scriptureRef: item.scriptureReference ? item.scriptureReference.toUpperCase() : 'ENSEÑANZA BÍBLICA',
      imageUrl: item.thumbnailUrl || '/images/landing/community/15-biblia-pulpito-coliseo.webp',
      imageAlt: item.title
    };
  }

  protected readonly navbarBrand = computed<NavbarBrand>(() => ({
    ...IBSS_NAVBAR_BRAND,
    fullName: this.content().churchFullName
  }));

  protected readonly navItems = computed<readonly NavbarItem[]>(() => [
    { id: 'home', kind: 'route', label: 'Inicio', route: '/', exact: true },
    { id: 'sermones', kind: 'route', label: 'Sermones', route: '/sermones' },
    { id: 'visitanos', kind: 'route', label: 'Visítanos', route: '/visitanos' },
    {
      id: 'envivo',
      kind: 'route',
      label: this.hasLiveNow() ? 'En vivo ahora' : 'En vivo',
      route: '/envivo',
      indicator: this.hasLiveNow() ? 'live' : 'none'
    }
  ]);

  protected readonly liveAnnouncement = computed<NavbarAnnouncement | null>(() => {
    if (!this.hasLiveNow()) {
      return null;
    }
    return {
      id: 'live-now-banner',
      badge: 'En vivo',
      message: 'Estamos transmitiendo nuestro culto en directo.',
      tone: 'live',
      actionLabel: 'Ver ahora',
      actionRoute: '/envivo',
      dismissible: true
    };
  });

  protected readonly navActions = computed<readonly NavbarActionButton[]>(() => {
    if (this.authService.isAuthenticated()) {
      return [];
    }
    return [
      {
        id: 'login',
        kind: 'route',
        label: 'Ingresar',
        route: '/auth/login',
        variant: 'primary'
      }
    ];
  });

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.logout();
    }
  }
}
