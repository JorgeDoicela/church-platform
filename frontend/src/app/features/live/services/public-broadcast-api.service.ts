import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PublicBroadcastActiveService } from '../../../shared/broadcasts/public-broadcast-active.service';
import {
  PublicActiveBroadcastResponse,
  PublicArchiveResponse,
  PublicBroadcast
} from '../models/live.models';

@Injectable({ providedIn: 'root' })
export class PublicBroadcastApiService {
  private readonly http = inject(HttpClient);
  private readonly activeCache = inject(PublicBroadcastActiveService);
  private readonly baseUrl = `${environment.apiBaseUrl}/public/broadcasts`;

  getActive(): Observable<PublicActiveBroadcastResponse> {
    return this.activeCache.getActive<PublicActiveBroadcastResponse>();
  }

  getBySlug(slug: string): Observable<PublicBroadcast> {
    return this.http.get<PublicBroadcast>(`${this.baseUrl}/${encodeURIComponent(slug)}`);
  }

  listArchive(query: {
    series?: string;
    speaker?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  } = {}): Observable<PublicArchiveResponse> {
    let params = new HttpParams();
    if (query.series) params = params.set('series', query.series);
    if (query.speaker) params = params.set('speaker', query.speaker);
    if (query.search) params = params.set('search', query.search);
    if (query.page) params = params.set('page', query.page);
    if (query.pageSize) params = params.set('pageSize', query.pageSize);

    return this.http.get<PublicArchiveResponse>(`${this.baseUrl}/archive`, { params });
  }

  submitPrayer(
    broadcastId: string,
    payload: {
      requesterName?: string | null;
      isAnonymous: boolean;
      requestText: string;
      contactInfo?: string | null;
      website?: string | null;
    }
  ): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${broadcastId}/prayers`, payload);
  }
}
