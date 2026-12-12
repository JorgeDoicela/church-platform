import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EnqueueVideoCutRequest, MediaAsset } from '../models/communications.models';

@Component({
  selector: 'app-video-cutter-panel',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card" aria-labelledby="video-cut-heading">
      <h2 id="video-cut-heading" class="panel-title">Video Cutter</h2>
      <p class="panel-description">
        Define start and end timestamps in seconds. Processing executes asynchronously via FFmpeg on the server.
      </p>

      <form [formGroup]="form" (ngSubmit)="submit()" class="form-stack">
        <div class="field">
          <label for="cut-source">Source video asset</label>
          <select id="cut-source" formControlName="sourceAssetId">
            <option value="">Select a ready video...</option>
            @for (asset of videoAssets(); track asset.id) {
              <option [value]="asset.id">{{ asset.fileName }}</option>
            }
          </select>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="cut-start">Start (seconds)</label>
            <input id="cut-start" type="number" min="0" step="0.5" formControlName="startSeconds" />
          </div>
          <div class="field">
            <label for="cut-end">End (seconds)</label>
            <input id="cut-end" type="number" min="0.5" step="0.5" formControlName="endSeconds" />
          </div>
        </div>

        <div class="field">
          <label for="cut-output">Output file name</label>
          <input id="cut-output" type="text" formControlName="outputFileName" placeholder="sunday-sermon-clip.mp4" />
        </div>

        <label class="checkbox-row">
          <input type="checkbox" formControlName="losslessCopy" />
          <span>Stream copy (lossless, fast cut without re-encoding)</span>
        </label>

        <button type="submit" class="btn btn-primary" [disabled]="form.invalid || !isRangeValid()">
          Enqueue Video Cut
        </button>
      </form>
    </section>
  `
})
export class VideoCutterPanelComponent {
  private readonly fb = inject(FormBuilder);

  readonly videoAssets = input.required<MediaAsset[]>();
  readonly projectId = input<string | null>(null);
  readonly submitCut = output<EnqueueVideoCutRequest>();

  protected readonly form = this.fb.nonNullable.group({
    sourceAssetId: ['', Validators.required],
    startSeconds: [0, [Validators.required, Validators.min(0)]],
    endSeconds: [60, [Validators.required, Validators.min(0.5)]],
    losslessCopy: [true],
    outputFileName: ['clip-output.mp4', [Validators.required, Validators.maxLength(255)]]
  });

  protected isRangeValid(): boolean {
    const { startSeconds, endSeconds } = this.form.getRawValue();
    return endSeconds > startSeconds;
  }

  protected submit(): void {
    if (this.form.invalid || !this.isRangeValid()) {
      return;
    }

    const value = this.form.getRawValue();
    this.submitCut.emit({
      mediaProjectId: this.projectId(),
      sourceAssetId: value.sourceAssetId,
      startSeconds: value.startSeconds,
      endSeconds: value.endSeconds,
      losslessCopy: value.losslessCopy,
      outputFileName: value.outputFileName
    });
  }
}
