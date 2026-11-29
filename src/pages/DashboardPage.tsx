import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart2,
  Calendar,
  CalendarDays,
  ChevronDown,
  Clock3,
  Eye,
  FileEdit,
  FileText,
  Flame,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import type { Platform } from '../types';
import {
  ScrollItem,
  ScrollSection,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import {
  formatCompactNumber,
  formatDisplayDate,
  getTimezoneSuffix,
  PLATFORM_META,
  STATUS_STYLES,
} from '../utils/formatters';

type PeriodOption = '7d' | '30d' | '90d';

const PERIOD_LABELS: Record<PeriodOption, string> = {
  '7d': '18 – 24 Nov, 2026',
  '30d': '1 – 30 Nov, 2026',
  '90d': 'Sep – Nov, 2026',
};

const GAUGE_PLATFORM_DATA: Record<
  Platform | 'All',
  {
    score: number;
    headline: string;
    subline: string;
  }
> = {
  All: {
    score: 84,
    headline: 'Balanced Content Pipeline',
    subline: 'Optimal Schedule & Consistency Index',
  },
  Instagram: {
    score: 91,
    headline: 'Prime-Time Alignment High',
    subline: '18.00 – 20.00 WIB · +42% Engagement Lift',
  },
  TikTok: {
    score: 88,
    headline: 'Strong Short-Video Cadence',
    subline: '18.30 – 21.00 WIB · +47% Engagement Lift',
  },
  LinkedIn: {
    score: 79,
    headline: 'Morning Thought Leadership',
    subline: '08.00 – 10.00 WIB · +36% Engagement Lift',
  },
  Facebook: {
    score: 74,
    headline: 'Midday Community Reach',
    subline: '12.00 – 14.00 WIB · +31% Engagement Lift',
  },
};

const REACH_BLOCKS: Array<{
  channel: string;
  blocks: number[];
}> = [
  { channel: 'LinkedIn', blocks: [1, 2, 5, 9] },
  { channel: 'TikTok', blocks: [0, 4, 5, 7, 8, 10, 11] },
  { channel: 'Instagram', blocks: [0, 2, 3, 6, 7, 9, 10] },
];

const ENGAGEMENT_CURVE = [
  { time: '08', current: 2.8, previous: 2.1 },
  { time: '10', current: 3.1, previous: 2.3 },
  { time: '12', current: 4.5, previous: 3.4 },
  { time: '15', current: 4.7, previous: 3.6 },
  { time: '18', current: 6.2, previous: 4.9 },
  { time: '20', current: 6.5, previous: 5.2 },
  { time: '22', current: 5.8, previous: 4.8 },
];

const WEEKLY_POST_CAPSULES = [
  { day: 'S', start: 25, height: 42, active: true },
  { day: 'S', start: 18, height: 64, active: true },
  { day: 'R', start: 22, height: 54, active: true },
  { day: 'K', start: 14, height: 68, active: true },
  { day: 'J', start: 30, height: 34, active: true },
  { day: 'S', start: 24, height: 46, active: false },
  { day: 'M', start: 28, height: 38, active: false },
];

const CADENCE_BARS = [
  18, 24, 16, 30, 22, 26, 20, 34, 28, 18, 22, 38, 32, 24, 29, 44, 56, 72, 96,
  68, 52, 38, 30, 24, 20, 26, 18, 22, 16, 20,
];

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    contents,
    kpis,
    settings,
    setSearchQuery,
    openCreateModal,
    openEditModal,
  } = usePostwise();

  const [period, setPeriod] = useState<PeriodOption>('30d');
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
  const [gaugePlatform, setGaugePlatform] = useState<Platform | 'All'>('All');
  const [showHouseIntro, setShowHouseIntro] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowHouseIntro(false);
    }, 750);
    return () => window.clearTimeout(timer);
  }, []);

  const tzSuffix = getTimezoneSuffix(settings.timezone);

  const multiplier = period === '7d' ? 0.34 : period === '30d' ? 1 : 2.6;
  const displayedReach = Math.round(kpis.totalReach * multiplier);
  const displayedFollowers = Math.round(kpis.followerGrowth * multiplier);
  const displayedPosts =
    period === '7d'
      ? Math.max(6, Math.round(kpis.totalPublished * 0.35))
      : period === '30d'
      ? kpis.totalPublished
      : Math.round(kpis.totalPublished * 2.5);

  const upcomingContents = useMemo(() => {
    return contents
      .filter((c) => c.status !== 'Published')
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
      .slice(0, 4);
  }, [contents]);

  const recentPublished = useMemo(() => {
    return contents
      .filter((c) => c.status === 'Published')
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5);
  }, [contents]);

  const gaugeData = GAUGE_PLATFORM_DATA[gaugePlatform];

  const totalTicks = 36;
  const activeTicks = Math.round((gaugeData.score / 100) * totalTicks);

  const glassCard =
    'rounded-3xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.012] hover:border-[#A855F7]/65 dark:hover:border-[#C084FC]/50 hover:shadow-[0_18px_42px_-8px_rgba(124,58,237,0.24)] dark:hover:shadow-[0_20px_48px_-8px_rgba(168,85,247,0.28)]';

  return (
    <AnimatePresence mode="wait">
      {showHouseIntro ? (
        <motion.div
          key="dashboard-house-intro"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`min-h-[440px] ${glassCard} flex flex-col items-center justify-center p-8`}
        >
          <div className="relative w-44 h-36 flex items-center justify-center">
            <div className="absolute inset-4 rounded-full bg-[#7C3AED]/20 dark:bg-[#A855F7]/20 blur-2xl" />
            <svg
              viewBox="0 0 160 130"
              className="relative z-10 w-full h-full overflow-visible"
              aria-hidden="true"
            >
              {/* Blueprint grid guides */}
              <line
                x1="14"
                y1="114"
                x2="146"
                y2="114"
                className="stroke-purple-300/60 dark:stroke-white/15"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <line
                x1="80"
                y1="10"
                x2="80"
                y2="118"
                className="stroke-purple-300/50 dark:stroke-white/12"
                strokeWidth="1"
                strokeDasharray="3 3"
              />

              {/* Main house wireframe perimeter */}
              <motion.path
                d="M 24 62 L 80 18 L 136 62 L 136 114 L 24 114 Z"
                fill="none"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-[#7C3AED] dark:stroke-[#C084FC]"
                initial={{ pathLength: 0, opacity: 0.3 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Roof beam & chimney frame */}
              <motion.path
                d="M 18 62 L 142 62"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="stroke-[#A855F7] dark:stroke-[#DDD6FE]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.14, duration: 0.38, ease: 'easeOut' }}
              />
              <motion.path
                d="M 106 38 L 106 22 L 119 22 L 119 48"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-[#7C3AED] dark:stroke-[#C084FC]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.2, duration: 0.32, ease: 'easeOut' }}
              />

              {/* Door wireframe */}
              <motion.path
                d="M 68 114 L 68 78 L 92 78 L 92 114"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-[#5B21B6] dark:stroke-[#E9D5FF]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.26, duration: 0.35, ease: 'easeOut' }}
              />

              {/* Left window wireframe */}
              <motion.path
                d="M 35 76 H 55 V 96 H 35 Z M 45 76 V 96 M 35 86 H 55"
                fill="none"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-[#A855F7] dark:stroke-[#C084FC]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.32, duration: 0.34, ease: 'easeOut' }}
              />

              {/* Blueprint vertex nodes */}
              {[
                [80, 18],
                [24, 62],
                [136, 62],
                [24, 114],
                [136, 114],
              ].map(([cx, cy], idx) => (
                <motion.circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r="3.2"
                  className="fill-[#7C3AED] dark:fill-[#E9D5FF]"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15 + idx * 0.06, duration: 0.2 }}
                />
              ))}
            </svg>
          </div>

          <p className="mt-4 text-sm font-semibold tracking-wide text-[#140F24] dark:text-white">
            Menyiapkan Dashboard...
          </p>
          <p className="mt-1 text-xs text-[#5B4D7A] dark:text-white/55">
            Merangkai ringkasan metrik dan antrean konten Anda
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="dashboard-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-5"
        >
      {/* Right-aligned Utility Toolbar */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={() => {
            const input = document.querySelector<HTMLInputElement>(
              'input[aria-label="Cari konten"]'
            );
            input?.focus();
            setSearchQuery('Nov');
          }}
          title="Cari Cepat Konten"
          aria-label="Cari cepat konten"
          className="w-10 h-10 rounded-full border border-purple-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md hover:border-[#7C3AED]/70 hover:bg-purple-50 dark:hover:bg-white/15 text-[#140F24] dark:text-white flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_10px_24px_rgba(124,58,237,0.3)]"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            if (upcomingContents[0]) {
              openEditModal(upcomingContents[0]);
            } else {
              openCreateModal();
            }
          }}
          title="Edit Jadwal Terdekat"
          aria-label="Edit jadwal terdekat"
          className="w-10 h-10 rounded-full border border-purple-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md hover:border-[#7C3AED]/70 hover:bg-purple-50 dark:hover:bg-white/15 text-[#140F24] dark:text-white flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_10px_24px_rgba(124,58,237,0.3)]"
        >
          <FileEdit className="w-4 h-4" />
        </button>

        {/* Date Range Pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setPeriodMenuOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-purple-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md hover:border-[#7C3AED]/70 text-xs font-medium text-[#140F24] dark:text-white transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.04] hover:shadow-[0_10px_24px_rgba(124,58,237,0.28)] whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#C084FC]" />
            <span className="font-mono tabular-nums">
              {PERIOD_LABELS[period]}
            </span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>

          {periodMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white/95 dark:bg-[#120F1D]/90 backdrop-blur-xl border border-purple-200/80 dark:border-white/15 shadow-2xl overflow-hidden z-40">
              {(['7d', '30d', '90d'] as PeriodOption[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setPeriod(opt);
                    setPeriodMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2.5 text-xs font-medium transition-colors ${
                    period === opt
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-[#140F24] dark:text-white/85 hover:bg-purple-50 dark:hover:bg-white/10'
                  }`}
                >
                  {PERIOD_LABELS[opt]}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-purple-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md hover:bg-[#7C3AED] hover:border-[#7C3AED] hover:text-white text-xs font-semibold text-[#140F24] dark:text-white transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.04] hover:shadow-[0_10px_24px_rgba(124,58,237,0.34)] whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Schedule Post
        </button>

        <button
          type="button"
          onClick={() => navigate('/analytics')}
          className="px-4 py-2 rounded-full border border-[#7C3AED] bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.04] hover:shadow-[0_12px_26px_rgba(124,58,237,0.45)] whitespace-nowrap shadow-sm shadow-purple-950/30"
        >
          Lihat Laporan
        </button>
      </div>

      {/* Main 12-Col Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left 9 Columns */}
        <div className="lg:col-span-9 flex flex-col gap-4">
          {/* Top Row: 3 Compact Stat Bento Cards */}
          <ScrollStagger className="grid grid-cols-1 md:grid-cols-3 gap-4" stagger={0.08}>
            {/* Card 1: Total Reach */}
            <ScrollItem className="flex">
            <div className={`${glassCard} w-full p-5 flex flex-col justify-between`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#A855F7]/25 to-[#7C3AED]/25 border border-[#A855F7]/30 flex items-center justify-center text-[#7C3AED] dark:text-[#C084FC]">
                    <Eye className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-[#140F24] dark:text-white">
                    <ScrollWords text="Total Reach" stagger={0.05} />
                  </span>
                </div>
                <span className="text-[11px] text-[#5B4D7A] dark:text-white/50">
                  {period === '7d'
                    ? 'Last 7 days'
                    : period === '30d'
                    ? 'Last 30 days'
                    : 'Last 90 days'}
                </span>
              </div>

              {/* Purple Block Matrix */}
              <div className="my-5 space-y-2">
                {REACH_BLOCKS.map((row) => (
                  <div key={row.channel} className="flex items-center gap-2">
                    <span className="w-16 text-[10px] text-[#5B4D7A] dark:text-white/55 truncate">
                      {row.channel}
                    </span>
                    <div className="flex-1 grid grid-cols-12 gap-1">
                      {Array.from({ length: 12 }, (_, idx) => {
                        const active = row.blocks.includes(idx);
                        return (
                          <span
                            key={idx}
                            className={`h-3.5 rounded-[3px] ${
                              active
                                ? 'bg-[#7C3AED] dark:bg-[#A855F7]'
                                : 'bg-purple-100/90 dark:bg-white/[0.06]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="flex justify-between pl-[72px] text-[10px] font-mono tabular-nums text-[#7B6D9E] dark:text-white/45 pt-0.5">
                  <span>08</span>
                  <span>12</span>
                  <span>18</span>
                  <span>22</span>
                </div>
              </div>

              <div>
                <div className="text-2xl font-bold font-display tabular-nums text-[#140F24] dark:text-white">
                  {formatCompactNumber(displayedReach)}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#5B4D7A] dark:text-white/55">
                  <TrendingUp className="w-3 h-3 text-[#7C3AED] dark:text-[#C084FC]" />
                  <span>Jangkauan Organik · +18.2%</span>
                </div>
              </div>
            </div>
            </ScrollItem>

            {/* Card 2: Average Engagement */}
            <ScrollItem className="flex">
            <div className={`${glassCard} w-full p-5 flex flex-col justify-between`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#C084FC]/25 to-[#7C3AED]/25 border border-[#C084FC]/30 flex items-center justify-center text-[#7C3AED] dark:text-[#DDD6FE]">
                    <Activity className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-[#140F24] dark:text-white">
                    <ScrollWords text="Engagement" stagger={0.05} />
                  </span>
                </div>
                <span className="text-[11px] text-[#5B4D7A] dark:text-white/50">
                  Avg Rate
                </span>
              </div>

              <div className="h-28 w-full my-3">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={ENGAGEMENT_CURVE}
                    margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 10, fill: '#9487B8' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#9487B8' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#120F1D',
                        border: '1px solid rgba(192, 132, 252, 0.25)',
                        borderRadius: '10px',
                        color: '#FFFFFF',
                        fontSize: '11px',
                      }}
                      formatter={(v) => [`${Number(v ?? 0)}%`, 'Rate']}
                    />
                    <Line
                      type="monotone"
                      dataKey="current"
                      stroke="#C084FC"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="previous"
                      stroke="#7C3AED"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div>
                <div className="text-2xl font-bold font-display tabular-nums text-[#140F24] dark:text-white">
                  {kpis.avgEngagement.toFixed(1)}%
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#5B4D7A] dark:text-white/55">
                  <Sparkles className="w-3 h-3 text-[#A855F7] dark:text-[#C084FC]" />
                  <span>+0.9% dari periode sebelumnya</span>
                </div>
              </div>
            </div>
            </ScrollItem>

            {/* Card 3: Total Posts */}
            <ScrollItem className="flex">
            <div className={`${glassCard} w-full p-5 flex flex-col justify-between`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED]/25 to-[#C084FC]/25 border border-[#7C3AED]/30 flex items-center justify-center text-[#7C3AED] dark:text-[#C084FC]">
                    <FileText className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-[#140F24] dark:text-white">
                    <ScrollWords text="Total Posts" stagger={0.05} />
                  </span>
                </div>
                <span className="text-[11px] text-[#5B4D7A] dark:text-white/50">
                  Nov 2026
                </span>
              </div>

              {/* 7-Day Purple Capsules */}
              <div className="my-4 grid grid-cols-7 gap-2 items-end h-24 pt-2">
                {WEEKLY_POST_CAPSULES.map((col, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center gap-1.5 h-full"
                  >
                    <div className="relative w-full flex-1 rounded-md bg-purple-100/80 dark:bg-white/[0.06] overflow-hidden">
                      <div
                        className={`absolute left-0 right-0 rounded-md ${
                          col.active
                            ? idx === 3
                              ? 'bg-[#7C3AED]'
                              : 'bg-[#A855F7]'
                            : 'bg-purple-500/30'
                        }`}
                        style={{
                          top: `${col.start}%`,
                          height: `${col.height}%`,
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-[#7B6D9E] dark:text-white/50">
                      {col.day}
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold font-display tabular-nums text-[#140F24] dark:text-white">
                    {displayedPosts}
                  </span>
                  <span className="text-xs font-medium text-[#5B4D7A] dark:text-white/60">
                    Posts
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#5B4D7A] dark:text-white/55">
                  <Flame className="w-3 h-3 text-[#7C3AED] dark:text-[#C084FC]" />
                  <span>+12.4% konsistensi unggahan</span>
                </div>
              </div>
            </div>
            </ScrollItem>
          </ScrollStagger>

          {/* Bottom Row: 2 Wide Bento Cards */}
          <ScrollStagger className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1" stagger={0.09} delay={0.06}>
            {/* Card 4: Follower Growth */}
            <ScrollItem className="flex">
            <div className={`${glassCard} w-full p-5 sm:p-6 flex flex-col justify-between`}>
              <div className="flex items-start justify-between">
                <span className="text-sm font-semibold text-[#140F24] dark:text-white">
                  <ScrollWords text="Follower Growth" stagger={0.05} />
                </span>
              </div>

              <div className="text-center my-2">
                <div className="text-3xl sm:text-4xl font-extrabold font-display tabular-nums text-[#7C3AED] dark:text-[#C084FC]">
                  +{formatCompactNumber(displayedFollowers)}
                </div>
                <div className="text-xs font-semibold text-[#140F24] dark:text-white mt-1">
                  Pertumbuhan Audiens Kuat
                </div>
                <div className="text-[11px] text-[#5B4D7A] dark:text-white/55 mt-0.5">
                  +14.6% dibanding rata-rata bulan lalu
                </div>
              </div>

              {/* Dual-Tone Flowing SVG Waves */}
              <div className="my-2 h-16 w-full">
                <svg
                  viewBox="0 0 360 64"
                  className="w-full h-full overflow-visible"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M0,38 C60,12 120,56 180,32 C240,10 300,52 360,26"
                    fill="none"
                    stroke="#7C3AED"
                    strokeWidth="2"
                    strokeOpacity="0.95"
                  />
                  <path
                    d="M0,26 C70,54 130,12 200,38 C265,58 315,18 360,36"
                    fill="none"
                    stroke="#C084FC"
                    strokeWidth="1.8"
                    strokeOpacity="0.9"
                  />
                  <path
                    d="M0,34 C80,46 150,22 220,30 C290,40 325,28 360,32"
                    fill="none"
                    stroke="currentColor"
                    className="text-[#140F24]/20 dark:text-white/25"
                    strokeWidth="1.2"
                  />
                </svg>
              </div>

              <div className="pt-3 border-t border-purple-200/70 dark:border-white/10 grid grid-cols-3 items-end text-xs">
                <div>
                  <div className="text-[10px] text-[#5B4D7A] dark:text-white/50">
                    Top Day
                  </div>
                  <div className="font-bold text-[#140F24] dark:text-white mt-0.5">
                    Kamis
                  </div>
                </div>

                <Link
                  to="/analytics"
                  className="flex flex-col items-center gap-1 text-[#5B4D7A] dark:text-white/65 hover:text-[#7C3AED] dark:hover:text-[#C084FC] transition-colors"
                >
                  <BarChart2 className="w-4 h-4" />
                  <span className="text-[10px] font-medium">Insights</span>
                </Link>

                <div className="text-right">
                  <div className="text-[10px] text-[#5B4D7A] dark:text-white/50">
                    Save Rate
                  </div>
                  <div className="font-bold font-mono tabular-nums text-[#140F24] dark:text-white mt-0.5">
                    6.4%
                  </div>
                </div>
              </div>
            </div>
            </ScrollItem>

            {/* Card 5: Optimal Posting Time */}
            <ScrollItem className="flex">
            <div className={`${glassCard} w-full p-5 sm:p-6 flex flex-col justify-between`}>
              <div className="flex items-start justify-between">
                <span className="text-sm font-semibold text-[#140F24] dark:text-white">
                  <ScrollWords text="Optimal Posting" stagger={0.05} />
                </span>
              </div>

              <div className="text-center my-2">
                <div className="text-3xl sm:text-4xl font-extrabold font-display tabular-nums text-[#7C3AED] dark:text-[#C084FC]">
                  19:00
                </div>
                <div className="text-xs font-semibold text-[#140F24] dark:text-white mt-1">
                  Prime-Time Malam ({tzSuffix})
                </div>
                <div className="text-[11px] text-[#5B4D7A] dark:text-white/55 mt-0.5">
                  Potensi Engagement +42%
                </div>
              </div>

              {/* Equalizer / Cadence Bars with Purple Peak Highlight */}
              <div className="my-2 h-16 flex items-center justify-between gap-1 px-1">
                {CADENCE_BARS.map((val, idx) => {
                  const isPeak = idx === 18;
                  return (
                    <span
                      key={idx}
                      className={`w-1 rounded-full transition-colors ${
                        isPeak
                          ? 'bg-[#7C3AED] dark:bg-[#C084FC]'
                          : idx >= 15 && idx <= 21
                          ? 'bg-[#A855F7]/75'
                          : 'bg-purple-200 dark:bg-white/20'
                      }`}
                      style={{ height: `${Math.max(18, val)}%` }}
                    />
                  );
                })}
              </div>

              <div className="pt-3 border-t border-purple-200/70 dark:border-white/10 grid grid-cols-3 items-end text-xs">
                <div>
                  <div className="text-[10px] text-[#5B4D7A] dark:text-white/50">
                    Best Window
                  </div>
                  <div className="font-bold font-mono tabular-nums text-[#140F24] dark:text-white mt-0.5">
                    18 – 20
                  </div>
                </div>

                <Link
                  to="/optimal-time"
                  className="flex flex-col items-center gap-1 text-[#5B4D7A] dark:text-white/65 hover:text-[#7C3AED] dark:hover:text-[#C084FC] transition-colors"
                >
                  <Clock3 className="w-4 h-4" />
                  <span className="text-[10px] font-medium">Insights</span>
                </Link>

                <div className="text-right">
                  <div className="text-[10px] text-[#5B4D7A] dark:text-white/50">
                    Best Platform
                  </div>
                  <div className="font-bold text-[#140F24] dark:text-white mt-0.5">
                    Instagram
                  </div>
                </div>
              </div>
            </div>
            </ScrollItem>
          </ScrollStagger>
        </div>

        {/* Right 3 Columns: Tall Radial Gauge Card */}
        <ScrollSection delay={0.16} className="lg:col-span-3 flex">
        <div
          className={`${glassCard} w-full p-5 sm:p-6 flex flex-col justify-between bg-gradient-to-b from-white/85 to-purple-50/75 dark:from-[#1C1430]/85 dark:via-[#120F1D]/85 dark:to-[#0A0812]/90`}
        >
          {/* Top Circular Platform Switcher Icons */}
          <div className="flex items-center justify-center gap-1.5">
            {(
              [
                { id: 'All', label: 'All' },
                { id: 'Instagram', label: 'IG' },
                { id: 'TikTok', label: 'TT' },
                { id: 'LinkedIn', label: 'IN' },
                { id: 'Facebook', label: 'FB' },
              ] as Array<{ id: Platform | 'All'; label: string }>
            ).map((p) => {
              const active = gaugePlatform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setGaugePlatform(p.id)}
                  className={`w-9 h-9 rounded-full text-[11px] font-bold transition-all duration-200 hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_18px_rgba(124,58,237,0.35)] ${
                    active
                      ? 'bg-[#7C3AED] text-white dark:bg-white dark:text-[#0B0914] shadow-md scale-105'
                      : 'bg-purple-100/80 dark:bg-white/10 text-[#4A3D6B] dark:text-white/70 hover:text-[#7C3AED] dark:hover:text-white'
                  }`}
                  title={`Filter kesiapan ${p.id}`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Center Semicircular Segmented Radial Gauge */}
          <div className="my-6 flex flex-col items-center">
            <span className="text-[11px] font-medium text-[#5B4D7A] dark:text-white/60 mb-2">
              Readiness · {gaugePlatform === 'All' ? 'Semua Kanal' : gaugePlatform}
            </span>

            <div className="relative w-56 h-36 flex items-end justify-center">
              <svg
                viewBox="0 0 220 125"
                className="w-full h-full overflow-visible"
                aria-hidden="true"
              >
                {Array.from({ length: totalTicks }, (_, i) => {
                  const angleDeg = 180 + (i / (totalTicks - 1)) * 180;
                  const angleRad = (angleDeg * Math.PI) / 180;
                  const rInner = 76;
                  const rOuter = 94;
                  const cx = 110;
                  const cy = 110;
                  const x1 = cx + rInner * Math.cos(angleRad);
                  const y1 = cy + rInner * Math.sin(angleRad);
                  const x2 = cx + rOuter * Math.cos(angleRad);
                  const y2 = cy + rOuter * Math.sin(angleRad);
                  const isFilled = i < activeTicks;
                  return (
                    <line
                      key={i}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={
                        isFilled
                          ? i > activeTicks - 5
                            ? '#7C3AED'
                            : '#A855F7'
                          : 'currentColor'
                      }
                      className={
                        isFilled ? '' : 'text-purple-200 dark:text-white/15'
                      }
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>

              <div className="absolute bottom-3 text-center">
                <div className="text-3xl font-extrabold font-display tabular-nums text-[#140F24] dark:text-white">
                  {gaugeData.score}%
                </div>
              </div>
            </div>

            {/* Subtle Organic Wave Under Gauge */}
            <div className="w-44 h-10 mt-1">
              <svg
                viewBox="0 0 180 40"
                className="w-full h-full"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0,22 C35,6 65,36 95,20 C125,4 150,32 180,18"
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth="1.6"
                />
                <path
                  d="M0,18 C40,34 75,8 110,22 C140,34 160,12 180,24"
                  fill="none"
                  stroke="#C084FC"
                  strokeWidth="1.4"
                />
              </svg>
            </div>
          </div>

          {/* Bottom Summary & CTA */}
          <div className="text-center space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#140F24] dark:text-white">
                {gaugeData.headline}
              </h3>
              <p className="text-[11px] text-[#5B4D7A] dark:text-white/55 mt-0.5">
                {gaugeData.subline}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
              <Link
                to="/calendar"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_10px_22px_rgba(124,58,237,0.45)]"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Kalender
              </Link>
              <Link
                to="/planner"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-purple-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md hover:border-[#7C3AED]/70 text-xs font-semibold text-[#140F24] dark:text-white transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_10px_22px_rgba(124,58,237,0.28)]"
              >
                <Users className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#C084FC]" />
                Planner
              </Link>
            </div>
          </div>
        </div>
        </ScrollSection>
      </div>

      {/* Bottom Workspace Strip: Upcoming Queue & Recent Publications */}
      <ScrollStagger className="grid grid-cols-1 lg:grid-cols-3 gap-4" stagger={0.1}>
        {/* Upcoming Queue */}
        <ScrollItem className="flex">
        <section className={`${glassCard} w-full p-5`}>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-bold text-[#140F24] dark:text-white">
                <ScrollWords text="Antrean Terjadwal" />
              </h2>
              <p className="text-[11px] text-[#5B4D7A] dark:text-white/50">
                November 2026
              </p>
            </div>
            <Link
              to="/calendar"
              className="text-xs font-semibold text-[#7C3AED] dark:text-[#C084FC] hover:underline"
            >
              Semua →
            </Link>
          </div>

          <div className="divide-y divide-purple-100 dark:divide-white/10">
            {upcomingContents.map((item) => {
              const st = STATUS_STYLES[item.status];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="w-full text-left py-2.5 first:pt-1 last:pb-1 hover:bg-purple-50/80 dark:hover:bg-white/[0.08] -mx-2 px-2.5 rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.015] hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-[#5B4D7A] dark:text-white/55">
                    <span>
                      {formatDisplayDate(item.date)} · {item.time}
                    </span>
                    <span className={`font-semibold ${st.text}`}>
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#140F24] dark:text-white mt-0.5 truncate">
                    {item.title}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
        </ScrollItem>

        {/* Recent Published Table */}
        <ScrollItem className="lg:col-span-2 flex">
        <section className={`${glassCard} w-full overflow-hidden`}>
          <div className="px-5 py-4 border-b border-purple-100 dark:border-white/10 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#140F24] dark:text-white">
                <ScrollWords text="Publikasi Terakhir & Performa" />
              </h2>
              <p className="text-[11px] text-[#5B4D7A] dark:text-white/50">
                Klik baris untuk mengedit detail atau memperbarui metrik.
              </p>
            </div>
            <Link
              to="/analytics"
              className="text-xs font-semibold text-[#7C3AED] dark:text-[#C084FC] hover:underline"
            >
              Analytics →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-purple-100 dark:border-white/10 text-[10px] font-semibold text-[#5B4D7A] dark:text-white/50">
                  <th className="py-2.5 px-5">Judul Konten</th>
                  <th className="py-2.5 px-3">Platform</th>
                  <th className="py-2.5 px-3">Jadwal</th>
                  <th className="py-2.5 px-3 text-right">Reach</th>
                  <th className="py-2.5 px-5 text-right">Engagement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-100 dark:divide-white/10 text-xs">
                {recentPublished.map((item) => {
                  const pMeta = PLATFORM_META[item.platform];
                  return (
                    <tr
                      key={item.id}
                      onClick={() => openEditModal(item)}
                      className="hover:bg-purple-50/70 dark:hover:bg-white/[0.06] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-5 font-medium text-[#140F24] dark:text-white max-w-[240px] truncate">
                        {item.title}
                      </td>
                      <td className="py-2.5 px-3 font-semibold">
                        <span className={pMeta.text}>{item.platform}</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-[#5B4D7A] dark:text-white/60">
                        {formatDisplayDate(item.date)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                        {formatCompactNumber(item.metrics.reach)}
                      </td>
                      <td className="py-2.5 px-5 text-right font-mono tabular-nums font-bold text-[#7C3AED] dark:text-[#C084FC]">
                        {item.metrics.engagementRate.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        </ScrollItem>
      </ScrollStagger>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
