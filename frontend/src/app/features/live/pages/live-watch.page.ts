import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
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
      maxWidth="var(--public-navbar-max)"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()"
      (userMenuSelected)="onUserMenuSelected($event)">
    </app-top-navbar>

    <main class="live-main">
      @if (error()) {
        <div class="live-error-wrap">
          <app-error-banner [message]="error()" />
        </div>
      }

      @if (loading()) {
        <section class="theater-stage theater-loading" aria-busy="true">
          <div class="theater-container">
            <div class="stage-skeleton">
              <app-loader mode="block" size="md" tone="light" label="Cargando transmisión..." />
            </div>
          </div>
        </section>
      } @else if (featuredBroadcast(); as current) {
        @if (current.status === 'Scheduled' && current.platformLinks.length === 0) {
          <app-live-countdown
            [broadcast]="current"
            (shareClicked)="onShareClicked(current.id)" />
        } @else {
          <section class="theater-stage" aria-labelledby="live-broadcast-title">
            <div class="theater-container">
              <app-live-player
                [broadcast]="current"
                [startSeconds]="seekSeconds()"
                (platformChanged)="onPlatformChanged(current.id, $event)"
                (externalOpened)="onExternalOpened(current.id, $event)" />

              <header class="theater-info">
                <div class="theater-kicker">
                  @if (current.status === 'Live') {
                    <span class="live-label">EN VIVO</span>
                  } @else if (current.status === 'Scheduled') {
                    <span class="status-tag">Programada</span>
                  } @else {
                    <span class="status-tag">Replay</span>
                  }

                  @if (current.seriesName) {
                    <span class="kicker-sep" aria-hidden="true">&middot;</span>
                    <span class="kicker-series">{{ current.seriesName }}</span>
                  }
                </div>

                <h1 id="live-broadcast-title" class="theater-title">{{ current.title }}</h1>

                <p class="theater-meta">
                  @if (current.speakerName) {
                    <strong class="meta-speaker">{{ current.speakerName }}</strong>
                  }
                  @if (current.scriptureReference) {
                    <span aria-hidden="true">&middot;</span>
                    <span>{{ current.scriptureReference }}</span>
                  }
                  @if (current.actualStartUtc || current.scheduledStartUtc) {
                    <span aria-hidden="true">&middot;</span>
                    <span>{{ (current.actualStartUtc || current.scheduledStartUtc) | date: 'dd MMM yyyy, h:mm a' }}</span>
                  }
                </p>
              </header>
            </div>
          </section>

          <section class="engagement-section public-section-tinted">
            <div class="public-container">
              <app-live-engagement-panel
                [broadcast]="current"
                (chapterSelected)="seekSeconds.set($event)"
                (ctaClicked)="onCtaClicked(current.id)" />
            </div>
          </section>
        }
      } @else if (nextScheduled(); as upcoming) {
        <app-live-countdown
          [broadcast]="upcoming"
          (shareClicked)="onShareClicked(upcoming.id)" />
      } @else {
        <app-live-offline-hero />
      }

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
    :host { display: block; }
    .live-main { display: flex; flex-direction: column; }

    .live-error-wrap {
      max-width: var(--public-container-max);
      width: 100%;
      margin: var(--space-4) auto 0;
      padding-inline: var(--public-section-x);
    }

    .theater-stage {
      background: radial-gradient(circle at 50% 0%, rgba(115, 198, 240, .1), transparent 58%), var(--brand-navy);
      color: var(--brand-white);
      padding: clamp(1.25rem, 2.5vw, 2rem) var(--public-section-x) clamp(2rem, 3.5vw, 2.75rem);
    }

    .theater-container {
      width: 100%;
      max-width: 1220px;
      margin-inline: auto;
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .stage-skeleton {
      aspect-ratio: 16 / 9;
      max-height: 620px;
      border-radius: var(--radius-xl);
      background: rgba(255, 255, 255, .04);
      border: 1px solid rgba(255, 255, 255, .08);
      display: grid;
      place-items: center;
    }

    .theater-info { display: flex; flex-direction: column; gap: var(--space-2); }

    .theater-kicker {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font: 700 .72rem/1 var(--font-heading);
      letter-spacing: .12em;
      text-transform: uppercase;
    }

    .live-label { color: var(--status-live); }

    .status-tag { color: var(--brand-gold); }
    .kicker-sep { color: rgba(255, 255, 255, .45); }
    .kicker-series { color: var(--brand-sky); }

    .theater-title {
      margin: 0;
      font: 800 clamp(1.5rem, 2.8vw, 2.35rem)/1.12 var(--font-heading);
      letter-spacing: -.025em;
      color: var(--brand-white);
    }

    .theater-meta {
      margin: 0;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
      font-size: .88rem;
      color: var(--text-muted-on-dark);
    }

    .meta-speaker { font-weight: 600; color: var(--brand-white); }

    .engagement-section {
      padding: clamp(2.25rem, 4vw, 3rem) var(--public-section-x);
    }

    .engagement-section .public-container,
    .live-archive-section .public-container {
      max-width: 1220px;
    }

    .live-archive-section {
      padding: clamp(3rem, 5vw, 4.5rem) var(--public-section-x);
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
    { id: 'sermones', kind: 'route', label: 'Sermones', route: '/sermones' },
    { id: 'visitanos', kind: 'route', label: 'Visítanos', route: '/visitanos' },
    {
      id: 'envivo',
      kind: 'route',
      label: this.activeLive() ? 'En vivo ahora' : 'En vivo',
      route: '/envivo',
      indicator: this.activeLive() ? 'live' : 'none'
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

  private readonly destroyRef = inject(DestroyRef);
  private readonly archiveSearch$ = new Subject<string>();

  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.logout();
    }
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const slug = params.get('slug');
          this.loading.set(true);
          this.error.set(null);
          this.seekSeconds.set(null);

          if (slug) {
            return this.api.getBySlug(slug).pipe(
              catchError(() => {
                this.error.set('No encontramos la transmisión solicitada.');
                this.selectedBroadcast.set(null);
                this.loading.set(false);
                return of(null);
              })
            );
          }

          this.selectedBroadcast.set(null);
          return this.api.getActive().pipe(
            catchError(() => {
              this.error.set('No se pudo cargar la transmisión activa en este momento.');
              this.activeLive.set(null);
              this.nextScheduled.set(null);
              this.latestReplay.set(null);
              this.loading.set(false);
              return of(null);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        if (!result) {
          return;
        }

        if ('activeLive' in result) {
          this.activeLive.set(result.activeLive);
          this.nextScheduled.set(result.nextScheduled);
          this.latestReplay.set(result.latestReplay);
          this.loading.set(false);

          const target = result.activeLive ?? result.latestReplay ?? result.nextScheduled;
          if (target) {
            this.initTelemetryFor(target);
          }
        } else {
          this.selectedBroadcast.set(result);
          this.loading.set(false);
          this.initTelemetryFor(result);
        }
      });

    this.archiveSearch$
      .pipe(
        map((term) => term.trim()),
        debounceTime(250),
        startWith(''),
        distinctUntilChanged(),
        switchMap((term) =>
          this.api.listArchive({ search: term || undefined, page: 1, pageSize: 12 }).pipe(
            catchError(() => of({ items: [] as PublicBroadcast[] }))
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => this.archiveItems.set(res.items));
  }

  ngOnDestroy(): void {
    this.telemetry.stopHeartbeat();
  }

  protected onSearchArchive(term: string): void {
    this.searchTerm.set(term);
    this.archiveSearch$.next(term);
  }

  protected onPlatformChanged(broadcastId: string, platform: LivePlatform): void {
    this.telemetry.updateActivePlatform(platform);
    this.telemetry.trackEvent(broadcastId, 'PlatformSwitch', platform);
  }

  protected onExternalOpened(broadcastId: string, platform: LivePlatform): void {
    this.telemetry.trackEvent(broadcastId, 'ExternalClick', platform);
  }

  protected onShareClicked(broadcastId: string): void {
    this.telemetry.trackEvent(broadcastId, 'Share');
  }

  protected onCtaClicked(broadcastId: string): void {
    this.telemetry.trackEvent(broadcastId, 'CtaClick');
  }

  private initTelemetryFor(broadcast: PublicBroadcast): void {
    const primaryPlatform = broadcast.platformLinks.find((l) => l.isPrimary)?.platform
      ?? broadcast.platformLinks[0]?.platform
      ?? null;
    this.telemetry.trackEvent(broadcast.id, 'PageView', primaryPlatform);
    if (broadcast.status === 'Live') {
      this.telemetry.startHeartbeat(broadcast.id, primaryPlatform);
    } else {
      this.telemetry.stopHeartbeat();
    }
  }
}
