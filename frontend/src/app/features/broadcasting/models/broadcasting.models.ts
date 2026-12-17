export type BroadcastStatus = 'Draft' | 'Scheduled' | 'Live' | 'Ended' | 'Archived';
export type LivePlatform = 'YouTube' | 'Facebook' | 'TikTok' | 'Instagram' | 'Vimeo';

export interface BroadcastPlatformLink {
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

export interface LiveBroadcast {
  readonly id: string;
  readonly ministryId: string;
  readonly mediaProjectId: string | null;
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
  readonly createdAtUtc: string;
  readonly platformLinks: readonly BroadcastPlatformLink[];
}

export interface UpsertPlatformLinkRequest {
  readonly url: string;
  readonly expectedPlatform?: LivePlatform | null;
  readonly isPrimary?: boolean;
  readonly chatEnabled?: boolean;
  readonly displayOrder?: number;
}

export interface CreateBroadcastRequest {
  readonly title: string;
  readonly description?: string | null;
  readonly speakerName?: string | null;
  readonly seriesName?: string | null;
  readonly scriptureReference?: string | null;
  readonly thumbnailUrl?: string | null;
  readonly scheduledStartUtc?: string | null;
  readonly prayerRequestsEnabled?: boolean;
  readonly mediaProjectId?: string | null;
  readonly customSlug?: string | null;
  readonly platformLinks?: readonly UpsertPlatformLinkRequest[];
}

export interface UpdateBroadcastRequest {
  readonly title: string;
  readonly description?: string | null;
  readonly speakerName?: string | null;
  readonly seriesName?: string | null;
  readonly scriptureReference?: string | null;
  readonly sermonNotesMarkdown?: string | null;
  readonly thumbnailUrl?: string | null;
  readonly scheduledStartUtc?: string | null;
  readonly prayerRequestsEnabled: boolean;
  readonly isFeatured: boolean;
  readonly mediaProjectId?: string | null;
  readonly chaptersJson?: string | null;
  readonly ctasJson?: string | null;
}

export interface ResolveBroadcastUrlRequest {
  readonly url: string;
  readonly expectedPlatform?: LivePlatform | null;
}

export interface ResolveBroadcastUrlResponse {
  readonly platform: LivePlatform;
  readonly normalizedUrl: string;
  readonly embedUrl: string | null;
  readonly externalVideoId: string | null;
  readonly supportsEmbed: boolean;
  readonly supportsLiveChat: boolean;
  readonly suggestedTitle: string | null;
  readonly suggestedAuthor: string | null;
  readonly suggestedThumbnailUrl: string | null;
}

export type MetricPlatform = 'YouTube' | 'Facebook' | 'TikTok' | 'Instagram' | 'Vimeo' | 'Web' | 'ManualTotal';

export interface RecordManualMetricsRequest {
  readonly platform: MetricPlatform;
  readonly concurrentViewers: number;
  readonly totalViews: number;
  readonly likesCount: number;
  readonly commentsCount: number;
  readonly sharesCount: number;
}

export interface MetricTimelinePoint {
  readonly capturedAtUtc: string;
  readonly platform: string;
  readonly source: string;
  readonly concurrentViewers: number;
  readonly totalViews: number;
  readonly likesCount: number;
}

export interface PlatformBreakdown {
  readonly platform: string;
  readonly peakConcurrentViewers: number;
  readonly totalViews: number;
  readonly likesCount: number;
  readonly externalClicks: number;
  readonly platformSwitches: number;
}

export interface TrafficSource {
  readonly source: string;
  readonly uniqueSessions: number;
  readonly totalEvents: number;
}

export interface DeviceBreakdown {
  readonly deviceType: string;
  readonly uniqueSessions: number;
}

export interface BroadcastAnalyticsSummary {
  readonly broadcastId: string;
  readonly title: string;
  readonly status: BroadcastStatus;
  readonly webUniqueViewers: number;
  readonly webActiveConcurrentNow: number;
  readonly averageWebWatchMinutes: number;
  readonly peakTotalConcurrentViewers: number;
  readonly combinedTotalViews: number;
  readonly totalLikes: number;
  readonly totalExternalClicks: number;
  readonly totalShares: number;
  readonly totalCalendarAdds: number;
  readonly totalCtaClicks: number;
  readonly timeline: readonly MetricTimelinePoint[];
  readonly platformBreakdown: readonly PlatformBreakdown[];
  readonly trafficSources: readonly TrafficSource[];
  readonly deviceBreakdown: readonly DeviceBreakdown[];
}

export interface OverviewBroadcastRow {
  readonly broadcastId: string;
  readonly title: string;
  readonly status: BroadcastStatus;
  readonly dateUtc: string | null;
  readonly webUniqueViewers: number;
  readonly peakConcurrentViewers: number;
  readonly combinedTotalViews: number;
  readonly totalExternalClicks: number;
}

export interface MinistryAnalyticsOverview {
  readonly days: number;
  readonly totalBroadcasts: number;
  readonly totalWebUniqueViewers: number;
  readonly combinedTotalViews: number;
  readonly highestPeakConcurrent: number;
  readonly totalExternalClicks: number;
  readonly broadcasts: readonly OverviewBroadcastRow[];
}

export type PrayerRequestStatus = 'Pending' | 'Reviewed' | 'Prayed' | 'Archived';

export interface BroadcastPrayerRequest {
  readonly id: string;
  readonly broadcastId: string;
  readonly broadcastTitle: string;
  readonly requesterName: string | null;
  readonly isAnonymous: boolean;
  readonly requestText: string;
  readonly contactInfo: string | null;
  readonly status: PrayerRequestStatus;
  readonly createdAtUtc: string;
  readonly reviewedAtUtc: string | null;
}
