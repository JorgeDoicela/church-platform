import { VisitServiceSchedule } from '../models/visit.models';
import { findNextServiceOccurrence } from './visit-schedule.util';

const TEST_SCHEDULES: readonly VisitServiceSchedule[] = [
  {
    id: 'domingo-primero',
    dayOfWeek: 0,
    hour: 8,
    minute: 0,
    durationMinutes: 120,
    badge: 'Primer servicio',
    dayLabel: 'DOMINGOS',
    timeLabel: '8:00 AM',
    title: 'Servicio Dominical',
    description: 'Adoración y predicación expositiva.',
    modality: 'InPerson',
    modalityLabel: 'Presencial',
    location: 'Auditorio Principal · IBSS',
    meetingUrl: null,
    audienceNote: 'Todos bienvenidos'
  },
  {
    id: 'domingo-segundo',
    dayOfWeek: 0,
    hour: 11,
    minute: 0,
    durationMinutes: 120,
    badge: 'Segundo servicio',
    dayLabel: 'DOMINGOS',
    timeLabel: '11:00 AM',
    title: 'Servicio Dominical',
    description: 'Adoración y predicación expositiva.',
    modality: 'InPerson',
    modalityLabel: 'Presencial',
    location: 'Auditorio Principal · IBSS',
    meetingUrl: null,
    audienceNote: 'Todos bienvenidos'
  },
  {
    id: 'miercoles-estudio',
    dayOfWeek: 3,
    hour: 18,
    minute: 30,
    durationMinutes: 90,
    badge: 'Oración',
    dayLabel: 'MIÉRCOLES',
    timeLabel: '6:30 PM',
    title: 'Oración',
    description: 'Reunión presencial de mitad de semana.',
    modality: 'InPerson',
    modalityLabel: 'Presencial',
    location: 'Templo Principal · IBSS',
    meetingUrl: null,
    audienceNote: 'Presencial'
  }
];

describe('visit-schedule.util', () => {
  it('picks the upcoming Sunday 11:00 AM service when it is Sunday 9:00 AM', () => {
    const sundayMorning = new Date(2026, 11, 20, 9, 0, 0);
    const next = findNextServiceOccurrence(TEST_SCHEDULES, sundayMorning);

    expect(next).not.toBeNull();
    expect(next?.schedule.id).toBe('domingo-segundo');
    expect(next?.relativeLabel).toBe('Hoy');
  });

  it('picks Wednesday study when it is Tuesday evening', () => {
    const tuesdayEvening = new Date(2026, 11, 22, 18, 0, 0);
    const next = findNextServiceOccurrence(TEST_SCHEDULES, tuesdayEvening);

    expect(next).not.toBeNull();
    expect(next?.schedule.id).toBe('miercoles-estudio');
    expect(next?.relativeLabel).toBe('Mañana');
  });
});
