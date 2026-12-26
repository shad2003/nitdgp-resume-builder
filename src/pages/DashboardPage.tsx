import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Clock,
  CloudUpload,
  Copy,
  Download,
  FileText,
  Loader2,
  LogOut,
  MessageSquarePlus,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import nitdgpLogo from '../assets/NIT_Durgapur_Logo.png';
import { isVerifiedUser, useAuthStore } from '../store/useAuthStore';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { PwaInstallGuideModal } from '../components/ui/PwaInstallGuideModal';
import { FeedbackModal } from '../components/FeedbackModal';
import { UploadResumeDropzone } from '../components/UploadResumeDropzone';
import { consumePendingResumeFile } from '../lib/pendingResumeUpload';
import { ResumeDocument } from '../types/resume';
import { useResumeStore } from '../store/useResumeStore';
import { SAMPLE_RESUME } from '../data/sampleResume';
import {
  CloudResumeMeta,
  createCloudResume,
  deleteCloudResume,
  duplicateCloudResume,
  extractResumeDocument,
  listCloudResumes,
  renameCloudResume,
} from '../services/resumeCloud';

function formatRelative(ms: number): string {
  const diffSec = Math.floor((Date.now() - ms) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const PWA_BANNER_DISMISS_KEY = 'nitdgp-pwa-banner-dismissed';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAdmin, loading: authLoading, logout } = useAuthStore();
  const resumeStore = useResumeStore();
  const { isInstalled, isIosSafari, guideOpen, triggerInstall, closeGuide } =
    usePwaInstall();

  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(
    () => {
      try {
        return window.localStorage.getItem(PWA_BANNER_DISMISS_KEY) === '1';
      } catch {
        return false;
      }
    }
  );
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const dismissInstallBanner = () => {
    setInstallBannerDismissed(true);
    try {
      window.localStorage.setItem(PWA_BANNER_DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const [resumes, setResumes] = useState<CloudResumeMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Rename inline state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<CloudResumeMeta | null>(null);

  // Create menu modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [queuedImportFile, setQueuedImportFile] = useState<File | null>(null);

  // Auto-open upload/create modal when arriving via /dashboard?import=1 from `/`
  useEffect(() => {
    if (authLoading || !isVerifiedUser(user)) return;
    if (searchParams.get('import') !== '1') return;

    const pending = consumePendingResumeFile();
    if (pending) {
      setQueuedImportFile(pending);
    }
    setShowCreateModal(true);
    const next = new URLSearchParams(searchParams);
    next.delete('import');
    setSearchParams(next, { replace: true });
  }, [authLoading, user, searchParams, setSearchParams]);

  // Guard: redirect unsigned users to /login?redirect=/dashboard
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=/dashboard', { replace: true });
    }
  }, [authLoading, user, navigate]);

  const fetchResumes = useCallback(async () => {
    if (!isVerifiedUser(user)) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listCloudResumes(user.uid);
      setResumes(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load cloud resumes. Check your Firestore rules & connection.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (user.emailVerified) {
      void fetchResumes();
    } else if (!authLoading) {
      setLoading(false);
      setError(
        'Your email address is not verified. Please sign in with a verified Google account.'
      );
    }
  }, [user, authLoading, fetchResumes]);

  const handleOpenResume = (item: CloudResumeMeta) => {
    resumeStore.loadResumeDocument(item.data, {
      id: item.id,
      title: item.title,
    });
    navigate(`/builder?resumeId=${encodeURIComponent(item.id)}`);
  };

  const handleImportedResume = async (result: {
    title: string;
    doc: ResumeDocument;
  }) => {
    if (!user) return;
    setError(null);
    const chosenTitle = newTitle.trim() || result.title || 'Imported Resume';
    const created = await createCloudResume(user.uid, chosenTitle, result.doc);
    setResumes((prev) => [created, ...prev]);
    setNewTitle('');
    setShowCreateModal(false);
    try {
      window.sessionStorage.setItem('nitdgp-resume-imported', '1');
    } catch {
      // Ignore storage errors
    }
    handleOpenResume(created);
  };

  const handleCreate = async (source: 'template' | 'draft') => {
    if (!user) return;
    setCreating(true);
    setError(null);
    try {
      const docData =
        source === 'draft'
          ? extractResumeDocument(useResumeStore.getState())
          : JSON.parse(JSON.stringify(SAMPLE_RESUME));
      const title =
        newTitle.trim() ||
        (source === 'draft'
          ? 'Imported Local Draft'
          : `NIT DGP CV — ${new Date().toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            })}`);
      const created = await createCloudResume(user.uid, title, docData);
      setResumes((prev) => [created, ...prev]);
      setNewTitle('');
      setShowCreateModal(false);
      handleOpenResume(created);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create resume.'
      );
    } finally {
      setCreating(false);
    }
  };

  const handleRenameSubmit = async (id: string) => {
    if (!user || !renameValue.trim()) {
      setRenamingId(null);
      return;
    }
    const clean = renameValue.trim();
    setBusyId(id);
    try {
      await renameCloudResume(user.uid, id, clean);
      setResumes((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, title: clean, updatedAt: Date.now() } : r
        )
      );
      if (resumeStore.activeResumeId === id) {
        resumeStore.setSyncMeta({ activeResumeTitle: clean });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to rename resume.'
      );
    } finally {
      setBusyId(null);
      setRenamingId(null);
    }
  };

  const handleDuplicate = async (item: CloudResumeMeta) => {
    if (!user) return;
    setBusyId(item.id);
    try {
      const copy = await duplicateCloudResume(user.uid, item);
      setResumes((prev) => [copy, ...prev]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to duplicate resume.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteCloudResume(user.uid, deleteTarget.id);
      setResumes((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      if (resumeStore.activeResumeId === deleteTarget.id) {
        resumeStore.setSyncMeta({
          activeResumeId: null,
          syncStatus: 'idle',
          lastSavedAt: null,
        });
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete resume.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    setResumes([]);
    await logout();
    navigate('/');
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 h-16 px-5 border-b border-[#1E293B] bg-[#090D16]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-4">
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
                My Cloud Resumes
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              aria-label="Feedback / Report Bug"
              title="Feedback / Report Bug"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#1E293B] bg-[#0F172A] hover:border-violet-500/50 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              <span className="hidden sm:inline">Feedback / Report Bug</span>
            </button>
            <ThemeToggle />
            {isVerifiedUser(user) && isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet-500/40 bg-violet-600/10 hover:bg-violet-600/20 text-xs font-semibold text-violet-200 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-violet-300" />
                Admin
              </Link>
            )}
            <Link
              to="/builder"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1E293B] bg-[#0F172A] hover:border-violet-500/50 text-xs font-medium text-slate-200 transition-colors"
            >
              Open Builder
            </Link>

            <div className="flex items-center gap-2.5 pl-2 border-l border-[#1E293B]">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="w-7 h-7 rounded-full border border-[#334155] object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-violet-600/25 border border-violet-500/40 flex items-center justify-center text-[11px] font-bold text-violet-200">
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <div className="hidden md:block leading-tight">
                <div className="text-xs font-semibold text-white truncate max-w-[140px]">
                  {user.displayName || 'Student'}
                </div>
                <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                  {user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-10 space-y-6">
        {/* Heading + Create Button */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Your Resumes
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Auto-saved to Firebase Cloud with LocalStorage offline backup.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setNewTitle('');
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white shadow-lg shadow-violet-950/50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Resume
          </button>
        </div>

        {/* Dismissible PWA Install Banner */}
        {!isInstalled && !installBannerDismissed && (
          <div className="rounded-xl border border-[#1E293B] bg-[#0F172A] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-violet-600/15 border border-violet-500/30 flex items-center justify-center shrink-0">
                <Download className="w-4 h-4 text-violet-400" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs font-semibold text-white">
                  Save NITDGP CV to your home screen
                </h2>
                <p className="text-[11px] text-slate-400">
                  Launch straight into your resumes in standalone mode with
                  instant offline draft access.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={() => void triggerInstall()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
              <button
                type="button"
                onClick={dismissInstallBanner}
                aria-label="Dismiss install banner"
                title="Dismiss"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Upload Existing Resume (PDF/DOCX) Auto-Fill Card */}
        <section className="rounded-2xl border border-[#1E293B] bg-[#0F172A] p-4 shadow-sm">
          <UploadResumeDropzone
            onParsed={handleImportedResume}
            onCancelOrBlank={() => void handleCreate('template')}
          />
        </section>

        {/* Error Banner */}
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span className="flex-1">{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-rose-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* First Sign-In Local Draft Import Prompt */}
        {!loading && resumes.length === 0 && (
          <div className="rounded-2xl border border-violet-500/40 bg-violet-600/10 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center shrink-0">
                <CloudUpload className="w-5 h-5 text-violet-300" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Import your current local draft to Cloud?
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
                  You don’t have any cloud resumes yet. Save your existing
                  browser draft to your account so you can access and auto-save
                  it from any device.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={creating}
                onClick={() => handleCreate('draft')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors disabled:opacity-50"
              >
                {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Import Local Draft
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={() => handleCreate('template')}
                className="px-3.5 py-2 rounded-lg border border-[#334155] bg-[#0F172A] hover:border-violet-500/60 text-xs font-medium text-slate-200 transition-colors"
              >
                Start Fresh
              </button>
            </div>
          </div>
        )}

        {/* Resume Cards Grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-44 rounded-xl border border-[#1E293B] bg-[#0F172A]/60 animate-pulse p-4"
              />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {resumes.map((item) => {
              const isActive = resumeStore.activeResumeId === item.id;
              const isBusy = busyId === item.id;
              const isRenaming = renamingId === item.id;
              const secCount = Array.isArray(item.data?.sections)
                ? item.data.sections.length
                : 0;
              const pageCount = item.data?.totalPages ?? 1;

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border bg-[#0F172A] p-4 flex flex-col justify-between gap-4 transition-colors ${
                    isActive
                      ? 'border-violet-500/70 ring-1 ring-violet-500/25'
                      : 'border-[#1E293B] hover:border-[#334155]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-9 h-9 rounded-lg bg-violet-600/15 border border-violet-500/30 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-violet-300" />
                      </div>
                      {isActive && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-violet-600/20 border border-violet-500/40 text-violet-200">
                          Active
                        </span>
                      )}
                    </div>

                    {isRenaming ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              void handleRenameSubmit(item.id);
                            } else if (e.key === 'Escape') {
                              setRenamingId(null);
                            }
                          }}
                          className="flex-1 bg-[#090D16] border border-violet-500 rounded-md px-2 py-1 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleRenameSubmit(item.id)}
                          className="p-1 rounded bg-violet-600 text-white hover:bg-violet-500"
                          title="Save name"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
                          title="Cancel"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <h3 className="text-sm font-semibold text-white truncate">
                        {item.title}
                      </h3>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatRelative(item.updatedAt)}
                      </span>
                      <span>• {secCount} sections</span>
                      <span>• {pageCount}+ pages</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1E293B]">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleOpenResume(item)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors disabled:opacity-50"
                    >
                      Open / Edit
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRenamingId(item.id);
                          setRenameValue(item.title);
                        }}
                        title="Rename resume"
                        className="p-1.5 rounded-lg border border-[#1E293B] bg-[#090D16] text-slate-400 hover:text-white hover:border-slate-600 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDuplicate(item)}
                        title="Duplicate resume"
                        className="p-1.5 rounded-lg border border-[#1E293B] bg-[#090D16] text-slate-400 hover:text-violet-300 hover:border-violet-500/50 transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(item)}
                        title="Delete resume"
                        className="p-1.5 rounded-lg border border-[#1E293B] bg-[#090D16] text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create New Resume Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#334155] bg-[#0F172A] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Create New Resume
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Resume Title
              </label>
              <input
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. SDE Placement CV 2026"
                className="w-full bg-[#090D16] border border-[#1E293B] rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-3">
              <UploadResumeDropzone
                compact
                initialFile={queuedImportFile}
                onInitialFileConsumed={() => setQueuedImportFile(null)}
                onParsed={handleImportedResume}
                onCancelOrBlank={() => void handleCreate('template')}
              />

              <div className="flex items-center gap-2">
                <div className="flex-1 h-px bg-[#1E293B]" />
                <span className="text-[10px] uppercase tracking-wider text-slate-500">
                  or start from
                </span>
                <div className="flex-1 h-px bg-[#1E293B]" />
              </div>

              <button
                type="button"
                disabled={creating}
                onClick={() => void handleCreate('template')}
                className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Start from Clean NIT DGP Template
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={() => void handleCreate('draft')}
                className="w-full py-2.5 rounded-lg border border-[#334155] bg-[#090D16] hover:border-violet-500/60 text-xs font-medium text-slate-200 transition-colors disabled:opacity-50"
              >
                Use Current Local Draft
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-rose-500/40 bg-[#0F172A] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h2 className="text-sm font-semibold text-white">
                Delete Resume?
              </h2>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                This will permanently remove{' '}
                <strong className="text-slate-200">{deleteTarget.title}</strong>{' '}
                from your cloud account. This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-lg border border-[#334155] text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors disabled:opacity-50"
              >
                {busyId === deleteTarget.id && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      <PwaInstallGuideModal
        open={guideOpen}
        isIosSafari={isIosSafari}
        onClose={closeGuide}
      />

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />
    </div>
  );
};
