export type MediaAssetType = 'Video' | 'Audio' | 'Image' | 'Document';
export type MediaAssetStatus = 'PendingUpload' | 'Ready' | 'Archived' | 'Failed';
export type MediaJobType = 'VideoCut' | 'AudioAlign' | 'AudioNormalize' | 'ExternalDownload' | 'ProxyGeneration';
export type MediaJobStatus = 'Queued' | 'Processing' | 'Completed' | 'Failed' | 'Cancelled';
export type CoordinationTaskStatus = 'Backlog' | 'InProgress' | 'InReview' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface MediaProject {
  id: string;
  ministryId: string;
  name: string;
  description: string;
  eventDateUtc: string | null;
  isArchived: boolean;
  createdAtUtc: string;
}

export interface CreateMediaProjectRequest {
  name: string;
  description: string;
  eventDateUtc: string | null;
}

export interface MediaAsset {
  id: string;
  ministryId: string;
  mediaProjectId: string | null;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  durationSeconds: number | null;
  assetType: MediaAssetType;
  status: MediaAssetStatus;
  tags: string[];
  createdAtUtc: string;
}

export interface EnqueueVideoCutRequest {
  mediaProjectId: string | null;
  sourceAssetId: string;
  startSeconds: number;
  endSeconds: number;
  losslessCopy: boolean;
  outputFileName: string;
}

export interface EnqueueAudioAlignRequest {
  mediaProjectId: string | null;
  videoAssetId: string;
  audioAssetId: string;
  offsetMilliseconds: number;
  normalizeLoudness: boolean;
  targetLufs: number;
  outputFileName: string;
}

export type ExternalMediaPlatform = 'YouTube' | 'Facebook' | 'Direct';
export type ExternalDownloadMode = 'VideoMp4' | 'AudioMp3' | 'AudioM4a';
export type VideoQualityPreset = 'Best' | 'P1080' | 'P720' | 'P480';

export interface InspectExternalMediaRequest {
  sourceUrl: string;
}

export interface ExternalMediaMetadata {
  platform: ExternalMediaPlatform;
  title: string;
  channelName: string | null;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  suggestedFileName: string;
  availableHeights: number[];
}

export interface EnqueueExternalDownloadRequest {
  mediaProjectId: string | null;
  sourceUrl: string;
  outputFileName: string | null;
  mode: ExternalDownloadMode;
  quality: VideoQualityPreset;
  mediaTitle: string | null;
}

export interface EnqueueBatchAudioNormalizeRequest {
  mediaProjectId: string | null;
  sourceAssetIds: readonly string[];
  targetLufs: number;
  truePeakDb: number;
  loudnessRange: number;
  audioBitrateKbps: number;
  outputSuffix: string;
}

export interface BatchMediaJobsResponse {
  batchId: string;
  totalQueued: number;
  jobs: MediaJob[];
}

export interface MediaJob {
  id: string;
  ministryId: string;
  mediaProjectId: string | null;
  jobType: MediaJobType;
  status: MediaJobStatus;
  progressPercentage: number;
  sourceAssetId: string | null;
  secondaryAssetId: string | null;
  outputAssetId: string | null;
  parametersJson: string;
  errorMessage: string | null;
  createdAtUtc: string;
  startedAtUtc: string | null;
  completedAtUtc: string | null;
}

export interface CoordinationTask {
  id: string;
  ministryId: string;
  mediaProjectId: string | null;
  title: string;
  description: string;
  status: CoordinationTaskStatus;
  priority: TaskPriority;
  assignedUserId: string | null;
  dueDateUtc: string | null;
  createdAtUtc: string;
}

export interface CreateCoordinationTaskRequest {
  mediaProjectId: string | null;
  title: string;
  description: string;
  priority: TaskPriority;
  assignedUserId: string | null;
  dueDateUtc: string | null;
}
