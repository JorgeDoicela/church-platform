import { Routes } from '@angular/router';
import { MainShellComponent } from './core/layout/main-shell.component';
import { authGuard, permissionGuard } from './core/rbac/permission.guard';
import { PERMISSIONS } from './core/rbac/permissions.constants';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadChildren: () => import('./features/landing/landing.routes').then((m) => m.LANDING_ROUTES)
  },
  {
    path: 'envivo',
    loadChildren: () => import('./features/live/live.routes').then((m) => m.LIVE_ROUTES)
  },
  {
    path: 'sermones',
    loadChildren: () => import('./features/sermons/sermons.routes').then((m) => m.SERMONS_ROUTES)
  },
  {
    path: 'visitanos',
    loadChildren: () => import('./features/visit/visit.routes').then((m) => m.VISIT_ROUTES)
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES)
  },
  {
    path: 'forbidden',
    loadComponent: () => import('./features/forbidden/forbidden.page').then((m) => m.ForbiddenPageComponent)
  },
  {
    path: '',
    component: MainShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'communications',
        canActivate: [
          permissionGuard([
            PERMISSIONS.communications.projectsRead,
            PERMISSIONS.communications.assetsRead,
            PERMISSIONS.communications.tasksRead
          ])
        ],
        loadChildren: () =>
          import('./features/communications/communications.routes').then((m) => m.COMMUNICATIONS_ROUTES)
      },
      {
        path: 'broadcasting',
        canActivate: [
          permissionGuard([
            PERMISSIONS.broadcasting.livesRead,
            PERMISSIONS.broadcasting.livesManage,
            PERMISSIONS.broadcasting.analyticsRead
          ])
        ],
        loadChildren: () =>
          import('./features/broadcasting/broadcasting.routes').then((m) => m.BROADCASTING_ROUTES)
      },
      {
        path: 'sermons',
        canActivate: [
          permissionGuard([
            PERMISSIONS.sermons.catalogRead,
            PERMISSIONS.sermons.catalogManage
          ])
        ],
        loadChildren: () =>
          import('./features/sermons-admin/sermons-admin.routes').then((m) => m.SERMONS_ADMIN_ROUTES)
      },
      {
        path: 'schedules',
        canActivate: [
          permissionGuard([
            PERMISSIONS.schedules.catalogRead,
            PERMISSIONS.schedules.catalogManage
          ])
        ],
        loadChildren: () =>
          import('./features/schedules-admin/schedules-admin.routes').then((m) => m.SCHEDULES_ADMIN_ROUTES)
      },
      {
        path: 'security',
        loadChildren: () =>
          import('./features/security/security.routes').then((m) => m.SECURITY_ROUTES)
      }
    ]
  },
  { path: '**', redirectTo: '' }
];
