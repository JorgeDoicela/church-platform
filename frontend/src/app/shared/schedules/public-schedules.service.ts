import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PublicServiceSchedule } from './public-schedule.models';

@Injectable({ providedIn: 'root' })
export class PublicSchedulesService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/public/schedules`;

  listPublic(): Observable<readonly PublicServiceSchedule[]> {
    return this.http.get<readonly PublicServiceSchedule[]>(this.endpoint);
  }
}
