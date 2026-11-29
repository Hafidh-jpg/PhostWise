import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Pencil,
  Trash2,
} from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import type { ContentItem, ContentStatus, Platform } from '../types';
import {
  formatDisplayDate,
  getTimezoneSuffix,
  STATUS_STYLES,
} from '../utils/formatters';
import {
  ScrollItem,
  ScrollSection,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';

type CalendarView = 'daily' | 'weekly' | 'monthly';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function CalendarPage() {
  const {
    contents,
    settings,
    openCreateModal,
    openEditModal,
    deleteContent,
    updateContent,
  } = usePostwise();

  const [view, setView] = useState<CalendarView>('monthly');
  const [cursorDate, setCursorDate] = useState<Date>(new Date(2026, 10, 24));
  const [platformFilter, setPlatformFilter] = useState<Platform | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<ContentStatus | 'All'>(
    'All'
  );
  const [showCalendarIntro, setShowCalendarIntro] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowCalendarIntro(false);
    }, 800);
    return () => window.clearTimeout(timer);
  }, []);

  const tzSuffix = getTimezoneSuffix(settings.timezone);

  const filteredContents = useMemo(() => {
    return contents.filter((item) => {
      if (platformFilter !== 'All' && item.platform !== platformFilter) {
        return false;
      }
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [contents, platformFilter, statusFilter]);

  const contentsByDate = useMemo(() => {
    const map = new Map<string, ContentItem[]>();
    for (const item of filteredContents) {
      const list = map.get(item.date) || [];
      list.push(item);
      list.sort((a, b) => a.time.localeCompare(b.time));
      map.set(item.date, list);
    }
    return map;
  }, [filteredContents]);

  const monthGridDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const startDate = new Date(year, month, 1 - startOffset);

    const days: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      days.push(d);
    }
    return days;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const dayOfWeek = (cursorDate.getDay() + 6) % 7;
    const monday = new Date(cursorDate);
    monday.setDate(cursorDate.getDate() - dayOfWeek);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [cursorDate]);

  const handleNavigate = (dir: -1 | 1) => {
    const next = new Date(cursorDate);
    if (view === 'monthly') {
      next.setMonth(cursorDate.getMonth() + dir);
    } else if (view === 'weekly') {
      next.setDate(cursorDate.getDate() + dir * 7);
    } else {
      next.setDate(cursorDate.getDate() + dir);
    }
    setCursorDate(next);
  };

  const selectedYmd = toYmd(cursorDate);
  const dailyItems = contentsByDate.get(selectedYmd) || [];

  const headerTitle = useMemo(() => {
    if (view === 'monthly') {
      return `${MONTHS_ID[cursorDate.getMonth()]} ${cursorDate.getFullYear()}`;
    }
    if (view === 'weekly') {
      const first = weekDays[0];
      const last = weekDays[6];
      return `${first.getDate()} ${MONTHS_ID[first.getMonth()].slice(0, 3)} – ${last.getDate()} ${MONTHS_ID[last.getMonth()].slice(0, 3)} ${last.getFullYear()}`;
    }
    return formatDisplayDate(selectedYmd);
  }, [view, cursorDate, weekDays, selectedYmd]);

  const glassPanel =
    'rounded-3xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-[#A855F7]/55 dark:hover:border-[#C084FC]/40 hover:shadow-[0_18px_42px_-8px_rgba(124,58,237,0.2)] dark:hover:shadow-[0_20px_48px_-8px_rgba(168,85,247,0.24)]';
  const selectClass =
    'rounded-xl border border-purple-200/80 dark:border-white/15 bg-white/80 dark:bg-[#0B0914]/80 px-3 py-1.5 text-xs font-medium text-[#140F24] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40';

  return (
    <AnimatePresence mode="wait">
      {showCalendarIntro ? (
        <motion.div
          key="calendar-tear-intro"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`min-h-[440px] ${glassPanel} flex flex-col items-center justify-center p-8`}
        >
          <div className="relative w-36 h-40 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-[#7C3AED]/25 dark:bg-[#A855F7]/20 blur-2xl" />

            {/* Calendar Base (Next Page Revealed Underneath) */}
            <div className="relative w-32 h-36 rounded-2xl bg-white/95 dark:bg-[#1B152C] border border-purple-200 dark:border-white/15 shadow-xl overflow-visible">
              {/* Spiral Rings */}
              <div className="absolute -top-2.5 inset-x-0 flex justify-around px-6 z-30 pointer-events-none">
                <span className="w-2.5 h-5 rounded-full bg-[#C084FC] border-2 border-[#5B21B6] dark:border-[#0B0914]" />
                <span className="w-2.5 h-5 rounded-full bg-[#C084FC] border-2 border-[#5B21B6] dark:border-[#0B0914]" />
              </div>

              {/* Calendar Header */}
              <div className="h-9 rounded-t-2xl bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] flex items-center justify-center pt-1">
                <span className="text-[10px] font-bold tracking-widest text-purple-100 uppercase">
                  NOV 2026
                </span>
              </div>

              {/* Base Sheet Content (Day 25) */}
              <div className="h-[calc(100%-2.25rem)] flex flex-col items-center justify-center">
                <span className="text-4xl font-extrabold font-display tabular-nums text-[#7C3AED] dark:text-[#C084FC]">
                  25
                </span>
                <span className="text-[10px] font-semibold text-[#5B4D7A] dark:text-white/55 mt-0.5">
                  Rabu
                </span>
              </div>

              {/* Top Perforated Tear Stub */}
              <div className="absolute top-9 inset-x-0 border-t-2 border-dashed border-purple-300 dark:border-white/25 z-20" />

              {/* Tearing Foreground Sheet (Day 24 being ripped off) */}
              <motion.div
                initial={{ y: 0, x: 0, rotate: 0, opacity: 1 }}
                animate={{
                  y: [0, 6, 56],
                  x: [0, 5, 22],
                  rotate: [0, -7, 18],
                  opacity: [1, 1, 0],
                }}
                transition={{
                  duration: 0.68,
                  delay: 0.08,
                  times: [0, 0.25, 1],
                  ease: [0.32, 0, 0.67, 0],
                }}
                style={{ transformOrigin: 'top right' }}
                className="absolute top-9 inset-x-0 bottom-0 rounded-b-2xl bg-white dark:bg-[#241C3A] border-x border-b border-purple-200 dark:border-white/20 shadow-lg flex flex-col items-center justify-center z-20"
              >
                <div className="absolute top-0 inset-x-0 h-1.5 border-b border-dashed border-purple-300/80 dark:border-white/20" />
                <span className="text-4xl font-extrabold font-display tabular-nums text-[#140F24] dark:text-white">
                  24
                </span>
                <span className="text-[10px] font-semibold text-[#5B4D7A] dark:text-white/60 mt-0.5">
                  Selasa
                </span>
              </motion.div>
            </div>
          </div>

          <p className="mt-5 text-sm font-semibold tracking-wide text-[#140F24] dark:text-white">
            Membuka Kalender Konten...
          </p>
          <p className="mt-1 text-xs text-[#5B4D7A] dark:text-white/55">
            Menyusun jadwal harian, mingguan, dan bulanan
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="calendar-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-5"
        >
      {/* Toolbar */}
      <ScrollSection>
      <div className={`${glassPanel} p-4 sm:p-5 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleNavigate(-1)}
                className="p-2 rounded-xl border border-purple-200/80 dark:border-white/15 bg-white/60 dark:bg-white/[0.04] hover:bg-purple-50 dark:hover:bg-white/10 transition-all duration-200 hover:-translate-y-0.5 hover:scale-110 hover:border-[#A855F7]/70 hover:shadow-md"
                aria-label="Periode sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNavigate(1)}
                className="p-2 rounded-xl border border-purple-200/80 dark:border-white/15 bg-white/60 dark:bg-white/[0.04] hover:bg-purple-50 dark:hover:bg-white/10 transition-all duration-200 hover:-translate-y-0.5 hover:scale-110 hover:border-[#A855F7]/70 hover:shadow-md"
                aria-label="Periode berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#140F24] dark:text-white">
                <ScrollWords key={headerTitle} text={headerTitle} stagger={0.045} />
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCursorDate(new Date(2026, 10, 24))}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-purple-200/80 dark:border-white/15 bg-white/60 dark:bg-white/[0.04] hover:bg-purple-50 dark:hover:bg-white/10 transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:border-[#A855F7]/70 hover:shadow-md"
            >
              Hari Ini
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* View Switcher */}
            <div className="inline-flex p-1 rounded-xl bg-purple-100/70 dark:bg-white/[0.05] border border-purple-200/70 dark:border-white/10">
              {(['daily', 'weekly', 'monthly'] as CalendarView[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all duration-200 hover:scale-105 ${
                    view === v
                      ? 'bg-[#7C3AED] text-white shadow-sm'
                      : 'text-[#5B4D7A] dark:text-white/65 hover:text-[#140F24] dark:hover:text-white'
                  }`}
                >
                  {v === 'daily'
                    ? 'Daily'
                    : v === 'weekly'
                    ? 'Weekly'
                    : 'Monthly'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => openCreateModal({ date: selectedYmd })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.04] hover:shadow-[0_10px_24px_rgba(124,58,237,0.4)] whitespace-nowrap shadow-sm shadow-purple-950/30"
            >
              <Plus className="w-4 h-4" />
              Create Content
            </button>
          </div>
        </div>

        {/* Filters + Status Color Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-purple-100 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={platformFilter}
              onChange={(e) =>
                setPlatformFilter(e.target.value as Platform | 'All')
              }
              aria-label="Filter platform"
              className={selectClass}
            >
              <option value="All">Semua Platform</option>
              <option value="Instagram">Instagram</option>
              <option value="TikTok">TikTok</option>
              <option value="LinkedIn">LinkedIn</option>
              <option value="Facebook">Facebook</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as ContentStatus | 'All')
              }
              aria-label="Filter status"
              className={selectClass}
            >
              <option value="All">Semua Status</option>
              <option value="Draft">Draft</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Published">Published</option>
              <option value="Needs Revision">Needs Revision</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            {(
              [
                'Draft',
                'Scheduled',
                'Published',
                'Needs Revision',
              ] as ContentStatus[]
            ).map((st) => {
              const s = STATUS_STYLES[st];
              return (
                <div key={st} className="flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                  <span className="text-[#4A3D6B] dark:text-white/75 font-medium">
                    {st}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </ScrollSection>

      {/* Monthly View */}
      {view === 'monthly' && (
        <ScrollSection delay={0.06}>
        <div className={`${glassPanel} overflow-hidden`}>
          <div className="grid grid-cols-7 border-b border-purple-100 dark:border-white/10 bg-purple-50/70 dark:bg-white/[0.04]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2.5 px-2 text-center text-xs font-bold text-[#5B4D7A] dark:text-white/65"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 auto-rows-[minmax(112px,auto)]">
            {monthGridDays.map((dayDate) => {
              const ymd = toYmd(dayDate);
              const isCurrentMonth =
                dayDate.getMonth() === cursorDate.getMonth();
              const isSelected = ymd === selectedYmd;
              const isNov24 = ymd === '2026-11-24';
              const items = contentsByDate.get(ymd) || [];

              return (
                <div
                  key={ymd}
                  onClick={() => setCursorDate(parseYmd(ymd))}
                  className={`relative border-b border-r border-purple-100/80 dark:border-white/[0.08] p-2 transition-all duration-200 cursor-pointer group hover:z-10 hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-[0_12px_28px_rgba(124,58,237,0.22)] ${
                    isCurrentMonth
                      ? 'bg-transparent'
                      : 'bg-purple-50/40 dark:bg-black/30 opacity-55'
                  } ${
                    isSelected
                      ? 'ring-2 ring-inset ring-[#7C3AED]/70 bg-purple-50/80 dark:bg-[#7C3AED]/12'
                      : 'hover:bg-purple-50/80 dark:hover:bg-[#19142B]/85'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-xs font-mono tabular-nums font-semibold w-6 h-6 flex items-center justify-center rounded-lg ${
                        isNov24
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-[#3C2F5C] dark:text-white/85'
                      }`}
                    >
                      {dayDate.getDate()}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openCreateModal({ date: ymd });
                      }}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-md text-[#7C3AED] dark:text-[#C084FC] hover:bg-purple-100 dark:hover:bg-white/10 transition-opacity"
                      aria-label={`Tambah konten tanggal ${ymd}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    {items.slice(0, 3).map((item) => {
                      const st = STATUS_STYLES[item.status];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(item);
                          }}
                          className={`w-full text-left px-2 py-1 rounded-lg border text-[11px] leading-tight transition-transform hover:scale-[1.01] ${st.bg} ${st.border} ${st.text}`}
                        >
                          <div className="flex items-center justify-between gap-1 font-mono tabular-nums text-[10px] opacity-85">
                            <span>{item.time}</span>
                            <span>{item.platform}</span>
                          </div>
                          <div className="font-semibold truncate mt-0.5">
                            {item.title}
                          </div>
                        </button>
                      );
                    })}
                    {items.length > 3 && (
                      <div className="text-[10px] font-semibold text-[#7C3AED] dark:text-[#C084FC] px-1">
                        +{items.length - 3} lainnya
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </ScrollSection>
      )}

      {/* Weekly View */}
      {view === 'weekly' && (
        <ScrollStagger className="grid grid-cols-1 md:grid-cols-7 gap-3" stagger={0.05}>
          {weekDays.map((dayDate, idx) => {
            const ymd = toYmd(dayDate);
            const items = contentsByDate.get(ymd) || [];
            const isSelected = ymd === selectedYmd;

            return (
              <ScrollItem key={ymd} className="flex">
              <div
                className={`w-full rounded-3xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border p-3.5 flex flex-col min-h-[260px] transition-all duration-250 hover:-translate-y-1 hover:scale-[1.02] hover:border-[#A855F7]/70 hover:shadow-[0_16px_34px_rgba(124,58,237,0.22)] ${
                  isSelected
                    ? 'border-[#7C3AED] ring-1 ring-[#7C3AED]/45'
                    : 'border-purple-200/70 dark:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-purple-100 dark:border-white/10">
                  <div>
                    <div className="text-[11px] font-semibold text-[#5B4D7A] dark:text-white/55">
                      {WEEKDAYS[idx]}
                    </div>
                    <div className="text-base font-bold font-mono tabular-nums text-[#140F24] dark:text-white">
                      {dayDate.getDate()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal({ date: ymd })}
                    className="p-1.5 rounded-lg text-[#7C3AED] dark:text-[#C084FC] hover:bg-purple-100 dark:hover:bg-white/10 transition-colors"
                    aria-label={`Tambah konten ${ymd}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2 flex-1">
                  {items.length === 0 ? (
                    <p className="text-xs text-[#7B6D9E] dark:text-white/40 py-6 text-center">
                      Kosong
                    </p>
                  ) : (
                    items.map((item) => {
                      const st = STATUS_STYLES[item.status];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openEditModal(item)}
                          className={`w-full text-left p-2.5 rounded-xl border transition-colors ${st.bg} ${st.border} ${st.text}`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                            <span>
                              {item.time} {tzSuffix}
                            </span>
                            <span>{item.platform}</span>
                          </div>
                          <div className="text-xs font-bold mt-1 line-clamp-2">
                            {item.title}
                          </div>
                          <div className="text-[10px] mt-1 opacity-80">
                            {item.category} · {item.status}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
              </ScrollItem>
            );
          })}
        </ScrollStagger>
      )}

      {/* Daily View */}
      {view === 'daily' && (
        <ScrollSection delay={0.06}>
        <div className={`${glassPanel} p-5 sm:p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-purple-100 dark:border-white/10">
            <div>
              <h3 className="text-base font-bold text-[#140F24] dark:text-white">
                <ScrollWords
                  key={`daily-${selectedYmd}`}
                  text={`Jadwal Harian — ${formatDisplayDate(selectedYmd)}`}
                  stagger={0.045}
                />
              </h3>
              <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
                {dailyItems.length} konten terjadwal atau dalam penyusunan
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal({ date: selectedYmd })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-100 dark:bg-[#7C3AED]/20 text-[#6D28D9] dark:text-[#DDD6FE] text-xs font-semibold hover:bg-purple-200 dark:hover:bg-[#7C3AED]/30 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah di Tanggal Ini
            </button>
          </div>

          {dailyItems.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-[#5B4D7A] dark:text-white/60">
                Tidak ada konten untuk tanggal {formatDisplayDate(selectedYmd)}.
              </p>
              <button
                type="button"
                onClick={() => openCreateModal({ date: selectedYmd })}
                className="mt-3 px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors"
              >
                + Buat Konten Baru
              </button>
            </div>
          ) : (
            <ScrollStagger className="space-y-3" stagger={0.06}>
              {dailyItems.map((item) => {
                const st = STATUS_STYLES[item.status];
                return (
                  <ScrollItem key={item.id}>
                  <div
                    className="rounded-2xl border border-purple-200/70 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-purple-50/80 dark:hover:bg-white/[0.08] hover:-translate-y-0.5 hover:scale-[1.01] hover:border-[#A855F7]/65 hover:shadow-[0_14px_30px_rgba(124,58,237,0.2)] transition-all duration-200"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#7C3AED] dark:text-[#C084FC]">
                          <Clock className="w-3.5 h-3.5" />
                          {item.time} {tzSuffix}
                        </span>
                        <span className="text-purple-300 dark:text-white/30">
                          ·
                        </span>
                        <span className="font-semibold text-[#140F24] dark:text-white">
                          {item.platform}
                        </span>
                        <span className="text-purple-300 dark:text-white/30">
                          ·
                        </span>
                        <span className="text-[#5B4D7A] dark:text-white/60">
                          {item.category}
                        </span>
                        <span className="text-purple-300 dark:text-white/30">
                          ·
                        </span>
                        <span className={`font-semibold ${st.text}`}>
                          {item.status}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-[#140F24] dark:text-white">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#4A3D6B] dark:text-white/70 leading-relaxed">
                        {item.caption || item.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          updateContent(item.id, {
                            status: e.target.value as ContentStatus,
                          })
                        }
                        aria-label={`Ubah status ${item.title}`}
                        className="rounded-lg border border-purple-200/80 dark:border-white/15 bg-white/80 dark:bg-[#0B0914] px-2.5 py-1.5 text-xs font-medium text-[#140F24] dark:text-white"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Published">Published</option>
                        <option value="Needs Revision">Needs Revision</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-2 rounded-lg border border-purple-200/80 dark:border-white/15 text-[#4A3D6B] dark:text-white/75 hover:text-[#7C3AED] dark:hover:text-[#C084FC] hover:border-[#7C3AED]/50 transition-colors"
                        aria-label="Edit konten"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteContent(item.id)}
                        className="p-2 rounded-lg border border-purple-200/80 dark:border-white/15 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        aria-label="Hapus konten"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  </ScrollItem>
                );
              })}
            </ScrollStagger>
          )}
        </div>
        </ScrollSection>
      )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
