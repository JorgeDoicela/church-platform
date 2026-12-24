import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import {
  EnqueueExternalDownloadRequest,
  ExternalDownloadMode,
  ExternalMediaMetadata,
  ExternalMediaPlatform,
  VideoQualityPreset
} from '../models/communications.models';

interface DownloadModeOption {
  readonly id: ExternalDownloadMode;
  readonly label: string;
  readonly extension: string;
}

interface QualityOption {
  readonly id: VideoQualityPreset;
  readonly label: string;
  readonly maxHeight: number | null;
}

const MODE_OPTIONS: readonly DownloadModeOption[] = [
  { id: 'VideoMp4', label: 'Video MP4', extension: '.mp4' },
  { id: 'AudioMp3', label: 'Solo audio MP3', extension: '.mp3' },
  { id: 'AudioM4a', label: 'Solo audio M4A', extension: '.m4a' }
];

const QUALITY_OPTIONS: readonly QualityOption[] = [
  { id: 'Best', label: 'Mejor disponible', maxHeight: null },
  { id: 'P1080', label: '1080p Full HD', maxHeight: 1080 },
  { id: 'P720', label: '720p HD', maxHeight: 720 },
  { id: 'P480', label: '480p Ligero', maxHeight: 480 }
];

@Component({
  selector: 'app-social-video-downloader-panel',
  standalone: true,
  imports: [ReactiveFormsModule, LoaderComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './social-video-downloader-panel.component.scss',
  template: `
    <section class="card downloader-card stack" aria-labelledby="social-dl-heading">
      <div class="panel-header">
        <div>
          <span class="eyebrow">DESCARGA DE REDES SOCIALES</span>
          <h2 id="social-dl-heading" class="panel-title">Descargar video de YouTube o Facebook</h2>
          <p class="panel-description">
            Pega el enlace público de YouTube o Facebook para obtener el video en MP4 o extraer solo el audio para editarlo.
          </p>
        </div>

        @if (detectedPlatform(); as platform) {
          <app-status-badge
            [label]="platform === 'YouTube' ? 'YouTube detectado' : 'Facebook detectado'"
            [tone]="platform === 'YouTube' ? 'danger' : 'info'" />
        }
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" class="stack" novalidate>
        <div class="url-row">
          <div class="field url-field">
            <label for="social-source-url">Enlace del video (YouTube o Facebook)</label>
            <input
              id="social-source-url"
              type="url"
              class="input"
              formControlName="sourceUrl"
              placeholder="https://www.youtube.com/watch?v=... o https://www.facebook.com/watch/?v=..."
              (input)="onUrlChanged()" />
          </div>

          <button
            type="button"
            class="btn btn-secondary inspect-btn"
            [disabled]="!canInspect() || inspecting()"
            (click)="onInspect()">
            @if (inspecting()) {
              <app-loader mode="inline" size="xs" tone="inherit" label="Analizando..." />
            } @else {
              Analizar enlace
            }
          </button>
        </div>

        @if (urlWarning(); as warning) {
          <p class="field-hint-danger" role="alert">{{ warning }}</p>
        }

        @if (metadata(); as info) {
          <div class="preview-card">
            @if (info.thumbnailUrl) {
              <img
                class="preview-thumb"
                [src]="info.thumbnailUrl"
                [alt]="info.title"
                loading="lazy"
                decoding="async" />
            }
            <div class="preview-body">
              <div class="preview-meta">
                <app-status-badge [label]="info.platform" [tone]="info.platform === 'YouTube' ? 'danger' : 'info'" />
                @if (info.durationSeconds) {
                  <span class="text-muted mono">{{ formatDuration(info.durationSeconds) }}</span>
                }
              </div>
              <h3 class="preview-title">{{ info.title }}</h3>
              @if (info.channelName) {
                <p class="text-muted preview-channel">{{ info.channelName }}</p>
              }
              @if (info.availableHeights.length > 0) {
                <p class="text-muted preview-heights">
                  Calidades disponibles: {{ formatHeights(info.availableHeights) }}
                </p>
              }
            </div>
          </div>
        }

        <div class="options-grid">
          <div class="stack-sm">
            <span class="block-label">Formato de descarga</span>
            <div class="option-pills" role="group" aria-label="Formato de descarga">
              @for (mode of modeOptions; track mode.id) {
                <button
                  type="button"
                  class="option-pill"
                  [class.is-selected]="selectedMode() === mode.id"
                  (click)="selectMode(mode.id)">
                  {{ mode.label }}
                </button>
              }
            </div>
          </div>

          @if (selectedMode() === 'VideoMp4') {
            <div class="stack-sm">
              <span class="block-label">Calidad máxima de video</span>
              <div class="option-pills" role="group" aria-label="Calidad de video">
                @for (quality of qualityOptions; track quality.id) {
                  <button
                    type="button"
                    class="option-pill"
                    [class.is-selected]="selectedQuality() === quality.id"
                    (click)="selectedQuality.set(quality.id)">
                    {{ quality.label }}
                  </button>
                }
              </div>
            </div>
          }
        </div>

        <div class="submit-row">
          <div class="field filename-field">
            <label for="social-output-name">Nombre del archivo (opcional)</label>
            <input
              id="social-output-name"
              type="text"
              class="input"
              formControlName="outputFileName"
              placeholder="Se asigna automáticamente con el título del video" />
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            [disabled]="!canSubmit() || inspecting()">
            {{ selectedMode() === 'VideoMp4' ? 'Descargar video' : 'Descargar audio' }}
          </button>
        </div>
      </form>
    </section>
  `
})
export class SocialVideoDownloaderPanelComponent {
  private readonly fb = inject(FormBuilder);

  readonly projectId = input<string | null>(null);
  readonly inspecting = input(false);
  readonly metadata = input<ExternalMediaMetadata | null>(null);

  readonly inspectUrl = output<string>();
  readonly clearMetadata = output<void>();
  readonly submitDownload = output<EnqueueExternalDownloadRequest>();

  protected readonly modeOptions = MODE_OPTIONS;
  protected readonly qualityOptions = QUALITY_OPTIONS;
  protected readonly selectedMode = signal<ExternalDownloadMode>('VideoMp4');
  protected readonly selectedQuality = signal<VideoQualityPreset>('P1080');
  private readonly urlValue = signal('');

  protected readonly form = this.fb.nonNullable.group({
    sourceUrl: ['', [Validators.required, Validators.maxLength(2048)]],
    outputFileName: ['', [Validators.maxLength(255)]]
  });

  protected readonly detectedPlatform = computed<ExternalMediaPlatform | null>(() => {
    const raw = this.urlValue().trim();
    if (!raw) return null;

    try {
      const host = new URL(raw).hostname.toLowerCase();
      if (
        host === 'youtube.com' ||
        host === 'www.youtube.com' ||
        host === 'm.youtube.com' ||
        host === 'music.youtube.com' ||
        host === 'youtu.be' ||
        host === 'www.youtu.be'
      ) {
        return 'YouTube';
      }

      if (
        host === 'facebook.com' ||
        host === 'www.facebook.com' ||
        host === 'm.facebook.com' ||
        host === 'web.facebook.com' ||
        host === 'fb.watch' ||
        host === 'www.fb.watch'
      ) {
        return 'Facebook';
      }
    } catch {
      return null;
    }

    return null;
  });

  protected readonly urlWarning = computed<string | null>(() => {
    const raw = this.urlValue().trim();
    if (!raw || raw.length < 10) return null;

    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return 'El enlace debe comenzar con http:// o https://.';
      }
    } catch {
      return null;
    }

    if (this.detectedPlatform() === null) {
      return 'Ingresa un enlace válido de YouTube (youtube.com / youtu.be) o Facebook (facebook.com / fb.watch).';
    }

    return null;
  });

  protected readonly canInspect = computed(() => this.detectedPlatform() !== null);
  protected readonly canSubmit = computed(() => this.detectedPlatform() !== null && this.form.valid);

  constructor() {
    effect(() => {
      const info = this.metadata();
      if (!info) return;

      const currentName = this.form.controls.outputFileName.value.trim();
      if (!currentName) {
        this.form.controls.outputFileName.setValue(this.applyExtension(info.suggestedFileName, this.selectedMode()));
      }
    });
  }

  protected onUrlChanged(): void {
    this.urlValue.set(this.form.controls.sourceUrl.value);
    if (this.metadata()) {
      this.clearMetadata.emit();
      this.form.controls.outputFileName.setValue('');
    }
  }

  protected selectMode(mode: ExternalDownloadMode): void {
    this.selectedMode.set(mode);
    const currentName = this.form.controls.outputFileName.value.trim();
    if (currentName) {
      this.form.controls.outputFileName.setValue(this.applyExtension(currentName, mode));
    }
  }

  protected onInspect(): void {
    const url = this.form.controls.sourceUrl.value.trim();
    if (!url || !this.canInspect()) {
      return;
    }

    this.inspectUrl.emit(url);
  }

  protected submit(): void {
    if (!this.canSubmit()) {
      this.form.markAllAsTouched();
      return;
    }

    const url = this.form.controls.sourceUrl.value.trim();
    const customName = this.form.controls.outputFileName.value.trim();
    const info = this.metadata();

    this.submitDownload.emit({
      mediaProjectId: this.projectId(),
      sourceUrl: url,
      outputFileName: customName ? this.applyExtension(customName, this.selectedMode()) : null,
      mode: this.selectedMode(),
      quality: this.selectedQuality(),
      mediaTitle: info?.title ?? null
    });

    this.form.reset({ sourceUrl: '', outputFileName: '' });
    this.urlValue.set('');
  }

  protected formatDuration(seconds: number): string {
    const total = Math.max(0, Math.round(seconds));
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
  }

  protected formatHeights(heights: readonly number[]): string {
    return heights
      .slice(0, 5)
      .map((h) => `${h}p`)
      .join(' · ');
  }

  private applyExtension(fileName: string, mode: ExternalDownloadMode): string {
    const targetExt = this.modeOptions.find((m) => m.id === mode)?.extension ?? '.mp4';
    const base = fileName.replace(/\.(mp4|mp3|m4a|webm|mkv|mov)$/i, '').trim();
    return base ? `${base}${targetExt}` : fileName;
  }
}
