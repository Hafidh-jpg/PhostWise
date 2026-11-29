import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Clock3, CalendarCheck2, Info, TrendingUp, Plus } from 'lucide-react';
import { PLATFORM_OPTIMAL_MODELS } from '../data/seedData';
import { usePostwise } from '../context/PostwiseContext';
import type { Platform } from '../types';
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
  const { contents, settings, openCreateModal } = usePostwise();
  const [selectedPlatform, setSelectedPlatform] =
    useState<Platform>('Instagram');
  const [showClockIntro, setShowClockIntro] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowClockIntro(false);
    }, 750);
    return () => window.clearTimeout(timer);
  }, []);

  const tzSuffix = getTimezoneSuffix(settings.timezone);

  const model = useMemo(() => {
    const base = PLATFORM_OPTIMAL_MODELS[selectedPlatform];
    const userPosts = contents.filter(
      (c) => c.platform === selectedPlatform && c.status === 'Published'
    );

    const hourlyActivity = base.hourlyActivity.map((slot) => {
      const slotHour = parseInt(slot.hour.split('.')[0], 10);
      const matchingPosts = userPosts.filter((p) => {
        const postHour = parseInt(p.time.split(':')[0], 10);
        return Math.abs(postHour - slotHour) <= 1;
      });
      if (matchingPosts.length === 0) return slot;
      const avgUserEng =
        matchingPosts.reduce((sum, p) => sum + p.metrics.engagementRate, 0) /
        matchingPosts.length;
      const blendedEng = Number(
        (slot.engagement * 0.7 + avgUserEng * 0.3).toFixed(1)
      );
      return {
        ...slot,
        engagement: blendedEng,
      };
    });

    const hourBuckets = [
      {
        window: `06.00 – 09.00 ${tzSuffix}`,
        label: 'Pagi Awal',
        avgEngagement: hourlyActivity[1].engagement,
        audienceShare: `${hourlyActivity[1].activity}%`,
      },
      {
        window: `12.00 – 14.00 ${tzSuffix}`,
        label: 'Istirahat Siang',
        avgEngagement: hourlyActivity[3].engagement,
        audienceShare: `${hourlyActivity[3].activity}%`,
      },
      {
        window: `15.00 – 17.30 ${tzSuffix}`,
        label: 'Sore Kerja',
        avgEngagement: hourlyActivity[5].engagement,
        audienceShare: `${hourlyActivity[5].activity}%`,
      },
      {
        window: `18.00 – 20.00 ${tzSuffix}`,
        label: 'Prime-Time Malam',
        avgEngagement: hourlyActivity[7].engagement,
        audienceShare: `${hourlyActivity[7].activity}%`,
      },
      {
        window: `20.30 – 22.00 ${tzSuffix}`,
        label: 'Malam Santai',
        avgEngagement: hourlyActivity[9].engagement,
        audienceShare: `${hourlyActivity[9].activity}%`,
      },
    ];

    return {
      ...base,
      hourlyActivity,
      hourBuckets,
      userSampleCount: userPosts.length,
    };
  }, [contents, selectedPlatform, tzSuffix]);

  const heatmapCellStyle = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'high':
        return 'bg-[#7C3AED] text-white border-[#A855F7] shadow-sm shadow-purple-950/30';
      case 'medium':
        return 'bg-purple-300/80 dark:bg-[#7C3AED]/45 text-purple-950 dark:text-purple-100 border-purple-400/70 dark:border-[#A855F7]/40';
      case 'low':
        return 'bg-purple-50/70 dark:bg-white/[0.05] text-[#5B4D7A] dark:text-white/60 border-purple-200/70 dark:border-white/10';
    }
  };

  const glassCard =
    'rounded-3xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-[#A855F7]/65 dark:hover:border-[#C084FC]/50 hover:shadow-[0_18px_42px_-8px_rgba(124,58,237,0.24)] dark:hover:shadow-[0_20px_48px_-8px_rgba(168,85,247,0.28)]';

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
            <div className="absolute inset-2 rounded-full bg-[#7C3AED]/25 dark:bg-[#A855F7]/20 blur-2xl" />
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
                className="fill-purple-50/75 dark:fill-[#1A132B]/85 stroke-[#7C3AED] dark:stroke-[#C084FC]"
                strokeWidth="3.5"
              />
              <circle
                cx="70"
                cy="70"
                r="49"
                fill="none"
                className="stroke-purple-300/60 dark:stroke-white/15"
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
                        ? 'stroke-[#7C3AED] dark:stroke-[#C084FC]'
                        : 'stroke-purple-400/70 dark:stroke-white/40'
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
                    className="stroke-[#5B21B6] dark:stroke-white"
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
                    className="stroke-[#7C3AED] dark:stroke-[#C084FC]"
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
                    className="stroke-[#A855F7] dark:stroke-[#DDD6FE]"
                  />
                </motion.g>

                {/* Center pin */}
                <circle
                  cx="0"
                  cy="0"
                  r="4.2"
                  className="fill-[#7C3AED] dark:fill-[#C084FC]"
                />
              </g>
            </svg>
          </div>

          <p className="mt-4 text-sm font-semibold tracking-wide text-[#140F24] dark:text-white">
            Menganalisis Waktu Optimal...
          </p>
          <p className="mt-1 text-xs text-[#5B4D7A] dark:text-white/55">
            Memetakan puncak aktivitas audiens dan jam unggah terbaik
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          className="inline-flex flex-wrap p-1 rounded-2xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 gap-1"
          role="tablist"
          aria-label="Filter platform"
        >
          {PLATFORMS.map((platform) => (
            <button
              key={platform}
              type="button"
              role="tab"
              aria-selected={selectedPlatform === platform}
              onClick={() => setSelectedPlatform(platform)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 whitespace-nowrap ${
                selectedPlatform === platform
                  ? 'bg-[#7C3AED] text-white shadow-sm'
                  : 'text-[#4A3D6B] dark:text-white/70 hover:bg-purple-50 dark:hover:bg-white/10'
              }`}
            >
              {platform}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 text-xs text-[#5B4D7A] dark:text-white/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A855F7]/60 hover:shadow-md">
          <Info className="w-4 h-4 text-[#7C3AED] dark:text-[#C084FC] shrink-0" />
          <span>
            Simulasi berbasis {model.userSampleCount} konten tersimpan & data
            historis demo (bukan koneksi API real-time platform).
          </span>
        </div>
      </div>
      </ScrollSection>

      {/* Hero Recommendation Strip */}
      <ScrollSection delay={0.06}>
      <section className="rounded-3xl bg-gradient-to-br from-[#2E1065]/92 via-[#1E103C]/92 to-[#0B0914]/95 backdrop-blur-xl text-white p-6 sm:p-7 border border-[#7C3AED]/45 shadow-xl shadow-purple-950/30 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.008] hover:border-[#C084FC]/70 hover:shadow-[0_22px_52px_rgba(124,58,237,0.38)]">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-2">
            <p className="text-xs font-semibold tracking-wide text-[#DDD6FE]">
              Your Best Posting Time · {selectedPlatform}
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight tabular-nums">
              <ScrollWords
                key={`hero-${selectedPlatform}`}
                text={model.bestWindow.replace('WIB', tzSuffix)}
                stagger={0.05}
              />
            </h2>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#C084FC]">
                <TrendingUp className="w-4 h-4" />
                Engagement Potential: {model.engagementLift}
              </span>
              <span className="text-white/30">|</span>
              <span className="inline-flex items-center gap-1.5 text-purple-100">
                <CalendarCheck2 className="w-4 h-4 text-[#DDD6FE]" />
                Hari Terbaik:{' '}
                <strong className="text-white">{model.bestDay}</strong>
              </span>
            </div>
          </div>

          <div className="flex lg:justify-end">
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
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-purple-50 text-[#5B21B6] text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_12px_28px_rgba(255,255,255,0.28)] shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Jadwalkan di Jam Terbaik
            </button>
          </div>
        </div>
      </section>
      </ScrollSection>

      {/* Hourly Activity & Daily Engagement Charts */}
      <ScrollStagger className="grid grid-cols-1 lg:grid-cols-2 gap-6" stagger={0.1}>
        {/* Hourly Audience Activity */}
        <ScrollItem>
        <section className={`${glassCard} p-5 sm:p-6`}>
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#140F24] dark:text-white">
              <ScrollWords
                key={`hourly-${selectedPlatform}`}
                text={`Aktivitas Audiens Berdasarkan Jam (${selectedPlatform})`}
                stagger={0.045}
              />
            </h3>
            <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
              Indeks audiens aktif (0–100) sepanjang hari dalam zona {tzSuffix}
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={model.hourlyActivity}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="optHourGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#C084FC" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(168, 85, 247, 0.16)"
                  vertical={false}
                />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 11, fill: '#9487B8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#9487B8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#120F1D',
                    border: '1px solid rgba(192, 132, 252, 0.25)',
                    borderRadius: '12px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [`${Number(v ?? 0)} / 100`, 'Skor Aktivitas']}
                />
                <Area
                  type="monotone"
                  dataKey="activity"
                  stroke="#A855F7"
                  strokeWidth={2.5}
                  fill="url(#optHourGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        </ScrollItem>

        {/* Daily Engagement Rate */}
        <ScrollItem>
        <section className={`${glassCard} p-5 sm:p-6`}>
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#140F24] dark:text-white">
              <ScrollWords
                key={`daily-${selectedPlatform}`}
                text={`Engagement Rate Berdasarkan Hari (${selectedPlatform})`}
                stagger={0.045}
              />
            </h3>
            <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
              Rata-rata interaksi per hari (Senin – Minggu)
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={model.dailyEngagement}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(168, 85, 247, 0.16)"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 12, fill: '#9487B8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#9487B8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#120F1D',
                    border: '1px solid rgba(192, 132, 252, 0.25)',
                    borderRadius: '12px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [`${Number(v ?? 0)}%`, 'Engagement Rate']}
                />
                <Bar dataKey="rate" radius={[8, 8, 0, 0]}>
                  {model.dailyEngagement.map((entry) => {
                    const maxRate = Math.max(
                      ...model.dailyEngagement.map((d) => d.rate)
                    );
                    return (
                      <Cell
                        key={entry.day}
                        fill={
                          entry.rate >= maxRate - 0.3 ? '#7C3AED' : '#C084FC'
                        }
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        </ScrollItem>
      </ScrollStagger>

      {/* Heatmap + Hourly Performance Comparison */}
      <ScrollStagger className="grid grid-cols-1 xl:grid-cols-3 gap-6" stagger={0.1}>
        {/* Heatmap */}
        <ScrollItem className="xl:col-span-2">
        <section className={`${glassCard} p-5 sm:p-6 h-full`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-bold text-[#140F24] dark:text-white">
                <ScrollWords
                  key={`heatmap-${selectedPlatform}`}
                  text={`Heatmap Performa Jam & Hari (${selectedPlatform})`}
                  stagger={0.045}
                />
              </h3>
              <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
                Klik sel heatmap mana saja untuk langsung menjadwalkan konten di
                slot tersebut.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-purple-50/70 dark:bg-white/[0.06] border border-purple-200 dark:border-white/15" />
                Rendah
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-purple-300 dark:bg-[#7C3AED]/45 border border-purple-400 dark:border-[#A855F7]/40" />
                Sedang
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#7C3AED]" />
                Tinggi
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[520px]">
              <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[11px] font-semibold text-[#5B4D7A] dark:text-white/60">
                <div className="text-left pl-1">Hari / Jam</div>
                {model.heatmap[0].slots.map((s) => (
                  <div key={s.slot} className="font-mono tabular-nums">
                    {s.slot}
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                {model.heatmap.map((row) => (
                  <div
                    key={row.day}
                    className="grid grid-cols-7 gap-2 items-center"
                  >
                    <div className="text-xs font-bold text-[#3C2F5C] dark:text-white/85 pl-1">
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
                        title={`${row.day} ${cell.slot} ${tzSuffix} — Skor ${cell.score}/100 (${cell.level === 'high' ? 'Tinggi' : cell.level === 'medium' ? 'Sedang' : 'Rendah'})`}
                        className={`relative h-10 rounded-xl border text-xs font-mono tabular-nums font-semibold transition-all duration-200 hover:scale-110 hover:-translate-y-0.5 hover:z-10 hover:shadow-[0_10px_22px_rgba(124,58,237,0.35)] ${heatmapCellStyle(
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
        <ScrollItem>
        <section className={`${glassCard} p-5 sm:p-6 h-full`}>
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#140F24] dark:text-white">
              <ScrollWords text="Perbandingan Jam Unggah" stagger={0.05} />
            </h3>
            <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
              Estimasi engagement berdasarkan segmen waktu
            </p>
          </div>

          <div className="space-y-3">
            {model.hourBuckets.map((bucket) => {
              const pct = Math.min(
                100,
                Math.round((bucket.avgEngagement / 8.0) * 100)
              );
              const isTop =
                bucket.avgEngagement ===
                Math.max(...model.hourBuckets.map((b) => b.avgEngagement));

              return (
                <div
                  key={bucket.window}
                  className="p-3 rounded-2xl border border-purple-200/70 dark:border-white/10 bg-purple-50/70 dark:bg-white/[0.04] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.02] hover:border-[#A855F7]/65 hover:shadow-lg"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#140F24] dark:text-white">
                      {bucket.label}
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums font-bold ${
                        isTop
                          ? 'text-[#7C3AED] dark:text-[#C084FC]'
                          : 'text-[#3C2F5C] dark:text-white/85'
                      }`}
                    >
                      {bucket.avgEngagement}% ER
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#5B4D7A] dark:text-white/60 mt-0.5 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="w-3 h-3" />
                      {bucket.window}
                    </span>
                    <span>Aktif: {bucket.audienceShare}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-purple-200/80 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isTop ? 'bg-[#7C3AED]' : 'bg-[#A855F7]'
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
