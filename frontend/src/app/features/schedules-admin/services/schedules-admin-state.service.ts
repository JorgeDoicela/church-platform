import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import {
  CreateServiceScheduleRequest,
  ScheduleModalityFilter,
  ScheduleStatusFilter,
  ServiceScheduleAdmin,
  UpdateServiceScheduleRequest
} from '../models/schedules-admin.models';
import { SchedulesAdminApiService } from './schedules-admin-api.service';

@Injectable()
export class SchedulesAdminStateService {
  private readonly api = inject(SchedulesAdminApiService);
  private currentMinistryId: string | null = null;

  readonly schedules = signal<readonly ServiceScheduleAdmin[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly statusFilter = signal<ScheduleStatusFilter>('ALL');
  readonly modalityFilter = signal<ScheduleModalityFilter>('ALL');
  readonly dayFilter = signal<number | 'ALL'>('ALL');
  readonly searchTerm = signal('');

  readonly activeCount = computed(() => this.schedules().filter((item) => item.isActive).length);
  readonly onlineCount = computed(
    () => this.schedules().filter((item) => item.modality === 'Online' || item.modality === 'Hybrid').length
  );

  readonly hasActiveFilters = computed(
    () =>
      this.statusFilter() !== 'ALL' ||
      this.modalityFilter() !== 'ALL' ||
      this.dayFilter() !== 'ALL' ||
      this.searchTerm().trim().length > 0
  );

  readonly filteredSchedules = computed(() => {
    const status = this.statusFilter();
    const modality = this.modalityFilter();
    const day = this.dayFilter();
    const term = this.searchTerm().trim().toLowerCase();

    return this.schedules().filter((item) => {
      if (status === 'ACTIVE' && !item.isActive) {
        return false;
      }
      if (status === 'INACTIVE' && item.isActive) {
        return false;
      }
      if (modality !== 'ALL' && item.modality !== modality) {
        return false;
      }
      if (day !== 'ALL' && item.dayOfWeek !== day) {
        return false;
      }
      if (term.length > 0) {
        const haystack = `${item.title} ${item.badge} ${item.location} ${item.description} ${item.audienceNote}`.toLowerCase();
        if (!haystack.includes(term)) {
          return false;
        }
      }
      return true;
    });
  });

  load(ministryId: string): void {
    this.currentMinistryId = ministryId;
    this.refresh();
  }

  refresh(): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.api.list(this.currentMinistryId).subscribe({
      next: (items) => {
        this.schedules.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudieron cargar los horarios.'));
        this.loading.set(false);
      }
    });
  }

  setStatusFilter(filter: ScheduleStatusFilter): void {
    this.statusFilter.set(filter);
  }

  setModalityFilter(filter: ScheduleModalityFilter): void {
    this.modalityFilter.set(filter);
  }

  setDayFilter(day: number | 'ALL'): void {
    this.dayFilter.set(day);
  }

  setSearchTerm(term: string): void {
    this.searchTerm.set(term);
  }

  clearFilters(): void {
    this.statusFilter.set('ALL');
    this.modalityFilter.set('ALL');
    this.dayFilter.set('ALL');
    this.searchTerm.set('');
  }

  create(payload: CreateServiceScheduleRequest, onSuccess?: () => void): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.create(this.currentMinistryId, payload).subscribe({
      next: (created) => {
        this.schedules.update((list) => this.sortSchedules([...list, created]));
        this.saving.set(false);
        this.notice.set(`Horario "${created.title}" creado correctamente.`);
        onSuccess?.();
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo crear el horario.'));
        this.saving.set(false);
      }
    });
  }

  update(scheduleId: string, payload: UpdateServiceScheduleRequest, onSuccess?: () => void): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.update(this.currentMinistryId, scheduleId, payload).subscribe({
      next: (updated) => {
        this.schedules.update((list) =>
          this.sortSchedules(list.map((item) => (item.id === updated.id ? updated : item)))
        );
        this.saving.set(false);
        this.notice.set(`Horario "${updated.title}" actualizado.`);
        onSuccess?.();
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo actualizar el horario.'));
        this.saving.set(false);
      }
    });
  }

  toggleActive(schedule: ServiceScheduleAdmin): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    const request$ = schedule.isActive
      ? this.api.deactivate(this.currentMinistryId, schedule.id)
      : this.api.activate(this.currentMinistryId, schedule.id);

    request$.subscribe({
      next: (updated) => {
        this.schedules.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        this.saving.set(false);
        this.notice.set(
          updated.isActive
            ? `Horario "${updated.title}" ahora está visible públicamente.`
            : `Horario "${updated.title}" ocultado del sitio público.`
        );
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo cambiar el estado del horario.'));
        this.saving.set(false);
      }
    });
  }

  moveSchedule(scheduleId: string, direction: 'up' | 'down'): void {
    if (!this.currentMinistryId) {
      return;
    }

    const current = [...this.schedules()];
    const index = current.findIndex((item) => item.id === scheduleId);
    if (index < 0) {
      return;
    }

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= current.length) {
      return;
    }

    const [moved] = current.splice(index, 1);
    current.splice(targetIndex, 0, moved);
    const orderedIds = current.map((item) => item.id);

    this.saving.set(true);
    this.error.set(null);

    this.api.reorder(this.currentMinistryId, { orderedIds }).subscribe({
      next: (updatedList) => {
        this.schedules.set(updatedList);
        this.saving.set(false);
        this.notice.set('Orden de horarios actualizado.');
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo reordenar los horarios.'));
        this.saving.set(false);
      }
    });
  }

  delete(schedule: ServiceScheduleAdmin): void {
    if (!this.currentMinistryId) {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api.delete(this.currentMinistryId, schedule.id).subscribe({
      next: () => {
        this.schedules.update((list) => list.filter((item) => item.id !== schedule.id));
        this.saving.set(false);
        this.notice.set(`Horario "${schedule.title}" eliminado.`);
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo eliminar el horario.'));
        this.saving.set(false);
      }
    });
  }

  private sortSchedules(items: readonly ServiceScheduleAdmin[]): readonly ServiceScheduleAdmin[] {
    return [...items].sort((a, b) => {
      if (a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      if (a.dayOfWeek !== b.dayOfWeek) {
        return a.dayOfWeek - b.dayOfWeek;
      }
      return a.startTime.localeCompare(b.startTime);
    });
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as { detail?: string; title?: string } | null;
      if (body?.detail) {
        return body.detail;
      }
    }
    return fallback;
  }
}
