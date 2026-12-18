import { Routes } from '@angular/router';

export const VISIT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/visit.page').then((m) => m.VisitPageComponent)
  }
];
