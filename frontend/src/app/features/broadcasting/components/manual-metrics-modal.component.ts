import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { MetricPlatform, RecordManualMetricsRequest } from '../models/broadcasting.models';

@Component({
  selector: 'app-manual-metrics-modal',
  standalone: true,
  imports: [ReactiveFormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="manual-metrics-title">
      <div class="modal-panel card">
        <header class="modal-header">
          <div>
            <span class="eyebrow">CIERRE DE MÉTRICAS EXTERNAS</span>
            <h2 id="manual-metrics-title" class="modal-title">{{ broadcastTitle() }}</h2>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" (click)="closed.emit()">Cerrar</button>
        </header>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="modal-body form-stack">
          <div class="field">
            <label for="mm-platform">Plataforma</label>
            <select id="mm-platform" class="input" formControlName="platform">
              <option value="TikTok">TikTok Live</option>
              <option value="Instagram">Instagram Live</option>
              <option value="Facebook">Facebook Live</option>
              <option value="YouTube">YouTube (ajuste manual)</option>
              <option value="ManualTotal">Total consolidado manual</option>
            </select>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="mm-concurrent">Pico de espectadores concurrentes</label>
              <input id="mm-concurrent" type="number" min="0" class="input" formControlName="concurrentViewers" />
            </div>
            <div class="field">
              <label for="mm-views">Vistas totales</label>
              <input id="mm-views" type="number" min="0" class="input" formControlName="totalViews" />
            </div>
          </div>

          <div class="grid-3">
            <div class="field">
              <label for="mm-likes">Me gusta</label>
              <input id="mm-likes" type="number" min="0" class="input" formControlName="likesCount" />
            </div>
            <div class="field">
              <label for="mm-comments">Comentarios</label>
              <input id="mm-comments" type="number" min="0" class="input" formControlName="commentsCount" />
            </div>
            <div class="field">
              <label for="mm-shares">Compartidos</label>
              <input id="mm-shares" type="number" min="0" class="input" formControlName="sharesCount" />
            </div>
          </div>

          <footer class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving()">
              @if (saving()) {
                <app-loader mode="inline" size="xs" tone="inherit" />
              } @else {
                Guardar métricas
              }
            </button>
          </footer>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 950;
      background-color: rgba(7, 26, 63, 0.56);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: var(--space-4);
    }

    .modal-panel {
      width: min(560px, 100%);
      max-height: 92vh;
      padding: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-5) var(--space-6);
      border-bottom: 1px solid var(--border-subtle);
    }

    .modal-title {
      margin: var(--space-1) 0 0;
      font-size: 1.15rem;
    }

    .modal-body {
      padding: var(--space-5) var(--space-6);
      overflow-y: auto;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }
  `]
})
export class ManualMetricsModalComponent {
  private readonly fb = inject(FormBuilder);

  readonly broadcastTitle = input.required<string>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<RecordManualMetricsRequest>();

  protected readonly form = this.fb.nonNullable.group({
    platform: ['TikTok' as MetricPlatform, [Validators.required]],
    concurrentViewers: [0, [Validators.required, Validators.min(0)]],
    totalViews: [0, [Validators.required, Validators.min(0)]],
    likesCount: [0, [Validators.required, Validators.min(0)]],
    commentsCount: [0, [Validators.required, Validators.min(0)]],
    sharesCount: [0, [Validators.required, Validators.min(0)]]
  });

  protected onSubmit(): void {
    if (this.form.invalid) return;
    this.submitted.emit(this.form.getRawValue());
  }
}
