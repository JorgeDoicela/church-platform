import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  PublicFeaturedSermonsResponse,
  PublicSermonCatalogResponse,
  PublicSermonDetail,
  PublicSermonQuery,
  PublicSermonSeries
} from '../models/sermons.models';

@Injectable({ providedIn: 'root' })
export class PublicSermonsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/public/sermons`;

  listCatalog(query: PublicSermonQuery = {}): Observable<PublicSermonCatalogResponse> {
    let params = new HttpParams();
    if (query.series) {
      params = params.set('series', query.series);
    }
    if (query.speaker) {
      params = params.set('speaker', query.speaker);
    }
    if (query.bibleBook) {
      params = params.set('bibleBook', query.bibleBook);
    }
    if (query.tag) {
      params = params.set('tag', query.tag);
    }
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.page) {
      params = params.set('page', String(query.page));
    }
    if (query.pageSize) {
      params = params.set('pageSize', String(query.pageSize));
    }

    return this.http.get<PublicSermonCatalogResponse>(this.baseUrl, { params });
  }

  getFeatured(recentCount = 3): Observable<PublicFeaturedSermonsResponse> {
    const params = new HttpParams().set('recentCount', String(recentCount));
    return this.http.get<PublicFeaturedSermonsResponse>(`${this.baseUrl}/featured`, { params });
  }

  listSeries(): Observable<readonly PublicSermonSeries[]> {
    return this.http.get<readonly PublicSermonSeries[]>(`${this.baseUrl}/series`);
  }

  getBySlug(slug: string): Observable<PublicSermonDetail> {
    return this.http.get<PublicSermonDetail>(`${this.baseUrl}/${encodeURIComponent(slug)}`);
  }

  recordView(sermonId: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${encodeURIComponent(sermonId)}/view`, {});
  }
}
