import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { buildCalendarIcsContent } from '../utils/live-helpers.util';

interface NextRegularService {
  readonly label: string;
  readonly startUtc: Date;
}

@Component({
  selector: 'app-live-offline-hero',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="live-billboard" aria-labelledby="offline-live-heading">
      <div class="billboard-stage" aria-hidden="true">
        <img
          class="billboard-bg"
          src="/images/landing/community/03-auditorio-adoracion-amplio.webp"
          alt=""
          fetchpriority="high"
          decoding="async" />
        <div class="billboard-scrim"></div>
      </div>

      <div class="billboard-content">
        <div class="billboard-main">
          <div class="billboard-kicker">
            <span class="kicker-tag">Transmisión en vivo</span>
            <span class="kicker-dot" aria-hidden="true">&middot;</span>
            <span class="kicker-next">Próximo culto: {{ nextService().label }}</span>
          </div>

          <h1 id="offline-live-heading" class="billboard-title">
            Acompáñanos en nuestro próximo culto en vivo
          </h1>

          <p class="billboard-meta">
            <strong class="meta-strong">Horarios regulares</strong>
            <span aria-hidden="true">&middot;</span>
            <span>Domingos 8:00 AM y 11:00 AM</span>
            <span aria-hidden="true">&middot;</span>
            <span>Miércoles 7:30 PM</span>
            <span class="meta-badge">YouTube · Facebook · TikTok</span>
          </p>

          <p class="billboard-summary">
            Al iniciar el servicio, el reproductor aparecerá automáticamente aquí con señal simultánea en nuestras plataformas oficiales.
          </p>

          <div class="billboard-actions">
            <button type="button" class="btn stream-play-btn" (click)="downloadNextServiceIcs()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="17" height="17" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2.5" />
                <path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
              <span>Agregar al calendario</span>
            </button>
            <a class="btn btn-glass-dark stream-sec-btn" routerLink="/visitanos">
              <span>Planifica tu visita</span>
            </a>
          </div>
        </div>

        <div class="countdown-panel" aria-label="Cuenta regresiva al próximo culto regular">
          <span class="countdown-label">Inicia en</span>
          <div class="timer-grid">
            <div class="timer-cell surface-glass-dark">
              <span class="timer-num">{{ remaining().days }}</span>
              <span class="timer-unit">Días</span>
            </div>
            <div class="timer-cell surface-glass-dark">
              <span class="timer-num">{{ remaining().hours }}</span>
              <span class="timer-unit">Horas</span>
            </div>
            <div class="timer-cell surface-glass-dark">
              <span class="timer-num">{{ remaining().minutes }}</span>
              <span class="timer-unit">Min</span>
            </div>
            <div class="timer-cell surface-glass-dark">
              <span class="timer-num">{{ remaining().seconds }}</span>
              <span class="timer-unit">Seg</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }

    .live-billboard {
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
    .billboard-bg { width: 100%; height: 100%; object-fit: cover; object-position: center 35%; }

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
    .kicker-next { color: var(--brand-sky); }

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
      font-size: .86rem;
      color: rgba(255, 255, 255, .8);
    }
    .meta-strong { font-weight: 600; color: var(--brand-white); }
    .meta-badge {
      padding: .14rem .52rem;
      border-radius: var(--radius-sm);
      border: 1px solid rgba(255, 255, 255, .32);
      font: 700 .66rem/1.2 var(--font-heading);
      letter-spacing: .06em;
      text-transform: uppercase;
      color: var(--brand-white);
    }

    .billboard-summary {
      margin: var(--space-1) 0 0;
      font-size: .98rem;
      line-height: 1.65;
      color: rgba(255, 255, 255, .82);
      max-width: 54ch;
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

    .timer-num { font: 700 clamp(1.35rem, 2.2vw, 1.85rem)/1 var(--font-heading); color: var(--brand-white); font-variant-numeric: tabular-nums; }
    .timer-unit { font: 700 .64rem/1 var(--font-heading); text-transform: uppercase; letter-spacing: .08em; color: var(--brand-gold); }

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
export class LiveOfflineHeroComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly nowMs = signal(Date.now());

  protected readonly nextService = computed<NextRegularService>(() =>
    computeNextRegularService(new Date(this.nowMs()))
  );

  protected readonly remaining = computed(() => {
    const diffSec = Math.max(0, Math.floor((this.nextService().startUtc.getTime() - this.nowMs()) / 1000));
    const days = Math.floor(diffSec / 86400);
    const hours = Math.floor((diffSec % 86400) / 3600);
    const minutes = Math.floor((diffSec % 3600) / 60);
    const seconds = diffSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return { days: pad(days), hours: pad(hours), minutes: pad(minutes), seconds: pad(seconds) };
  });

  constructor() {
    const timer = setInterval(() => this.nowMs.set(Date.now()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  protected downloadNextServiceIcs(): void {
    const next = this.nextService();
    const ics = buildCalendarIcsContent({
      id: `ibss-regular-${next.startUtc.getTime()}`,
      title: `Culto en Vivo — ${next.label}`,
      description: 'Transmisión en vivo de la Iglesia Bautista Soberano Señor.',
      startUtcIso: next.startUtc.toISOString(),
      durationMinutes: 90,
      url: `${window.location.origin}/envivo`
    });

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'proximo-culto-ibss.ics';
    anchor.click();
    URL.revokeObjectURL(url);
  }
}

function computeNextRegularService(now: Date): NextRegularService {
  const slots: readonly { dayOfWeek: number; hourUtc: number; minuteUtc: number; label: string }[] = [
    { dayOfWeek: 0, hourUtc: 13, minuteUtc: 0, label: 'DOMINGO · 8:00 AM' },
    { dayOfWeek: 0, hourUtc: 16, minuteUtc: 0, label: 'DOMINGO · 11:00 AM' },
    { dayOfWeek: 4, hourUtc: 0, minuteUtc: 30, label: 'MIÉRCOLES · 7:30 PM' }
  ];

  let best: NextRegularService | null = null;

  for (const slot of slots) {
    const candidate = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      slot.hourUtc,
      slot.minuteUtc,
      0
    ));

    const deltaDays = (slot.dayOfWeek - candidate.getUTCDay() + 7) % 7;
    candidate.setUTCDate(candidate.getUTCDate() + deltaDays);

    if (candidate.getTime() <= now.getTime()) {
      candidate.setUTCDate(candidate.getUTCDate() + 7);
    }

    if (!best || candidate.getTime() < best.startUtc.getTime()) {
      best = { label: slot.label, startUtc: candidate };
    }
  }

  return best!;
}
