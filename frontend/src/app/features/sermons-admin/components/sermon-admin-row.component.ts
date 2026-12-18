import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeTone, StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { SermonAdmin } from '../models/sermons-admin.models';

@Component({
  selector: 'app-sermon-admin-row',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card sermon-row">
      <div class="row-media">
        @if (sermon().thumbnailUrl; as thumb) {
          <img class="row-thumb" [src]="thumb" [alt]="sermon().title" loading="lazy" decoding="async" />
        } @else {
          <div class="row-thumb-placeholder font-heading">IBSS</div>
        }
      </div>

      <div class="row-content">
        <div class="row-badges">
          <app-status-badge [label]="statusLabel()" [tone]="statusTone()" />
          @if (sermon().isFeatured) {
            <app-status-badge label="Destacado en portada" tone="gold" />
          }
          @if (sermon().seriesTitle) {
            <span class="badge">{{ sermon().seriesTitle }}</span>
          }
          @if (sermon().videoPlatform !== 'None') {
            <span class="badge">{{ sermon().videoPlatform }}</span>
          }
        </div>

        <h3 class="row-title">{{ sermon().title }}</h3>

        <p class="row-meta text-muted">
          <span>{{ sermon().speakerName }}</span>
          <span>&middot;</span>
          <span>{{ sermon().preachedOn }}</span>
          @if (sermon().scriptureReference) {
            <span>&middot;</span>
            <span>{{ sermon().scriptureReference }}</span>
          }
          <span>&middot;</span>
          <span>{{ sermon().viewCount }} vistas</span>
        </p>
      </div>

      <div class="row-actions">
        @if (sermon().status === 'Published') {
          <a
            class="btn btn-secondary btn-sm"
            [routerLink]="['/sermones', sermon().slug]"
            target="_blank"
            rel="noopener noreferrer">
            Ver
          </a>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="busy()"
            (click)="copyLink.emit(sermon())">
            Copiar enlace
          </button>
        }

        @if (canManage()) {
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="busy()"
            (click)="edit.emit(sermon())">
            Editar
          </button>

          @if (sermon().status !== 'Published') {
            <button
              type="button"
              class="btn btn-primary btn-sm"
              [disabled]="busy()"
              (click)="publish.emit(sermon().id)">
              Publicar
            </button>
          } @else {
            <button
              type="button"
              class="btn btn-sm"
              [class.btn-gold]="!sermon().isFeatured"
              [class.btn-secondary]="sermon().isFeatured"
              [disabled]="busy()"
              (click)="toggleFeatured.emit(sermon())">
              {{ sermon().isFeatured ? 'Quitar destacado' : 'Destacar' }}
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="unpublish.emit(sermon().id)">
              Borrador
            </button>
          }

          @if (sermon().status !== 'Archived') {
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="busy()"
              (click)="archive.emit(sermon().id)">
              Archivar
            </button>
          }
        }

        @if (canDelete()) {
          <button
            type="button"
            class="btn btn-secondary btn-sm danger-btn"
            [disabled]="busy()"
            (click)="delete.emit(sermon())">
            Eliminar
          </button>
        }
      </div>
    </article>
  `,
  styles: [`
    .sermon-row {
      display: grid;
      grid-template-columns: 150px 1fr auto;
      gap: var(--space-5);
      align-items: center;
      padding: var(--space-4);
    }

    .row-media {
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-md);
      overflow: hidden;
      background-color: var(--surface-sidebar);
    }

    .row-thumb {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .row-thumb-placeholder {
      width: 100%;
      height: 100%;
      display: grid;
      place-items: center;
      color: var(--brand-sky);
      font-size: 0.9rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }

    .row-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      min-width: 0;
    }

    .row-badges {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .row-title {
      font-size: 1.05rem;
      color: var(--text-primary);
      line-height: 1.3;
    }

    .row-meta {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-size: 0.82rem;
    }

    .row-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    .danger-btn {
      color: var(--status-danger-text, #b42318);
      border-color: var(--status-danger-text, #b42318);
    }

    @media (max-width: 960px) {
      .sermon-row {
        grid-template-columns: 1fr;
        align-items: stretch;
      }

      .row-media {
        max-width: 240px;
      }

      .row-actions {
        justify-content: flex-start;
      }
    }
  `]
})
export class SermonAdminRowComponent {
  readonly sermon = input.required<SermonAdmin>();
  readonly canManage = input(false);
  readonly canDelete = input(false);
  readonly busy = input(false);

  readonly edit = output<SermonAdmin>();
  readonly publish = output<string>();
  readonly unpublish = output<string>();
  readonly archive = output<string>();
  readonly toggleFeatured = output<SermonAdmin>();
  readonly delete = output<SermonAdmin>();
  readonly copyLink = output<SermonAdmin>();

  protected readonly statusLabel = computed(() => {
    switch (this.sermon().status) {
      case 'Published':
        return 'Publicado';
      case 'Archived':
        return 'Archivado';
      default:
        return 'Borrador';
    }
  });

  protected readonly statusTone = computed<BadgeTone>(() => {
    switch (this.sermon().status) {
      case 'Published':
        return 'success';
      case 'Archived':
        return 'neutral';
      default:
        return 'info';
    }
  });
}
