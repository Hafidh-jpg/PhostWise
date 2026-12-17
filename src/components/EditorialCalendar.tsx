import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import { fmt } from '../i18n/translations';
import type { ContentItem, ContentStatus, Platform } from '../types';
import {
  formatDisplayDate,
  getTimezoneSuffix,
  STATUS_STYLES,
} from '../utils/formatters';

type CalendarView = 'daily' | 'weekly' | 'monthly';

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

interface EditorialCalendarProps {
  compact?: boolean;
  showSubtitle?: boolean;
}

export function EditorialCalendar({
  compact = false,
  showSubtitle = false,
}: EditorialCalendarProps) {
  const {
    contents,
    settings,
    t,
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
    const months = t.calendar.months;
    if (view === 'monthly') {
      return `${months[cursorDate.getMonth()]} ${cursorDate.getFullYear()}`;
    }
    if (view === 'weekly') {
      const first = weekDays[0];
      const last = weekDays[6];
      return `${first.getDate()} ${months[first.getMonth()].slice(0, 3)} – ${last.getDate()} ${months[last.getMonth()].slice(0, 3)} ${last.getFullYear()}`;
    }
    return formatDisplayDate(selectedYmd, settings.language);
  }, [view, cursorDate, weekDays, selectedYmd, settings.language, t.calendar.months]);

  const glassPanel =
    'rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:border-[#D69E2E]/55 dark:hover:border-[#D69E2E]/45';
  const selectClass =
    'h-9 rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/75 dark:bg-[#141A24]/90 px-3 text-xs font-medium text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35';

  return (
    <div className="space-y-4">
      {/* Calendar Toolbar */}
      <div className={`${glassPanel} p-4 sm:p-5 space-y-4`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleNavigate(-1)}
                className="w-9 h-9 rounded-xl border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/75 dark:bg-white/[0.04] text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#E6EEF6] dark:hover:bg-white/10 flex items-center justify-center transition-all duration-200 hover:border-[#D69E2E]/70"
                aria-label="Previous period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNavigate(1)}
                className="w-9 h-9 rounded-xl border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/75 dark:bg-white/[0.04] text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#E6EEF6] dark:hover:bg-white/10 flex items-center justify-center transition-all duration-200 hover:border-[#D69E2E]/70"
                aria-label="Next period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8] break-words">
                {headerTitle}
              </h2>
              {showSubtitle && (
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
                  {t.dashboard.calendarSub}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCursorDate(new Date(2026, 10, 24))}
              className="h-9 px-3.5 rounded-xl text-xs font-semibold border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/75 dark:bg-white/[0.04] text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#E6EEF6] dark:hover:bg-white/10 transition-colors shrink-0 whitespace-nowrap"
            >
              {t.calendar.today}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-2.5 w-full lg:w-auto">
            <div className="inline-flex items-center p-1 h-9 rounded-xl bg-[#E6EEF6] dark:bg-white/[0.05] border border-[#2C5282]/16 dark:border-white/10">
              {(['daily', 'weekly', 'monthly'] as CalendarView[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all whitespace-nowrap ${
                    view === v
                      ? 'bg-[#2C5282] text-white shadow-sm'
                      : 'text-[#475569] dark:text-[#CBD5E1]/80 hover:text-[#1A202C] dark:hover:text-white'
                  }`}
                >
                  {v === 'daily'
                    ? t.calendar.daily
                    : v === 'weekly'
                    ? t.calendar.weekly
                    : t.calendar.monthly}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => openCreateModal({ date: selectedYmd })}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold transition-all shadow-sm whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              {t.nav.createContent}
            </button>
          </div>
        </div>

        {/* Filters + Status Color Legend */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 pt-3 border-t border-[#2C5282]/12 dark:border-white/10">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
            <select
              value={platformFilter}
              onChange={(e) =>
                setPlatformFilter(e.target.value as Platform | 'All')
              }
              aria-label={t.calendar.allPlatforms}
              className={`${selectClass} w-full sm:w-auto`}
            >
              <option value="All">{t.calendar.allPlatforms}</option>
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
              aria-label={t.calendar.allStatuses}
              className={`${selectClass} w-full sm:w-auto`}
            >
              <option value="All">{t.calendar.allStatuses}</option>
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
                  <span className="text-[#1A202C] dark:text-[#F0F4F8]/80 font-medium">
                    {st}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Monthly View */}
      {view === 'monthly' && (
        <div className={`${glassPanel} overflow-hidden`}>
          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="grid grid-cols-7 border-b border-[#2C5282]/14 dark:border-white/10 bg-[#E6EEF6]/80 dark:bg-white/[0.04]">
                {t.calendar.weekdays.map((day, idx) => {
                  const isSundayCol = idx === 6;
                  return (
                    <div
                      key={day}
                      className={`py-2.5 px-2 text-center text-xs font-bold ${
                        isSundayCol
                          ? 'text-red-600 dark:text-red-400 bg-red-500/[0.06] dark:bg-red-500/10'
                          : 'text-[#2C5282] dark:text-[#F0F4F8]/75'
                      }`}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>

              <div
                className={`grid grid-cols-7 ${
                  compact
                    ? 'auto-rows-[minmax(94px,auto)]'
                    : 'auto-rows-[minmax(112px,auto)]'
                }`}
              >
                {monthGridDays.map((dayDate) => {
                  const ymd = toYmd(dayDate);
                  const isCurrentMonth =
                    dayDate.getMonth() === cursorDate.getMonth();
                  const isSelected = ymd === selectedYmd;
                  const isNov24 = ymd === '2026-11-24';
                  const isSunday = dayDate.getDay() === 0;
                  const items = contentsByDate.get(ymd) || [];

                  return (
                    <div
                      key={ymd}
                      onClick={() => setCursorDate(parseYmd(ymd))}
                      className={`relative border-b border-r border-[#2C5282]/12 dark:border-white/[0.08] p-2 transition-all duration-150 cursor-pointer group ${
                        isCurrentMonth
                          ? isSunday
                            ? 'bg-red-500/[0.03] dark:bg-red-500/[0.05]'
                            : 'bg-transparent'
                          : 'bg-[#F0F4F8]/65 dark:bg-black/30 opacity-55'
                      } ${
                        isSelected
                          ? 'ring-2 ring-inset ring-[#2C5282]/75 bg-[#E6EEF6]/70 dark:bg-[#2C5282]/20'
                          : 'hover:bg-[#F0F4F8]/85 dark:hover:bg-[#232B3B]/85'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`text-xs font-mono tabular-nums font-bold w-6 h-6 flex items-center justify-center rounded-lg ${
                            isNov24
                              ? 'bg-[#D69E2E] text-[#1A202C]'
                              : isSunday
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-[#1A202C] dark:text-[#F0F4F8]/85'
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
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-md text-[#2C5282] dark:text-[#F6C453] hover:bg-[#DCE7F3] dark:hover:bg-white/10 transition-opacity"
                          aria-label={`${t.calendar.addOnDate} ${ymd}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-1">
                        {items.slice(0, compact ? 2 : 3).map((item) => {
                          const st = STATUS_STYLES[item.status];
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(item);
                              }}
                              className={`w-full text-left px-2 py-1.5 rounded-lg border text-[11px] leading-snug transition-transform hover:scale-[1.01] ${st.bg} ${st.border} ${st.text}`}
                            >
                              <div className="flex items-center justify-between gap-1 font-mono tabular-nums text-[10px] opacity-90">
                                <span>{item.time}</span>
                                <span>{item.platform}</span>
                              </div>
                              <div className="font-semibold truncate mt-0.5">
                                {item.title}
                              </div>
                            </button>
                          );
                        })}
                        {items.length > (compact ? 2 : 3) && (
                          <div className="text-[11px] font-semibold text-[#2C5282] dark:text-[#F6C453] px-1">
                            {fmt(t.calendar.moreItems, {
                              count: items.length - (compact ? 2 : 3),
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Weekly View */}
      {view === 'weekly' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          {weekDays.map((dayDate, idx) => {
            const ymd = toYmd(dayDate);
            const items = contentsByDate.get(ymd) || [];
            const isSelected = ymd === selectedYmd;
            const isSunday = dayDate.getDay() === 0;

            return (
              <div
                key={ymd}
                className={`w-full min-w-0 rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border p-3.5 flex flex-col min-h-[240px] transition-all duration-200 ${
                  isSelected
                    ? 'border-[#2C5282] ring-1 ring-[#2C5282]/45'
                    : isSunday
                    ? 'border-red-300/60 dark:border-red-500/25'
                    : 'border-[#2C5282]/16 dark:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#2C5282]/12 dark:border-white/10">
                  <div>
                    <div
                      className={`text-[11px] font-semibold ${
                        isSunday
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-[#4A5568] dark:text-[#F0F4F8]/60'
                      }`}
                    >
                      {t.calendar.weekdays[idx]}
                    </div>
                    <div
                      className={`text-base font-bold font-mono tabular-nums ${
                        isSunday
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-[#1A202C] dark:text-[#F0F4F8]'
                      }`}
                    >
                      {dayDate.getDate()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal({ date: ymd })}
                    className="p-1.5 rounded-lg text-[#2C5282] dark:text-[#F6C453] hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors"
                    aria-label={`${t.calendar.addOnDate} ${ymd}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2 flex-1">
                  {items.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#F0F4F8]/45 py-6 text-center">
                      {t.calendar.empty}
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
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                            <span>
                              {item.time} {tzSuffix}
                            </span>
                            <span>{item.platform}</span>
                          </div>
                          <div className="text-xs font-bold mt-1 line-clamp-2 break-words">
                            {item.title}
                          </div>
                          <div className="text-[10px] mt-1 opacity-80 break-words">
                            {item.category} · {item.status}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily View */}
      {view === 'daily' && (
        <div className={`${glassPanel} p-4 sm:p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#2C5282]/12 dark:border-white/10">
            <div className="min-w-0">
              <h3
                className={`text-base font-bold break-words ${
                  cursorDate.getDay() === 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-[#1A202C] dark:text-[#F0F4F8]'
                }`}
              >
                {fmt(t.calendar.dailyHeader, {
                  date: formatDisplayDate(selectedYmd, settings.language),
                })}
              </h3>
              <p className="text-xs text-[#4A5568] dark:text-[#F0F4F8]/60 mt-0.5">
                {fmt(t.calendar.dailyCount, { count: dailyItems.length })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal({ date: selectedYmd })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E6EEF6] dark:bg-[#2C5282]/30 text-[#2C5282] dark:text-[#F6C453] text-xs font-semibold hover:bg-[#DCE7F3] dark:hover:bg-[#2C5282]/45 transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.calendar.addOnDate}
            </button>
          </div>

          {dailyItems.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#4A5568] dark:text-[#F0F4F8]/60">
                {fmt(t.calendar.emptyDay, {
                  date: formatDisplayDate(selectedYmd, settings.language),
                })}
              </p>
              <button
                type="button"
                onClick={() => openCreateModal({ date: selectedYmd })}
                className="mt-3 px-4 py-2 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold transition-colors"
              >
                {t.calendar.createNew}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {dailyItems.map((item) => {
                const st = STATUS_STYLES[item.status];
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#2C5282]/16 dark:border-white/10 bg-[#F0F4F8]/55 dark:bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-[#F0F4F8] dark:hover:bg-white/[0.08] transition-all duration-200"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#2C5282] dark:text-[#F6C453]">
                          <Clock className="w-3.5 h-3.5" />
                          {item.time} {tzSuffix}
                        </span>
                        <span className="text-[#2C5282]/35 dark:text-white/30">
                          ·
                        </span>
                        <span className="font-semibold text-[#1A202C] dark:text-[#F0F4F8]">
                          {item.platform}
                        </span>
                        <span className="text-[#2C5282]/35 dark:text-white/30">
                          ·
                        </span>
                        <span className="text-[#4A5568] dark:text-[#F0F4F8]/60">
                          {item.category}
                        </span>
                        <span className="text-[#2C5282]/35 dark:text-white/30">
                          ·
                        </span>
                        <span className={`font-semibold ${st.text}`}>
                          {item.status}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-[#1A202C] dark:text-[#F0F4F8] break-words [overflow-wrap:anywhere]">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#4A5568] dark:text-[#F0F4F8]/70 leading-relaxed break-words [overflow-wrap:anywhere]">
                        {item.caption || item.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          updateContent(item.id, {
                            status: e.target.value as ContentStatus,
                          })
                        }
                        aria-label={`Change status ${item.title}`}
                        className="rounded-lg border border-[#2C5282]/22 dark:border-white/15 bg-white dark:bg-[#141A24] px-2.5 py-1.5 text-xs font-medium text-[#1A202C] dark:text-[#F0F4F8]"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Published">Published</option>
                        <option value="Needs Revision">Needs Revision</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-2 rounded-lg border border-[#2C5282]/22 dark:border-white/15 text-[#4A5568] dark:text-[#F0F4F8]/75 hover:text-[#2C5282] dark:hover:text-[#F6C453] hover:border-[#2C5282]/50 transition-colors"
                        aria-label="Edit content"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteContent(item.id)}
                        className="p-2 rounded-lg border border-[#2C5282]/22 dark:border-white/15 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        aria-label="Delete content"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
