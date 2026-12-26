import { Injectable, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import {
  CoordinationTask,
  CoordinationTaskStatus,
  CreateCoordinationTaskRequest,
  MediaProject
} from '../models/communications.models';
import { CommunicationsApiService } from './communications-api.service';

@Injectable()
export class CommunicationsStateService {
  private readonly api = inject(CommunicationsApiService);

  private readonly _ministryId = signal<string | null>(null);
  private readonly _selectedProjectId = signal<string | null>(null);
  private readonly _projects = signal<MediaProject[]>([]);
  private readonly _tasks = signal<CoordinationTask[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly selectedProjectId = this._selectedProjectId.asReadonly();
  readonly projects = this._projects.asReadonly();
  readonly tasks = this._tasks.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  loadWorkspace(ministryId: string, projectId: string | null = null): void {
    this._ministryId.set(ministryId);
    this._selectedProjectId.set(projectId);
    this._loading.set(true);
    this._error.set(null);

    forkJoin({
      projects: this.api.listProjects(ministryId),
      tasks: this.api.listTasks(ministryId, projectId)
    }).subscribe({
      next: ({ projects, tasks }) => {
        this._projects.set(projects);
        this._tasks.set(tasks);
        this._loading.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudo cargar el espacio de trabajo de comunicaciones.');
        this._loading.set(false);
      }
    });
  }

  refreshWorkspace(): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this.loadWorkspace(ministryId, this._selectedProjectId());
  }

  createTask(request: CreateCoordinationTaskRequest): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._error.set(null);
    this.api.createTask(ministryId, request).subscribe({
      next: (task) => this._tasks.update((list) => [task, ...list]),
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  updateTaskStatus(taskId: string, status: CoordinationTaskStatus): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._error.set(null);
    this.api.updateTaskStatus(ministryId, taskId, status).subscribe({
      next: (updated) =>
        this._tasks.update((list) => list.map((t) => (t.id === updated.id ? updated : t))),
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }
}
