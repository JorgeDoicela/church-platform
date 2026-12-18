import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ProblemDetailsError } from '../auth/auth.models';

function mapHttpStatusToSpanish(status: number): string {
  switch (status) {
    case 0:
      return 'No se pudo conectar con el servidor. Verifica tu conexión a internet.';
    case 400:
    case 422:
      return 'La solicitud contiene datos inválidos o incompletos.';
    case 401:
      return 'Tu sesión expiró o no estás autenticado.';
    case 403:
      return 'No tienes permisos suficientes para realizar esta acción.';
    case 404:
      return 'No se encontró el recurso solicitado.';
    case 409:
      return 'La operación entra en conflicto con el estado actual del recurso.';
    case 413:
      return 'El archivo o carga enviada supera el tamaño máximo permitido.';
    case 429:
      return 'Demasiadas solicitudes en poco tiempo. Espera un momento e intenta nuevamente.';
    case 500:
      return 'Ocurrió un error interno en el servidor.';
    case 502:
    case 503:
    case 504:
      return 'El servicio no está disponible temporalmente. Intenta nuevamente en unos momentos.';
    default:
      return 'Error de red inesperado al comunicarse con el servidor.';
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.accessToken();

  if (!token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    })
  );
};

export const problemDetailsInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isLoginEndpoint = req.url.includes('/auth/login') || req.url.includes('/auth/passkeys/login');
      if (error.status === 401 && !isLoginEndpoint) {
        authService.logout();
      }

      const validationErrors = error.error?.errors as Record<string, string[]> | undefined;
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat().find((msg) => Boolean(msg?.trim()))
        : undefined;

      const serverDetail = typeof error.error?.detail === 'string' && error.error.detail.trim().length > 0
        ? error.error.detail.trim()
        : undefined;

      const normalized: ProblemDetailsError = {
        status: error.status,
        title: error.error?.title ?? 'Request.Error',
        detail: firstValidationMessage ?? serverDetail ?? mapHttpStatusToSpanish(error.status),
        instance: error.error?.instance,
        traceId: error.error?.traceId
      };

      return throwError(() => normalized);
    })
  );
};
