import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePostwise } from '../context/PostwiseContext';
import {
  ScrollItem,
  ScrollSection,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import type { AnalyticsRange, Platform } from '../types';
import {
  formatCompactNumber,
  formatDisplayDate,
  PLATFORM_META,
} from '../utils/formatters';

export function AnalyticsPage() {
  const { contents, kpis, openEditModal } = usePostwise();
  const [range, setRange] = useState<AnalyticsRange>('30d');
  const [platformFilter, setPlatformFilter] = useState<Platform | 'All'>('All');
  const [showChartIntro, setShowChartIntro] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowChartIntro(false);
    }, 750);
    return () => window.clearTimeout(timer);
  }, []);

  const publishedItems = useMemo(() => {
    return contents.filter((c) => {
      if (c.status !== 'Published') return false;
      if (platformFilter !== 'All' && c.platform !== platformFilter) {
        return false;
      }
      return true;
    });
  }, [contents, platformFilter]);

  const multiplier = range === '7d' ? 0.34 : range === '30d' ? 1 : 2.65;

  const summary = useMemo(() => {
    const baseReach = publishedItems.reduce((s, c) => s + c.metrics.reach, 0);
    const baseImpr = publishedItems.reduce(
      (s, c) => s + c.metrics.impressions,
      0
    );
    const baseLikes = publishedItems.reduce((s, c) => s + c.metrics.likes, 0);
    const baseComments = publishedItems.reduce(
      (s, c) => s + c.metrics.comments,
      0
    );
    const baseShares = publishedItems.reduce((s, c) => s + c.metrics.shares, 0);
    const baseSaves = publishedItems.reduce((s, c) => s + c.metrics.saves, 0);
    const avgEr =
      publishedItems.length > 0
        ? publishedItems.reduce((s, c) => s + c.metrics.engagementRate, 0) /
          publishedItems.length
        : 0;

    const followerBase =
      platformFilter === 'All'
        ? kpis.followerGrowth
        : Math.round(kpis.followerGrowth * 0.32);

    return {
      engagementRate: avgEr.toFixed(1),
      reach: Math.round(baseReach * multiplier),
      impressions: Math.round(baseImpr * multiplier),
      likes: Math.round(baseLikes * multiplier),
      comments: Math.round(baseComments * multiplier),
      shares: Math.round(baseShares * multiplier),
      saves: Math.round(baseSaves * multiplier),
      followerGrowth: Math.round(followerBase * multiplier),
    };
  }, [publishedItems, multiplier, kpis.followerGrowth, platformFilter]);

  const trendSeries = useMemo(() => {
    if (range === '7d') {
      return [
        { period: '18 Nov', reach: 14200, impressions: 18900, followers: 180 },
        { period: '19 Nov', reach: 16800, impressions: 22100, followers: 215 },
        { period: '20 Nov', reach: 13400, impressions: 17600, followers: 160 },
        { period: '21 Nov', reach: 19200, impressions: 25400, followers: 245 },
        { period: '22 Nov', reach: 15900, impressions: 21200, followers: 190 },
        { period: '23 Nov', reach: 17400, impressions: 23000, followers: 210 },
        { period: '24 Nov', reach: 18800, impressions: 24900, followers: 240 },
      ];
    }
    if (range === '90d') {
      return [
        { period: 'Sep W1', reach: 82000, impressions: 108000, followers: 980 },
        { period: 'Sep W3', reach: 94000, impressions: 124000, followers: 1120 },
        { period: 'Okt W1', reach: 112000, impressions: 149000, followers: 1340 },
        { period: 'Okt W3', reach: 128000, impressions: 171000, followers: 1480 },
        { period: 'Nov W1', reach: 144000, impressions: 191000, followers: 1690 },
        { period: 'Nov W3', reach: 168000, impressions: 222000, followers: 1920 },
      ];
    }
    return [
      { period: '28 Okt', reach: 34200, impressions: 45100, followers: 420 },
      { period: '03 Nov', reach: 42800, impressions: 56400, followers: 510 },
      { period: '09 Nov', reach: 48600, impressions: 64200, followers: 590 },
      { period: '14 Nov', reach: 51900, impressions: 68800, followers: 630 },
      { period: '19 Nov', reach: 54700, impressions: 72100, followers: 670 },
      { period: '24 Nov', reach: 59800, impressions: 78900, followers: 720 },
    ];
  }, [range]);

  const topContent = useMemo(() => {
    return [...publishedItems]
      .sort((a, b) => b.metrics.engagementRate - a.metrics.engagementRate)
      .slice(0, 6);
  }, [publishedItems]);

  const metricsGrid = [
    { label: 'Engagement Rate', value: `${summary.engagementRate}%` },
    { label: 'Reach', value: formatCompactNumber(summary.reach) },
    { label: 'Impressions', value: formatCompactNumber(summary.impressions) },
    { label: 'Likes', value: formatCompactNumber(summary.likes) },
    { label: 'Comments', value: formatCompactNumber(summary.comments) },
    { label: 'Shares', value: formatCompactNumber(summary.shares) },
    { label: 'Saves', value: formatCompactNumber(summary.saves) },
    {
      label: 'Follower Growth',
      value: `+${formatCompactNumber(summary.followerGrowth)}`,
    },
  ];

  const glassCard =
    'rounded-3xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.012] hover:border-[#A855F7]/65 dark:hover:border-[#C084FC]/50 hover:shadow-[0_18px_42px_-8px_rgba(124,58,237,0.24)] dark:hover:shadow-[0_20px_48px_-8px_rgba(168,85,247,0.28)]';

  const introBars = [34, 52, 44, 70, 62, 88];

  return (
    <AnimatePresence mode="wait">
      {showChartIntro ? (
        <motion.div
          key="analytics-chart-intro"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`min-h-[440px] ${glassCard} flex flex-col items-center justify-center p-8`}
        >
          <div className="relative w-64 h-36 rounded-2xl bg-purple-50/70 dark:bg-white/[0.04] border border-purple-200/70 dark:border-white/10 p-4 flex flex-col justify-end overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-t from-[#7C3AED]/15 via-transparent to-transparent pointer-events-none" />

            {/* Animated Bars */}
            <div className="relative z-10 flex items-end justify-between gap-2.5 h-24 px-1">
              {introBars.map((heightPct, idx) => (
                <motion.div
                  key={idx}
                  initial={{ scaleY: 0.15, opacity: 0.4 }}
                  animate={{
                    scaleY: [0.2, heightPct / 100, (heightPct - 14) / 100, heightPct / 100],
                    opacity: 1,
                  }}
                  transition={{
                    duration: 0.7,
                    delay: idx * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ originY: 1 }}
                  className={`flex-1 h-full rounded-t-lg ${
                    idx >= 4
                      ? 'bg-gradient-to-t from-[#7C3AED] to-[#C084FC]'
                      : 'bg-gradient-to-t from-[#7C3AED]/65 to-[#A855F7]/85'
                  }`}
                />
              ))}
            </div>

            {/* Animated Drawing Trend Line Overlay */}
            <svg
              viewBox="0 0 220 96"
              className="absolute inset-x-4 bottom-4 w-[calc(100%-2rem)] h-24 overflow-visible pointer-events-none z-20"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <motion.path
                d="M 8 68 L 48 48 L 88 56 L 128 30 L 168 38 L 210 10"
                fill="none"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-[#5B21B6] dark:stroke-[#DDD6FE]"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.circle
                cx="210"
                cy="10"
                r="4.5"
                fill="#C084FC"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.3, 1], opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.25 }}
              />
            </svg>
          </div>

          <p className="mt-5 text-sm font-semibold tracking-wide text-[#140F24] dark:text-white">
            Memuat Analitik Performa...
          </p>
          <p className="mt-1 text-xs text-[#5B4D7A] dark:text-white/55">
            Menghitung jangkauan, interaksi, dan pertumbuhan audiens
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="analytics-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
      {/* Filter Header */}
      <div
        className={`${glassCard} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4`}
      >
        <div>
          <h2 className="text-lg font-bold text-[#140F24] dark:text-white">
            <ScrollWords text="Analytics Performa Konten" />
          </h2>
          <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
            Pantau efektivitas jangkauan, interaksi audiens, dan pertumbuhan
            kanal Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={platformFilter}
            onChange={(e) =>
              setPlatformFilter(e.target.value as Platform | 'All')
            }
            aria-label="Filter platform analitik"
            className="rounded-xl border border-purple-200/80 dark:border-white/15 bg-white/80 dark:bg-[#0B0914]/80 px-3 py-2 text-xs font-medium text-[#140F24] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40"
          >
            <option value="All">Semua Platform</option>
            <option value="Instagram">Instagram</option>
            <option value="TikTok">TikTok</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Facebook">Facebook</option>
          </select>

          <div className="inline-flex p-1 rounded-xl bg-purple-100/70 dark:bg-white/[0.05] border border-purple-200/70 dark:border-white/10">
            {(
              [
                { id: '7d', label: '7 Days' },
                { id: '30d', label: '30 Days' },
                { id: '90d', label: '90 Days' },
              ] as Array<{ id: AnalyticsRange; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 hover:scale-105 whitespace-nowrap ${
                  range === opt.id
                    ? 'bg-[#7C3AED] text-white shadow-sm'
                    : 'text-[#5B4D7A] dark:text-white/65 hover:text-[#140F24] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 8 Metrics Summary */}
      <ScrollStagger
        className="grid grid-cols-2 sm:grid-cols-4 gap-4"
        stagger={0.055}
      >
        {metricsGrid.map((m) => (
          <ScrollItem key={m.label}>
            <div className={`${glassCard} p-4 h-full`}>
              <p className="text-xs font-medium text-[#5B4D7A] dark:text-white/60">
                {m.label}
              </p>
              <p className="mt-1.5 text-2xl font-extrabold font-display tabular-nums text-[#140F24] dark:text-white">
                {m.value}
              </p>
            </div>
          </ScrollItem>
        ))}
      </ScrollStagger>

      {/* Charts */}
      <ScrollStagger
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        stagger={0.1}
      >
        <ScrollItem>
          <section className={`${glassCard} p-5 sm:p-6 h-full`}>
            <h3 className="text-base font-bold text-[#140F24] dark:text-white mb-1">
              <ScrollWords text="Performa Reach & Impressions" />
            </h3>
          <p className="text-xs text-[#5B4D7A] dark:text-white/60 mb-4">
            Perbandingan jangkauan unik terhadap total tayangan
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={trendSeries}
                margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(168, 85, 247, 0.16)"
                  vertical={false}
                />
                <XAxis
                  dataKey="period"
                  tick={{ fontSize: 11, fill: '#9487B8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `${Math.round(v / 1000)}K`}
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
                  formatter={(v, name) => [
                    formatCompactNumber(Number(v ?? 0)),
                    name === 'reach' ? 'Reach' : 'Impressions',
                  ]}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                />
                <Bar
                  dataKey="reach"
                  name="Reach"
                  fill="#7C3AED"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="impressions"
                  name="Impressions"
                  fill="#C084FC"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          </section>
        </ScrollItem>

        <ScrollItem>
          <section className={`${glassCard} p-5 sm:p-6 h-full`}>
            <h3 className="text-base font-bold text-[#140F24] dark:text-white mb-1">
              <ScrollWords text="Pertumbuhan Pengikut (Follower Growth)" />
            </h3>
          <p className="text-xs text-[#5B4D7A] dark:text-white/60 mb-4">
            Penambahan pengikut bersih sepanjang periode terpilih
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={trendSeries}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="fgGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A855F7" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(168, 85, 247, 0.16)"
                  vertical={false}
                />
                <XAxis
                  dataKey="period"
                  tick={{ fontSize: 11, fill: '#9487B8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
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
                  formatter={(v) => [`+${Number(v ?? 0)}`, 'Pengikut Baru']}
                />
                <Area
                  type="monotone"
                  dataKey="followers"
                  stroke="#C084FC"
                  strokeWidth={2.5}
                  fill="url(#fgGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          </section>
        </ScrollItem>
      </ScrollStagger>

      {/* Top Performing Content List */}
      <ScrollSection>
        <section className={`${glassCard} overflow-hidden`}>
          <div className="px-6 py-4 border-b border-purple-100 dark:border-white/10">
            <h3 className="text-base font-bold text-[#140F24] dark:text-white">
              <ScrollWords text="Konten dengan Performa Terbaik" />
            </h3>
          <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
            Diurutkan berdasarkan Engagement Rate tertinggi
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-purple-100 dark:border-white/10 text-[11px] font-semibold text-[#5B4D7A] dark:text-white/55 bg-purple-50/70 dark:bg-white/[0.04]">
                <th className="py-3 px-6">Konten</th>
                <th className="py-3 px-4">Platform</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4 text-right">Reach</th>
                <th className="py-3 px-4 text-right">Saves</th>
                <th className="py-3 px-4 text-right">Shares</th>
                <th className="py-3 px-6 text-right">Engagement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-100 dark:divide-white/10 text-sm">
              {topContent.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-xs text-[#5B4D7A] dark:text-white/60"
                  >
                    Belum ada konten berstatus Published untuk filter ini.
                  </td>
                </tr>
              ) : (
                topContent.map((item) => {
                  const pMeta = PLATFORM_META[item.platform];
                  return (
                    <tr
                      key={item.id}
                      onClick={() => openEditModal(item)}
                      className="hover:bg-purple-50/85 dark:hover:bg-white/[0.08] cursor-pointer transition-all duration-200"
                    >
                      <td className="py-3.5 px-6 max-w-sm">
                        <div className="font-semibold text-[#140F24] dark:text-white truncate">
                          {item.title}
                        </div>
                        <div className="text-xs text-[#7B6D9E] dark:text-white/50 mt-0.5">
                          {item.category} · {item.format}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span className={pMeta.text}>{item.platform}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#5B4D7A] dark:text-white/65">
                        {formatDisplayDate(item.date)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold">
                        {formatCompactNumber(item.metrics.reach)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">
                        {item.metrics.saves.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">
                        {item.metrics.shares.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums text-xs font-bold text-[#7C3AED] dark:text-[#C084FC]">
                        {item.metrics.engagementRate.toFixed(1)}%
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
        </motion.div>
      )}
    </AnimatePresence>
  );
}
