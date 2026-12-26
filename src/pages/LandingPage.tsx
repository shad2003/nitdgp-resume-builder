import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Download,
  FileStack,
  FileUp,
  HelpCircle,
  LayoutGrid,
  Layers,
  PenLine,
  Printer,
  Sparkles,
} from 'lucide-react';
import nitdgpLogo from '../assets/NIT_Durgapur_Logo.png';
import { isVerifiedUser, useAuthStore } from '../store/useAuthStore';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { PwaInstallGuideModal } from '../components/ui/PwaInstallGuideModal';
import { FeedbackModal } from '../components/FeedbackModal';
import { AuthGateModal } from '../components/auth/AuthGateModal';
import { setPendingResumeFile } from '../lib/pendingResumeUpload';

const FEATURES = [
  {
    icon: FileStack,
    title: 'Direct On-Page Editing',
    desc: 'Click, backspace, and type anywhere directly on the A4 sheet with instant two-way sync to the editor drawer.',
  },
  {
    icon: Layers,
    title: 'Modular Sections & Unlimited Pages',
    desc: 'Add, rename, hide, delete, and drag-reorder sections or table rows across unlimited auto-paginated A4 pages.',
  },
  {
    icon: Sparkles,
    title: 'Per-Line Bullet Styling',
    desc: 'Pick ❖, •, ★, ◦, ☑, ▪, ▸, or none independently on every single line — zero forced global overrides.',
  },
  {
    icon: Printer,
    title: 'One-Click PDF Export',
    desc: 'Clean white A4 print output with zero clipping, hidden editing placeholders, and crisp vector text.',
  },
  {
    icon: Cloud,
    title: 'Cloud Sync & Multiple Resumes',
    desc: 'Save role-specific resume versions and auto-sync securely across devices using Google Sign-In.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: LayoutGrid,
    title: 'Start from a clean template',
    desc: 'Open the pre-formatted NIT Durgapur A4 CV template with Education tables and standard sections ready to go.',
  },
  {
    step: '02',
    icon: PenLine,
    title: 'Live A4 sync & drag-to-reorder',
    desc: 'Click any heading, table cell, or bullet directly on the sheet. Customize fonts, spacing, and drag sections effortlessly.',
  },
  {
    step: '03',
    icon: Printer,
    title: 'One-click placement PDF',
    desc: 'Export a crisp, print-perfect multi-page A4 PDF with clean margins, zero watermarks, and zero clipping.',
  },
];

