import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus,
  ArrowLeft,
  ArrowRight,
  Pencil,
  Users,
  Layers,
} from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import { fmt } from '../i18n/translations';
import {
  ScrollItem,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import type {
  ContentCategory,
  ContentFormat,
  PlannerStage,
} from '../types';
import {
  formatDisplayDate,
  mapStageToStatus,
  PLATFORM_META,
  STATUS_STYLES,
} from '../utils/formatters';

const STAGE_ORDER: PlannerStage[] = [
  'Ideas',
  'In Progress',
  'Ready to Publish',
  'Published',
];

export function PlannerPage() {
  const {
    contents,
    settings,
    t,
    openCreateModal,
    openEditModal,
    movePlannerStage,
  } = usePostwise();

  const [categoryFilter, setCategoryFilter] = useState<ContentCategory | 'All'>(
    'All'
  );
  const [formatFilter, setFormatFilter] = useState<ContentFormat | 'All'>(
    'All'
  );
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<PlannerStage | null>(null);
  const [showPlannerIntro, setShowPlannerIntro] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowPlannerIntro(false);
    }, 800);
    return () => window.clearTimeout(timer);
  }, []);

  const filteredContents = useMemo(() => {
    return contents.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (formatFilter !== 'All' && item.format !== formatFilter) {
        return false;
      }
      return true;
    });
  }, [contents, categoryFilter, formatFilter]);

  const handleDrop = (stage: PlannerStage) => {
    if (draggedId) {
      movePlannerStage(draggedId, stage);
    }
    setDraggedId(null);
    setDragOverStage(null);
  };

  const selectClass =
    'h-9 rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/70 dark:bg-[#141A24]/90 px-3 text-xs font-medium text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35';

  const glassCard =
    'rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-[#D69E2E]/65 dark:hover:border-[#D69E2E]/55 hover:shadow-[0_18px_42px_-8px_rgba(44,82,130,0.2)]';

  return (
    <AnimatePresence mode="wait">
      {showPlannerIntro ? (
        <motion.div
          key="planner-pen-intro"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`min-h-[440px] ${glassCard} flex flex-col items-center justify-center p-8`}
        >
          <div className="relative w-48 h-36 flex items-center justify-center">
            <div className="absolute inset-4 rounded-full bg-[#2C5282]/20 dark:bg-[#D69E2E]/20 blur-2xl" />
            <svg
              viewBox="0 0 180 140"
              className="relative z-10 w-full h-full overflow-visible"
              aria-hidden="true"
            >
              {/* Open Book Outer Cover */}
              <rect
                x="22"
                y="46"
                width="124"
                height="78"
                rx="8"
                className="fill-[#2C5282] dark:fill-[#1E3A5F]"
              />

              {/* Left Page */}
              <path
                d="M 27 42 Q 56 38 84 46 L 84 118 Q 56 112 27 116 Z"
                className="fill-white dark:fill-[#1A202C] stroke-[#2C5282]/25 dark:stroke-white/20"
                strokeWidth="1.5"
              />

              {/* Right Page */}
              <path
                d="M 141 42 Q 112 38 84 46 L 84 118 Q 112 112 141 116 Z"
                className="fill-[#F0F4F8] dark:fill-[#232B3B] stroke-[#2C5282]/25 dark:stroke-white/20"
                strokeWidth="1.5"
              />

              {/* Center Book Spine */}
              <line
                x1="84"
                y1="46"
                x2="84"
                y2="118"
                className="stroke-[#2C5282]/35 dark:stroke-white/25"
                strokeWidth="1.5"
              />

              {/* Faint Ruled Lines on Left & Right Pages */}
              {[62, 76, 90, 102].map((yPos) => (
                <g key={yPos}>
                  <line
                    x1="34"
                    y1={yPos}
                    x2="76"
                    y2={yPos}
                    className="stroke-[#2C5282]/20 dark:stroke-white/10"
                    strokeWidth="1"
                  />
                  <line
                    x1="92"
                    y1={yPos}
                    x2="134"
                    y2={yPos}
                    className="stroke-[#2C5282]/20 dark:stroke-white/10"
                    strokeWidth="1"
                  />
                </g>
              ))}

              {/* Animated Scribble Strokes */}
              <motion.path
                d="M 35 60 Q 41 53 47 60 T 59 59 T 72 58"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="stroke-[#2C5282] dark:stroke-[#63B3ED]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              />
              <motion.path
                d="M 35 74 Q 42 68 49 74 T 62 73 T 74 72"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="stroke-[#D69E2E] dark:stroke-[#F6C453]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.2, duration: 0.24, ease: 'easeOut' }}
              />
              <motion.path
                d="M 93 60 Q 100 54 107 60 T 120 59 T 131 58"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="stroke-[#2C5282] dark:stroke-[#63B3ED]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.38, duration: 0.24, ease: 'easeOut' }}
              />
              <motion.path
                d="M 93 74 Q 102 70 112 75 T 128 73"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                className="stroke-[#1A202C] dark:stroke-[#F0F4F8]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.54, duration: 0.2, ease: 'easeOut' }}
              />

              {/* Moving Pen Scribbling Across the Book */}
              <motion.g
                initial={{ x: 35, y: 58, rotate: -10 }}
                animate={{
                  x: [35, 72, 35, 74, 93, 131, 126],
                  y: [58, 56, 73, 71, 58, 57, 73],
                  rotate: [-8, 6, -10, 5, -8, 6, 0],
                }}
                transition={{
                  duration: 0.72,
                  ease: 'easeInOut',
                }}
              >
                {/* Pen Nib */}
                <polygon
                  points="0,0 4,-10 9,-5"
                  className="fill-[#1A202C] dark:fill-[#F0F4F8]"
                />
                {/* Pen Barrel */}
                <polygon
                  points="4,-10 9,-5 34,-30 29,-35"
                  className="fill-[#2C5282] dark:fill-[#63B3ED]"
                />
                {/* Pen Clip / Cap Accent */}
                <polygon
                  points="29,-35 34,-30 40,-36 35,-41"
                  className="fill-[#D69E2E] dark:fill-[#F6C453]"
                />
              </motion.g>
            </svg>
          </div>

          <p className="mt-4 text-sm font-semibold tracking-wide text-[#1A202C] dark:text-[#F0F4F8]">
            {t.planner.loadingTitle}
          </p>
          <p className="mt-1 text-xs text-[#4A5568] dark:text-[#F0F4F8]/60">
            {t.planner.loadingSub}
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="planner-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-5"
        >
      {/* Header Controls */}
      <div className="rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D69E2E]/60 hover:shadow-[0_16px_38px_rgba(44,82,130,0.18)]">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
            <ScrollWords
              key={`planner-${settings.language}`}
              text={t.planner.title}
            />
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
            {t.planner.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full lg:w-auto shrink-0">
          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as ContentCategory | 'All')
            }
            aria-label={t.planner.allCategories}
            className={`${selectClass} w-full sm:w-auto`}
          >
            <option value="All">{t.planner.allCategories}</option>
            <option value="Public Relations">Public Relations</option>
            <option value="Digital Marketing">Digital Marketing</option>
            <option value="Edukasi">Edukasi</option>
            <option value="Komunikasi Organisasi">Komunikasi Organisasi</option>
          </select>

          <select
            value={formatFilter}
            onChange={(e) =>
              setFormatFilter(e.target.value as ContentFormat | 'All')
            }
            aria-label={t.planner.allFormats}
            className={`${selectClass} w-full sm:w-auto`}
          >
            <option value="All">{t.planner.allFormats}</option>
            <option value="Reels">Reels</option>
            <option value="Carousel">Carousel</option>
            <option value="Story">Story</option>
            <option value="Video">Video</option>
            <option value="Image">Image</option>
          </select>

          <button
            type="button"
            onClick={() =>
              openCreateModal({ status: 'Draft', plannerStage: 'Ideas' })
            }
            className="col-span-2 sm:col-span-1 w-full sm:w-auto h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs sm:text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(214,158,46,0.35)] whitespace-nowrap shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {t.planner.addIdea}
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <ScrollStagger
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start"
        stagger={0.09}
      >
        {STAGE_ORDER.map((stageId, stageIdx) => {
          const stageMeta = t.planner.stages[stageId];
          const stageItems = filteredContents.filter(
            (c) => c.plannerStage === stageId
          );
          const isOver = dragOverStage === stageId;

          return (
            <ScrollItem key={stageId} className="min-w-0">
              <div
                onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stageId);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={() => handleDrop(stageId)}
              className={`rounded-3xl border p-3.5 backdrop-blur-lg transition-all duration-300 min-h-[220px] xl:min-h-[420px] min-w-0 hover:border-[#D69E2E]/60 hover:shadow-[0_16px_38px_rgba(44,82,130,0.16)] ${
                isOver
                  ? 'bg-[#2C5282]/15 dark:bg-[#2C5282]/30 border-[#2C5282]'
                  : 'bg-[#E6EEF6]/70 dark:bg-[#1A202C]/65 border-[#2C5282]/16 dark:border-white/10'
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#2C5282]/14 dark:border-white/10">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8] truncate">
                      {stageMeta.title}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md bg-[#2C5282]/10 dark:bg-white/10 text-xs font-mono tabular-nums font-bold text-[#2C5282] dark:text-[#F6C453] shrink-0">
                      {stageItems.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
                    {stageMeta.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openCreateModal({
                      plannerStage: stageId,
                      status: mapStageToStatus(stageId),
                    })
                  }
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-[#2C5282] dark:text-[#F6C453] hover:bg-white dark:hover:bg-white/10 transition-colors shrink-0"
                  aria-label={`${t.nav.createContent} (${stageMeta.title})`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Cards */}
              <div className="space-y-3 xl:max-h-[680px] xl:overflow-y-auto pr-0.5">
                {stageItems.length === 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      openCreateModal({
                        plannerStage: stageId,
                        status: mapStageToStatus(stageId),
                      })
                    }
                    className="w-full py-10 px-3 rounded-2xl border border-dashed border-[#2C5282]/22 dark:border-white/14 text-center text-xs text-[#475569] dark:text-[#F0F4F8]/55 hover:border-[#D69E2E]/70 hover:text-[#2C5282] dark:hover:text-[#F6C453] hover:bg-white/65 dark:hover:bg-white/[0.04] transition-all space-y-1.5"
                  >
                    <Plus className="w-4 h-4 mx-auto opacity-75" />
                    <div>
                      {fmt(t.planner.emptyStage, { stage: stageMeta.title })}
                    </div>
                  </button>
                ) : (
                  stageItems.map((item) => {
                    const pMeta = PLATFORM_META[item.platform];
                    const st = STATUS_STYLES[item.status];
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggedId(item.id)}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverStage(null);
                        }}
                        className="rounded-2xl bg-white/90 dark:bg-[#232B3B]/85 backdrop-blur-md border border-[#2C5282]/16 dark:border-white/10 p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing hover:border-[#D69E2E]/75 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_14px_30px_rgba(44,82,130,0.2)] transition-all duration-200 shadow-xs min-w-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                          <span className={`font-semibold ${pMeta.text}`}>
                            {item.platform} · {item.format}
                          </span>
                          <span className={`font-semibold ${st.text}`}>
                            {item.status}
                          </span>
                        </div>

                        <h4
                          onClick={() => openEditModal(item)}
                          className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8] leading-snug break-words cursor-pointer hover:text-[#2C5282] dark:hover:text-[#F6C453] transition-colors"
                        >
                          {item.title}
                        </h4>

                        {item.description && (
                          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 line-clamp-2 leading-relaxed break-words">
                            {item.description}
                          </p>
                        )}

                        <div className="space-y-1 pt-1 text-[11px] text-[#475569] dark:text-[#CBD5E1]/80">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Layers className="w-3.5 h-3.5 shrink-0 text-[#2C5282] dark:text-[#63B3ED]" />
                            <span className="truncate">{item.category}</span>
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Users className="w-3.5 h-3.5 shrink-0 text-[#D69E2E] dark:text-[#F6C453]" />
                            <span className="truncate">
                              {item.targetAudience}
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#2C5282]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]/75">
                            {formatDisplayDate(item.date, settings.language)}
                          </span>

                          <div className="flex items-center gap-1">
                            {stageIdx > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  movePlannerStage(
                                    item.id,
                                    STAGE_ORDER[stageIdx - 1]
                                  )
                                }
                                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#475569] dark:text-[#CBD5E1]/80 hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors"
                                title={fmt(t.planner.moveTo, {
                                  stage:
                                    t.planner.stages[STAGE_ORDER[stageIdx - 1]]
                                      .title,
                                })}
                                aria-label={fmt(t.planner.moveTo, {
                                  stage:
                                    t.planner.stages[STAGE_ORDER[stageIdx - 1]]
                                      .title,
                                })}
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {stageIdx < STAGE_ORDER.length - 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  movePlannerStage(
                                    item.id,
                                    STAGE_ORDER[stageIdx + 1]
                                  )
                                }
                                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#475569] dark:text-[#CBD5E1]/80 hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors"
                                title={fmt(t.planner.moveTo, {
                                  stage:
                                    t.planner.stages[STAGE_ORDER[stageIdx + 1]]
                                      .title,
                                })}
                                aria-label={fmt(t.planner.moveTo, {
                                  stage:
                                    t.planner.stages[STAGE_ORDER[stageIdx + 1]]
                                      .title,
                                })}
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#2C5282] dark:text-[#F6C453] hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors"
                              aria-label={t.modal.editTitle}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
            </ScrollItem>
          );
        })}
      </ScrollStagger>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
