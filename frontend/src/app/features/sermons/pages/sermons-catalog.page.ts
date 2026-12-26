import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, catchError, of, switchMap } from 'rxjs';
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
import { SermonFeaturedBannerComponent } from '../components/sermon-featured-banner.component';
import { SermonFilterBarComponent } from '../components/sermon-filter-bar.component';
import { PublicSermonSeries, PublicSermonSummary } from '../models/sermons.models';
import { PublicSermonsApiService } from '../services/public-sermons-api.service';

@Component({
  selector: 'app-sermons-catalog-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    SermonCardComponent,
    SermonFeaturedBannerComponent,
    SermonFilterBarComponent,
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

    <main class="catalog-main">
      @if (!hasActiveFilters() && showcaseSermons().length > 0) {
        <app-sermon-featured-banner
          [sermons]="showcaseSermons()"
          (seriesSelected)="onBillboardSeriesSelected($event)" />
      } @else {
        <section class="catalog-hero public-section-tinted">
          <div class="public-container">
            <div class="public-section-header">
              <span class="public-eyebrow">ENSEÑANZA BÍBLICA EXPOSITIVA</span>
              <h1 class="public-heading">Biblioteca de Sermones</h1>
              <p class="public-subtitle">
                Explora nuestras predicaciones por serie, libro bíblico o predicador. Escucha, estudia las notas y comparte la Palabra.
              </p>
            </div>
          </div>
        </section>
      }

      <section id="catalog-body" class="catalog-body public-section-white" aria-labelledby="catalog-list-heading">
        <div class="public-container stack-lg">
          @if (seriesList().length > 0) {
            <div class="series-block stack-sm">
              <div class="strip-header">
                <span class="eyebrow">Explorar por serie</span>
                @if (selectedSeries()) {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="selectSeries(null)">
                    Ver todas las series
                  </button>
                }
              </div>

              <div class="series-pills" role="group" aria-label="Filtrar por serie">
                <button
                  type="button"
                  class="series-pill"
                  [class.active]="!selectedSeries()"
                  (click)="selectSeries(null)">
                  <span>Todas</span>
                  <span class="pill-count">{{ totalCount() }}</span>
                </button>

                @for (s of seriesList(); track s.id) {
                  <button
                    type="button"
                    class="series-pill"
                    [class.active]="selectedSeries() === s.slug"
                    (click)="selectSeries(s.slug)">
                    <span>{{ s.title }}</span>
                    <span class="pill-count">{{ s.publishedSermons }}</span>
                  </button>
                }
              </div>
            </div>
          }

          <app-sermon-filter-bar
            [searchTerm]="searchTerm()"
            [selectedSpeaker]="selectedSpeaker()"
            [selectedBibleBook]="selectedBibleBook()"
            [selectedTag]="selectedTag()"
            [speakers]="speakers()"
            [bibleBooks]="bibleBooks()"
            [hasActiveFilters]="hasActiveFilters()"
            (searchTermChange)="searchTerm.set($event)"
            (speakerChange)="onSpeakerChange($event)"
            (bibleBookChange)="onBibleBookChange($event)"
            (submitted)="applyFilters()"
            (cleared)="clearFilters()"
            (tagCleared)="clearTag()" />

          <h2 id="catalog-list-heading" class="results-title">
            @if (hasActiveFilters()) {
              Resultados ({{ totalCount() }})
            } @else {
              Todos los sermones ({{ totalCount() }})
            }
          </h2>

          <app-error-banner [message]="error()" />

          @if (loading()) {
            <app-loader mode="block" size="md" label="Cargando sermones..." />
          } @else if (sermons().length === 0) {
            <app-empty-state
              title="No encontramos sermones con esos criterios"
              description="Prueba limpiando los filtros o explorando todas las series disponibles.">
              @if (hasActiveFilters()) {
                <button type="button" class="btn btn-primary btn-sm" (click)="clearFilters()">
                  Mostrar todos los sermones
                </button>
              }
            </app-empty-state>
          } @else {
            <div class="grid-3">
              @for (sermon of sermons(); track sermon.id) {
                <app-sermon-card [sermon]="sermon" />
              }
            </div>

            @if (totalPages() > 1) {
              <nav class="pagination" aria-label="Paginación de sermones">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  [disabled]="page() <= 1"
                  (click)="goToPage(page() - 1)">
                  Anterior
                </button>
                <span class="pagination-info text-muted">
                  Página {{ page() }} de {{ totalPages() }}
                </span>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  [disabled]="page() >= totalPages()"
                  (click)="goToPage(page() + 1)">
                  Siguiente
                </button>
              </nav>
            }
          }
        </div>
      </section>
    </main>

    <footer class="catalog-footer">
      <div class="public-container footer-inner">
        <span class="footer-brand font-heading">IBSS &middot; Iglesia Bautista Soberano Señor</span>
        <div class="footer-links">
          <a routerLink="/">Inicio</a>
          <a routerLink="/envivo">En vivo</a>
          <a routerLink="/sermones">Sermones</a>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }

    .catalog-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .catalog-hero {
      padding: clamp(1.75rem, 3vw, 2.5rem) var(--public-section-x) clamp(2rem, 3.5vw, 2.75rem);
    }

    .catalog-body {
      flex: 1;
      padding: clamp(3rem, 5vw, 4.25rem) var(--public-section-x) clamp(3.5rem, 6vw, 5rem);
    }

    .catalog-body .public-container {
      max-width: 1220px;
      gap: clamp(2rem, 3.5vw, 2.75rem);
    }

    .series-block {
      gap: var(--space-3);
    }

    .strip-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; }
    .series-pills { display: flex; gap: var(--space-2); flex-wrap: wrap; }
    .series-pill {
      display: inline-flex; align-items: center; gap: var(--space-2);
      padding: 0.5rem 1rem; border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle); background-color: var(--surface-canvas);
      color: var(--text-primary); font-family: var(--font-heading);
      font-size: 0.82rem; font-weight: 600; cursor: pointer;
      transition: background-color var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast);
    }
    .series-pill:hover { border-color: var(--accent-primary); }
    .series-pill.active { background-color: var(--accent-primary); border-color: var(--accent-primary); color: var(--brand-white); }
    .pill-count { font-size: 0.72rem; opacity: 0.8; }
    .results-title { font-size: 1.25rem; color: var(--text-primary); }
    .pagination { display: flex; align-items: center; justify-content: center; gap: var(--space-4); padding-top: var(--space-4); }
    .pagination-info { font-size: 0.85rem; }
    .catalog-footer { background-color: var(--surface-sidebar); color: var(--text-on-dark); padding: var(--space-6) var(--public-section-x); }
    .footer-inner { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap; }
    .footer-brand { font-size: 0.9rem; font-weight: 700; }
    .footer-links { display: flex; gap: var(--space-4); font-size: 0.85rem; }
    .footer-links a { color: var(--text-muted-on-dark); text-decoration: none; }
    .footer-links a:hover { color: var(--brand-sky); }
  `]
})
export class SermonsCatalogPageComponent implements OnInit {
  private readonly api = inject(PublicSermonsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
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
  protected readonly sermons = signal<readonly PublicSermonSummary[]>([]);
  protected readonly showcaseSermons = signal<readonly PublicSermonSummary[]>([]);
  protected readonly seriesList = signal<readonly PublicSermonSeries[]>([]);
  protected readonly speakers = signal<readonly string[]>([]);
  protected readonly bibleBooks = signal<readonly string[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly page = signal(1);
  protected readonly pageSize = 12;

  protected readonly selectedSeries = signal<string | null>(null);
  protected readonly selectedSpeaker = signal('');
  protected readonly selectedBibleBook = signal('');
  protected readonly selectedTag = signal<string | null>(null);
  protected readonly searchTerm = signal('');

  private readonly destroyRef = inject(DestroyRef);
  private readonly catalogTrigger$ = new Subject<void>();

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize)));
  protected readonly hasActiveFilters = computed(
    () =>
      Boolean(this.selectedSeries()) ||
      Boolean(this.selectedSpeaker()) ||
      Boolean(this.selectedBibleBook()) ||
      Boolean(this.selectedTag()) ||
      Boolean(this.searchTerm().trim())
  );

  ngOnInit(): void {
    this.catalogTrigger$
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set(null);
          return this.api
            .listCatalog({
              series: this.selectedSeries(),
              speaker: this.selectedSpeaker() || null,
              bibleBook: this.selectedBibleBook() || null,
              tag: this.selectedTag(),
              search: this.searchTerm().trim() || null,
              page: this.page(),
              pageSize: this.pageSize
            })
            .pipe(
              catchError(() => {
                this.error.set('No se pudo cargar la biblioteca de sermones. Intenta nuevamente.');
                this.loading.set(false);
                return of(null);
              })
            );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        if (!res) {
          return;
        }
        this.sermons.set(res.items);
        this.totalCount.set(res.totalCount);
        this.seriesList.set(res.series);
        this.speakers.set(res.speakers);
        this.bibleBooks.set(res.bibleBooks);
        this.loading.set(false);
      });

    this.titleService.setTitle('Sermones · IBSS');
    const qp = this.route.snapshot.queryParamMap;
    this.selectedSeries.set(qp.get('series'));
    this.selectedSpeaker.set(qp.get('speaker') ?? '');
    this.selectedBibleBook.set(qp.get('bibleBook') ?? '');
    this.selectedTag.set(qp.get('tag'));
    this.searchTerm.set(qp.get('search') ?? '');
    const initialPage = Number(qp.get('page') ?? '1');
    this.page.set(Number.isFinite(initialPage) && initialPage > 0 ? initialPage : 1);

    this.api.getFeatured(3).subscribe({
      next: (res) => {
        const list: PublicSermonSummary[] = [];
        const seen = new Set<string>();
        if (res.featured) {
          list.push(res.featured);
          seen.add(res.featured.id);
        }
        for (const item of res.recent ?? []) {
          if (!seen.has(item.id)) {
            list.push(item);
            seen.add(item.id);
          }
        }
        this.showcaseSermons.set(list.slice(0, 4));
      },
      error: () => this.showcaseSermons.set([])
    });
    this.loadCatalog();
  }

  protected onBillboardSeriesSelected(slug: string): void {
    this.selectSeries(slug);
  }

  protected selectSeries(slug: string | null): void {
    this.selectedSeries.set(slug);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected onSpeakerChange(value: string): void {
    this.selectedSpeaker.set(value);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected onBibleBookChange(value: string): void {
    this.selectedBibleBook.set(value);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected selectTag(tag: string): void {
    this.selectedTag.set(tag);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected clearTag(): void {
    this.selectedTag.set(null);
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected applyFilters(): void {
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected clearFilters(): void {
    this.selectedSeries.set(null);
    this.selectedSpeaker.set('');
    this.selectedBibleBook.set('');
    this.selectedTag.set(null);
    this.searchTerm.set('');
    this.page.set(1);
    this.syncQueryAndLoad();
  }

  protected goToPage(target: number): void {
    if (target < 1 || target > this.totalPages()) {
      return;
    }
    this.page.set(target);
    this.syncQueryAndLoad();
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.logout();
    }
  }

  private syncQueryAndLoad(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        series: this.selectedSeries() || null,
        speaker: this.selectedSpeaker() || null,
        bibleBook: this.selectedBibleBook() || null,
        tag: this.selectedTag() || null,
        search: this.searchTerm().trim() || null,
        page: this.page() > 1 ? this.page() : null
      },
      replaceUrl: true
    });
    this.loadCatalog();
  }

  private loadCatalog(): void {
    this.catalogTrigger$.next();
  }
}
