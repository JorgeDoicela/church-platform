import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeMode, ThemeService } from '../../../core/services/theme.service';
import { ResetPasswordPageComponent } from './reset-password.page';

describe('ResetPasswordPageComponent', () => {
  const setup = (token?: string) => {
    const themeSignal = signal<ThemeMode>('light');
    const authServiceMock = {
      resetPassword: vi.fn().mockReturnValue(
        of({ message: 'Tu contraseña ha sido actualizada correctamente. Ya puedes iniciar sesión.' })
      )
    };
    const themeServiceMock = {
      theme: themeSignal.asReadonly(),
      toggle: vi.fn(() => themeSignal.update((mode) => (mode === 'light' ? 'dark' : 'light')))
    };

    TestBed.configureTestingModule({
      imports: [ResetPasswordPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: ThemeService, useValue: themeServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(token ? { token } : {})
            }
          }
        }
      ]
    });

    const fixture = TestBed.createComponent(ResetPasswordPageComponent);
    fixture.detectChanges();
    return { fixture, authServiceMock };
  };

  it('muestra estado de enlace inválido cuando falta el token en la URL', () => {
    const { fixture } = setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.textContent).toContain('Enlace de recuperación inválido');
    expect(host.querySelector('#new-password')).toBeNull();
  });

  it('valida coincidencia de contraseñas y envía el restablecimiento con token válido', () => {
    const { fixture, authServiceMock } = setup('token-valido-123');
    const host = fixture.nativeElement as HTMLElement;

    const newPwd = host.querySelector<HTMLInputElement>('#new-password')!;
    const confirmPwd = host.querySelector<HTMLInputElement>('#confirm-password')!;

    newPwd.value = 'ClaveSegura1';
    newPwd.dispatchEvent(new Event('input'));
    confirmPwd.value = 'OtraClave1';
    confirmPwd.dispatchEvent(new Event('input'));
    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(host.querySelector('#confirm-password-error')?.textContent).toContain('Las contraseñas no coinciden');
    expect(authServiceMock.resetPassword).not.toHaveBeenCalled();

    confirmPwd.value = 'ClaveSegura1';
    confirmPwd.dispatchEvent(new Event('input'));
    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authServiceMock.resetPassword).toHaveBeenCalledWith({
      token: 'token-valido-123',
      newPassword: 'ClaveSegura1'
    });
    expect(host.textContent).toContain('Contraseña actualizada');
  });

  it('muestra error del backend si el token expiró', () => {
    const { fixture, authServiceMock } = setup('token-expirado');
    authServiceMock.resetPassword.mockReturnValueOnce(
      throwError(() => ({ detail: 'El enlace de recuperación no es válido o ha expirado.' }))
    );

    const host = fixture.nativeElement as HTMLElement;
    const newPwd = host.querySelector<HTMLInputElement>('#new-password')!;
    const confirmPwd = host.querySelector<HTMLInputElement>('#confirm-password')!;

    newPwd.value = 'ClaveSegura1';
    newPwd.dispatchEvent(new Event('input'));
    confirmPwd.value = 'ClaveSegura1';
    confirmPwd.dispatchEvent(new Event('input'));
    host.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(host.textContent).toContain('El enlace de recuperación no es válido o ha expirado.');
  });
});
