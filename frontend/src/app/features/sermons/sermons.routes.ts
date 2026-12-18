import { Routes } from '@angular/router';

export const SERMONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/sermons-catalog.page').then((m) => m.SermonsCatalogPageComponent)
  },
  {
    path: ':slug',
    loadComponent: () =>
      import('./pages/sermon-detail.page').then((m) => m.SermonDetailPageComponent)
  }
];
