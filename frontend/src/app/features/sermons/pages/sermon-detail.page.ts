import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, filter, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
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
import { SermonCardComponent } from '../components/sermon-card.component';
import { SermonNotesViewerComponent } from '../components/sermon-notes-viewer.component';
import { SermonPlayerComponent } from '../components/sermon-player.component';
import { PublicSermonDetail } from '../models/sermons.models';
import { PublicSermonsApiService } from '../services/public-sermons-api.service';
import {
  formatSermonDate,
  formatSermonDuration,
  getSpeakerInitials
} from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    SermonPlayerComponent,
    SermonNotesViewerComponent,
    SermonCardComponent,
    LoaderComponent,
    EmptyStateComponent,
    ErrorBannerComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-top-navbar
      [brand]="navbarBrand"
      [items]="navItems"
      [actions]="navActions()"
      [user]="navbarUser()"
      [userMenuItems]="userMenuItems"
      behavior="smart-hide"
      variant="glass"
      [elevatedOnScroll]="true"
      maxWidth="var(--public-navbar-max)"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()"
      (userMenuSelected)="onUserMenuSelected($event)">
    </app-top-navbar>

    <main class="detail-main">
      <section class="detail-section public-section-tinted">
        <div class="public-container stack-lg">
          <nav class="breadcrumb" aria-label="Ruta de navegación">
            <a routerLink="/sermones">Sermones</a>
            @if (sermon()?.seriesSlug && sermon()?.seriesTitle) {
              <span aria-hidden="true">/</span>
              <a [routerLink]="['/sermones']" [queryParams]="{ series: sermon()!.seriesSlug }">
                {{ sermon()!.seriesTitle }}
              </a>
            }
          </nav>

          <app-error-banner [message]="error()" />

          @if (loading()) {
            <app-loader mode="block" size="md" label="Cargando sermón..." />
          } @else if (!sermon()) {
            <app-empty-state
              title="Sermón no encontrado"
              description="Es posible que este sermón aún no esté publicado o el enlace haya cambiado.">
              <a routerLink="/sermones" class="btn btn-primary btn-sm">Volver a sermones</a>
            </app-empty-state>
          } @else {
            @if (sermon(); as item) {
              <app-sermon-player [sermon]="item" />

              <header class="card detail-header stack">
                <div class="detail-badges">
                  @if (item.seriesTitle) {
                    <a
                      class="badge badge-link"
                      [routerLink]="['/sermones']"
                      [queryParams]="{ series: item.seriesSlug }">
                      {{ item.seriesTitle }}
                    </a>
                  }
                  @if (item.scriptureReference) {
                    <span class="badge badge-gold">{{ item.scriptureReference }}</span>
                  }
                  <span class="eyebrow">{{ formatDate(item.preachedOn) }}</span>
                </div>

                <h1 class="detail-title">{{ item.title }}</h1>

                @if (item.summary) {
                  <p class="detail-summary">{{ item.summary }}</p>
                }

                <div class="detail-meta-bar">
                  <div class="speaker-row">
                    <span class="speaker-avatar font-heading" aria-hidden="true">
                      {{ initials(item.speakerName) }}
                    </span>
                    <div>
                      <strong class="speaker-name">{{ item.speakerName }}</strong>
                      <span class="text-muted speaker-sub">
                        {{ item.speakerRole }}
                        @if (formatDuration(item.durationSeconds); as dur) {
                          &middot; {{ dur }}
                        }
                        &middot; {{ item.viewCount }} visualizaciones
                      </span>
                    </div>
                  </div>

                  <div class="detail-actions">
                    <button type="button" class="btn btn-secondary btn-sm" (click)="copyShareLink()">
                      {{ copied() ? 'Enlace copiado' : 'Compartir enlace' }}
                    </button>
                    @if (item.videoUrl) {
                      <a
                        class="btn btn-primary btn-sm"
                        [href]="item.videoUrl"
                        target="_blank"
                        rel="noopener noreferrer">
                        Abrir video original
                      </a>
                    }
                  </div>
                </div>

                @if (item.tags.length > 0) {
                  <div class="tags-row">
                    @for (tag of item.tags; track tag) {
                      <a
                        class="tag-chip"
                        [routerLink]="['/sermones']"
                        [queryParams]="{ tag }">
                        #{{ tag }}
                      </a>
                    }
                  </div>
                }
              </header>

              <app-sermon-notes-viewer
                [keyQuote]="item.keyQuote"
                [notesMarkdown]="item.notesMarkdown"
                [studyGuideUrl]="item.studyGuideUrl" />
            }
          }
        </div>
      </section>

      @if (sermon()?.relatedSermons?.length) {
        <section class="public-section public-section-white" aria-labelledby="related-heading">
          <div class="public-container stack-lg">
            <div class="public-section-header">
              <span class="public-eyebrow">CONTINÚA ESTUDIANDO</span>
              <h2 id="related-heading" class="public-heading">Sermones relacionados</h2>
            </div>

            <div class="grid-3">
              @for (rel of sermon()!.relatedSermons; track rel.id) {
                <app-sermon-card [sermon]="rel" />
              }
            </div>
          </div>
        </section>
      }
    </main>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }

    .detail-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .detail-section {
      flex: 1;
      padding: clamp(1.5rem, 3vw, 2.25rem) var(--public-section-x) clamp(2.5rem, 4vw, 3.5rem);
    }

    .breadcrumb {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-family: var(--font-heading);
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .breadcrumb a {
      color: var(--accent-primary);
      text-decoration: none;
    }

    .breadcrumb a:hover {
      text-decoration: underline;
    }

    .detail-header {
      padding: clamp(1.5rem, 3vw, 2.5rem);
    }

    .detail-badges {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .badge-link {
      text-decoration: none;
    }

    .detail-title {
      font-size: clamp(1.55rem, 3vw, 2.25rem);
      color: var(--text-primary);
      line-height: 1.25;
    }

    .detail-summary {
      color: var(--text-secondary);
      line-height: 1.75;
      font-size: 1rem;
      max-width: 78ch;
    }

    .detail-meta-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
      padding-top: var(--space-3);
      border-top: 1px solid var(--border-subtle);
    }

    .speaker-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .speaker-avatar {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-pill);
      background-color: var(--brand-navy);
      color: var(--brand-gold);
      border: 1px solid var(--brand-gold);
      display: grid;
      place-items: center;
      font-size: 0.82rem;
      font-weight: 700;
      flex-shrink: 0;
    }

    .speaker-name {
      display: block;
      font-size: 0.92rem;
      color: var(--text-primary);
    }

    .speaker-sub {
      display: block;
      font-size: 0.8rem;
    }

    .detail-actions {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .tags-row {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .tag-chip {
      font-size: 0.78rem;
      color: var(--text-secondary);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-pill);
      padding: 0.22rem 0.7rem;
      text-decoration: none;
      transition: border-color var(--transition-fast), color var(--transition-fast);
    }

    .tag-chip:hover {
      border-color: var(--accent-primary);
      color: var(--accent-primary);
    }
  `]
})
export class SermonDetailPageComponent implements OnInit {
  private readonly api = inject(PublicSermonsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly titleService = inject(Title);
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected readonly navItems: readonly NavbarItem[] = [
    { id: 'home', kind: 'route', label: 'Inicio', route: '/', exact: true },
    { id: 'sermones', kind: 'route', label: 'Sermones', route: '/sermones' },
    { id: 'visitanos', kind: 'route', label: 'Visítanos', route: '/visitanos' },
    { id: 'envivo', kind: 'route', label: 'En vivo', route: '/envivo' }
  ];

  protected readonly navActions = computed<readonly NavbarActionButton[]>(() =>
    this.authService.isAuthenticated()
      ? []
      : [{ id: 'login', kind: 'route', label: 'Ingresar', route: '/auth/login', variant: 'primary' }]
  );

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly sermon = signal<PublicSermonDetail | null>(null);
  protected readonly copied = signal(false);

  protected readonly formatDate = formatSermonDate;
  protected readonly formatDuration = formatSermonDuration;
  protected readonly initials = getSpeakerInitials;

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('slug')),
        filter((slug): slug is string => Boolean(slug)),
        switchMap((slug) => {
          this.loading.set(true);
          this.error.set(null);
          return this.api.getBySlug(slug).pipe(
            catchError((err: unknown) => {
              this.sermon.set(null);
              this.loading.set(false);
              const status = err instanceof HttpErrorResponse ? err.status : (err as { status?: number } | null)?.status;
              if (status !== 404) {
                this.error.set('No se pudo cargar este sermón. Intenta nuevamente.');
              }
              return of(null);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((detail) => {
        if (!detail) {
          return;
        }
        this.sermon.set(detail);
        this.titleService.setTitle(`${detail.title} · IBSS`);
        this.loading.set(false);
        this.api
          .recordView(detail.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            error: () => {
              // View counter is best-effort telemetry
            }
          });
      });
  }

  protected copyShareLink(): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }
    void navigator.clipboard.writeText(window.location.href).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    });
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.logout();
    }
  }
}
