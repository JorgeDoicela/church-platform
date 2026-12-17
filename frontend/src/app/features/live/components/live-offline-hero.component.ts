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
    <article class="card card-elevated offline-card" aria-labelledby="offline-live-heading">
      <div class="offline-body">
        <div class="meta-row">
          <span class="badge badge-navy">TRANSMISIÓN EN VIVO</span>
          <span class="eyebrow">{{ nextService().label }}</span>
        </div>

        <h2 id="offline-live-heading" class="offline-title">
          Acompáñanos en nuestro próximo culto en vivo
        </h2>

        <p class="offline-excerpt">
          En este momento no hay una transmisión activa. Al iniciar el servicio, el reproductor aparecerá automáticamente aquí con señal simultánea en YouTube, Facebook y TikTok.
        </p>

        <div class="countdown-block" aria-label="Cuenta regresiva al próximo culto regular">
          <div class="timer-grid">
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

        <div class="offline-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="downloadNextServiceIcs()">
            Agregar al calendario (.ics)
          </button>
          <a class="btn btn-secondary btn-sm" routerLink="/" fragment="visitanos">
            Visítanos presencialmente
          </a>
        </div>
      </div>

      <div class="offline-media">
        <img
          class="offline-image"
          src="/images/landing/community/03-auditorio-adoracion-amplio.webp"
          alt="Auditorio de la Iglesia Bautista Soberano Señor durante un tiempo de adoración"
          loading="eager"
          decoding="async" />
        <div class="offline-media-overlay">
          <div class="schedule-row">
            <div class="surface-glass schedule-chip">
              <span class="schedule-day">DOMINGOS</span>
              <strong class="schedule-time">8:00 AM y 11:00 AM</strong>
            </div>
            <div class="surface-glass schedule-chip">
              <span class="schedule-day">MIÉRCOLES</span>
              <strong class="schedule-time">7:30 PM · Estudio Bíblico</strong>
            </div>
          </div>

          <div class="media-caption">
            <span class="media-ref">IGLESIA BAUTISTA SOBERANO SEÑOR · QUITO</span>
            <span class="media-script font-script">Adoremos juntos al Señor</span>
          </div>
        </div>
      </div>
    </article>
  `,
  styles: [`
    .offline-card {
      padding: 0;
      border-radius: var(--radius-xl);
      overflow: hidden;
      display: grid;
      grid-template-columns: 1.05fr 1.1fr;
    }

    .offline-body {
      padding: clamp(2rem, 4vw, 3.25rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      justify-content: center;
    }

    .meta-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .badge-navy {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
    }

    .offline-title {
      margin: 0;
      font-size: clamp(1.5rem, 2.5vw, 2.05rem);
      color: var(--text-primary);
      line-height: 1.2;
      letter-spacing: -0.02em;
    }

    .offline-excerpt {
      margin: 0;
      color: var(--text-secondary);
      font-size: 0.96rem;
      font-weight: 300;
      line-height: 1.75;
    }

    .countdown-block {
      padding-top: var(--space-1);
    }

    .timer-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--space-2);
      max-width: 400px;
    }

    .timer-cell {
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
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
      color: var(--text-primary);
      font-variant-numeric: tabular-nums;
    }

    .timer-unit {
      font-family: var(--font-heading);
      font-size: 0.66rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-secondary);
    }

    .offline-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      padding-top: var(--space-2);
    }

    .offline-media {
      position: relative;
      min-height: 380px;
      background-color: var(--surface-sidebar);
      overflow: hidden;
    }

    .offline-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 320ms ease;
    }

    .offline-media:hover .offline-image {
      transform: scale(1.03);
    }

    .offline-media-overlay {
      position: absolute;
      inset: 0;
      padding: var(--space-6);
      background: linear-gradient(
        to top,
        rgba(var(--scrim-rgb), 0.9) 0%,
        rgba(var(--scrim-rgb), 0.34) 52%,
        rgba(var(--scrim-rgb), 0.28) 100%
      );
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-4);
    }

    .schedule-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .schedule-chip {
      padding: var(--space-2) var(--space-4);
      border-radius: var(--radius-md);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .schedule-day {
      font-family: var(--font-heading);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      color: var(--brand-sky);
    }

    .schedule-time {
      font-family: var(--font-heading);
      font-size: 0.85rem;
      color: var(--brand-white);
    }

    .media-caption {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .media-ref {
      font-family: var(--font-heading);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: var(--brand-sky);
    }

    .media-script {
      font-size: clamp(1.85rem, 3vw, 2.45rem);
      line-height: 1.15;
      color: var(--brand-gold);
    }

    @media (max-width: 900px) {
      .offline-card {
        grid-template-columns: 1fr;
      }

      .offline-media {
        min-height: 270px;
        order: -1;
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
