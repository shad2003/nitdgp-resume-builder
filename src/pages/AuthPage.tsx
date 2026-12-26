import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import nitdgpLogo from '../assets/NIT_Durgapur_Logo.png';
import { isVerifiedUser, useAuthStore } from '../store/useAuthStore';
import { ThemeToggle } from '../components/ui/ThemeToggle';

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

function sanitizeRedirect(raw: string | null): string {
  if (!raw) return '/dashboard';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/dashboard';
  }
  return trimmed;
}

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = sanitizeRedirect(
    searchParams.get('redirect') || searchParams.get('next')
  );

  const { user, loading, error, clearMessages, signInWithGoogle } =
    useAuthStore();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    clearMessages();
  }, [clearMessages]);

  useEffect(() => {
    if (!loading && isVerifiedUser(user)) {
      navigate(nextPath, { replace: true });
    }
  }, [user, loading, nextPath, navigate]);

  const handleGoogle = async () => {
    setSubmitting(true);
    const ok = await signInWithGoogle();
    setSubmitting(false);
    if (ok) navigate(nextPath, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="h-16 px-5 flex items-center justify-between border-b border-[#1E293B] bg-[#090D16]/85 backdrop-blur-md">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white p-0.5 border border-slate-700 overflow-hidden shrink-0">
            <img
              src={nitdgpLogo}
              alt="NIT Durgapur Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <span className="text-sm font-bold text-white block leading-none">
              NIT DGP Resume Builder
            </span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              Official A4 CV Studio
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/builder"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-[#1E293B] hover:border-violet-500/50 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Builder (Guest)</span>
            <span className="sm:hidden">Builder</span>
          </Link>
        </div>
      </header>

      {/* Main Centered Google-Only Auth Card */}
      <main className="flex-1 flex items-center justify-center p-5 relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-30"
          style={{
            background:
              'radial-gradient(ellipse 50% 60% at 50% 20%, rgba(124, 58, 237, 0.45), transparent 72%)',
          }}
        />

        <div className="relative w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#0F172A] shadow-2xl p-7 sm:p-8 space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-14 h-14 mx-auto rounded-full bg-white p-1 border border-slate-700 shadow-md overflow-hidden">
              <img
                src={nitdgpLogo}
                alt="NIT Durgapur Crest"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              Sign in with Google
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
              Save multiple NIT Durgapur resumes, auto-sync across devices, and
              export print-ready A4 PDFs with your verified Google account.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed"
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
              <span>Verified Google account • Zero passwords stored</span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#1E293B] text-center">
            <p className="text-xs text-slate-400">
              Want to try the studio first?{' '}
              <Link
                to="/builder"
                className="text-violet-400 hover:text-violet-300 font-medium underline underline-offset-2"
              >
                Continue with local draft
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
