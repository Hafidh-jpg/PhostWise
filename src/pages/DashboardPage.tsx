import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock3,
  Film,
  KanbanSquare,
  Pencil,
  Plus,
  Sparkles,
  Video,
} from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import { fmt } from '../i18n/translations';
import type {
  AiContentIdea,
  Platform,
} from '../types';
import { generateAiContentIdeas } from '../utils/aiClient';
import { EditorialCalendar } from '../components/EditorialCalendar';
import {
  ScrollItem,
  ScrollSection,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import {
  formatDisplayDate,
  getTimezoneSuffix,
  PLATFORM_META,
  STATUS_STYLES,
} from '../utils/formatters';

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    contents,
    kpis,
    settings,
    t,
    addContent,
    openCreateModal,
    openEditModal,
  } = usePostwise();

  const [showHouseIntro, setShowHouseIntro] = useState(true);

  const [quickTopic, setQuickTopic] = useState('');
  const [quickPlatform, setQuickPlatform] = useState<Platform>('Instagram');
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickError, setQuickError] = useState('');
  const [quickIdea, setQuickIdea] = useState<AiContentIdea | null>(null);
  const [quickToast, setQuickToast] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowHouseIntro(false);
    }, 650);
    return () => window.clearTimeout(timer);
  }, []);

  const handleQuickGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTopic.trim()) return;
    setQuickLoading(true);
    setQuickError('');
    try {
      const res = await generateAiContentIdeas({
        topic: quickTopic.trim(),
        platform: quickPlatform,
        category: 'Public Relations',
        language: settings.language,
        count: 1,
      });
      setQuickIdea(res.ideas[0] ?? null);
    } catch (err) {
      setQuickError(
        err instanceof Error ? err.message : 'Failed to generate AI idea.'
      );
    } finally {
      setQuickLoading(false);
    }
  };

  const tzSuffix = getTimezoneSuffix(settings.timezone);

  const upcomingContents = useMemo(() => {
    return contents
      .filter(
        (c) =>
          (c.status === 'Scheduled' || Boolean(c.uploadedVideo)) &&
          c.status !== 'Needs Revision'
      )
      .sort((a, b) => {
        if (a.status === 'Scheduled' && b.status !== 'Scheduled') return -1;
        if (a.status !== 'Scheduled' && b.status === 'Scheduled') return 1;
        if (a.status === 'Scheduled' && b.status === 'Scheduled') {
          return `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`);
        }
        return `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`);
      })
      .slice(0, 6);
  }, [contents]);

  const recentPublished = useMemo(() => {
    return contents
      .filter((c) => c.status === 'Published' || c.status === 'Needs Revision')
      .sort((a, b) => {
        if (a.status === 'Needs Revision' && b.status !== 'Needs Revision') {
          return -1;
        }
        if (a.status !== 'Needs Revision' && b.status === 'Needs Revision') {
          return 1;
        }
        return `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`);
      })
      .slice(0, 6);
  }, [contents]);

  const glassCard =
    'rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-[#D69E2E]/60 dark:hover:border-[#D69E2E]/50 hover:shadow-[0_18px_42px_-8px_rgba(44,82,130,0.18)] dark:hover:shadow-[0_20px_48px_-8px_rgba(44,82,130,0.28)]';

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
            <div className="absolute inset-4 rounded-full bg-[#2C5282]/20 dark:bg-[#D69E2E]/20 blur-2xl" />
            <svg
              viewBox="0 0 160 130"
              className="relative z-10 w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <line
                x1="14"
                y1="114"
                x2="146"
                y2="114"
                className="stroke-[#2C5282]/30 dark:stroke-white/15"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <line
                x1="80"
                y1="10"
                x2="80"
                y2="118"
                className="stroke-[#2C5282]/25 dark:stroke-white/12"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <motion.path
                d="M 24 62 L 80 18 L 136 62 L 136 114 L 24 114 Z"
                fill="none"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-[#2C5282] dark:stroke-[#63B3ED]"
                initial={{ pathLength: 0, opacity: 0.3 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.path
                d="M 18 62 L 142 62"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="stroke-[#D69E2E] dark:stroke-[#F6C453]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.12, duration: 0.36, ease: 'easeOut' }}
              />
              <motion.path
                d="M 68 114 L 68 78 L 92 78 L 92 114"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-[#1A202C] dark:stroke-[#F0F4F8]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.24, duration: 0.32, ease: 'easeOut' }}
              />
            </svg>
          </div>

          <p className="mt-4 text-sm font-semibold tracking-wide text-[#1A202C] dark:text-[#F0F4F8]">
            {t.dashboard.loadingTitle}
          </p>
          <p className="mt-1 text-xs text-[#4A5568] dark:text-[#F0F4F8]/60">
            {t.dashboard.loadingSub}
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
          {/* Top Utility Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/85 dark:bg-white/[0.06] border border-[#2C5282]/16 dark:border-white/12 font-semibold text-[#1A202C] dark:text-[#F0F4F8] font-mono tabular-nums whitespace-nowrap">
                <CalendarDays className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                {kpis.totalPublished} {t.dashboard.postsUnit}
              </span>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/85 dark:bg-white/[0.06] border border-[#2C5282]/16 dark:border-white/12 hover:border-[#D69E2E] font-semibold text-[#2C5282] dark:text-[#F6C453] transition-colors whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5 shrink-0" />
                {t.nav.gallery}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/ai-assistant')}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full border border-[#2C5282]/25 dark:border-white/15 bg-white/85 dark:bg-white/[0.06] backdrop-blur-md hover:border-[#D69E2E] text-xs font-semibold text-[#2C5282] dark:text-[#F6C453] transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#D69E2E] shrink-0" />
                {t.nav.aiAssistant}
              </button>

              <button
                type="button"
                onClick={() => openCreateModal()}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                {t.dashboard.schedulePost}
              </button>
            </div>
          </div>

          {/* 1. Predicted Optimal Posting Time (Above Calendar — Estimate, not guaranteed) */}
          <ScrollSection>
            <section
              className={`${glassCard} p-5 sm:p-6 bg-gradient-to-r from-white/95 via-[#F0F4F8]/90 to-[#E6EEF6]/85 dark:from-[#1E293B]/85 dark:via-[#1A202C]/90 dark:to-[#111622]/95`}
            >
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
                <div className="xl:col-span-6 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#D69E2E]/18 border border-[#D69E2E]/45 text-[11px] font-bold uppercase tracking-wider text-[#975A16] dark:text-[#F6C453]">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      {t.dashboard.optimalPredictionBadge}
                    </span>
                    <Link
                      to="/optimal-time"
                      className="text-xs font-semibold text-[#2C5282] dark:text-[#F6C453] hover:underline whitespace-nowrap"
                    >
                      {t.dashboard.allLink}
                    </Link>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                    {t.dashboard.optimalPosting}
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/85 max-w-2xl leading-relaxed">
                    {t.dashboard.optimalDisclaimer}
                  </p>
                </div>

                <div className="xl:col-span-6 flex flex-col sm:flex-row xl:justify-end items-stretch sm:items-center gap-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 items-stretch flex-1 xl:flex-initial">
                    <div className="col-span-2 sm:col-span-1 px-3 py-2.5 rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-[#2C5282]/16 dark:border-white/12 flex flex-col justify-center text-center min-w-0">
                      <div className="text-xl sm:text-2xl font-extrabold font-display tabular-nums text-[#2C5282] dark:text-[#F6C453] leading-none">
                        ~19:00
                      </div>
                      <div className="text-[11px] font-semibold leading-snug text-[#475569] dark:text-[#CBD5E1]/80 mt-1 break-words">
                        {fmt(t.dashboard.eveningPrime, { tz: tzSuffix })}
                      </div>
                    </div>

                    <div className="px-3 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.05] border border-[#2C5282]/14 dark:border-white/10 flex flex-col justify-center text-center min-w-0">
                      <div className="text-[11px] leading-snug text-[#475569] dark:text-[#CBD5E1]/75 break-words">
                        {t.dashboard.bestWindow}
                      </div>
                      <div className="text-xs font-bold font-mono tabular-nums text-[#1A202C] dark:text-[#F0F4F8] mt-1 whitespace-nowrap">
                        18 – 20 {tzSuffix}
                      </div>
                    </div>

                    <div className="px-3 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.05] border border-[#2C5282]/14 dark:border-white/10 flex flex-col justify-center text-center min-w-0">
                      <div className="text-[11px] leading-snug text-[#475569] dark:text-[#CBD5E1]/75 break-words">
                        {t.dashboard.bestPlatform}
                      </div>
                      <div className="text-xs font-bold text-[#1A202C] dark:text-[#F0F4F8] mt-1 truncate">
                        Instagram
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:flex-col xl:flex-row items-center gap-2 shrink-0">
                    <Link
                      to="/planner"
                      className="w-full sm:w-full xl:w-auto inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <KanbanSquare className="w-3.5 h-3.5 shrink-0" />
                      {t.dashboard.plannerBtn}
                    </Link>
                    <Link
                      to="/gallery"
                      className="w-full sm:w-full xl:w-auto inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full border border-[#D69E2E]/70 bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      <Film className="w-3.5 h-3.5 shrink-0" />
                      {t.dashboard.galleryBtn}
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </ScrollSection>

          {/* 2. Editorial Content Calendar on Dashboard (Sunday in Red) */}
          <ScrollSection delay={0.04}>
            <EditorialCalendar compact showSubtitle />
          </ScrollSection>

          {/* 3. Schedule Queue directly below Calendar */}
          <ScrollSection delay={0.05}>
            <section className={`${glassCard} p-5 sm:p-6`}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#2C5282]/12 dark:bg-[#2C5282]/35 border border-[#2C5282]/20 flex items-center justify-center text-[#2C5282] dark:text-[#F6C453] shrink-0">
                    <Clock3 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                      <ScrollWords
                        key={`queue-${settings.language}`}
                        text={t.dashboard.upcomingQueue}
                      />
                    </h2>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
                      {t.dashboard.queueSub}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openCreateModal({ status: 'Scheduled' })}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    {t.dashboard.schedulePost}
                  </button>
                  <Link
                    to="/gallery"
                    className="text-xs font-semibold text-[#2C5282] dark:text-[#F6C453] hover:underline whitespace-nowrap"
                  >
                    {t.dashboard.galleryLink}
                  </Link>
                </div>
              </div>

              {upcomingContents.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]/80">
                    {t.dashboard.queueEmpty}
                  </p>
                  <button
                    type="button"
                    onClick={() => openCreateModal({ status: 'Scheduled' })}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold transition-colors shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    {t.dashboard.schedulePost}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 items-stretch">
                  {upcomingContents.map((item) => {
                    const st = STATUS_STYLES[item.status];
                    const pMeta = PLATFORM_META[item.platform];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="h-full min-h-[124px] text-left p-4 rounded-2xl border border-[#2C5282]/14 dark:border-white/10 bg-[#F0F4F8]/70 dark:bg-white/[0.04] hover:bg-[#E6EEF6] dark:hover:bg-white/[0.08] hover:border-[#D69E2E]/65 transition-all duration-200 flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold whitespace-nowrap ${pMeta.softBg} ${pMeta.text}`}
                          >
                            {item.platform}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.uploadedVideo && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold whitespace-nowrap">
                                <Video className="w-3 h-3 shrink-0" />
                                {t.dashboard.videoAttached}
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap ${st.bg} ${st.border} ${st.text}`}
                            >
                              {item.status}
                            </span>
                          </div>
                        </div>
                        <div className="text-sm font-bold leading-snug text-[#1A202C] dark:text-[#F0F4F8] line-clamp-2 break-words">
                          {item.title}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]/80 pt-1">
                          <span className="truncate">
                            {formatDisplayDate(item.date, settings.language)} ·{' '}
                            {item.time} {tzSuffix}
                          </span>
                          <span className="font-sans font-medium shrink-0">
                            {item.format}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </ScrollSection>

          {/* 4. Recent Publications + Needs Revision (with Edit Button Column) */}
          <ScrollSection delay={0.06}>
            <section className={`${glassCard} w-full min-w-0 overflow-hidden`}>
              <div className="px-5 py-4 border-b border-[#2C5282]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                    <ScrollWords
                      key={`pubs-${settings.language}`}
                      text={t.dashboard.recentPubs}
                    />
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/75 mt-0.5">
                    {t.dashboard.clickRowEdit}
                  </p>
                </div>
                <Link
                  to="/gallery"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C5282] dark:text-[#F6C453] hover:underline shrink-0 whitespace-nowrap"
                >
                  <Film className="w-3.5 h-3.5" />
                  {t.dashboard.galleryLink}
                </Link>
              </div>

              {/* Mobile / Small Tablet Card List */}
              <div className="md:hidden divide-y divide-[#2C5282]/12 dark:divide-white/10">
                {recentPublished.length === 0 ? (
                  <div className="py-9 px-4 text-center text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]/80 space-y-3">
                    <p>{t.dashboard.recentEmpty}</p>
                    <button
                      type="button"
                      onClick={() => openCreateModal()}
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      {t.nav.createContent}
                    </button>
                  </div>
                ) : (
                  recentPublished.map((item) => {
                    const pMeta = PLATFORM_META[item.platform];
                    const st = STATUS_STYLES[item.status];
                    return (
                      <div
                        key={item.id}
                        onClick={() => openEditModal(item)}
                        className="p-4 hover:bg-[#F0F4F8]/85 dark:hover:bg-white/[0.05] cursor-pointer transition-colors space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`font-bold ${pMeta.text}`}>
                              {item.platform}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${st.bg} ${st.border} ${st.text}`}
                            >
                              {item.status}
                            </span>
                          </div>
                          {item.uploadedVideo ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                              <Video className="w-3 h-3 shrink-0" />
                              {t.dashboard.videoAttached}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F0F4F8] dark:bg-white/[0.06] text-[#475569] dark:text-[#CBD5E1]/75 text-[11px] font-medium">
                              {t.dashboard.noVideoYet}
                            </span>
                          )}
                        </div>

                        <div className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8] leading-snug break-words">
                          {item.title}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/80 font-mono tabular-nums truncate">
                            {formatDisplayDate(item.date, settings.language)} · {item.format}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(item);
                            }}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
                          >
                            <Pencil className="w-3 h-3 shrink-0" />
                            <span>{t.dashboard.editBtn}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Tablet / Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#2C5282]/12 dark:border-white/10 text-[11px] font-bold uppercase tracking-wider text-[#2C5282] dark:text-[#CBD5E1]/80 bg-[#E6EEF6]/70 dark:bg-white/[0.03]">
                      <th className="py-3 px-4 lg:px-5">{t.dashboard.colTitle}</th>
                      <th className="py-3 px-3">{t.dashboard.colPlatform}</th>
                      <th className="py-3 px-3">{t.dashboard.colStatus}</th>
                      <th className="hidden lg:table-cell py-3 px-3">{t.dashboard.colFormat}</th>
                      <th className="py-3 px-3">{t.dashboard.colSchedule}</th>
                      <th className="py-3 px-3 text-right">{t.dashboard.colVideo}</th>
                      <th className="py-3 px-4 lg:px-5 text-right">{t.dashboard.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2C5282]/12 dark:divide-white/10 text-xs">
                    {recentPublished.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-9 px-5 text-center text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]/80"
                        >
                          <div className="space-y-3">
                            <p>{t.dashboard.recentEmpty}</p>
                            <button
                              type="button"
                              onClick={() => openCreateModal()}
                              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5 shrink-0" />
                              {t.nav.createContent}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      recentPublished.map((item) => {
                      const pMeta = PLATFORM_META[item.platform];
                      const st = STATUS_STYLES[item.status];
                      return (
                        <tr
                          key={item.id}
                          onClick={() => openEditModal(item)}
                          className="hover:bg-[#F0F4F8]/85 dark:hover:bg-white/[0.06] cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-4 lg:px-5 align-middle font-semibold text-[#1A202C] dark:text-[#F0F4F8] max-w-[180px] lg:max-w-[240px] truncate">
                            {item.title}
                          </td>
                          <td className="py-3 px-3 align-middle font-semibold whitespace-nowrap">
                            <span className={pMeta.text}>{item.platform}</span>
                          </td>
                          <td className="py-3 px-3 align-middle whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${st.bg} ${st.border} ${st.text}`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="hidden lg:table-cell py-3 px-3 align-middle text-[#475569] dark:text-[#CBD5E1]/80 whitespace-nowrap">
                            {item.format} · {item.category}
                          </td>
                          <td className="py-3 px-3 align-middle font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]/80 whitespace-nowrap">
                            {formatDisplayDate(item.date, settings.language)}
                          </td>
                          <td className="py-3 px-3 align-middle text-right whitespace-nowrap">
                            {item.uploadedVideo ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                                <Video className="w-3 h-3 shrink-0" />
                                {t.dashboard.videoAttached}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F0F4F8] dark:bg-white/[0.06] text-[#475569] dark:text-[#CBD5E1]/75 text-[11px] font-medium">
                                {t.dashboard.noVideoYet}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-5 align-middle text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(item);
                              }}
                              title={`${t.dashboard.editBtn} ${item.title}`}
                              aria-label={`${t.dashboard.editBtn} ${item.title}`}
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold shadow-xs transition-colors"
                            >
                              <Pencil className="w-3 h-3 shrink-0" />
                              <span>{t.dashboard.editBtn}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </ScrollSection>

          {/* 5. Integrated Google Gemini AI Idea Generator */}
          <ScrollSection delay={0.08}>
            <section className={`${glassCard} w-full min-w-0 p-5 sm:p-6 space-y-5`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2C5282]/20 to-[#D69E2E]/25 border border-[#D69E2E]/40 flex items-center justify-center text-[#975A16] dark:text-[#F6C453] shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                      {t.dashboard.aiQuickTitle}
                    </h2>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
                      {t.dashboard.aiQuickSub}
                    </p>
                  </div>
                </div>
                <Link
                  to="/ai-assistant"
                  className="text-xs font-semibold text-[#2C5282] dark:text-[#F6C453] hover:underline whitespace-nowrap shrink-0"
                >
                  {t.dashboard.aiQuickFullLink}
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <form onSubmit={handleQuickGenerate} className="lg:col-span-5 space-y-3 min-w-0">
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                    {(['Instagram', 'TikTok', 'LinkedIn', 'Facebook'] as Platform[]).map(
                      (p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setQuickPlatform(p)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                            quickPlatform === p
                              ? 'bg-[#2C5282] text-white border-[#2C5282]'
                              : 'bg-[#F0F4F8] dark:bg-white/[0.05] text-[#1A202C] dark:text-[#F0F4F8]/75 border-[#2C5282]/15 dark:border-white/10'
                          }`}
                        >
                          {p}
                        </button>
                      )
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={quickTopic}
                      onChange={(e) => setQuickTopic(e.target.value)}
                      placeholder={t.dashboard.aiQuickPlaceholder}
                      className="flex-1 min-w-0 rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/70 dark:bg-[#141A24]/90 px-3.5 py-2.5 text-xs sm:text-sm text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35"
                    />
                    <button
                      type="submit"
                      disabled={quickLoading || !quickTopic.trim()}
                      className="px-4 py-2.5 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] disabled:opacity-60 text-[#1A202C] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
                    >
                      <Sparkles
                        className={`w-3.5 h-3.5 ${quickLoading ? 'animate-spin' : ''}`}
                      />
                      {quickLoading
                        ? t.dashboard.aiQuickGenerating
                        : t.dashboard.aiQuickBtn}
                    </button>
                  </div>

                  {quickError && (
                    <div className="rounded-xl bg-red-500/12 border border-red-400/30 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{quickError}</span>
                    </div>
                  )}

                  {quickToast && (
                    <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 p-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{quickToast}</span>
                    </div>
                  )}
                </form>

                <div className="lg:col-span-7 min-w-0">
                  {quickIdea ? (
                    <div className="p-4 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.04] border border-[#2C5282]/16 dark:border-white/10 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-[#2C5282] text-white text-[11px] font-bold">
                          {quickPlatform} · {quickIdea.format}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-[#4A5568] dark:text-[#CBD5E1]/75">
                          {quickIdea.recommendedDay} · {quickIdea.recommendedTime}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8] break-words">
                        {quickIdea.title}
                      </div>
                      <p className="text-xs text-[#4A5568] dark:text-[#CBD5E1]/80 line-clamp-3 leading-relaxed break-words">
                        {quickIdea.caption}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const timeMatch = quickIdea.recommendedTime.match(
                              /\b([01]?\d|2[0-3]):([0-5]\d)\b/
                            );
                            addContent({
                              title: quickIdea.title,
                              description: quickIdea.hook,
                              caption: `${quickIdea.caption}\n\n${quickIdea.hashtags.join(' ')}`.trim(),
                              date: '2026-11-26',
                              time: timeMatch
                                ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
                                : '19:00',
                              platform: quickPlatform,
                              category: 'Public Relations',
                              status: 'Draft',
                              plannerStage: 'Ideas',
                              format: quickIdea.format,
                              targetAudience: 'General PR Audience',
                            });
                            setQuickToast(
                              fmt(t.aiAssistant.addedToast, { title: quickIdea.title })
                            );
                            window.setTimeout(() => setQuickToast(''), 3000);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-[11px] font-semibold"
                        >
                          <KanbanSquare className="w-3.5 h-3.5 shrink-0" />
                          {t.aiAssistant.addToPlanner}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const timeMatch = quickIdea.recommendedTime.match(
                              /\b([01]?\d|2[0-3]):([0-5]\d)\b/
                            );
                            openCreateModal({
                              title: quickIdea.title,
                              description: quickIdea.hook,
                              caption: `${quickIdea.caption}\n\n${quickIdea.hashtags.join(' ')}`.trim(),
                              date: '2026-11-26',
                              time: timeMatch
                                ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
                                : '19:00',
                              platform: quickPlatform,
                              category: 'Public Relations',
                              format: quickIdea.format,
                              status: 'Scheduled',
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-[11px] font-bold"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                          {t.aiAssistant.scheduleBtn}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl border border-dashed border-[#2C5282]/22 dark:border-white/14 bg-[#F0F4F8]/55 dark:bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                          {t.aiAssistant.emptyTitle}
                        </div>
                        <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/75 leading-relaxed">
                          {t.dashboard.aiQuickSub}
                        </p>
                      </div>
                      <Link
                        to="/ai-assistant"
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#2C5282]/20 dark:border-white/15 bg-white dark:bg-white/[0.06] hover:border-[#D69E2E] text-xs font-semibold text-[#2C5282] dark:text-[#F6C453] whitespace-nowrap shrink-0"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        {t.nav.aiAssistant}
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </ScrollSection>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
