import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, Timestamp } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CreditCard,
  Database,
  ExternalLink,
  LayoutGrid,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import nitdgpLogo from '../assets/NIT_Durgapur_Logo.png';
import { db } from '../lib/firebase';
import { isVerifiedUser, useAuthStore } from '../store/useAuthStore';
import { ThemeToggle } from '../components/ui/ThemeToggle';

const GA_MEASUREMENT_ID =
  (import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined) ||
  'G-3RKVXKFZ99';

interface AppMetricsSummary {
  [key: string]: unknown;
  updatedAt?: unknown;
}

function formatMetricLabel(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatMetricValue(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toLocaleString();
  }
  if (typeof value === 'number') {
    return value.toLocaleString();
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'string') {
    return value;
  }
  return JSON.stringify(value);
}

export const AdminPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAdmin = useAuthStore((s) => s.isAdmin);
  const authLoading = useAuthStore((s) => s.loading);
  const refreshAuthClaims = useAuthStore((s) => s.refreshAuthClaims);

  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [metricsSummary, setMetricsSummary] =
    useState<AppMetricsSummary | null>(null);
  const [refreshingClaims, setRefreshingClaims] = useState(false);

  // Redirect unauthenticated users only after Firebase auth + claims finish loading
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=/admin', { replace: true });
    }
  }, [authLoading, user, navigate]);

  const fetchMetricsSummary = useCallback(async () => {
    if (!isVerifiedUser(user) || !isAdmin) return;
    setMetricsLoading(true);
    setMetricsError(null);
    try {
      const snap = await getDoc(doc(db, 'app_metrics', 'summary'));
      if (!snap.exists()) {
        setMetricsSummary(null);
      } else {
        setMetricsSummary(snap.data() as AppMetricsSummary);
      }
    } catch (err) {
      if (err instanceof FirebaseError && err.code === 'permission-denied') {
        setMetricsError(
          'Permission denied reading app_metrics/summary. Ensure firestore.rules is published and your token has the admin claim.'
        );
      } else {
        setMetricsError(
          err instanceof Error
            ? err.message
            : 'Unable to fetch aggregated metrics.'
        );
      }
    } finally {
      setMetricsLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      void fetchMetricsSummary();
    }
  }, [authLoading, user, isAdmin, fetchMetricsSummary]);

  const handleRefreshClaims = async () => {
    setRefreshingClaims(true);
    const updatedAdmin = await refreshAuthClaims();
    setRefreshingClaims(false);
    if (updatedAdmin) {
      void fetchMetricsSummary();
    }
  };

  // Hold render cleanly while Firebase Auth + custom claims resolve (no redirect/403 flash)
  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
      </div>
    );
  }

  // Neutral 403 / Not Found screen for signed-in non-admin or unverified users
  if (!isVerifiedUser(user) || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#0F172A] shadow-2xl p-7 text-center space-y-4">
          <div className="text-4xl font-extrabold tracking-tight text-slate-500">
            404
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-white">Page not found</h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              The page you are looking for does not exist or is unavailable.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Back to Dashboard
            </Link>
            <Link
              to="/builder"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#334155] bg-[#090D16] hover:border-slate-500 text-xs font-medium text-slate-200 transition-colors"
            >
              Open Builder
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const metricEntries = metricsSummary
    ? Object.entries(metricsSummary).filter(
        ([k, v]) => k !== 'updatedAt' && v !== undefined && v !== null
      )
    : [];

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 h-16 px-5 border-b border-[#1E293B] bg-[#090D16]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-white p-0.5 border border-slate-700 overflow-hidden shrink-0">
              <img
                src={nitdgpLogo}
                alt="NIT Durgapur Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white truncate">
                  Operations & Analytics
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-600/20 border border-violet-500/40 text-[10px] font-semibold text-violet-300">
                  <ShieldCheck className="w-3 h-3" />
                  Admin
                </span>
              </div>
              <span className="text-[11px] text-slate-400 block truncate">
                Aggregate-only telemetry • Student CV contents never queried
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              disabled={refreshingClaims}
              onClick={() => void handleRefreshClaims()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1E293B] bg-[#0F172A] hover:border-violet-500/50 text-xs font-medium text-slate-200 transition-colors disabled:opacity-50"
              title="Force refresh Firebase ID token claims"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-violet-400 ${
                  refreshingClaims ? 'animate-spin' : ''
                }`}
              />
              Refresh Token
            </button>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1E293B] bg-[#0F172A] hover:border-violet-500/50 text-xs font-medium text-slate-200 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-10 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Admin Operations Shell
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Privacy-safe operational view backed by Firebase Custom Claims. This
            dashboard never queries or lists individual{' '}
            <code className="text-slate-300">users</code> or{' '}
            <code className="text-slate-300">users/{'{uid}'}/resumes</code>{' '}
            documents.
          </p>
        </div>

        {/* Cards Grid */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {/* Card 1: Traffic & Active Users (GA4) */}
          <section className="rounded-2xl border border-[#1E293B] bg-[#0F172A] p-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-600/15 border border-violet-500/35 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-5 h-5 text-violet-300" />
                </div>
                <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-full bg-[#090D16] border border-[#1E293B] text-slate-300">
                  {GA_MEASUREMENT_ID}
                </span>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-white">
                  Traffic & Active Users
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  View real-time visits, DAU/WAU trends, device splits, and
                  event funnels directly in Google Analytics 4.
                </p>
              </div>
            </div>

            <a
              href="https://analytics.google.com/analytics/web/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
            >
              Open Google Analytics 4
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </section>

          {/* Card 2: Cloud Metrics Summary (app_metrics/summary) */}
          <section className="rounded-2xl border border-[#1E293B] bg-[#0F172A] p-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600/15 border border-indigo-500/35 flex items-center justify-center shrink-0">
                  <Database className="w-5 h-5 text-indigo-300" />
                </div>
                <button
                  type="button"
                  disabled={metricsLoading}
                  onClick={() => void fetchMetricsSummary()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#090D16] border border-[#1E293B] hover:border-violet-500/50 text-[11px] font-medium text-slate-300 hover:text-white transition-colors disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${metricsLoading ? 'animate-spin' : ''}`}
                  />
                  Refresh
                </button>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-white">
                  Cloud Metrics Summary
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                  app_metrics/summary
                </p>
              </div>

              {metricsLoading ? (
                <div className="rounded-xl border border-[#1E293B] bg-[#090D16] p-4 flex items-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                  Loading aggregated metrics…
                </div>
              ) : metricsError ? (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 flex items-start gap-2 text-xs text-rose-200 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>{metricsError}</span>
                </div>
              ) : !metricsSummary ? (
                <div className="rounded-xl border border-dashed border-[#334155] bg-[#090D16] p-4 text-xs text-slate-400 leading-relaxed">
                  No aggregated metrics yet — populate via Admin SDK script or
                  Cloud Function.
                </div>
              ) : (
                <div className="rounded-xl border border-[#1E293B] bg-[#090D16] divide-y divide-[#1E293B]">
                  {metricEntries.length === 0 ? (
                    <div className="p-3 text-xs text-slate-400">
                      Summary document exists with no display fields yet.
                    </div>
                  ) : (
                    metricEntries.map(([key, value]) => (
                      <div
                        key={key}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="text-slate-400 truncate">
                          {formatMetricLabel(key)}
                        </span>
                        <span className="font-semibold font-mono text-white shrink-0">
                          {formatMetricValue(value)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {metricsSummary?.updatedAt ? (
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                Updated: {formatMetricValue(metricsSummary.updatedAt)}
              </div>
            ) : (
              <div className="text-[11px] text-slate-500">
                Read-only for admins • Writes blocked for all clients
              </div>
            )}
          </section>

          {/* Card 3: Payments & Revenue (Placeholder) */}
          <section className="rounded-2xl border border-[#1E293B] bg-[#0F172A] p-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 border border-[#334155] flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5 text-slate-400" />
                </div>
                <span className="text-[10.5px] font-medium px-2.5 py-0.5 rounded-full bg-slate-800/90 border border-[#334155] text-slate-300">
                  Not enabled yet
                </span>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-white">
                  Payments & Revenue
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Billing, order logs, and revenue analytics are not enabled for
                  this project yet. When added later, only verified backend
                  aggregates will appear here.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-[#334155] bg-[#090D16] px-3.5 py-2.5 text-[11px] text-slate-500">
              No payment gateway or pricing plans active.
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
