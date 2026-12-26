import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Eye,
  FilePlus2,
  Files,
  LayoutGrid,
  Loader2,
  PenLine,
  Printer,
  Redo2,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  UserCircle2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FirebaseError } from 'firebase/app';
import { useResumeStore } from '../store/useResumeStore';
import { isVerifiedUser, useAuthStore } from '../store/useAuthStore';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useCloudAutoSave } from '../hooks/useCloudAutoSave';
import { getCloudResume } from '../services/resumeCloud';
import { AuthGateModal } from '../components/auth/AuthGateModal';
import {
  DEFAULT_DRAWER_WIDTH,
  RailTab,
  RESUME_FONTS,
  ResumeFontId,
  StudioMode,
} from '../types/resume';
import { EditorDrawer } from '../components/studio/EditorDrawer';
import { PaginatedResume } from '../components/studio/PaginatedResume';
import { PhotoAdjusterModal } from '../components/studio/PhotoAdjusterModal';
import {
  InlineLinkPopover,
  LinkPopoverRequest,
} from '../components/studio/InlineLinkPopover';
import { subscribeLinkPopover } from '../components/studio/InlineField';

const RAIL_ITEMS: { id: RailTab; label: string; icon: React.ElementType }[] = [
  { id: 'content', label: 'Edit Content', icon: PenLine },
  { id: 'template', label: 'Template', icon: SlidersHorizontal },
  { id: 'pages', label: 'Pages', icon: Files },
  { id: 'account', label: 'Account', icon: UserCircle2 },
];

