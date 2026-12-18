import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import {
  IBSS_NAVBAR_BRAND,
  NavbarActionButton,
  NavbarItem,
  NavbarUserMenuItem,
  PUBLIC_USER_MENU_ITEMS,
  TopNavbarComponent,
  toNavbarUser
} from '../../../shared/components/top-navbar';
import { VisitFaqComponent } from '../components/visit-faq.component';
import { VisitFirstTimeGuideComponent } from '../components/visit-first-time-guide.component';
import { VisitHeroComponent } from '../components/visit-hero.component';
import { VisitMapHubComponent } from '../components/visit-map-hub.component';
import { VisitSchedulesComponent } from '../components/visit-schedules.component';
import { VISIT_PAGE_CONTENT } from '../data/visit.content';
import { VisitServiceSchedule } from '../models/visit.models';
import {
  NextServiceOccurrence,
  buildServiceCalendarIcs,
  findNextServiceOccurrence
} from '../utils/visit-schedule.util';

@Component({
  selector: 'app-visit-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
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
      maxWidth="calc(var(--public-container-max) + 2 * var(--public-section-x))"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()"
      (userMenuSelected)="onUserMenuSelected($event)">
    </app-top-navbar>

    <main class="visit-main">
      <app-visit-hero
        [content]="content"
        [nextService]="nextService()"
        [addressCopied]="addressCopied()"
        (copyAddressRequested)="copyAddress()"
        (downloadCalendarRequested)="downloadIcs($event.schedule, $event.startsAt)" />

      <section class="visit-section public-section-white" aria-labelledby="schedules-heading">
        <div class="visit-container section-stack">
          <div class="public-section-header">
            <span class="public-eyebrow">HORARIOS DE REUNIÓN</span>
            <h2 id="schedules-heading" class="public-heading">Nuestras reuniones semanales</h2>
            <p class="public-subtitle">
              Todas nuestras reuniones son abiertas sin registro previo.
            </p>
          </div>

          <app-visit-schedules
            [schedules]="content.schedules"
            [nextScheduleId]="nextService()?.schedule?.id ?? null"
            (calendarRequested)="onScheduleCalendar($event)" />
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
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly content = VISIT_PAGE_CONTENT;
  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected readonly navItems: readonly NavbarItem[] = [
    { id: 'home', kind: 'route', label: 'Inicio', route: '/', exact: true },
    { id: 'sermones', kind: 'route', label: 'Sermones', route: '/sermones' },
    { id: 'visitanos', kind: 'route', label: 'Visítanos', route: '/visitanos' },
    { id: 'envivo', kind: 'route', label: 'En vivo', route: '/envivo', emphasized: true }
  ];

  protected readonly navActions = computed<readonly NavbarActionButton[]>(() =>
    this.authService.isAuthenticated()
      ? []
      : [{ id: 'login', kind: 'route', label: 'Ingresar', route: '/auth/login', variant: 'primary' }]
  );

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  protected readonly nextService = signal<NextServiceOccurrence | null>(null);
  protected readonly addressCopied = signal(false);
  protected readonly coordsCopied = signal(false);

  ngOnInit(): void {
    this.titleService.setTitle('Visítanos · IBSS');
    this.nextService.set(findNextServiceOccurrence(this.content.schedules));
  }

  protected copyAddress(): void {
    this.copyText(this.content.addressFull, this.addressCopied);
  }

  protected copyCoords(): void {
    this.copyText(`${this.content.latitude}, ${this.content.longitude}`, this.coordsCopied);
  }

  protected onScheduleCalendar(schedule: VisitServiceSchedule): void {
    const occurrence = findNextServiceOccurrence([schedule]);
    if (occurrence) {
      this.downloadIcs(schedule, occurrence.startsAt);
    }
  }

  protected downloadIcs(schedule: VisitServiceSchedule, startsAt: Date): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const ics = buildServiceCalendarIcs(schedule, startsAt, this.content.addressFull);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ibss-${schedule.id}.ics`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.logout();
    }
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
