import { Routes } from '@angular/router';

export const SERMONS_ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/sermons-workspace.page').then((m) => m.SermonsWorkspacePageComponent)
  }
];
