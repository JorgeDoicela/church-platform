export type NavbarBehavior = 'smart-hide' | 'sticky' | 'static';
export type NavbarVariant = 'surface' | 'transparent' | 'solid-dark';
export type NavbarTheme = 'light' | 'dark';
export type NavbarIndicator = 'none' | 'live' | 'dot';

export interface NavbarBrand {
  readonly shortName: string;
  readonly fullName?: string;
  readonly logoUrl?: string;
  readonly logoAlt?: string;
  readonly route?: string | readonly string[];
  readonly ariaLabel?: string;
}

interface NavbarItemBase {
  readonly id: string;
  readonly label: string;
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

export type NavbarItem =
  | NavbarRouteItem
  | NavbarAnchorItem
  | NavbarExternalItem
  | NavbarActionItem;
