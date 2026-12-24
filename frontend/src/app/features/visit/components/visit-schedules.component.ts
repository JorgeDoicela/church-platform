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
            <span class="schedule-day font-heading">
              {{ item.dayLabel }} &middot; {{ item.modalityLabel }}
            </span>
            @if (nextScheduleId() === item.id) {
              <span class="schedule-next font-heading">Próxima</span>
            }
          </div>

          <div class="schedule-time font-heading">{{ item.timeLabel }}</div>

          <h3 class="schedule-title">{{ item.title }}</h3>

          @if (item.description) {
            <p class="schedule-desc">{{ item.description }}</p>
          }

          @if (item.audienceNote) {
            <p class="schedule-note">{{ item.audienceNote }}</p>
          }

          <footer class="schedule-footer">
            <span class="schedule-loc">{{ item.location }}</span>
            <div class="schedule-actions">
              @if (item.meetingUrl) {
                <a
                  class="schedule-cal-link font-heading"
                  [href]="item.meetingUrl"
                  target="_blank"
                  rel="noopener noreferrer">
                  Enlace reunión &rarr;
                </a>
              }
              <button type="button" class="schedule-cal-link font-heading" (click)="calendarRequested.emit(item)">
                Recordatorio .ics &rarr;
              </button>
            </div>
          </footer>
        </article>
      }
    </div>
  `,
  styles: [`
    .schedules-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
      gap: clamp(1.25rem, 2.5vw, 1.75rem);
    }

    .schedule-card {
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-xl);
      padding: clamp(1.6rem, 2.8vw, 2.15rem);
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
      min-height: 24px;
    }

    .schedule-day {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.11em;
      text-transform: uppercase;
      color: var(--status-warning-text);
    }

    .schedule-next {
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--accent-primary);
    }

    .schedule-time {
      font-size: clamp(1.45rem, 2.2vw, 1.85rem);
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--text-primary);
      line-height: 1.15;
    }

    .schedule-title {
      font-size: 1.02rem;
      font-weight: 600;
      color: var(--text-primary);
      margin-top: var(--space-1);
    }

    .schedule-desc {
      font-size: 0.9rem;
      color: var(--text-secondary);
      line-height: 1.65;
      flex: 1;
    }

    .schedule-note {
      font-size: 0.8rem;
      color: var(--text-secondary);
      opacity: 0.88;
      line-height: 1.5;
    }

    .schedule-footer {
      margin-top: auto;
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
      font-weight: 500;
    }

    .schedule-actions {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .schedule-cal-link {
      background: transparent;
      border: 0;
      padding: 0;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--accent-primary);
      text-decoration: none;
      cursor: pointer;
    }

    .schedule-cal-link:hover {
      text-decoration: underline;
    }
  `]
})
export class VisitSchedulesComponent {
  readonly schedules = input.required<readonly VisitServiceSchedule[]>();
  readonly nextScheduleId = input<string | null>(null);
  readonly calendarRequested = output<VisitServiceSchedule>();
}
