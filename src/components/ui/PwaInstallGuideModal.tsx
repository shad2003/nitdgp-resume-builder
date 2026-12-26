import React, { useEffect } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';

interface PwaInstallGuideModalProps {
  open: boolean;
  isIosSafari: boolean;
  onClose: () => void;
}

export const PwaInstallGuideModal: React.FC<PwaInstallGuideModalProps> = ({
  open,
  isIosSafari,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm rounded-2xl border border-[#1E293B] bg-[#0F172A] shadow-2xl p-5 space-y-4 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close install instructions"
          className="absolute right-3.5 top-3.5 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 pr-6">
          <div className="w-9 h-9 rounded-xl bg-violet-600/15 border border-violet-500/35 flex items-center justify-center shrink-0">
            <Download className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <h2
              id="pwa-guide-title"
              className="text-sm font-bold text-white leading-tight"
            >
              Install NITDGP CV
            </h2>
            <p className="text-[11px] text-slate-400">
              {isIosSafari ? 'iOS Safari guide' : 'Add to home screen / desktop'}
            </p>
          </div>
        </div>

        {isIosSafari ? (
          <ol className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
            <li className="flex items-start gap-2.5 rounded-lg border border-[#1E293B] bg-[#090D16] p-2.5">
              <Share className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
              <span>
                Tap the <strong className="text-white">Share</strong> button in
                Safari&apos;s toolbar.
              </span>
            </li>
            <li className="flex items-start gap-2.5 rounded-lg border border-[#1E293B] bg-[#090D16] p-2.5">
              <PlusSquare className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
              <span>
                Scroll down and select{' '}
                <strong className="text-white">Add to Home Screen</strong>, then
                tap <strong className="text-white">Add</strong>.
              </span>
            </li>
          </ol>
        ) : (
          <div className="rounded-lg border border-[#1E293B] bg-[#090D16] p-3 text-xs text-slate-300 leading-relaxed space-y-1.5">
            <p>
              Open your browser menu (or click the install icon in the address
              bar) and choose{' '}
              <strong className="text-white">Install app</strong> /{' '}
              <strong className="text-white">Add to Home Screen</strong>.
            </p>
            <p className="text-[11px] text-slate-400">
              Works best in Chrome, Edge, or Safari over HTTPS.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
};
