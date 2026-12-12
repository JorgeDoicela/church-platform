import { Injectable, inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly authService = inject(AuthService);

  hasPermission(permission: string): boolean {
    const user = this.authService.user();
    if (!user) {
      return false;
    }

    if (user.isSuperAdmin) {
      return true;
    }

    return user.permissions.includes(permission);
  }

  hasAnyPermission(permissions: readonly string[]): boolean {
    return permissions.some((permission) => this.hasPermission(permission));
  }
}
