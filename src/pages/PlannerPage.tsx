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

const STAGES: Array<{
  id: PlannerStage;
  title: string;
  subtitle: string;
}> = [
  { id: 'Ideas', title: 'Ideas', subtitle: 'Konsep & riset topik' },
  {
    id: 'In Progress',
    title: 'In Progress',
    subtitle: 'Penyusunan & revisi',
  },
  {
    id: 'Ready to Publish',
    title: 'Ready to Publish',
    subtitle: 'Siap tayang terjadwal',
  },
  { id: 'Published', title: 'Published', subtitle: 'Sudah dipublikasikan' },
];

export function PlannerPage() {
  const { contents, openCreateModal, openEditModal, movePlannerStage } =
    usePostwise();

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
    'rounded-xl border border-purple-200/80 dark:border-white/15 bg-white/80 dark:bg-[#0B0914]/80 px-3 py-2 text-xs font-medium text-[#140F24] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40';

  const glassCard =
    'rounded-3xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-[#A855F7]/65 dark:hover:border-[#C084FC]/50 hover:shadow-[0_18px_42px_-8px_rgba(124,58,237,0.24)]';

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
            <div className="absolute inset-4 rounded-full bg-[#7C3AED]/25 dark:bg-[#A855F7]/20 blur-2xl" />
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
                className="fill-[#6D28D9] dark:fill-[#4C1D95]"
              />

              {/* Left Page */}
              <path
                d="M 27 42 Q 56 38 84 46 L 84 118 Q 56 112 27 116 Z"
                className="fill-white dark:fill-[#1F1833] stroke-purple-200 dark:stroke-white/20"
                strokeWidth="1.5"
              />

              {/* Right Page */}
              <path
                d="M 141 42 Q 112 38 84 46 L 84 118 Q 112 112 141 116 Z"
                className="fill-purple-50 dark:fill-[#261E3F] stroke-purple-200 dark:stroke-white/20"
                strokeWidth="1.5"
              />

              {/* Center Book Spine */}
              <line
                x1="84"
                y1="46"
                x2="84"
                y2="118"
                className="stroke-purple-300 dark:stroke-white/25"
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
                    className="stroke-purple-200/70 dark:stroke-white/10"
                    strokeWidth="1"
                  />
                  <line
                    x1="92"
                    y1={yPos}
                    x2="134"
                    y2={yPos}
                    className="stroke-purple-200/70 dark:stroke-white/10"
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
                className="stroke-[#7C3AED] dark:stroke-[#C084FC]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              />
              <motion.path
                d="M 35 74 Q 42 68 49 74 T 62 73 T 74 72"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="stroke-[#A855F7] dark:stroke-[#DDD6FE]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.2, duration: 0.24, ease: 'easeOut' }}
              />
              <motion.path
                d="M 93 60 Q 100 54 107 60 T 120 59 T 131 58"
                fill="none"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="stroke-[#7C3AED] dark:stroke-[#C084FC]"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.38, duration: 0.24, ease: 'easeOut' }}
              />
              <motion.path
                d="M 93 74 Q 102 70 112 75 T 128 73"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                className="stroke-[#5B21B6] dark:stroke-[#E9D5FF]"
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
                  className="fill-[#140F24] dark:fill-white"
                />
                {/* Pen Barrel */}
                <polygon
                  points="4,-10 9,-5 34,-30 29,-35"
                  className="fill-[#7C3AED] dark:fill-[#C084FC]"
                />
                {/* Pen Clip / Cap Accent */}
                <polygon
                  points="29,-35 34,-30 40,-36 35,-41"
                  className="fill-[#A855F7] dark:fill-[#DDD6FE]"
                />
              </motion.g>
            </svg>
          </div>

          <p className="mt-4 text-sm font-semibold tracking-wide text-[#140F24] dark:text-white">
            Menyiapkan Content Planner...
          </p>
          <p className="mt-1 text-xs text-[#5B4D7A] dark:text-white/55">
            Menyusun ide, konsep, dan alur produksi konten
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
      <div className="rounded-3xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#A855F7]/60 hover:shadow-[0_16px_38px_rgba(124,58,237,0.2)]">
        <div>
          <h2 className="text-lg font-bold text-[#140F24] dark:text-white">
            <ScrollWords text="Content Planner Kanban" />
          </h2>
          <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
            Seret kartu atau gunakan panah untuk memindahkan progres konten
            antarkolom.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as ContentCategory | 'All')
            }
            aria-label="Filter kategori"
            className={selectClass}
          >
            <option value="All">Semua Kategori</option>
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
            aria-label="Filter format"
            className={selectClass}
          >
            <option value="All">Semua Format</option>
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.04] hover:shadow-[0_10px_24px_rgba(124,58,237,0.42)] whitespace-nowrap shadow-sm shadow-purple-950/30"
          >
            <Plus className="w-4 h-4" />
            Tambah Ide Konten
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <ScrollStagger
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start"
        stagger={0.09}
      >
        {STAGES.map((stage, stageIdx) => {
          const stageItems = filteredContents.filter(
            (c) => c.plannerStage === stage.id
          );
          const isOver = dragOverStage === stage.id;

          return (
            <ScrollItem key={stage.id}>
              <div
                onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage.id);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={() => handleDrop(stage.id)}
              className={`rounded-3xl border p-3.5 backdrop-blur-lg transition-all duration-300 min-h-[420px] hover:border-[#A855F7]/55 hover:shadow-[0_16px_38px_rgba(124,58,237,0.18)] ${
                isOver
                  ? 'bg-purple-100/80 dark:bg-[#7C3AED]/20 border-[#7C3AED]'
                  : 'bg-purple-50/60 dark:bg-[#120F1D]/55 border-purple-200/70 dark:border-white/10'
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-purple-200/70 dark:border-white/10">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#140F24] dark:text-white">
                      {stage.title}
                    </h3>
                    <span className="text-xs font-mono tabular-nums font-bold text-[#7C3AED] dark:text-[#C084FC]">
                      {stageItems.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5B4D7A] dark:text-white/55">
                    {stage.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openCreateModal({
                      plannerStage: stage.id,
                      status: mapStageToStatus(stage.id),
                    })
                  }
                  className="p-1.5 rounded-lg text-[#7C3AED] dark:text-[#C084FC] hover:bg-white dark:hover:bg-white/10 transition-colors"
                  aria-label={`Tambah konten di kolom ${stage.title}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Cards */}
              <div className="space-y-3 max-h-[640px] overflow-y-auto pr-0.5">
                {stageItems.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#7B6D9E] dark:text-white/45">
                    Belum ada konten di kolom {stage.title}.
                  </div>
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
                        className="rounded-2xl bg-white/85 dark:bg-[#191429]/80 backdrop-blur-md border border-purple-200/70 dark:border-white/10 p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing hover:border-[#A855F7]/75 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_14px_30px_rgba(124,58,237,0.24)] transition-all duration-200 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className={`font-semibold ${pMeta.text}`}>
                            {item.platform} · {item.format}
                          </span>
                          <span className={`font-semibold ${st.text}`}>
                            {item.status}
                          </span>
                        </div>

                        <h4
                          onClick={() => openEditModal(item)}
                          className="text-sm font-bold text-[#140F24] dark:text-white leading-snug cursor-pointer hover:text-[#7C3AED] dark:hover:text-[#C084FC] transition-colors"
                        >
                          {item.title}
                        </h4>

                        {item.description && (
                          <p className="text-xs text-[#4A3D6B] dark:text-white/65 line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                        )}

                        <div className="space-y-1 pt-1 text-[11px] text-[#5B4D7A] dark:text-white/55">
                          <div className="flex items-center gap-1.5 truncate">
                            <Layers className="w-3.5 h-3.5 shrink-0 text-[#A855F7]" />
                            <span className="truncate">{item.category}</span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <Users className="w-3.5 h-3.5 shrink-0 text-[#A855F7]" />
                            <span className="truncate">
                              {item.targetAudience}
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-purple-100 dark:border-white/10 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono tabular-nums text-[#7B6D9E] dark:text-white/45">
                            {formatDisplayDate(item.date)}
                          </span>

                          <div className="flex items-center gap-1">
                            {stageIdx > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  movePlannerStage(
                                    item.id,
                                    STAGES[stageIdx - 1].id
                                  )
                                }
                                className="p-1.5 rounded-lg text-[#4A3D6B] dark:text-white/70 hover:bg-purple-50 dark:hover:bg-white/10"
                                title={`Pindah ke ${STAGES[stageIdx - 1].title}`}
                                aria-label={`Pindah ke ${STAGES[stageIdx - 1].title}`}
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {stageIdx < STAGES.length - 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  movePlannerStage(
                                    item.id,
                                    STAGES[stageIdx + 1].id
                                  )
                                }
                                className="p-1.5 rounded-lg text-[#4A3D6B] dark:text-white/70 hover:bg-purple-50 dark:hover:bg-white/10"
                                title={`Pindah ke ${STAGES[stageIdx + 1].title}`}
                                aria-label={`Pindah ke ${STAGES[stageIdx + 1].title}`}
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg text-[#7C3AED] dark:text-[#C084FC] hover:bg-purple-50 dark:hover:bg-white/10"
                              aria-label="Edit konten"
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
