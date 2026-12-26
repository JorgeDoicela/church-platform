import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PublicServiceSchedule } from './public-schedule.models';

@Injectable({ providedIn: 'root' })
export class PublicSchedulesService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/public/schedules`;
  private cached$: Observable<readonly PublicServiceSchedule[]> | null = null;

  listPublic(): Observable<readonly PublicServiceSchedule[]> {
    if (!this.cached$) {
      this.cached$ = this.http.get<readonly PublicServiceSchedule[]>(this.endpoint).pipe(
        catchError((err) => {
          this.cached$ = null;
          return throwError(() => err);
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }

    return this.cached$;
  }
}
