import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Lock, ShieldCheck, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.5c-.24 1.27-.96 2.35-2.04 3.07l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.05H12z"
    />
    <path
      fill="#34A853"
      d="M12 22c2.76 0 5.08-.91 6.77-2.47l-3.3-2.56c-.91.61-2.08.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H2.85v2.64A10 10 0 0 0 12 22z"
    />
    <path
      fill="#4A90E2"
      d="M6.26 13.73A5.99 5.99 0 0 1 5.94 12c0-.6.11-1.18.32-1.73V7.63H2.85A10 10 0 0 0 2 12c0 1.61.39 3.13 1.07 4.37l3.19-2.64z"
    />
    <path
      fill="#FBBC05"
      d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 3 14.76 2 12 2A10 10 0 0 0 2.85 7.63l3.41 2.64C7.07 7.85 9.33 6.05 12 6.05z"
    />
  </svg>
);

export interface AuthGateModalProps {
  open: boolean;
  title?: string;
  description?: string;
  onClose: () => void;
  onAuthenticated: () => void;
}

export const AuthGateModal: React.FC<AuthGateModalProps> = ({
  open,
  title = 'Sign in to export your PDF & sync your resumes',
  description = 'Your current draft is safely preserved in this browser. Continue with Google to unlock PDF export and cloud sync.',
  onClose,
  onAuthenticated,
}) => {
  const { error, clearMessages, signInWithGoogle } = useAuthStore();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      clearMessages();
    }
  }, [open, clearMessages]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleGoogle = async () => {
    setSubmitting(true);
    const ok = await signInWithGoogle();
    setSubmitting(false);
    if (ok) {
      onAuthenticated();
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-gate-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#0F172A] shadow-2xl p-6 space-y-5 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign-in modal"
          className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2 pr-7">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-600/15 border border-violet-500/35 text-[10.5px] font-medium text-violet-300">
            <Lock className="w-3 h-3" />
            Google Sign-In Required
          </div>
          <h2
            id="auth-gate-modal-title"
            className="text-lg font-bold text-white tracking-tight leading-snug"
          >
            {title}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {description}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200 leading-relaxed"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleGoogle()}
            className="w-full py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center justify-center gap-3 shadow-lg shadow-violet-950/40 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                <GoogleMark />
              </span>
            )}
            {submitting ? 'Signing in…' : 'Continue with Google'}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Verified Google account • Your local draft stays intact</span>
          </div>
        </div>

        <div className="pt-2 border-t border-[#1E293B] flex justify-center">
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            Cancel and keep editing local draft
          </button>
        </div>
      </div>
    </div>
  );
};
