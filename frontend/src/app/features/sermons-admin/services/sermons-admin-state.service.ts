import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import {
  CreateSermonRequest,
  CreateSermonSeriesRequest,
  SermonAdmin,
  SermonSeriesAdmin,
  SermonStatus,
  UpdateSermonRequest,
  UpdateSermonSeriesRequest
} from '../models/sermons-admin.models';
import { SermonsAdminApiService } from './sermons-admin-api.service';

export type SermonStatusFilter = 'All' | SermonStatus;

@Injectable({ providedIn: 'root' })
export class SermonsAdminStateService {
  private readonly api = inject(SermonsAdminApiService);
  private currentMinistryId: string | null = null;

  readonly sermons = signal<readonly SermonAdmin[]>([]);
  readonly series = signal<readonly SermonSeriesAdmin[]>([]);
  readonly statusFilter = signal<SermonStatusFilter>('All');
  readonly searchTerm = signal('');
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly publishedCount = computed(
    () => this.sermons().filter((s) => s.status === 'Published').length
  );

  readonly featuredSermon = computed(
    () => this.sermons().find((s) => s.isFeatured && s.status === 'Published') ?? null
  );

  readonly filteredSermons = computed(() => {
    const filter = this.statusFilter();
    const term = this.searchTerm().trim().toLowerCase();

    return this.sermons().filter((item) => {
      if (filter !== 'All' && item.status !== filter) {
        return false;
      }
      if (!term) {
        return true;
      }
      return (
        item.title.toLowerCase().includes(term) ||
        item.speakerName.toLowerCase().includes(term) ||
        item.scriptureReference.toLowerCase().includes(term) ||
        (item.seriesTitle?.toLowerCase().includes(term) ?? false)
      );
    });
  });

  initialize(ministryId: string): void {
    this.currentMinistryId = ministryId;
    this.refresh();
  }

  refresh(): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      sermons: this.api.listSermons(ministryId),
      series: this.api.listSeries(ministryId)
    }).subscribe({
      next: ({ sermons, series }) => {
        this.sermons.set(sermons);
        this.series.set(series);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(this.extractError(err, 'No se pudieron cargar los sermones del ministerio.'));
        this.loading.set(false);
      }
    });
  }

  setFilter(filter: SermonStatusFilter): void {
    this.statusFilter.set(filter);
  }

  setSearch(term: string): void {
    this.searchTerm.set(term);
  }

  createSermon(payload: CreateSermonRequest, onSuccess?: () => void): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.api.createSermon(ministryId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.flashNotice('Sermón creado correctamente.');
        this.refresh();
        onSuccess?.();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.extractError(err, 'No se pudo crear el sermón.'));
      }
    });
  }

  updateSermon(sermonId: string, payload: UpdateSermonRequest, onSuccess?: () => void): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.api.updateSermon(ministryId, sermonId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.flashNotice('Cambios guardados correctamente.');
        this.refresh();
        onSuccess?.();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.extractError(err, 'No se pudo actualizar el sermón.'));
      }
    });
  }

  publish(sermonId: string): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }
    this.runSermonAction(
      () => this.api.publishSermon(ministryId, sermonId),
      'Sermón publicado y visible en el catálogo público.'
    );
  }

  unpublish(sermonId: string): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }
    this.runSermonAction(
      () => this.api.unpublishSermon(ministryId, sermonId),
      'Sermón movido a borrador.'
    );
  }

  archive(sermonId: string): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }
    this.runSermonAction(
      () => this.api.archiveSermon(ministryId, sermonId),
      'Sermón archivado.'
    );
  }

  setFeatured(sermonId: string, featured: boolean): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }
    this.runSermonAction(
      () => this.api.setFeatured(ministryId, sermonId, featured),
      featured ? 'Sermón destacado en portada.' : 'Se quitó el destacado de portada.'
    );
  }

  deleteSermon(sermonId: string): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.api.deleteSermon(ministryId, sermonId).subscribe({
      next: () => {
        this.saving.set(false);
        this.flashNotice('Sermón eliminado.');
        this.refresh();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.extractError(err, 'No se pudo eliminar el sermón.'));
      }
    });
  }

  createSeries(payload: CreateSermonSeriesRequest, onSuccess?: () => void): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.api.createSeries(ministryId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.flashNotice('Serie creada correctamente.');
        this.refresh();
        onSuccess?.();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.extractError(err, 'No se pudo crear la serie.'));
      }
    });
  }

  updateSeries(seriesId: string, payload: UpdateSermonSeriesRequest, onSuccess?: () => void): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.api.updateSeries(ministryId, seriesId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.flashNotice('Serie actualizada.');
        this.refresh();
        onSuccess?.();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.extractError(err, 'No se pudo actualizar la serie.'));
      }
    });
  }

  deleteSeries(seriesId: string): void {
    const ministryId = this.currentMinistryId;
    if (!ministryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.api.deleteSeries(ministryId, seriesId).subscribe({
      next: () => {
        this.saving.set(false);
        this.flashNotice('Serie eliminada.');
        this.refresh();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.extractError(err, 'No se pudo eliminar la serie.'));
      }
    });
  }

  flashNotice(message: string): void {
    this.notice.set(message);
    setTimeout(() => {
      if (this.notice() === message) {
        this.notice.set(null);
      }
    }, 3500);
  }

  private runSermonAction(action: () => ReturnType<SermonsAdminApiService['publishSermon']>, successMessage: string): void {
    this.saving.set(true);
    this.error.set(null);
    action().subscribe({
      next: () => {
        this.saving.set(false);
        this.flashNotice(successMessage);
        this.refresh();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.extractError(err, 'No se pudo completar la operación.'));
      }
    });
  }

  private extractError(err: unknown, fallback: string): string {
    const httpErr = err as { error?: { detail?: string; title?: string } };
    return httpErr?.error?.detail || httpErr?.error?.title || fallback;
  }
}
