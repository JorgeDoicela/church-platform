import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { TopNavbarComponent } from './top-navbar.component';
import {
  NavbarActionButton,
  NavbarAnnouncement,
  NavbarItem,
  NavbarLeafItem,
  NavbarUserMenuItem
} from './top-navbar.models';
import { IBSS_NAVBAR_BRAND, PUBLIC_USER_MENU_ITEMS, toNavbarUser } from './top-navbar.presets';

describe('TopNavbarComponent', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      imports: [TopNavbarComponent],
      providers: [provideRouter([])]
    });
    return TestBed.createComponent(TopNavbarComponent);
  };

  it('mantiene altura estable sin contraerse por defecto (compactOnScroll = false)', () => {
    const fixture = setup();
    fixture.componentRef.setInput('brand', IBSS_NAVBAR_BRAND);
    fixture.detectChanges();

    const header = fixture.nativeElement.querySelector('header.navbar') as HTMLElement;
    const logoImg = fixture.nativeElement.querySelector('img.brand-logo') as HTMLImageElement | null;
    expect(header).toBeTruthy();
    expect(header.classList.contains('is-compact')).toBe(false);
    expect(header.classList.contains('size-md')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Iglesia Bautista Soberano Señor');
    expect(logoImg?.getAttribute('alt')).toContain('IBSS');
  });

  it('abre y cierra un grupo dropdown y emite itemSelected al elegir un subítem', () => {
    const fixture = setup();
    const items: readonly NavbarItem[] = [
      {
        id: 'ministerios',
        kind: 'group',
        label: 'Ministerios',
        children: [
          { id: 'comunicaciones', kind: 'action', label: 'Comunicaciones', description: 'Audio y video' },
          { id: 'jovenes', kind: 'action', label: 'Jóvenes' }
        ]
      }
    ];
    const selected: NavbarLeafItem[] = [];
    fixture.componentInstance.itemSelected.subscribe((item) => selected.push(item));
    fixture.componentRef.setInput('items', items);
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('button.nav-item') as HTMLButtonElement;
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    trigger.click();
    fixture.detectChanges();

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const menuItems = fixture.nativeElement.querySelectorAll('.dropdown-item') as NodeListOf<HTMLButtonElement>;
    expect(menuItems.length).toBe(2);

    menuItems[0].click();
    fixture.detectChanges();

    expect(selected.length).toBe(1);
    expect(selected[0].id).toBe('comunicaciones');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('muestra y descarta la barra de anuncios emitiendo announcementDismissed', () => {
    const fixture = setup();
    const banner: NavbarAnnouncement = {
      id: 'culto-domingo',
      badge: 'En vivo',
      message: 'Culto dominical en directo',
      tone: 'live',
      actionLabel: 'Ver ahora',
      actionRoute: '/envivo',
      dismissible: true
    };
    const dismissed: string[] = [];
    fixture.componentInstance.announcementDismissed.subscribe((id) => dismissed.push(id));
    fixture.componentRef.setInput('announcement', banner);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.announcement-bar')).toBeTruthy();

    const closeBtn = fixture.nativeElement.querySelector('.announcement-close') as HTMLButtonElement;
    closeBtn.click();
    fixture.detectChanges();

    expect(dismissed).toEqual(['culto-domingo']);
    expect(fixture.nativeElement.querySelector('.announcement-bar')).toBeNull();
  });

  it('renderiza el menú de usuario con iniciales automáticas y emite userMenuSelected', () => {
    const fixture = setup();
    const user = toNavbarUser({ fullName: 'Jorge Doicela', email: 'jorge@ibss.church' });
    const chosen: NavbarUserMenuItem[] = [];
    fixture.componentInstance.userMenuSelected.subscribe((item) => chosen.push(item));
    fixture.componentRef.setInput('user', user);
    fixture.componentRef.setInput('userMenuItems', PUBLIC_USER_MENU_ITEMS);
    fixture.detectChanges();

    const avatar = fixture.nativeElement.querySelector('.user-avatar') as HTMLElement;
    expect(avatar.textContent?.trim()).toBe('JD');

    const trigger = fixture.nativeElement.querySelector('.user-trigger') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const logoutBtn = fixture.nativeElement.querySelector('.menu-item.is-danger') as HTMLButtonElement;
    expect(logoutBtn).toBeTruthy();
    logoutBtn.click();
    fixture.detectChanges();

    expect(chosen.length).toBe(1);
    expect(chosen[0].id).toBe('logout');
  });

  it('emite eventos de búsqueda y soporta acciones declarativas en desktop y móvil', () => {
    const fixture = setup();
    const actions: readonly NavbarActionButton[] = [
      { id: 'login', kind: 'action', label: 'Ingresar', variant: 'primary' }
    ];
    const queries: string[] = [];
    const submitted: string[] = [];
    const clickedActions: string[] = [];

    fixture.componentInstance.searchChange.subscribe((q) => queries.push(q));
    fixture.componentInstance.searchSubmit.subscribe((q) => submitted.push(q));
    fixture.componentInstance.actionSelected.subscribe((a) => clickedActions.push(a.id));

    fixture.componentRef.setInput('actions', actions);
    fixture.componentRef.setInput('search', { placeholder: 'Buscar sermones...', expandable: false });
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('.search-input') as HTMLInputElement;
    input.value = 'gracia';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form.search-shell') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(queries).toEqual(['gracia']);
    expect(submitted).toEqual(['gracia']);

    const menuToggle = fixture.nativeElement.querySelector('.menu-toggle') as HTMLButtonElement;
    menuToggle.click();
    fixture.detectChanges();

    const mobileActionBtn = fixture.nativeElement.querySelector('.mobile-action-btn') as HTMLButtonElement;
    expect(mobileActionBtn).toBeTruthy();
    mobileActionBtn.click();
    fixture.detectChanges();

    expect(clickedActions).toEqual(['login']);
  });

  it('emite sidebarToggle y themeToggle correctamente', () => {
    const fixture = setup();
    let sidebarClicks = 0;
    let themeClicks = 0;

    fixture.componentInstance.sidebarToggle.subscribe(() => sidebarClicks++);
    fixture.componentInstance.themeToggle.subscribe(() => themeClicks++);
    fixture.componentRef.setInput('showSidebarToggle', true);
    fixture.componentRef.setInput('theme', 'light');
    fixture.detectChanges();

    const sidebarBtn = fixture.nativeElement.querySelector('.sidebar-toggle') as HTMLButtonElement;
    const themeBtn = fixture.nativeElement.querySelector('.theme-toggle-btn') as HTMLButtonElement;

    sidebarBtn.click();
    themeBtn.click();

    expect(sidebarClicks).toBe(1);
    expect(themeClicks).toBe(1);
  });

  it('oculta y revela inteligentemente en modo smart-hide sin encoger el navbar', () => {
    const fixture = setup();
    const container = document.createElement('div');
    Object.defineProperty(container, 'scrollHeight', { value: 2400, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 800, configurable: true });
    container.scrollTop = 0;

    const originalRaf = window.requestAnimationFrame;
    const flushScroll = (scrollTop: number): void => {
      const pending: FrameRequestCallback[] = [];
      window.requestAnimationFrame = (cb: FrameRequestCallback) => {
        pending.push(cb);
        return pending.length;
      };
      try {
        container.scrollTop = scrollTop;
        container.dispatchEvent(new Event('scroll'));
        while (pending.length > 0) {
          pending.shift()?.(16);
        }
      } finally {
        window.requestAnimationFrame = originalRaf;
      }
      fixture.detectChanges();
    };

    fixture.componentRef.setInput('behavior', 'smart-hide');
    fixture.componentRef.setInput('scrollContainer', container);
    fixture.componentRef.setInput('hideThreshold', 120);
    fixture.componentRef.setInput('scrollDelta', 24);
    fixture.componentRef.setInput('revealDelta', 12);
    fixture.detectChanges();

    const shell = fixture.nativeElement.querySelector('.navbar-shell') as HTMLElement;
    const header = fixture.nativeElement.querySelector('header.navbar') as HTMLElement;
    expect(shell.classList.contains('is-hidden')).toBe(false);
    expect(header.classList.contains('is-compact')).toBe(false);

    flushScroll(200);
    expect(shell.classList.contains('is-hidden')).toBe(true);
    expect(header.classList.contains('is-compact')).toBe(false);

    flushScroll(180);
    expect(shell.classList.contains('is-hidden')).toBe(false);
  });
});
