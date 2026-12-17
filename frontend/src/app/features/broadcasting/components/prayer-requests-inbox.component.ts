import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { BadgeTone, StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { BroadcastPrayerRequest, PrayerRequestStatus } from '../models/broadcasting.models';

@Component({
  selector: 'app-prayer-requests-inbox',
  standalone: true,
  imports: [DatePipe, LoaderComponent, EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack">
      @if (loading()) {
        <app-loader mode="block" size="md" label="Cargando peticiones de oración..." />
      } @else if (prayers().length === 0) {
        <app-empty-state
          title="Sin peticiones de oración registradas"
          description="Las peticiones enviadas por la congregación desde /en-vivo aparecerán en esta bandeja pastoral." />
      } @else {
        @for (prayer of prayers(); track prayer.id) {
          <article class="card prayer-card">
            <div class="prayer-head">
              <div class="prayer-meta">
                <app-status-badge [label]="statusLabel(prayer.status)" [tone]="statusTone(prayer.status)" />
                <strong>{{ prayer.isAnonymous ? 'Anónimo' : (prayer.requesterName || 'Sin nombre') }}</strong>
                <span class="text-muted meta-text">· {{ prayer.broadcastTitle }}</span>
                <span class="text-muted meta-text">· {{ prayer.createdAtUtc | date: 'dd MMM yyyy, h:mm a' }}</span>
              </div>
              @if (prayer.contactInfo) {
                <span class="badge badge-neutral">Contacto: {{ prayer.contactInfo }}</span>
              }
            </div>

            <p class="prayer-body">{{ prayer.requestText }}</p>

            @if (canManage()) {
              <div class="prayer-actions">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  [disabled]="busy() || prayer.status === 'Reviewed'"
                  (click)="statusChanged.emit({ id: prayer.id, status: 'Reviewed' })">
                  Marcar revisada
                </button>
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  [disabled]="busy() || prayer.status === 'Prayed'"
                  (click)="statusChanged.emit({ id: prayer.id, status: 'Prayed' })">
                  Marcar orada
                </button>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  [disabled]="busy() || prayer.status === 'Archived'"
                  (click)="statusChanged.emit({ id: prayer.id, status: 'Archived' })">
                  Archivar
                </button>
              </div>
            }
          </article>
        }
      }
    </div>
  `,
  styles: [`
    .prayer-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .prayer-head,
    .prayer-meta,
    .prayer-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
    }

    .prayer-head {
      justify-content: space-between;
    }

    .meta-text {
      font-size: 0.85rem;
    }

    .prayer-body {
      margin: 0;
      color: var(--text-primary);
      line-height: 1.6;
      white-space: pre-line;
    }

    .prayer-actions {
      padding-top: var(--space-2);
      border-top: 1px solid var(--border-subtle);
    }
  `]
})
export class PrayerRequestsInboxComponent {
  readonly prayers = input.required<readonly BroadcastPrayerRequest[]>();
  readonly loading = input<boolean>(false);
  readonly busy = input<boolean>(false);
  readonly canManage = input<boolean>(false);

  readonly statusChanged = output<{ id: string; status: PrayerRequestStatus }>();

  protected statusLabel(status: PrayerRequestStatus): string {
    switch (status) {
      case 'Pending': return 'Pendiente';
      case 'Reviewed': return 'Revisada';
      case 'Prayed': return 'Orada';
      case 'Archived': return 'Archivada';
    }
  }

  protected statusTone(status: PrayerRequestStatus): BadgeTone {
    switch (status) {
      case 'Pending': return 'gold';
      case 'Reviewed': return 'info';
      case 'Prayed': return 'success';
      default: return 'neutral';
    }
  }
}
