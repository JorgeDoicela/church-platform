import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { EnqueueBatchAudioNormalizeRequest, MediaAsset } from '../models/communications.models';

interface LoudnessPreset {
  readonly id: 'streaming' | 'podcast' | 'broadcast' | 'custom';
  readonly label: string;
  readonly summary: string;
  readonly targetLufs: number;
  readonly truePeakDb: number;
  readonly loudnessRange: number;
  readonly audioBitrateKbps: number;
}

const LOUDNESS_PRESETS: readonly LoudnessPreset[] = [
  {
    id: 'streaming',
    label: 'YouTube y redes (-14 LUFS)',
    summary: 'Recomendado para prédicas y videos en YouTube, Facebook e Instagram.',
    targetLufs: -14,
    truePeakDb: -1.5,
    loudnessRange: 11,
    audioBitrateKbps: 192
  },
  {
    id: 'podcast',
    label: 'Podcast y voz (-16 LUFS)',
    summary: 'Ideal para sermones en audio y devocionales.',
    targetLufs: -16,
    truePeakDb: -1.5,
    loudnessRange: 9,
    audioBitrateKbps: 192
  },
  {
    id: 'broadcast',
    label: 'Televisión (-23 LUFS)',
    summary: 'Nivel estándar de transmisión con rango dinámico amplio.',
    targetLufs: -23,
    truePeakDb: -1.0,
    loudnessRange: 11,
    audioBitrateKbps: 256
  }
];

