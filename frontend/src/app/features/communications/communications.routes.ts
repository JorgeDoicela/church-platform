import { Routes } from '@angular/router';

export const COMMUNICATIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/communications-workspace.page').then((m) => m.CommunicationsWorkspacePageComponent)
  }
];
