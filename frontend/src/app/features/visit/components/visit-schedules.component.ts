import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { VisitServiceSchedule } from '../models/visit.models';

@Component({
  selector: 'app-visit-schedules',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="schedules-grid">
      @for (item of schedules(); track item.id) {
        <article class="schedule-card" [class.is-next]="nextScheduleId() === item.id">
          <div class="schedule-header">
            <span class="schedule-day font-heading">{{ item.dayLabel }}</span>
            @if (nextScheduleId() === item.id) {
              <span class="badge badge-gold">Próxima</span>
            }
          </div>

          <div class="schedule-time font-heading">{{ item.timeLabel }}</div>

          <h3 class="schedule-title">{{ item.title }}</h3>
          <p class="schedule-desc">{{ item.description }}</p>

          <footer class="schedule-footer">
            <span class="schedule-loc">{{ item.location }}</span>
            <button type="button" class="schedule-cal-link font-heading" (click)="calendarRequested.emit(item)">
              Recordatorio .ics &rarr;
            </button>
          </footer>
        </article>
      }
    </div>
  `,
  styles: [`
    .schedules-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(1.25rem, 2.5vw, 2rem);
    }

    .schedule-card {
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-xl);
      padding: clamp(1.75rem, 3vw, 2.25rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      transition: transform var(--transition-fast), box-shadow var(--transition-fast), background-color var(--transition-fast);
    }

    .schedule-card:hover {
      transform: translateY(-3px);
      background-color: var(--surface-card);
      box-shadow: var(--shadow-md);
    }

    .schedule-card.is-next {
      background-color: var(--surface-card);
      box-shadow: var(--shadow-md);
    }

    .schedule-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      min-height: 26px;
    }

    .schedule-day {
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--status-warning-text);
    }

    .schedule-time {
      font-size: clamp(1.85rem, 2.8vw, 2.35rem);
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--text-primary);
      line-height: 1.05;
    }

    .schedule-title {
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary);
      margin-top: var(--space-1);
    }

    .schedule-desc {
      font-size: 0.9rem;
      color: var(--text-secondary);
      line-height: 1.7;
      flex: 1;
    }

    .schedule-footer {
      margin-top: var(--space-4);
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .schedule-loc {
      font-size: 0.8rem;
      color: var(--text-secondary);
    }

    .schedule-cal-link {
      background: transparent;
      border: 0;
      padding: 0;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--accent-primary);
      cursor: pointer;
    }

    .schedule-cal-link:hover {
      text-decoration: underline;
    }

    @media (max-width: 960px) {
      .schedules-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class VisitSchedulesComponent {
  readonly schedules = input.required<readonly VisitServiceSchedule[]>();
  readonly nextScheduleId = input<string | null>(null);
  readonly calendarRequested = output<VisitServiceSchedule>();
}
