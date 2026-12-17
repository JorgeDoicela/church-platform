import { Routes } from '@angular/router';
import { LiveWatchPageComponent } from './pages/live-watch.page';

export const LIVE_ROUTES: Routes = [
  { path: '', component: LiveWatchPageComponent },
  { path: ':slug', component: LiveWatchPageComponent }
];
