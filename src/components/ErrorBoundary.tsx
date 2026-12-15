import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { FirestoreErrorInfo } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  detail: string | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', detail: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    try {
      const parsed = JSON.parse(error.message) as Partial<FirestoreErrorInfo>;
      if (parsed && typeof parsed.error === 'string' && parsed.operationType) {
        return {
          hasError: true,
          message: 'Terjadi kendala izin atau koneksi pada database Firestore.',
          detail: `${parsed.operationType.toUpperCase()} (${parsed.path ?? 'root'}): ${parsed.error}`,
        };
      }
    } catch {
      // Not a JSON FirestoreErrorInfo payload
    }

    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
      detail: null,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#141A24] text-[#F0F4F8] p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#1A202C]/90 backdrop-blur-2xl border border-[#2C5282]/40 p-7 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#D69E2E]/15 border border-[#D69E2E]/40 text-[#F6C453] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-lg font-bold text-[#F0F4F8]">
              Ups, Terjadi Kendala
            </h1>
            <p className="text-xs sm:text-sm text-[#F0F4F8]/75 leading-relaxed">
              {this.state.message}
            </p>
            {this.state.detail && (
              <div className="rounded-xl bg-[#141A24]/80 border border-white/10 px-3 py-2 text-[11px] font-mono text-[#F0F4F8]/65 break-words text-left">
                {this.state.detail}
              </div>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(44,82,130,0.4)]"
            >
              <RefreshCw className="w-4 h-4" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
