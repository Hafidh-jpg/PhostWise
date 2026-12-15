import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Clock3,
  Globe,
  KanbanSquare,
  Play,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Smartphone,
  X,
  CheckCircle2,
  Film,
  LogIn,
  LogOut,
  Mail,
  Users,
  Copy,
  Check,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePostwise } from '../context/PostwiseContext';
import { useRouteHistory } from '../hooks/useRouteHistory';
import { fmt, LANGUAGE_OPTIONS } from '../i18n/translations';
import {
  ScrollItem,
  ScrollSection,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import { getTimezoneSuffix } from '../utils/formatters';
import { PostwiseLogo } from '../components/PostwiseLogo';

const CONTACT_EMAIL = 'postwise6@gmail.com';
const CONTACT_MEMBERS = [
  'Dony Kusuma',
  'Farras Aulia Ramadhan',
  'Hafidh Iman Kurnia',
  'Mia Ramadhani',
  'Mohammad Ziddan Sutofa',
  'Pandu Prastio',
];

export function LandingPage() {
  const navigate = useNavigate();
  const { user, openAuthModal, signOutUser } = useAuth();
  const { contents, kpis, settings, updateSettings, t } = usePostwise();
  const { canGoBack, canGoForward, goBack, goForward } = useRouteHistory();
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const welcomeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (welcomeTimerRef.current !== null) {
        window.clearTimeout(welcomeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!contactModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContactModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contactModalOpen]);

  const handleCopyContactEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permissions are restricted
    }
  };

  const handleStartNow = () => {
    if (welcomeOpen) return;
    setWelcomeOpen(true);
    welcomeTimerRef.current = window.setTimeout(() => {
      if (user) {
        navigate('/dashboard');
      } else {
        navigate('/login?mode=register');
      }
    }, 650);
  };

  const tzSuffix = getTimezoneSuffix(settings.timezone);
  const nextScheduled =
    contents.find((c) => c.status === 'Scheduled') || contents[0];

  const features = [
    {
      title: t.landing.features[0].title,
      description: t.landing.features[0].desc,
      icon: Smartphone,
      to: '/dashboard',
    },
    {
      title: t.landing.features[1].title,
      description: t.landing.features[1].desc,
      icon: Clock3,
      to: '/optimal-time',
    },
    {
      title: t.landing.features[2].title,
      description: t.landing.features[2].desc,
      icon: KanbanSquare,
      to: '/planner',
    },
    {
      title: t.landing.features[3].title,
      description: t.landing.features[3].desc,
      icon: Sparkles,
      to: '/ai-assistant',
    },
    {
      title: t.landing.features[4].title,
      description: t.landing.features[4].desc,
      icon: Film,
      to: '/gallery',
    },
  ];

  const tourIcons = [
    CheckCircle2,
    CalendarDays,
    KanbanSquare,
    Sparkles,
    Film,
  ];
  const tourRoutes = [
    '/dashboard',
    '/dashboard',
    '/planner',
    '/ai-assistant',
    '/gallery',
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F0F4F8] dark:bg-[#141A24] text-[#1A202C] dark:text-[#F0F4F8]">
      {/* Hero Section (60% Soft Ice Blue Canvas + 30% Classic Slate Blue Structure + 10% Muted Gold Accent) */}
      <section className="relative overflow-x-clip bg-gradient-to-br from-[#F0F4F8] via-[#E6EEF6] to-[#DCE7F3] dark:from-[#141A24] dark:via-[#1A202C] dark:to-[#1E3A5F] text-[#1A202C] dark:text-[#F0F4F8]">
        {/* Atmospheric Slate Blue & Soft Gold Bokeh Layers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-24 -left-20 w-[440px] h-[440px] rounded-full bg-[#2C5282]/14 dark:bg-[#2C5282]/35 blur-3xl" />
          <div className="absolute top-12 left-1/3 w-[360px] h-[360px] rounded-full bg-[#D69E2E]/12 dark:bg-[#D69E2E]/14 blur-3xl" />
          <div className="absolute -bottom-24 right-10 w-[480px] h-[480px] rounded-full bg-[#2C5282]/12 dark:bg-[#1A202C]/70 blur-3xl" />
        </div>

        {/* Floating Glassy Top Bar */}
        <header className="sticky top-3 sm:top-4 z-40 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
          <div className="pointer-events-auto max-w-6xl mx-auto rounded-3xl border border-[#2C5282]/18 dark:border-white/15 bg-white/75 dark:bg-[#1A202C]/78 backdrop-blur-2xl shadow-[0_14px_40px_rgba(44,82,130,0.12)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.5)] px-3.5 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-300 hover:border-[#2C5282]/45 dark:hover:border-[#D69E2E]/45 hover:shadow-[0_18px_48px_rgba(44,82,130,0.2)]">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
              <div
                className="hidden sm:flex items-center gap-1.5"
                role="group"
                aria-label="History navigation"
              >
                <button
                  type="button"
                  onClick={goBack}
                  disabled={!canGoBack}
                  title={t.nav.back}
                  aria-label={t.nav.backAria}
                  className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-200 ${
                    canGoBack
                      ? 'border-[#2C5282]/22 dark:border-white/25 bg-[#F0F4F8]/80 dark:bg-white/10 text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#2C5282] hover:border-[#2C5282] hover:text-white hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_20px_rgba(44,82,130,0.35)] active:scale-95'
                      : 'border-[#2C5282]/10 dark:border-white/10 bg-[#F0F4F8]/40 dark:bg-white/[0.04] text-[#64748B]/40 dark:text-white/25 cursor-not-allowed'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={goForward}
                  disabled={!canGoForward}
                  title={t.nav.forward}
                  aria-label={t.nav.forwardAria}
                  className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-200 ${
                    canGoForward
                      ? 'border-[#2C5282]/22 dark:border-white/25 bg-[#F0F4F8]/80 dark:bg-white/10 text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#2C5282] hover:border-[#2C5282] hover:text-white hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_20px_rgba(44,82,130,0.35)] active:scale-95'
                      : 'border-[#2C5282]/10 dark:border-white/10 bg-[#F0F4F8]/40 dark:bg-white/[0.04] text-[#64748B]/40 dark:text-white/25 cursor-not-allowed'
                  }`}
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <Link
                to="/"
                aria-label="POSTWISE"
                className="flex items-center whitespace-nowrap shrink-0 group transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.02] px-1 py-1"
              >
                <PostwiseLogo className="h-[22px] sm:h-[26px] w-auto transition-[filter] duration-200 group-hover:drop-shadow-[0_4px_12px_rgba(44,82,130,0.28)] dark:group-hover:drop-shadow-[0_4px_14px_rgba(246,196,83,0.35)]" />
              </Link>
            </div>

            <nav
              className="hidden xl:flex items-center gap-2.5 2xl:gap-4 text-xs 2xl:text-sm font-medium text-[#2D3748] dark:text-[#F0F4F8]/85"
              aria-label="Landing navigation"
            >
              <Link
                to="/dashboard"
                className="px-2.5 py-1 rounded-lg hover:bg-[#2C5282]/10 dark:hover:bg-white/10 hover:text-[#2C5282] dark:hover:text-[#F6C453] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
              >
                {t.nav.dashboard}
              </Link>
              <Link
                to="/planner"
                className="px-2.5 py-1 rounded-lg hover:bg-[#2C5282]/10 dark:hover:bg-white/10 hover:text-[#2C5282] dark:hover:text-[#F6C453] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
              >
                {t.nav.planner}
              </Link>
              <Link
                to="/optimal-time"
                className="px-2.5 py-1 rounded-lg hover:bg-[#2C5282]/10 dark:hover:bg-white/10 hover:text-[#2C5282] dark:hover:text-[#F6C453] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
              >
                {t.nav.optimalTime}
              </Link>
              <Link
                to="/ai-assistant"
                className="px-2.5 py-1 rounded-lg hover:bg-[#2C5282]/10 dark:hover:bg-white/10 hover:text-[#2C5282] dark:hover:text-[#F6C453] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
              >
                {t.nav.aiAssistant}
              </Link>
              <Link
                to="/gallery"
                className="px-2.5 py-1 rounded-lg hover:bg-[#2C5282]/10 dark:hover:bg-white/10 hover:text-[#2C5282] dark:hover:text-[#F6C453] hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 whitespace-nowrap shrink-0"
              >
                {t.nav.gallery}
              </Link>
            </nav>

            <div className="flex flex-nowrap items-center justify-end gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setContactModalOpen(true)}
                title={t.landing.contactPersonBtn}
                aria-label={t.landing.contactPersonBtn}
                className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[#2C5282]/20 dark:border-white/15 bg-white/85 dark:bg-white/[0.08] hover:bg-[#2C5282]/10 dark:hover:bg-white/15 hover:border-[#D69E2E]/65 text-[#2C5282] dark:text-[#F6C453] transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 active:scale-95 shrink-0"
              >
                <Mail className="w-4 h-4 shrink-0" />
              </button>

              {user ? (
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('/settings')}
                    title={settings.name}
                    className="hidden md:inline-flex items-center gap-2 h-10 px-3 rounded-xl border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/90 dark:bg-white/10 hover:bg-[#E2EAF2] dark:hover:bg-white/15 text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] transition-all duration-200 hover:-translate-y-0.5 hover:scale-105"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <span className="max-w-[100px] truncate">{settings.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    title={t.nav.signOut}
                    aria-label={t.nav.signOut}
                    className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/90 dark:bg-white/10 hover:bg-red-500/15 hover:border-red-400/50 text-[#1A202C] dark:text-white/85 hover:text-red-600 dark:hover:text-white transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 active:scale-95 shrink-0"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={openAuthModal}
                  title={t.nav.signIn}
                  aria-label={t.nav.signIn}
                  className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[#2C5282]/25 dark:border-white/20 bg-[#F0F4F8]/90 dark:bg-white/10 hover:bg-[#E2EAF2] dark:hover:bg-white/20 hover:border-[#D69E2E]/70 text-[#D69E2E] transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 active:scale-95 shrink-0"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                </button>
              )}

              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                title={t.nav.openDashboard}
                aria-label={t.nav.openDashboard}
                className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 active:scale-95 hover:shadow-[0_10px_26px_rgba(44,82,130,0.4)] shadow-sm shrink-0"
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </header>

        {/* Split Hero Body */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-12 sm:pb-16 lg:pt-12 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <ScrollStagger className="lg:col-span-7 min-w-0 space-y-4 sm:space-y-5" stagger={0.1}>
            {/* Language Switcher right above main headline */}
            <ScrollItem>
              <div
                className="inline-flex flex-wrap items-center justify-center sm:justify-start gap-1.5 p-1.5 rounded-2xl bg-white/80 dark:bg-[#1A202C]/80 backdrop-blur-xl border border-[#2C5282]/20 dark:border-white/15 shadow-sm w-full sm:w-auto"
                role="group"
                aria-label={t.landing.langSelectorLabel}
              >
                <span className="inline-flex items-center gap-1.5 px-2 text-xs font-bold text-[#2C5282] dark:text-[#F6C453]">
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.landing.langSelectorLabel}</span>
                </span>
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = settings.language === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateSettings({ language: opt.code })}
                      title={opt.nativeName}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all duration-200 ${
                        active
                          ? 'bg-[#2C5282] text-white shadow-sm dark:bg-[#D69E2E] dark:text-[#1A202C]'
                          : 'text-[#1A202C] dark:text-[#F0F4F8]/85 hover:bg-[#2C5282]/12 dark:hover:bg-white/10'
                      }`}
                    >
                      {opt.shortCode} · {opt.nativeName}
                    </button>
                  );
                })}
              </div>
            </ScrollItem>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] xl:text-5xl font-extrabold tracking-tight leading-[1.12] text-[#1A202C] dark:text-[#F0F4F8] text-balance max-w-xl break-words">
              <ScrollWords
                key={`hero-words-${settings.language}`}
                text={t.landing.heroTitle}
                stagger={0.055}
              />
            </h1>

            <ScrollItem>
              <p className="font-display text-base sm:text-lg font-bold tracking-tight text-[#2C5282] dark:text-[#F6C453]">
                {t.landing.heroTagline}
              </p>
            </ScrollItem>

            <ScrollItem>
              <p className="text-sm sm:text-base text-[#475569] dark:text-[#CBD5E1] max-w-lg leading-relaxed">
                {t.landing.heroSubtitle}
              </p>
            </ScrollItem>

            <ScrollItem>
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleStartNow}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_14px_32px_rgba(214,158,46,0.42)] shadow-lg shadow-[#D69E2E]/25 whitespace-nowrap"
                >
                  {t.landing.getStarted}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setDemoModalOpen(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white/85 dark:bg-white/10 backdrop-blur-md border border-[#2C5282]/25 dark:border-white/20 text-[#2C5282] dark:text-[#F0F4F8] hover:bg-[#2C5282] hover:text-white dark:hover:bg-white/20 hover:border-[#2C5282] text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_12px_28px_rgba(44,82,130,0.22)] whitespace-nowrap"
                >
                  <Play className="w-4 h-4 text-[#D69E2E] fill-[#D69E2E]" />
                  {t.landing.watchTour}
                </button>
              </div>
            </ScrollItem>
          </ScrollStagger>

          {/* Right Showcase: Midnight Navy & Classic Slate Blue Glass Smartphone Mockup */}
          <ScrollSection
            delay={0.18}
            className="lg:col-span-5 min-w-0 flex justify-center lg:justify-end"
          >
            <div className="relative w-full max-w-[278px] sm:max-w-[294px] transform lg:-rotate-3 hover:rotate-0 hover:-translate-y-1.5 hover:scale-[1.03] transition-all duration-300">
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-[44px] bg-[#2C5282]/30 blur-2xl"
              />

              <div className="relative w-full rounded-[38px] bg-[#1A202C]/92 backdrop-blur-2xl border border-[#2C5282]/50 p-3 shadow-2xl">
                <div className="flex flex-col items-center gap-1.5 pt-1 pb-2.5">
                  <div className="w-2 h-2 rounded-full bg-[#F0F4F8]/35" />
                  <div className="w-12 h-1.5 rounded-full bg-[#F0F4F8]/30" />
                </div>

                <div className="rounded-2xl overflow-hidden bg-[#141A24] border border-white/12 text-[#F0F4F8]">
                  <div className="px-4 py-3 bg-gradient-to-r from-[#1E3A5F] to-[#2C5282] text-white flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-bold tracking-wide">
                        POSTWISE
                      </div>
                      <div className="text-[10px] text-[#F0F4F8]/80">
                        {fmt(t.nav.hello, { name: settings.name })}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono tabular-nums font-bold bg-[#D69E2E] text-[#1A202C] px-2 py-0.5 rounded">
                      Nov 2026
                    </span>
                  </div>

                  <div className="p-3.5 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-2.5 rounded-xl bg-white/[0.07] border border-white/12">
                        <div className="text-[11px] text-[#CBD5E1]/85">
                          {t.landing.publishedStatLabel}
                        </div>
                        <div className="text-lg font-extrabold font-display tabular-nums text-[#F6C453] mt-0.5">
                          {kpis.totalPublished}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.07] border border-white/12">
                        <div className="text-[11px] text-[#CBD5E1]/85">
                          {t.landing.scheduledStatLabel}
                        </div>
                        <div className="text-lg font-extrabold font-display tabular-nums text-[#F0F4F8] mt-0.5">
                          {kpis.totalScheduled}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#2C5282]/38 border border-[#D69E2E]/45">
                      <div className="text-[11px] font-semibold text-[#F6C453]">
                        {t.landing.bestPostingTime}
                      </div>
                      <div className="text-sm font-extrabold font-mono tabular-nums text-white mt-0.5">
                        18.00 – 20.00 {tzSuffix}
                      </div>
                      <div className="text-[11px] font-semibold text-[#F0F4F8]/90 mt-0.5">
                        {t.landing.optimalReadyLabel}
                      </div>
                    </div>

                    {nextScheduled && (
                      <div className="p-3 rounded-xl bg-white/[0.07] border border-white/12">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#CBD5E1]/80 font-mono tabular-nums">
                          <span>{nextScheduled.platform}</span>
                          <span>
                            {nextScheduled.date} · {nextScheduled.time}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#F0F4F8] mt-1 line-clamp-2 leading-snug">
                          {nextScheduled.title}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate('/dashboard')}
                      className="w-full py-2.5 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold transition-colors"
                    >
                      {t.landing.openCalendar}
                    </button>
                  </div>
                </div>

                <div className="pt-3 pb-1 flex justify-center">
                  <div className="w-9 h-9 rounded-full border border-[#F0F4F8]/25 bg-white/10" />
                </div>
              </div>
            </div>
          </ScrollSection>
        </div>
      </section>

      {/* Lower 5-Module Feature Band */}
      <section className="flex-1 bg-white/75 dark:bg-[#1A202C]/90 backdrop-blur-lg border-t border-[#2C5282]/15 dark:border-white/10 text-[#1A202C] dark:text-[#F0F4F8] py-12 sm:py-16 px-4 sm:px-6">
        <ScrollStagger
          className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 xl:grid-cols-5 gap-4 sm:gap-5 items-stretch"
          stagger={0.1}
        >
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            const spanClass =
              idx < 3
                ? 'lg:col-span-2 xl:col-span-1'
                : idx === 3
                ? 'lg:col-span-3 xl:col-span-1'
                : 'sm:col-span-2 lg:col-span-3 xl:col-span-1';
            return (
              <ScrollItem key={feat.to} className={`min-w-0 flex ${spanClass}`}>
                <button
                  type="button"
                  onClick={() => navigate(feat.to)}
                  className="w-full h-full group text-center flex flex-col items-center p-5 rounded-3xl border border-[#2C5282]/10 dark:border-white/8 hover:border-[#2C5282]/25 dark:hover:border-[#D69E2E]/40 bg-white/50 dark:bg-white/[0.02] hover:bg-[#F0F4F8] dark:hover:bg-white/[0.05] hover:-translate-y-1.5 hover:scale-[1.01] hover:shadow-[0_18px_40px_rgba(44,82,130,0.16)] transition-all duration-300"
                >
                  <div className="w-14 h-14 rounded-2xl border border-[#2C5282]/25 dark:border-white/25 bg-[#F0F4F8] dark:bg-white/[0.06] backdrop-blur-md group-hover:border-[#D69E2E] group-hover:bg-[#2C5282] group-hover:scale-110 group-hover:shadow-[0_0_32px_rgba(44,82,130,0.35)] flex items-center justify-center transition-all duration-300 shrink-0">
                    <Icon
                      className="w-6 h-6 text-[#2C5282] dark:text-[#F0F4F8] group-hover:text-[#F6C453] transition-colors"
                      strokeWidth={1.75}
                    />
                  </div>
                  <h2 className="mt-4 font-display text-sm font-bold tracking-tight leading-snug text-[#1A202C] dark:text-[#F0F4F8] group-hover:text-[#2C5282] dark:group-hover:text-[#F6C453] transition-colors break-words">
                    <ScrollWords
                      key={`feat-${idx}-${settings.language}`}
                      text={feat.title}
                      delay={idx * 0.07}
                      stagger={0.05}
                    />
                  </h2>
                  <p className="mt-2 text-xs text-[#475569] dark:text-[#CBD5E1]/80 max-w-xs leading-relaxed break-words">
                    {feat.description}
                  </p>
                </button>
              </ScrollItem>
            );
          })}
        </ScrollStagger>
      </section>

      {/* Quiet Midnight Navy Footer */}
      <footer className="bg-[#1A202C] border-t border-[#2C5282]/35 text-[#F0F4F8]/80 px-4 sm:px-6 py-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-center md:text-left">
          <div className="font-medium text-[#F0F4F8]">
            {t.landing.footerTagline}
          </div>
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-5 gap-y-2.5">
            <Link to="/dashboard" className="hover:text-[#F6C453] transition-colors whitespace-nowrap">
              {t.nav.dashboard}
            </Link>
            <Link to="/planner" className="hover:text-[#F6C453] transition-colors whitespace-nowrap">
              {t.nav.planner}
            </Link>
            <Link to="/optimal-time" className="hover:text-[#F6C453] transition-colors whitespace-nowrap">
              {t.nav.optimalTime}
            </Link>
            <Link to="/ai-assistant" className="hover:text-[#F6C453] transition-colors whitespace-nowrap">
              {t.nav.aiAssistant}
            </Link>
            <Link to="/gallery" className="hover:text-[#F6C453] transition-colors whitespace-nowrap">
              {t.nav.gallery}
            </Link>
            <Link to="/settings" className="hover:text-[#F6C453] transition-colors whitespace-nowrap">
              {t.nav.settings}
            </Link>
          </div>
        </div>
      </footer>

      {/* Interactive Feature Tour Modal */}
      {demoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A202C]/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-modal-title"
        >
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white/95 dark:bg-[#1A202C]/95 backdrop-blur-2xl border border-[#2C5282]/20 dark:border-white/15 shadow-2xl text-[#1A202C] dark:text-[#F0F4F8]">
            <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-[#1A202C] via-[#2C5282] to-[#1E3A5F] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 id="tour-modal-title" className="text-base font-bold">
                  {t.landing.tourTitle}
                </h2>
                <p className="text-xs text-[#F0F4F8]/80 mt-0.5">
                  {t.landing.tourSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/20 transition-colors shrink-0"
                aria-label={t.nav.closeMenu}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-3">
              {t.landing.tourItems.map((item, idx) => {
                const Icon = tourIcons[idx];
                const targetRoute = tourRoutes[idx];
                const formattedDesc =
                  idx === 0
                    ? fmt(item.desc, {
                        count: kpis.totalPublished,
                        scheduled: kpis.totalScheduled,
                      })
                    : item.desc;

                return (
                  <button
                    key={targetRoute}
                    type="button"
                    onClick={() => {
                      setDemoModalOpen(false);
                      navigate(targetRoute);
                    }}
                    className="w-full text-left p-3.5 rounded-xl border border-[#2C5282]/15 dark:border-white/10 bg-[#F0F4F8]/70 dark:bg-white/[0.04] hover:bg-[#E2EAF2] dark:hover:bg-white/10 flex items-start gap-3 transition-colors"
                  >
                    <div className="p-2 rounded-lg bg-[#2C5282]/12 dark:bg-[#2C5282]/40 text-[#2C5282] dark:text-[#F6C453] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{item.title}</div>
                      <p className="text-xs text-[#4A5568] dark:text-[#CBD5E1]/75 mt-0.5 leading-relaxed">
                        {formattedDesc}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#D69E2E] shrink-0 mt-1" />
                  </button>
                );
              })}

              <div className="pt-2 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDemoModalOpen(false);
                    navigate('/planner');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8] dark:bg-white/[0.05] text-xs font-semibold hover:bg-[#E2EAF2] dark:hover:bg-white/10"
                >
                  <KanbanSquare className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453]" />
                  {t.landing.openPlanner}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoModalOpen(false);
                    navigate('/dashboard');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold"
                >
                  {t.landing.enterDashboard}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contact Person Modal */}
      <AnimatePresence>
        {contactModalOpen && (
          <motion.div
            key="landing-contact-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setContactModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A202C]/70 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-person-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white/95 dark:bg-[#1A202C]/95 backdrop-blur-2xl border border-[#2C5282]/20 dark:border-white/15 shadow-2xl text-[#1A202C] dark:text-[#F0F4F8]"
            >
              <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-[#1A202C] via-[#2C5282] to-[#1E3A5F] text-white flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="contact-person-modal-title"
                    className="text-base font-bold flex items-center gap-2"
                  >
                    <Users className="w-4 h-4 text-[#F6C453] shrink-0" />
                    <span>{t.landing.contactTitle}</span>
                  </h2>
                  <p className="text-xs text-[#F0F4F8]/80 mt-0.5 leading-relaxed">
                    {t.landing.contactSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setContactModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/20 transition-colors shrink-0"
                  aria-label={t.nav.closeMenu}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-4">
                <div className="rounded-xl border border-[#D69E2E]/40 bg-[#FEF6E4]/70 dark:bg-[#D69E2E]/12 p-3.5 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#975A16] dark:text-[#F6C453]">
                    {t.landing.contactEmailLabel}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={`mailto:${CONTACT_EMAIL}`}
                      className="inline-flex items-center gap-2 text-sm font-bold text-[#2C5282] dark:text-[#F0F4F8] hover:underline break-all"
                    >
                      <Mail className="w-4 h-4 text-[#D69E2E] shrink-0" />
                      <span>{CONTACT_EMAIL}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyContactEmail()}
                      aria-label={t.landing.contactEmailLabel}
                      title={CONTACT_EMAIL}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#2C5282]/20 dark:border-white/15 bg-white/85 dark:bg-white/10 hover:border-[#D69E2E] text-[11px] font-semibold text-[#1A202C] dark:text-[#F0F4F8] transition-colors shrink-0"
                    >
                      {emailCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{t.landing.contactCopied}</span>
                        </>
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1]/75">
                    {t.landing.contactMembersLabel}
                  </div>
                  <ul className="divide-y divide-[#2C5282]/10 dark:divide-white/10 rounded-xl border border-[#2C5282]/15 dark:border-white/10 bg-[#F0F4F8]/65 dark:bg-white/[0.03] overflow-hidden">
                    {CONTACT_MEMBERS.map((memberName, idx) => (
                      <li
                        key={memberName}
                        className="px-3.5 py-2.5 flex items-center gap-3 text-xs sm:text-sm font-semibold text-[#1A202C] dark:text-[#F0F4F8]"
                      >
                        <span className="w-6 h-6 rounded-lg bg-[#2C5282]/12 dark:bg-[#2C5282]/40 text-[#2C5282] dark:text-[#F6C453] font-mono text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="truncate">{memberName}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Welcome Transition Overlay on Start */}
      <AnimatePresence>
        {welcomeOpen && (
          <motion.div
            key="landing-welcome-transition"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1A202C]/94 backdrop-blur-2xl overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1.15, opacity: 1 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="w-[460px] h-[460px] rounded-full bg-gradient-to-tr from-[#2C5282]/45 via-[#D69E2E]/20 to-transparent blur-3xl"
              />
            </div>

            <div className="relative z-10 flex flex-col items-center text-center px-6">
              <motion.div
                initial={{ scale: 0.7, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-br from-[#2C5282]/55 via-[#1E3A5F]/75 to-[#1A202C]/90 backdrop-blur-xl flex items-center justify-center shadow-xl shadow-black/40 border border-[#D69E2E]/45 mb-6"
              >
                <PostwiseLogo variant="dark" className="h-7 sm:h-8 w-auto" />
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 18, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  delay: 0.1,
                  duration: 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-[#F0F4F8] via-white to-[#F6C453] bg-clip-text text-transparent"
              >
                Welcome
              </motion.h2>

              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: 0.25, duration: 0.45, ease: 'easeOut' }}
                className="mt-4 h-0.5 w-36 rounded-full bg-gradient-to-r from-transparent via-[#D69E2E] to-transparent"
              />

              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.32, duration: 0.35 }}
                className="mt-4 text-xs sm:text-sm font-medium text-[#F0F4F8]/80 tracking-wide"
              >
                {user
                  ? fmt(t.landing.welcomeReadyAuth, { name: settings.name })
                  : t.landing.welcomeReadyGuest}
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
