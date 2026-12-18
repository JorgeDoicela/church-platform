import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  IBSS_NAVBAR_BRAND,
  NavbarActionButton,
  NavbarItem,
  NavbarUserMenuItem,
  PUBLIC_USER_MENU_ITEMS,
  TopNavbarComponent,
  toNavbarUser
} from '../../../shared/components/top-navbar';
import { BroadcastArchiveGridComponent } from '../components/broadcast-archive-grid.component';
import { LiveCountdownComponent } from '../components/live-countdown.component';
import { LiveEngagementPanelComponent } from '../components/live-engagement-panel.component';
import { LiveOfflineHeroComponent } from '../components/live-offline-hero.component';
import { LivePlayerComponent } from '../components/live-player.component';
import { LivePlatform, PublicBroadcast } from '../models/live.models';
import { LiveTelemetryService } from '../services/live-telemetry.service';
import { PublicBroadcastApiService } from '../services/public-broadcast-api.service';

@Component({
  selector: 'app-live-watch-page',
  standalone: true,
  imports: [
    DatePipe,
    TopNavbarComponent,
    LoaderComponent,
    ErrorBannerComponent,
    LivePlayerComponent,
    LiveCountdownComponent,
    LiveEngagementPanelComponent,
    LiveOfflineHeroComponent,
    BroadcastArchiveGridComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-top-navbar
      [brand]="navbarBrand"
      [items]="navItems()"
      [actions]="navActions()"
      [user]="navbarUser()"
      [userMenuItems]="userMenuItems"
      behavior="smart-hide"
      variant="glass"
      [elevatedOnScroll]="true"
      [revealOnTopHover]="true"
      maxWidth="calc(var(--public-container-max) + 2 * var(--public-section-x))"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()"
      (userMenuSelected)="onUserMenuSelected($event)">
    </app-top-navbar>

    <main class="live-main">
      <section class="live-hero-section public-section-tinted">
        <div class="public-container stack-lg">
          <div class="public-section-header">
            <span class="public-eyebrow">TRANSMISIONES EN VIVO</span>
            <h1 class="public-heading">En Vivo</h1>
            <p class="public-subtitle">
              Sigue nuestros cultos en directo desde YouTube, Facebook o TikTok y revisa las enseñanzas anteriores.
            </p>
          </div>

          <app-error-banner [message]="error()" />

          @if (loading()) {
            <app-loader mode="block" size="md" label="Cargando transmisión..." />
          } @else {
            @if (featuredBroadcast(); as current) {
              <header class="broadcast-header">
                <div class="status-row">
                  @if (current.status === 'Live') {
                    <span class="live-indicator">
                      <span class="live-dot" aria-hidden="true"></span>
                      TRANSMISIÓN EN VIVO
                    </span>
                  } @else if (current.status === 'Scheduled') {
                    <span class="badge badge-info">PROGRAMADA</span>
                  } @else {
                    <span class="badge badge-neutral">REPLAY / PRÉDICA</span>
                  }
                  @if (current.seriesName) {
                    <span class="badge badge-gold">{{ current.seriesName }}</span>
                  }
                </div>

                <h2 class="broadcast-title">{{ current.title }}</h2>

                <p class="broadcast-meta">
                  @if (current.speakerName) {
                    <span>{{ current.speakerName }}</span>
                  }
                  @if (current.scriptureReference) {
                    <span>· {{ current.scriptureReference }}</span>
                  }
                  @if (current.actualStartUtc || current.scheduledStartUtc) {
                    <span>· {{ (current.actualStartUtc || current.scheduledStartUtc) | date: 'dd MMM yyyy, h:mm a' }}</span>
                  }
                </p>
              </header>

              @if (current.status === 'Scheduled' && current.platformLinks.length === 0) {
                <app-live-countdown
                  [broadcast]="current"
                  (calendarAdded)="onCalendarAdded(current.id)"
                  (shareClicked)="onShareClicked(current.id)" />
              } @else {
                <app-live-player
                  [broadcast]="current"
                  [startSeconds]="seekSeconds()"
                  (platformChanged)="onPlatformChanged(current.id, $event)"
                  (externalOpened)="onExternalOpened(current.id, $event)" />
                <app-live-engagement-panel
                  [broadcast]="current"
                  (chapterSelected)="seekSeconds.set($event)"
                  (ctaClicked)="onCtaClicked(current.id)" />
              }
            } @else if (nextScheduled(); as upcoming) {
              <app-live-countdown
                [broadcast]="upcoming"
                (calendarAdded)="onCalendarAdded(upcoming.id)"
                (shareClicked)="onShareClicked(upcoming.id)" />
            } @else {
              <app-live-offline-hero />
            }
          }
        </div>
      </section>

      <section class="live-archive-section public-section-white">
        <div class="public-container">
          <app-broadcast-archive-grid
            [items]="archiveItems()"
            [searchTerm]="searchTerm()"
            (searchChanged)="onSearchArchive($event)" />
        </div>
      </section>
    </main>
  `,
  styles: [`
    .live-hero-section {
      padding: clamp(1.75rem, 3vw, 2.5rem) var(--public-section-x) clamp(2.25rem, 4vw, 3rem);
    }

    .live-archive-section {
      padding: clamp(2.25rem, 4vw, 3.25rem) var(--public-section-x);
    }

    .broadcast-title {
      margin: 0;
      font-size: clamp(1.35rem, 2.2vw, 1.85rem);
      color: var(--text-primary);
    }

    .broadcast-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .status-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
    }

    .live-indicator {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.3rem 0.85rem;
      border-radius: var(--radius-pill);
      background-color: var(--brand-navy);
      color: var(--brand-white);
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }

    .live-dot {
      width: 8px;
      height: 8px;
      border-radius: var(--radius-pill);
      background-color: var(--status-live);
    }

    .broadcast-meta {
      margin: 0;
      color: var(--text-secondary);
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .description-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .desc-heading {
      margin: 0;
      font-size: 1.05rem;
    }

    .desc-body {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.65;
    }
  `]
})
export class LiveWatchPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(PublicBroadcastApiService);
  private readonly telemetry = inject(LiveTelemetryService);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly selectedBroadcast = signal<PublicBroadcast | null>(null);
  protected readonly activeLive = signal<PublicBroadcast | null>(null);
  protected readonly nextScheduled = signal<PublicBroadcast | null>(null);
  protected readonly latestReplay = signal<PublicBroadcast | null>(null);
  protected readonly archiveItems = signal<readonly PublicBroadcast[]>([]);
  protected readonly searchTerm = signal('');
  protected readonly seekSeconds = signal<number | null>(null);

  protected readonly featuredBroadcast = computed<PublicBroadcast | null>(() =>
    this.selectedBroadcast() ?? this.activeLive() ?? this.latestReplay()
  );

  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;

  protected readonly navItems = computed<readonly NavbarItem[]>(() => [
    { id: 'inicio', kind: 'route', label: 'Inicio', route: '/', exact: true },
    {
      id: 'iglesia',
      kind: 'group',
      label: 'Iglesia',
      children: [
        {
          id: 'involucrate',
          kind: 'route',
          label: 'Involúcrate',
          description: 'Ministerios y vida en comunidad',
          icon: 'users',
          route: '/',
          fragment: 'involucrate'
        },
        {
          id: 'eventos',
          kind: 'route',
          label: 'Eventos',
          description: 'Próximas actividades de la iglesia',
          icon: 'calendar',
          route: '/',
          fragment: 'eventos'
        },
        {
          id: 'sermones',
          kind: 'route',
          label: 'Sermones',
          description: 'Enseñanzas bíblicas recientes',
          icon: 'book',
          route: '/',
          fragment: 'sermones'
        },
        {
          id: 'visitanos',
          kind: 'route',
          label: 'Visítanos',
          description: 'Horarios y ubicación',
          icon: 'map-pin',
          route: '/',
          fragment: 'visitanos'
        }
      ]
    },
    {
      id: 'envivo',
      kind: 'route',
      label: this.activeLive() ? 'En vivo ahora' : 'En vivo',
      route: '/envivo',
      indicator: this.activeLive() ? 'live' : 'none',
      emphasized: true
    }
  ]);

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

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      if (slug) {
        this.loadBySlug(slug);
      } else {
        this.loadActive();
      }
    });

    this.loadArchive();
  }

  ngOnDestroy(): void {
    this.telemetry.stopHeartbeat();
  }

  protected onSearchArchive(term: string): void {
    this.searchTerm.set(term);
    this.loadArchive(term);
  }

  protected onPlatformChanged(broadcastId: string, platform: LivePlatform): void {
    this.telemetry.updateActivePlatform(platform);
    this.telemetry.trackEvent(broadcastId, 'PlatformSwitch', platform);
  }

  protected onExternalOpened(broadcastId: string, platform: LivePlatform): void {
    this.telemetry.trackEvent(broadcastId, 'ExternalClick', platform);
  }

  protected onCalendarAdded(broadcastId: string): void {
    this.telemetry.trackEvent(broadcastId, 'CalendarAdd');
  }

  protected onShareClicked(broadcastId: string): void {
    this.telemetry.trackEvent(broadcastId, 'Share');
  }

  protected onCtaClicked(broadcastId: string): void {
    this.telemetry.trackEvent(broadcastId, 'CtaClick');
  }

  private loadActive(): void {
    this.loading.set(true);
    this.error.set(null);
    this.selectedBroadcast.set(null);

    this.api.getActive().subscribe({
      next: (res) => {
        this.activeLive.set(res.activeLive);
        this.nextScheduled.set(res.nextScheduled);
        this.latestReplay.set(res.latestReplay);
        this.loading.set(false);

        const target = res.activeLive ?? res.latestReplay ?? res.nextScheduled;
        if (target) {
          this.initTelemetryFor(target);
        }
      },
      error: () => {
        this.error.set('No se pudo cargar la transmisión activa en este momento.');
        this.loading.set(false);
      }
    });
  }

  private loadBySlug(slug: string): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.getBySlug(slug).subscribe({
      next: (broadcast) => {
        this.selectedBroadcast.set(broadcast);
        this.loading.set(false);
        this.initTelemetryFor(broadcast);
      },
      error: () => {
        this.error.set('No encontramos la transmisión solicitada.');
        this.selectedBroadcast.set(null);
        this.loading.set(false);
      }
    });
  }

  private initTelemetryFor(broadcast: PublicBroadcast): void {
    const primaryPlatform = broadcast.platformLinks.find((l) => l.isPrimary)?.platform
      ?? broadcast.platformLinks[0]?.platform
      ?? null;
    this.telemetry.trackEvent(broadcast.id, 'PageView', primaryPlatform);
    if (broadcast.status === 'Live' || broadcast.platformLinks.length > 0) {
      this.telemetry.startHeartbeat(broadcast.id, primaryPlatform);
    } else {
      this.telemetry.stopHeartbeat();
    }
  }

  private loadArchive(search?: string): void {
    this.api.listArchive({ search: search?.trim() || undefined, page: 1, pageSize: 12 }).subscribe({
      next: (res) => this.archiveItems.set(res.items),
      error: () => this.archiveItems.set([])
    });
  }
}
