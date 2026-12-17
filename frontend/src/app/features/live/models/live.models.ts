export type BroadcastStatus = 'Draft' | 'Scheduled' | 'Live' | 'Ended' | 'Archived';
export type LivePlatform = 'YouTube' | 'Facebook' | 'TikTok' | 'Instagram' | 'Vimeo';

export interface PublicPlatformLink {
  readonly id: string;
  readonly platform: LivePlatform;
  readonly originalUrl: string;
  readonly embedUrl: string | null;
  readonly externalVideoId: string | null;
  readonly supportsEmbed: boolean;
  readonly isPrimary: boolean;
  readonly chatEnabled: boolean;
  readonly displayOrder: number;
  readonly isActive: boolean;
}

export interface PublicBroadcast {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly speakerName: string;
  readonly seriesName: string;
  readonly scriptureReference: string;
  readonly sermonNotesMarkdown: string;
  readonly thumbnailUrl: string | null;
  readonly status: BroadcastStatus;
  readonly isFeatured: boolean;
  readonly prayerRequestsEnabled: boolean;
  readonly scheduledStartUtc: string | null;
  readonly actualStartUtc: string | null;
  readonly endedAtUtc: string | null;
  readonly chaptersJson: string;
  readonly ctasJson: string;
  readonly platformLinks: readonly PublicPlatformLink[];
}

export interface PublicActiveBroadcastResponse {
  readonly hasLiveNow: boolean;
  readonly activeLive: PublicBroadcast | null;
  readonly nextScheduled: PublicBroadcast | null;
  readonly latestReplay: PublicBroadcast | null;
}

export interface PublicArchiveResponse {
  readonly items: readonly PublicBroadcast[];
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
}
