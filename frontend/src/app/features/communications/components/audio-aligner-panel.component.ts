import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EnqueueAudioAlignRequest, MediaAsset } from '../models/communications.models';

@Component({
  selector: 'app-audio-aligner-panel',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card" aria-labelledby="audio-align-heading">
      <h2 id="audio-align-heading" class="panel-title">Sincronizar audio externo</h2>
      <p class="panel-description">
        Reemplaza el audio de un video con una pista externa y ajusta su desfase en milisegundos.
      </p>

      <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
        <div class="field">
          <label for="align-video">Video</label>
          <select id="align-video" formControlName="videoAssetId">
            <option value="">Selecciona un video...</option>
            @for (asset of videoAssets(); track asset.id) {
              <option [value]="asset.id">{{ asset.fileName }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label for="align-audio">Pista de audio externa</label>
          <select id="align-audio" formControlName="audioAssetId">
            <option value="">Selecciona un audio...</option>
            @for (asset of audioAssets(); track asset.id) {
              <option [value]="asset.id">{{ asset.fileName }}</option>
            }
          </select>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="align-offset">Desfase (ms)</label>
            <input id="align-offset" type="number" formControlName="offsetMilliseconds" />
          </div>
          <div class="field">
            <label for="align-lufs">Volumen objetivo (LUFS)</label>
            <input id="align-lufs" type="number" step="0.5" formControlName="targetLufs" />
          </div>
        </div>

        <label class="checkbox-row">
          <input type="checkbox" formControlName="normalizeLoudness" />
          <span>Igualar volumen automáticamente (-14 LUFS recomendado)</span>
        </label>

        <div class="field">
          <label for="align-output">Nombre de salida</label>
          <input id="align-output" type="text" formControlName="outputFileName" placeholder="domingo-sincronizado.mp4" />
        </div>

        <button type="submit" class="btn btn-primary" [disabled]="form.invalid">
          Sincronizar audio
        </button>
      </form>
    </section>
  `
})
export class AudioAlignerPanelComponent {
  private readonly fb = inject(FormBuilder);

  readonly videoAssets = input.required<MediaAsset[]>();
  readonly audioAssets = input.required<MediaAsset[]>();
  readonly projectId = input<string | null>(null);
  readonly submitAlign = output<EnqueueAudioAlignRequest>();

  protected readonly form = this.fb.nonNullable.group({
    videoAssetId: ['', Validators.required],
    audioAssetId: ['', Validators.required],
    offsetMilliseconds: [0, [Validators.required, Validators.min(-600000), Validators.max(600000)]],
    normalizeLoudness: [true],
    targetLufs: [-14, [Validators.required, Validators.min(-36), Validators.max(-6)]],
    outputFileName: ['video-sincronizado.mp4', [Validators.required, Validators.maxLength(255)]]
  });

  protected submit(): void {
    if (this.form.invalid) {
      return;
    }

    const value = this.form.getRawValue();
    this.submitAlign.emit({
      mediaProjectId: this.projectId(),
      videoAssetId: value.videoAssetId,
      audioAssetId: value.audioAssetId,
      offsetMilliseconds: value.offsetMilliseconds,
      normalizeLoudness: value.normalizeLoudness,
      targetLufs: value.targetLufs,
      outputFileName: value.outputFileName
    });
  }
}
