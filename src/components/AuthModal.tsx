import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react';
import { getLocalizedAuthError, useAuth } from '../context/AuthContext';
import { usePostwise } from '../context/PostwiseContext';
import { AuthProviderButtons } from './AuthButtons';

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    authLoadingProvider,
    authError,
    authErrorCode,
    clearAuthError,
    signInWithProvider,
  } = useAuth();
  const { t } = usePostwise();

  const localizedError = getLocalizedAuthError(authErrorCode, authError, t.auth);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, closeAuthModal]);

  return (
    <AnimatePresence>
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeAuthModal}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-white/95 dark:bg-[#1A202C]/95 backdrop-blur-2xl border border-[#2C5282]/20 dark:border-white/15 shadow-[0_24px_64px_rgba(26,32,44,0.4)]"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-[#1A202C] via-[#2C5282] to-[#1E3A5F] text-[#F0F4F8] flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F6C453] uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-[#D69E2E]" />
                  {t.auth.modalBadge}
                </div>
                <h2
                  id="auth-modal-title"
                  className="font-display text-xl font-bold mt-1 text-white"
                >
                  {t.auth.modalTitle}
                </h2>
                <p className="text-xs text-[#F0F4F8]/85 mt-1">
                  {t.auth.modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={closeAuthModal}
                disabled={authLoadingProvider !== null}
                aria-label={t.nav.closeMenu}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all duration-200 hover:scale-110 disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-4">
              {localizedError && (
                <div className="rounded-2xl bg-red-500/12 border border-red-400/35 px-4 py-3 text-xs text-red-700 dark:text-red-300 space-y-1.5">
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
                onSelect={(provider) => void signInWithProvider(provider)}
                variant="modal"
                mode="continue"
              />

              <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]/80 border-t border-[#2C5282]/12 dark:border-white/10">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                  {t.auth.securityBadge}
                </span>
                <button
                  type="button"
                  onClick={closeAuthModal}
                  className="font-semibold text-[#2C5282] dark:text-[#F6C453] hover:underline whitespace-nowrap"
                >
                  {t.auth.guestContinue}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
