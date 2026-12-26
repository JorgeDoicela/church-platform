import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PublicBroadcastActiveSummary {
  readonly hasLiveNow: boolean;
}

@Injectable({ providedIn: 'root' })
export class PublicBroadcastActiveService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/public/broadcasts/active`;
  private readonly ttlMs = 30_000;

  private cached$: Observable<PublicBroadcastActiveSummary> | null = null;
  private cachedAtMs = 0;

  getActive<T extends PublicBroadcastActiveSummary = PublicBroadcastActiveSummary>(): Observable<T> {
    const now = Date.now();
    if (!this.cached$ || now - this.cachedAtMs > this.ttlMs) {
      this.cachedAtMs = now;
      this.cached$ = this.http.get<T>(this.endpoint).pipe(
        catchError((err) => {
          this.cached$ = null;
          this.cachedAtMs = 0;
          return throwError(() => err);
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }

    return this.cached$ as Observable<T>;
  }
}
