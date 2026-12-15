import type { AppLanguage, ContentStatus, Platform, PlannerStage } from '../types';
import { LOCALE_MAP } from '../i18n/translations';

export function formatCompactNumber(
  num: number,
  language: AppLanguage = 'en'
): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return num.toLocaleString(LOCALE_MAP[language] || 'en-US');
}

export function getTimezoneSuffix(timezone: string): string {
  switch (timezone) {
    case 'Asia/Jakarta':
      return 'WIB';
    case 'Asia/Makassar':
      return 'WITA';
    case 'Asia/Jayapura':
      return 'WIT';
    case 'Asia/Singapore':
      return 'SGT';
    case 'America/New_York':
      return 'EST';
    case 'America/Los_Angeles':
      return 'PST';
    case 'Europe/London':
      return 'GMT';
    case 'Europe/Paris':
      return 'CET';
    case 'Asia/Tokyo':
      return 'JST';
    case 'UTC':
      return 'UTC';
    default:
      return timezone;
  }
}

export function formatDisplayDate(
  dateStr: string,
  language: AppLanguage = 'en'
): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(LOCALE_MAP[language] || 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const STATUS_STYLES: Record<
  ContentStatus,
  {
    bg: string;
    text: string;
    border: string;
    dot: string;
    label: string;
  }
> = {
  Published: {
    bg: 'bg-emerald-500/12 dark:bg-emerald-500/15',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-300/60 dark:border-emerald-400/25',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    label: 'Published',
  },
  Scheduled: {
    bg: 'bg-[#E6EEF6] dark:bg-[#2C5282]/30',
    text: 'text-[#2C5282] dark:text-[#93C5FD]',
    border: 'border-[#2C5282]/25 dark:border-[#63B3ED]/35',
    dot: 'bg-[#2C5282] dark:bg-[#63B3ED]',
    label: 'Scheduled',
  },
  Draft: {
    bg: 'bg-[#F0F4F8] dark:bg-white/[0.06]',
    text: 'text-[#4A5568] dark:text-[#CBD5E1]',
    border: 'border-[#CBD5E1] dark:border-white/15',
    dot: 'bg-[#64748B] dark:bg-white/50',
    label: 'Draft',
  },
  'Needs Revision': {
    bg: 'bg-[#FEF6E4] dark:bg-[#D69E2E]/20',
    text: 'text-[#975A16] dark:text-[#F6C453]',
    border: 'border-[#D69E2E]/40 dark:border-[#D69E2E]/40',
    dot: 'bg-[#D69E2E] dark:bg-[#F6C453]',
    label: 'Needs Revision',
  },
};

export const PLATFORM_META: Record<
  Platform,
  {
    color: string;
    softBg: string;
    text: string;
    short: string;
  }
> = {
  Instagram: {
    color: '#D63384',
    softBg: 'bg-pink-50 dark:bg-pink-950/40',
    text: 'text-pink-700 dark:text-pink-300',
    short: 'IG',
  },
  TikTok: {
    color: '#0F172A',
    softBg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-800 dark:text-slate-200',
    short: 'TT',
  },
  Facebook: {
    color: '#2563EB',
    softBg: 'bg-blue-50 dark:bg-blue-950/40',
    text: 'text-blue-700 dark:text-blue-300',
    short: 'FB',
  },
  LinkedIn: {
    color: '#0A66C2',
    softBg: 'bg-sky-50 dark:bg-sky-950/40',
    text: 'text-sky-700 dark:text-sky-300',
    short: 'IN',
  },
};

export function mapStatusToStage(status: ContentStatus): PlannerStage {
  switch (status) {
    case 'Draft':
      return 'Ideas';
    case 'Needs Revision':
      return 'In Progress';
    case 'Scheduled':
      return 'Ready to Publish';
    case 'Published':
      return 'Published';
  }
}

export function mapStageToStatus(stage: PlannerStage): ContentStatus {
  switch (stage) {
    case 'Ideas':
      return 'Draft';
    case 'In Progress':
      return 'Needs Revision';
    case 'Ready to Publish':
      return 'Scheduled';
    case 'Published':
      return 'Published';
  }
}
