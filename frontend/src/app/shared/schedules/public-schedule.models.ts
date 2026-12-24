export type ScheduleModality = 'InPerson' | 'Online' | 'Hybrid';

export interface PublicServiceSchedule {
  readonly id: string;
  readonly title: string;
  readonly badge: string;
  readonly description: string;
  readonly dayOfWeek: number; // 0 = Domingo .. 6 = Sábado
  readonly startTime: string; // "HH:mm"
  readonly endTime: string | null; // "HH:mm" | null
  readonly durationMinutes: number;
  readonly modality: ScheduleModality;
  readonly location: string;
  readonly meetingUrl: string | null;
  readonly audienceNote: string;
  readonly showInHeroSummary: boolean;
  readonly displayOrder: number;
}

export interface DayOfWeekOption {
  readonly value: number;
  readonly label: string;
  readonly pluralLabel: string;
}

export const DAY_OF_WEEK_OPTIONS: readonly DayOfWeekOption[] = [
  { value: 0, label: 'Domingo', pluralLabel: 'Domingos' },
  { value: 1, label: 'Lunes', pluralLabel: 'Lunes' },
  { value: 2, label: 'Martes', pluralLabel: 'Martes' },
  { value: 3, label: 'Miércoles', pluralLabel: 'Miércoles' },
  { value: 4, label: 'Jueves', pluralLabel: 'Jueves' },
  { value: 5, label: 'Viernes', pluralLabel: 'Viernes' },
  { value: 6, label: 'Sábado', pluralLabel: 'Sábados' }
];

export const SCHEDULE_MODALITY_OPTIONS: readonly { readonly value: ScheduleModality; readonly label: string }[] = [
  { value: 'InPerson', label: 'Presencial' },
  { value: 'Online', label: 'Virtual / Zoom' },
  { value: 'Hybrid', label: 'Híbrido' }
];
