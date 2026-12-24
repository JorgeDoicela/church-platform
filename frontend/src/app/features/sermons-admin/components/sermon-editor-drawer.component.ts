import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  CreateSermonRequest,
  ResolveSermonVideoUrlResponse,
  SermonAdmin,
  SermonSeriesAdmin,
  UpdateSermonRequest
} from '../models/sermons-admin.models';
import { SermonsAdminApiService } from '../services/sermons-admin-api.service';

@Component({
  selector: 'app-sermon-editor-drawer',
  standalone: true,
  imports: [FormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sermon-editor-drawer.component.html',
  styleUrl: './sermon-editor-drawer.component.scss',
  host: {
    '(document:keydown.escape)': 'closed.emit()'
  }
})
export class SermonEditorDrawerComponent implements OnInit {
  private readonly api = inject(SermonsAdminApiService);

  readonly ministryId = input.required<string>();
  readonly sermon = input<SermonAdmin | null>(null);
  readonly seriesList = input.required<readonly SermonSeriesAdmin[]>();
  readonly saving = input(false);

  readonly closed = output<void>();
  readonly created = output<CreateSermonRequest>();
  readonly updated = output<{ id: string; payload: UpdateSermonRequest }>();

  protected readonly knownSpeakers: readonly { readonly name: string; readonly role: string }[] = [
    { name: 'Pastor Adrián Muñoz', role: 'Pastor' },
    { name: 'Alex Rodrigo', role: 'Predicador' }
  ];

  protected readonly title = signal('');
  protected readonly summary = signal('');
  protected readonly speakerName = signal('');
  protected readonly speakerRole = signal('Pastor');
  protected readonly preachedOn = signal(new Date().toISOString().slice(0, 10));
  protected readonly seriesId = signal('');
  protected readonly scriptureReference = signal('');
  protected readonly bibleBook = signal('');
  protected readonly durationMinutes = signal<number | null>(null);
  protected readonly tagsText = signal('');
  protected readonly videoUrl = signal('');
  protected readonly thumbnailUrl = signal('');
  protected readonly audioUrl = signal('');
  protected readonly studyGuideUrl = signal('');
  protected readonly keyQuote = signal('');
  protected readonly notesMarkdown = signal('');
  protected readonly publishImmediately = signal(true);
  protected readonly isFeatured = signal(false);

  protected readonly resolving = signal(false);
  protected readonly resolvedMedia = signal<ResolveSermonVideoUrlResponse | null>(null);
  protected readonly resolveError = signal<string | null>(null);

  protected readonly uploadingImage = signal(false);
  protected readonly uploadHint = signal<string | null>(null);
  protected readonly uploadError = signal<string | null>(null);

  ngOnInit(): void {
    const existing = this.sermon();
    if (!existing) {
      return;
    }

    this.title.set(existing.title);
    this.summary.set(existing.summary);
    this.speakerName.set(existing.speakerName);
    this.speakerRole.set(existing.speakerRole);
    this.preachedOn.set(existing.preachedOn);
    this.seriesId.set(existing.seriesId ?? '');
    this.scriptureReference.set(existing.scriptureReference);
    this.bibleBook.set(existing.bibleBook);
    this.durationMinutes.set(existing.durationSeconds ? Math.round(existing.durationSeconds / 60) : null);
    this.tagsText.set(existing.tags.join(', '));
    this.videoUrl.set(existing.videoUrl ?? '');
    this.thumbnailUrl.set(existing.thumbnailUrl ?? '');
    this.audioUrl.set(existing.audioUrl ?? '');
    this.studyGuideUrl.set(existing.studyGuideUrl ?? '');
    this.keyQuote.set(existing.keyQuote);
    this.notesMarkdown.set(existing.notesMarkdown);
    this.isFeatured.set(existing.isFeatured);
  }

  protected onSpeakerNameChange(value: string): void {
    this.speakerName.set(value);
    const match = this.knownSpeakers.find(
      (speaker) => speaker.name.toLowerCase() === value.trim().toLowerCase()
    );
    if (match) {
      this.speakerRole.set(match.role);
    }
  }

  protected onResolveVideo(): void {
    const raw = this.videoUrl().trim();
    if (!raw) {
      return;
    }

    this.resolving.set(true);
    this.resolveError.set(null);

    this.api.resolveVideoUrl(this.ministryId(), raw).subscribe({
      next: (res) => {
        this.resolving.set(false);
        this.resolvedMedia.set(res);
        this.videoUrl.set(res.normalizedUrl);
        if (!this.title().trim() && res.suggestedTitle) {
          this.title.set(res.suggestedTitle);
        }
        if (!this.thumbnailUrl().trim() && res.suggestedThumbnailUrl) {
          this.thumbnailUrl.set(res.suggestedThumbnailUrl);
        }
      },
      error: (err: { error?: { detail?: string } }) => {
        this.resolving.set(false);
        this.resolvedMedia.set(null);
        this.resolveError.set(err?.error?.detail ?? 'No se pudo validar la URL del video.');
      }
    });
  }

  protected onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      return;
    }

    this.uploadingImage.set(true);
    this.uploadError.set(null);
    this.uploadHint.set(null);

    this.api.uploadImage(this.ministryId(), file, 'sermons', this.title() || file.name).subscribe({
      next: (res) => {
        this.uploadingImage.set(false);
        this.thumbnailUrl.set(res.url);
        const kb = Math.max(1, Math.round(res.sizeBytes / 1024));
        this.uploadHint.set(`Convertida a WebP optimizado (${kb} KB).`);
        if (input) {
          input.value = '';
        }
      },
      error: (err: { error?: { detail?: string } }) => {
        this.uploadingImage.set(false);
        this.uploadError.set(err?.error?.detail ?? 'No se pudo subir y convertir la imagen.');
        if (input) {
          input.value = '';
        }
      }
    });
  }

  protected onSubmit(): void {
    const tags = this.tagsText()
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const mins = this.durationMinutes();
    const durationSeconds = mins !== null && Number.isFinite(mins) && mins > 0 ? Math.round(mins * 60) : null;

    const basePayload = {
      title: this.title().trim(),
      summary: this.summary().trim() || null,
      speakerName: this.speakerName().trim(),
      speakerRole: this.speakerRole().trim() || null,
      preachedOn: this.preachedOn(),
      scriptureReference: this.scriptureReference().trim() || null,
      bibleBook: this.bibleBook().trim() || null,
      videoUrl: this.videoUrl().trim() || null,
      audioUrl: this.audioUrl().trim() || null,
      thumbnailUrl: this.thumbnailUrl().trim() || null,
      studyGuideUrl: this.studyGuideUrl().trim() || null,
      keyQuote: this.keyQuote().trim() || null,
      notesMarkdown: this.notesMarkdown().trim() || null,
      tags,
      durationSeconds,
      seriesId: this.seriesId() || null,
      liveBroadcastId: this.sermon()?.liveBroadcastId ?? null,
      isFeatured: this.isFeatured()
    };

    const existing = this.sermon();
    if (existing) {
      this.updated.emit({ id: existing.id, payload: basePayload });
    } else {
      this.created.emit({
        ...basePayload,
        customSlug: null,
        publishImmediately: this.publishImmediately()
      });
    }
  }
}
