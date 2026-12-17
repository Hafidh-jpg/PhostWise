import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Sun,
  Moon,
  RotateCcw,
  Upload,
  Globe,
  BellRing,
  User,
  Settings,
  Cog,
  ShieldCheck,
  LogOut,
  Languages,
  Trash2,
} from 'lucide-react';
import {
  getProviderDisplayName,
  useAuth,
} from '../context/AuthContext';
import { usePostwise } from '../context/PostwiseContext';
import { AuthProviderButtons } from '../components/AuthButtons';
import {
  AuthErrorAlert,
  WorkspaceEmailAuthForm,
} from '../components/WorkspaceAuthForm';
import {
  ScrollItem,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import { DEFAULT_AVATAR_URL } from '../data/seedData';
import { fmt, LANGUAGE_OPTIONS } from '../i18n/translations';
import type { AppLanguage } from '../types';

const TIMEZONES = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT — UTC-5)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST/PDT — UTC-8)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST — UTC+0)' },
  { value: 'Europe/Paris', label: 'Europe/Paris (CET/CEST — UTC+1)' },
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB — UTC+7)' },
  { value: 'Asia/Makassar', label: 'Asia/Makassar (WITA — UTC+8)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT — UTC+8)' },
  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (WIT — UTC+9)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST — UTC+9)' },
];

