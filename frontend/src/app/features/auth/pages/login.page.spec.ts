import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { WebAuthnService } from '../../../core/auth/webauthn.service';
import { ThemeMode, ThemeService } from '../../../core/services/theme.service';
import { LoginPageComponent } from './login.page';

describe('LoginPageComponent', () => {
  const setup = (options?: { initialTheme?: ThemeMode; passkeySupported?: boolean }) => {
    const themeSignal = signal<ThemeMode>(options?.initialTheme ?? 'light');
    const authServiceMock = {
      login: vi.fn().mockReturnValue(of({ accessToken: 'token', user: { id: '1' } }))
    };
    const webAuthnServiceMock = {
      isSupported: vi.fn().mockReturnValue(options?.passkeySupported ?? true),
      isConditionalMediationAvailable: vi.fn().mockResolvedValue(false),
      loginWithPasskey: vi.fn().mockResolvedValue(undefined),
      extractErrorMessage: vi.fn((_err: unknown, fallback: string) => fallback)
    };
    const themeServiceMock = {
      theme: themeSignal.asReadonly(),
      toggle: vi.fn(() => themeSignal.update((mode) => (mode === 'light' ? 'dark' : 'light')))
    };

    TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: WebAuthnService, useValue: webAuthnServiceMock },
        { provide: ThemeService, useValue: themeServiceMock }
      ]
    });

    const fixture = TestBed.createComponent(LoginPageComponent);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    return { fixture, authServiceMock, webAuthnServiceMock, themeServiceMock, navigateSpy };
  };

  it('muestra correo y contraseña directamente y adapta el logo al tema claro u oscuro', () => {
    const { fixture } = setup({ initialTheme: 'light' });
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('#login-heading')?.textContent?.trim()).toBe('Inicia sesión');
    expect(host.querySelector('#email')).toBeTruthy();
    expect(host.querySelector('#password')).toBeTruthy();
    expect(host.querySelector<HTMLImageElement>('.brand-logo')?.getAttribute('src')).toBe('/images/brand/logo.webp');

    const themeBtn = host.querySelector<HTMLButtonElement>('.footer-theme-btn');
    themeBtn?.click();
    fixture.detectChanges();

    expect(host.querySelector<HTMLImageElement>('.brand-logo')?.getAttribute('src')).toBe(
      '/images/brand/logo-blanco.webp'
    );
  });

  it('valida correo y contraseña al enviar el formulario vacío', () => {
    const { fixture, authServiceMock } = setup();
    const host = fixture.nativeElement as HTMLElement;

    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(host.querySelector('#email-error')?.textContent).toContain('Ingresa tu correo electrónico o nombre de usuario');
    expect(host.querySelector('#password-error')?.textContent).toContain('Ingresa tu contraseña para continuar');
    expect(authServiceMock.login).not.toHaveBeenCalled();
  });

  it('permite mostrar la contraseña con el botón de ojo, ingresar por usuario y navegar al panel', () => {
    const { fixture, authServiceMock, navigateSpy } = setup();
    const host = fixture.nativeElement as HTMLElement;

    const emailInput = host.querySelector<HTMLInputElement>('#email')!;
    emailInput.value = 'lider_ibss';
    emailInput.dispatchEvent(new Event('input'));

    const passwordInput = host.querySelector<HTMLInputElement>('#password')!;
    expect(passwordInput.type).toBe('password');

    const eyeBtn = host.querySelector<HTMLButtonElement>('.floating-eye-btn')!;
    eyeBtn.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('text');

    passwordInput.value = 'ClaveSegura123!';
    passwordInput.dispatchEvent(new Event('input'));
    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.login).toHaveBeenCalledWith({
      email: 'lider_ibss',
      password: 'ClaveSegura123!'
    });
    expect(navigateSpy).toHaveBeenCalledWith(['/communications']);
  });

  it('muestra error descriptivo cuando el backend rechaza las credenciales', () => {
    const { fixture, authServiceMock } = setup();
    authServiceMock.login.mockReturnValueOnce(
      throwError(() => ({ detail: 'Credenciales inválidas.' }))
    );

    const host = fixture.nativeElement as HTMLElement;
    const emailInput = host.querySelector<HTMLInputElement>('#email')!;
    emailInput.value = 'lider@ibss.org';
    emailInput.dispatchEvent(new Event('input'));

    const passwordInput = host.querySelector<HTMLInputElement>('#password')!;
    passwordInput.value = 'incorrecta';
    passwordInput.dispatchEvent(new Event('input'));
    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(host.textContent).toContain('Credenciales inválidas.');
  });
});
