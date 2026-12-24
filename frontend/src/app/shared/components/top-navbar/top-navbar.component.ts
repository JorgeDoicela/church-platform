import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked
} from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { TopNavbarAnnouncementComponent } from './top-navbar-announcement.component';
import { TopNavbarItemComponent } from './top-navbar-item.component';
import { TopNavbarSearchComponent } from './top-navbar-search.component';
import { TopNavbarUserMenuComponent } from './top-navbar-user-menu.component';
import { TopNavbarIconComponent } from './top-navbar.icons';
import { collectAnchorIds, readScrollProgress, readScrollY } from './top-navbar.utils';
import {
  NavbarActionButton,
  NavbarAlignment,
  NavbarAnchorItem,
  NavbarAnnouncement,
  NavbarBehavior,
  NavbarBrand,
  NavbarBreakpoint,
  NavbarItem,
  NavbarLeafItem,
  NavbarSearchConfig,
  NavbarSize,
  NavbarTheme,
  NavbarUser,
  NavbarUserMenuItem,
  NavbarVariant
} from './top-navbar.models';

const BREAKPOINT_WIDTHS: Readonly<Record<NavbarBreakpoint, number>> = {
  md: 768,
  lg: 1024,
  xl: 1200
};

@Component({
  selector: 'app-top-navbar',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarIconComponent,
    TopNavbarAnnouncementComponent,
    TopNavbarItemComponent,
    TopNavbarSearchComponent,
    TopNavbarUserMenuComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './top-navbar.component.html',
  styleUrl: './top-navbar.component.scss',
  host: {
    '[class.host-sticky]': 'behavior() === "sticky" || behavior() === "smart-hide"',
    '[class.host-fixed]': 'behavior() === "fixed"',
    '[class.is-mobile]': 'isMobileViewport()',
    '(document:keydown.escape)': 'onEscape()',
    '(document:pointerdown)': 'onDocumentPointerDown($event)'
  }
})
export class TopNavbarComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly router = inject(Router, { optional: true });

  readonly brand = input<NavbarBrand | null>(null);
  readonly items = input<readonly NavbarItem[]>([]);
  readonly actions = input<readonly NavbarActionButton[]>([]);
  readonly announcement = input<NavbarAnnouncement | null>(null);
  readonly user = input<NavbarUser | null>(null);
  readonly userMenuItems = input<readonly NavbarUserMenuItem[]>([]);
  readonly search = input<NavbarSearchConfig | null>(null);

  readonly behavior = input<NavbarBehavior>('smart-hide');
  readonly variant = input<NavbarVariant>('surface');
  readonly size = input<NavbarSize>('md');
  readonly alignment = input<NavbarAlignment>('between');
  readonly mobileBreakpoint = input<NavbarBreakpoint>('lg');
  readonly theme = input<NavbarTheme | null>(null);

  readonly compactOnScroll = input(false);
  readonly bordered = input(true);
  readonly elevatedOnScroll = input(false);
  readonly showProgress = input(false);
  readonly scrollSpy = input(false);
  readonly smoothAnchorScroll = input(true);
  readonly revealOnTopHover = input(true);
  readonly showSidebarToggle = input(false);
  readonly sidebarOpen = input(false);

  readonly hideThreshold = input(120);
  readonly scrollDelta = input(24);
  readonly revealDelta = input(12);
  readonly maxWidth = input<string | null>(null);
  readonly scrollContainer = input<HTMLElement | null>(null);
  readonly ariaLabel = input('Barra de navegación');
  readonly navAriaLabel = input('Navegación principal');

  readonly itemSelected = output<NavbarLeafItem>();
  readonly actionSelected = output<NavbarActionButton>();
  readonly userMenuSelected = output<NavbarUserMenuItem>();
  readonly themeToggle = output<void>();
  readonly sidebarToggle = output<void>();
  readonly searchChange = output<string>();
  readonly searchSubmit = output<string>();
  readonly announcementAction = output<NavbarAnnouncement>();
  readonly announcementDismissed = output<string>();
  readonly hiddenChange = output<boolean>();
  readonly mobileMenuChange = output<boolean>();

  private readonly scrollHidden = signal(false);
  private readonly pointerInside = signal(false);
  private readonly focusInside = signal(false);
  private readonly dismissedAnnouncementIds = signal<ReadonlySet<string>>(new Set());
  private suppressHideUntil = 0;

  protected readonly isScrolled = signal(false);
  protected readonly scrollProgress = signal(0);
  protected readonly isMobileViewport = signal(false);
  protected readonly mobileMenuOpen = signal(false);
  protected readonly openGroupId = signal<string | null>(null);
  protected readonly userMenuOpen = signal(false);
  protected readonly activeAnchorId = signal<string | null>(null);

  protected readonly visibleAnnouncement = computed<NavbarAnnouncement | null>(() => {
    const current = this.announcement();
    if (!current || this.dismissedAnnouncementIds().has(current.id)) {
      return null;
    }
    return current;
  });

  protected readonly mobileActions = computed(() =>
    this.actions().filter((action) => action.showInMobile !== false)
  );

  protected readonly hasMobileDrawerContent = computed(
    () => this.items().length > 0 || this.mobileActions().length > 0 || this.search() !== null
  );

  protected readonly isDarkSurface = computed(
    () =>
      this.variant() === 'solid-dark' ||
      (this.variant() === 'transparent' && !this.isScrolled() && !this.mobileMenuOpen()) ||
      this.theme() === 'dark'
  );

  protected readonly resolvedLogoUrl = computed<string | null>(() => {
    const brandConfig = this.brand();
    if (!brandConfig) {
      return null;
    }
    return this.isDarkSurface()
      ? (brandConfig.logoDarkUrl ?? brandConfig.logoUrl ?? brandConfig.logoLightUrl ?? null)
      : (brandConfig.logoLightUrl ?? brandConfig.logoUrl ?? brandConfig.logoDarkUrl ?? null);
  });

  protected readonly resolvedDrawerLogoUrl = computed<string | null>(() => {
    const brandConfig = this.brand();
    if (!brandConfig) {
      return null;
    }
    return this.theme() === 'dark'
      ? (brandConfig.logoDarkUrl ?? brandConfig.logoUrl ?? brandConfig.logoLightUrl ?? null)
      : (brandConfig.logoLightUrl ?? brandConfig.logoUrl ?? brandConfig.logoDarkUrl ?? null);
  });

  protected readonly isHidden = computed(
    () =>
      this.behavior() === 'smart-hide' &&
      this.scrollHidden() &&
      !this.pointerInside() &&
      !this.focusInside() &&
      !this.mobileMenuOpen() &&
      this.openGroupId() === null &&
      !this.userMenuOpen()
  );

  constructor() {
    effect(() => {
      this.hiddenChange.emit(this.isHidden());
    });

    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId) || !this.router) {
        return;
      }
      const sub = this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe(() => this.closeAllMenus());
      onCleanup(() => sub.unsubscribe());
    });

    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      const isOpen = this.mobileMenuOpen();
      const body = this.document.body;
      if (isOpen) {
        const previousOverflow = body.style.overflow;
        body.style.overflow = 'hidden';
        onCleanup(() => {
          body.style.overflow = previousOverflow;
        });
      }
    });

    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      const breakpointPx = BREAKPOINT_WIDTHS[this.mobileBreakpoint()];
      const syncViewport = (): void => {
        const mobile = window.innerWidth <= breakpointPx;
        this.isMobileViewport.set(mobile);
        if (!mobile && untracked(() => this.mobileMenuOpen())) {
          this.setMobileMenu(false);
        }
      };
      syncViewport();
      window.addEventListener('resize', syncViewport, { passive: true });

      const currentBehavior = this.behavior();
      const container = this.scrollContainer();
      const needsScrollTracking =
        currentBehavior === 'smart-hide' ||
        this.compactOnScroll() ||
        this.elevatedOnScroll() ||
        this.showProgress() ||
        this.variant() === 'transparent';

      if (!needsScrollTracking) {
        this.scrollHidden.set(false);
        this.isScrolled.set(false);
        this.scrollProgress.set(0);
        onCleanup(() => window.removeEventListener('resize', syncViewport));
        return;
      }

      const target: EventTarget = container ?? window;
      let lastY = readScrollY(container);
      let directionDelta = 0;
      let lastDirection: 'up' | 'down' | null = null;
      let rafId: number | null = null;

      const evaluateScroll = (): void => {
        rafId = null;
        const currentY = Math.max(0, readScrollY(container));
        const maxScrollY = container
          ? Math.max(0, container.scrollHeight - container.clientHeight)
          : Math.max(0, this.document.documentElement.scrollHeight - window.innerHeight);
        const threshold = untracked(() => this.hideThreshold());
        const hideDelta = untracked(() => this.scrollDelta());
        const showDelta = untracked(() => this.revealDelta());
        const scrolled = untracked(() => this.isScrolled());

        if (!scrolled && currentY >= 24) {
          this.isScrolled.set(true);
        } else if (scrolled && currentY <= 8) {
          this.isScrolled.set(false);
        }

        if (untracked(() => this.showProgress())) {
          this.scrollProgress.set(readScrollProgress(container, currentY));
        }

        if (currentBehavior === 'smart-hide') {
          const isNearBottom = maxScrollY > 0 && currentY >= maxScrollY - 12;
          if (currentY <= threshold) {
            this.scrollHidden.set(false);
            directionDelta = 0;
            lastDirection = null;
          } else if (Date.now() < this.suppressHideUntil || isNearBottom) {
            directionDelta = 0;
            lastDirection = null;
          } else {
            const diff = currentY - lastY;
            if (Math.abs(diff) >= 1) {
              const direction: 'up' | 'down' = diff > 0 ? 'down' : 'up';
              if (direction !== lastDirection) {
                directionDelta = 0;
                lastDirection = direction;
              }
              directionDelta += Math.abs(diff);

              const requiredDelta = direction === 'down' ? hideDelta : showDelta;
              if (directionDelta >= requiredDelta) {
                this.scrollHidden.set(direction === 'down');
                directionDelta = 0;
              }
            }
          }
        } else {
          this.scrollHidden.set(false);
        }

        lastY = currentY;
      };

      const onScroll = (): void => {
        if (rafId === null) {
          rafId = window.requestAnimationFrame(evaluateScroll);
        }
      };

      evaluateScroll();
      target.addEventListener('scroll', onScroll, { passive: true });

      onCleanup(() => {
        target.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', syncViewport);
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
        }
      });
    });

    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId) || !this.scrollSpy() || typeof IntersectionObserver === 'undefined') {
        this.activeAnchorId.set(null);
        return;
      }

      const anchorIds = collectAnchorIds(this.items());
      if (anchorIds.length === 0) {
        this.activeAnchorId.set(null);
        return;
      }

      const sections = anchorIds
        .map((id) => this.document.getElementById(id))
        .filter((el): el is HTMLElement => el !== null);

      if (sections.length === 0) {
        return;
      }

      const visibleSections = new Map<string, number>();
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              visibleSections.set(entry.target.id, entry.intersectionRatio);
            } else {
              visibleSections.delete(entry.target.id);
            }
          }

          if (visibleSections.size === 0) {
            return;
          }

          let bestId: string | null = null;
          let bestRatio = -1;
          for (const id of anchorIds) {
            const ratio = visibleSections.get(id);
            if (ratio !== undefined && ratio > bestRatio) {
              bestRatio = ratio;
              bestId = id;
            }
          }
          if (bestId) {
            this.activeAnchorId.set(bestId);
          }
        },
        {
          root: this.scrollContainer(),
          rootMargin: '-18% 0px -55% 0px',
          threshold: [0, 0.25, 0.5, 0.75, 1]
        }
      );

      for (const section of sections) {
        observer.observe(section);
      }

      onCleanup(() => observer.disconnect());
    });
  }

  protected actionVariantClass(action: NavbarActionButton): string {
    switch (action.variant ?? 'primary') {
      case 'secondary':
        return 'btn-secondary';
      case 'gold':
        return 'btn-gold';
      case 'outline-light':
        return 'btn-outline-light';
      case 'ghost':
        return 'btn-ghost';
      default:
        return 'btn-primary';
    }
  }

  protected toggleGroup(groupId: string): void {
    this.userMenuOpen.set(false);
    this.openGroupId.update((current) => (current === groupId ? null : groupId));
  }

  protected toggleUserMenu(): void {
    this.openGroupId.set(null);
    this.userMenuOpen.update((open) => !open);
  }

  protected toggleMobileMenu(): void {
    this.openGroupId.set(null);
    this.userMenuOpen.set(false);
    this.setMobileMenu(!this.mobileMenuOpen());
  }

  protected onLeafSelected(item: NavbarLeafItem, closeMobile: boolean): void {
    this.openGroupId.set(null);
    this.itemSelected.emit(item);
    if (closeMobile) {
      this.setMobileMenu(false);
    }
  }

  protected onAnchorNavigate(payload: { item: NavbarAnchorItem; event: Event }): void {
    if (!isPlatformBrowser(this.platformId) || !this.smoothAnchorScroll()) {
      return;
    }

    const href = payload.item.href;
    if (!href.startsWith('#')) {
      return;
    }

    const targetId = href.slice(1);
    const targetEl = this.document.getElementById(targetId);
    if (!targetEl) {
      return;
    }

    payload.event.preventDefault();
    this.activeAnchorId.set(targetId);
    this.suppressHideUntil = Date.now() + 700;
    this.scrollHidden.set(false);

    const headerHeight = this.hostElement.nativeElement.getBoundingClientRect().height;
    const container = this.scrollContainer();
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const scrollBehavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

    if (container) {
      const top = targetEl.offsetTop - headerHeight - 8;
      container.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior });
    } else {
      const top = targetEl.getBoundingClientRect().top + window.scrollY - headerHeight - 8;
      window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior });
    }
  }

  protected onActionClick(action: NavbarActionButton, event: Event, closeMobile = false): void {
    if (action.disabled) {
      event.preventDefault();
      return;
    }
    this.actionSelected.emit(action);
    if (closeMobile) {
      this.setMobileMenu(false);
    }
  }

  protected onUserMenuItemSelected(item: NavbarUserMenuItem): void {
    this.userMenuOpen.set(false);
    this.userMenuSelected.emit(item);
  }

  protected onMobileSearchSubmit(query: string): void {
    this.searchSubmit.emit(query);
    this.setMobileMenu(false);
  }

  protected dismissAnnouncement(banner: NavbarAnnouncement): void {
    this.dismissedAnnouncementIds.update((set) => {
      const next = new Set(set);
      next.add(banner.id);
      return next;
    });
    this.announcementDismissed.emit(banner.id);
  }

  protected revealTemporarily(): void {
    this.scrollHidden.set(false);
  }

  protected onPointerEnter(): void {
    this.pointerInside.set(true);
  }

  protected onPointerLeave(): void {
    this.pointerInside.set(false);
  }

  protected onFocusIn(): void {
    this.focusInside.set(true);
  }

  protected onFocusOut(event: FocusEvent): void {
    const currentTarget = event.currentTarget as HTMLElement | null;
    const nextFocused = event.relatedTarget as Node | null;
    if (!currentTarget || !nextFocused || !currentTarget.contains(nextFocused)) {
      this.focusInside.set(false);
    }
  }

  protected onEscape(): void {
    this.closeAllMenus();
  }

  protected onDocumentPointerDown(event: Event): void {
    const target = event.target as Node | null;
    if (!target || this.hostElement.nativeElement.contains(target)) {
      return;
    }
    if (this.openGroupId() !== null) {
      this.openGroupId.set(null);
    }
    if (this.userMenuOpen()) {
      this.userMenuOpen.set(false);
    }
  }

  protected closeAllMenus(): void {
    this.openGroupId.set(null);
    this.userMenuOpen.set(false);
    if (this.mobileMenuOpen()) {
      this.setMobileMenu(false);
    }
  }

  private setMobileMenu(open: boolean): void {
    this.mobileMenuOpen.set(open);
    this.mobileMenuChange.emit(open);
  }
}
