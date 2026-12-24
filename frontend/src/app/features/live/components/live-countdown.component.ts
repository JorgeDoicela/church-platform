import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { PublicBroadcast } from '../models/live.models';
import { buildCalendarIcsContent } from '../utils/live-helpers.util';

const FALLBACK_LIVE_COVER = '/images/landing/community/03-auditorio-adoracion-amplio.webp';

@Component({
  selector: 'app-live-countdown',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="premiere-billboard" aria-labelledby="countdown-broadcast-title">
      <div class="billboard-stage" aria-hidden="true">
        <img
          class="billboard-bg"
          [src]="broadcast().thumbnailUrl || fallbackCover"
          alt=""
          fetchpriority="high"
          decoding="async" />
        <div class="billboard-scrim"></div>
      </div>

      <div class="billboard-content">
        <div class="billboard-main">
          <div class="billboard-kicker">
            <span class="kicker-tag">Próxima transmisión</span>
            @if (broadcast().seriesName) {
              <span class="kicker-dot" aria-hidden="true">&middot;</span>
              <span class="kicker-series">{{ broadcast().seriesName }}</span>
            }
          </div>

          <h1 id="countdown-broadcast-title" class="billboard-title">{{ broadcast().title }}</h1>

          <p class="billboard-meta">
            @if (broadcast().speakerName) {
              <strong class="meta-strong">{{ broadcast().speakerName }}</strong>
            }
            @if (broadcast().scriptureReference) {
              <span aria-hidden="true">&middot;</span>
              <span>{{ broadcast().scriptureReference }}</span>
            }
            @if (broadcast().scheduledStartUtc) {
              <span aria-hidden="true">&middot;</span>
              <span>{{ broadcast().scheduledStartUtc | date: "EEEE d 'de' MMMM, h:mm a" }}</span>
            }
          </p>

          @if (broadcast().description) {
            <p class="billboard-summary">{{ broadcast().description }}</p>
          }

          <div class="billboard-actions">
            <button type="button" class="btn stream-play-btn" (click)="downloadCalendar()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="17" height="17" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2.5" />
                <path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
              <span>Agregar al calendario</span>
            </button>
            <button type="button" class="btn btn-glass-dark stream-sec-btn" (click)="shareBroadcast()">
              <span>{{ shared() ? 'Enlace copiado' : 'Compartir invitación' }}</span>
            </button>
          </div>
        </div>

        <div class="countdown-panel" aria-label="Cuenta regresiva para el inicio">
          <span class="countdown-label">Comienza en</span>
          <div class="timer-grid">
            <div class="timer-cell surface-glass-dark">
              <span class="timer-value">{{ remaining().days }}</span>
              <span class="timer-label">Días</span>
            </div>
            <div class="timer-cell surface-glass-dark">
              <span class="timer-value">{{ remaining().hours }}</span>
              <span class="timer-label">Horas</span>
            </div>
            <div class="timer-cell surface-glass-dark">
              <span class="timer-value">{{ remaining().minutes }}</span>
              <span class="timer-label">Min</span>
            </div>
            <div class="timer-cell surface-glass-dark">
              <span class="timer-value">{{ remaining().seconds }}</span>
              <span class="timer-label">Seg</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }

    .premiere-billboard {
      position: relative;
      width: 100%;
      min-height: clamp(500px, 66vh, 660px);
      background: var(--brand-navy);
      color: var(--brand-white);
      overflow: hidden;
      display: flex;
      align-items: flex-end;
    }

    .billboard-stage, .billboard-bg, .billboard-scrim { position: absolute; inset: 0; }
    .billboard-stage { z-index: 0; pointer-events: none; }
    .billboard-bg { width: 100%; height: 100%; object-fit: cover; object-position: center 25%; }

    .billboard-scrim {
      background:
        linear-gradient(90deg, rgba(var(--brand-navy-rgb), .92) 0%, rgba(var(--brand-navy-rgb), .64) 42%, rgba(var(--brand-navy-rgb), .18) 78%, transparent 100%),
        linear-gradient(to top, rgba(var(--brand-navy-rgb), .96) 0%, rgba(var(--brand-navy-rgb), .52) 34%, transparent 68%),
        linear-gradient(to bottom, rgba(var(--brand-navy-rgb), .38) 0%, transparent 22%);
    }

    .billboard-content {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: var(--public-container-max);
      margin-inline: auto;
      padding: clamp(5rem, 9vh, 7rem) var(--public-section-x) clamp(2.25rem, 4vw, 3.5rem);
      display: grid;
      grid-template-columns: minmax(0, 1.2fr) minmax(0, .8fr);
      align-items: end;
      gap: clamp(1.75rem, 3.5vw, 3rem);
    }

    .billboard-main { display: flex; flex-direction: column; gap: var(--space-3); max-width: 620px; }

    .billboard-kicker {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font: 700 .74rem/1 var(--font-heading);
      letter-spacing: .12em;
      text-transform: uppercase;
    }
    .kicker-tag { color: var(--brand-gold); }
    .kicker-dot { color: rgba(255, 255, 255, .45); }
    .kicker-series { color: var(--brand-sky); }

    .billboard-title {
      margin: 0;
      font: 800 clamp(2rem, 4vw, 3.3rem)/1.07 var(--font-heading);
      letter-spacing: -.03em;
      text-shadow: 0 4px 24px rgba(0, 0, 0, .42);
    }

    .billboard-meta {
      margin: 0;
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-size: .88rem;
      color: rgba(255, 255, 255, .8);
    }
    .meta-strong { font-weight: 600; color: var(--brand-white); }

    .billboard-summary {
      margin: var(--space-1) 0 0;
      font-size: .98rem;
      line-height: 1.65;
      color: rgba(255, 255, 255, .82);
      max-width: 54ch;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .billboard-actions { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; padding-top: var(--space-2); }
    .stream-play-btn { background: var(--brand-white); color: var(--brand-navy); padding: .78rem 1.65rem; font-size: .92rem; font-weight: 700; box-shadow: 0 10px 28px rgba(0, 0, 0, .36); transition: var(--transition-fast); }
    .stream-play-btn:hover { background: var(--brand-gold); transform: translateY(-1px); }
    .stream-sec-btn { padding: .78rem 1.4rem; font-size: .9rem; }

    .countdown-panel { display: flex; flex-direction: column; gap: var(--space-2); justify-self: end; width: 100%; max-width: 420px; }
    .countdown-label { font: 700 .68rem/1 var(--font-heading); letter-spacing: .12em; text-transform: uppercase; color: rgba(255, 255, 255, .66); }
    .timer-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-2); }

    .timer-cell {
      border-radius: var(--radius-md);
      padding: var(--space-3) var(--space-2);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
    }

    .timer-value { font: 700 clamp(1.35rem, 2.2vw, 1.85rem)/1 var(--font-heading); color: var(--brand-white); font-variant-numeric: tabular-nums; }
    .timer-label { font: 700 .64rem/1 var(--font-heading); text-transform: uppercase; letter-spacing: .08em; color: var(--brand-gold); }

    @media (max-width: 960px) {
      .billboard-content { grid-template-columns: 1fr; padding-top: 6rem; }
      .countdown-panel { justify-self: start; }
    }

    @media (max-width: 640px) {
      .billboard-actions { width: 100%; }
      .stream-play-btn, .stream-sec-btn { flex: 1 1 170px; }
    }
  `]
})
export class LiveCountdownComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly broadcast = input.required<PublicBroadcast>();
  readonly calendarAdded = output<void>();
  readonly shareClicked = output<void>();

  protected readonly fallbackCover = FALLBACK_LIVE_COVER;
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
