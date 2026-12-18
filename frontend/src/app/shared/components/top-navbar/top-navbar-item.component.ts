import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TopNavbarIconComponent } from './top-navbar.icons';
import { NavbarAnchorItem, NavbarGroupItem, NavbarItem, NavbarLeafItem } from './top-navbar.models';

@Component({
  selector: 'app-top-navbar-item',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgTemplateOutlet, TopNavbarIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './top-navbar-item.component.scss',
  host: {
    '[class.is-mobile-host]': 'mobile()'
  },
  template: `
    @if (item().kind === 'group') {
      @let group = asGroup(item());
      <button
        type="button"
        class="nav-item"
        [class.mobile-nav-item]="mobile()"
        [class.is-open]="isGroupOpen()"
        [class.is-active]="group.active || hasActiveChild()"
        [class.is-emphasized]="group.emphasized || group.indicator === 'live'"
        [disabled]="group.disabled ?? false"
        [attr.aria-expanded]="isGroupOpen()"
        [attr.aria-haspopup]="mobile() ? null : 'menu'"
        [attr.aria-controls]="'nb-group-' + group.id"
        [attr.aria-label]="group.ariaLabel ?? null"
        (click)="onGroupTriggerClick(group)">
        <span class="nav-item-label">
          @if (group.indicator && group.indicator !== 'none') {
            <span
              class="nav-indicator"
              [class.is-live]="group.indicator === 'live'"
              [class.is-dot]="group.indicator === 'dot'"
              aria-hidden="true"></span>
          }
          @if (group.icon) {
            <app-top-navbar-icon class="nav-icon" [name]="group.icon" />
          }
          <span>{{ group.label }}</span>
        </span>
        @if (group.badge) {
          <span class="nav-badge">{{ group.badge }}</span>
        }
        <app-top-navbar-icon
          class="nav-chevron"
          [class.is-rotated]="isGroupOpen()"
          name="chevron-down" />
      </button>

      @if (isGroupOpen()) {
        @if (mobile()) {
          <div [id]="'nb-group-' + group.id" class="mobile-group-children">
            @for (child of group.children; track child.id) {
              <ng-container
                [ngTemplateOutlet]="subItemTpl"
                [ngTemplateOutletContext]="{ $implicit: child, isMobileSub: true }" />
            }
          </div>
        } @else {
          <div [id]="'nb-group-' + group.id" class="dropdown-panel" role="menu">
            @for (child of group.children; track child.id) {
              <ng-container
                [ngTemplateOutlet]="subItemTpl"
                [ngTemplateOutletContext]="{ $implicit: child, isMobileSub: false }" />
            }
          </div>
        }
      }
    } @else {
      @let leaf = asLeaf(item());
      <ng-container
        [ngTemplateOutlet]="leafItemTpl"
        [ngTemplateOutletContext]="{ $implicit: leaf }" />
    }

    <ng-template #leafItemTpl let-leaf>
      @switch (leaf.kind) {
        @case ('route') {
          <a
            class="nav-item"
            [class.mobile-nav-item]="mobile()"
            [routerLink]="leaf.route"
            [fragment]="leaf.fragment"
            [queryParams]="leaf.queryParams ?? null"
            routerLinkActive="is-active"
            [routerLinkActiveOptions]="{ exact: leaf.exact ?? false }"
            [class.is-active]="leaf.active"
            [class.is-emphasized]="leaf.emphasized || leaf.indicator === 'live'"
            [class.is-disabled]="leaf.disabled"
            [attr.aria-label]="leaf.ariaLabel ?? null"
            [attr.aria-disabled]="leaf.disabled ? 'true' : null"
            (click)="onLeafClick(leaf, $event)">
            <ng-container [ngTemplateOutlet]="leafContentTpl" [ngTemplateOutletContext]="{ $implicit: leaf }" />
          </a>
        }
        @case ('anchor') {
          <a
            class="nav-item"
            [class.mobile-nav-item]="mobile()"
            [href]="leaf.href"
            [class.is-active]="isAnchorActive(leaf)"
            [class.is-emphasized]="leaf.emphasized || leaf.indicator === 'live'"
            [class.is-disabled]="leaf.disabled"
            [attr.aria-current]="isAnchorActive(leaf) ? 'location' : null"
            [attr.aria-label]="leaf.ariaLabel ?? null"
            [attr.aria-disabled]="leaf.disabled ? 'true' : null"
            (click)="onAnchorClick(leaf, $event)">
            <ng-container [ngTemplateOutlet]="leafContentTpl" [ngTemplateOutletContext]="{ $implicit: leaf }" />
          </a>
        }
        @case ('external') {
          <a
            class="nav-item"
            [class.mobile-nav-item]="mobile()"
            [href]="leaf.href"
            target="_blank"
            rel="noopener noreferrer"
            [class.is-active]="leaf.active"
            [class.is-emphasized]="leaf.emphasized || leaf.indicator === 'live'"
            [class.is-disabled]="leaf.disabled"
            [attr.aria-label]="leaf.ariaLabel ?? null"
            [attr.aria-disabled]="leaf.disabled ? 'true' : null"
            (click)="onLeafClick(leaf, $event)">
            <ng-container [ngTemplateOutlet]="leafContentTpl" [ngTemplateOutletContext]="{ $implicit: leaf }" />
            <app-top-navbar-icon class="nav-ext-icon" name="external" />
          </a>
        }
        @case ('action') {
          <button
            type="button"
            class="nav-item"
            [class.mobile-nav-item]="mobile()"
            [class.is-active]="leaf.active"
            [class.is-emphasized]="leaf.emphasized || leaf.indicator === 'live'"
            [disabled]="leaf.disabled ?? false"
            [attr.aria-label]="leaf.ariaLabel ?? null"
            (click)="onLeafClick(leaf, $event)">
            <ng-container [ngTemplateOutlet]="leafContentTpl" [ngTemplateOutletContext]="{ $implicit: leaf }" />
          </button>
        }
      }
    </ng-template>

    <ng-template #leafContentTpl let-leaf>
      <span class="nav-item-label">
        @if (leaf.indicator && leaf.indicator !== 'none') {
          <span
            class="nav-indicator"
            [class.is-live]="leaf.indicator === 'live'"
            [class.is-dot]="leaf.indicator === 'dot'"
            aria-hidden="true"></span>
        }
        @if (leaf.icon) {
          <app-top-navbar-icon class="nav-icon" [name]="leaf.icon" />
        }
        <span>{{ leaf.label }}</span>
      </span>
      @if (leaf.badge) {
        <span class="nav-badge">{{ leaf.badge }}</span>
      }
    </ng-template>

    <ng-template #subItemTpl let-child let-isMobileSub="isMobileSub">
      @switch (child.kind) {
        @case ('route') {
          <a
            [class]="isMobileSub ? 'mobile-sub-item' : 'dropdown-item'"
            [routerLink]="child.route"
            [fragment]="child.fragment"
            [queryParams]="child.queryParams ?? null"
            routerLinkActive="is-active"
            [routerLinkActiveOptions]="{ exact: child.exact ?? false }"
            [class.is-active]="child.active"
            [class.is-disabled]="child.disabled"
            [attr.role]="isMobileSub ? null : 'menuitem'"
            [attr.aria-disabled]="child.disabled ? 'true' : null"
            (click)="onLeafClick(child, $event)">
            <ng-container [ngTemplateOutlet]="subItemContentTpl" [ngTemplateOutletContext]="{ $implicit: child, isMobileSub }" />
          </a>
        }
        @case ('anchor') {
          <a
            [class]="isMobileSub ? 'mobile-sub-item' : 'dropdown-item'"
            [href]="child.href"
            [class.is-active]="isAnchorActive(child)"
            [class.is-disabled]="child.disabled"
            [attr.role]="isMobileSub ? null : 'menuitem'"
            [attr.aria-disabled]="child.disabled ? 'true' : null"
            (click)="onAnchorClick(child, $event)">
            <ng-container [ngTemplateOutlet]="subItemContentTpl" [ngTemplateOutletContext]="{ $implicit: child, isMobileSub }" />
          </a>
        }
        @case ('external') {
          <a
            [class]="isMobileSub ? 'mobile-sub-item' : 'dropdown-item'"
            [href]="child.href"
            target="_blank"
            rel="noopener noreferrer"
            [class.is-active]="child.active"
            [class.is-disabled]="child.disabled"
            [attr.role]="isMobileSub ? null : 'menuitem'"
            [attr.aria-disabled]="child.disabled ? 'true' : null"
            (click)="onLeafClick(child, $event)">
            <ng-container [ngTemplateOutlet]="subItemContentTpl" [ngTemplateOutletContext]="{ $implicit: child, isMobileSub }" />
          </a>
        }
        @case ('action') {
          <button
            type="button"
            [class]="isMobileSub ? 'mobile-sub-item' : 'dropdown-item'"
            [class.is-active]="child.active"
            [disabled]="child.disabled ?? false"
            [attr.role]="isMobileSub ? null : 'menuitem'"
            (click)="onLeafClick(child, $event)">
            <ng-container [ngTemplateOutlet]="subItemContentTpl" [ngTemplateOutletContext]="{ $implicit: child, isMobileSub }" />
          </button>
        }
      }
    </ng-template>

    <ng-template #subItemContentTpl let-child let-isMobileSub="isMobileSub">
      @if (!isMobileSub && child.icon) {
        <app-top-navbar-icon class="dropdown-item-icon" [name]="child.icon" />
      }
      <span [class]="isMobileSub ? 'mobile-sub-copy' : 'dropdown-item-copy'">
        <span [class]="isMobileSub ? 'mobile-sub-label' : 'dropdown-item-title'">
          @if (isMobileSub && child.icon) {
            <app-top-navbar-icon class="nav-icon" [name]="child.icon" />
          }
          @if (child.indicator && child.indicator !== 'none') {
            <span
              class="nav-indicator"
              [class.is-live]="child.indicator === 'live'"
              [class.is-dot]="child.indicator === 'dot'"
              aria-hidden="true"></span>
          }
          <span>{{ child.label }}</span>
          @if (child.kind === 'external') {
            <app-top-navbar-icon class="nav-ext-icon" name="external" />
          }
        </span>
        @if (child.description) {
          <span [class]="isMobileSub ? 'mobile-sub-desc' : 'dropdown-item-desc'">{{ child.description }}</span>
        }
      </span>
      @if (child.badge) {
        <span class="nav-badge">{{ child.badge }}</span>
      }
    </ng-template>
  `
})
export class TopNavbarItemComponent {
  readonly item = input.required<NavbarItem>();
  readonly mobile = input(false);
  readonly openGroupId = input<string | null>(null);
  readonly activeAnchorId = input<string | null>(null);

