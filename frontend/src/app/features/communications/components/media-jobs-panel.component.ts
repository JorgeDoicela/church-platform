import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MediaJob, MediaJobStatus } from '../models/communications.models';
import { BadgeTone, StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';

@Component({
  selector: 'app-media-jobs-panel',
  standalone: true,
  imports: [DatePipe, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card stack" aria-labelledby="jobs-heading">
      <h2 id="jobs-heading" class="panel-title">Media Processing Queue</h2>

      @if (jobs().length === 0) {
        <app-empty-state
          title="No media jobs queued"
          description="Cut videos, align audio tracks or enqueue external downloads to see progress here." />
      } @else {
        <div class="stack-sm">
          @for (job of jobs(); track job.id) {
            <article class="job-row">
              <div class="stack-sm">
                <div class="job-header">
                  <span class="job-type font-heading">{{ job.jobType }}</span>
                  <app-status-badge [label]="job.status" [tone]="statusTone(job.status)" />
                </div>
                <span class="text-muted mono">{{ job.createdAtUtc | date: 'short' }}</span>
                @if (job.errorMessage) {
                  <span class="job-error">{{ job.errorMessage }}</span>
                }
              </div>

              <div class="job-progress">
                <div class="progress-track" role="progressbar" [attr.aria-valuenow]="job.progressPercentage" aria-valuemin="0" aria-valuemax="100">
                  <div class="progress-fill" [style.width.%]="job.progressPercentage"></div>
                </div>
                <span class="mono progress-label">{{ job.progressPercentage }}%</span>
              </div>

              <div>
                @if (job.outputAssetId && job.status === 'Completed') {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="downloadOutput.emit(job.outputAssetId)">
                    Download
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
    .job-row {
      display: grid;
      grid-template-columns: 1.4fr 1fr auto;
      align-items: center;
      gap: var(--space-4);
      padding: var(--space-3);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
    }
    .job-header { display: flex; align-items: center; gap: var(--space-2); }
    .job-type { font-weight: 600; font-size: 0.9rem; }
    .job-error { font-size: 0.75rem; color: var(--status-danger-text); }
    .job-progress { display: flex; align-items: center; gap: var(--space-2); }
    .progress-label { font-size: 0.75rem; min-width: 36px; text-align: right; }
  `]
})
export class MediaJobsPanelComponent {
  readonly jobs = input.required<MediaJob[]>();
  readonly downloadOutput = output<string>();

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
