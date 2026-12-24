import { ChangeDetectionStrategy, Component, OnChanges, SimpleChanges, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import {
  CreateBroadcastRequest,
  LiveBroadcast,
  LivePlatform,
  ResolveBroadcastUrlResponse,
  UpdateBroadcastRequest,
  UpsertPlatformLinkRequest
} from '../models/broadcasting.models';
import {
  chaptersJsonToText,
  ctasJsonToText,
  textToChaptersJson,
  textToCtasJson
} from '../utils/broadcast-metadata.util';

interface DraftPlatformLink {
  readonly platform: LivePlatform;
  readonly url: string;
  readonly supportsEmbed: boolean;
  readonly isPrimary: boolean;
  readonly chatEnabled: boolean;
}

@Component({
  selector: 'app-broadcast-editor-drawer',
  standalone: true,
  imports: [ReactiveFormsModule, LoaderComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer-panel card">
        <header class="drawer-header">
          <div>
            <span class="eyebrow">{{ editing() ? 'EDITAR TRANSMISIÓN' : 'NUEVA TRANSMISIÓN' }}</span>
            <h2 id="drawer-title" class="drawer-title">
              {{ editing() ? editing()!.title : 'Configurar transmisión en vivo' }}
            </h2>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" (click)="closed.emit()">Cerrar</button>
        </header>

        <div class="drawer-body stack">
          <section class="resolver-box">
            <label for="quick-url" class="field-label">
              Pegar enlace de YouTube, Facebook, TikTok, Instagram o Vimeo
            </label>
            <div class="resolver-row">
              <input
                id="quick-url"
                type="url"
                class="input"
                [value]="quickUrl()"
                (input)="onQuickUrlInput($event)"
                placeholder="https://www.youtube.com/watch?v=... o https://www.tiktok.com/@iglesia/live" />
              <button
                type="button"
                class="btn btn-primary btn-sm"
                [disabled]="resolvingUrl() || !quickUrl().trim()"
                (click)="onResolveClick()">
                @if (resolvingUrl()) {
                  <app-loader mode="inline" size="xs" tone="inherit" />
                } @else {
                  Validar y agregar
                }
              </button>
            </div>
            <p class="resolver-hint">
              Al validar un enlace de YouTube se autocompletan título y miniatura. Puedes sumar varias plataformas al mismo culto.
            </p>
          </section>

          <section class="stack-sm">
            <h3 class="section-subtitle">Enlaces de plataformas ({{ activeLinks().length }})</h3>
            @for (link of activeLinks(); track link.platform) {
              <div class="list-row link-row">
                <div class="link-copy">
                  <div class="link-badges">
                    <app-status-badge [label]="link.platform" [tone]="link.isPrimary ? 'info' : 'neutral'" />
                    @if (link.isPrimary) {
                      <app-status-badge label="Principal" tone="gold" />
                    }
                    @if (!link.supportsEmbed) {
                      <app-status-badge label="Tarjeta QR / Enlace" tone="neutral" />
                    }
                  </div>
                  <span class="mono link-url">{{ link.url }}</span>
                </div>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  [disabled]="saving()"
                  (click)="onRemoveLink(link.platform)">
                  Quitar
                </button>
              </div>
            } @empty {
              <p class="text-muted empty-hint">Aún no hay enlaces agregados. Pega al menos uno arriba para habilitar "Iniciar En Vivo".</p>
            }
          </section>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form-stack">
            <div class="field">
              <label for="bc-title">Título de la transmisión</label>
              <input id="bc-title" type="text" class="input" formControlName="title" placeholder="Ej. Culto Dominical — La Soberanía de Dios" />
            </div>

            <div class="grid-2">
              <div class="field">
                <label for="bc-speaker">Predicador</label>
                <input
                  id="bc-speaker"
                  type="text"
                  class="input"
                  list="broadcast-speakers-list"
                  formControlName="speakerName"
                  placeholder="Ej. Pastor Adrián Muñoz o Alex Rodrigo" />
                <datalist id="broadcast-speakers-list">
                  <option value="Pastor Adrián Muñoz"></option>
                  <option value="Alex Rodrigo"></option>
                </datalist>
              </div>
              <div class="field">
                <label for="bc-series">Serie bíblica</label>
                <input id="bc-series" type="text" class="input" formControlName="seriesName" placeholder="Ej. Epístola a los Romanos" />
              </div>
            </div>

            <div class="grid-2">
              <div class="field">
                <label for="bc-scripture">Pasaje bíblico</label>
                <input id="bc-scripture" type="text" class="input" formControlName="scriptureReference" placeholder="Ej. Romanos 8:28-39" />
              </div>
              <div class="field">
                <label for="bc-scheduled">Fecha y hora programada (local)</label>
                <input id="bc-scheduled" type="datetime-local" class="input" formControlName="scheduledStartLocal" />
              </div>
            </div>

            <div class="field">
              <label for="bc-thumb">URL de miniatura (opcional)</label>
              <input id="bc-thumb" type="url" class="input" formControlName="thumbnailUrl" placeholder="https://i.ytimg.com/vi/.../hqdefault.jpg" />
            </div>

            <div class="field">
              <label for="bc-desc">Descripción</label>
              <textarea id="bc-desc" rows="3" class="input" formControlName="description" placeholder="Resumen del culto o enseñanza..."></textarea>
            </div>

            @if (editing()) {
              <div class="field">
                <label for="bc-notes">Notas del sermón (opcional)</label>
                <textarea id="bc-notes" rows="3" class="input" formControlName="sermonNotesMarkdown" placeholder="Bosquejo, puntos clave o versículos..."></textarea>
              </div>

              <div class="grid-2">
                <div class="field">
                  <label for="bc-chapters">Capítulos (uno por línea: mm:ss Título)</label>
                  <textarea id="bc-chapters" rows="3" class="input mono" formControlName="chaptersText" placeholder="00:00 Alabanza&#10;32:15 Prédica"></textarea>
                </div>
                <div class="field">
                  <label for="bc-ctas">Botones CTA (Etiqueta | https://...)</label>
                  <textarea id="bc-ctas" rows="3" class="input mono" formControlName="ctasText" placeholder="Soy nuevo | https://ibss.doicela.dev"></textarea>
                </div>
              </div>
            }

            <div class="checks-row">
              <label class="checkbox-row">
                <input type="checkbox" formControlName="prayerRequestsEnabled" />
                <span>Habilitar peticiones de oración en vivo</span>
              </label>
              @if (editing()) {
                <label class="checkbox-row">
                  <input type="checkbox" formControlName="isFeatured" />
                  <span>Destacar en portada</span>
                </label>
              }
            </div>

            <footer class="drawer-footer">
              <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cancelar</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving()">
                @if (saving()) {
                  <app-loader mode="inline" size="xs" tone="inherit" />
                } @else {
                  {{ editing() ? 'Guardar cambios' : 'Crear transmisión' }}
                }
              </button>
            </footer>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 900;
      background-color: rgba(7, 26, 63, 0.56);
      display: flex;
      justify-content: flex-end;
      padding: var(--space-4);
    }

    .drawer-panel {
      width: min(680px, 100%);
      max-height: 92vh;
      display: flex;
      flex-direction: column;
      padding: 0;
      overflow: hidden;
      margin: auto 0;
    }

    .drawer-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-4);
      padding: var(--space-5) var(--space-6);
      border-bottom: 1px solid var(--border-subtle);
    }

    .drawer-title {
      margin: var(--space-1) 0 0;
      font-size: 1.25rem;
    }

    .drawer-body {
      padding: var(--space-5) var(--space-6);
      overflow-y: auto;
      flex: 1;
    }

    .resolver-box {
      padding: var(--space-4);
      border-radius: var(--radius-md);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .field-label {
      font-weight: 600;
      font-size: 0.875rem;
      color: var(--text-primary);
    }

    .resolver-row {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .resolver-row .input {
      flex: 1;
      min-width: 220px;
    }

    .resolver-hint,
    .empty-hint {
      margin: 0;
      font-size: 0.8rem;
      color: var(--text-secondary);
    }

    .section-subtitle {
      margin: 0;
      font-size: 0.95rem;
      color: var(--text-primary);
    }

    .link-row {
      justify-content: space-between;
      gap: var(--space-3);
    }

    .link-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      min-width: 0;
      flex: 1;
    }

    .link-badges {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .link-url {
      font-size: 0.78rem;
      color: var(--text-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .checks-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-4);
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
export class BroadcastEditorDrawerComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);

  readonly editing = input<LiveBroadcast | null>(null);
  readonly saving = input<boolean>(false);
  readonly resolvingUrl = input<boolean>(false);

  readonly closed = output<void>();
  readonly resolveRequested = output<string>();
  readonly createSubmitted = output<CreateBroadcastRequest>();
  readonly updateSubmitted = output<{ broadcastId: string; request: UpdateBroadcastRequest }>();
  readonly linkUpsertRequested = output<{ broadcastId: string; request: UpsertPlatformLinkRequest }>();
  readonly linkRemoveRequested = output<{ broadcastId: string; platform: LivePlatform }>();

  protected readonly quickUrl = signal('');
  protected readonly draftLinks = signal<DraftPlatformLink[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    speakerName: ['', [Validators.maxLength(160)]],
    seriesName: ['', [Validators.maxLength(160)]],
    scriptureReference: ['', [Validators.maxLength(160)]],
    scheduledStartLocal: [''],
    thumbnailUrl: ['', [Validators.maxLength(1000)]],
    description: ['', [Validators.maxLength(4000)]],
    sermonNotesMarkdown: ['', [Validators.maxLength(16000)]],
    chaptersText: [''],
    ctasText: [''],
    prayerRequestsEnabled: [true],
    isFeatured: [false]
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['editing']) {
      const current = this.editing();
      if (current) {
        this.form.reset({
          title: current.title,
          speakerName: current.speakerName,
          seriesName: current.seriesName,
          scriptureReference: current.scriptureReference,
          scheduledStartLocal: current.scheduledStartUtc ? this.toLocalDateTimeInput(current.scheduledStartUtc) : '',
          thumbnailUrl: current.thumbnailUrl ?? '',
          description: current.description,
          sermonNotesMarkdown: current.sermonNotesMarkdown,
          chaptersText: chaptersJsonToText(current.chaptersJson),
          ctasText: ctasJsonToText(current.ctasJson),
          prayerRequestsEnabled: current.prayerRequestsEnabled,
          isFeatured: current.isFeatured
        });
        this.draftLinks.set([]);
      } else {
        this.form.reset({
          title: '',
          speakerName: '',
          seriesName: '',
          scriptureReference: '',
          scheduledStartLocal: '',
          thumbnailUrl: '',
          description: '',
          sermonNotesMarkdown: '',
          chaptersText: '',
          ctasText: '',
          prayerRequestsEnabled: true,
          isFeatured: false
        });
        this.draftLinks.set([]);
      }
      this.quickUrl.set('');
    }
  }

  applyResolvedUrl(resolved: ResolveBroadcastUrlResponse): void {
    if (!this.form.controls.title.value.trim() && resolved.suggestedTitle) {
      this.form.controls.title.setValue(resolved.suggestedTitle);
    }
    if (!this.form.controls.thumbnailUrl.value.trim() && resolved.suggestedThumbnailUrl) {
      this.form.controls.thumbnailUrl.setValue(resolved.suggestedThumbnailUrl);
    }

    const current = this.editing();
    if (current) {
      this.linkUpsertRequested.emit({
        broadcastId: current.id,
        request: {
          url: resolved.normalizedUrl,
          expectedPlatform: resolved.platform,
          isPrimary: current.platformLinks.length === 0 && resolved.supportsEmbed,
          chatEnabled: resolved.supportsLiveChat,
          displayOrder: current.platformLinks.length
        }
      });
    } else {
      this.draftLinks.update((links) => {
        const filtered = links.filter((l) => l.platform !== resolved.platform);
        const isFirst = filtered.length === 0;
        return [
          ...filtered,
          {
            platform: resolved.platform,
            url: resolved.normalizedUrl,
            supportsEmbed: resolved.supportsEmbed,
            isPrimary: isFirst,
            chatEnabled: resolved.supportsLiveChat
          }
        ];
      });
    }

    this.quickUrl.set('');
  }

  protected activeLinks(): readonly DraftPlatformLink[] {
    const current = this.editing();
    if (current) {
      return current.platformLinks.map((l) => ({
        platform: l.platform,
        url: l.originalUrl,
        supportsEmbed: l.supportsEmbed,
        isPrimary: l.isPrimary,
        chatEnabled: l.chatEnabled
      }));
    }
    return this.draftLinks();
  }

  protected onQuickUrlInput(event: Event): void {
    this.quickUrl.set((event.target as HTMLInputElement).value);
  }

  protected onResolveClick(): void {
    const url = this.quickUrl().trim();
    if (url) {
      this.resolveRequested.emit(url);
    }
  }

  protected onRemoveLink(platform: LivePlatform): void {
    const current = this.editing();
    if (current) {
      this.linkRemoveRequested.emit({ broadcastId: current.id, platform });
    } else {
      this.draftLinks.update((links) => links.filter((l) => l.platform !== platform));
    }
  }

  protected onSubmit(): void {
    if (this.form.invalid) return;

    const raw = this.form.getRawValue();
    const scheduledStartUtc = raw.scheduledStartLocal
      ? new Date(raw.scheduledStartLocal).toISOString()
      : null;

    const current = this.editing();
    if (current) {
      this.updateSubmitted.emit({
        broadcastId: current.id,
        request: {
          title: raw.title.trim(),
          description: raw.description.trim() || null,
          speakerName: raw.speakerName.trim() || null,
          seriesName: raw.seriesName.trim() || null,
          scriptureReference: raw.scriptureReference.trim() || null,
          sermonNotesMarkdown: raw.sermonNotesMarkdown.trim() || null,
          thumbnailUrl: raw.thumbnailUrl.trim() || null,
          scheduledStartUtc,
          prayerRequestsEnabled: raw.prayerRequestsEnabled,
          isFeatured: raw.isFeatured,
          mediaProjectId: current.mediaProjectId,
          chaptersJson: textToChaptersJson(raw.chaptersText),
          ctasJson: textToCtasJson(raw.ctasText)
        }
      });
      return;
    }

    this.createSubmitted.emit({
      title: raw.title.trim(),
      description: raw.description.trim() || null,
      speakerName: raw.speakerName.trim() || null,
      seriesName: raw.seriesName.trim() || null,
      scriptureReference: raw.scriptureReference.trim() || null,
      thumbnailUrl: raw.thumbnailUrl.trim() || null,
      scheduledStartUtc,
      prayerRequestsEnabled: raw.prayerRequestsEnabled,
      platformLinks: this.draftLinks().map((l, idx) => ({
        url: l.url,
        expectedPlatform: l.platform,
        isPrimary: l.isPrimary,
        chatEnabled: l.chatEnabled,
        displayOrder: idx
      }))
    });
  }

  private toLocalDateTimeInput(isoUtc: string): string {
    const d = new Date(isoUtc);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
