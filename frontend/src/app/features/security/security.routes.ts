import { Routes } from '@angular/router';

export const SECURITY_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/security-passkeys.page').then((m) => m.SecurityPasskeysPageComponent)
  }
];
