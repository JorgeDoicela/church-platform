import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import {
  CoordinationTask,
  CoordinationTaskStatus,
  CreateCoordinationTaskRequest,
  EnqueueAudioAlignRequest,
  EnqueueBatchAudioNormalizeRequest,
  EnqueueExternalDownloadRequest,
  EnqueueVideoCutRequest,
  ExternalMediaMetadata,
  MediaAsset,
  MediaAssetType,
  MediaJob,
  MediaProject
} from '../models/communications.models';
import { CommunicationsApiService } from './communications-api.service';

@Injectable({ providedIn: 'root' })
export class CommunicationsStateService {
  private readonly api = inject(CommunicationsApiService);

  private readonly _ministryId = signal<string | null>(null);
  private readonly _selectedProjectId = signal<string | null>(null);
  private readonly _projects = signal<MediaProject[]>([]);
  private readonly _assets = signal<MediaAsset[]>([]);
  private readonly _jobs = signal<MediaJob[]>([]);
  private readonly _tasks = signal<CoordinationTask[]>([]);
  private readonly _loading = signal(false);
  private readonly _uploadingCount = signal(0);
  private readonly _deleting = signal(false);
  private readonly _inspectingMedia = signal(false);
  private readonly _inspectedMedia = signal<ExternalMediaMetadata | null>(null);
  private readonly _error = signal<string | null>(null);

  private pollingHandle: ReturnType<typeof setInterval> | null = null;

  readonly selectedProjectId = this._selectedProjectId.asReadonly();
  readonly projects = this._projects.asReadonly();
  readonly assets = this._assets.asReadonly();
  readonly jobs = this._jobs.asReadonly();
  readonly tasks = this._tasks.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly uploadingCount = this._uploadingCount.asReadonly();
  readonly deleting = this._deleting.asReadonly();
  readonly inspectingMedia = this._inspectingMedia.asReadonly();
  readonly inspectedMedia = this._inspectedMedia.asReadonly();
  readonly error = this._error.asReadonly();

  readonly hasActiveJobs = computed(() =>
    this._jobs().some((job) => job.status === 'Queued' || job.status === 'Processing')
  );

  readonly videoAssets = computed(() =>
    this._assets().filter((a) => a.assetType === 'Video' && a.status === 'Ready')
  );

  readonly audioAssets = computed(() =>
    this._assets().filter((a) => a.assetType === 'Audio' && a.status === 'Ready')
  );

  readonly normalizableAssets = computed(() =>
    this._assets().filter((a) => (a.assetType === 'Video' || a.assetType === 'Audio') && a.status === 'Ready')
  );

  loadWorkspace(ministryId: string, projectId: string | null = null): void {
    this._ministryId.set(ministryId);
    this._selectedProjectId.set(projectId);
    this._loading.set(true);
    this._error.set(null);

    forkJoin({
      projects: this.api.listProjects(ministryId),
      assets: this.api.listAssets(ministryId, projectId),
      jobs: this.api.listJobs(ministryId, projectId),
      tasks: this.api.listTasks(ministryId, projectId)
    }).subscribe({
      next: ({ projects, assets, jobs, tasks }) => {
        this._projects.set(projects);
        this._assets.set(assets);
        this._jobs.set(jobs);
        this._tasks.set(tasks);
        this._loading.set(false);
        this.syncPolling();
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudo cargar el espacio de trabajo de comunicaciones.');
        this._loading.set(false);
      }
    });
  }

