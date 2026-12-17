import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { PublicBroadcast } from '../models/live.models';
import { PublicBroadcastApiService } from '../services/public-broadcast-api.service';

interface BroadcastChapter {
  readonly seconds: number;
  readonly title: string;
}

interface BroadcastCta {
  readonly label: string;
  readonly url: string;
  readonly style?: 'primary' | 'secondary' | 'gold';
}

type PanelTab = 'notes' | 'prayer';

@Component({
  selector: 'app-live-engagement-panel',
  standalone: true,
  imports: [ReactiveFormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card engagement-panel">
      <nav class="tabs" role="tablist" aria-label="Participación y recursos del culto">
        <button
          type="button"
          role="tab"
          class="tab"
          [class.active]="activeTab() === 'notes'"
          (click)="activeTab.set('notes')">
          Notas y Capítulos
        </button>
        @if (broadcast().prayerRequestsEnabled) {
          <button
            type="button"
            role="tab"
            class="tab"
            [class.active]="activeTab() === 'prayer'"
            (click)="activeTab.set('prayer')">
            Petición de Oración
          </button>
        }
      </nav>

      @if (activeTab() === 'notes') {
        <div class="stack">
          @if (chapters().length > 0) {
            <div class="stack-sm">
              <h3 class="section-title">Marcadores de tiempo</h3>
              <div class="chapter-list">
                @for (ch of chapters(); track ch.seconds) {
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    (click)="chapterSelected.emit(ch.seconds)">
                    <span class="mono">{{ formatTime(ch.seconds) }}</span> · {{ ch.title }}
                  </button>
                }
              </div>
            </div>
          }

          @if (broadcast().sermonNotesMarkdown) {
            <div class="stack-sm">
              <h3 class="section-title">Notas del mensaje</h3>
              <p class="notes-text">{{ broadcast().sermonNotesMarkdown }}</p>
            </div>
          } @else if (broadcast().description) {
            <div class="stack-sm">
              <h3 class="section-title">Acerca de esta transmisión</h3>
              <p class="notes-text">{{ broadcast().description }}</p>
            </div>
          }

          @if (ctas().length > 0) {
            <div class="cta-row">
              @for (cta of ctas(); track cta.label) {
                <a
                  class="btn btn-sm"
                  [class.btn-gold]="cta.style === 'gold'"
                  [class.btn-primary]="cta.style === 'primary' || !cta.style"
                  [class.btn-secondary]="cta.style === 'secondary'"
                  [href]="cta.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  (click)="ctaClicked.emit(cta.label)">
                  {{ cta.label }}
                </a>
              }
            </div>
          }
        </div>
      } @else {
        <form [formGroup]="prayerForm" (ngSubmit)="onSubmitPrayer()" class="form-stack">
          @if (submitted()) {
            <div class="success-banner" role="status">
              Tu petición de oración fue recibida por nuestro equipo pastoral. Estaremos orando por ti.
            </div>
          }

          @if (submitError()) {
            <div class="alert-error" role="alert">{{ submitError() }}</div>
          }

          <label class="checkbox-row">
            <input type="checkbox" formControlName="isAnonymous" />
            <span>Enviar de forma anónima</span>
          </label>

          @if (!prayerForm.controls.isAnonymous.value) {
            <div class="grid-2">
              <div class="field">
                <label for="prayer-name">Tu nombre (opcional)</label>
                <input id="prayer-name" type="text" class="input" formControlName="requesterName" placeholder="Nombre y apellido" />
              </div>
              <div class="field">
                <label for="prayer-contact">Contacto (opcional)</label>
                <input id="prayer-contact" type="text" class="input" formControlName="contactInfo" placeholder="Correo o WhatsApp si deseas seguimiento" />
              </div>
            </div>
          }

          <div class="field">
            <label for="prayer-text">¿Cómo podemos orar por ti hoy?</label>
            <textarea
              id="prayer-text"
              rows="4"
              class="input"
              formControlName="requestText"
              placeholder="Escribe aquí tu petición o motivo de gratitud..."></textarea>
          </div>

          <input
            type="text"
            class="honeypot-field"
            tabindex="-1"
            autocomplete="off"
            aria-hidden="true"
            formControlName="website" />

          <div>
            <button type="submit" class="btn btn-primary" [disabled]="prayerForm.invalid || submitting()">
              @if (submitting()) {
                <app-loader mode="inline" size="xs" tone="inherit" />
              } @else {
                Enviar petición de oración
              }
            </button>
          </div>
        </form>
      }
    </section>
  `,
  styles: [`
    .engagement-panel {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .section-title {
      margin: 0;
      font-size: 0.98rem;
      color: var(--text-primary);
    }

    .chapter-list,
    .cta-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .notes-text {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.65;
      white-space: pre-line;
    }

    .success-banner {
      padding: var(--space-3) var(--space-4);
      border-radius: var(--radius-md);
      background-color: var(--accent-soft);
      color: var(--text-primary);
      font-size: 0.9rem;
    }

    .honeypot-field {
      position: absolute;
      left: -9999px;
      width: 1px;
      height: 1px;
      opacity: 0;
    }
  `]
})
export class LiveEngagementPanelComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PublicBroadcastApiService);

  readonly broadcast = input.required<PublicBroadcast>();
  readonly chapterSelected = output<number>();
  readonly ctaClicked = output<string>();

  protected readonly activeTab = signal<PanelTab>('notes');
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly submitError = signal<string | null>(null);

  protected readonly prayerForm = this.fb.nonNullable.group({
    isAnonymous: [false],
    requesterName: ['', [Validators.maxLength(120)]],
    contactInfo: ['', [Validators.maxLength(200)]],
    requestText: ['', [Validators.required, Validators.maxLength(1500)]],
    website: ['']
  });

  protected readonly chapters = computed<readonly BroadcastChapter[]>(() => {
    try {
      const parsed = JSON.parse(this.broadcast().chaptersJson) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item): item is BroadcastChapter =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as BroadcastChapter).seconds === 'number' &&
          typeof (item as BroadcastChapter).title === 'string'
        )
        .sort((a, b) => a.seconds - b.seconds);
    } catch {
      return [];
    }
  });

  protected readonly ctas = computed<readonly BroadcastCta[]>(() => {
    try {
      const parsed = JSON.parse(this.broadcast().ctasJson) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item): item is BroadcastCta =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as BroadcastCta).label === 'string' &&
        typeof (item as BroadcastCta).url === 'string'
      );
    } catch {
      return [];
    }
  });

  protected formatTime(totalSeconds: number): string {
    const sec = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  protected onSubmitPrayer(): void {
    if (this.prayerForm.invalid || this.submitting()) return;

    const raw = this.prayerForm.getRawValue();
    this.submitting.set(true);
    this.submitError.set(null);

    this.api
      .submitPrayer(this.broadcast().id, {
        isAnonymous: raw.isAnonymous,
        requesterName: raw.isAnonymous ? null : raw.requesterName.trim() || null,
        contactInfo: raw.isAnonymous ? null : raw.contactInfo.trim() || null,
        requestText: raw.requestText.trim(),
        website: raw.website || null
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.submitted.set(true);
          this.prayerForm.reset({
            isAnonymous: false,
            requesterName: '',
            contactInfo: '',
            requestText: '',
            website: ''
          });
        },
        error: () => {
          this.submitting.set(false);
          this.submitError.set('No se pudo enviar tu petición en este momento. Intenta nuevamente.');
        }
      });
  }
}
