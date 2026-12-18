import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CreateSermonRequest,
  CreateSermonSeriesRequest,
  ResolveSermonVideoUrlResponse,
  SermonAdmin,
  SermonSeriesAdmin,
  SermonStatus,
  UpdateSermonRequest,
  UpdateSermonSeriesRequest,
  UploadSermonImageResponse
} from '../models/sermons-admin.models';

@Injectable({ providedIn: 'root' })
export class SermonsAdminApiService {
  private readonly http = inject(HttpClient);

  listSermons(ministryId: string, status?: SermonStatus | null): Observable<readonly SermonAdmin[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<readonly SermonAdmin[]>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons`,
      { params }
    );
  }

  createSermon(ministryId: string, payload: CreateSermonRequest): Observable<SermonAdmin> {
    return this.http.post<SermonAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons`,
      payload
    );
  }

  updateSermon(ministryId: string, sermonId: string, payload: UpdateSermonRequest): Observable<SermonAdmin> {
    return this.http.put<SermonAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons/${sermonId}`,
      payload
    );
  }

  publishSermon(ministryId: string, sermonId: string): Observable<SermonAdmin> {
    return this.http.post<SermonAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons/${sermonId}/publish`,
      {}
    );
  }

  unpublishSermon(ministryId: string, sermonId: string): Observable<SermonAdmin> {
    return this.http.post<SermonAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons/${sermonId}/unpublish`,
      {}
    );
  }

  archiveSermon(ministryId: string, sermonId: string): Observable<SermonAdmin> {
    return this.http.post<SermonAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons/${sermonId}/archive`,
      {}
    );
  }

  setFeatured(ministryId: string, sermonId: string, featured: boolean): Observable<SermonAdmin> {
    const params = new HttpParams().set('featured', String(featured));
    return this.http.post<SermonAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons/${sermonId}/feature`,
      {},
      { params }
    );
  }

  deleteSermon(ministryId: string, sermonId: string): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons/${sermonId}`
    );
  }

  resolveVideoUrl(ministryId: string, url: string): Observable<ResolveSermonVideoUrlResponse> {
    return this.http.post<ResolveSermonVideoUrlResponse>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons/resolve-video-url`,
      { url }
    );
  }

  uploadImage(
    ministryId: string,
    file: File,
    category: 'sermons' | 'series' = 'sermons',
    slugHint?: string | null
  ): Observable<UploadSermonImageResponse> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    formData.append('category', category);
    if (slugHint?.trim()) {
      formData.append('slugHint', slugHint.trim());
    }
    return this.http.post<UploadSermonImageResponse>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermons/upload-image`,
      formData
    );
  }

  listSeries(ministryId: string): Observable<readonly SermonSeriesAdmin[]> {
    return this.http.get<readonly SermonSeriesAdmin[]>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermon-series`
    );
  }

  createSeries(ministryId: string, payload: CreateSermonSeriesRequest): Observable<SermonSeriesAdmin> {
    return this.http.post<SermonSeriesAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermon-series`,
      payload
    );
  }

  updateSeries(
    ministryId: string,
    seriesId: string,
    payload: UpdateSermonSeriesRequest
  ): Observable<SermonSeriesAdmin> {
    return this.http.put<SermonSeriesAdmin>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermon-series/${seriesId}`,
      payload
    );
  }

  deleteSeries(ministryId: string, seriesId: string): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiBaseUrl}/ministries/${ministryId}/sermon-series/${seriesId}`
    );
  }
}
