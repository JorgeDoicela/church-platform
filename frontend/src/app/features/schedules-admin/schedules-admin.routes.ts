import { Routes } from '@angular/router';

export const SCHEDULES_ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/schedules-workspace.page').then((m) => m.SchedulesWorkspacePageComponent)
  }
];
