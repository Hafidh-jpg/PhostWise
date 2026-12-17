export type Platform = 'Instagram' | 'TikTok' | 'Facebook' | 'LinkedIn';

export type ContentCategory =
  | 'Public Relations'
  | 'Digital Marketing'
  | 'Edukasi'
  | 'Komunikasi Organisasi';

export type ContentStatus =
  | 'Draft'
  | 'Scheduled'
  | 'Published'
  | 'Needs Revision';

export type PlannerStage =
  | 'Ideas'
  | 'In Progress'
  | 'Ready to Publish'
  | 'Published';

export type ContentFormat =
  | 'Reels'
  | 'Carousel'
  | 'Story'
  | 'Video'
  | 'Image';

export type AppLanguage = 'en' | 'id' | 'es' | 'fr';

export interface ContentMetrics {
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  engagementRate: number;
}

export interface UploadedVideoMeta {
  fileName: string;
  mimeType: string;
  size: number;
  updatedAt: string;
}

export interface ContentItem {
  id: string;
  title: string;
  description: string;
  caption: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  platform: Platform;
  category: ContentCategory;
  status: ContentStatus;
  plannerStage: PlannerStage;
  format: ContentFormat;
  targetAudience: string;
  metrics: ContentMetrics;
  uploadedVideo?: UploadedVideoMeta;
  createdAt: string;
}

export interface NotificationPreferences {
  scheduleReminder: boolean;
  optimalTimeAlert: boolean;
  revisionAlert: boolean;
  weeklyDigest: boolean;
}

export interface UserSettings {
  name: string;
  role: string;
  avatarUrl: string;
  timezone: string;
  theme: 'light' | 'dark';
  language: AppLanguage;
  notifications: NotificationPreferences;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeLabel: string;
  read: boolean;
  link: string;
}

export type AnalyticsRange = '7d' | '30d' | '90d';

export interface AiContentIdea {
  title: string;
  hook: string;
  caption: string;
  hashtags: string[];
  format: ContentFormat;
  recommendedTime: string;
  recommendedDay: string;
  rationale: string;
}

export interface AiHealthStatus {
  ok: boolean;
  model: string;
  aiConfigured: boolean;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface OptimalAiSlot {
  day: string;
  time: string;
  reason: string;
}

export interface OptimalAiAdvice {
  headline: string;
  recommendedSlots: OptimalAiSlot[];
  rationale: string;
  nextAction: string;
  model?: string;
}

export interface DriveFileRecord {
  fileId: string;
  contentId: string;
  sourceType: 'upload' | 'link';
  fileName: string;
  mimeType: string;
  size: number;
  streamUrl: string;
  downloadUrl: string;
  externalUrl?: string;
  updatedAt: string;
}

export interface CloudHealthStatus {
  ok: boolean;
  cloudDriveEnabled: boolean;
  workspaceAuthEnabled: boolean;
  maxFileBytes: number;
}
