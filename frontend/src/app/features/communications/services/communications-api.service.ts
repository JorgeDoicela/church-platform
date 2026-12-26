import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CoordinationTask,
  CoordinationTaskStatus,
  CreateCoordinationTaskRequest,
  CreateMediaProjectRequest,
  MediaProject
} from '../models/communications.models';

@Injectable({ providedIn: 'root' })
export class CommunicationsApiService {
  private readonly http = inject(HttpClient);

  private baseUrl(ministryId: string): string {
    return `${environment.apiBaseUrl}/ministries/${ministryId}/communications`;
  }

  listProjects(ministryId: string, includeArchived = false): Observable<MediaProject[]> {
    const params = new HttpParams().set('includeArchived', includeArchived);
    return this.http.get<MediaProject[]>(`${this.baseUrl(ministryId)}/projects`, { params });
  }

  createProject(ministryId: string, request: CreateMediaProjectRequest): Observable<MediaProject> {
    return this.http.post<MediaProject>(`${this.baseUrl(ministryId)}/projects`, request);
  }

  listTasks(ministryId: string, projectId?: string | null): Observable<CoordinationTask[]> {
    let params = new HttpParams();
    if (projectId) params = params.set('projectId', projectId);
    return this.http.get<CoordinationTask[]>(`${this.baseUrl(ministryId)}/tasks`, { params });
  }

  createTask(ministryId: string, request: CreateCoordinationTaskRequest): Observable<CoordinationTask> {
    return this.http.post<CoordinationTask>(`${this.baseUrl(ministryId)}/tasks`, request);
  }

  updateTaskStatus(ministryId: string, taskId: string, status: CoordinationTaskStatus): Observable<CoordinationTask> {
    return this.http.patch<CoordinationTask>(`${this.baseUrl(ministryId)}/tasks/${taskId}/status`, { status });
  }
}
