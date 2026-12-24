export type NavbarBehavior = 'sticky' | 'smart-hide' | 'fixed' | 'static';
export type NavbarVariant = 'surface' | 'glass' | 'transparent' | 'solid-dark';
export type NavbarSize = 'sm' | 'md' | 'lg';
export type NavbarAlignment = 'between' | 'center' | 'start';
export type NavbarBreakpoint = 'md' | 'lg' | 'xl';
export type NavbarTheme = 'light' | 'dark';
export type NavbarIndicator = 'none' | 'live' | 'dot';
export type NavbarActionVariant = 'primary' | 'secondary' | 'gold' | 'outline-light' | 'ghost';
export type NavbarAnnouncementTone = 'navy' | 'gold' | 'sky' | 'live';

export type NavbarIconName =
  | 'home'
  | 'live'
  | 'calendar'
  | 'book'
  | 'users'
  | 'map-pin'
  | 'external'
  | 'settings'
  | 'shield'
  | 'logout'
  | 'user'
  | 'search'
  | 'menu'
  | 'sparkles'
  | 'bell'
  | 'chevron-down'
  | 'grid'
  | 'arrow-right';

export interface NavbarBrand {
  readonly shortName?: string;
  readonly fullName?: string;
  readonly tagline?: string;
  readonly logoUrl?: string;
  readonly logoLightUrl?: string;
  readonly logoDarkUrl?: string;
  readonly logoAlt?: string;
  readonly route?: string | readonly string[];
  readonly ariaLabel?: string;
}

interface NavbarItemBase {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly icon?: NavbarIconName;
  readonly indicator?: NavbarIndicator;
  readonly badge?: string;
  readonly emphasized?: boolean;
  readonly active?: boolean;
  readonly disabled?: boolean;
  readonly ariaLabel?: string;
}

export interface NavbarRouteItem extends NavbarItemBase {
  readonly kind: 'route';
  readonly route: string | readonly string[];
  readonly exact?: boolean;
  readonly fragment?: string;
  readonly queryParams?: Readonly<Record<string, string | number | boolean>>;
}

export interface NavbarAnchorItem extends NavbarItemBase {
  readonly kind: 'anchor';
  readonly href: string;
}

export interface NavbarExternalItem extends NavbarItemBase {
  readonly kind: 'external';
  readonly href: string;
}

export interface NavbarActionItem extends NavbarItemBase {
  readonly kind: 'action';
}

export type NavbarLeafItem =
  | NavbarRouteItem
  | NavbarAnchorItem
  | NavbarExternalItem
  | NavbarActionItem;

export interface NavbarGroupItem extends NavbarItemBase {
  readonly kind: 'group';
  readonly children: readonly NavbarLeafItem[];
}

export type NavbarItem = NavbarLeafItem | NavbarGroupItem;

export interface NavbarActionButton {
  readonly id: string;
  readonly label: string;
  readonly kind: 'route' | 'external' | 'action';
  readonly route?: string | readonly string[];
  readonly href?: string;
  readonly variant?: NavbarActionVariant;
  readonly icon?: NavbarIconName;
  readonly disabled?: boolean;
  readonly ariaLabel?: string;
  readonly showInMobile?: boolean;
}

export interface NavbarAnnouncement {
  readonly id: string;
  readonly message: string;
  readonly badge?: string;
  readonly tone?: NavbarAnnouncementTone;
  readonly actionLabel?: string;
  readonly actionRoute?: string | readonly string[];
  readonly actionHref?: string;
  readonly dismissible?: boolean;
}

export interface NavbarUser {
  readonly name: string;
  readonly subtitle?: string;
  readonly avatarUrl?: string;
  readonly initials?: string;
  readonly badge?: string;
}

export interface NavbarUserMenuItem {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly icon?: NavbarIconName;
  readonly kind: 'route' | 'action';
  readonly route?: string | readonly string[];
  readonly danger?: boolean;
  readonly dividerBefore?: boolean;
  readonly disabled?: boolean;
}

export interface NavbarSearchConfig {
  readonly placeholder?: string;
  readonly ariaLabel?: string;
  readonly expandable?: boolean;
  readonly initialValue?: string;
}
