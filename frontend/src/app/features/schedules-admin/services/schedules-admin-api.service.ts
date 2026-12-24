import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CreateServiceScheduleRequest,
  ReorderServiceSchedulesRequest,
  ServiceScheduleAdmin,
  UpdateServiceScheduleRequest
} from '../models/schedules-admin.models';

@Injectable({ providedIn: 'root' })
export class SchedulesAdminApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  list(ministryId: string): Observable<readonly ServiceScheduleAdmin[]> {
    return this.http.get<readonly ServiceScheduleAdmin[]>(
      `${this.baseUrl}/ministries/${ministryId}/schedules`
    );
  }

  create(ministryId: string, payload: CreateServiceScheduleRequest): Observable<ServiceScheduleAdmin> {
    return this.http.post<ServiceScheduleAdmin>(
      `${this.baseUrl}/ministries/${ministryId}/schedules`,
      payload
    );
  }

  update(
    ministryId: string,
    scheduleId: string,
    payload: UpdateServiceScheduleRequest
  ): Observable<ServiceScheduleAdmin> {
    return this.http.put<ServiceScheduleAdmin>(
      `${this.baseUrl}/ministries/${ministryId}/schedules/${scheduleId}`,
      payload
    );
  }

  activate(ministryId: string, scheduleId: string): Observable<ServiceScheduleAdmin> {
    return this.http.post<ServiceScheduleAdmin>(
      `${this.baseUrl}/ministries/${ministryId}/schedules/${scheduleId}/activate`,
      {}
    );
  }

  deactivate(ministryId: string, scheduleId: string): Observable<ServiceScheduleAdmin> {
    return this.http.post<ServiceScheduleAdmin>(
      `${this.baseUrl}/ministries/${ministryId}/schedules/${scheduleId}/deactivate`,
      {}
    );
  }

  reorder(
    ministryId: string,
    payload: ReorderServiceSchedulesRequest
  ): Observable<readonly ServiceScheduleAdmin[]> {
    return this.http.put<readonly ServiceScheduleAdmin[]>(
      `${this.baseUrl}/ministries/${ministryId}/schedules/reorder`,
      payload
    );
  }

  delete(ministryId: string, scheduleId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/ministries/${ministryId}/schedules/${scheduleId}`
    );
  }
}
