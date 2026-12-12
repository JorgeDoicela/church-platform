import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MediaJob, MediaJobStatus, MediaJobType } from '../models/communications.models';
import { BadgeTone, StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';

interface ParsedJobMeta {
  readonly outputFileName: string | null;
  readonly batchId: string | null;
  readonly targetLufs: number | null;
}

interface CompletedBatchSummary {
  readonly batchId: string;
  readonly assetIds: readonly string[];
  readonly totalInBatch: number;
}

@Component({
  selector: 'app-media-jobs-panel',
  standalone: true,
  imports: [DatePipe, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card stack" aria-labelledby="jobs-heading">
      <div class="jobs-header">
        <div>
          <h2 id="jobs-heading" class="panel-title">Cola de procesamiento multimedia</h2>
          <p class="panel-description">Seguimiento en tiempo real de normalizaciones en lote, cortes y descargas.</p>
        </div>

        @if (completedBatches().length > 0) {
          <div class="batch-downloads">
            @for (batch of completedBatches(); track batch.batchId) {
              <button
                type="button"
                class="btn btn-primary btn-sm"
                (click)="downloadBatchZip.emit({ assetIds: batch.assetIds, archiveName: 'lote-' + batch.batchId.slice(0, 6) + '.zip' })">
                Descargar lote #{{ batch.batchId.slice(0, 6) }} ({{ batch.assetIds.length }}/{{ batch.totalInBatch }}) .zip
              </button>
            }
          </div>
        }
      </div>

      @if (jobs().length === 0) {
        <app-empty-state
          title="No hay trabajos en cola"
          description="Normaliza videos en lote, recorta clips o sincroniza audio para ver el progreso aquí." />
      } @else {
        <div class="stack-sm">
          @for (job of jobs(); track job.id) {
            @let meta = parseMeta(job.parametersJson);
            <article class="job-row">
              <div class="stack-sm">
                <div class="job-header">
                  <span class="job-type font-heading">{{ jobTypeLabel(job.jobType) }}</span>
                  <app-status-badge [label]="statusLabel(job.status)" [tone]="statusTone(job.status)" />
                  @if (meta.batchId) {
                    <span class="badge badge-neutral">Lote #{{ meta.batchId.slice(0, 6) }}</span>
                  }
                  @if (meta.targetLufs !== null) {
                    <span class="badge badge-info">{{ meta.targetLufs }} LUFS</span>
                  }
                </div>

                @if (meta.outputFileName) {
                  <strong class="job-filename">{{ meta.outputFileName }}</strong>
                }
                <span class="text-muted mono">{{ job.createdAtUtc | date: 'short' }}</span>

                @if (job.errorMessage) {
                  <span class="job-error">{{ job.errorMessage }}</span>
                }
              </div>

              <div class="job-progress">
                <div
                  class="progress-track"
                  role="progressbar"
                  [attr.aria-valuenow]="job.progressPercentage"
                  aria-valuemin="0"
                  aria-valuemax="100">
                  <div class="progress-fill" [style.width.%]="job.progressPercentage"></div>
                </div>
                <span class="mono progress-label">{{ job.progressPercentage }}%</span>
              </div>

              <div>
                @if (job.outputAssetId && job.status === 'Completed') {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="downloadOutput.emit(job.outputAssetId)">
                    Descargar
                  </button>
                }
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: [`
    .jobs-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .batch-downloads {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .job-row {
      display: grid;
      grid-template-columns: 1.5fr 1fr auto;
      align-items: center;
      gap: var(--space-4);
      padding: var(--space-4);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
    }

    .job-header {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .job-type {
      font-weight: 600;
      font-size: 0.9rem;
      color: var(--text-primary);
    }

    .job-filename {
      font-size: 0.86rem;
      color: var(--text-primary);
      word-break: break-word;
    }

    .job-error {
      font-size: 0.78rem;
      color: var(--status-danger-text);
    }

    .job-progress {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .progress-label {
      font-size: 0.75rem;
      min-width: 36px;
      text-align: right;
    }

    @media (max-width: 820px) {
      .job-row {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class MediaJobsPanelComponent {
  readonly jobs = input.required<MediaJob[]>();
  readonly downloadOutput = output<string>();
  readonly downloadBatchZip = output<{ assetIds: readonly string[]; archiveName: string }>();

  protected readonly completedBatches = computed<CompletedBatchSummary[]>(() => {
    const groups = new Map<string, { assetIds: string[]; total: number }>();

    for (const job of this.jobs()) {
      const meta = this.parseMeta(job.parametersJson);
      if (!meta.batchId) continue;

      const entry = groups.get(meta.batchId) ?? { assetIds: [], total: 0 };
      entry.total += 1;
      if (job.status === 'Completed' && job.outputAssetId) {
        entry.assetIds.push(job.outputAssetId);
      }
      groups.set(meta.batchId, entry);
    }

    return [...groups.entries()]
      .filter(([, value]) => value.assetIds.length >= 2)
      .map(([batchId, value]) => ({
        batchId,
        assetIds: value.assetIds,
        totalInBatch: value.total
      }));
  });

  protected parseMeta(parametersJson: string): ParsedJobMeta {
    try {
      const parsed = JSON.parse(parametersJson) as Record<string, unknown>;
      return {
        outputFileName: typeof parsed['outputFileName'] === 'string' ? parsed['outputFileName'] : null,
        batchId: typeof parsed['batchId'] === 'string' ? parsed['batchId'] : null,
        targetLufs: typeof parsed['targetLufs'] === 'number' ? parsed['targetLufs'] : null
      };
    } catch {
      return { outputFileName: null, batchId: null, targetLufs: null };
    }
  }

  protected jobTypeLabel(type: MediaJobType): string {
    switch (type) {
      case 'AudioNormalize': return 'Normalización de volumen';
      case 'VideoCut': return 'Corte de video';
      case 'AudioAlign': return 'Sincronización de audio';
      case 'ExternalDownload': return 'Descarga externa';
      default: return type;
    }
  }

  protected statusLabel(status: MediaJobStatus): string {
    switch (status) {
      case 'Queued': return 'En cola';
      case 'Processing': return 'Procesando';
      case 'Completed': return 'Completado';
      case 'Failed': return 'Error';
      case 'Cancelled': return 'Cancelado';
      default: return status;
    }
  }

  protected statusTone(status: MediaJobStatus): BadgeTone {
    switch (status) {
      case 'Completed': return 'success';
      case 'Processing': return 'info';
      case 'Queued': return 'warning';
      case 'Failed': return 'danger';
      default: return 'neutral';
    }
  }
}
