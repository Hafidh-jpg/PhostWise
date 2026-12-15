import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  KanbanSquare,
  Clock3,
  Film,
  Settings,
  Bell,
  Plus,
  Menu,
  X,
  CheckCheck,
  ArrowLeft,
  ArrowRight,
  Search,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getProviderDisplayName, useAuth } from '../context/AuthContext';
import { usePostwise } from '../context/PostwiseContext';
import { fmt } from '../i18n/translations';
import { useRouteHistory } from '../hooks/useRouteHistory';
import { PostwiseLogo } from './PostwiseLogo';
import { ContentModal } from './ContentModal';
import { formatDisplayDate } from '../utils/formatters';

export function Layout({ children }: { children?: React.ReactNode }) {
  const {
    settings,
    t,
    contents,
    notifications,
    searchQuery,
    setSearchQuery,
    openCreateModal,
    openEditModal,
    markNotificationRead,
    markAllNotificationsRead,
  } = usePostwise();

  const navItems = useMemo(
    () => [
      { to: '/dashboard', label: t.nav.dashboard, icon: Home },
      { to: '/planner', label: t.nav.planner, icon: KanbanSquare },
      { to: '/gallery', label: t.nav.gallery, icon: Film },
      { to: '/optimal-time', label: t.nav.optimalTime, icon: Clock3 },
      { to: '/ai-assistant', label: t.nav.aiAssistant, icon: Sparkles },
      { to: '/settings', label: t.nav.settings, icon: Settings },
    ],
    [t]
  );

  const routeSubtitles = useMemo<Record<string, string>>(
    () => ({
      '/dashboard': t.nav.dashboard,
      '/planner': t.nav.planner,
      '/gallery': t.nav.gallery,
      '/optimal-time': t.nav.optimalTime,
      '/ai-assistant': t.nav.aiAssistant,
      '/settings': t.nav.settings,
    }),
    [t]
  );

  const { user, profile, openAuthModal, signOutUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const outlet = useOutlet();
  const { canGoBack, canGoForward, goBack, goForward } = useRouteHistory();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [settings.avatarUrl]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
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

  const currentSubtitle = routeSubtitles[location.pathname] || 'Workspace';

  return (
    <div className="min-h-screen relative flex flex-col bg-[#F0F4F8] dark:bg-[#141A24] text-[#1A202C] dark:text-[#F0F4F8] overflow-x-clip">
      {/* Subtle Slate Blue & Muted Gold Atmospheric Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="hidden dark:block absolute -top-36 left-1/2 -translate-x-1/2 w-[920px] h-[480px] rounded-full bg-gradient-to-b from-[#2C5282]/32 via-[#1E3A5F]/18 to-transparent blur-3xl" />
        <div className="hidden dark:block absolute top-32 right-12 w-[360px] h-[360px] rounded-full bg-[#D69E2E]/10 blur-3xl" />
        <div className="hidden dark:block absolute bottom-0 left-20 w-[440px] h-[340px] rounded-full bg-[#2C5282]/22 blur-3xl" />
        <div className="dark:hidden absolute -top-32 left-1/2 -translate-x-1/2 w-[860px] h-[380px] rounded-full bg-[#2C5282]/10 blur-3xl" />
        <div className="dark:hidden absolute top-40 right-16 w-[320px] h-[320px] rounded-full bg-[#D69E2E]/10 blur-3xl" />
      </div>

      {/* Floating Glassy Top Navbar */}
      <header className="sticky top-2.5 sm:top-4 z-40 px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 pb-1 pointer-events-none">
        <div className="pointer-events-auto relative z-20 max-w-[1400px] mx-auto rounded-2xl sm:rounded-3xl border border-[#2C5282]/18 dark:border-white/15 bg-white/80 dark:bg-[#1A202C]/80 backdrop-blur-2xl shadow-[0_14px_40px_rgba(44,82,130,0.12)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.52)] px-2.5 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-300 hover:border-[#2C5282]/45 dark:hover:border-[#D69E2E]/45 hover:shadow-[0_18px_48px_rgba(44,82,130,0.2)] dark:hover:shadow-[0_20px_52px_rgba(44,82,130,0.3)]">
          {/* Top-Left Navigation Arrows + Brand Lockup */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 rounded-full border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/85 dark:bg-white/[0.06] backdrop-blur-md text-[#1A202C] dark:text-[#F0F4F8] flex items-center justify-center shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:border-[#D69E2E]/70 hover:shadow-[0_8px_20px_rgba(44,82,130,0.25)]"
              aria-label={t.nav.openMenu}
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="hidden sm:flex items-center gap-1.5 shrink-0" role="group" aria-label={t.nav.backAria}>
              <button
                type="button"
                onClick={goBack}
                disabled={!canGoBack}
                title={t.nav.back}
                aria-label={t.nav.backAria}
                className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-200 ${
                  canGoBack
                    ? 'border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/85 dark:bg-white/[0.06] text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#2C5282] hover:border-[#2C5282] hover:text-white hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_20px_rgba(44,82,130,0.35)] active:scale-95'
                    : 'border-[#2C5282]/10 dark:border-white/8 bg-[#F0F4F8]/40 dark:bg-white/[0.03] text-[#64748B]/50 dark:text-white/25 cursor-not-allowed'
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
                    ? 'border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/85 dark:bg-white/[0.06] text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#2C5282] hover:border-[#2C5282] hover:text-white hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_20px_rgba(44,82,130,0.35)] active:scale-95'
                    : 'border-[#2C5282]/10 dark:border-white/8 bg-[#F0F4F8]/40 dark:bg-white/[0.03] text-[#64748B]/50 dark:text-white/25 cursor-not-allowed'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const input = document.querySelector<HTMLInputElement>(
                    '#global-content-search'
                  );
                  if (input && input.offsetParent !== null) {
                    input.focus();
                    setSearchOpen(true);
                    if (!searchQuery.trim()) {
                      setSearchQuery('Nov');
                    }
                  } else {
                    setMobileMenuOpen(true);
                  }
                }}
                title={t.dashboard.quickSearch}
                aria-label={t.dashboard.quickSearch}
                className="w-8 h-8 rounded-full border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/85 dark:bg-white/[0.06] backdrop-blur-md text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#2C5282] hover:border-[#2C5282] hover:text-white hover:-translate-y-0.5 hover:scale-110 hover:shadow-[0_8px_20px_rgba(44,82,130,0.35)] active:scale-95 flex items-center justify-center transition-all duration-200"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </div>

            <NavLink
              to="/"
              aria-label="POSTWISE"
              className="flex items-center gap-2.5 min-w-0 group transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.02]"
            >
              <div className="py-1 px-0.5 flex items-center shrink-0">
                <PostwiseLogo className="h-[22px] sm:h-[24px] w-auto transition-[filter] duration-200 group-hover:drop-shadow-[0_4px_12px_rgba(44,82,130,0.28)] dark:group-hover:drop-shadow-[0_4px_14px_rgba(246,196,83,0.35)]" />
              </div>
              <div className="hidden sm:block min-w-0">
                <div className="h-4 overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                      key={currentSubtitle}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/80 font-medium leading-tight truncate max-w-[120px] sm:max-w-[170px]"
                    >
                      {currentSubtitle}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>
            </NavLink>
          </div>

          {/* Top-Center Greeting + Compact Proportional Search Prompt */}
          <div
            ref={searchRef}
            className="hidden md:flex flex-col items-center flex-1 max-w-md mx-auto relative min-w-0"
          >
            <p className="text-[11px] font-semibold tracking-wide text-[#2C5282] dark:text-[#F6C453] truncate max-w-full">
              {fmt(t.nav.hello, { name: settings.name })} 👋
            </p>
            <div className="relative w-full mt-1">
              <Search className="w-3.5 h-3.5 text-[#64748B] dark:text-[#CBD5E1]/65 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="global-content-search"
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder={t.nav.searchPlaceholder}
                aria-label={t.nav.searchPlaceholder}
                className="w-full rounded-xl bg-[#F0F4F8]/75 dark:bg-white/[0.06] border border-[#2C5282]/14 dark:border-white/12 focus:border-[#D69E2E]/75 pl-8 pr-3 py-1.5 text-xs sm:text-sm font-medium text-[#1A202C] dark:text-[#F0F4F8] placeholder:text-[#64748B] dark:placeholder:text-[#CBD5E1]/60 focus:outline-none focus:ring-2 focus:ring-[#2C5282]/25 transition-all"
              />

              <AnimatePresence>
                {searchOpen && searchQuery.trim() !== '' && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="absolute left-0 right-0 mt-2 rounded-2xl bg-white/95 dark:bg-[#1A202C]/92 backdrop-blur-xl border border-[#2C5282]/20 dark:border-white/15 shadow-2xl overflow-hidden z-50"
                  >
                    {searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-[#4A5568] dark:text-[#CBD5E1]/70 text-center">
                        {fmt(t.nav.searchEmpty, { query: searchQuery })}
                      </div>
                    ) : (
                      <div className="divide-y divide-[#2C5282]/10 dark:divide-white/10">
                        {searchResults.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              openEditModal(item);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors"
                          >
                            <div className="text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[#4A5568] dark:text-[#CBD5E1]/70 mt-0.5">
                              {item.platform} · {item.category} ·{' '}
                              {formatDisplayDate(item.date, settings.language)}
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
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openCreateModal()}
              title={t.nav.createContent}
              aria-label={t.nav.createContent}
              className="w-9 h-9 rounded-full border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/85 dark:bg-white/[0.06] backdrop-blur-md hover:bg-[#2C5282] hover:border-[#2C5282] hover:text-white text-[#1A202C] dark:text-[#F0F4F8] flex items-center justify-center transition-all duration-200 shadow-sm hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_10px_24px_rgba(44,82,130,0.35)]"
            >
              <Plus className="w-4 h-4" />
            </button>

            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative w-9 h-9 rounded-full border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8]/85 dark:bg-white/[0.06] backdrop-blur-md hover:border-[#D69E2E]/70 hover:bg-[#E6EEF6] dark:hover:bg-white/15 text-[#1A202C] dark:text-[#F0F4F8] flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_10px_24px_rgba(44,82,130,0.28)]"
                aria-label={t.nav.notifications}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D69E2E] text-[#1A202C] text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs">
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
                    className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-96 rounded-2xl bg-white/95 dark:bg-[#1A202C]/94 backdrop-blur-xl border border-[#2C5282]/20 dark:border-white/15 shadow-2xl overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[#2C5282]/12 dark:border-white/10">
                      <span className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                        {t.nav.notifications}
                      </span>
                      <button
                        type="button"
                        disabled={unreadCount === 0}
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2C5282] dark:text-[#F6C453] hover:underline disabled:opacity-45 disabled:no-underline whitespace-nowrap"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        {t.nav.markAllRead}
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#2C5282]/10 dark:divide-white/10">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-[#475569] dark:text-[#CBD5E1]/75 leading-relaxed">
                          {t.nav.notificationsEmpty}
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                              navigate(n.link);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors ${
                              n.read
                                ? 'opacity-75'
                                : 'bg-[#F0F4F8]/80 dark:bg-[#2C5282]/20'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                                {n.title}
                              </span>
                              <span className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/75 shrink-0 tabular-nums">
                                {n.timeLabel}
                              </span>
                            </div>
                            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/85 mt-1 leading-relaxed">
                              {n.message}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {!user && (
              <button
                type="button"
                onClick={openAuthModal}
                className="inline-flex items-center justify-center gap-1.5 w-9 h-9 sm:w-auto sm:px-3.5 rounded-full border border-[#D69E2E]/70 bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_10px_24px_rgba(214,158,46,0.38)] shrink-0 whitespace-nowrap"
                aria-label={t.nav.signInProviders}
                title={t.nav.signIn}
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.nav.signIn}</span>
              </button>
            )}

            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  if (user) {
                    setAccountOpen((prev) => !prev);
                  } else {
                    navigate('/settings');
                  }
                }}
                className="flex items-center gap-2 h-9 p-0.5 sm:pl-1 sm:pr-3 rounded-full border border-[#2C5282]/20 dark:border-white/12 bg-[#F0F4F8]/85 dark:bg-white/[0.06] backdrop-blur-md hover:border-[#D69E2E]/70 hover:bg-[#E6EEF6] dark:hover:bg-white/15 transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-[0_10px_24px_rgba(44,82,130,0.24)] shrink-0"
                aria-label={t.nav.accountSettings}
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
                  <div className="w-8 h-8 rounded-full bg-[#2C5282] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {initials || 'US'}
                  </div>
                )}
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] leading-tight max-w-[110px] truncate">
                    {settings.name}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/75 leading-tight max-w-[120px] truncate">
                    {user
                      ? getProviderDisplayName(
                          profile?.providerId || user.providerData[0]?.providerId
                        )
                      : settings.role}
                  </div>
                </div>
              </button>

              <AnimatePresence>
                {user && accountOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-64 rounded-2xl bg-white/95 dark:bg-[#1A202C]/95 backdrop-blur-xl border border-[#2C5282]/20 dark:border-white/15 shadow-2xl overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-[#2C5282]/12 dark:border-white/10">
                      <div className="text-xs font-bold text-[#1A202C] dark:text-[#F0F4F8] truncate">
                        {settings.name}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/80 truncate mt-0.5">
                        {user.email || t.nav.connectedAccount}
                      </div>
                      <div className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-semibold text-[#2C5282] dark:text-[#F6C453]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#D69E2E] shrink-0" />
                        {fmt(t.nav.signedInVia, {
                          provider: getProviderDisplayName(
                            profile?.providerId || user.providerData[0]?.providerId
                          ),
                        })}
                      </div>
                    </div>
                    <div className="p-2 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          navigate('/settings');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#F0F4F8] dark:hover:bg-white/10 flex items-center gap-2 transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453]" />
                        {t.nav.accountSettings}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          openAuthModal();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#F0F4F8] dark:hover:bg-white/10 flex items-center gap-2 transition-colors"
                      >
                        <LogIn className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453]" />
                        {t.nav.switchAccount}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          void signOutUser();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {t.nav.signOut}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#1A202C]/70 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 w-72 max-w-[84vw] bg-white/85 dark:bg-[#1A202C]/88 backdrop-blur-2xl border-r border-[#2C5282]/25 dark:border-white/15 shadow-2xl p-5 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#2C5282]/20 dark:border-white/15">
                  <div className="py-1 flex items-center shrink-0">
                    <PostwiseLogo className="h-5 w-auto" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg hover:bg-[#F0F4F8]/70 dark:hover:bg-white/15 hover:scale-110 transition-all"
                    aria-label={t.nav.closeMenu}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Mobile Drawer Search */}
                <div className="mb-4 md:hidden">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.nav.searchPlaceholder}
                    aria-label={t.nav.searchPlaceholder}
                    className="w-full rounded-xl border border-[#2C5282]/20 dark:border-white/15 bg-white/80 dark:bg-[#141A24]/90 px-3 py-2 text-xs text-[#1A202C] dark:text-[#F0F4F8] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35"
                  />
                  {searchQuery.trim() !== '' && (
                    <div className="mt-2 rounded-xl border border-[#2C5282]/15 dark:border-white/10 bg-white/95 dark:bg-[#141A24] divide-y divide-[#2C5282]/10 dark:divide-white/10 max-h-44 overflow-y-auto">
                      {searchResults.length === 0 ? (
                        <div className="px-3 py-2 text-[11px] text-[#4A5568] dark:text-[#CBD5E1]/70">
                          {fmt(t.nav.searchEmpty, { query: searchQuery })}
                        </div>
                      ) : (
                        searchResults.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              openEditModal(item);
                            }}
                            className="w-full text-left px-3 py-2 hover:bg-[#F0F4F8] dark:hover:bg-white/10"
                          >
                            <div className="text-xs font-semibold truncate">
                              {item.title}
                            </div>
                            <div className="text-[10px] text-[#64748B] dark:text-[#CBD5E1]/65">
                              {item.platform} · {formatDisplayDate(item.date, settings.language)}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <nav className="space-y-2">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.to;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:translate-x-1.5 hover:scale-[1.03] hover:shadow-[0_8px_24px_rgba(44,82,130,0.28)] ${
                          isActive
                            ? 'text-white'
                            : 'text-[#1A202C] dark:text-[#F0F4F8]/85 bg-white/40 dark:bg-white/[0.05] hover:bg-[#2C5282]/90 hover:text-white dark:hover:bg-[#2C5282]'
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
                            className="absolute inset-0 rounded-xl bg-[#2C5282] shadow-md shadow-[#1A202C]/25"
                          />
                        )}
                        <Icon className="relative z-10 w-4 h-4 shrink-0" />
                        <span className="relative z-10">{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
              <div className="space-y-2 pt-4">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void signOutUser();
                    }}
                    className="w-full py-2.5 px-4 rounded-xl border border-red-400/35 bg-red-500/10 text-red-600 dark:text-red-300 text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-red-500/20"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {fmt(t.nav.signOutUser, { name: settings.name })}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthModal();
                    }}
                    className="w-full py-2.5 px-4 rounded-xl border border-[#2C5282]/30 dark:border-white/20 bg-white/50 dark:bg-white/[0.08] text-[#1A202C] dark:text-[#F0F4F8] text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-200 hover:bg-[#2C5282]/15"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453]" />
                    {t.nav.signInProviders}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openCreateModal();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-[0_12px_28px_rgba(214,158,46,0.4)]"
                >
                  + {t.nav.createContent}
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Workspace Body: Floating Glassy Sidebar (70% Transparency) + Smoothly Animated Main Viewport */}
      <div className="relative z-10 flex-1 max-w-[1400px] w-full mx-auto px-3 sm:px-6 lg:px-8 pb-10 pt-4 sm:pt-5 flex gap-4 lg:gap-6">
        {/* Desktop Floating Glassy Sidebar Rail (70% Transparent) */}
        <aside
          aria-label={t.nav.openMenu}
          className="hidden lg:flex flex-col items-center gap-3 sticky top-24 self-start shrink-0 p-2 rounded-3xl bg-white/30 dark:bg-[#1A202C]/30 backdrop-blur-2xl border border-[#2C5282]/22 dark:border-white/15 shadow-[0_12px_36px_rgba(44,82,130,0.12)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.48)] transition-all duration-300 hover:border-[#D69E2E]/60 hover:shadow-[0_18px_46px_rgba(44,82,130,0.22)] z-30"
        >
          {navItems.map((item) => {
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
                      ? 'text-white dark:text-[#1A202C] shadow-[0_0_22px_rgba(44,82,130,0.4)] group-hover:shadow-[0_0_28px_rgba(214,158,46,0.55)]'
                      : 'bg-white/45 dark:bg-white/[0.08] border border-[#2C5282]/22 dark:border-white/15 text-[#2C5282] dark:text-[#F0F4F8]/80 group-hover:text-white group-hover:bg-[#2C5282] dark:group-hover:bg-[#2C5282] group-hover:border-[#D69E2E] group-hover:shadow-[0_0_24px_rgba(214,158,46,0.45)]'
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
                      className="absolute inset-0 rounded-full bg-[#2C5282] dark:bg-[#D69E2E] shadow-lg shadow-[#1A202C]/25"
                    />
                  )}
                  <Icon
                    className="relative z-10 w-[18px] h-[18px]"
                    strokeWidth={1.9}
                  />
                </motion.div>

                {/* Prominent Floating Label on Hover */}
                <span className="pointer-events-none absolute left-full ml-3.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap bg-[#1A202C]/95 dark:bg-[#F0F4F8]/95 text-[#F0F4F8] dark:text-[#1A202C] border border-[#D69E2E]/50 shadow-[0_10px_26px_rgba(44,82,130,0.3)] backdrop-blur-xl opacity-0 -translate-x-1.5 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 z-50">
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
