export type SermonVideoPlatform = 'None' | 'YouTube' | 'Vimeo' | 'Facebook' | 'Other';
export type SermonSeriesStatus = 'Active' | 'Completed' | 'Archived';

export interface PublicSermonSeries {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly scriptureRange: string;
  readonly coverImageUrl: string | null;
  readonly status: SermonSeriesStatus;
  readonly publishedSermons: number;
}

export interface PublicSermonSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly speakerName: string;
  readonly speakerRole: string;
  readonly preachedOn: string;
  readonly scriptureReference: string;
  readonly bibleBook: string;
  readonly seriesSlug: string | null;
  readonly seriesTitle: string | null;
  readonly videoPlatform: SermonVideoPlatform;
  readonly thumbnailUrl: string | null;
  readonly durationSeconds: number | null;
  readonly tags: readonly string[];
  readonly isFeatured: boolean;
  readonly viewCount: number;
}

export interface PublicSermonDetail {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly speakerName: string;
  readonly speakerRole: string;
  readonly preachedOn: string;
  readonly scriptureReference: string;
  readonly bibleBook: string;
  readonly seriesSlug: string | null;
  readonly seriesTitle: string | null;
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
  readonly isFeatured: boolean;
  readonly publishedAtUtc: string | null;
  readonly viewCount: number;
  readonly relatedSermons: readonly PublicSermonSummary[];
}

export interface PublicSermonCatalogResponse {
  readonly items: readonly PublicSermonSummary[];
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly series: readonly PublicSermonSeries[];
  readonly speakers: readonly string[];
  readonly bibleBooks: readonly string[];
}

export interface PublicFeaturedSermonsResponse {
  readonly featured: PublicSermonSummary | null;
  readonly recent: readonly PublicSermonSummary[];
}

export interface PublicSermonQuery {
  readonly series?: string | null;
  readonly speaker?: string | null;
  readonly bibleBook?: string | null;
  readonly tag?: string | null;
  readonly search?: string | null;
  readonly page?: number;
  readonly pageSize?: number;
}
