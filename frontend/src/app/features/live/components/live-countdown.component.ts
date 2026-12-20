import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { PublicBroadcast } from '../models/live.models';
import { buildCalendarIcsContent } from '../utils/live-helpers.util';

@Component({
  selector: 'app-live-countdown',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="countdown-card card card-elevated"
      [class.has-media]="!!broadcast().thumbnailUrl"
      aria-labelledby="countdown-broadcast-title">
      <div class="countdown-copy">
        <div class="meta-badges">
          <span class="badge badge-navy">PRÓXIMA TRANSMISIÓN</span>
          @if (broadcast().seriesName) {
            <span class="badge badge-gold">{{ broadcast().seriesName }}</span>
          }
        </div>

        <h2 id="countdown-broadcast-title" class="countdown-title">{{ broadcast().title }}</h2>
        <p class="countdown-meta">
          @if (broadcast().speakerName) {
            <span>{{ broadcast().speakerName }}</span>
          }
          @if (broadcast().scriptureReference) {
            <span>· {{ broadcast().scriptureReference }}</span>
          }
          @if (broadcast().scheduledStartUtc) {
            <span>· {{ broadcast().scheduledStartUtc | date: "EEEE d 'de' MMMM, h:mm a" }}</span>
          }
        </p>

        @if (broadcast().description) {
          <p class="countdown-desc">{{ broadcast().description }}</p>
        }

        <div class="timer-grid" aria-label="Cuenta regresiva para el inicio">
          <div class="timer-cell">
            <span class="timer-value">{{ remaining().days }}</span>
            <span class="timer-label">Días</span>
          </div>
          <div class="timer-cell">
            <span class="timer-value">{{ remaining().hours }}</span>
            <span class="timer-label">Horas</span>
          </div>
          <div class="timer-cell">
            <span class="timer-value">{{ remaining().minutes }}</span>
            <span class="timer-label">Min</span>
          </div>
          <div class="timer-cell">
            <span class="timer-value">{{ remaining().seconds }}</span>
            <span class="timer-label">Seg</span>
          </div>
        </div>

        <div class="countdown-actions">
          <button type="button" class="btn btn-primary" (click)="downloadCalendar()">
            Agregar a mi calendario (.ics)
          </button>
          <button type="button" class="btn btn-secondary" (click)="shareBroadcast()">
            {{ shared() ? 'Enlace copiado' : 'Compartir invitación' }}
          </button>
        </div>
      </div>

      @if (broadcast().thumbnailUrl; as coverUrl) {
        <div class="countdown-media">
          <img
            class="countdown-image"
            [src]="coverUrl"
            [alt]="broadcast().title"
            loading="eager"
            decoding="async" />
        </div>
      }
    </section>
  `,
  styles: [`
    .countdown-card {
      border-radius: var(--radius-xl);
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-6);
      align-items: center;
      padding: clamp(1.5rem, 3vw, 2.5rem);
    }

    .countdown-card.has-media {
      grid-template-columns: 1.05fr 1fr;
    }

    .countdown-copy {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .meta-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
    }

    .badge-navy {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
    }

    .countdown-title {
      margin: 0;
      font-size: clamp(1.45rem, 2.5vw, 2rem);
      color: var(--text-primary);
      line-height: 1.18;
      letter-spacing: -0.02em;
    }

    .countdown-meta,
    .countdown-desc {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.65;
    }

    .countdown-meta {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      font-size: 0.92rem;
      font-weight: 500;
    }

    .countdown-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      padding-top: var(--space-2);
    }

    .timer-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--space-3);
      margin-top: var(--space-1);
    }

    .timer-cell {
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
      border-radius: var(--radius-md);
      padding: var(--space-3) var(--space-2);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1);
    }

    .timer-value {
      font-family: var(--font-heading);
      font-size: clamp(1.35rem, 2.4vw, 1.85rem);
      font-weight: 700;
      color: var(--text-primary);
      font-variant-numeric: tabular-nums;
    }

    .timer-label {
      font-family: var(--font-heading);
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-secondary);
    }

    .countdown-media {
      width: 100%;
      aspect-ratio: 16 / 9;
      border-radius: var(--radius-lg);
      overflow: hidden;
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      box-shadow: var(--shadow-md);
    }

    .countdown-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
    }

    @media (max-width: 960px) {
      .countdown-card.has-media {
        grid-template-columns: 1fr;
      }

      .countdown-media {
        order: -1;
      }
    }
  `]
})
export class LiveCountdownComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly broadcast = input.required<PublicBroadcast>();
  readonly calendarAdded = output<void>();
  readonly shareClicked = output<void>();

  private readonly nowMs = signal(Date.now());
  protected readonly shared = signal(false);

  protected readonly remaining = computed(() => {
    const targetIso = this.broadcast().scheduledStartUtc;
    if (!targetIso) {
      return { days: '00', hours: '00', minutes: '00', seconds: '00' };
    }

    const diffSeconds = Math.max(0, Math.floor((new Date(targetIso).getTime() - this.nowMs()) / 1000));
    const days = Math.floor(diffSeconds / 86400);
    const hours = Math.floor((diffSeconds % 86400) / 3600);
    const minutes = Math.floor((diffSeconds % 3600) / 60);
    const seconds = diffSeconds % 60;

    const pad = (n: number) => String(n).padStart(2, '0');
    return { days: pad(days), hours: pad(hours), minutes: pad(minutes), seconds: pad(seconds) };
  });

  constructor() {
    const timer = setInterval(() => this.nowMs.set(Date.now()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  protected downloadCalendar(): void {
    const b = this.broadcast();
    if (!b.scheduledStartUtc) return;

    const ics = buildCalendarIcsContent({
      id: b.id,
      title: b.title,
      description: b.description,
      startUtcIso: b.scheduledStartUtc,
      url: `${window.location.origin}/envivo/${b.slug}`
    });

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${b.slug}.ics`;
    anchor.click();
    URL.revokeObjectURL(url);
    this.calendarAdded.emit();
  }

  protected shareBroadcast(): void {
    const b = this.broadcast();
    const url = `${window.location.origin}/envivo/${b.slug}`;

    if (navigator.share) {
      void navigator.share({ title: b.title, text: b.description || b.title, url });
    } else {
      void navigator.clipboard?.writeText(url);
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 2000);
    }
    this.shareClicked.emit();
  }
}
