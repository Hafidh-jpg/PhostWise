import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { getLocalizedAuthError, useAuth } from '../context/AuthContext';
import { usePostwise } from '../context/PostwiseContext';
import { fmt } from '../i18n/translations';

interface AuthErrorAlertProps {
  className?: string;
}

export function AuthErrorAlert({ className = '' }: AuthErrorAlertProps) {
  const { authError, authErrorCode, clearAuthError } = useAuth();
  const { t } = usePostwise();
  const [copiedDomain, setCopiedDomain] = useState(false);

  const localizedError = getLocalizedAuthError(authErrorCode, authError, t.auth);
  if (!localizedError) return null;

  const currentDomain =
    typeof window !== 'undefined' ? window.location.hostname : '';

  const handleCopyDomain = async () => {
    if (!currentDomain) return;
    try {
      await navigator.clipboard.writeText(currentDomain);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  return (
    <div
      className={`rounded-2xl bg-red-500/12 border border-red-400/35 px-4 py-3 text-xs text-red-700 dark:text-red-200 space-y-2 ${className}`}
    >
      <div className="flex items-start gap-2 font-semibold leading-relaxed">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span className="min-w-0 break-words">{localizedError}</span>
      </div>

      {authErrorCode === 'auth/unauthorized-domain' && currentDomain && (
        <div className="pl-6 space-y-2">
          <p className="text-[11px] opacity-90 leading-relaxed break-words">
            {fmt(t.auth.unauthorizedDomainTip, { domain: currentDomain })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 font-mono text-[11px] break-all">
              {currentDomain}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyDomain()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-white/10 border border-red-400/30 text-[11px] font-semibold hover:bg-white dark:hover:bg-white/20 transition-colors"
            >
              {copiedDomain ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  {t.auth.domainCopied}
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  {t.auth.copyDomainBtn}
                </>
              )}
            </button>
            <a
              href="https://console.firebase.google.com/project/eco-gear-pdrm3/authentication/settings"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600/15 hover:bg-red-600/25 text-[11px] font-semibold transition-colors"
            >
              Firebase Console
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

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
  );
}

interface WorkspaceEmailAuthFormProps {
  mode: 'login' | 'register';
  onModeChange?: (mode: 'login' | 'register') => void;
  defaultRole?: string;
  onSuccess?: () => void;
  compact?: boolean;
}

export function WorkspaceEmailAuthForm({
  mode,
  onModeChange,
  defaultRole,
  onSuccess,
  compact = false,
}: WorkspaceEmailAuthFormProps) {
  const {
    authLoadingAction,
    clearAuthError,
    loginWithEmail,
    registerWithEmail,
  } = useAuth();
  const { settings, t } = usePostwise();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isSubmitting =
    authLoadingAction === 'login' || authLoadingAction === 'register';
  const isBusy = authLoadingAction !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const trimmedEmail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setLocalError(t.auth.errInvalidEmail);
      return;
    }
    if (password.length < 6) {
      setLocalError(t.auth.errWeakPassword);
      return;
    }

    const ok =
      mode === 'register'
        ? await registerWithEmail({
            email: trimmedEmail,
            password,
            displayName: displayName.trim() || undefined,
            role: defaultRole?.trim() || settings.role,
            timezone: settings.timezone,
            theme: settings.theme,
            language: settings.language,
          })
        : await loginWithEmail({
            email: trimmedEmail,
            password,
          });

    if (ok) {
      setPassword('');
      onSuccess?.();
    }
  };

  const inputClass =
    'w-full rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/70 dark:bg-[#141A24]/90 pl-9 pr-3.5 py-2.5 text-xs sm:text-sm text-[#1A202C] dark:text-[#F0F4F8] placeholder:text-[#64748B] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#2C5282]/40 transition-colors';

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
      {onModeChange && (
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F0F4F8] dark:bg-white/[0.05] border border-[#2C5282]/15 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              clearAuthError();
              onModeChange('login');
            }}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
              mode === 'login'
                ? 'bg-[#2C5282] text-white shadow-sm'
                : 'text-[#4A5568] dark:text-white/70 hover:text-[#1A202C] dark:hover:text-white'
            }`}
          >
            {t.auth.loginTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              clearAuthError();
              onModeChange('register');
            }}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
              mode === 'register'
                ? 'bg-[#2C5282] text-white shadow-sm'
                : 'text-[#4A5568] dark:text-white/70 hover:text-[#1A202C] dark:hover:text-white'
            }`}
          >
            {t.auth.createTab}
          </button>
        </div>
      )}

      {mode === 'register' && (
        <div>
          <label className="block text-[11px] font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1">
            {t.auth.nameLabel}
          </label>
          <div className="relative">
            <UserIcon className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={displayName}
              maxLength={120}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t.auth.namePlaceholder}
              className={inputClass}
              disabled={isBusy}
            />
          </div>
        </div>
      )}

      <div className={compact ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'space-y-3'}>
        <div>
          <label className="block text-[11px] font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1">
            {t.auth.emailLabel}
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder}
              className={inputClass}
              disabled={isBusy}
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1">
            {t.auth.passwordLabel}
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              maxLength={128}
              autoComplete={
                mode === 'register' ? 'new-password' : 'current-password'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.auth.passwordPlaceholder}
              className={`${inputClass} pr-10`}
              disabled={isBusy}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#4A5568] dark:text-white/60 hover:text-[#1A202C] dark:hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {localError && (
        <div className="rounded-xl bg-red-500/12 border border-red-400/35 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{localError}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
        <span className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/75 leading-snug">
          {t.auth.worksAnyDomainHint}
        </span>

        <button
          type="submit"
          disabled={isBusy}
          className="h-10 px-4 sm:px-5 rounded-xl bg-gradient-to-r from-[#2C5282] to-[#1E3A5F] hover:from-[#1E3A5F] hover:to-[#152844] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm shadow-[#1A202C]/25 transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {mode === 'register' ? t.auth.emailRegisterBtn : t.auth.emailLoginBtn}
        </button>
      </div>
    </form>
  );
}
