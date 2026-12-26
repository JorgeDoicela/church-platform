import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { PublicBroadcast } from '../models/live.models';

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
            <button type="button" class="btn stream-play-btn" (click)="shareBroadcast()">
              <span>{{ shared() ? 'Enlace copiado' : 'Compartir invitación' }}</span>
            </button>
          </div>
        </div>

        <div class="countdown-wrap" aria-label="Cuenta regresiva para el inicio">
          <span class="countdown-label">Comienza en</span>
          <div class="countdown-dock surface-glass-dark">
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
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }

    .premiere-billboard {
      position: relative;
      width: 100%;
      min-height: clamp(520px, 68vh, 660px);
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
        linear-gradient(90deg, rgba(var(--brand-navy-rgb), .94) 0%, rgba(var(--brand-navy-rgb), .7) 40%, rgba(var(--brand-navy-rgb), .2) 76%, transparent 100%),
        linear-gradient(to top, rgba(var(--brand-navy-rgb), .96) 0%, rgba(var(--brand-navy-rgb), .48) 36%, transparent 68%),
        linear-gradient(to bottom, rgba(var(--brand-navy-rgb), .32) 0%, transparent 20%);
    }

    .billboard-content {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: calc(1220px + 2 * var(--public-section-x));
      margin-inline: auto;
      padding: clamp(5rem, 9vh, 6.5rem) var(--public-section-x) clamp(3rem, 5vw, 4.25rem);
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr);
      align-items: end;
      gap: clamp(2.5rem, 5vw, 4.5rem);
    }

    .billboard-main { display: flex; flex-direction: column; gap: var(--space-4); max-width: 560px; }

    .billboard-kicker { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; font: 700 .72rem/1 var(--font-heading); letter-spacing: .14em; text-transform: uppercase; }
    .kicker-tag { color: var(--brand-gold); }
    .kicker-dot { color: rgba(255, 255, 255, .42); }
    .kicker-series { color: var(--brand-sky); }

    .billboard-title { margin: 0; font: 800 clamp(2rem, 3.6vw, 3.05rem)/1.08 var(--font-heading); letter-spacing: -.028em; text-shadow: 0 4px 24px rgba(0, 0, 0, .4); }

    .billboard-meta { margin: 0; display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; font-size: .88rem; color: rgba(255, 255, 255, .82); }
    .meta-strong { font-weight: 600; color: var(--brand-white); }

    .billboard-summary { margin: 0; font-size: .96rem; line-height: 1.7; color: rgba(255, 255, 255, .78); max-width: 50ch; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

    .billboard-actions { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; padding-top: var(--space-2); }
    .stream-play-btn { background: var(--brand-white); color: var(--brand-navy); padding: .82rem 1.75rem; font-size: .92rem; font-weight: 700; box-shadow: 0 12px 30px rgba(0, 0, 0, .35); transition: var(--transition-fast); }
    .stream-play-btn:hover { background: var(--brand-gold); transform: translateY(-1px); }
    .stream-sec-btn { padding: .82rem 1.45rem; font-size: .9rem; }

    .countdown-wrap { display: flex; flex-direction: column; gap: var(--space-3); justify-self: end; width: 100%; max-width: 420px; }
    .countdown-label { font: 700 .68rem/1 var(--font-heading); letter-spacing: .14em; text-transform: uppercase; color: rgba(255, 255, 255, .68); }

    .countdown-dock {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border-radius: var(--radius-lg);
      padding: var(--space-4) var(--space-2);
    }

    .timer-cell {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding-inline: var(--space-2);
    }
    .timer-cell + .timer-cell { border-left: 1px solid rgba(255, 255, 255, .14); }

    .timer-value { font: 700 clamp(1.45rem, 2.3vw, 1.95rem)/1 var(--font-heading); color: var(--brand-white); font-variant-numeric: tabular-nums; }
    .timer-label { font: 700 .64rem/1 var(--font-heading); text-transform: uppercase; letter-spacing: .1em; color: var(--brand-gold); }

    @media (max-width: 960px) {
      .billboard-content { grid-template-columns: 1fr; gap: var(--space-8); }
      .countdown-wrap { justify-self: start; }
    }

    @media (max-width: 640px) {
      .premiere-billboard { min-height: 440px; }
      .billboard-content { padding: 4.5rem 1rem 2.25rem; gap: var(--space-6); }
      .billboard-main { gap: var(--space-3); }
      .billboard-title { font-size: clamp(1.5rem, 6.8vw, 1.9rem); line-height: 1.15; }
      .billboard-meta { font-size: .8rem; }
      .billboard-summary { font-size: .88rem; line-height: 1.55; }
      .billboard-actions { width: 100%; }
      .stream-play-btn, .stream-sec-btn { flex: 1 1 150px; padding: .65rem 1.15rem; font-size: .84rem; }
      .timer-value { font-size: 1.35rem; }
    }
  `]
})
export class LiveCountdownComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly broadcast = input.required<PublicBroadcast>();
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
