import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Clock3,
  KanbanSquare,
  Play,
  ArrowLeft,
  ArrowRight,
  Smartphone,
  X,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import { useRouteHistory } from '../hooks/useRouteHistory';
import {
  ScrollItem,
  ScrollSection,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import { formatCompactNumber, getTimezoneSuffix } from '../utils/formatters';

export function LandingPage() {
  const navigate = useNavigate();
  const { contents, kpis, settings } = usePostwise();
  const { canGoBack, canGoForward, goBack, goForward } = useRouteHistory();
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const welcomeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (welcomeTimerRef.current !== null) {
        window.clearTimeout(welcomeTimerRef.current);
      }
    };
  }, []);

  const handleStartNow = () => {
    if (welcomeOpen) return;
    setWelcomeOpen(true);
    welcomeTimerRef.current = window.setTimeout(() => {
      navigate('/dashboard');
    }, 950);
  };

  const tzSuffix = getTimezoneSuffix(settings.timezone);
  const nextScheduled =
    contents.find((c) => c.status === 'Scheduled') || contents[0];

  const features = [
    {
      title: 'SMART SCHEDULER',
      description:
        'Rencanakan dan jadwalkan publikasi Instagram, TikTok, LinkedIn, dan Facebook dalam kalender harian, mingguan, serta bulanan.',
      icon: Smartphone,
      to: '/calendar',
    },
    {
      title: 'OPTIMAL POSTING TIME',
      description:
        'Analisis jam aktif audiens dan heatmap interaksi untuk menentukan waktu unggah terbaik dengan potensi engagement tertinggi.',
      icon: Clock3,
      to: '/optimal-time',
    },
    {
      title: 'CONTENT PLANNER',
      description:
        'Kelola ide hingga siap tayang dalam papan Kanban interaktif dan pantau metrik performa audiens secara terukur.',
      icon: KanbanSquare,
      to: '/planner',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#07060B] text-white">
      {/* Hero Section (Deep Black & Purple with Translucent Glass Elements) */}
      <section className="relative overflow-x-clip bg-gradient-to-br from-[#07060B] via-[#1B1033] to-[#4C1D95] text-white">
        {/* Atmospheric Translucent Purple Bokeh Layers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-24 -left-20 w-[440px] h-[440px] rounded-full bg-[#A855F7]/25 blur-3xl" />
          <div className="absolute top-12 left-1/3 w-[360px] h-[360px] rounded-full bg-[#7C3AED]/30 blur-3xl" />
          <div className="absolute -bottom-24 right-10 w-[480px] h-[480px] rounded-full bg-[#07060B]/70 blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07060B]/75 via-[#1A1030]/45 to-[#07060B]/65" />
        </div>

        {/* Floating Glassy Top Bar */}
        <header className="sticky top-3 sm:top-4 z-40 px-4 sm:px-6 pt-4 pointer-events-none">
          <div className="pointer-events-auto max-w-6xl mx-auto rounded-3xl border border-white/15 bg-[#120F1D]/60 backdrop-blur-2xl shadow-[0_14px_40px_rgba(0,0,0,0.5)] px-4 sm:px-6 py-3 flex items-center justify-between gap-6 transition-all duration-300 hover:border-[#C084FC]/40 hover:shadow-[0_18px_48px_rgba(124,58,237,0.28)]">
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5" role="group" aria-label="Navigasi riwayat halaman">
              <button
                type="button"
                onClick={goBack}
                disabled={!canGoBack}
                title="Kembali"
                aria-label="Kembali ke halaman sebelumnya"
                className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-200 ${
                  canGoBack
                    ? 'border-white/25 bg-white/10 text-white hover:bg-[#7C3AED] hover:border-[#7C3AED] hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_20px_rgba(124,58,237,0.45)] active:scale-95'
                    : 'border-white/10 bg-white/[0.04] text-white/25 cursor-not-allowed'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={goForward}
                disabled={!canGoForward}
                title="Maju"
                aria-label="Maju ke halaman berikutnya"
                className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-200 ${
                  canGoForward
                    ? 'border-white/25 bg-white/10 text-white hover:bg-[#7C3AED] hover:border-[#7C3AED] hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_20px_rgba(124,58,237,0.45)] active:scale-95'
                    : 'border-white/10 bg-white/[0.04] text-white/25 cursor-not-allowed'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <Link
              to="/"
              className="flex items-center gap-3 whitespace-nowrap shrink-0 group transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.03]"
            >
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-sm transition-shadow duration-200 group-hover:shadow-[0_0_22px_rgba(192,132,252,0.5)]">
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 text-[#C084FC]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 17L17 5" />
                  <path d="M9 5h8v8" />
                  <circle cx="6.5" cy="17.5" r="2" fill="currentColor" />
                </svg>
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-white group-hover:text-[#E9D5FF] transition-colors">
                POSTWISE
              </span>
            </Link>
          </div>

          <nav
            className="hidden md:flex items-center gap-5 text-sm font-medium text-white/85"
            aria-label="Navigasi landing"
          >
            <Link
              to="/dashboard"
              className="px-2.5 py-1 rounded-lg hover:bg-white/10 hover:text-[#E9D5FF] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
            >
              Dashboard
            </Link>
            <Link
              to="/calendar"
              className="px-2.5 py-1 rounded-lg hover:bg-white/10 hover:text-[#E9D5FF] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
            >
              Calendar
            </Link>
            <Link
              to="/planner"
              className="px-2.5 py-1 rounded-lg hover:bg-white/10 hover:text-[#E9D5FF] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
            >
              Planner
            </Link>
            <Link
              to="/optimal-time"
              className="px-2.5 py-1 rounded-lg hover:bg-white/10 hover:text-[#E9D5FF] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
            >
              Optimal Time
            </Link>
            <Link
              to="/analytics"
              className="px-2.5 py-1 rounded-lg hover:bg-white/10 hover:text-[#E9D5FF] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
            >
              Analytics
            </Link>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs sm:text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_10px_26px_rgba(124,58,237,0.5)] shadow-sm whitespace-nowrap shrink-0"
            >
              Buka Dashboard
            </button>
          </div>
          </div>
        </header>

        {/* Split Hero Body */}
        <div className="relative z-10 max-w-6xl mx-auto px-6 pt-8 pb-16 lg:pt-12 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <ScrollStagger className="lg:col-span-7 space-y-5" stagger={0.1}>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white text-balance max-w-xl">
              <ScrollWords
                text="Smart Content Scheduler untuk Tim Kreatif & PR"
                stagger={0.055}
              />
            </h1>

            <ScrollItem>
              <p className="text-sm sm:text-base text-white/80 max-w-lg leading-relaxed">
                Plan. Post. Grow. Kelola kalender konten lintas platform,
                susun ide di papan Kanban, temukan jam posting paling efektif,
                dan pantau performa audiens dalam satu ruang kerja modern.
              </p>
            </ScrollItem>

            <ScrollItem>
              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={handleStartNow}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_14px_32px_rgba(124,58,237,0.5)] shadow-lg shadow-purple-950/50 whitespace-nowrap"
                >
                  Mulai Sekarang
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setDemoModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 hover:border-[#C084FC]/60 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_12px_28px_rgba(168,85,247,0.28)] whitespace-nowrap"
                >
                  <Play className="w-4 h-4 text-[#C084FC] fill-[#C084FC]" />
                  Lihat Tur Fitur
                </button>
              </div>
            </ScrollItem>
          </ScrollStagger>

          {/* Right Showcase: Translucent Obsidian-Glass Smartphone Mockup */}
          <ScrollSection
            delay={0.18}
            className="lg:col-span-5 flex justify-center lg:justify-end"
          >
            <div className="relative transform -rotate-3 hover:rotate-0 hover:-translate-y-1.5 hover:scale-[1.03] transition-all duration-300">
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-[44px] bg-[#7C3AED]/35 blur-2xl"
              />

              <div className="relative w-[278px] sm:w-[294px] rounded-[38px] bg-white/12 backdrop-blur-2xl border border-white/25 p-3 shadow-2xl">
                <div className="flex flex-col items-center gap-1.5 pt-1 pb-2.5">
                  <div className="w-2 h-2 rounded-full bg-white/35" />
                  <div className="w-12 h-1.5 rounded-full bg-white/30" />
                </div>

                <div className="rounded-2xl overflow-hidden bg-[#0E0B18]/90 backdrop-blur-xl border border-white/15 text-white">
                  <div className="px-4 py-3 bg-gradient-to-r from-[#6D28D9] to-[#9333EA] text-white flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-bold tracking-wide">
                        POSTWISE
                      </div>
                      <div className="text-[10px] text-purple-100">
                        Halo, {settings.name}!
                      </div>
                    </div>
                    <span className="text-[10px] font-mono tabular-nums font-bold bg-black/25 px-2 py-0.5 rounded">
                      Nov 2026
                    </span>
                  </div>

                  <div className="p-3.5 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10">
                        <div className="text-[10px] text-white/60">
                          Total Reach
                        </div>
                        <div className="text-base font-extrabold font-display tabular-nums text-[#C084FC]">
                          {formatCompactNumber(kpis.totalReach)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10">
                        <div className="text-[10px] text-white/60">
                          Avg Engagement
                        </div>
                        <div className="text-base font-extrabold font-display tabular-nums text-white">
                          {kpis.avgEngagement.toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#7C3AED]/20 border border-[#A855F7]/35">
                      <div className="text-[10px] font-semibold text-purple-200">
                        Your Best Posting Time
                      </div>
                      <div className="text-sm font-extrabold font-mono tabular-nums text-white mt-0.5">
                        18.00 – 20.00 {tzSuffix}
                      </div>
                      <div className="text-[11px] font-bold text-[#C084FC] mt-0.5">
                        Engagement Potential +42%
                      </div>
                    </div>

                    {nextScheduled && (
                      <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10">
                        <div className="flex items-center justify-between text-[10px] text-white/55 font-mono tabular-nums">
                          <span>{nextScheduled.platform}</span>
                          <span>
                            {nextScheduled.date} · {nextScheduled.time}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white mt-1 line-clamp-2">
                          {nextScheduled.title}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate('/calendar')}
                      className="w-full py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold transition-colors"
                    >
                      Buka Content Calendar
                    </button>
                  </div>
                </div>

                <div className="pt-3 pb-1 flex justify-center">
                  <div className="w-9 h-9 rounded-full border border-white/25 bg-white/10" />
                </div>
              </div>
            </div>
          </ScrollSection>
        </div>
      </section>

      {/* Lower 3-Column Feature Band */}
      <section className="flex-1 bg-[#0D0B14]/90 backdrop-blur-lg border-t border-white/10 text-white py-14 sm:py-16 px-6">
        <ScrollStagger
          className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10"
          stagger={0.12}
        >
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <ScrollItem key={feat.title}>
                <button
                  type="button"
                  onClick={() => navigate(feat.to)}
                  className="w-full group text-center flex flex-col items-center p-5 rounded-3xl border border-transparent hover:border-[#A855F7]/35 hover:bg-white/[0.04] hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-[0_18px_40px_rgba(124,58,237,0.22)] transition-all duration-300 focus:outline-none"
                >
                  <div className="w-20 h-20 rounded-full border border-white/35 bg-white/[0.04] backdrop-blur-md group-hover:border-[#C084FC] group-hover:bg-[#7C3AED]/30 group-hover:scale-110 group-hover:shadow-[0_0_32px_rgba(168,85,247,0.5)] flex items-center justify-center transition-all duration-300">
                    <Icon
                      className="w-8 h-8 text-white/90 group-hover:text-[#E9D5FF] transition-colors"
                      strokeWidth={1.5}
                    />
                  </div>
                  <h2 className="mt-5 font-display text-sm font-bold tracking-wider text-white group-hover:text-[#C084FC] transition-colors">
                    <ScrollWords
                      text={feat.title}
                      delay={idx * 0.08}
                      stagger={0.05}
                    />
                  </h2>
                  <p className="mt-2.5 text-xs sm:text-sm text-white/70 max-w-xs leading-relaxed">
                    {feat.description}
                  </p>
                </button>
              </ScrollItem>
            );
          })}
        </ScrollStagger>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-[#07060B] border-t border-white/10 text-white/70 px-6 py-5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="font-medium text-white/85">
            POSTWISE — Plan. Post. Grow.
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/dashboard" className="hover:text-[#C084FC]">
              Dashboard
            </Link>
            <Link to="/calendar" className="hover:text-[#C084FC]">
              Content Calendar
            </Link>
            <Link to="/planner" className="hover:text-[#C084FC]">
              Content Planner
            </Link>
            <Link to="/optimal-time" className="hover:text-[#C084FC]">
              Optimal Posting Time
            </Link>
            <Link to="/analytics" className="hover:text-[#C084FC]">
              Analytics
            </Link>
            <Link to="/settings" className="hover:text-[#C084FC]">
              Settings
            </Link>
          </div>
        </div>
      </footer>

      {/* Interactive Feature Tour Modal */}
      {demoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-modal-title"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[#120F1D]/92 backdrop-blur-2xl border border-white/15 shadow-2xl overflow-hidden text-white">
            <div className="px-6 py-4 bg-gradient-to-r from-[#6D28D9] to-[#9333EA] text-white flex items-center justify-between">
              <div>
                <h2 id="tour-modal-title" className="text-base font-bold">
                  Tur Singkat Workspace POSTWISE
                </h2>
                <p className="text-xs text-purple-100 mt-0.5">
                  Pilih modul di bawah untuk langsung mencoba fitur interaktif.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
                aria-label="Tutup tur"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-3">
              {[
                {
                  title: 'Dashboard & Ringkasan KPI',
                  desc: `${kpis.totalPublished} konten terpublikasi, rata-rata engagement ${kpis.avgEngagement.toFixed(1)}%, dan total jangkauan ${formatCompactNumber(kpis.totalReach)}.`,
                  icon: CheckCircle2,
                  to: '/dashboard',
                },
                {
                  title: 'Content Calendar (Daily, Weekly, Monthly)',
                  desc: 'Buat, edit, dan kelola status Draft, Scheduled, Published, serta Needs Revision.',
                  icon: CalendarDays,
                  to: '/calendar',
                },
                {
                  title: 'Optimal Posting Time & Heatmap',
                  desc: 'Temukan jam prime-time 18.00 – 20.00 dan klik heatmap untuk langsung menjadwalkan konten.',
                  icon: Clock3,
                  to: '/optimal-time',
                },
                {
                  title: 'Analytics & Performance Report',
                  desc: 'Visualisasi Recharts 7/30/90 hari serta daftar konten dengan performa tertinggi.',
                  icon: BarChart3,
                  to: '/analytics',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setDemoModalOpen(false);
                      navigate(item.to);
                    }}
                    className="w-full text-left p-3.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/10 flex items-start gap-3 transition-colors"
                  >
                    <div className="p-2 rounded-lg bg-[#7C3AED]/25 text-[#C084FC] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{item.title}</div>
                      <p className="text-xs text-white/70 mt-0.5 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#C084FC] shrink-0 mt-1" />
                  </button>
                );
              })}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDemoModalOpen(false);
                    navigate('/planner');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/15 bg-white/[0.05] text-xs font-semibold hover:bg-white/10"
                >
                  <KanbanSquare className="w-3.5 h-3.5 text-[#C084FC]" />
                  Buka Content Planner
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoModalOpen(false);
                    navigate('/dashboard');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold"
                >
                  Masuk ke Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Welcome Transition Overlay on "Mulai Sekarang" */}
      <AnimatePresence>
        {welcomeOpen && (
          <motion.div
            key="landing-welcome-transition"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07060B]/92 backdrop-blur-2xl overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1.15, opacity: 1 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="w-[460px] h-[460px] rounded-full bg-gradient-to-tr from-[#7C3AED]/35 via-[#A855F7]/25 to-transparent blur-3xl"
              />
            </div>

            <div className="relative z-10 flex flex-col items-center text-center px-6">
              <motion.div
                initial={{ scale: 0.7, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#A855F7] via-[#7C3AED] to-[#4C1D95] flex items-center justify-center shadow-xl shadow-purple-950/60 border border-white/20 mb-6"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 17L17 5" />
                  <path d="M9 5h8v8" />
                  <circle cx="6.5" cy="17.5" r="2" fill="currentColor" />
                </svg>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 18, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  delay: 0.1,
                  duration: 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-white via-[#E9D5FF] to-[#C084FC] bg-clip-text text-transparent"
              >
                Welcome
              </motion.h2>

              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: 0.25, duration: 0.45, ease: 'easeOut' }}
                className="mt-4 h-0.5 w-36 rounded-full bg-gradient-to-r from-transparent via-[#A855F7] to-transparent"
              />

              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.32, duration: 0.35 }}
                className="mt-4 text-xs sm:text-sm font-medium text-white/75 tracking-wide"
              >
                Halo, {settings.name} · Memasuki Workspace POSTWISE
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
