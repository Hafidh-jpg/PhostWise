import type { ContentStatus, Platform, PlannerStage } from '../types';

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return num.toLocaleString('id-ID');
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
    case 'UTC':
      return 'UTC';
    default:
      return timezone;
  }
}

export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('id-ID', {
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
    bg: 'bg-[#E1F1F7] dark:bg-[#227796]/25',
    text: 'text-[#1D6B87] dark:text-[#7DD3EC]',
    border: 'border-[#B6DCE9] dark:border-[#227796]/40',
    dot: 'bg-[#227796] dark:bg-[#5CB8D9]',
    label: 'Scheduled',
  },
  Draft: {
    bg: 'bg-slate-100 dark:bg-white/[0.06]',
    text: 'text-slate-700 dark:text-white/75',
    border: 'border-slate-300/70 dark:border-white/15',
    dot: 'bg-slate-500 dark:bg-white/50',
    label: 'Draft',
  },
  'Needs Revision': {
    bg: 'bg-[#FCEFE6] dark:bg-[#F7934C]/20',
    text: 'text-[#B45309] dark:text-[#FDBA74]',
    border: 'border-[#F5CFB6] dark:border-[#F7934C]/35',
    dot: 'bg-[#F7934C] dark:bg-[#FDBA74]',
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
