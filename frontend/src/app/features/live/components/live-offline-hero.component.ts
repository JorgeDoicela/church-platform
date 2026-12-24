import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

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
            <span class="kicker-next">{{ nextService().label }}</span>
          </div>

          <h1 id="offline-live-heading" class="billboard-title">
            Próximo culto en vivo
          </h1>

          <p class="billboard-meta">
            <span>Domingos 8:00 AM y 11:00 AM</span>
            <span aria-hidden="true">&middot;</span>
            <span>Miércoles 7:30 PM</span>
          </p>

          <p class="billboard-summary">
            Al iniciar el servicio, el reproductor aparecerá automáticamente aquí con señal simultánea en YouTube, Facebook y TikTok.
          </p>

          <div class="billboard-actions">
            <a class="btn stream-play-btn" routerLink="/sermones">
              <span>Explorar sermones</span>
            </a>
            <a class="btn btn-glass-dark stream-sec-btn" routerLink="/visitanos">
              <span>Planifica tu visita</span>
            </a>
          </div>
        </div>

        <div class="countdown-wrap" aria-label="Cuenta regresiva al próximo culto regular">
          <span class="countdown-label">Inicia en</span>
          <div class="countdown-dock surface-glass-dark">
            <div class="timer-cell">
              <span class="timer-num">{{ remaining().days }}</span>
              <span class="timer-unit">Días</span>
            </div>
            <div class="timer-cell">
              <span class="timer-num">{{ remaining().hours }}</span>
              <span class="timer-unit">Horas</span>
            </div>
            <div class="timer-cell">
              <span class="timer-num">{{ remaining().minutes }}</span>
              <span class="timer-unit">Min</span>
            </div>
            <div class="timer-cell">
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
      min-height: clamp(520px, 68vh, 660px);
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
    .kicker-next { color: var(--brand-sky); }

    .billboard-title { margin: 0; font: 800 clamp(2rem, 3.6vw, 3.05rem)/1.08 var(--font-heading); letter-spacing: -.028em; text-shadow: 0 4px 24px rgba(0, 0, 0, .4); }

    .billboard-meta { margin: 0; display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; font-size: .88rem; font-weight: 500; color: rgba(255, 255, 255, .86); }

    .billboard-summary { margin: 0; font-size: .96rem; line-height: 1.7; color: rgba(255, 255, 255, .78); max-width: 50ch; }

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

    .timer-num { font: 700 clamp(1.45rem, 2.3vw, 1.95rem)/1 var(--font-heading); color: var(--brand-white); font-variant-numeric: tabular-nums; }
    .timer-unit { font: 700 .64rem/1 var(--font-heading); text-transform: uppercase; letter-spacing: .1em; color: var(--brand-gold); }

    @media (max-width: 960px) {
      .billboard-content { grid-template-columns: 1fr; gap: var(--space-8); }
      .countdown-wrap { justify-self: start; }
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
