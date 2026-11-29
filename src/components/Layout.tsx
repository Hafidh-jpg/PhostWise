import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  CalendarDays,
  KanbanSquare,
  Clock3,
  BarChart3,
  Settings,
  Bell,
  Plus,
  Menu,
  X,
  CheckCheck,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import { useRouteHistory } from '../hooks/useRouteHistory';
import { ContentModal } from './ContentModal';
import { SocialHeaderStream } from './SocialHeaderStream';
import { formatDisplayDate } from '../utils/formatters';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/calendar', label: 'Content Calendar', icon: CalendarDays },
  { to: '/planner', label: 'Content Planner', icon: KanbanSquare },
  { to: '/optimal-time', label: 'Optimal Posting Time', icon: Clock3 },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_SUBTITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/calendar': 'Calendar',
  '/planner': 'Planner',
  '/optimal-time': 'Optimal Time',
  '/analytics': 'Analytics',
  '/settings': 'Settings',
};

export function Layout({ children }: { children?: React.ReactNode }) {
  const {
    settings,
    contents,
    notifications,
    searchQuery,
    setSearchQuery,
    openCreateModal,
    openEditModal,
    markNotificationRead,
    markAllNotificationsRead,
  } = usePostwise();

  const navigate = useNavigate();
  const location = useLocation();
  const outlet = useOutlet();
  const { canGoBack, canGoForward, goBack, goForward } = useRouteHistory();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isSwitchingMenu, setIsSwitchingMenu] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      prevPathRef.current = location.pathname;
      setIsSwitchingMenu(true);
      const timer = window.setTimeout(() => {
        setIsSwitchingMenu(false);
      }, 850);
      return () => window.clearTimeout(timer);
    }
  }, [location.pathname]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [settings.avatarUrl]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return contents
      .filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.platform.toLowerCase().includes(q) ||
          c.caption.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [contents, searchQuery]);

  const initials = settings.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const currentSubtitle = ROUTE_SUBTITLES[location.pathname] || 'Workspace';

  return (
    <div className="min-h-screen relative flex flex-col bg-[#FAF8FF] dark:bg-[#07060B] text-[#140F24] dark:text-[#F5F2FF] overflow-x-clip">
      {/* Atmospheric Purple Glow Behind Translucent Obsidian Glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="hidden dark:block absolute -top-36 left-1/2 -translate-x-1/2 w-[920px] h-[480px] rounded-full bg-gradient-to-b from-[#7C3AED]/26 via-[#9333EA]/14 to-transparent blur-3xl" />
        <div className="hidden dark:block absolute top-32 right-12 w-[380px] h-[380px] rounded-full bg-[#A855F7]/12 blur-3xl" />
        <div className="hidden dark:block absolute bottom-0 left-20 w-[440px] h-[340px] rounded-full bg-[#6D28D9]/15 blur-3xl" />
        <div className="dark:hidden absolute -top-32 left-1/2 -translate-x-1/2 w-[820px] h-[360px] rounded-full bg-purple-300/30 blur-3xl" />
      </div>

      {/* Floating Glassy Top Navbar */}
      <header className="sticky top-3 sm:top-4 z-40 px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-1 pointer-events-none">
        <div className="pointer-events-auto relative z-20 max-w-[1400px] mx-auto rounded-3xl border border-purple-200/80 dark:border-white/15 bg-white/65 dark:bg-[#120F1D]/60 backdrop-blur-2xl shadow-[0_14px_40px_rgba(124,58,237,0.14)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.58)] px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4 transition-all duration-300 hover:border-purple-400/65 dark:hover:border-[#C084FC]/40 hover:shadow-[0_18px_48px_rgba(124,58,237,0.22)] dark:hover:shadow-[0_20px_52px_rgba(124,58,237,0.24)]">
          {/* Top-Left Navigation Arrows + Brand Lockup */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-full border border-purple-200/70 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md text-[#140F24] dark:text-white transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:border-[#A855F7]/70 hover:shadow-[0_8px_20px_rgba(124,58,237,0.3)]"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5" role="group" aria-label="Navigasi riwayat halaman">
              <button
                type="button"
                onClick={goBack}
                disabled={!canGoBack}
                title="Kembali"
                aria-label="Kembali ke halaman sebelumnya"
                className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-200 ${
                  canGoBack
                    ? 'border-purple-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] text-[#140F24] dark:text-white hover:bg-[#7C3AED] hover:border-[#7C3AED] hover:text-white hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_20px_rgba(124,58,237,0.4)] active:scale-95'
                    : 'border-purple-200/40 dark:border-white/8 bg-white/40 dark:bg-white/[0.03] text-[#7B6D9E]/50 dark:text-white/25 cursor-not-allowed'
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
                    ? 'border-purple-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] text-[#140F24] dark:text-white hover:bg-[#7C3AED] hover:border-[#7C3AED] hover:text-white hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_20px_rgba(124,58,237,0.4)] active:scale-95'
                    : 'border-purple-200/40 dark:border-white/8 bg-white/40 dark:bg-white/[0.03] text-[#7B6D9E]/50 dark:text-white/25 cursor-not-allowed'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <NavLink to="/" className="flex items-center gap-3 group transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.03]">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#A855F7] via-[#7C3AED] to-[#4C1D95] flex items-center justify-center shadow-md shadow-purple-950/40 shrink-0 transition-shadow duration-200 group-hover:shadow-[0_0_22px_rgba(168,85,247,0.55)]">
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 text-white"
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
              <div>
                <div className="font-display text-sm sm:text-base font-bold tracking-tight text-[#140F24] dark:text-white group-hover:text-[#7C3AED] dark:group-hover:text-[#C084FC] transition-colors leading-tight">
                  POSTWISE
                </div>
                <div className="h-4 overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                      key={currentSubtitle}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      className="text-[11px] text-[#5B4D7A] dark:text-white/55 font-medium leading-tight"
                    >
                      {currentSubtitle}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>
            </NavLink>
          </div>

          {/* Top-Center Greeting + Minimal Translucent Search Prompt */}
          <div
            ref={searchRef}
            className="hidden md:flex flex-col items-center flex-1 max-w-lg mx-auto relative"
          >
            <p className="text-xs font-medium text-[#3C2F5C] dark:text-white/90">
              Halo, {settings.name}! 👋
            </p>
            <div className="relative w-full mt-0.5">
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Cari jadwal, kampanye, atau platform..."
                aria-label="Cari konten"
                className="w-full text-center bg-transparent border-b border-transparent focus:border-[#A855F7]/60 py-0.5 text-base sm:text-xl font-normal text-[#140F24] dark:text-white placeholder:text-[#7B6D9E] dark:placeholder:text-white/45 focus:outline-none transition-all hover:placeholder:text-[#5B4D7A] dark:hover:placeholder:text-white/70"
              />

              <AnimatePresence>
                {searchOpen && searchQuery.trim() !== '' && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="absolute left-0 right-0 mt-2 rounded-2xl bg-white/90 dark:bg-[#120F1D]/85 backdrop-blur-xl border border-purple-200/80 dark:border-white/15 shadow-2xl overflow-hidden z-50"
                  >
                    {searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-[#5B4D7A] dark:text-white/60 text-center">
                        Tidak ada konten yang cocok dengan "{searchQuery}".
                      </div>
                    ) : (
                      <div className="divide-y divide-purple-100 dark:divide-white/10">
                        {searchResults.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              openEditModal(item);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-purple-50/80 dark:hover:bg-white/10 transition-colors"
                          >
                            <div className="text-xs font-semibold text-[#140F24] dark:text-white truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[#5B4D7A] dark:text-white/60 mt-0.5">
                              {item.platform} · {item.category} ·{' '}
                              {formatDisplayDate(item.date)}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Top-Right Circular Action + Notification + Profile */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openCreateModal()}
              title="Buat Konten Baru"
              aria-label="Buat konten baru"
              className="w-10 h-10 rounded-full border border-purple-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md hover:bg-[#7C3AED] hover:border-[#7C3AED] hover:text-white text-[#140F24] dark:text-white flex items-center justify-center transition-all duration-200 shadow-sm hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_10px_24px_rgba(124,58,237,0.4)]"
            >
              <Plus className="w-4 h-4" />
            </button>

            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative w-10 h-10 rounded-full border border-purple-200/80 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md hover:border-[#A855F7]/70 hover:bg-purple-50 dark:hover:bg-white/15 text-[#140F24] dark:text-white flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_10px_24px_rgba(124,58,237,0.34)]"
                aria-label="Notifikasi"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white/90 dark:bg-[#120F1D]/88 backdrop-blur-xl border border-purple-200/80 dark:border-white/15 shadow-2xl overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-b border-purple-100 dark:border-white/10">
                      <span className="text-sm font-bold text-[#140F24] dark:text-white">
                        Notifikasi Editorial
                      </span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C3AED] dark:text-[#C084FC] hover:underline"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Tandai semua dibaca
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-purple-100 dark:divide-white/10">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            navigate(n.link);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-purple-50/70 dark:hover:bg-white/10 transition-colors ${
                            n.read
                              ? 'opacity-70'
                              : 'bg-purple-50/50 dark:bg-[#7C3AED]/10'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#140F24] dark:text-white">
                              {n.title}
                            </span>
                            <span className="text-[11px] text-[#7B6D9E] dark:text-white/50 shrink-0">
                              {n.timeLabel}
                            </span>
                          </div>
                          <p className="text-xs text-[#4A3D6B] dark:text-white/70 mt-1 leading-relaxed">
                            {n.message}
                          </p>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border border-purple-200/80 dark:border-white/12 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md hover:border-[#A855F7]/70 hover:bg-purple-50/90 dark:hover:bg-white/15 transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.04] hover:shadow-[0_10px_24px_rgba(124,58,237,0.3)] shrink-0"
              aria-label="Buka profil dan pengaturan"
            >
              {!avatarFailed && settings.avatarUrl ? (
                <img
                  src={settings.avatarUrl}
                  alt={settings.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#7C3AED] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {initials || 'HF'}
                </div>
              )}
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-[#140F24] dark:text-white leading-tight max-w-[110px] truncate">
                  {settings.name}
                </div>
                <div className="text-[10px] text-[#5B4D7A] dark:text-white/55 leading-tight max-w-[120px] truncate">
                  {settings.role}
                </div>
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Enlarged Social Platform Logos Below Search Menu (Disappears When Switching Menus) */}
      <div className="relative z-0 w-full h-[64px] sm:h-[88px] flex items-center overflow-hidden">
        <AnimatePresence mode="wait">
          {!isSwitchingMenu && (
            <motion.div
              key="social-header-stream"
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              <SocialHeaderStream />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 w-64 bg-white/30 dark:bg-[#120F1D]/30 backdrop-blur-2xl border-r border-purple-300/50 dark:border-white/15 shadow-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-purple-200/50 dark:border-white/15">
                  <span className="font-display font-bold text-base">
                    POSTWISE
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg hover:bg-purple-100/60 dark:hover:bg-white/15 hover:scale-110 transition-all"
                    aria-label="Tutup menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="space-y-2">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.to;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:translate-x-1.5 hover:scale-[1.03] hover:shadow-[0_8px_24px_rgba(124,58,237,0.32)] ${
                          isActive
                            ? 'text-white'
                            : 'text-[#140F24] dark:text-white/85 bg-white/25 dark:bg-white/[0.05] hover:bg-[#7C3AED]/85 hover:text-white dark:hover:bg-[#7C3AED]/75'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="mobileNavActive"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-xl bg-[#7C3AED] shadow-md shadow-purple-950/25"
                          />
                        )}
                        <Icon className="relative z-10 w-4 h-4 shrink-0" />
                        <span className="relative z-10">{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openCreateModal();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-[0_12px_28px_rgba(124,58,237,0.45)]"
              >
                + Create Content
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Workspace Body: Floating Glassy Sidebar (70% Transparency) + Smoothly Animated Main Viewport */}
      <div className="relative z-10 flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-8 pt-2 flex gap-5 lg:gap-7">
        {/* Desktop Floating Glassy Sidebar Rail (70% Transparent) */}
        <aside
          aria-label="Navigasi utama"
          className="hidden lg:flex flex-col items-center gap-3 sticky top-28 self-start shrink-0 p-2 rounded-3xl bg-white/30 dark:bg-[#120F1D]/30 backdrop-blur-2xl border border-purple-300/45 dark:border-white/15 shadow-[0_12px_36px_rgba(124,58,237,0.14)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.48)] transition-all duration-300 hover:border-[#A855F7]/60 hover:shadow-[0_18px_46px_rgba(124,58,237,0.26)] z-30"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                aria-label={item.label}
                className="relative group"
              >
                <motion.div
                  whileHover={{ scale: 1.18, x: 4, y: -2 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                  className={`relative w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-all duration-200 ${
                    isActive
                      ? 'text-white dark:text-[#0B0914] shadow-[0_0_22px_rgba(168,85,247,0.45)] group-hover:shadow-[0_0_28px_rgba(168,85,247,0.7)]'
                      : 'bg-white/35 dark:bg-white/[0.08] border border-purple-200/60 dark:border-white/15 text-[#3C2F5C] dark:text-white/80 group-hover:text-white group-hover:bg-[#7C3AED] dark:group-hover:bg-[#7C3AED] group-hover:border-[#C084FC] group-hover:shadow-[0_0_24px_rgba(168,85,247,0.6)]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="railActiveIndicator"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 30,
                        mass: 0.85,
                      }}
                      className="absolute inset-0 rounded-full bg-[#7C3AED] dark:bg-white shadow-lg shadow-purple-950/30"
                    />
                  )}
                  <Icon
                    className="relative z-10 w-[18px] h-[18px]"
                    strokeWidth={1.9}
                  />
                </motion.div>

                {/* Prominent Floating Label on Hover */}
                <span className="pointer-events-none absolute left-full ml-3.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap bg-[#140F24]/90 dark:bg-white/95 text-white dark:text-[#140F24] border border-[#A855F7]/40 shadow-[0_10px_26px_rgba(124,58,237,0.35)] backdrop-blur-xl opacity-0 -translate-x-1.5 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50">
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </aside>

        {/* Main Viewport with Smooth Menu Transition */}
        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12, scale: 0.994 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: {
                  duration: 0.24,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
              exit={{
                opacity: 0,
                y: -8,
                scale: 0.996,
                transition: {
                  duration: 0.14,
                  ease: [0.4, 0, 1, 1],
                },
              }}
            >
              {outlet ?? children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ContentModal />
    </div>
  );
}
