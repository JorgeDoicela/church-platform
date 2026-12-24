import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  BatchMediaJobsResponse,
  CoordinationTask,
  CoordinationTaskStatus,
  CreateCoordinationTaskRequest,
  CreateMediaProjectRequest,
  EnqueueAudioAlignRequest,
  EnqueueBatchAudioNormalizeRequest,
  EnqueueExternalDownloadRequest,
  EnqueueVideoCutRequest,
  ExternalMediaMetadata,
  InspectExternalMediaRequest,
  MediaAsset,
  MediaAssetType,
  MediaJob,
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

  listAssets(ministryId: string, projectId?: string | null, assetType?: MediaAssetType): Observable<MediaAsset[]> {
    let params = new HttpParams();
    if (projectId) params = params.set('projectId', projectId);
    if (assetType) params = params.set('assetType', assetType);
    return this.http.get<MediaAsset[]>(`${this.baseUrl(ministryId)}/assets`, { params });
  }

  uploadAsset(ministryId: string, file: File, assetType: MediaAssetType, projectId?: string | null): Observable<MediaAsset> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    formData.append('assetType', assetType);
    if (projectId) {
      formData.append('mediaProjectId', projectId);
    }

    return this.http.post<MediaAsset>(`${this.baseUrl(ministryId)}/assets/upload`, formData);
  }

  downloadAssetBlob(ministryId: string, assetId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl(ministryId)}/assets/${assetId}/download`, {
      responseType: 'blob'
    });
  }

  downloadAssetsZipBlob(ministryId: string, assetIds: readonly string[], archiveName?: string): Observable<Blob> {
    return this.http.post(
      `${this.baseUrl(ministryId)}/assets/download-zip`,
      { assetIds, archiveName: archiveName ?? null },
      { responseType: 'blob' }
    );
  }

  deleteAsset(ministryId: string, assetId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl(ministryId)}/assets/${assetId}`);
  }

  deleteAssetsBatch(ministryId: string, assetIds: readonly string[]): Observable<void> {
    return this.http.post<void>(`${this.baseUrl(ministryId)}/assets/delete-batch`, { assetIds });
  }

  listJobs(ministryId: string, projectId?: string | null): Observable<MediaJob[]> {
    let params = new HttpParams();
    if (projectId) params = params.set('projectId', projectId);
    return this.http.get<MediaJob[]>(`${this.baseUrl(ministryId)}/jobs`, { params });
  }

  enqueueVideoCut(ministryId: string, request: EnqueueVideoCutRequest): Observable<MediaJob> {
    return this.http.post<MediaJob>(`${this.baseUrl(ministryId)}/jobs/video-cut`, request);
  }

  enqueueAudioAlign(ministryId: string, request: EnqueueAudioAlignRequest): Observable<MediaJob> {
    return this.http.post<MediaJob>(`${this.baseUrl(ministryId)}/jobs/audio-align`, request);
  }

  enqueueBatchAudioNormalize(
    ministryId: string,
    request: EnqueueBatchAudioNormalizeRequest
  ): Observable<BatchMediaJobsResponse> {
    return this.http.post<BatchMediaJobsResponse>(`${this.baseUrl(ministryId)}/jobs/audio-normalize/batch`, request);
  }

  inspectExternalMedia(
    ministryId: string,
    request: InspectExternalMediaRequest
  ): Observable<ExternalMediaMetadata> {
    return this.http.post<ExternalMediaMetadata>(
      `${this.baseUrl(ministryId)}/jobs/external-download/inspect`,
      request
    );
  }

  enqueueExternalDownload(ministryId: string, request: EnqueueExternalDownloadRequest): Observable<MediaJob> {
    return this.http.post<MediaJob>(`${this.baseUrl(ministryId)}/jobs/external-download`, request);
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
