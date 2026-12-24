import { PublicServiceSchedule } from './public-schedule.models';
import {
  buildFooterServiceTimes,
  buildHeroBadgeFromSchedules,
  buildScheduleSummary,
  formatTime12h,
  formatTimeRange
} from './public-schedule.utils';

const IBSS_SAMPLE: readonly PublicServiceSchedule[] = [
  {
    id: '1',
    title: 'Servicio Dominical — Primer Servicio',
    badge: 'Primer servicio',
    description: 'Culto matutino',
    dayOfWeek: 0,
    startTime: '08:00',
    endTime: '10:00',
    durationMinutes: 120,
    modality: 'InPerson',
    location: 'Auditorio Principal · IBSS',
    meetingUrl: null,
    audienceNote: 'Todos bienvenidos',
    showInHeroSummary: true,
    displayOrder: 1
  },
  {
    id: '2',
    title: 'Servicio Dominical — Segundo Servicio',
    badge: 'Segundo servicio',
    description: 'Culto media mañana',
    dayOfWeek: 0,
    startTime: '11:00',
    endTime: '13:00',
    durationMinutes: 120,
    modality: 'InPerson',
    location: 'Auditorio Principal · IBSS',
    meetingUrl: null,
    audienceNote: 'Todos bienvenidos',
    showInHeroSummary: true,
    displayOrder: 2
  },
  {
    id: '3',
    title: 'Oración',
    badge: 'Oración',
    description: 'Oración en línea',
    dayOfWeek: 1,
    startTime: '20:00',
    endTime: null,
    durationMinutes: 60,
    modality: 'Online',
    location: 'Por Zoom',
    meetingUrl: null,
    audienceNote: 'Virtual',
    showInHeroSummary: false,
    displayOrder: 3
  },
  {
    id: '4',
    title: 'Oración',
    badge: 'Oración',
    description: 'Oración presencial',
    dayOfWeek: 3,
    startTime: '18:30',
    endTime: null,
    durationMinutes: 90,
    modality: 'InPerson',
    location: 'Templo Principal · IBSS',
    meetingUrl: null,
    audienceNote: 'Presencial',
    showInHeroSummary: true,
    displayOrder: 4
  }
];

describe('public-schedule.utils', () => {
  it('formats 24h times into 12h AM/PM labels', () => {
    expect(formatTime12h('08:00')).toBe('8:00 AM');
    expect(formatTime12h('13:00')).toBe('1:00 PM');
    expect(formatTime12h('18:30')).toBe('6:30 PM');
    expect(formatTime12h('00:00')).toBe('12:00 AM');
  });

  it('formats single time and time range cleanly', () => {
    expect(formatTimeRange('08:00', '10:00')).toBe('8:00 AM - 10:00 AM');
    expect(formatTimeRange('20:00', null)).toBe('8:00 PM');
  });

  it('builds hero badge from Sunday schedules', () => {
    expect(buildHeroBadgeFromSchedules(IBSS_SAMPLE, 'FALLBACK')).toBe(
      'DOMINGOS 8:00 AM & 11:00 AM · GUAMANÍ'
    );
  });

  it('builds concise schedule summary from featured items', () => {
    expect(buildScheduleSummary(IBSS_SAMPLE, 'FALLBACK')).toBe(
      'Domingos 8:00 AM y 11:00 AM · Miércoles 6:30 PM'
    );
  });

  it('builds grouped footer service times including Zoom modality indicator', () => {
    expect(buildFooterServiceTimes(IBSS_SAMPLE, [])).toEqual([
      'Domingos: 8:00 AM - 10:00 AM y 11:00 AM - 1:00 PM',
      'Lunes (Oración · Zoom): 8:00 PM',
      'Miércoles (Oración): 6:30 PM'
    ]);
  });
});
