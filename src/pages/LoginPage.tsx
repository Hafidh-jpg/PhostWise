import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  LogIn,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { getLocalizedAuthError, useAuth } from '../context/AuthContext';
import { usePostwise } from '../context/PostwiseContext';
import { useRouteHistory } from '../hooks/useRouteHistory';
import { PostwiseLogo } from '../components/PostwiseLogo';
import { AuthProviderButtons } from '../components/AuthButtons';
import { ScrollWords } from '../components/ScrollReveal';
import type { AuthProviderType } from '../firebase';

type AuthMode = 'register' | 'login';

const ROLE_PRESETS = [
  'Social Media & PR Lead',
  'Content Creator',
  'Digital Marketing Specialist',
  'Brand Strategist',
];

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canGoBack, canGoForward, goBack, goForward } = useRouteHistory();
  const {
    user,
    authReady,
    authLoadingProvider,
    authError,
    authErrorCode,
    clearAuthError,
    signInWithProvider,
    syncProfilePatch,
  } = useAuth();
  const { updateSettings, t } = usePostwise();

  const initialMode: AuthMode =
    searchParams.get('mode') === 'login' ? 'login' : 'register';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [selectedRole, setSelectedRole] = useState('Social Media & PR Lead');

  const localizedError = getLocalizedAuthError(authErrorCode, authError, t.auth);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'login' || paramMode === 'register') {
      setMode(paramMode);
    }
  }, [searchParams]);

  useEffect(() => {
    if (authReady && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [authReady, navigate, user]);

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    clearAuthError();
    setSearchParams({ mode: nextMode }, { replace: true });
  };

  const handleProviderSelect = async (provider: AuthProviderType) => {
    const ok = await signInWithProvider(provider);
    if (ok) {
      if (mode === 'register' && selectedRole.trim()) {
        const cleanRole = selectedRole.trim().slice(0, 80);
        updateSettings({ role: cleanRole });
        try {
          await syncProfilePatch({ role: cleanRole });
        } catch {
          // Best-effort role sync
        }
      }
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col bg-[#F0F4F8] dark:bg-[#141A24] text-[#1A202C] dark:text-[#F0F4F8] overflow-x-clip">
      {/* Slate Blue & Muted Gold Atmospheric Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-[#2C5282]/14 dark:bg-[#2C5282]/32 blur-3xl" />
        <div className="absolute top-1/3 right-0 w-[420px] h-[420px] rounded-full bg-[#D69E2E]/12 dark:bg-[#D69E2E]/14 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-[380px] h-[340px] rounded-full bg-[#2C5282]/12 dark:bg-[#1E3A5F]/35 blur-3xl" />
      </div>

      {/* Floating Glassy Navbar */}
      <header className="sticky top-3 sm:top-4 z-40 px-3 sm:px-6 pt-3 sm:pt-4">
        <div className="max-w-5xl mx-auto rounded-3xl border border-[#2C5282]/18 dark:border-white/15 bg-white/78 dark:bg-[#1A202C]/78 backdrop-blur-2xl shadow-[0_14px_40px_rgba(44,82,130,0.12)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.5)] px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-300 hover:border-[#2C5282]/45 dark:hover:border-[#D69E2E]/45">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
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
                className={`w-9 h-9 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-200 ${
                  canGoBack
                    ? 'border-[#2C5282]/22 dark:border-white/25 bg-[#F0F4F8]/80 dark:bg-white/10 text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#2C5282] hover:border-[#2C5282] hover:text-white hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(44,82,130,0.35)]'
                    : 'border-[#2C5282]/10 dark:border-white/10 bg-[#F0F4F8]/40 dark:bg-white/[0.04] text-[#64748B]/40 dark:text-white/25 cursor-not-allowed'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goForward}
                disabled={!canGoForward}
                title={t.nav.forward}
                aria-label={t.nav.forwardAria}
                className={`w-9 h-9 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-200 ${
                  canGoForward
                    ? 'border-[#2C5282]/22 dark:border-white/25 bg-[#F0F4F8]/80 dark:bg-white/10 text-[#1A202C] dark:text-[#F0F4F8] hover:bg-[#2C5282] hover:border-[#2C5282] hover:text-white hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(44,82,130,0.35)]'
                    : 'border-[#2C5282]/10 dark:border-white/10 bg-[#F0F4F8]/40 dark:bg-white/[0.04] text-[#64748B]/40 dark:text-white/25 cursor-not-allowed'
                }`}
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <Link
              to="/"
              aria-label="POSTWISE"
              className="flex items-center shrink-0 group transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.02] px-1 py-1"
            >
              <PostwiseLogo className="h-[22px] sm:h-[26px] w-auto transition-[filter] duration-200 group-hover:drop-shadow-[0_4px_12px_rgba(44,82,130,0.28)] dark:group-hover:drop-shadow-[0_4px_14px_rgba(246,196,83,0.35)]" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="h-9 px-3.5 sm:px-4 rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8] dark:bg-white/10 hover:bg-[#2C5282] hover:text-white dark:hover:bg-white/20 hover:border-[#2C5282] text-xs sm:text-sm font-semibold text-[#1A202C] dark:text-[#F0F4F8] transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
          >
            {t.auth.guestDemo}
          </button>
        </div>
      </header>

      {/* Main Centered Create Account / Login Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-3 sm:px-4 py-8 sm:py-10">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-lg rounded-3xl bg-white/88 dark:bg-[#1A202C]/88 backdrop-blur-2xl border border-[#2C5282]/18 dark:border-white/15 shadow-[0_24px_70px_rgba(44,82,130,0.16)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.65)] p-5 sm:p-8 space-y-5 sm:space-y-6 transition-all duration-300 hover:border-[#D69E2E]/50 hover:shadow-[0_28px_76px_rgba(44,82,130,0.24)]"
        >
          {/* Mode Switcher */}
          <div
            role="tablist"
            aria-label="Auth mode"
            className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.05] border border-[#2C5282]/15 dark:border-white/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => handleModeChange('register')}
              className={`relative py-2.5 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-colors duration-200 ${
                mode === 'register'
                  ? 'text-white'
                  : 'text-[#4A5568] dark:text-white/65 hover:text-[#1A202C] dark:hover:text-white'
              }`}
            >
              {mode === 'register' && (
                <motion.span
                  layoutId="authModePill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#2C5282] to-[#1E3A5F] shadow-md shadow-[#1A202C]/25"
                />
              )}
              <UserPlus className="relative z-10 w-4 h-4 shrink-0" />
              <span className="relative z-10">{t.auth.createTab}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => handleModeChange('login')}
              className={`relative py-2.5 px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-colors duration-200 ${
                mode === 'login'
                  ? 'text-white'
                  : 'text-[#4A5568] dark:text-white/65 hover:text-[#1A202C] dark:hover:text-white'
              }`}
            >
              {mode === 'login' && (
                <motion.span
                  layoutId="authModePill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#2C5282] to-[#1E3A5F] shadow-md shadow-[#1A202C]/25"
                />
              )}
              <LogIn className="relative z-10 w-4 h-4 shrink-0" />
              <span className="relative z-10">{t.auth.loginTab}</span>
            </button>
          </div>

          {/* Dynamic Title & Subtitle */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="space-y-2 text-center"
            >
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF6E4] dark:bg-[#D69E2E]/20 border border-[#D69E2E]/45 text-[11px] font-semibold text-[#975A16] dark:text-[#F6C453]">
                <Sparkles className="w-3.5 h-3.5 text-[#D69E2E]" />
                {mode === 'register' ? t.auth.createBadge : t.auth.loginBadge}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                <ScrollWords
                  key={`auth-title-${mode}-${t.auth.createTitle}`}
                  text={
                    mode === 'register' ? t.auth.createTitle : t.auth.loginTitle
                  }
                />
              </h1>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]/85 leading-relaxed max-w-md mx-auto">
                {mode === 'register'
                  ? t.auth.createSubtitle
                  : t.auth.loginSubtitle}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Optional Role Setup on Create Account */}
          <AnimatePresence initial={false}>
            {mode === 'register' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="rounded-2xl border border-[#2C5282]/15 dark:border-white/12 bg-[#F0F4F8]/80 dark:bg-white/[0.04] p-4 space-y-2.5">
                  <label
                    htmlFor="signup-role"
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#2C5282] dark:text-[#F6C453]"
                  >
                    <Briefcase className="w-3.5 h-3.5 text-[#D69E2E]" />
                    {t.auth.roleLabel}
                  </label>
                  <input
                    id="signup-role"
                    type="text"
                    value={selectedRole}
                    maxLength={80}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    placeholder={t.auth.rolePlaceholder}
                    className="w-full rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-white dark:bg-[#141A24]/90 px-3.5 py-2.5 text-xs sm:text-sm text-[#1A202C] dark:text-[#F0F4F8] placeholder:text-[#64748B] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#2C5282]/40"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {ROLE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSelectedRole(preset)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all duration-150 hover:scale-105 ${
                          selectedRole === preset
                            ? 'border-[#2C5282] bg-[#2C5282] text-white'
                            : 'border-[#2C5282]/18 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] text-[#4A5568] dark:text-white/70 hover:text-[#1A202C] dark:hover:text-white hover:border-[#2C5282]/40'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {localizedError && (
            <div className="rounded-2xl bg-red-500/15 border border-red-400/35 px-4 py-3 text-xs text-red-700 dark:text-red-200 space-y-1.5">
              <div className="flex items-start gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{localizedError}</span>
              </div>
              {authErrorCode === 'auth/operation-not-allowed' && (
                <p className="text-[11px] opacity-85 pl-6 leading-relaxed">
                  {t.auth.consoleHintPrefix} (<span className="font-mono">eco-gear-pdrm3</span>) →{' '}
                  <span className="font-semibold">Authentication → Sign-in method</span>
                  {t.auth.consoleHintMid}{' '}
                  <span className="font-semibold">Microsoft</span> /{' '}
                  <span className="font-semibold">Apple</span> {t.auth.consoleHintUri}{' '}
                  <span className="font-mono break-all">
                    https://eco-gear-pdrm3.firebaseapp.com/__/auth/handler
                  </span>
                </p>
              )}
              <button
                type="button"
                onClick={clearAuthError}
                className="pl-6 text-[11px] font-semibold underline hover:opacity-80"
              >
                {t.auth.closeMsg}
              </button>
            </div>
          )}

          <AuthProviderButtons
            loadingProvider={authLoadingProvider}
            onSelect={(provider) => void handleProviderSelect(provider)}
            variant="page"
            mode={mode === 'register' ? 'register' : 'login'}
          />

          <div className="text-center text-xs text-[#475569] dark:text-[#CBD5E1]/85">
            {mode === 'register' ? (
              <>
                {t.auth.haveAccount}{' '}
                <button
                  type="button"
                  onClick={() => handleModeChange('login')}
                  className="font-bold text-[#2C5282] dark:text-[#F6C453] hover:underline underline-offset-2 transition-colors"
                >
                  {t.auth.signInHere}
                </button>
              </>
            ) : (
              <>
                {t.auth.noAccount}{' '}
                <button
                  type="button"
                  onClick={() => handleModeChange('register')}
                  className="font-bold text-[#2C5282] dark:text-[#F6C453] hover:underline underline-offset-2 transition-colors"
                >
                  {t.auth.createNew}
                </button>
              </>
            )}
          </div>

          <div className="pt-4 border-t border-[#2C5282]/12 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#475569] dark:text-[#CBD5E1]/80">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
              {t.auth.securityBadge}
            </span>
            <Link
              to="/dashboard"
              className="font-semibold text-[#2C5282] dark:text-[#F6C453] hover:underline transition-colors whitespace-nowrap"
            >
              {t.auth.guestLink}
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
