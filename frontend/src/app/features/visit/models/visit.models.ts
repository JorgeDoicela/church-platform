import { ScheduleModality } from '../../../shared/schedules/public-schedule.models';

export type TransportModeId = 'car' | 'transit' | 'walk';

export interface VisitServiceSchedule {
  readonly id: string;
  readonly dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  readonly hour: number;
  readonly minute: number;
  readonly durationMinutes: number;
  readonly badge: string;
  readonly dayLabel: string;
  readonly timeLabel: string;
  readonly title: string;
  readonly description: string;
  readonly modality: ScheduleModality;
  readonly modalityLabel: string;
  readonly location: string;
  readonly meetingUrl: string | null;
  readonly audienceNote: string;
}

export interface TransportStep {
  readonly title: string;
  readonly detail: string;
}

export interface TransportGuide {
  readonly id: TransportModeId;
  readonly label: string;
  readonly summary: string;
  readonly estimatedNote: string;
  readonly steps: readonly TransportStep[];
}

export interface LandmarkReference {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
}

export interface FirstVisitHighlight {
  readonly id: string;
  readonly icon: 'clock' | 'heart' | 'users' | 'shield';
  readonly title: string;
  readonly description: string;
}

export interface VisitFaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export interface VisitPageContent {
  readonly churchShortName: string;
  readonly churchFullName: string;
  readonly heroEyebrow: string;
  readonly heroTitle: string;
  readonly heroSubtitle: string;
  readonly heroImageUrl: string;
  readonly heroImageAlt: string;
  readonly addressShort: string;
  readonly addressFull: string;
  readonly sectorLabel: string;
  readonly coordinatesLabel: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly googleMapsUrl: string;
  readonly googleDirectionsUrl: string;
  readonly wazeUrl: string;
  readonly googleEmbedUrl: string;
  readonly transportGuides: readonly TransportGuide[];
  readonly landmarks: readonly LandmarkReference[];
  readonly firstVisitHighlights: readonly FirstVisitHighlight[];
  readonly faqs: readonly VisitFaqItem[];
}
