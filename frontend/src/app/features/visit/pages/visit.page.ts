import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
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
import { PublicServiceSchedule } from '../../../shared/schedules/public-schedule.models';
import {
  formatTimeRange,
  getDayLabel,
  getModalityLabel,
  parseTimeParts
} from '../../../shared/schedules/public-schedule.utils';
import { PublicSchedulesService } from '../../../shared/schedules/public-schedules.service';
import { VisitFaqComponent } from '../components/visit-faq.component';
import { VisitFirstTimeGuideComponent } from '../components/visit-first-time-guide.component';
import { VisitHeroComponent } from '../components/visit-hero.component';
import { VisitMapHubComponent } from '../components/visit-map-hub.component';
import { VisitSchedulesComponent } from '../components/visit-schedules.component';
import { VISIT_PAGE_CONTENT } from '../data/visit.content';
import { VisitServiceSchedule } from '../models/visit.models';
import {
  NextServiceOccurrence,
  findNextServiceOccurrence
} from '../utils/visit-schedule.util';

@Component({
  selector: 'app-visit-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    LoaderComponent,
    VisitHeroComponent,
    VisitSchedulesComponent,
    VisitMapHubComponent,
    VisitFirstTimeGuideComponent,
    VisitFaqComponent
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

    <main class="visit-main">
      <app-visit-hero
        [content]="content"
        [nextService]="nextService()"
        [addressCopied]="addressCopied()"
        (copyAddressRequested)="copyAddress()" />

      <section class="visit-section public-section-white" aria-labelledby="schedules-heading">
        <div class="visit-container section-stack">
          <div class="public-section-header">
            <span class="public-eyebrow">HORARIOS DE REUNIÓN</span>
            <h2 id="schedules-heading" class="public-heading">Nuestras reuniones semanales</h2>
            <p class="public-subtitle">
              Todas nuestras reuniones son abiertas sin registro previo.
            </p>
          </div>

          @if (schedulesLoading()) {
            <app-loader mode="block" size="md" label="Cargando horarios de reunión..." />
          } @else if (schedulesError()) {
            <div class="stack-sm">
              <app-error-banner [message]="schedulesError()" />
              <div>
                <button type="button" class="btn btn-secondary btn-sm" (click)="loadSchedules()">
                  Reintentar
                </button>
              </div>
            </div>
          } @else if (schedules().length === 0) {
            <app-empty-state
              title="Horarios en actualización"
              description="Próximamente publicaremos nuestros horarios semanales de reunión." />
          } @else {
            <app-visit-schedules
              [schedules]="schedules()"
              [nextScheduleId]="nextService()?.schedule?.id ?? null" />
          }
        </div>
      </section>

      <section id="como-llegar" class="visit-section public-section-tinted" aria-labelledby="map-hub-heading">
        <div class="visit-container section-stack">
          <div class="public-section-header">
            <span class="public-eyebrow">UBICACIÓN Y RUTAS</span>
            <h2 id="map-hub-heading" class="public-heading">Cómo llegar a IBSS</h2>
            <p class="public-subtitle">
              Explora el mapa en Google Maps o en 3D y sigue la ruta según tu medio de transporte.
            </p>
          </div>

          <app-visit-map-hub
            [content]="content"
            [theme]="themeService.theme()"
            [coordsCopied]="coordsCopied()"
            (copyCoordsRequested)="copyCoords()" />
        </div>
      </section>

      <section class="visit-section public-section-white" aria-labelledby="first-visit-heading">
        <div class="visit-container section-stack">
          <div class="public-section-header">
            <span class="public-eyebrow">TU PRIMERA VISITA</span>
            <h2 id="first-visit-heading" class="public-heading">Qué esperar al llegar</h2>
            <p class="public-subtitle">
              Queremos que te sientas en casa desde el primer momento.
            </p>
          </div>

          <app-visit-first-time-guide [highlights]="content.firstVisitHighlights" />
        </div>
      </section>

      <section class="visit-section public-section-tinted" aria-labelledby="visit-faq-heading">
        <div class="visit-container">
          <app-visit-faq [faqs]="content.faqs" />
        </div>
      </section>
    </main>

    <footer class="visit-footer">
      <div class="visit-container footer-inner">
        <span class="footer-brand font-heading">{{ content.churchShortName }} &middot; {{ content.churchFullName }}</span>
        <div class="footer-links">
          <a routerLink="/">Inicio</a>
          <a routerLink="/sermones">Sermones</a>
          <a routerLink="/visitanos">Visítanos</a>
          <a routerLink="/envivo">En vivo</a>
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

    .visit-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .visit-section {
      padding: clamp(4rem, 7vw, 6rem) var(--public-section-x);
    }

    .visit-container {
      width: 100%;
      max-width: 1220px;
      margin-inline: auto;
    }

    .section-stack {
      display: flex;
      flex-direction: column;
      gap: clamp(2.25rem, 4vw, 3.25rem);
    }

    .visit-footer {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      padding: var(--space-6) var(--public-section-x);
    }

    .footer-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .footer-brand {
      font-size: 0.9rem;
      font-weight: 700;
    }

    .footer-links {
      display: flex;
      gap: var(--space-4);
      font-size: 0.85rem;
    }

    .footer-links a {
      color: var(--text-muted-on-dark);
      text-decoration: none;
    }

    .footer-links a:hover {
      color: var(--brand-sky);
    }
  `]
})
export class VisitPageComponent implements OnInit {
  private readonly titleService = inject(Title);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly publicSchedulesService = inject(PublicSchedulesService);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly content = VISIT_PAGE_CONTENT;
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

  protected readonly schedules = signal<readonly VisitServiceSchedule[]>([]);
  protected readonly schedulesLoading = signal(true);
  protected readonly schedulesError = signal<string | null>(null);
  protected readonly nextService = computed<NextServiceOccurrence | null>(() =>
    findNextServiceOccurrence(this.schedules())
  );
  protected readonly addressCopied = signal(false);
  protected readonly coordsCopied = signal(false);

  ngOnInit(): void {
    this.titleService.setTitle('Visítanos · IBSS');
    this.loadSchedules();
  }

  protected loadSchedules(): void {
    this.schedulesLoading.set(true);
    this.schedulesError.set(null);

    this.publicSchedulesService.listPublic().subscribe({
      next: (items) => {
        this.schedules.set(items.map((item) => this.mapPublicSchedule(item)));
        this.schedulesLoading.set(false);
      },
      error: () => {
        this.schedulesError.set('No se pudieron cargar los horarios de reunión. Intenta nuevamente.');
        this.schedulesLoading.set(false);
      }
    });
  }

  protected copyAddress(): void {
    this.copyText(this.content.addressFull, this.addressCopied);
  }

  protected copyCoords(): void {
    this.copyText(`${this.content.latitude}, ${this.content.longitude}`, this.coordsCopied);
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.logout();
    }
  }

  private mapPublicSchedule(item: PublicServiceSchedule): VisitServiceSchedule {
    const { hour, minute } = parseTimeParts(item.startTime);
    return {
      id: item.id,
      dayOfWeek: item.dayOfWeek,
      hour,
      minute,
      durationMinutes: item.durationMinutes,
      badge: item.badge,
      dayLabel: getDayLabel(item.dayOfWeek, true),
      timeLabel: formatTimeRange(item.startTime, item.endTime),
      title: item.title,
      description: item.description,
      modality: item.modality,
      modalityLabel: getModalityLabel(item.modality),
      location: item.location,
      meetingUrl: item.meetingUrl,
      audienceNote: item.audienceNote
    };
  }

  private copyText(text: string, flag: ReturnType<typeof signal<boolean>>): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }
    void navigator.clipboard.writeText(text).then(() => {
      flag.set(true);
      setTimeout(() => flag.set(false), 2500);
    });
  }
}