export function SettingsPage() {
  const {
    settings,
    t,
    cloudSynced,
    cloudSyncing,
    updateSettings,
    clearWorkspace,
    resetDemoData,
  } = usePostwise();
  const {
    user,
    profile,
    authLoadingProvider,
    signInWithProvider,
    signOutUser,
  } = useAuth();

  const [name, setName] = useState(settings.name);
  const [role, setRole] = useState(settings.role);
  const [avatarUrl, setAvatarUrl] = useState(settings.avatarUrl);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [savedToast, setSavedToast] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showGearIntro, setShowGearIntro] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    setName(settings.name);
    setRole(settings.role);
    setAvatarUrl(settings.avatarUrl);
    setTimezone(settings.timezone);
  }, [settings.avatarUrl, settings.name, settings.role, settings.timezone]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowGearIntro(false);
    }, 650);
    return () => window.clearTimeout(timer);
  }, []);

  const showToast = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(''), 3000);
  };

  const handleLanguageChange = (langCode: AppLanguage, nativeName: string) => {
    updateSettings({ language: langCode });
    showToast(fmt(t.settings.toastLanguage, { lang: nativeName }));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      name: name.trim() || 'User',
      role: role.trim() || 'Social Media & PR Lead',
      avatarUrl: avatarUrl.trim() || DEFAULT_AVATAR_URL,
      timezone,
    });
    showToast(t.settings.toastSaved);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        updateSettings({ avatarUrl: reader.result });
        showToast(t.settings.toastPhoto);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearWorkspace = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setConfirmReset(false);
      return;
    }
    clearWorkspace();
    setConfirmClear(false);
    showToast(t.settings.toastCleared);
  };

  const handleResetDemo = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setConfirmClear(false);
      return;
    }
    resetDemoData();
    setName(user?.displayName || 'User');
    setRole('Social Media & PR Lead');
    setAvatarUrl(user?.photoURL || DEFAULT_AVATAR_URL);
    setTimezone('Asia/Jakarta');
    setConfirmReset(false);
    showToast(t.settings.toastReset);
  };

  const notificationItems: Array<{
    key: keyof typeof settings.notifications;
    title: string;
    desc: string;
  }> = [
    {
      key: 'scheduleReminder',
      title: t.settings.notifItems.scheduleReminder[0],
      desc: t.settings.notifItems.scheduleReminder[1],
    },
    {
      key: 'optimalTimeAlert',
      title: t.settings.notifItems.optimalTimeAlert[0],
      desc: t.settings.notifItems.optimalTimeAlert[1],
    },
    {
      key: 'revisionAlert',
      title: t.settings.notifItems.revisionAlert[0],
      desc: t.settings.notifItems.revisionAlert[1],
    },
    {
      key: 'weeklyDigest',
      title: t.settings.notifItems.weeklyDigest[0],
      desc: t.settings.notifItems.weeklyDigest[1],
    },
  ];

  const glassCard =
    'rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-[#D69E2E]/65 dark:hover:border-[#D69E2E]/55 hover:shadow-[0_18px_42px_-8px_rgba(44,82,130,0.2)] dark:hover:shadow-[0_20px_48px_-8px_rgba(44,82,130,0.35)]';
  const inputClass =
    'w-full rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/65 dark:bg-[#141A24]/85 px-3.5 py-2.5 text-sm text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35';

  return (
    <AnimatePresence mode="wait">
      {showGearIntro ? (
        <motion.div
          key="settings-gear-intro"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`max-w-4xl mx-auto min-h-[420px] ${glassCard} flex flex-col items-center justify-center p-8`}
        >
          <div className="relative flex items-center justify-center w-28 h-24">
            <div className="absolute inset-0 rounded-full bg-[#2C5282]/20 dark:bg-[#D69E2E]/20 blur-2xl" />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{
                repeat: Infinity,
                duration: 1.8,
                ease: 'linear',
              }}
              className="relative z-10 -mr-2 text-[#2C5282] dark:text-[#63B3ED]"
            >
              <Settings className="w-16 h-16" strokeWidth={1.6} />
            </motion.div>
            <motion.div
              animate={{ rotate: -360 }}
              transition={{
                repeat: Infinity,
                duration: 1.2,
                ease: 'linear',
              }}
              className="relative z-10 mt-8 text-[#D69E2E] dark:text-[#F6C453]"
            >
              <Cog className="w-10 h-10" strokeWidth={1.8} />
            </motion.div>
          </div>
          <p className="mt-4 text-sm font-semibold tracking-wide text-[#1A202C] dark:text-[#F0F4F8]">
            {t.settings.loadingTitle}
          </p>
          <p className="mt-1 text-xs text-[#4A5568] dark:text-[#F0F4F8]/60">
            {t.settings.loadingSub}
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="settings-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl mx-auto space-y-6"
        >
          {savedToast && (
            <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/35 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300 backdrop-blur-md flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              {savedToast}
            </div>
          )}

          <ScrollStagger className="space-y-6" stagger={0.09}>
            {/* Connected OAuth Account (Google, Microsoft, Apple) */}
            <ScrollItem>
              <section className={`${glassCard} p-5 sm:p-6 space-y-4`}>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#2C5282]/12 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                      <ScrollWords
                        key={`acc-${settings.language}`}
                        text={t.settings.accountHeading}
                      />
                    </h2>
                  </div>

                  {user ? (
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      className="h-8 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-red-400/35 bg-red-500/10 text-red-600 dark:text-red-300 text-xs font-semibold hover:bg-red-500/20 transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5 shrink-0" />
                      {t.nav.signOut}
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F0F4F8] dark:bg-white/10 text-[#475569] dark:text-[#CBD5E1]/85 border border-[#2C5282]/15 dark:border-white/10">
                      {t.settings.guestBadge}
                    </span>
                  )}
                </div>

                {user ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#2C5282]/20 dark:border-white/12 bg-[#F0F4F8]/80 dark:bg-white/[0.04] p-4">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#2C5282] dark:text-[#F6C453]">
                        {fmt(t.settings.connectedVia, {
                          provider: getProviderDisplayName(
                            profile?.providerId ||
                              user.providerData[0]?.providerId
                          ),
                        })}
                      </div>
                      <div className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8] truncate mt-0.5">
                        {user.displayName || settings.name}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 truncate">
                        {user.email || t.nav.connectedAccount}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold whitespace-nowrap">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      {cloudSyncing && !cloudSynced
                        ? t.settings.firestoreSyncing
                        : t.settings.firestoreSync}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80">
                    {t.settings.accountPrompt}
                  </p>
                )}

                {!user && (
                  <WorkspaceEmailAuthForm
                    mode={authMode}
                    onModeChange={setAuthMode}
                    compact
                  />
                )}

                <AuthErrorAlert />

                {!user && (
                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-[#2C5282]/15 dark:border-white/10" />
                    <span className="shrink-0 mx-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#CBD5E1]/65">
                      {t.auth.orOauthDivider}
                    </span>
                    <div className="flex-grow border-t border-[#2C5282]/15 dark:border-white/10" />
                  </div>
                )}

                <AuthProviderButtons
                  loadingProvider={authLoadingProvider}
                  onSelect={(provider) => void signInWithProvider(provider)}
                  variant="compact"
                  mode="continue"
                  activeProviderId={
                    profile?.providerId ||
                    user?.providerData[0]?.providerId ||
                    null
                  }
                />
              </section>
            </ScrollItem>

            {/* Language Selector for Global PR Teams */}
            <ScrollItem>
              <section className={`${glassCard} p-5 sm:p-6 space-y-4`}>
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#2C5282]/12 dark:border-white/10">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Languages className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                      <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                        <ScrollWords
                          key={`lang-${settings.language}`}
                          text={t.settings.langHeading}
                        />
                      </h2>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-1">
                      {t.settings.langSubtitle}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 items-stretch">
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const isSelected = settings.language === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() =>
                          handleLanguageChange(opt.code, opt.nativeName)
                        }
                        aria-pressed={isSelected}
                        className={`group h-full p-3.5 rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D69E2E]/75 hover:shadow-[0_14px_30px_rgba(44,82,130,0.2)] flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#2C5282] bg-[#F0F4F8] dark:bg-[#2C5282]/25 dark:border-[#D69E2E]/70 shadow-[0_10px_24px_rgba(44,82,130,0.16)]'
                            : 'border-[#2C5282]/18 dark:border-white/10 bg-[#F0F4F8]/45 dark:bg-white/[0.03] hover:bg-[#F0F4F8]/90 dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold tracking-wider ${
                              isSelected
                                ? 'bg-[#2C5282] text-white dark:bg-[#D69E2E] dark:text-[#1A202C]'
                                : 'bg-[#DCE7F3] dark:bg-white/10 text-[#2C5282] dark:text-[#F0F4F8]/85'
                            }`}
                          >
                            {opt.shortCode}
                          </span>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#975A16] dark:text-[#F6C453]">
                              <Check className="w-3 h-3 shrink-0" />
                              {t.settings.langActive}
                            </span>
                          )}
                        </div>
                        <div className="mt-3">
                          <div className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                            {opt.nativeName}
                          </div>
                          <div className="text-[11px] leading-snug text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
                            {opt.regionLabel}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </ScrollItem>

            {/* Profile & Timezone */}
            <ScrollItem>
              <form
                onSubmit={handleSaveProfile}
                className={`${glassCard} p-5 sm:p-6 space-y-5`}
              >
                <div className="flex items-center gap-2 pb-3 border-b border-[#2C5282]/12 dark:border-white/10">
                  <User className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                    <ScrollWords
                      key={`prof-${settings.language}`}
                      text={t.settings.profileHeading}
                    />
                  </h2>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                  <img
                    src={avatarUrl || DEFAULT_AVATAR_URL}
                    alt={name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-2xl object-cover border border-[#2C5282]/25 dark:border-white/15 shrink-0"
                  />

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85">
                      {t.settings.profilePhoto}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/75 dark:bg-white/[0.06] text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] cursor-pointer hover:border-[#D69E2E]/75 transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-md">
                        <Upload className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453]" />
                        {t.settings.uploadPhoto}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setAvatarUrl(DEFAULT_AVATAR_URL)}
                        className="px-3 py-2 rounded-xl text-xs font-medium text-[#4A5568] dark:text-[#F0F4F8]/70 hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-all duration-200 hover:-translate-y-0.5 hover:scale-105"
                      >
                        {t.settings.defaultPhoto}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                      {t.settings.displayName}
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={inputClass}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                      {t.settings.roleLabel}
                    </label>
                    <input
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453]" />
                    {t.settings.timezoneLabel}
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full sm:w-96 max-w-full rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/65 dark:bg-[#141A24]/85 px-3.5 py-2.5 text-sm text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-[0_10px_24px_rgba(44,82,130,0.35)] shadow-sm shadow-[#1A202C]/20"
                  >
                    <Check className="w-4 h-4" />
                    {t.settings.saveProfile}
                  </button>
                </div>
              </form>
            </ScrollItem>

            {/* Theme Selection */}
            <ScrollItem>
              <section className={`${glassCard} p-5 sm:p-6 space-y-4`}>
                <div>
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                    <ScrollWords
                      key={`theme-${settings.language}`}
                      text={t.settings.themeHeading}
                    />
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
                    {t.settings.themeSub}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'light' })}
                    className={`p-4 rounded-2xl border text-left flex items-center gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D69E2E]/75 hover:shadow-[0_14px_30px_rgba(44,82,130,0.2)] ${
                      settings.theme === 'light'
                        ? 'border-[#2C5282] bg-[#F0F4F8] dark:bg-[#2C5282]/20'
                        : 'border-[#2C5282]/18 dark:border-white/10 hover:bg-[#F0F4F8]/70 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="p-2.5 rounded-xl bg-[#F0F4F8] text-[#D69E2E] border border-[#2C5282]/20 shrink-0">
                      <Sun className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                        {t.settings.themeLightTitle}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1]/80">
                        {t.settings.themeLightDesc}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'dark' })}
                    className={`p-4 rounded-2xl border text-left flex items-center gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D69E2E]/75 hover:shadow-[0_14px_30px_rgba(44,82,130,0.22)] ${
                      settings.theme === 'dark'
                        ? 'border-[#D69E2E] bg-[#F0F4F8] dark:bg-[#2C5282]/25'
                        : 'border-[#2C5282]/18 dark:border-white/10 hover:bg-[#F0F4F8]/70 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="p-2.5 rounded-xl bg-[#1A202C] text-[#F6C453] border border-[#D69E2E]/45 shrink-0">
                      <Moon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                        {t.settings.themeDarkTitle}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1]/80">
                        {t.settings.themeDarkDesc}
                      </div>
                    </div>
                  </button>
                </div>
              </section>
            </ScrollItem>

            {/* Notification Preferences */}
            <ScrollItem>
              <section className={`${glassCard} p-5 sm:p-6 space-y-4`}>
                <div className="flex items-center gap-2 pb-3 border-b border-[#2C5282]/12 dark:border-white/10">
                  <BellRing className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                    <ScrollWords
                      key={`notif-${settings.language}`}
                      text={t.settings.notifHeading}
                    />
                  </h2>
                </div>

                <div className="divide-y divide-[#2C5282]/12 dark:divide-white/10">
                  {notificationItems.map((item) => {
                    const enabled = settings.notifications[item.key];
                    return (
                      <div
                        key={item.key}
                        className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 sm:gap-4 px-2 sm:px-2.5 -mx-2 sm:-mx-2.5 rounded-xl hover:bg-[#F0F4F8]/80 dark:hover:bg-white/[0.05] transition-all duration-200"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#1A202C] dark:text-[#F0F4F8]">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5 leading-relaxed">
                            {item.desc}
                          </p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          onClick={() =>
                            updateSettings({
                              notifications: {
                                ...settings.notifications,
                                [item.key]: !enabled,
                              },
                            })
                          }
                          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-all duration-200 hover:scale-105 ${
                            enabled
                              ? 'bg-[#2C5282] dark:bg-[#D69E2E]'
                              : 'bg-[#CBD5E1] dark:bg-white/15'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                              enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </ScrollItem>

            {/* Workspace Data: Clear Empty or Restore Demo */}
            <ScrollItem>
              <section
                className={`${glassCard} p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4`}
              >
                <div className="min-w-0">
                  <h2 className="text-sm font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                    <ScrollWords
                      key={`reset-${settings.language}`}
                      text={t.settings.resetHeading}
                    />
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5 max-w-xl">
                    {t.settings.resetSub}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full md:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={handleClearWorkspace}
                    className={`h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md whitespace-nowrap ${
                      confirmClear
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'border border-red-400/40 text-red-600 dark:text-red-300 hover:bg-red-500/10'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    {confirmClear ? t.settings.clearConfirm : t.settings.clearBtn}
                  </button>

                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className={`h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md whitespace-nowrap ${
                      confirmReset
                        ? 'bg-[#2C5282] text-white hover:bg-[#1E3A5F]'
                        : 'border border-[#2C5282]/22 dark:border-white/15 text-[#1A202C] dark:text-[#F0F4F8]/90 hover:bg-[#F0F4F8] dark:hover:bg-white/10'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    {confirmReset ? t.settings.resetConfirm : t.settings.resetBtn}
                  </button>
                </div>
              </section>
            </ScrollItem>
          </ScrollStagger>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
