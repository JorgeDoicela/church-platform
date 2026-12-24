import { VisitServiceSchedule } from '../models/visit.models';

export interface NextServiceOccurrence {
  readonly schedule: VisitServiceSchedule;
  readonly startsAt: Date;
  readonly relativeLabel: string;
}

export function findNextServiceOccurrence(
  schedules: readonly VisitServiceSchedule[],
  now: Date = new Date()
): NextServiceOccurrence | null {
  if (schedules.length === 0) {
    return null;
  }

  let best: { schedule: VisitServiceSchedule; startsAt: Date } | null = null;

  for (const schedule of schedules) {
    const candidate = computeNextOccurrenceDate(schedule, now);
    if (!best || candidate.getTime() < best.startsAt.getTime()) {
      best = { schedule, startsAt: candidate };
    }
  }

  if (!best) {
    return null;
  }

  return {
    schedule: best.schedule,
    startsAt: best.startsAt,
    relativeLabel: formatRelativeLabel(best.startsAt, now)
  };
}

function computeNextOccurrenceDate(schedule: VisitServiceSchedule, now: Date): Date {
  const candidate = new Date(now);
  const currentDay = now.getDay();
  let daysUntil = (schedule.dayOfWeek - currentDay + 7) % 7;

  candidate.setDate(now.getDate() + daysUntil);
  candidate.setHours(schedule.hour, schedule.minute, 0, 0);

  if (candidate.getTime() <= now.getTime()) {
    daysUntil = daysUntil === 0 ? 7 : daysUntil + 7;
    candidate.setDate(now.getDate() + daysUntil);
    candidate.setHours(schedule.hour, schedule.minute, 0, 0);
  }

  return candidate;
}

function formatRelativeLabel(target: Date, now: Date): string {
  const startOfNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const diffDays = Math.round((startOfTarget.getTime() - startOfNow.getTime()) / 86_400_000);

  if (diffDays === 0) {
    return 'Hoy';
  }
  if (diffDays === 1) {
    return 'Mañana';
  }
  return `En ${diffDays} días`;
}