  readonly groupToggle = output<string>();
  readonly itemSelected = output<NavbarLeafItem>();
  readonly anchorNavigate = output<{ item: NavbarAnchorItem; event: Event }>();

  protected readonly isGroupOpen = computed(
    () => this.item().kind === 'group' && this.openGroupId() === this.item().id
  );

  protected readonly hasActiveChild = computed(() => {
    const current = this.item();
    if (current.kind !== 'group') {
      return false;
    }
    return current.children.some((child) =>
      child.kind === 'anchor' ? this.isAnchorActive(child) : Boolean(child.active)
    );
  });

  protected asGroup(item: NavbarItem): NavbarGroupItem {
    return item as NavbarGroupItem;
  }

  protected asLeaf(item: NavbarItem): NavbarLeafItem {
    return item as NavbarLeafItem;
  }

  protected isAnchorActive(item: NavbarAnchorItem): boolean {
    if (item.active) {
      return true;
    }
    const activeId = this.activeAnchorId();
    if (!activeId || !item.href.startsWith('#')) {
      return false;
    }
    return item.href.slice(1) === activeId;
  }

  protected onGroupTriggerClick(group: NavbarGroupItem): void {
    if (group.disabled) {
      return;
    }
    this.groupToggle.emit(group.id);
  }

  protected onLeafClick(leaf: NavbarLeafItem, event: Event): void {
    if (leaf.disabled) {
      event.preventDefault();
      return;
    }
    this.itemSelected.emit(leaf);
  }

  protected onAnchorClick(anchor: NavbarAnchorItem, event: Event): void {
    if (anchor.disabled) {
      event.preventDefault();
      return;
    }
    this.anchorNavigate.emit({ item: anchor, event });
    this.itemSelected.emit(anchor);
  }
}
