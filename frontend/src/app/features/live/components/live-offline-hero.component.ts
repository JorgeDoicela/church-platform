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
    <section class="offline-hero" aria-labelledby="offline-live-heading">
      <div class="hero-grid">
        <div class="hero-copy">
          <span class="surface-glass hero-pill">
            <span class="pill-dot" aria-hidden="true"></span>
            TRANSMISIÓN EN VIVO · IBSS
          </span>

          <h1 id="offline-live-heading" class="hero-title">
            Acompáñanos en nuestro próximo culto en vivo
          </h1>

          <p class="hero-subtitle">
            En este momento no hay una transmisión activa. Cuando iniciemos el próximo servicio, el reproductor aparecerá automáticamente aquí con señal simultánea.
          </p>

          <div class="countdown-strip" aria-label="Cuenta regresiva al próximo culto regular">
            <span class="countdown-caption">Próximo servicio regular: {{ nextService().label }}</span>
            <div class="timer-row">
              <div class="timer-box">
                <span class="timer-num">{{ remaining().days }}</span>
                <span class="timer-unit">Días</span>
              </div>
              <div class="timer-box">
                <span class="timer-num">{{ remaining().hours }}</span>
                <span class="timer-unit">Horas</span>
              </div>
              <div class="timer-box">
                <span class="timer-num">{{ remaining().minutes }}</span>
                <span class="timer-unit">Min</span>
              </div>
              <div class="timer-box">
                <span class="timer-num">{{ remaining().seconds }}</span>
                <span class="timer-unit">Seg</span>
              </div>
            </div>
          </div>

          <div class="hero-actions">
            <button type="button" class="btn btn-gold" (click)="downloadNextServiceIcs()">
              Recordármelo en mi calendario (.ics)
            </button>
            <a class="btn btn-outline-light" routerLink="/" fragment="visitanos">
              Visítanos presencialmente
            </a>
          </div>
        </div>

        <div class="hero-visual">
          <div class="media-frame">
            <img
              class="media-img"
              src="/images/landing/community/03-auditorio-adoracion-amplio.webp"
              alt="Auditorio de la Iglesia Bautista Soberano Señor durante un tiempo de adoración"
              loading="eager" />
            <div class="media-scrim" aria-hidden="true"></div>

            <div class="media-overlay">
              <div class="schedule-cards">
                <div class="surface-glass schedule-pill">
                  <span class="schedule-day">Domingos</span>
                  <strong class="schedule-time">8:00 AM y 11:00 AM</strong>
                </div>
                <div class="surface-glass schedule-pill">
                  <span class="schedule-day">Miércoles · Estudio Bíblico</span>
                  <strong class="schedule-time">7:30 PM</strong>
                </div>
              </div>

              <p class="media-note">
                Transmisión disponible en YouTube, Facebook y TikTok desde esta misma página.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .offline-hero {
      background-color: var(--brand-navy);
      color: var(--brand-white);
      border-radius: var(--radius-xl);
      padding: clamp(1.75rem, 4vw, 3.25rem);
      box-shadow: var(--shadow-md);
      overflow: hidden;
    }

    .hero-grid {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: clamp(1.75rem, 4vw, 3rem);
      align-items: center;
    }

    .hero-copy {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-4);
    }

    .hero-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.35rem 0.9rem;
      border-radius: var(--radius-pill);
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }

    .pill-dot {
      width: 8px;
      height: 8px;
      border-radius: var(--radius-pill);
      background-color: var(--brand-sky);
    }

    .hero-title {
      margin: 0;
      color: var(--brand-white);
      font-size: clamp(1.65rem, 3vw, 2.35rem);
      line-height: 1.15;
      letter-spacing: -0.02em;
    }

    .hero-subtitle {
      margin: 0;
      color: rgba(255, 255, 255, 0.82);
      line-height: 1.65;
      max-width: 54ch;
    }

    .countdown-strip {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .countdown-caption {
      font-size: 0.82rem;
      color: var(--brand-sky);
      font-weight: 600;
    }

    .timer-row {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--space-2);
      max-width: 420px;
    }

    .timer-box {
      background-color: rgba(255, 255, 255, 0.09);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: var(--radius-md);
      padding: var(--space-3) var(--space-2);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }

    .timer-num {
      font-family: var(--font-heading);
      font-size: 1.35rem;
      font-weight: 700;
      color: var(--brand-white);
      font-variant-numeric: tabular-nums;
    }

    .timer-unit {
      font-size: 0.68rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: rgba(255, 255, 255, 0.72);
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      padding-top: var(--space-1);
    }

    .media-frame {
      position: relative;
      border-radius: var(--radius-lg);
      overflow: hidden;
      aspect-ratio: 16 / 10;
      background-color: #041029;
      box-shadow: var(--shadow-md);
    }

    .media-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .media-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(7, 26, 63, 0.12) 0%, rgba(7, 26, 63, 0.84) 100%);
    }

    .media-overlay {
      position: absolute;
      inset: 0;
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      gap: var(--space-3);
    }

    .schedule-cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-2);
    }

    .schedule-pill {
      padding: var(--space-3);
      border-radius: var(--radius-md);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .schedule-day {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--brand-sky);
      font-weight: 700;
    }

    .schedule-time {
      font-family: var(--font-heading);
      font-size: 0.9rem;
      color: var(--brand-white);
    }

    .media-note {
      margin: 0;
      font-size: 0.82rem;
      color: rgba(255, 255, 255, 0.85);
    }

    @media (max-width: 960px) {
      .hero-grid {
        grid-template-columns: 1fr;
      }

      .schedule-cards {
        grid-template-columns: 1fr;
      }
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
      url: `${window.location.origin}/en-vivo`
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
  // Regular schedule in Ecuador time (UTC-5): Sunday 08:00, Sunday 11:00, Wednesday 19:30
  const slots: readonly { dayOfWeek: number; hourUtc: number; minuteUtc: number; label: string }[] = [
    { dayOfWeek: 0, hourUtc: 13, minuteUtc: 0, label: 'Domingo · 8:00 AM' },
    { dayOfWeek: 0, hourUtc: 16, minuteUtc: 0, label: 'Domingo · 11:00 AM' },
    { dayOfWeek: 4, hourUtc: 0, minuteUtc: 30, label: 'Miércoles · 7:30 PM' } // Wed 19:30 UTC-5 = Thu 00:30 UTC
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
