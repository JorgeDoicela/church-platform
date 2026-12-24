import { NavbarBrand, NavbarUser, NavbarUserMenuItem } from './top-navbar.models';

export const IBSS_NAVBAR_BRAND: NavbarBrand = {
  fullName: 'Iglesia Bautista Soberano Señor',
  logoUrl: '/images/brand/logo.webp',
  logoLightUrl: '/images/brand/logo.webp',
  logoDarkUrl: '/images/brand/logo-blanco.webp',
  logoAlt: 'Logo oficial Iglesia Bautista Soberano Señor (IBSS)',
  route: '/',
  ariaLabel: 'Inicio'
};

export const PUBLIC_USER_MENU_ITEMS: readonly NavbarUserMenuItem[] = [
  {
    id: 'communications',
    kind: 'route',
    label: 'Portal Ministerios',
    description: 'Comunicaciones y recursos',
    icon: 'grid',
    route: '/communications'
  },
  {
    id: 'broadcasting',
    kind: 'route',
    label: 'Transmisiones en Vivo',
    description: 'Gestión de lives y analítica',
    icon: 'live',
    route: '/broadcasting'
  },
  {
    id: 'security',
    kind: 'route',
    label: 'Seguridad y acceso',
    icon: 'shield',
    route: '/security'
  },
  {
    id: 'logout',
    kind: 'action',
    label: 'Cerrar sesión',
    icon: 'logout',
    danger: true,
    dividerBefore: true
  }
];

export function toNavbarUser(
  user: { readonly fullName: string; readonly email: string } | null
): NavbarUser | null {
  if (!user) {
    return null;
  }
  return {
    name: user.fullName,
    subtitle: user.email
  };
}
