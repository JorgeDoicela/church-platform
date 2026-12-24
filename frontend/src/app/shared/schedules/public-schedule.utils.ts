import { DAY_OF_WEEK_OPTIONS, PublicServiceSchedule, ScheduleModality } from './public-schedule.models';

export function parseTimeParts(hhmm: string): { hour: number; minute: number } {
  const [rawHour = '0', rawMinute = '0'] = hhmm.split(':');
  const hour = Number.parseInt(rawHour, 10);
  const minute = Number.parseInt(rawMinute, 10);
  return {
    hour: Number.isFinite(hour) ? Math.min(23, Math.max(0, hour)) : 0,
    minute: Number.isFinite(minute) ? Math.min(59, Math.max(0, minute)) : 0
  };
}

export function formatTime12h(hhmm: string): string {
  const { hour, minute } = parseTimeParts(hhmm);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const paddedMinute = String(minute).padStart(2, '0');
  return `${hour12}:${paddedMinute} ${suffix}`;
}

export function formatTimeRange(startTime: string, endTime: string | null): string {
  const formattedStart = formatTime12h(startTime);
  if (!endTime) {
    return formattedStart;
  }
  return `${formattedStart} - ${formatTime12h(endTime)}`;
}

export function getDayLabel(dayOfWeek: number, plural = true): string {
  const match = DAY_OF_WEEK_OPTIONS.find((item) => item.value === dayOfWeek);
  if (!match) {
    return '';
  }
  return plural ? match.pluralLabel : match.label;
}

export function getModalityLabel(modality: ScheduleModality): string {
  switch (modality) {
    case 'InPerson':
      return 'Presencial';
    case 'Online':
      return 'Virtual / Zoom';
    case 'Hybrid':
      return 'Híbrido';
  }
}

export function buildHeroBadgeFromSchedules(
  schedules: readonly PublicServiceSchedule[],
  fallback: string,
  sectorSuffix = 'GUAMANÍ'
): string {
  if (schedules.length === 0) {
    return fallback;
  }

  const featured = schedules.filter((s) => s.showInHeroSummary);
  const pool = featured.length > 0 ? featured : schedules;
  const sundayServices = pool.filter((s) => s.dayOfWeek === 0);

  if (sundayServices.length > 0) {
    const times = sundayServices.map((s) => formatTime12h(s.startTime)).join(' & ');
    return `DOMINGOS ${times} · ${sectorSuffix}`;
  }

  const first = pool[0];
  return `${getDayLabel(first.dayOfWeek, true).toUpperCase()} ${formatTime12h(first.startTime)} · ${sectorSuffix}`;
}

export function buildScheduleSummary(
  schedules: readonly PublicServiceSchedule[],
  fallback: string
): string {
  if (schedules.length === 0) {
    return fallback;
  }

  const featured = schedules.filter((s) => s.showInHeroSummary);
  const source = featured.length > 0 ? featured : schedules.slice(0, 3);

  const groupedByDay = new Map<number, PublicServiceSchedule[]>();
  for (const item of source) {
    const bucket = groupedByDay.get(item.dayOfWeek) ?? [];
    bucket.push(item);
    groupedByDay.set(item.dayOfWeek, bucket);
  }

  const parts: string[] = [];
  for (const [day, items] of groupedByDay.entries()) {
    const dayLabel = getDayLabel(day, true);
    const times = items.map((s) => formatTime12h(s.startTime)).join(' y ');
    parts.push(`${dayLabel} ${times}`);
  }

  return parts.join(' · ');
}

export function buildFooterServiceTimes(
  schedules: readonly PublicServiceSchedule[],
  fallback: readonly string[]
): readonly string[] {
  if (schedules.length === 0) {
    return fallback;
  }

  const lines: string[] = [];
  const sundayServices = schedules.filter((s) => s.dayOfWeek === 0);
  if (sundayServices.length > 0) {
    const times = sundayServices.map((s) => formatTimeRange(s.startTime, s.endTime)).join(' y ');
    lines.push(`Domingos: ${times}`);
  }

  const otherServices = schedules.filter((s) => s.dayOfWeek !== 0);
  for (const item of otherServices) {
    const dayLabel = getDayLabel(item.dayOfWeek, false);
    const modalityHint = item.modality === 'Online' ? ' · Zoom' : '';
    const titleLabel = item.badge || item.title;
    lines.push(`${dayLabel} (${titleLabel}${modalityHint}): ${formatTimeRange(item.startTime, item.endTime)}`);
  }

  return lines;
}
