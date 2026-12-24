import { ScheduleModality } from '../../../shared/schedules/public-schedule.models';

export interface ServiceScheduleAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly title: string;
  readonly badge: string;
  readonly description: string;
  readonly dayOfWeek: number;
  readonly startTime: string;
  readonly endTime: string | null;
  readonly durationMinutes: number;
  readonly modality: ScheduleModality;
  readonly location: string;
  readonly meetingUrl: string | null;
  readonly audienceNote: string;
  readonly isActive: boolean;
  readonly showInHeroSummary: boolean;
  readonly displayOrder: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface CreateServiceScheduleRequest {
  readonly title: string;
  readonly badge: string;
  readonly description: string;
  readonly dayOfWeek: number;
  readonly startTime: string;
  readonly endTime: string | null;
  readonly durationMinutes: number | null;
  readonly modality: ScheduleModality;
  readonly location: string;
  readonly meetingUrl: string | null;
  readonly audienceNote: string;
  readonly isActive: boolean;
  readonly showInHeroSummary: boolean;
  readonly displayOrder: number | null;
}

export interface UpdateServiceScheduleRequest {
  readonly title: string;
  readonly badge: string;
  readonly description: string;
  readonly dayOfWeek: number;
  readonly startTime: string;
  readonly endTime: string | null;
  readonly durationMinutes: number | null;
  readonly modality: ScheduleModality;
  readonly location: string;
  readonly meetingUrl: string | null;
  readonly audienceNote: string;
  readonly isActive: boolean;
  readonly showInHeroSummary: boolean;
  readonly displayOrder: number;
}

export interface ReorderServiceSchedulesRequest {
  readonly orderedIds: readonly string[];
}

export type ScheduleStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
export type ScheduleModalityFilter = 'ALL' | ScheduleModality;
