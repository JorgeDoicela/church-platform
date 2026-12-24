import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeMode, ThemeService } from '../../../core/services/theme.service';
import { ForgotPasswordPageComponent } from './forgot-password.page';

describe('ForgotPasswordPageComponent', () => {
  const setup = (prefilledEmail?: string) => {
    const themeSignal = signal<ThemeMode>('light');
    const authServiceMock = {
      requestPasswordReset: vi.fn().mockReturnValue(
        of({ message: 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.' })
      )
    };
    const themeServiceMock = {
      theme: themeSignal.asReadonly(),
      toggle: vi.fn(() => themeSignal.update((mode) => (mode === 'light' ? 'dark' : 'light')))
    };

    TestBed.configureTestingModule({
      imports: [ForgotPasswordPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: ThemeService, useValue: themeServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(prefilledEmail ? { email: prefilledEmail } : {})
            }
          }
        }
      ]
    });

    const fixture = TestBed.createComponent(ForgotPasswordPageComponent);
    fixture.detectChanges();
    return { fixture, authServiceMock };
  };

  it('precarga el correo desde queryParams y envía la solicitud mostrando confirmación', () => {
    const { fixture, authServiceMock } = setup('lider@ibss.org');
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector<HTMLInputElement>('#forgot-email')?.value).toBe('lider@ibss.org');

    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.requestPasswordReset).toHaveBeenCalledWith({ email: 'lider@ibss.org' });
    expect(host.textContent).toContain('Revisa tu correo electrónico');
  });

  it('muestra error de validación cuando el correo está vacío o es inválido', () => {
    const { fixture, authServiceMock } = setup();
    const host = fixture.nativeElement as HTMLElement;

    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(host.querySelector('#forgot-email-error')?.textContent).toContain('Ingresa un correo electrónico válido');
    expect(authServiceMock.requestPasswordReset).not.toHaveBeenCalled();
  });

  it('muestra el mensaje de error si el backend falla', () => {
    const { fixture, authServiceMock } = setup('lider@ibss.org');
    authServiceMock.requestPasswordReset.mockReturnValueOnce(
      throwError(() => ({ detail: 'Servicio SMTP no disponible.' }))
    );

    const host = fixture.nativeElement as HTMLElement;
    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(host.textContent).toContain('Servicio SMTP no disponible.');
  });
});
