import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { SermonSeriesAdmin } from '../models/sermons-admin.models';

@Component({
  selector: 'app-sermon-series-grid',
  standalone: true,
  imports: [EmptyStateComponent, LoaderComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stack" aria-live="polite">
      @if (loading()) {
        <app-loader mode="block" size="md" label="Cargando series..." />
      } @else if (series().length === 0) {
        <app-empty-state
          title="Aún no hay series creadas"
          description="Agrupa tus sermones en series expositivas (por ejemplo: Carta a los Hebreos, 1 Juan) para facilitar la navegación.">
          @if (canManage()) {
            <button type="button" class="btn btn-primary btn-sm" (click)="createRequested.emit()">
              Crear primera serie
            </button>
          }
        </app-empty-state>
      } @else {
        <div class="grid-3">
          @for (s of series(); track s.id) {
            <article class="card series-card stack-sm">
              <div class="series-card-top">
                <app-status-badge
                  [label]="s.status === 'Active' ? 'Activa' : s.status === 'Completed' ? 'Finalizada' : 'Archivada'"
                  [tone]="s.status === 'Active' ? 'success' : s.status === 'Completed' ? 'gold' : 'neutral'" />
                <span class="text-muted series-counts">
                  {{ s.publishedSermons }}/{{ s.totalSermons }} publicados
                </span>
              </div>

              <h3 class="series-title">{{ s.title }}</h3>
              @if (s.scriptureRange) {
                <span class="eyebrow">{{ s.scriptureRange }}</span>
              }
              @if (s.description) {
                <p class="text-muted series-desc">{{ s.description }}</p>
              }

              <div class="series-actions">
                @if (canManage()) {
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    [disabled]="busy()"
                    (click)="editRequested.emit(s)">
                    Editar
                  </button>
                }
                @if (canDelete()) {
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm danger-btn"
                    [disabled]="busy()"
                    (click)="deleteRequested.emit(s)">
                    Eliminar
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
    .series-card {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
    }

    .series-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
    }

    .series-counts {
      font-size: 0.78rem;
    }

    .series-title {
      font-size: 1.05rem;
      color: var(--text-primary);
    }

    .series-desc {
      font-size: 0.875rem;
      line-height: 1.6;
      flex: 1;
    }

    .series-actions {
      display: flex;
      gap: var(--space-2);
      padding-top: var(--space-3);
      border-top: 1px solid var(--border-subtle);
    }

    .danger-btn {
      color: var(--status-danger-text, #b42318);
      border-color: var(--status-danger-text, #b42318);
    }
  `]
})
export class SermonSeriesGridComponent {
  readonly series = input.required<readonly SermonSeriesAdmin[]>();
  readonly loading = input(false);
  readonly busy = input(false);
  readonly canManage = input(false);
  readonly canDelete = input(false);

  readonly createRequested = output<void>();
  readonly editRequested = output<SermonSeriesAdmin>();
  readonly deleteRequested = output<SermonSeriesAdmin>();
}
