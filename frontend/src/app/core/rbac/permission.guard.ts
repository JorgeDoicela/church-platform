import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { PermissionService } from './permission.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/auth/login']);
};

export function permissionGuard(requiredPermissions: readonly string[]): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const permissionService = inject(PermissionService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/auth/login']);
    }

    if (requiredPermissions.length === 0 || permissionService.hasAnyPermission(requiredPermissions)) {
      return true;
    }

    return router.createUrlTree(['/forbidden']);
  };
}