const FAQS = [
  {
    q: 'Is NIT DGP Resume Builder free to use?',
    a: 'Yes — building, customizing, saving multiple resumes with Google Sign-In, and exporting PDFs are completely free with zero watermarks.',
  },
  {
    q: 'Can I try editing without signing in?',
    a: 'Yes. You can open the studio immediately as a guest and edit a local draft auto-saved in your browser. Sign in with Google when you are ready to sync across devices or export your PDF.',
  },
  {
    q: 'Will multi-page resumes clip or overlap when exported to PDF?',
    a: 'No. Content automatically paginates onto clean A4 sheets (210 × 297 mm) with reserved footer clearance, isolated white print styling, and hidden empty placeholders.',
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { isInstalled, isIosSafari, guideOpen, triggerInstall, closeGuide } =
    usePwaInstall();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [uploadAuthOpen, setUploadAuthOpen] = useState(false);
  const heroUploadRef = useRef<HTMLInputElement>(null);

  const handleHeroUploadPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPendingResumeFile(file);
    if (isVerifiedUser(useAuthStore.getState().user)) {
      navigate('/dashboard?import=1');
    } else {
      setUploadAuthOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#1E293B] bg-[#090D16]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-full bg-white p-0.5 border border-slate-700 overflow-hidden shrink-0">
              <img
                src={nitdgpLogo}
                alt="NIT Durgapur Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-white block leading-none">
                NIT DGP Resume Builder
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Official A4 CV Studio
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {user ? (
              <Link
                to="/dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#334155] bg-[#0F172A] hover:border-violet-500/60 text-xs font-medium text-slate-200 transition-colors"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-violet-400" />
                My Resumes
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#334155] bg-[#0F172A] hover:border-violet-500/60 text-xs font-medium text-slate-200 transition-colors"
              >
                <Cloud className="w-3.5 h-3.5 text-violet-400" />
                Sign In / Cloud Sync
              </Link>
            )}

            <Link
              to="/builder"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors shadow-lg shadow-violet-900/30"
            >
              Open Studio
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden">
          {/* Subtle violet radial glow */}
          <div
            className="pointer-events-none absolute inset-x-0 -top-28 h-[460px] opacity-35"
            style={{
              background:
                'radial-gradient(ellipse 55% 60% at 50% 25%, rgba(124, 58, 237, 0.45), transparent 72%)',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-5 pt-16 pb-14 lg:pt-20 lg:pb-16 grid lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-500/30 bg-violet-600/10 text-violet-300 text-xs font-medium">
                <span className="text-sm leading-none">❖</span>
                Built for NIT Durgapur Placements
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
                Placement prep is hard.{' '}
                <span className="bg-gradient-to-r from-violet-400 to-indigo-300 bg-clip-text text-transparent">
                  Your resume shouldn’t be.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed">
                Stop fighting Word tables and broken margins. Edit with live A4
                preview, auto-pagination, and the official NIT Durgapur
                format—then export a crisp PDF ready for TnP.
              </p>

              <input
                ref={heroUploadRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleHeroUploadPick}
                className="hidden"
              />

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                <Link
                  to="/builder"
                  className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white transition-all shadow-xl shadow-violet-950/60 whitespace-nowrap"
                >
                  Start Building — Free
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
                <button
                  type="button"
                  onClick={() => heroUploadRef.current?.click()}
                  title="Upload a text-based .pdf or .docx resume to auto-fill"
                  className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl border border-[#334155] bg-[#0F172A] hover:border-violet-500/60 text-sm font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileUp className="w-4 h-4 text-violet-400 shrink-0" />
                  Upload Resume
                </button>
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={() => void triggerInstall()}
                    className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl border border-[#334155] bg-[#0F172A] hover:border-violet-500/60 text-sm font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-violet-400 shrink-0" />
                    Install App
                  </button>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-300">
                  Already have a CV? Upload PDF/DOCX to auto-fill.
                </p>
                <p className="text-xs font-medium text-slate-400">
                  Official A4 &amp; TnP Layout • No Watermarks • Instant PDF Export
                </p>
              </div>

              {/* Quick mobile auth link */}
              <div className="sm:hidden pt-1">
                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#334155] bg-[#0F172A] text-[11px] font-medium text-slate-200"
                >
                  <Cloud className="w-3.5 h-3.5 text-violet-400" />
                  {user ? 'My Resumes' : 'Sign In / Cloud Sync'}
                </Link>
              </div>
            </div>

            {/* Right Live Miniature A4 Paper Preview */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-[360px]">
                <div className="rounded-xl border border-[#1E293B] bg-[#0B1020] p-4 shadow-2xl">
                  <div className="flex items-center justify-between mb-2.5 px-1">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-slate-700" />
                      <span className="w-2 h-2 rounded-full bg-slate-700" />
                      <span className="w-2 h-2 rounded-full bg-violet-500/80" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">
                      A4 • 210 × 297 mm
                    </span>
                  </div>

                  {/* Mini A4 Sheet */}
                  <div className="aspect-[210/297] w-full bg-white text-black rounded-[2px] shadow-xl p-4 flex flex-col font-serif overflow-hidden">
                    <div className="flex items-start justify-between gap-2 pb-2 border-b border-black">
                      <img
                        src={nitdgpLogo}
                        alt="NIT DGP Emblem Preview"
                        className="w-10 h-10 object-contain shrink-0"
                      />
                      <div className="text-center flex-1 leading-tight">
                        <div className="text-[9px] font-bold tracking-[0.07em]">
                          CURRICULUM VITAE
                        </div>
                        <div className="text-[7.5px] font-bold mt-0.5">
                          Liam Carter
                        </div>
                        <div className="text-[6px] text-neutral-700">
                          B.Tech in Computer Science and Engineering
                        </div>
                        <div className="text-[5.5px] text-neutral-600 mt-0.5">
                          Roll No: 22CS0000 • NIT Durgapur
                        </div>
                      </div>
                      <div className="w-9 h-11 border border-black shrink-0 flex items-center justify-center text-[5px] text-neutral-400 font-sans text-center">
                        Photo
                      </div>
                    </div>

                    {/* Mini black-bordered edu table */}
                    <div className="mt-2.5">
                      <div className="text-[6.5px] font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-1">
                        Educational Qualification
                      </div>
                      <div className="border border-black text-[5.2px] leading-tight">
                        <div className="grid grid-cols-5 border-b border-black text-center font-bold">
                          <div className="border-r border-black py-0.5">S1</div>
                          <div className="border-r border-black py-0.5">S2</div>
                          <div className="border-r border-black py-0.5">S3</div>
                          <div className="border-r border-black py-0.5">S4</div>
                          <div className="py-0.5">CGPA</div>
                        </div>
                        <div className="grid grid-cols-5 text-center">
                          <div className="border-r border-black py-0.5">
                            8.60
                          </div>
                          <div className="border-r border-black py-0.5">
                            8.75
                          </div>
                          <div className="border-r border-black py-0.5">
                            8.80
                          </div>
                          <div className="border-r border-black py-0.5">
                            8.90
                          </div>
                          <div className="py-0.5 font-bold">8.84</div>
                        </div>
                      </div>
                    </div>

                    {/* Mini Sections with ❖ bullets */}
                    <div className="mt-2.5 space-y-2 text-[6px]">
                      <div>
                        <div className="text-[6.5px] font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-1">
                          Achievements
                        </div>
                        <p className="leading-snug">
                          ❖ Secured 99.6 percentile in JEE (Main) 2022.
                        </p>
                        <p className="leading-snug mt-0.5">
                          ❖ Finalist at National Student Hackathon 2025.
                        </p>
                      </div>

                      <div>
                        <div className="text-[6.5px] font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-1">
                          Work Experience / Internships
                        </div>
                        <div className="flex justify-between font-bold">
                          <span>Software Engineering Intern</span>
                          <span>2026</span>
                        </div>
                        <p className="leading-snug mt-0.5">
                          ❖ Built job-retry service cutting failures by 38%.
                        </p>
                        <p className="leading-snug mt-0.5">
                          ❖ Built real-time React monitoring dashboard.
                        </p>
                      </div>

                      <div>
                        <div className="text-[6.5px] font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-1">
                          Projects
                        </div>
                        <div className="flex justify-between font-bold">
                          <span>LogPulse — Distributed Log Monitor</span>
                          <span>2026</span>
                        </div>
                        <p className="leading-snug mt-0.5">
                          ❖ Handled 10k events/sec with ClickHouse storage.
                        </p>
                      </div>
                    </div>

                    {/* Mini Institutional Footer */}
                    <div className="mt-auto pt-3 flex items-center gap-2">
                      <div
                        className="flex-1"
                        style={{ borderTop: '1.5px solid #7f9ec4' }}
                      />
                      <div className="text-center text-[5px] text-[#546d8c] leading-tight shrink-0">
                        <div className="font-medium">
                          Training and Placement Cell
                        </div>
                        <div>National Institute of Technology Durgapur</div>
                      </div>
                      <div
                        className="flex-1"
                        style={{ borderTop: '1.5px solid #7f9ec4' }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Horizontal Feature Row directly below the Hero */}
        <section className="max-w-7xl mx-auto px-5 pb-12">
          <div className="grid md:grid-cols-3 gap-4">
            {HOW_IT_WORKS.map(({ step, icon: Icon, title, desc }) => (
              <div
                key={step}
                className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-5 flex items-start gap-4 hover:border-violet-500/45 transition-colors shadow-sm"
              >
                <div className="shrink-0 w-10 h-10 rounded-xl bg-violet-600/15 border border-violet-500/30 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-violet-400" />
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="font-mono text-[10.5px] font-semibold text-violet-400">
                    STEP {step}
                  </span>
                  <h2 className="text-sm font-semibold text-slate-100">
                    {title}
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Trust Banner */}
        <section className="max-w-7xl mx-auto px-5 pb-12">
          <div className="rounded-2xl border border-[#1E293B] bg-[#0F172A] px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-white text-center sm:text-left">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Built for NIT Durgapur placements — free, fast, zero watermarks
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium text-slate-400">
              <span>• Print-ready A4 PDF</span>
              <span>• Light &amp; Dark Modes</span>
              <span>• Google Cloud Sync</span>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section className="max-w-7xl mx-auto px-5 pb-14">
          <div className="border-t border-[#1E293B] pt-12">
            <h2 className="text-xl font-bold text-white tracking-tight mb-6">
              Everything you need for polished placement CVs
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {FEATURES.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-4 hover:border-violet-500/50 transition-colors shadow-sm"
                >
                  <div className="w-9 h-9 rounded-lg bg-violet-600/15 border border-violet-500/30 flex items-center justify-center mb-3">
                    <Icon className="w-4 h-4 text-violet-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    {title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Compact 3-Item FAQ */}
        <section className="max-w-7xl mx-auto px-5 pb-20">
          <div className="border-t border-[#1E293B] pt-12">
            <div className="flex items-center gap-2 mb-6">
              <HelpCircle className="w-4 h-4 text-violet-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">
                Frequently Asked Questions
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {FAQS.map(({ q, a }) => (
                <div
                  key={q}
                  className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-5 space-y-2"
                >
                  <h3 className="text-sm font-semibold text-slate-100 leading-snug">
                    {q}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1E293B] bg-[#090D16] py-5">
        <div className="max-w-7xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>NIT DGP Resume Builder — Official A4 CV Studio</span>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span>Pure A4 sheets • Local draft backup • Google Cloud Sync</span>
            <span className="hidden sm:inline text-slate-700">•</span>
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="text-slate-400 hover:text-violet-400 underline underline-offset-2 transition-colors cursor-pointer"
            >
              Report a Bug / Feedback
            </button>
          </div>
        </div>
      </footer>

      <PwaInstallGuideModal
        open={guideOpen}
        isIosSafari={isIosSafari}
        onClose={closeGuide}
      />

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />

      <AuthGateModal
        open={uploadAuthOpen}
        title="Sign in with Google to auto-fill your resume"
        description="Your selected PDF/DOCX is ready. Sign in with Google to extract its sections and open your new NIT Durgapur CV draft."
        onClose={() => {
          setPendingResumeFile(null);
          setUploadAuthOpen(false);
        }}
        onAuthenticated={() => {
          setUploadAuthOpen(false);
          navigate('/dashboard?import=1');
        }}
      />
    </div>
  );
};
