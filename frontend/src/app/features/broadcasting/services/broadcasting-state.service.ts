import { Injectable, computed, inject, signal } from '@angular/core';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import {
  BroadcastAnalyticsSummary,
  BroadcastPrayerRequest,
  BroadcastStatus,
  CreateBroadcastRequest,
  LiveBroadcast,
  LivePlatform,
  MinistryAnalyticsOverview,
  PrayerRequestStatus,
  RecordManualMetricsRequest,
  ResolveBroadcastUrlResponse,
  UpdateBroadcastRequest,
  UpsertPlatformLinkRequest
} from '../models/broadcasting.models';
import { BroadcastingApiService } from './broadcasting-api.service';

export type StatusFilter = 'All' | BroadcastStatus;

@Injectable()
export class BroadcastingStateService {
  private readonly api = inject(BroadcastingApiService);

  private readonly _ministryId = signal<string | null>(null);
  private readonly _broadcasts = signal<LiveBroadcast[]>([]);
  private readonly _statusFilter = signal<StatusFilter>('All');
  private readonly _loading = signal(false);
  private readonly _saving = signal(false);
  private readonly _resolvingUrl = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _notice = signal<string | null>(null);
  private readonly _overview = signal<MinistryAnalyticsOverview | null>(null);
  private readonly _selectedAnalytics = signal<BroadcastAnalyticsSummary | null>(null);
  private readonly _analyticsLoading = signal(false);
  private readonly _prayers = signal<BroadcastPrayerRequest[]>([]);
  private readonly _prayersLoading = signal(false);

  readonly broadcasts = this._broadcasts.asReadonly();
  readonly statusFilter = this._statusFilter.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly saving = this._saving.asReadonly();
  readonly resolvingUrl = this._resolvingUrl.asReadonly();
  readonly error = this._error.asReadonly();
  readonly notice = this._notice.asReadonly();
  readonly overview = this._overview.asReadonly();
  readonly selectedAnalytics = this._selectedAnalytics.asReadonly();
  readonly analyticsLoading = this._analyticsLoading.asReadonly();
  readonly prayers = this._prayers.asReadonly();
  readonly prayersLoading = this._prayersLoading.asReadonly();

  readonly liveCount = computed(() => this._broadcasts().filter((b) => b.status === 'Live').length);
  readonly scheduledCount = computed(() => this._broadcasts().filter((b) => b.status === 'Scheduled').length);

  readonly filteredBroadcasts = computed(() => {
    const filter = this._statusFilter();
    const list = this._broadcasts();
    if (filter === 'All') {
      return list;
    }
    return list.filter((b) => b.status === filter);
  });

  setFilter(filter: StatusFilter): void {
    this._statusFilter.set(filter);
  }

  clearMessages(): void {
    this._error.set(null);
    this._notice.set(null);
  }

  load(ministryId: string): void {
    this._ministryId.set(ministryId);
    this._loading.set(true);
    this._error.set(null);

    this.api.list(ministryId).subscribe({
      next: (items) => {
        this._broadcasts.set(items);
        this._loading.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudieron cargar las transmisiones.');
        this._loading.set(false);
      }
    });
  }

  refresh(): void {
    const ministryId = this._ministryId();
    if (ministryId) {
      this.load(ministryId);
    }
  }

  resolveUrl(url: string, onSuccess: (resolved: ResolveBroadcastUrlResponse) => void): void {
    const ministryId = this._ministryId();
    if (!ministryId || !url.trim()) return;

    this._resolvingUrl.set(true);
    this._error.set(null);

    this.api.resolveUrl(ministryId, { url: url.trim() }).subscribe({
      next: (resolved) => {
        this._resolvingUrl.set(false);
        onSuccess(resolved);
      },
      error: (err: ProblemDetailsError) => {
        this._resolvingUrl.set(false);
        this._error.set(err.detail || 'No se pudo validar el enlace proporcionado.');
      }
    });
  }

