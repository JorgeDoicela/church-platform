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
      <h2 id="audio-align-heading" class="panel-title">Audio Alignment & Loudness</h2>
      <p class="panel-description">
        Synchronize an external audio track against a video asset using millisecond offset and optional EBU R128 loudness normalization.
      </p>

      <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
        <div class="field">
          <label for="align-video">Video asset</label>
          <select id="align-video" formControlName="videoAssetId">
            <option value="">Select video...</option>
            @for (asset of videoAssets(); track asset.id) {
              <option [value]="asset.id">{{ asset.fileName }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label for="align-audio">External audio track</label>
          <select id="align-audio" formControlName="audioAssetId">
            <option value="">Select audio...</option>
            @for (asset of audioAssets(); track asset.id) {
              <option [value]="asset.id">{{ asset.fileName }}</option>
            }
          </select>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="align-offset">Offset (milliseconds)</label>
            <input id="align-offset" type="number" formControlName="offsetMilliseconds" />
          </div>
          <div class="field">
            <label for="align-lufs">Target LUFS</label>
            <input id="align-lufs" type="number" step="0.5" formControlName="targetLufs" />
          </div>
        </div>

        <label class="checkbox-row">
          <input type="checkbox" formControlName="normalizeLoudness" />
          <span>Normalize loudness (recommended -14 LUFS for streaming)</span>
        </label>

        <div class="field">
          <label for="align-output">Output file name</label>
          <input id="align-output" type="text" formControlName="outputFileName" placeholder="sunday-aligned.mp4" />
        </div>

        <button type="submit" class="btn btn-primary" [disabled]="form.invalid">
          Enqueue Audio Alignment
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
    outputFileName: ['aligned-output.mp4', [Validators.required, Validators.maxLength(255)]]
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
