import { Routes } from '@angular/router';
import { BroadcastingWorkspacePageComponent } from './pages/broadcasting-workspace.page';
import { BroadcastingStateService } from './services/broadcasting-state.service';

export const BROADCASTING_ROUTES: Routes = [
  {
    path: '',
    providers: [BroadcastingStateService],
    component: BroadcastingWorkspacePageComponent
  }
];