export const BuilderPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resumeIdParam = searchParams.get('resumeId');
  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.loading);
  const { retrySave } = useCloudAutoSave();

  const {
    totalPages,
    profile,
    settings,
    drawerWidth,
    activeResumeId,
    syncStatus,
    addPage,
    setDrawerWidth,
    updateSettings,
    updatePhotoTransform,
    resetPhotoTransform,
    loadResumeDocument,
  } = useResumeStore();

  const [cloudLoadState, setCloudLoadState] = useState<
    'idle' | 'loading' | 'error'
  >('idle');
  const [cloudLoadError, setCloudLoadError] = useState<string | null>(null);
  const [authGateOpen, setAuthGateOpen] = useState(false);
  const [showImportBanner, setShowImportBanner] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('nitdgp-resume-imported') === '1';
    } catch {
      return false;
    }
  });
  const pendingActionRef = useRef<(() => void) | null>(null);

  const dismissImportBanner = useCallback(() => {
    setShowImportBanner(false);
    try {
      window.sessionStorage.removeItem('nitdgp-resume-imported');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const requireAuth = useCallback(
    (action: () => void) => {
      if (isVerifiedUser(useAuthStore.getState().user)) {
        action();
        return;
      }
      pendingActionRef.current = action;
      setAuthGateOpen(true);
    },
    []
  );

  const handleAuthGateSuccess = useCallback(() => {
    setAuthGateOpen(false);
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    if (action) {
      // Allow modal backdrop to unmount cleanly before triggering window.print()
      window.setTimeout(action, 140);
    }
  }, []);

  const handleAuthGateClose = useCallback(() => {
    pendingActionRef.current = null;
    setAuthGateOpen(false);
  }, []);

  // Guard /builder?resumeId=...: unauthenticated or unverified users redirect to /login?redirect=...
  useEffect(() => {
    if (!resumeIdParam || authLoading) return;
    if (!isVerifiedUser(user)) {
      const target = `/builder?resumeId=${resumeIdParam}`;
      navigate(`/login?redirect=${encodeURIComponent(target)}`, {
        replace: true,
      });
    }
  }, [resumeIdParam, authLoading, user, navigate]);

  // Load cloud resume if navigated via /builder?resumeId=...
  useEffect(() => {
    if (!resumeIdParam) {
      setCloudLoadState('idle');
      setCloudLoadError(null);
      return;
    }
    if (authLoading || !isVerifiedUser(user)) return;
    if (resumeIdParam === activeResumeId) {
      setCloudLoadState('idle');
      setCloudLoadError(null);
      return;
    }

    let active = true;
    setCloudLoadState('loading');
    setCloudLoadError(null);

    getCloudResume(user.uid, resumeIdParam)
      .then((cloud) => {
        if (!active) return;
        if (!cloud || !cloud.data) {
          setCloudLoadState('error');
          setCloudLoadError(
            'This resume could not be found or you do not have permission to view it.'
          );
          return;
        }
        loadResumeDocument(cloud.data, { id: cloud.id, title: cloud.title });
        setCloudLoadState('idle');
      })
      .catch((err) => {
        if (!active) return;
        const isDenied =
          err instanceof FirebaseError && err.code === 'permission-denied';
        setCloudLoadState('error');
        setCloudLoadError(
          isDenied
            ? 'Access denied. You can only open resumes that belong to your account.'
            : 'Resume not found or access denied. Please return to your dashboard.'
        );
      });

    return () => {
      active = false;
    };
  }, [user, authLoading, resumeIdParam, activeResumeId, loadResumeDocument]);

  const [activeTab, setActiveTab] = useState<RailTab>('content');
  const [studioMode, setStudioMode] = useState<StudioMode>('editor');
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [renderedPageCount, setRenderedPageCount] = useState(totalPages);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(0.84);
  const [photoAdjustOpen, setPhotoAdjustOpen] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [linkPopover, setLinkPopover] = useState<LinkPopoverRequest | null>(
    null
  );
  const autoFittedRef = useRef(false);

  // Track mobile breakpoint (< 768px) cleanly for responsive Editor / Preview split
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  const clampDrawerWidth = useCallback((raw: number) => {
    const minW = 320;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const maxW = Math.max(minW, Math.floor(vw * 0.62));
    return Math.min(Math.max(minW, Math.round(raw)), maxW);
  }, []);

  const fitZoomToCanvas = useCallback(() => {
    const el = canvasRef.current;
    const containerW =
      el && el.clientWidth > 0
        ? el.clientWidth
        : typeof window !== 'undefined'
          ? window.innerWidth
          : 794;
    const pad = containerW < 768 ? 20 : 48;
    const minZoom = containerW < 768 ? 0.36 : 0.45;
    const availableWidth = containerW - pad;
    const a4PxWidth = 794;
    if (availableWidth > 0) {
      const fitted = Math.max(
        minZoom,
        Math.min(1.05, +(availableWidth / a4PxWidth).toFixed(2))
      );
      setZoom(fitted);
    }
  }, []);

  // Automatically fit the A4 sheet to screen width when switching to Preview on mobile
  const prevMobileRef = useRef(isMobile);
  useEffect(() => {
    const wasMobile = prevMobileRef.current;
    prevMobileRef.current = isMobile;
    if (isMobile && studioMode === 'preview') {
      const id = window.requestAnimationFrame(() => {
        fitZoomToCanvas();
      });
      return () => window.cancelAnimationFrame(id);
    }
    if (wasMobile && !isMobile) {
      setZoom(0.84);
    }
  }, [isMobile, studioMode, fitZoomToCanvas]);

  useEffect(() => subscribeLinkPopover(setLinkPopover), []);

  // Re-clamp drawerWidth on desktop viewport resize only (never overwrite saved desktop width on mobile)
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) return;
      const clamped = clampDrawerWidth(drawerWidth);
      if (clamped !== drawerWidth) {
        setDrawerWidth(clamped);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [drawerWidth, clampDrawerWidth, setDrawerWidth]);

  // Smooth draggable split-pane resizing
  const handleStartResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = clampDrawerWidth(drawerWidth);
      setIsResizing(true);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';

      const onMove = (ev: PointerEvent) => {
        const delta = ev.clientX - startX;
        setDrawerWidth(clampDrawerWidth(startWidth + delta));
      };

      const onUp = () => {
        setIsResizing(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [drawerWidth, clampDrawerWidth, setDrawerWidth]
  );

  const canvasRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // Auto-fit initial zoom to available canvas width on mount
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || autoFittedRef.current) return;
    autoFittedRef.current = true;
    const availableWidth = el.clientWidth - 48;
    const a4PxWidth = 794;
    if (availableWidth > 0 && availableWidth < a4PxWidth) {
      const fitted = Math.max(
        0.45,
        Math.min(0.92, +(availableWidth / a4PxWidth).toFixed(2))
      );
      setZoom(fitted);
    }
  }, []);

  useEffect(() => {
    if (currentPage > renderedPageCount) {
      setCurrentPage(renderedPageCount);
    }
  }, [currentPage, renderedPageCount]);

  useEffect(() => {
    const rootEl = canvasRef.current;
    if (!rootEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestPage: number | null = null;
        let bestRatio = 0;
        for (const entry of entries) {
          const pAttr = entry.target.getAttribute('data-page-number');
          if (!pAttr) continue;
          if (entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio;
            bestPage = Number(pAttr);
          }
        }
        if (bestPage !== null && bestRatio > 0.25) {
          setCurrentPage(bestPage);
        }
      },
      {
        root: rootEl,
        threshold: [0.25, 0.5, 0.75],
      }
    );

    for (let p = 1; p <= renderedPageCount; p += 1) {
      const el = pageRefs.current[p];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [renderedPageCount]);

  const handlePageCountChange = useCallback((count: number) => {
    setRenderedPageCount((prev) => (prev === count ? prev : count));
  }, []);

  const jumpToPage = useCallback(
    (pageNum: number) => {
      const target = Math.min(Math.max(1, pageNum), renderedPageCount);
      setCurrentPage(target);
      requestAnimationFrame(() => {
        pageRefs.current[target]?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    },
    [renderedPageCount]
  );

  const handleAddPage = () => {
    const newTotal = addPage();
    setTimeout(() => {
      setCurrentPage(newTotal);
      pageRefs.current[newTotal]?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };

  const handleExportPdf = useCallback(() => {
    requireAuth(() => {
      if (isMobile && studioMode === 'editor') {
        setStudioMode('preview');
        window.setTimeout(() => {
          window.print();
        }, 220);
        return;
      }
      window.print();
    });
  }, [requireAuth, isMobile, studioMode]);

  // Guard Ctrl/Cmd+P shortcut so guests/unverified users see Sign-In modal instead of window.print()
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        if (!isVerifiedUser(useAuthStore.getState().user)) {
          e.preventDefault();
          e.stopPropagation();
          requireAuth(() => {
            window.print();
          });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [requireAuth]);

  // Auth loading or redirecting state when opening a specific cloud resume
  if (resumeIdParam && (authLoading || !user || cloudLoadState === 'loading')) {
    return (
      <div className="min-h-screen bg-[#0B0F19] text-slate-300 flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-6 h-6 animate-spin text-violet-400" />
        <p className="text-xs text-slate-400">
          {!authLoading && !user
            ? 'Redirecting to sign in…'
            : 'Loading your resume…'}
        </p>
      </div>
    );
  }

  // Missing or permission-denied cloud resume state
  if (resumeIdParam && cloudLoadState === 'error') {
    return (
      <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#0F172A] shadow-2xl p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/35 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6 text-rose-400" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-white">
              Resume not found or access denied
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {cloudLoadError ||
                'This resume does not exist or belongs to another account.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
            <Link
              to="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Back to Dashboard
            </Link>
            <Link
              to="/builder"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#334155] bg-[#090D16] hover:border-slate-500 text-xs font-medium text-slate-200 transition-colors"
            >
              Open Local Draft
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="print-shell h-[100dvh] w-full max-w-full overflow-hidden flex flex-col bg-[#0B1020] text-slate-100">
      {/* Top Studio Bar */}
      <header className="no-print h-13 shrink-0 bg-[#0F172A] border-b border-[#1E293B] px-2 sm:px-3 flex items-center justify-between gap-1.5 sm:gap-2 z-20 overflow-hidden">
        {/* Left: Back link + App title */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <Link
            to={user ? '/dashboard' : '/'}
            className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent hover:border-[#1E293B] transition-colors shrink-0"
            title={user ? 'Back to Cloud Resumes' : 'Back to Landing Page'}
          >
            {user ? (
              <LayoutGrid className="w-3.5 h-3.5 text-violet-400" />
            ) : (
              <ArrowLeft className="w-3.5 h-3.5" />
            )}
            <span className="hidden md:inline">
              {user ? 'Resumes' : 'Home'}
            </span>
          </Link>

          <div className="hidden sm:block h-5 w-px bg-[#1E293B] shrink-0" />

          <div className="min-w-0 hidden min-[440px]:block">
            <h1 className="text-xs sm:text-sm font-semibold text-white truncate leading-tight">
              <span className="hidden sm:inline">NIT DGP Resume Builder</span>
              <span className="sm:hidden">CV Studio</span>
            </h1>
            <p className="text-[10px] text-slate-400 hidden sm:block leading-tight">
              Auto-Paginated A4 Studio
            </p>
          </div>
        </div>

        {/* Center: Mode Toggle + Undo/Redo placeholders + Page counter + Add Page */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-center bg-[#090D16] border border-[#1E293B] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setStudioMode('editor')}
              className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium transition-colors ${
                studioMode === 'editor'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <PenLine className="w-3 h-3" />
              <span className="hidden min-[380px]:inline">Editor</span>
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('preview')}
              className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium transition-colors ${
                studioMode === 'preview'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span className="hidden min-[380px]:inline">Preview</span>
            </button>
          </div>

          {/* Quick Font Selector Dropdown */}
          <select
            value={settings.fontFamily}
            onChange={(e) =>
              updateSettings({ fontFamily: e.target.value as ResumeFontId })
            }
            aria-label="Quick font selector"
            title="Select resume font"
            className="hidden md:block w-[158px] bg-[#090D16] border border-[#1E293B] hover:border-violet-500/60 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-200 focus:outline-none focus:border-violet-500 whitespace-nowrap shrink-0 truncate"
          >
            <optgroup label="Serif">
              {RESUME_FONTS.filter((f) => f.category === 'serif').map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Sans-Serif">
              {RESUME_FONTS.filter((f) => f.category === 'sans').map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </optgroup>
          </select>

          {/* Undo / Redo Placeholders */}
          <div className="hidden lg:flex items-center bg-[#090D16] border border-[#1E293B] rounded-lg p-0.5">
            <button
              type="button"
              disabled
              title="Undo (Coming soon)"
              className="p-1.5 rounded text-slate-600 cursor-not-allowed"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled
              title="Redo (Coming soon)"
              className="p-1.5 rounded text-slate-600 cursor-not-allowed"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Live Auto-Paginated Page Counter (1 / N) */}
          <div className="flex items-center bg-[#090D16] border border-[#1E293B] rounded-lg px-0.5 sm:px-1 py-0.5 gap-0.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => jumpToPage(currentPage - 1)}
              className="hidden sm:inline-flex p-1 text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
              title="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-slate-200 px-1.5 select-none whitespace-nowrap">
              <span className="hidden sm:inline">
                {currentPage} / {renderedPageCount}
              </span>
              <span className="sm:hidden">
                {currentPage}/{renderedPageCount}
              </span>
            </span>
            <button
              type="button"
              disabled={currentPage >= renderedPageCount}
              onClick={() => jumpToPage(currentPage + 1)}
              className="hidden sm:inline-flex p-1 text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
              title="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddPage}
            title="Add page"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#334155] bg-[#0B1020] hover:border-violet-500/70 hover:text-white text-xs font-medium text-slate-200 transition-colors"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-violet-400" />
            <span>Add Page</span>
          </button>
        </div>

        {/* Right: Theme Toggle + Sync Status + Export PDF */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeToggle />
          {user && activeResumeId ? (
            syncStatus === 'saving' ? (
              <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#090D16] border border-[#1E293B] text-[10.5px] font-medium text-violet-300">
                <Loader2 className="w-3 h-3 animate-spin" />
                Saving…
              </span>
            ) : syncStatus === 'saved' ? (
              <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#090D16] border border-[#1E293B] text-[10.5px] font-medium text-emerald-400">
                <Cloud className="w-3 h-3" />
                Saved to Cloud
              </span>
            ) : syncStatus === 'offline' ? (
              <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#090D16] border border-amber-500/30 text-[10.5px] font-medium text-amber-300">
                <CloudOff className="w-3 h-3" />
                Offline Draft
              </span>
            ) : syncStatus === 'error' ? (
              <button
                type="button"
                onClick={() => void retrySave()}
                className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/40 text-[10.5px] font-medium text-rose-300 hover:bg-rose-500/20"
              >
                <AlertCircle className="w-3 h-3" />
                Retry
                <RefreshCw className="w-2.5 h-2.5" />
              </button>
            ) : null
          ) : (
            <Link
              to={user ? '/dashboard' : '/login?redirect=/builder'}
              className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#090D16] border border-[#1E293B] hover:border-violet-500/50 text-[10.5px] font-medium text-slate-300 hover:text-white transition-colors"
            >
              <Cloud className="w-3 h-3 text-violet-400" />
              {user ? 'Save to Cloud' : 'Sign in to sync'}
            </Link>
          )}

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors shadow-md shadow-violet-950/50 whitespace-nowrap"
            title="Opens print dialog — choose Save as PDF (A4, no margins)"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Export PDF</span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>
      </header>

      {/* Dismissible AI Import Review Banner (never printed) */}
      {showImportBanner && (
        <div
          role="status"
          className="no-print shrink-0 bg-violet-600/15 border-b border-violet-500/35 px-3 py-2 flex items-center justify-between gap-2 text-xs text-violet-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
            <span className="truncate">
              Imported from your resume — please review dates, links, and
              formatting before exporting.
            </span>
          </div>
          <button
            type="button"
            onClick={dismissImportBanner}
            aria-label="Dismiss import notice"
            className="p-0.5 rounded text-violet-300 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Studio Body */}
      <div className="print-body flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* Desktop Far-Left Icon Rail (#090D16) */}
        {studioMode === 'editor' && (
          <nav
            aria-label="Studio navigation"
            className="no-print hidden md:flex w-[68px] shrink-0 bg-[#090D16] border-r border-[#1E293B] flex-col items-center py-3 gap-1.5"
          >
            {RAIL_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-14 py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors border ${
                    active
                      ? 'bg-violet-600/20 border-violet-500/50 text-violet-300'
                      : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[9.5px] font-medium leading-tight text-center">
                    {label.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Editor Drawer (#0F172A) + Desktop Draggable Split-Pane Resizer */}
        {studioMode === 'editor' && (
          <>
            <aside
              className="no-print flex-1 min-h-0 w-full md:flex-none md:w-auto shrink-0 bg-[#0F172A] flex flex-col overflow-hidden"
              style={
                isMobile ? undefined : { width: `${clampDrawerWidth(drawerWidth)}px` }
              }
            >
              <EditorDrawer
                activeTab={activeTab}
                renderedPageCount={renderedPageCount}
                onJumpToPage={jumpToPage}
                onOpenPhotoAdjuster={() => setPhotoAdjustOpen(true)}
              />
            </aside>

            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize editor panel"
              tabIndex={0}
              onPointerDown={handleStartResize}
              onDoubleClick={() => setDrawerWidth(DEFAULT_DRAWER_WIDTH)}
              title="Drag to resize • Double-click to reset width"
              className={`no-print hidden md:block w-[6px] shrink-0 cursor-col-resize relative transition-colors ${
                isResizing
                  ? 'bg-violet-500'
                  : 'bg-[#1E293B]/80 hover:bg-violet-500/75'
              }`}
            />
          </>
        )}

        {/* Auto-Paginated Multi-Page A4 Canvas (#0B1020) — hidden on mobile Editor mode so form gets 100% width */}
        <main
          ref={canvasRef}
          className={`print-canvas flex-1 min-w-0 min-h-0 bg-[#0B1020] overflow-auto studio-scroll relative ${
            studioMode === 'editor' ? 'hidden md:block' : 'block'
          }`}
        >
          {/* Desktop floating zoom pill (hidden on mobile Editor, compact on mobile Preview) */}
          <div className="no-print hidden md:block fixed bottom-5 right-6 z-20">
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0F172A]/95 border border-[#1E293B] backdrop-blur-md shadow-xl text-xs">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(0.45, +(z - 0.08).toFixed(2)))
                }
                className="p-1 text-slate-400 hover:text-white transition-colors"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(0.84)}
                className="px-2 font-mono text-[11px] text-slate-200 hover:text-violet-300"
                title="Reset zoom"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(1.2, +(z + 0.08).toFixed(2)))
                }
                className="p-1 text-slate-400 hover:text-white transition-colors"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={fitZoomToCanvas}
                className="px-1.5 text-[10.5px] font-medium text-violet-300 hover:text-violet-200 border-l border-[#1E293B] ml-0.5 pl-2"
                title="Fit A4 sheet width to preview pane"
              >
                Fit
              </button>
            </div>
          </div>

          {/* Mobile Preview floating "Edit CV" bar (returns straight to editing + quick zoom) */}
          {studioMode === 'preview' && (
            <div className="no-print md:hidden fixed bottom-4 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
              <button
                type="button"
                onClick={() => setStudioMode('editor')}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white shadow-xl shadow-violet-950/50 transition-colors"
              >
                <PenLine className="w-3.5 h-3.5" />
                Edit CV
              </button>

              <div className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-full bg-[#0F172A]/95 border border-[#1E293B] backdrop-blur-md shadow-xl text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.max(0.36, +(z - 0.08).toFixed(2)))
                  }
                  className="p-1 text-slate-400 hover:text-white"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={fitZoomToCanvas}
                  className="px-1.5 text-[11px] font-medium text-violet-300"
                >
                  Fit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.min(1.2, +(z + 0.08).toFixed(2)))
                  }
                  className="p-1 text-slate-400 hover:text-white"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Scaled A4 Page Stack */}
          <div
            className="print-stack-outer w-fit mx-auto py-4 sm:py-6 pb-24 sm:pb-16 px-2.5 sm:px-6 overflow-x-visible"
            style={
              isMobile
                ? { width: `${Math.round(794 * zoom) + 20}px` }
                : undefined
            }
          >
            <div
              className="print-zoom-wrapper flex flex-col items-center gap-6 sm:gap-8 transition-transform duration-150"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: isMobile ? 'top left' : 'top center',
                width: isMobile ? '794px' : undefined,
                marginBottom: `${(zoom - 1) * (renderedPageCount * 1160)}px`,
              }}
            >
              <PaginatedResume
                readOnly={studioMode === 'preview'}
                onOpenPhotoAdjuster={() => setPhotoAdjustOpen(true)}
                onPageCountChange={handlePageCountChange}
                pageRefs={pageRefs}
              />
            </div>
          </div>
        </main>

        {/* Mobile Sticky Quick-Action Strip + Bottom Navigation Bar (< 768px) */}
        {studioMode === 'editor' && (
          <div className="no-print md:hidden shrink-0 bg-[#090D16] border-t border-[#1E293B] z-20">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-[#1E293B] bg-[#0F172A]">
              <button
                type="button"
                onClick={() => setStudioMode('preview')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#334155] bg-[#090D16] text-xs font-semibold text-slate-200 transition-colors"
              >
                <Eye className="w-3.5 h-3.5 text-violet-400" />
                Preview CV
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Export PDF
              </button>
            </div>

            <nav
              aria-label="Mobile studio navigation"
              className="grid grid-cols-4 px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))]"
            >
              {RAIL_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg transition-colors ${
                      active
                        ? 'text-violet-300 bg-violet-600/15'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px] font-medium leading-tight">
                      {label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Lightweight Photo Adjuster Modal (hidden by default) */}
      {profile.photoDataUrl && (
        <PhotoAdjusterModal
          open={photoAdjustOpen}
          photoDataUrl={profile.photoDataUrl}
          transform={profile.photoTransform}
          onChange={updatePhotoTransform}
          onReset={resetPhotoTransform}
          onClose={() => setPhotoAdjustOpen(false)}
        />
      )}

      {/* Inline Text Hyperlink Popover (opened via Ctrl/Cmd+K on selected text) */}
      <InlineLinkPopover
        request={linkPopover}
        onClose={() => setLinkPopover(null)}
      />

      {/* Sign-In Gate Modal (shown when unauthenticated user clicks Export PDF or presses Ctrl/Cmd+P) */}
      <AuthGateModal
        open={authGateOpen}
        onClose={handleAuthGateClose}
        onAuthenticated={handleAuthGateSuccess}
      />
    </div>
  );
};
