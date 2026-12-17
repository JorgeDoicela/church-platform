import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeTone, StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { BroadcastStatus, LiveBroadcast } from '../models/broadcasting.models';

@Component({
  selector: 'app-live-control-bar',
  standalone: true,
  imports: [DatePipe, RouterLink, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card broadcast-card">
      <div class="broadcast-main">
        @if (broadcast().thumbnailUrl) {
          <img
            class="thumb"
            [src]="broadcast().thumbnailUrl"
            [alt]="broadcast().title"
            loading="lazy" />
        } @else {
          <div class="thumb thumb-placeholder" aria-hidden="true">
            <span>{{ broadcast().seriesName || 'EN VIVO' }}</span>
          </div>
        }

        <div class="broadcast-info">
          <div class="meta-top">
            @if (broadcast().status === 'Live') {
              <span class="live-pill">
                <span class="live-dot" aria-hidden="true"></span>
                EN VIVO
              </span>
            } @else {
              <app-status-badge [label]="statusLabel(broadcast().status)" [tone]="statusTone(broadcast().status)" />
            }

            @if (broadcast().seriesName) {
              <span class="badge badge-neutral">{{ broadcast().seriesName }}</span>
            }

            @if (broadcast().isFeatured) {
              <app-status-badge label="Destacado" tone="gold" />
            }
          </div>

          <h3 class="broadcast-title">{{ broadcast().title }}</h3>

          <p class="broadcast-meta">
            @if (broadcast().speakerName) {
              <span>{{ broadcast().speakerName }}</span>
            }
            @if (broadcast().scriptureReference) {
              <span>· {{ broadcast().scriptureReference }}</span>
            }
            @if (broadcast().scheduledStartUtc) {
              <span>· {{ broadcast().scheduledStartUtc | date: 'dd MMM yyyy, h:mm a' }}</span>
            }
          </p>

          <div class="platform-list">
            @for (link of broadcast().platformLinks; track link.id) {
              <span class="badge" [class.badge-info]="link.isPrimary" [class.badge-neutral]="!link.isPrimary">
                {{ link.platform }}{{ link.isPrimary ? ' (Principal)' : '' }}
              </span>
            } @empty {
              <span class="text-muted empty-links">Sin enlaces de plataforma configurados</span>
            }
          </div>
        </div>
      </div>

      <div class="broadcast-actions">
        @if (canManage()) {
          @if (broadcast().status === 'Draft' || broadcast().status === 'Scheduled') {
            <button
              type="button"
              class="btn btn-gold btn-sm"
              [disabled]="busy() || broadcast().platformLinks.length === 0"
              (click)="goLive.emit(broadcast().id)">
              Iniciar En Vivo
            </button>
          }

          @if (broadcast().status === 'Live') {
            <button
              type="button"
              class="btn btn-primary btn-sm"
              [disabled]="busy()"
              (click)="end.emit(broadcast().id)">
              Finalizar transmisión
            </button>
          }

          @if (broadcast().status === 'Ended') {
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="archive.emit(broadcast().id)">
              Archivar
            </button>
          }

          <button type="button" class="btn btn-secondary btn-sm" (click)="edit.emit(broadcast())">
            Editar y enlaces
          </button>
        }

        <a
          class="btn btn-secondary btn-sm"
          [routerLink]="['/envivo', broadcast().slug]"
          target="_blank"
          rel="noopener noreferrer">
          Ver visor
        </a>

        <button type="button" class="btn btn-secondary btn-sm" (click)="copyLink.emit(broadcast().slug)">
          Copiar enlace
        </button>

        @if (canDelete() && broadcast().status !== 'Live') {
          <button
            type="button"
            class="btn btn-secondary btn-sm btn-danger-outline"
            [disabled]="busy()"
            (click)="delete.emit(broadcast().id)">
            Eliminar
          </button>
        }
      </div>
    </article>
  `,
  styles: [`
    .broadcast-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .broadcast-main {
      display: grid;
      grid-template-columns: 180px 1fr;
      gap: var(--space-4);
      align-items: start;
    }

    .thumb {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      border-radius: var(--radius-md);
      background-color: var(--surface-elevated);
    }

    .thumb-placeholder {
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: var(--brand-navy);
      color: var(--brand-white);
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: var(--space-3);
      text-align: center;
    }

    .broadcast-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      min-width: 0;
    }

    .meta-top,
    .platform-list,
    .broadcast-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
    }

    .live-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.28rem 0.78rem;
      border-radius: var(--radius-pill);
      background-color: var(--brand-navy);
      color: var(--brand-white);
      font-family: var(--font-heading);
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.07em;
    }

    .live-dot {
      width: 8px;
      height: 8px;
      border-radius: var(--radius-pill);
      background-color: var(--status-live);
    }

    .broadcast-title {
      margin: 0;
      font-size: 1.12rem;
      color: var(--text-primary);
    }

    .broadcast-meta {
      margin: 0;
      font-size: 0.875rem;
      color: var(--text-secondary);
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .empty-links {
      font-size: 0.82rem;
    }

    .broadcast-actions {
      padding-top: var(--space-3);
      border-top: 1px solid var(--border-subtle);
    }

    @media (max-width: 720px) {
      .broadcast-main {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class LiveControlBarComponent {
  readonly broadcast = input.required<LiveBroadcast>();
  readonly canManage = input<boolean>(false);
  readonly canDelete = input<boolean>(false);
  readonly busy = input<boolean>(false);

  readonly edit = output<LiveBroadcast>();
  readonly goLive = output<string>();
  readonly end = output<string>();
  readonly archive = output<string>();
  readonly delete = output<string>();
  readonly copyLink = output<string>();

  protected statusLabel(status: BroadcastStatus): string {
    switch (status) {
      case 'Draft': return 'Borrador';
      case 'Scheduled': return 'Programada';
      case 'Live': return 'En vivo';
      case 'Ended': return 'Finalizada';
      case 'Archived': return 'Archivada';
    }
  }

  protected statusTone(status: BroadcastStatus): BadgeTone {
    switch (status) {
      case 'Live': return 'gold';
      case 'Scheduled': return 'info';
      case 'Ended': return 'success';
      default: return 'neutral';
    }
  }
}
