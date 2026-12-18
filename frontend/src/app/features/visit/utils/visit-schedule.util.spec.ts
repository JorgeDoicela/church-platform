import { VISIT_PAGE_CONTENT } from '../data/visit.content';
import { buildServiceCalendarIcs, findNextServiceOccurrence } from './visit-schedule.util';

describe('visit-schedule.util', () => {
  it('picks the upcoming Sunday 11:00 AM service when it is Sunday 9:00 AM', () => {
    const sundayMorning = new Date(2026, 11, 20, 9, 0, 0); // Sunday Dec 20, 2026 09:00
    const next = findNextServiceOccurrence(VISIT_PAGE_CONTENT.schedules, sundayMorning);

    expect(next).not.toBeNull();
    expect(next?.schedule.id).toBe('domingo-segundo');
    expect(next?.relativeLabel).toBe('Hoy');
  });

  it('picks Wednesday study when it is Tuesday evening', () => {
    const tuesdayEvening = new Date(2026, 11, 22, 18, 0, 0); // Tuesday Dec 22, 2026
    const next = findNextServiceOccurrence(VISIT_PAGE_CONTENT.schedules, tuesdayEvening);

    expect(next).not.toBeNull();
    expect(next?.schedule.id).toBe('miercoles-estudio');
    expect(next?.relativeLabel).toBe('Mañana');
  });

  it('builds a valid ICS calendar payload', () => {
    const schedule = VISIT_PAGE_CONTENT.schedules[0];
    const start = new Date(2026, 11, 20, 8, 0, 0);
    const ics = buildServiceCalendarIcs(schedule, start, VISIT_PAGE_CONTENT.addressFull);

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('SUMMARY:IBSS');
    expect(ics).toContain('END:VCALENDAR');
  });
});