@Component({
  selector: 'app-batch-audio-normalizer-panel',
  standalone: true,
  imports: [ReactiveFormsModule, EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card normalizer-card stack" aria-labelledby="batch-norm-heading">
      <div class="panel-header">
        <div>
          <span class="eyebrow">NORMALIZACIÓN EN LOTE</span>
          <h2 id="batch-norm-heading" class="panel-title">Igualar volumen de varios videos</h2>
          <p class="panel-description">
            Nivela todos los videos o audios seleccionados al mismo volumen sin perder calidad de imagen.
          </p>
        </div>
      </div>

      <label
        class="dropzone"
        [class.is-dragging]="isDragging()"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)">
        <input
          type="file"
          multiple
          accept="video/*,audio/*"
          class="sr-only"
          (change)="onFilesPicked($event)" />
        <span class="dropzone-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </span>
        <div class="dropzone-copy">
          @if (uploadingCount() > 0) {
            <strong>Subiendo {{ uploadingCount() }} {{ uploadingCount() === 1 ? 'archivo' : 'archivos' }}...</strong>
            <span class="text-muted">Espera un momento mientras se preparan para normalizar.</span>
          } @else if (isDragging()) {
            <strong>Suelta los archivos aquí</strong>
            <span class="text-muted">Se cargarán y seleccionarán automáticamente.</span>
          } @else {
            <strong>Arrastra varios videos o audios aquí, o haz clic para seleccionarlos</strong>
            <span class="text-muted">Formatos compatibles: MP4, MOV, MKV, MP3, WAV, M4A (hasta 50 por lote).</span>
          }
        </div>
      </label>

      <div class="presets-block stack-sm">
        <span class="block-label">Perfil de volumen objetivo</span>
        <div class="preset-pills" role="group" aria-label="Perfiles de normalización">
          @for (preset of presets; track preset.id) {
            <button
              type="button"
              class="preset-pill"
              [class.is-selected]="selectedPresetId() === preset.id"
              (click)="applyPreset(preset)">
              {{ preset.label }}
            </button>
          }
          <button
            type="button"
            class="preset-pill"
            [class.is-selected]="selectedPresetId() === 'custom'"
            (click)="selectedPresetId.set('custom')">
            Personalizado
          </button>
        </div>
        @if (activePresetSummary(); as summary) {
          <p class="text-muted preset-hint">{{ summary }}</p>
        }
      </div>

      <div class="selection-block stack-sm">
        <div class="selection-bar">
          <span class="block-label">
            Archivos disponibles ({{ assets().length }}) · Seleccionados: <strong>{{ selectedIds().length }}</strong>
          </span>
          @if (assets().length > 0) {
            <div class="selection-actions">
              <button type="button" class="btn btn-secondary btn-sm" (click)="selectAll()">Seleccionar todos</button>
              @if (selectedIds().length > 0) {
                <button type="button" class="btn btn-secondary btn-sm" (click)="clearSelection()">Limpiar</button>
                @if (canDelete()) {
                  <button
                    type="button"
                    class="btn btn-danger-outline btn-sm"
                    [disabled]="deleting()"
                    (click)="onDeleteSelected()">
                    {{ deleting() ? 'Eliminando...' : 'Eliminar (' + selectedIds().length + ')' }}
                  </button>
                }
              }
            </div>
          }
        </div>

        @if (assets().length === 0) {
          <app-empty-state
            title="No hay videos ni audios cargados"
            description="Sube varios videos o pistas de audio con el botón superior para igualar su volumen en un solo lote." />
        } @else {
          <div class="asset-checklist">
            @for (asset of assets(); track asset.id) {
              <label class="asset-check-row" [class.is-checked]="isSelected(asset.id)">
                <input
                  type="checkbox"
                  [checked]="isSelected(asset.id)"
                  (change)="toggleAsset(asset.id)" />
                <div class="asset-info">
                  <strong class="asset-name">{{ asset.fileName }}</strong>
                  <span class="text-muted mono">{{ formatSize(asset.sizeBytes) }}</span>
                </div>
                <app-status-badge [label]="asset.assetType === 'Video' ? 'Video' : 'Audio'" tone="info" />
                @if (canDelete()) {
                  <button
                    type="button"
                    class="asset-delete-btn"
                    [disabled]="deleting()"
                    (click)="onDeleteSingle($event, asset.id)"
                    [attr.aria-label]="'Eliminar ' + asset.fileName"
                    title="Eliminar archivo">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                      <path d="M3 6h18" />
                      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    </svg>
                  </button>
                }
              </label>
            }
          </div>
        }
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" class="stack">
        @if (selectedPresetId() === 'custom') {
          <div class="grid-4">
            <div class="field">
              <label for="batch-lufs">Volumen objetivo (LUFS)</label>
              <input id="batch-lufs" type="number" step="0.5" formControlName="targetLufs" />
            </div>
            <div class="field">
              <label for="batch-tp">Pico máximo (dB)</label>
              <input id="batch-tp" type="number" step="0.1" formControlName="truePeakDb" />
            </div>
            <div class="field">
              <label for="batch-lra">Rango dinámico</label>
              <input id="batch-lra" type="number" step="0.5" formControlName="loudnessRange" />
            </div>
            <div class="field">
              <label for="batch-bitrate">Calidad de audio (kbps)</label>
              <input id="batch-bitrate" type="number" step="32" formControlName="audioBitrateKbps" />
            </div>
          </div>
        }

        <div class="submit-row">
          <div class="field suffix-field">
            <label for="batch-suffix">Sufijo de salida</label>
            <input id="batch-suffix" type="text" formControlName="outputSuffix" placeholder="-norm" />
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            [disabled]="form.invalid || selectedIds().length === 0 || uploadingCount() > 0">
            Normalizar {{ selectedIds().length }} {{ selectedIds().length === 1 ? 'archivo' : 'archivos' }}
          </button>
        </div>
      </form>
    </section>
  `,
  styles: [`
    .normalizer-card {
      border-radius: var(--radius-xl);
      padding: var(--space-6);
    }

    .panel-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .dropzone {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      padding: var(--space-5);
      border-radius: var(--radius-lg);
      border: 1.5px dashed var(--border-strong);
      background-color: var(--surface-canvas);
      cursor: pointer;
      transition: border-color var(--transition-fast), background-color var(--transition-fast);
    }

    .dropzone:hover,
    .dropzone.is-dragging {
      border-color: var(--accent-primary);
      background-color: var(--accent-soft);
    }

    .dropzone-icon {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-pill);
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      color: var(--accent-primary);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .dropzone-icon svg {
      width: 20px;
      height: 20px;
    }

    .dropzone-copy {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .dropzone-copy strong {
      font-size: 0.92rem;
      color: var(--text-primary);
    }

    .dropzone-copy span {
      font-size: 0.82rem;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    .block-label {
      font-family: var(--font-heading);
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .preset-pills {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .preset-pill {
      padding: 0.45rem 1rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-canvas);
      color: var(--text-secondary);
      font-family: var(--font-heading);
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color var(--transition-fast), color var(--transition-fast), border-color var(--transition-fast);
    }

    .preset-pill:hover {
      border-color: var(--accent-primary);
      color: var(--text-primary);
    }

    .preset-pill.is-selected {
      background-color: var(--accent-primary);
      border-color: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    .preset-hint {
      margin: 0;
      font-size: 0.84rem;
    }

    .selection-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .selection-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .btn-danger-outline {
      background-color: transparent;
      border-color: var(--status-danger-text);
      color: var(--status-danger-text);
    }

    .btn-danger-outline:hover:not(:disabled) {
      background-color: var(--status-danger-bg);
    }

    .asset-delete-btn {
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: var(--radius-pill);
      background: transparent;
      color: var(--text-secondary);
      display: grid;
      place-items: center;
      flex-shrink: 0;
      transition: background-color var(--transition-fast), color var(--transition-fast);
    }

    .asset-delete-btn:hover:not(:disabled) {
      background-color: var(--status-danger-bg);
      color: var(--status-danger-text);
    }

    .asset-delete-btn svg {
      width: 15px;
      height: 15px;
    }

    .asset-checklist {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: var(--space-2);
      max-height: 260px;
      overflow-y: auto;
      padding: var(--space-1);
    }

    .asset-check-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3);
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-canvas);
      cursor: pointer;
      transition: border-color var(--transition-fast), background-color var(--transition-fast);
    }

    .asset-check-row:hover,
    .asset-check-row.is-checked {
      border-color: var(--accent-primary);
      background-color: var(--accent-soft);
    }

    .asset-info {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }

    .asset-name {
      font-size: 0.86rem;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .submit-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .suffix-field {
      min-width: 220px;
      max-width: 280px;
      flex: 1;
    }
  `]
})
export class BatchAudioNormalizerPanelComponent {
  private readonly fb = inject(FormBuilder);

  readonly assets = input.required<readonly MediaAsset[]>();
  readonly projectId = input<string | null>(null);
  readonly uploadingCount = input(0);
  readonly canDelete = input(false);
  readonly deleting = input(false);

  readonly uploadFiles = output<readonly File[]>();
  readonly submitBatch = output<EnqueueBatchAudioNormalizeRequest>();
  readonly deleteAsset = output<string>();
  readonly deleteAssets = output<readonly string[]>();

  protected readonly presets = LOUDNESS_PRESETS;
  protected readonly selectedPresetId = signal<LoudnessPreset['id']>('streaming');
  protected readonly isDragging = signal(false);
  private readonly selectedSet = signal<ReadonlySet<string>>(new Set());
  private knownAssetIds = new Set<string>();
  private autoSelectIncoming = false;

  constructor() {
    effect(() => {
      const currentAssets = this.assets();
      if (this.autoSelectIncoming) {
        const newlyAdded = currentAssets
          .filter((a) => !this.knownAssetIds.has(a.id))
          .map((a) => a.id);

        if (newlyAdded.length > 0) {
          this.selectedSet.update((prev) => new Set([...prev, ...newlyAdded]));
        }

        if (this.uploadingCount() === 0) {
          this.autoSelectIncoming = false;
        }
      }

      this.knownAssetIds = new Set(currentAssets.map((a) => a.id));
    });
  }

  protected readonly selectedIds = computed(() => {
    const validIds = new Set(this.assets().map((a) => a.id));
    return [...this.selectedSet()].filter((id) => validIds.has(id));
  });

  protected readonly activePresetSummary = computed(() => {
    const current = this.selectedPresetId();
    if (current === 'custom') {
      return 'Ajusta los parámetros manualmente para casos especiales.';
    }
    return this.presets.find((p) => p.id === current)?.summary ?? null;
  });

  protected readonly form = this.fb.nonNullable.group({
    targetLufs: [-14, [Validators.required, Validators.min(-36), Validators.max(-6)]],
    truePeakDb: [-1.5, [Validators.required, Validators.min(-9), Validators.max(0)]],
    loudnessRange: [11, [Validators.required, Validators.min(1), Validators.max(20)]],
    audioBitrateKbps: [192, [Validators.required, Validators.min(96), Validators.max(320)]],
    outputSuffix: ['-norm', [Validators.required, Validators.maxLength(64)]]
  });

  protected applyPreset(preset: LoudnessPreset): void {
    this.selectedPresetId.set(preset.id);
    this.form.patchValue({
      targetLufs: preset.targetLufs,
      truePeakDb: preset.truePeakDb,
      loudnessRange: preset.loudnessRange,
      audioBitrateKbps: preset.audioBitrateKbps
    });
  }

  protected isSelected(assetId: string): boolean {
    return this.selectedSet().has(assetId);
  }

  protected toggleAsset(assetId: string): void {
    this.selectedSet.update((prev) => {
      const next = new Set(prev);
      if (next.has(assetId)) {
        next.delete(assetId);
      } else {
        next.add(assetId);
      }
      return next;
    });
  }

  protected selectAll(): void {
    this.selectedSet.set(new Set(this.assets().map((a) => a.id)));
  }

  protected clearSelection(): void {
    this.selectedSet.set(new Set());
  }

  protected onDeleteSingle(event: Event, assetId: string): void {
    event.preventDefault();
    event.stopPropagation();
    this.deleteAsset.emit(assetId);
  }

  protected onDeleteSelected(): void {
    const ids = this.selectedIds();
    if (ids.length === 0) {
      return;
    }
    this.deleteAssets.emit(ids);
    this.clearSelection();
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);

    const dropped = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
    const mediaFiles = dropped.filter((f) => f.type.startsWith('video/') || f.type.startsWith('audio/'));
    if (mediaFiles.length > 0) {
      this.autoSelectIncoming = true;
      this.uploadFiles.emit(mediaFiles);
    }
  }

  protected onFilesPicked(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const files = inputEl.files ? Array.from(inputEl.files) : [];
    if (files.length > 0) {
      this.autoSelectIncoming = true;
      this.uploadFiles.emit(files);
    }
    inputEl.value = '';
  }

  protected formatSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(0)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  protected submit(): void {
    const ids = this.selectedIds();
    if (this.form.invalid || ids.length === 0) {
      return;
    }

    const v = this.form.getRawValue();
    this.submitBatch.emit({
      mediaProjectId: this.projectId(),
      sourceAssetIds: ids,
      targetLufs: v.targetLufs,
      truePeakDb: v.truePeakDb,
      loudnessRange: v.loudnessRange,
      audioBitrateKbps: v.audioBitrateKbps,
      outputSuffix: v.outputSuffix
    });
    this.clearSelection();
  }
}
