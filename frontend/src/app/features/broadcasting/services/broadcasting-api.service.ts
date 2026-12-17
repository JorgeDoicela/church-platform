import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  BroadcastAnalyticsSummary,
  BroadcastPrayerRequest,
  BroadcastStatus,
  CreateBroadcastRequest,
  LiveBroadcast,
  LivePlatform,
  MetricTimelinePoint,
  MinistryAnalyticsOverview,
  PrayerRequestStatus,
  RecordManualMetricsRequest,
  ResolveBroadcastUrlRequest,
  ResolveBroadcastUrlResponse,
  UpdateBroadcastRequest,
  UpsertPlatformLinkRequest
} from '../models/broadcasting.models';

@Injectable({ providedIn: 'root' })
export class BroadcastingApiService {
  private readonly http = inject(HttpClient);

  private baseUrl(ministryId: string): string {
    return `${environment.apiBaseUrl}/ministries/${ministryId}/broadcasts`;
  }

  list(ministryId: string, status?: BroadcastStatus | null): Observable<LiveBroadcast[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<LiveBroadcast[]>(this.baseUrl(ministryId), { params });
  }

  getById(ministryId: string, broadcastId: string): Observable<LiveBroadcast> {
    return this.http.get<LiveBroadcast>(`${this.baseUrl(ministryId)}/${broadcastId}`);
  }

  create(ministryId: string, request: CreateBroadcastRequest): Observable<LiveBroadcast> {
    return this.http.post<LiveBroadcast>(this.baseUrl(ministryId), request);
  }

  update(ministryId: string, broadcastId: string, request: UpdateBroadcastRequest): Observable<LiveBroadcast> {
    return this.http.put<LiveBroadcast>(`${this.baseUrl(ministryId)}/${broadcastId}`, request);
  }

  resolveUrl(ministryId: string, request: ResolveBroadcastUrlRequest): Observable<ResolveBroadcastUrlResponse> {
    return this.http.post<ResolveBroadcastUrlResponse>(`${this.baseUrl(ministryId)}/resolve-url`, request);
  }

  upsertPlatformLink(
    ministryId: string,
    broadcastId: string,
    request: UpsertPlatformLinkRequest
  ): Observable<LiveBroadcast> {
    return this.http.put<LiveBroadcast>(`${this.baseUrl(ministryId)}/${broadcastId}/links`, request);
  }

  removePlatformLink(ministryId: string, broadcastId: string, platform: LivePlatform): Observable<LiveBroadcast> {
    return this.http.delete<LiveBroadcast>(`${this.baseUrl(ministryId)}/${broadcastId}/links/${platform}`);
  }

  goLive(ministryId: string, broadcastId: string): Observable<LiveBroadcast> {
    return this.http.post<LiveBroadcast>(`${this.baseUrl(ministryId)}/${broadcastId}/go-live`, {});
  }

  end(ministryId: string, broadcastId: string): Observable<LiveBroadcast> {
    return this.http.post<LiveBroadcast>(`${this.baseUrl(ministryId)}/${broadcastId}/end`, {});
  }

  archive(ministryId: string, broadcastId: string): Observable<LiveBroadcast> {
    return this.http.post<LiveBroadcast>(`${this.baseUrl(ministryId)}/${broadcastId}/archive`, {});
  }

  delete(ministryId: string, broadcastId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl(ministryId)}/${broadcastId}`);
  }

  getAnalytics(ministryId: string, broadcastId: string): Observable<BroadcastAnalyticsSummary> {
    return this.http.get<BroadcastAnalyticsSummary>(`${this.baseUrl(ministryId)}/${broadcastId}/analytics`);
  }

  recordManualMetrics(
    ministryId: string,
    broadcastId: string,
    request: RecordManualMetricsRequest
  ): Observable<MetricTimelinePoint> {
    return this.http.post<MetricTimelinePoint>(`${this.baseUrl(ministryId)}/${broadcastId}/analytics/manual`, request);
  }

  getAnalyticsOverview(ministryId: string, days = 30): Observable<MinistryAnalyticsOverview> {
    const params = new HttpParams().set('days', days);
    return this.http.get<MinistryAnalyticsOverview>(`${this.baseUrl(ministryId)}/analytics/overview`, { params });
  }

  exportAnalyticsCsv(ministryId: string, broadcastId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl(ministryId)}/${broadcastId}/analytics/export.csv`, {
      responseType: 'blob'
    });
  }

  listPrayers(
    ministryId: string,
    broadcastId?: string | null,
    status?: PrayerRequestStatus | null
  ): Observable<BroadcastPrayerRequest[]> {
    let params = new HttpParams();
    if (broadcastId) params = params.set('broadcastId', broadcastId);
    if (status) params = params.set('status', status);
    return this.http.get<BroadcastPrayerRequest[]>(`${this.baseUrl(ministryId)}/prayers`, { params });
  }

  updatePrayerStatus(
    ministryId: string,
    prayerId: string,
    status: PrayerRequestStatus
  ): Observable<BroadcastPrayerRequest> {
    return this.http.patch<BroadcastPrayerRequest>(`${this.baseUrl(ministryId)}/prayers/${prayerId}/status`, { status });
  }
}
