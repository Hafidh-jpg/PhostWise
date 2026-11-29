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

export interface ContentMetrics {
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  engagementRate: number;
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