  create(request: CreateBroadcastRequest, onSuccess?: (created: LiveBroadcast) => void): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);
    this._notice.set(null);

    this.api.create(ministryId, request).subscribe({
      next: (created) => {
        this._broadcasts.update((list) => [created, ...list]);
        this._saving.set(false);
        this._notice.set('Transmisión creada correctamente.');
        onSuccess?.(created);
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudo crear la transmisión.');
      }
    });
  }

  update(broadcastId: string, request: UpdateBroadcastRequest, onSuccess?: (updated: LiveBroadcast) => void): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);

    this.api.update(ministryId, broadcastId, request).subscribe({
      next: (updated) => {
        this.replaceInList(updated);
        this._saving.set(false);
        this._notice.set('Transmisión actualizada.');
        onSuccess?.(updated);
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudo actualizar la transmisión.');
      }
    });
  }

  upsertLink(broadcastId: string, request: UpsertPlatformLinkRequest, onSuccess?: (updated: LiveBroadcast) => void): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);

    this.api.upsertPlatformLink(ministryId, broadcastId, request).subscribe({
      next: (updated) => {
        this.replaceInList(updated);
        this._saving.set(false);
        this._notice.set('Enlace de plataforma guardado.');
        onSuccess?.(updated);
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudo guardar el enlace de plataforma.');
      }
    });
  }

  removeLink(broadcastId: string, platform: LivePlatform, onSuccess?: (updated: LiveBroadcast) => void): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);

    this.api.removePlatformLink(ministryId, broadcastId, platform).subscribe({
      next: (updated) => {
        this.replaceInList(updated);
        this._saving.set(false);
        onSuccess?.(updated);
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudo eliminar el enlace de plataforma.');
      }
    });
  }

  goLive(broadcastId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);

    this.api.goLive(ministryId, broadcastId).subscribe({
      next: (updated) => {
        this.replaceInList(updated);
        this._saving.set(false);
        this._notice.set('La transmisión está ahora EN VIVO en /en-vivo.');
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudo iniciar la transmisión.');
      }
    });
  }

  end(broadcastId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);

    this.api.end(ministryId, broadcastId).subscribe({
      next: (updated) => {
        this.replaceInList(updated);
        this._saving.set(false);
        this._notice.set('Transmisión finalizada y disponible en el archivo.');
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudo finalizar la transmisión.');
      }
    });
  }

  archive(broadcastId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);

    this.api.archive(ministryId, broadcastId).subscribe({
      next: (updated) => {
        this.replaceInList(updated);
        this._saving.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudo archivar la transmisión.');
      }
    });
  }

  delete(broadcastId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);

    this.api.delete(ministryId, broadcastId).subscribe({
      next: () => {
        this._broadcasts.update((list) => list.filter((b) => b.id !== broadcastId));
        this._saving.set(false);
        this._notice.set('Transmisión eliminada.');
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudo eliminar la transmisión.');
      }
    });
  }

  loadOverview(days = 30): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._analyticsLoading.set(true);
    this._error.set(null);

    this.api.getAnalyticsOverview(ministryId, days).subscribe({
      next: (overview) => {
        this._overview.set(overview);
        this._analyticsLoading.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._analyticsLoading.set(false);
        this._error.set(err.detail || 'No se pudo cargar el resumen de analíticas.');
      }
    });
  }

  loadBroadcastAnalytics(broadcastId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._analyticsLoading.set(true);
    this._error.set(null);

    this.api.getAnalytics(ministryId, broadcastId).subscribe({
      next: (summary) => {
        this._selectedAnalytics.set(summary);
        this._analyticsLoading.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._analyticsLoading.set(false);
        this._error.set(err.detail || 'No se pudieron cargar las métricas de la transmisión.');
      }
    });
  }

  recordManualMetrics(
    broadcastId: string,
    request: RecordManualMetricsRequest,
    onSuccess?: () => void
  ): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);

    this.api.recordManualMetrics(ministryId, broadcastId, request).subscribe({
      next: () => {
        this._saving.set(false);
        this._notice.set('Métricas manuales registradas correctamente.');
        this.loadBroadcastAnalytics(broadcastId);
        this.loadOverview(this._overview()?.days ?? 30);
        onSuccess?.();
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudieron guardar las métricas manuales.');
      }
    });
  }

  exportCsv(broadcastId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this.api.exportAnalyticsCsv(ministryId, broadcastId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `analytics-${broadcastId}.csv`;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudo exportar el reporte CSV.');
      }
    });
  }

  loadPrayers(status?: PrayerRequestStatus | null): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._prayersLoading.set(true);
    this._error.set(null);

    this.api.listPrayers(ministryId, null, status).subscribe({
      next: (items) => {
        this._prayers.set(items);
        this._prayersLoading.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._prayersLoading.set(false);
        this._error.set(err.detail || 'No se pudieron cargar las peticiones de oración.');
      }
    });
  }

  updatePrayerStatus(prayerId: string, status: PrayerRequestStatus): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._saving.set(true);
    this._error.set(null);

    this.api.updatePrayerStatus(ministryId, prayerId, status).subscribe({
      next: (updated) => {
        this._prayers.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
        this._saving.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._saving.set(false);
        this._error.set(err.detail || 'No se pudo actualizar el estado de la petición.');
      }
    });
  }

  private replaceInList(updated: LiveBroadcast): void {
    this._broadcasts.update((list) => list.map((b) => (b.id === updated.id ? updated : b)));
  }
}
