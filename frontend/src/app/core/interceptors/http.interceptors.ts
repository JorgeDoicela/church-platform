import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ProblemDetailsError } from '../auth/auth.models';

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
      if (error.status === 401 && !req.url.includes('/auth/login')) {
        authService.logout();
      }

      const validationErrors = error.error?.errors as Record<string, string[]> | undefined;
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : undefined;

      const normalized: ProblemDetailsError = {
        status: error.status,
        title: error.error?.title ?? 'Request.Error',
        detail: error.error?.detail ?? firstValidationMessage ?? error.message ?? 'Error de red inesperado.',
        instance: error.error?.instance,
        traceId: error.error?.traceId
      };

      return throwError(() => normalized);
    })
  );
};