  refreshJobs(): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this.api.listJobs(ministryId, this._selectedProjectId()).subscribe({
      next: (jobs) => {
        const knownAssetIds = new Set(this._assets().map((a) => a.id));
        const hasNewOutput = jobs.some(
          (j) => j.status === 'Completed' && j.outputAssetId !== null && !knownAssetIds.has(j.outputAssetId)
        );

        this._jobs.set(jobs);
        this.syncPolling();

        if (hasNewOutput) {
          this.refreshAssets();
        }
      },
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  refreshAssets(): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this.api.listAssets(ministryId, this._selectedProjectId()).subscribe({
      next: (assets) => this._assets.set(assets),
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  stopPolling(): void {
    if (this.pollingHandle !== null) {
      clearInterval(this.pollingHandle);
      this.pollingHandle = null;
    }
  }

  enqueueVideoCut(request: EnqueueVideoCutRequest): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._error.set(null);
    this.api.enqueueVideoCut(ministryId, request).subscribe({
      next: (job) => {
        this._jobs.update((list) => [job, ...list]);
        this.syncPolling();
      },
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  enqueueAudioAlign(request: EnqueueAudioAlignRequest): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._error.set(null);
    this.api.enqueueAudioAlign(ministryId, request).subscribe({
      next: (job) => {
        this._jobs.update((list) => [job, ...list]);
        this.syncPolling();
      },
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  enqueueBatchAudioNormalize(request: EnqueueBatchAudioNormalizeRequest, onQueued?: () => void): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._error.set(null);
    this.api.enqueueBatchAudioNormalize(ministryId, request).subscribe({
      next: (response) => {
        this._jobs.update((list) => [...response.jobs, ...list]);
        this.syncPolling();
        onQueued?.();
      },
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  inspectExternalMedia(sourceUrl: string): void {
    const ministryId = this._ministryId();
    if (!ministryId || this._inspectingMedia()) return;

    this._error.set(null);
    this._inspectingMedia.set(true);
    this.api.inspectExternalMedia(ministryId, { sourceUrl }).subscribe({
      next: (metadata) => {
        this._inspectedMedia.set(metadata);
        this._inspectingMedia.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._inspectedMedia.set(null);
        this._inspectingMedia.set(false);
        this._error.set(err.detail || 'No se pudo analizar el enlace proporcionado.');
      }
    });
  }

  clearInspectedMedia(): void {
    this._inspectedMedia.set(null);
  }

  enqueueExternalDownload(request: EnqueueExternalDownloadRequest, onQueued?: () => void): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._error.set(null);
    this.api.enqueueExternalDownload(ministryId, request).subscribe({
      next: (job) => {
        this._jobs.update((list) => [job, ...list]);
        this._inspectedMedia.set(null);
        this.syncPolling();
        onQueued?.();
      },
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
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

  uploadAsset(file: File, assetType: MediaAssetType): void {
    this.uploadAssets([file], assetType);
  }

  uploadAssets(files: readonly File[], explicitType?: MediaAssetType): void {
    const ministryId = this._ministryId();
    if (!ministryId || files.length === 0) return;

    this._error.set(null);
    this._uploadingCount.update((count) => count + files.length);

    for (const file of files) {
      const assetType: MediaAssetType =
        explicitType ??
        (file.type.startsWith('video/')
          ? 'Video'
          : file.type.startsWith('audio/')
            ? 'Audio'
            : file.type.startsWith('image/')
              ? 'Image'
              : 'Document');

      this.api.uploadAsset(ministryId, file, assetType, this._selectedProjectId()).subscribe({
        next: (asset) => {
          this._assets.update((list) => [asset, ...list]);
          this._uploadingCount.update((count) => Math.max(0, count - 1));
        },
        error: (err: ProblemDetailsError) => {
          this._error.set(err.detail);
          this._uploadingCount.update((count) => Math.max(0, count - 1));
        }
      });
    }
  }

  downloadAsset(assetId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    const fileName = this._assets().find((a) => a.id === assetId)?.fileName ?? `media-${assetId}`;

    this.api.downloadAssetBlob(ministryId, assetId).subscribe({
      next: (blob) => this.triggerBlobDownload(blob, fileName),
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  downloadAssetsZip(assetIds: readonly string[], archiveName = 'videos-normalizados.zip'): void {
    const ministryId = this._ministryId();
    if (!ministryId || assetIds.length === 0) return;

    this._error.set(null);
    this.api.downloadAssetsZipBlob(ministryId, assetIds, archiveName).subscribe({
      next: (blob) => this.triggerBlobDownload(blob, archiveName),
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  deleteAsset(assetId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId || this._deleting()) return;

    this._error.set(null);
    this._deleting.set(true);
    this.api.deleteAsset(ministryId, assetId).subscribe({
      next: () => {
        this._assets.update((list) => list.filter((a) => a.id !== assetId));
        this._deleting.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudo eliminar el archivo.');
        this._deleting.set(false);
      }
    });
  }

  deleteAssets(assetIds: readonly string[]): void {
    const ministryId = this._ministryId();
    if (!ministryId || assetIds.length === 0 || this._deleting()) return;

    this._error.set(null);
    this._deleting.set(true);
    const idSet = new Set(assetIds);
    this.api.deleteAssetsBatch(ministryId, assetIds).subscribe({
      next: () => {
        this._assets.update((list) => list.filter((a) => !idSet.has(a.id)));
        this._deleting.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudieron eliminar los archivos seleccionados.');
        this._deleting.set(false);
      }
    });
  }

  private triggerBlobDownload(blob: Blob, fileName: string): void {
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
  }

  private syncPolling(): void {
    if (this.hasActiveJobs() && this.pollingHandle === null) {
      this.pollingHandle = setInterval(() => this.refreshJobs(), 3000);
    } else if (!this.hasActiveJobs() && this.pollingHandle !== null) {
      this.stopPolling();
    }
  }
}
