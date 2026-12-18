import { ChangeDetectionStrategy, Component, OnInit, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  CreateSermonSeriesRequest,
  SermonSeriesAdmin,
  SermonSeriesStatus,
  UpdateSermonSeriesRequest
} from '../models/sermons-admin.models';

@Component({
  selector: 'app-sermon-series-drawer',
  standalone: true,
  imports: [FormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closed.emit()'
  },
  template: `
    <div class="drawer-backdrop" (click)="closed.emit()">
      <section
        class="card drawer-panel"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="series() ? 'Editar serie' : 'Nueva serie'"
        (click)="$event.stopPropagation()">
        <header class="drawer-header">
          <div>
            <span class="eyebrow">{{ series() ? 'Editar serie' : 'Nueva serie de sermones' }}</span>
            <h2 class="drawer-title">{{ series() ? series()!.title : 'Crear serie bíblica' }}</h2>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" (click)="closed.emit()">Cerrar</button>
        </header>

        <form class="drawer-body form-stack" (ngSubmit)="onSubmit()">
          <div class="field">
            <label for="ser-title">Nombre de la serie *</label>
            <input
              id="ser-title"
              class="input"
              type="text"
              name="title"
              required
              maxlength="160"
              placeholder="Ej. Carta a los Hebreos"
              [ngModel]="title()"
              (ngModelChange)="title.set($event)" />
          </div>

          <div class="field">
            <label for="ser-range">Rango bíblico</label>
            <input
              id="ser-range"
              class="input"
              type="text"
              name="scriptureRange"
              maxlength="160"
              placeholder="Ej. Hebreos 1-13"
              [ngModel]="scriptureRange()"
              (ngModelChange)="scriptureRange.set($event)" />
          </div>

          <div class="field">
            <label for="ser-desc">Descripción</label>
            <textarea
              id="ser-desc"
              class="input"
              name="description"
              rows="3"
              maxlength="2000"
              placeholder="Objetivo o tema central de esta serie de enseñanzas..."
              [ngModel]="description()"
              (ngModelChange)="description.set($event)"></textarea>
          </div>

          <div class="field">
            <label for="ser-cover">URL de portada (opcional)</label>
            <input
              id="ser-cover"
              class="input"
              type="text"
              name="coverImageUrl"
              placeholder="https://... o /images/..."
              [ngModel]="coverImageUrl()"
              (ngModelChange)="coverImageUrl.set($event)" />
          </div>

          <div class="grid-2">
            @if (series()) {
              <div class="field">
                <label for="ser-status">Estado</label>
                <select
                  id="ser-status"
                  class="input"
                  name="status"
                  [ngModel]="status()"
                  (ngModelChange)="status.set($event)">
                  <option value="Active">Activa</option>
                  <option value="Completed">Finalizada</option>
                  <option value="Archived">Archivada</option>
                </select>
              </div>
            }

            <div class="field">
              <label for="ser-order">Orden de visualización</label>
              <input
                id="ser-order"
                class="input"
                type="number"
                name="displayOrder"
                min="0"
                [ngModel]="displayOrder()"
                (ngModelChange)="displayOrder.set($event)" />
            </div>
          </div>

          <footer class="drawer-footer">
            <button type="button" class="btn btn-secondary" [disabled]="saving()" (click)="closed.emit()">
              Cancelar
            </button>
            <button type="submit" class="btn btn-primary" [disabled]="saving() || !title().trim()">
              @if (saving()) {
                <app-loader mode="inline" size="xs" tone="inherit" />
                <span>Guardando...</span>
              } @else {
                <span>{{ series() ? 'Guardar serie' : 'Crear serie' }}</span>
              }
            </button>
          </footer>
        </form>
      </section>
    </div>
  `,
  styles: [`
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 90;
      background-color: rgba(var(--scrim-rgb), 0.56);
      backdrop-filter: blur(4px);
      display: flex;
      justify-content: flex-end;
      padding: var(--space-4);
    }

    .drawer-panel {
      width: min(540px, 100%);
      max-height: 92vh;
      display: flex;
      flex-direction: column;
      padding: 0;
      overflow: hidden;
    }

    .drawer-header {
      padding: var(--space-5) var(--space-6);
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
    }

    .drawer-title {
      font-size: 1.15rem;
      color: var(--text-primary);
      margin-top: var(--space-1);
    }

    .drawer-body {
      padding: var(--space-6);
      overflow-y: auto;
      flex: 1;
    }

    .drawer-footer {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }
  `]
})
export class SermonSeriesDrawerComponent implements OnInit {
  readonly series = input<SermonSeriesAdmin | null>(null);
  readonly saving = input(false);

  readonly closed = output<void>();
  readonly created = output<CreateSermonSeriesRequest>();
  readonly updated = output<{ id: string; payload: UpdateSermonSeriesRequest }>();

  protected readonly title = signal('');
  protected readonly scriptureRange = signal('');
  protected readonly description = signal('');
  protected readonly coverImageUrl = signal('');
  protected readonly status = signal<SermonSeriesStatus>('Active');
  protected readonly displayOrder = signal(0);

  ngOnInit(): void {
    const existing = this.series();
    if (!existing) {
      return;
    }

    this.title.set(existing.title);
    this.scriptureRange.set(existing.scriptureRange);
    this.description.set(existing.description);
    this.coverImageUrl.set(existing.coverImageUrl ?? '');
    this.status.set(existing.status);
    this.displayOrder.set(existing.displayOrder);
  }

  protected onSubmit(): void {
    const existing = this.series();
    if (existing) {
      this.updated.emit({
        id: existing.id,
        payload: {
          title: this.title().trim(),
          description: this.description().trim() || null,
          scriptureRange: this.scriptureRange().trim() || null,
          coverImageUrl: this.coverImageUrl().trim() || null,
          status: this.status(),
          displayOrder: Math.max(0, Number(this.displayOrder()) || 0)
        }
      });
    } else {
      this.created.emit({
        title: this.title().trim(),
        description: this.description().trim() || null,
        scriptureRange: this.scriptureRange().trim() || null,
        coverImageUrl: this.coverImageUrl().trim() || null,
        displayOrder: Math.max(0, Number(this.displayOrder()) || 0),
        customSlug: null
      });
    }
  }
}
