import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  NavbarBehavior,
  NavbarBrand,
  NavbarItem,
  NavbarTheme,
  NavbarVariant
} from './top-navbar.models';

@Component({
  selector: 'app-top-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './top-navbar.component.scss',
  host: {
    '[class.host-sticky]': 'behavior() !== "static"',
    '(document:keydown.escape)': 'onEscape()'
  },
  template: `
    @if (behavior() === 'smart-hide' && revealOnTopHover() && isHidden()) {
      <div
        class="navbar-reveal-zone"
        aria-hidden="true"
        (pointerenter)="revealTemporarily()">
      </div>
    }

    <header
      class="navbar"
      [class.is-hidden]="isHidden()"
      [class.is-scrolled]="isScrolled()"
      [class.is-compact]="compactOnScroll() && isScrolled()"
      [class.is-menu-open]="mobileMenuOpen()"
      [class.variant-transparent]="variant() === 'transparent'"
      [class.variant-solid-dark]="variant() === 'solid-dark'"
      [attr.aria-label]="ariaLabel()"
      (pointerenter)="onPointerEnter()"
      (pointerleave)="onPointerLeave()"
      (focusin)="onFocusIn()"
      (focusout)="onFocusOut($event)">
      <div class="navbar-inner" [style.max-width]="maxWidth()">
        <div class="navbar-brand-slot">
          <ng-content select="[navbarBrand]" />
          @if (brand(); as brandConfig) {
            <a
              class="brand"
              [routerLink]="brandConfig.route ?? '/'"
              [attr.aria-label]="brandConfig.ariaLabel ?? brandConfig.shortName">
              @if (brandConfig.logoUrl) {
                <img
                  class="brand-logo"
                  [src]="brandConfig.logoUrl"
                  [alt]="brandConfig.logoAlt ?? brandConfig.fullName ?? brandConfig.shortName"
                  width="42"
                  height="50"
                  decoding="async" />
              }
              <span class="brand-names">
                <strong class="brand-short font-heading">{{ brandConfig.shortName }}</strong>
                @if (brandConfig.fullName) {
                  <span class="brand-full">{{ brandConfig.fullName }}</span>
                }
              </span>
            </a>
          }
        </div>

        <div class="navbar-center">
          @if (items().length > 0) {
            <nav class="nav-links" [attr.aria-label]="navAriaLabel()">
              @for (item of items(); track item.id) {
                <ng-container
                  [ngTemplateOutlet]="navItemTpl"
                  [ngTemplateOutletContext]="{ $implicit: item, mobile: false }" />
              }
            </nav>
          }

          <ng-content select="[navbarCenter]" />
        </div>

        <div class="nav-actions">
          <ng-content select="[navbarActions]" />

          @if (theme(); as currentTheme) {
            <button
              type="button"
              class="icon-btn"
              (click)="themeToggle.emit()"
              [attr.aria-label]="currentTheme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'"
              [attr.title]="currentTheme === 'light' ? 'Modo oscuro' : 'Modo claro'">
              @if (currentTheme === 'light') {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
                </svg>
              } @else {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
                </svg>
              }
            </button>
          }

          @if (items().length > 0) {
            <button
              type="button"
              class="icon-btn menu-toggle"
              [attr.aria-expanded]="mobileMenuOpen()"
              aria-controls="top-navbar-mobile-panel"
              [attr.aria-label]="mobileMenuOpen() ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'"
              (click)="toggleMobileMenu()">
              @if (mobileMenuOpen()) {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              } @else {
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              }
            </button>
          }
        </div>
      </div>

      @if (mobileMenuOpen() && items().length > 0) {
        <div id="top-navbar-mobile-panel" class="mobile-panel">
          <nav class="mobile-nav-list" [attr.aria-label]="navAriaLabel()">
            @for (item of items(); track item.id) {
              <ng-container
                [ngTemplateOutlet]="navItemTpl"
                [ngTemplateOutletContext]="{ $implicit: item, mobile: true }" />
            }
          </nav>

          <div class="mobile-footer">
            <ng-content select="[navbarMobileFooter]" />
          </div>
        </div>
      }

      @if (showProgress()) {
        <div class="scroll-progress-track" aria-hidden="true">
          <div class="scroll-progress-fill" [style.transform]="'scaleX(' + scrollProgress() + ')'"></div>
        </div>
      }
    </header>

    <ng-template #navItemTpl let-item let-mobile="mobile">
      @switch (item.kind) {
        @case ('route') {
          <a
            class="nav-item"
            [class.mobile-nav-item]="mobile"
            [routerLink]="item.route"
            [fragment]="item.fragment"
            routerLinkActive="is-active"
            [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
            [class.is-active]="item.active"
            [class.is-emphasized]="item.emphasized || item.indicator === 'live'"
            [class.is-disabled]="item.disabled"
            [attr.aria-label]="item.ariaLabel ?? null"
            [attr.aria-disabled]="item.disabled ? 'true' : null"
            (click)="onItemClick(item, $event, mobile)">
            <ng-container [ngTemplateOutlet]="navItemContentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
          </a>
        }
        @case ('anchor') {
          <a
            class="nav-item"
            [class.mobile-nav-item]="mobile"
            [href]="item.href"
            [class.is-active]="item.active"
            [class.is-emphasized]="item.emphasized || item.indicator === 'live'"
            [class.is-disabled]="item.disabled"
            [attr.aria-label]="item.ariaLabel ?? null"
            [attr.aria-disabled]="item.disabled ? 'true' : null"
            (click)="onItemClick(item, $event, mobile)">
            <ng-container [ngTemplateOutlet]="navItemContentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
          </a>
        }
        @case ('external') {
          <a
            class="nav-item"
            [class.mobile-nav-item]="mobile"
            [href]="item.href"
            target="_blank"
            rel="noopener noreferrer"
            [class.is-active]="item.active"
            [class.is-emphasized]="item.emphasized || item.indicator === 'live'"
            [class.is-disabled]="item.disabled"
            [attr.aria-label]="item.ariaLabel ?? null"
            [attr.aria-disabled]="item.disabled ? 'true' : null"
            (click)="onItemClick(item, $event, mobile)">
            <ng-container [ngTemplateOutlet]="navItemContentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
          </a>
        }
        @case ('action') {
          <button
            type="button"
            class="nav-item"
            [class.mobile-nav-item]="mobile"
            [class.is-active]="item.active"
            [class.is-emphasized]="item.emphasized || item.indicator === 'live'"
            [disabled]="item.disabled ?? false"
            [attr.aria-label]="item.ariaLabel ?? null"
            (click)="onItemClick(item, $event, mobile)">
            <ng-container [ngTemplateOutlet]="navItemContentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
          </button>
        }
      }
    </ng-template>

    <ng-template #navItemContentTpl let-item>
      <span class="mobile-item-label">
        @if (item.indicator && item.indicator !== 'none') {
          <span
            class="nav-indicator"
            [class.is-live]="item.indicator === 'live'"
            [class.is-dot]="item.indicator === 'dot'"
            aria-hidden="true"></span>
        }
        <span>{{ item.label }}</span>
      </span>
      @if (item.badge) {
        <span class="nav-badge">{{ item.badge }}</span>
      }
    </ng-template>
  `
})
export class TopNavbarComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly brand = input<NavbarBrand | null>(null);
  readonly items = input<readonly NavbarItem[]>([]);
  readonly behavior = input<NavbarBehavior>('smart-hide');
  readonly variant = input<NavbarVariant>('surface');
  readonly theme = input<NavbarTheme | null>(null);
  readonly compactOnScroll = input(false);
  readonly showProgress = input(false);
  readonly revealOnTopHover = input(true);
  readonly hideThreshold = input(96);
  readonly scrollDelta = input(14);
  readonly maxWidth = input<string | null>(null);
  readonly scrollContainer = input<HTMLElement | null>(null);
  readonly ariaLabel = input('Barra de navegación');
  readonly navAriaLabel = input('Navegación principal');

  readonly itemSelected = output<NavbarItem>();
  readonly themeToggle = output<void>();
  readonly hiddenChange = output<boolean>();
  readonly mobileMenuChange = output<boolean>();

  private readonly scrollHidden = signal(false);
  private readonly pointerInside = signal(false);
  private readonly focusInside = signal(false);

  protected readonly isScrolled = signal(false);
  protected readonly scrollProgress = signal(0);
  protected readonly mobileMenuOpen = signal(false);

  protected readonly isHidden = computed(
    () =>
      this.behavior() === 'smart-hide' &&
      this.scrollHidden() &&
      !this.pointerInside() &&
      !this.focusInside() &&
      !this.mobileMenuOpen()
  );

  constructor() {
    effect(() => {
      this.hiddenChange.emit(this.isHidden());
    });

    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      const onResize = (): void => {
        if (this.mobileMenuOpen() && window.innerWidth > 1024) {
          this.setMobileMenu(false);
        }
      };

      window.addEventListener('resize', onResize, { passive: true });

      const currentBehavior = this.behavior();
      const container = this.scrollContainer();
      const needsScrollTracking =
        currentBehavior === 'smart-hide' ||
        this.compactOnScroll() ||
        this.showProgress() ||
        this.variant() === 'transparent';

      if (!needsScrollTracking) {
        this.scrollHidden.set(false);
        this.isScrolled.set(false);
        this.scrollProgress.set(0);
        onCleanup(() => window.removeEventListener('resize', onResize));
        return;
      }

      const target: EventTarget = container ?? window;
      let lastY = this.readScrollY(container);
      let directionDelta = 0;
      let lastDirection: 'up' | 'down' | null = null;
      let rafId: number | null = null;

      const evaluateScroll = (): void => {
        rafId = null;
        const currentY = Math.max(0, this.readScrollY(container));
        const threshold = this.hideThreshold();
        const deltaThreshold = this.scrollDelta();

        if (!this.isScrolled() && currentY >= 48) {
          this.isScrolled.set(true);
        } else if (this.isScrolled() && currentY <= 16) {
          this.isScrolled.set(false);
        }

        if (this.showProgress()) {
          this.scrollProgress.set(this.readProgress(container, currentY));
        }

        if (currentBehavior === 'smart-hide') {
          if (currentY <= threshold) {
            this.scrollHidden.set(false);
            directionDelta = 0;
            lastDirection = null;
          } else {
            const diff = currentY - lastY;
            if (diff !== 0) {
              const direction: 'up' | 'down' = diff > 0 ? 'down' : 'up';
              if (direction !== lastDirection) {
                directionDelta = 0;
                lastDirection = direction;
              }
              directionDelta += Math.abs(diff);

              if (directionDelta >= deltaThreshold) {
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
        window.removeEventListener('resize', onResize);
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
        }
      });
    });
  }

  protected onItemClick(item: NavbarItem, event: Event, closeMobile = false): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }

    this.itemSelected.emit(item);
    if (closeMobile) {
      this.setMobileMenu(false);
    }
  }

  protected toggleMobileMenu(): void {
    this.setMobileMenu(!this.mobileMenuOpen());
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
    if (this.mobileMenuOpen()) {
      this.setMobileMenu(false);
    }
  }

  private setMobileMenu(open: boolean): void {
    this.mobileMenuOpen.set(open);
    this.mobileMenuChange.emit(open);
  }

  private readScrollY(container: HTMLElement | null): number {
    if (container) {
      return container.scrollTop;
    }
    return window.scrollY || document.documentElement.scrollTop || 0;
  }

  private readProgress(container: HTMLElement | null, currentY: number): number {
    const scrollHeight = container
      ? container.scrollHeight - container.clientHeight
      : document.documentElement.scrollHeight - window.innerHeight;

    if (scrollHeight <= 0) {
      return 0;
    }

    return Math.min(1, Math.max(0, currentY / scrollHeight));
  }
}
