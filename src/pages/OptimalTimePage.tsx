import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  CalendarCheck2,
  Clock3,
  Info,
  Plus,
  Sparkles,
} from 'lucide-react';
import { PLATFORM_OPTIMAL_MODELS } from '../data/seedData';
import { usePostwise } from '../context/PostwiseContext';
import { fmt } from '../i18n/translations';
import { fetchOptimalTimeAdvice } from '../utils/aiClient';
import type { OptimalAiAdvice, Platform } from '../types';
import { getTimezoneSuffix } from '../utils/formatters';
import {
  ScrollItem,
  ScrollSection,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';

const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn'];

const HEATMAP_SLOT_TO_TIME: Record<string, string> = {
  '06–09': '08:00',
  '09–12': '10:30',
  '12–15': '12:30',
  '15–18': '16:30',
  '18–20': '19:00',
  '20–22': '20:30',
};

const OPTIMAL_START_BY_PLATFORM: Record<Platform, string> = {
  Instagram: '19:00',
  TikTok: '19:30',
  LinkedIn: '08:30',
  Facebook: '12:30',
};

export function OptimalTimePage() {
  const { contents, settings, t, openCreateModal } = usePostwise();
  const [selectedPlatform, setSelectedPlatform] =
    useState<Platform>('Instagram');
  const [showClockIntro, setShowClockIntro] = useState(true);
  const [aiAdvice, setAiAdvice] = useState<OptimalAiAdvice | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowClockIntro(false);
    }, 750);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    setAiAdvice(null);
    setAiError('');
  }, [selectedPlatform, settings.language]);

  const tzSuffix = getTimezoneSuffix(settings.timezone);

  const model = useMemo(() => {
    const base = PLATFORM_OPTIMAL_MODELS[selectedPlatform];
    const userPosts = contents.filter(
      (c) => c.platform === selectedPlatform && c.status === 'Published'
    );

    const heatmap = base.heatmap.map((row, idx) => ({
      ...row,
      day: t.calendar.weekdays[idx] || row.day,
    }));

    const hourBuckets = [
      {
        window: `06.00 – 09.00 ${tzSuffix}`,
        label: t.optimal.bucketLabels[0],
        activityScore: base.hourlyActivity[1].activity,
      },
      {
        window: `12.00 – 14.00 ${tzSuffix}`,
        label: t.optimal.bucketLabels[1],
        activityScore: base.hourlyActivity[3].activity,
      },
      {
        window: `15.00 – 17.30 ${tzSuffix}`,
        label: t.optimal.bucketLabels[2],
        activityScore: base.hourlyActivity[5].activity,
      },
      {
        window: `18.00 – 20.00 ${tzSuffix}`,
        label: t.optimal.bucketLabels[3],
        activityScore: base.hourlyActivity[7].activity,
      },
      {
        window: `20.30 – 22.00 ${tzSuffix}`,
        label: t.optimal.bucketLabels[4],
        activityScore: base.hourlyActivity[9].activity,
      },
    ];

    return {
      ...base,
      heatmap,
      hourBuckets,
      userSampleCount: userPosts.length,
    };
  }, [contents, selectedPlatform, tzSuffix, t.calendar.weekdays, t.optimal.bucketLabels]);

  const heatmapCellStyle = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'high':
        return 'bg-[#2C5282] text-white border-[#D69E2E] shadow-sm shadow-[#1A202C]/25';
      case 'medium':
        return 'bg-[#2C5282]/22 dark:bg-[#2C5282]/50 text-[#1A202C] dark:text-[#F0F4F8] border-[#2C5282]/35 dark:border-[#63B3ED]/35';
      case 'low':
        return 'bg-[#F0F4F8] dark:bg-white/[0.05] text-[#4A5568] dark:text-[#F0F4F8]/60 border-[#2C5282]/14 dark:border-white/10';
    }
  };

  const glassCard =
    'rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-[#D69E2E]/65 dark:hover:border-[#D69E2E]/55 hover:shadow-[0_18px_42px_-8px_rgba(44,82,130,0.2)] dark:hover:shadow-[0_20px_48px_-8px_rgba(44,82,130,0.3)]';

  return (
    <AnimatePresence mode="wait">
      {showClockIntro ? (
        <motion.div
          key="optimal-clock-intro"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`min-h-[440px] ${glassCard} flex flex-col items-center justify-center p-8`}
        >
          <div className="relative w-36 h-36 flex items-center justify-center">
            <div className="absolute inset-2 rounded-full bg-[#2C5282]/20 dark:bg-[#D69E2E]/20 blur-2xl" />
            <svg
              viewBox="0 0 140 140"
              className="relative z-10 w-full h-full"
              aria-hidden="true"
            >
              {/* Wall clock outer bezel */}
              <circle
                cx="70"
                cy="70"
                r="56"
                className="fill-[#F0F4F8] dark:fill-[#1A202C]/90 stroke-[#2C5282] dark:stroke-[#63B3ED]"
                strokeWidth="3.5"
              />
              <circle
                cx="70"
                cy="70"
                r="49"
                fill="none"
                className="stroke-[#2C5282]/25 dark:stroke-white/15"
                strokeWidth="1"
              />

              {/* 12 Hour Markers */}
              {Array.from({ length: 12 }, (_, idx) => {
                const angle = (idx * 30 * Math.PI) / 180;
                const isCardinal = idx % 3 === 0;
                const rInner = isCardinal ? 40 : 43;
                const rOuter = 47;
                return (
                  <line
                    key={idx}
                    x1={70 + rInner * Math.sin(angle)}
                    y1={70 - rInner * Math.cos(angle)}
                    x2={70 + rOuter * Math.sin(angle)}
                    y2={70 - rOuter * Math.cos(angle)}
                    strokeWidth={isCardinal ? '2.6' : '1.5'}
                    strokeLinecap="round"
                    className={
                      isCardinal
                        ? 'stroke-[#2C5282] dark:stroke-[#F6C453]'
                        : 'stroke-[#2C5282]/45 dark:stroke-white/40'
                    }
                  />
                );
              })}

              {/* Center-pivoted rotating hands */}
              <g transform="translate(70, 70)">
                {/* Hour hand */}
                <motion.g
                  animate={{ rotate: [0, 90] }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                >
                  <line
                    x1="0"
                    y1="4"
                    x2="0"
                    y2="-24"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="stroke-[#1A202C] dark:stroke-[#F0F4F8]"
                  />
                </motion.g>

                {/* Minute hand */}
                <motion.g
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                >
                  <line
                    x1="0"
                    y1="6"
                    x2="0"
                    y2="-36"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    className="stroke-[#2C5282] dark:stroke-[#63B3ED]"
                  />
                </motion.g>

                {/* Second hand */}
                <motion.g
                  animate={{ rotate: [0, 540] }}
                  transition={{ duration: 0.75, ease: 'linear' }}
                >
                  <line
                    x1="0"
                    y1="8"
                    x2="0"
                    y2="-41"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    className="stroke-[#D69E2E] dark:stroke-[#F6C453]"
                  />
                </motion.g>

                {/* Center pin */}
                <circle
                  cx="0"
                  cy="0"
                  r="4.2"
                  className="fill-[#D69E2E] dark:fill-[#F6C453]"
                />
              </g>
            </svg>
          </div>

          <p className="mt-4 text-sm font-semibold tracking-wide text-[#1A202C] dark:text-[#F0F4F8]">
            {t.optimal.loadingTitle}
          </p>
          <p className="mt-1 text-xs text-[#4A5568] dark:text-[#F0F4F8]/60">
            {t.optimal.loadingSub}
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="optimal-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
      {/* Platform Filter + Methodology Note */}
      <ScrollSection>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div
          className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto p-1 rounded-2xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 gap-1"
          role="tablist"
          aria-label={t.calendar.allPlatforms}
        >
          {PLATFORMS.map((platform) => (
            <button
              key={platform}
              type="button"
              role="tab"
              aria-selected={selectedPlatform === platform}
              onClick={() => setSelectedPlatform(platform)}
              className={`h-9 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap ${
                selectedPlatform === platform
                  ? 'bg-[#2C5282] text-white shadow-sm'
                  : 'text-[#475569] dark:text-[#CBD5E1]/85 hover:bg-[#F0F4F8] dark:hover:bg-white/10'
              }`}
            >
              {platform}
            </button>
          ))}
        </div>

        <div className="min-h-[44px] w-full lg:w-auto inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 text-xs text-[#475569] dark:text-[#CBD5E1]/85 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D69E2E]/65 hover:shadow-md">
          <Info className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
          <span>{fmt(t.optimal.simNote, { count: model.userSampleCount })}</span>
        </div>
      </div>
      </ScrollSection>

      {/* Hero Recommendation Strip */}
      <ScrollSection delay={0.06}>
      <section className="rounded-3xl bg-gradient-to-br from-[#1A202C] via-[#2C5282] to-[#1E3A5F] backdrop-blur-xl text-white p-6 sm:p-7 border border-[#D69E2E]/40 shadow-xl shadow-[#1A202C]/25 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.008] hover:border-[#D69E2E]/75 hover:shadow-[0_22px_52px_rgba(44,82,130,0.35)]">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 min-w-0 space-y-2">
            <p className="text-xs font-semibold tracking-wide text-[#F0F4F8]/80">
              {fmt(t.optimal.bestTimeLabel, { platform: selectedPlatform })}
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight tabular-nums">
              <ScrollWords
                key={`hero-${selectedPlatform}-${settings.language}`}
                text={model.bestWindow.replace('WIB', tzSuffix)}
                stagger={0.05}
              />
            </h2>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
              <span className="inline-flex items-center gap-1.5 text-[#F0F4F8]/90">
                <CalendarCheck2 className="w-4 h-4 text-[#F6C453]" />
                {t.optimal.bestDayLabel}{' '}
                <strong className="text-white">{model.bestDay}</strong>
              </span>
            </div>
          </div>

          <div className="w-full lg:w-auto flex lg:justify-end">
            <button
              type="button"
              onClick={() =>
                openCreateModal({
                  platform: selectedPlatform,
                  time: OPTIMAL_START_BY_PLATFORM[selectedPlatform],
                  date: '2026-11-26',
                  status: 'Scheduled',
                })
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_12px_28px_rgba(214,158,46,0.38)] shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              {t.optimal.scheduleBestBtn}
            </button>
          </div>
        </div>
      </section>
      </ScrollSection>

      {/* Google Gemini Personalized Timing Advisor */}
      <ScrollSection delay={0.08}>
        <section className={`${glassCard} p-5 sm:p-6`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#D69E2E]/18 border border-[#D69E2E]/40 text-[11px] font-bold text-[#975A16] dark:text-[#F6C453] mb-1.5">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>{t.optimal.aiAdvisorBadge}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8] break-words">
                {fmt(t.optimal.aiAdvisorTitle, { platform: selectedPlatform })}
              </h3>
            </div>

            <button
              type="button"
              disabled={aiLoading}
              onClick={async () => {
                setAiLoading(true);
                setAiError('');
                try {
                  const platformPosts = contents
                    .filter((c) => c.platform === selectedPlatform)
                    .slice(0, 8)
                    .map(({ title, time, status, category }) => ({
                      title,
                      time,
                      status,
                      category,
                    }));
                  const advice = await fetchOptimalTimeAdvice({
                    platform: selectedPlatform,
                    timezone: settings.timezone,
                    language: settings.language,
                    bestWindow: model.bestWindow.replace('WIB', tzSuffix),
                    bestDay: model.bestDay,
                    posts: platformPosts,
                  });
                  setAiAdvice(advice);
                } catch (err) {
                  setAiError(
                    err instanceof Error
                      ? err.message
                      : 'Failed to load Gemini timing strategy.'
                  );
                } finally {
                  setAiLoading(false);
                }
              }}
              className="h-10 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-all shadow-sm whitespace-nowrap shrink-0"
            >
              <Sparkles className={`w-4 h-4 text-[#F6C453] shrink-0 ${aiLoading ? 'animate-spin' : ''}`} />
              {aiLoading ? t.optimal.aiAdvisorLoading : t.optimal.aiAdvisorBtn}
            </button>
          </div>

          {aiError && (
            <div className="mb-3 rounded-2xl bg-red-500/12 border border-red-400/35 p-3 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}

          {aiAdvice ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.04] border border-[#2C5282]/14 dark:border-white/10">
                <p className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                  {aiAdvice.headline}
                </p>
                <p className="text-xs text-[#4A5568] dark:text-[#CBD5E1]/80 mt-1 leading-relaxed">
                  {aiAdvice.rationale}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
                {aiAdvice.recommendedSlots.map((slot, idx) => (
                  <div
                    key={`${slot.day}-${slot.time}-${idx}`}
                    className="h-full p-4 rounded-2xl border border-[#2C5282]/16 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#2C5282] dark:text-[#90CDF4]">
                          {slot.day}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#D69E2E]/20 text-[#975A16] dark:text-[#F6C453] text-[11px] font-mono font-bold tabular-nums shrink-0">
                          {slot.time} {tzSuffix}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/85 mt-1.5 leading-relaxed">
                        {slot.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openCreateModal({
                          platform: selectedPlatform,
                          time: /^\d{2}:\d{2}$/.test(slot.time)
                            ? slot.time
                            : OPTIMAL_START_BY_PLATFORM[selectedPlatform],
                          date: '2026-11-26',
                          status: 'Scheduled',
                        })
                      }
                      className="h-9 w-full px-3 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      {t.optimal.aiAdvisorUseSlot}
                    </button>
                  </div>
                ))}
              </div>

              <div className="text-xs text-[#1A202C] dark:text-[#F0F4F8]/90 pt-2 border-t border-[#2C5282]/12 dark:border-white/10">
                <span className="font-bold text-[#2C5282] dark:text-[#F6C453]">
                  {t.optimal.aiAdvisorNextAction}:{' '}
                </span>
                <span>{aiAdvice.nextAction}</span>
              </div>
            </div>
          ) : (
            !aiError && (
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80">
                {t.optimal.aiAdvisorEmpty}
              </p>
            )
          )}
        </section>
      </ScrollSection>

      {/* Heatmap + Time-Slot Activity Comparison */}
      <ScrollStagger className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch" stagger={0.1}>
        {/* Heatmap */}
        <ScrollItem className="xl:col-span-2 min-w-0 flex">
        <section className={`${glassCard} p-5 sm:p-6 w-full h-full min-w-0`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                <ScrollWords
                  key={`heatmap-${selectedPlatform}-${settings.language}`}
                  text={fmt(t.optimal.heatmapTitle, {
                    platform: selectedPlatform,
                  })}
                  stagger={0.045}
                />
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
                {t.optimal.heatmapSub}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#1A202C] dark:text-[#F0F4F8]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#F0F4F8] dark:bg-white/[0.06] border border-[#2C5282]/20 dark:border-white/15" />
                {t.optimal.low}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#2C5282]/25 dark:bg-[#2C5282]/50 border border-[#2C5282]/40 dark:border-[#63B3ED]/40" />
                {t.optimal.medium}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#2C5282] border border-[#D69E2E]" />
                {t.optimal.high}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[520px]">
              <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]/80">
                <div className="text-left pl-1">{t.optimal.dayTime}</div>
                {model.heatmap[0].slots.map((s) => (
                  <div key={s.slot} className="font-mono tabular-nums">
                    {s.slot}
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                {model.heatmap.map((row, idx) => (
                  <div
                    key={row.day}
                    className="grid grid-cols-7 gap-2 items-center"
                  >
                    <div
                      className={`text-xs font-bold pl-1 ${
                        idx === 6
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-[#1A202C] dark:text-[#F0F4F8]/90'
                      }`}
                    >
                      {row.day}
                    </div>
                    {row.slots.map((cell) => (
                      <button
                        key={cell.slot}
                        type="button"
                        onClick={() =>
                          openCreateModal({
                            platform: selectedPlatform,
                            time: HEATMAP_SLOT_TO_TIME[cell.slot] || '19:00',
                            status: 'Scheduled',
                          })
                        }
                        title={`${row.day} ${cell.slot} ${tzSuffix} — ${cell.score}/100 (${cell.level === 'high' ? t.optimal.high : cell.level === 'medium' ? t.optimal.medium : t.optimal.low})`}
                        className={`relative h-10 rounded-xl border text-xs font-mono tabular-nums font-semibold transition-all duration-200 hover:scale-105 hover:-translate-y-0.5 hover:z-10 hover:shadow-[0_10px_22px_rgba(44,82,130,0.3)] ${heatmapCellStyle(
                          cell.level
                        )}`}
                      >
                        {cell.score}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        </ScrollItem>

        {/* Hour Bucket Performance Comparison */}
        <ScrollItem className="min-w-0 flex">
        <section className={`${glassCard} p-5 sm:p-6 w-full h-full min-w-0`}>
          <div className="mb-4">
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
              <ScrollWords
                key={`comp-${settings.language}`}
                text={t.optimal.comparisonTitle}
                stagger={0.05}
              />
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
              {t.optimal.comparisonSub}
            </p>
          </div>

          <div className="space-y-3">
            {model.hourBuckets.map((bucket) => {
              const pct = Math.min(100, Math.max(0, bucket.activityScore));
              const isTop =
                bucket.activityScore ===
                Math.max(...model.hourBuckets.map((b) => b.activityScore));

              return (
                <div
                  key={bucket.window}
                  className="p-3.5 rounded-2xl border border-[#2C5282]/16 dark:border-white/10 bg-[#F0F4F8]/80 dark:bg-white/[0.04] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D69E2E]/65 hover:shadow-lg"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                      {bucket.label}
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums font-bold shrink-0 ${
                        isTop
                          ? 'text-[#975A16] dark:text-[#F6C453]'
                          : 'text-[#2C5282] dark:text-[#F0F4F8]/90'
                      }`}
                    >
                      {bucket.activityScore} {t.optimal.peakUnit}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-[#475569] dark:text-[#CBD5E1]/80 mt-1 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="w-3 h-3 shrink-0" />
                      {bucket.window}
                    </span>
                    <span>
                      {t.optimal.activeLabel}: {bucket.activityScore}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#DCE7F3] dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isTop ? 'bg-[#D69E2E]' : 'bg-[#2C5282]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        </ScrollItem>
      </ScrollStagger>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
