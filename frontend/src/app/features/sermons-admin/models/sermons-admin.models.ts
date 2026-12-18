export type SermonStatus = 'Draft' | 'Published' | 'Archived';
export type SermonSeriesStatus = 'Active' | 'Completed' | 'Archived';
export type SermonVideoPlatform = 'None' | 'YouTube' | 'Vimeo' | 'Facebook' | 'Other';

export interface SermonSeriesAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly scriptureRange: string;
  readonly coverImageUrl: string | null;
  readonly status: SermonSeriesStatus;
  readonly displayOrder: number;
  readonly totalSermons: number;
  readonly publishedSermons: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface SermonAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly seriesId: string | null;
  readonly seriesTitle: string | null;
  readonly seriesSlug: string | null;
  readonly liveBroadcastId: string | null;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly speakerName: string;
  readonly speakerRole: string;
  readonly preachedOn: string;
  readonly scriptureReference: string;
  readonly bibleBook: string;
  readonly videoPlatform: SermonVideoPlatform;
  readonly videoUrl: string | null;
  readonly videoEmbedUrl: string | null;
  readonly audioUrl: string | null;
  readonly thumbnailUrl: string | null;
  readonly studyGuideUrl: string | null;
  readonly keyQuote: string;
  readonly notesMarkdown: string;
  readonly tags: readonly string[];
  readonly durationSeconds: number | null;
  readonly status: SermonStatus;
  readonly isFeatured: boolean;
  readonly publishedAtUtc: string | null;
  readonly viewCount: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface CreateSermonRequest {
  readonly title: string;
  readonly summary: string | null;
  readonly speakerName: string;
  readonly speakerRole: string | null;
  readonly preachedOn: string;
  readonly scriptureReference: string | null;
  readonly bibleBook: string | null;
  readonly videoUrl: string | null;
  readonly audioUrl: string | null;
  readonly thumbnailUrl: string | null;
  readonly studyGuideUrl: string | null;
  readonly keyQuote: string | null;
  readonly notesMarkdown: string | null;
  readonly tags: readonly string[];
  readonly durationSeconds: number | null;
  readonly seriesId: string | null;
  readonly liveBroadcastId: string | null;
  readonly customSlug: string | null;
  readonly publishImmediately: boolean;
  readonly isFeatured: boolean;
}

export interface UpdateSermonRequest {
  readonly title: string;
  readonly summary: string | null;
  readonly speakerName: string;
  readonly speakerRole: string | null;
  readonly preachedOn: string;
  readonly scriptureReference: string | null;
  readonly bibleBook: string | null;
  readonly videoUrl: string | null;
  readonly audioUrl: string | null;
  readonly thumbnailUrl: string | null;
  readonly studyGuideUrl: string | null;
  readonly keyQuote: string | null;
  readonly notesMarkdown: string | null;
  readonly tags: readonly string[];
  readonly durationSeconds: number | null;
  readonly seriesId: string | null;
  readonly liveBroadcastId: string | null;
  readonly isFeatured: boolean;
}

export interface CreateSermonSeriesRequest {
  readonly title: string;
  readonly description: string | null;
  readonly scriptureRange: string | null;
  readonly coverImageUrl: string | null;
  readonly displayOrder: number;
  readonly customSlug: string | null;
}

export interface UpdateSermonSeriesRequest {
  readonly title: string;
  readonly description: string | null;
  readonly scriptureRange: string | null;
  readonly coverImageUrl: string | null;
  readonly status: SermonSeriesStatus;
  readonly displayOrder: number;
}

export interface ResolveSermonVideoUrlResponse {
  readonly platform: SermonVideoPlatform;
  readonly normalizedUrl: string;
  readonly embedUrl: string | null;
  readonly externalVideoId: string | null;
  readonly suggestedTitle: string | null;
  readonly suggestedAuthor: string | null;
  readonly suggestedThumbnailUrl: string | null;
  readonly supportsEmbed: boolean;
}

export interface UploadSermonImageResponse {
  readonly url: string;
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly contentType: string;
}
