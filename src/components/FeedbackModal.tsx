import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bug,
  CheckCircle2,
  Lightbulb,
  Loader2,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  FEEDBACK_TYPES,
  FeedbackType,
  submitFeedback,
} from '../services/feedback';

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  defaultType?: FeedbackType;
}

const TYPE_ICONS: Record<FeedbackType, React.ElementType> = {
  'Bug Report': Bug,
  'Feature Request': Lightbulb,
  'General Feedback': MessageSquare,
};

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  open,
  onClose,
  defaultType = 'Bug Report',
}) => {
  const [type, setType] = useState<FeedbackType>(defaultType);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(defaultType);
    setMessage('');
    setEmail(auth.currentUser?.email ?? '');
    setError(null);
    setSubmitted(false);
  }, [open, defaultType]);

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

  const trimmedLen = message.trim().length;
  const isValid = trimmedLen >= 5 && trimmedLen <= 1000;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) {
      setError('Please enter between 5 and 1000 characters.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await submitFeedback({
        type,
        message,
        email,
      });
      setSubmitted(true);
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not submit feedback right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#0F172A] shadow-2xl p-6 space-y-5 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close feedback modal"
          className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {submitted ? (
          <div className="py-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            </div>
            <div className="space-y-1">
              <h2
                id="feedback-modal-title"
                className="text-lg font-bold text-white"
              >
                Thanks for your feedback!
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                Your {type.toLowerCase()} has been saved securely so we can
                review and improve NIT DGP Resume Builder.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1 pr-7">
              <h2
                id="feedback-modal-title"
                className="text-lg font-bold text-white tracking-tight"
              >
                Report a Bug / Feedback
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Spot a layout glitch or have a feature idea? Your current page
                route and device info are attached automatically.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <span className="block text-[11px] font-medium text-slate-300 mb-1.5">
                  Type
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {FEEDBACK_TYPES.map((opt) => {
                    const Icon = TYPE_ICONS[opt];
                    const active = type === opt;
                    const shortLabel =
                      opt === 'Bug Report'
                        ? 'Bug'
                        : opt === 'Feature Request'
                          ? 'Feature'
                          : 'Feedback';
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setType(opt)}
                        className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-violet-600 border-violet-500 text-white'
                            : 'bg-[#090D16] border-[#1E293B] text-slate-300 hover:border-violet-500/50'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="feedback-message"
                    className="block text-[11px] font-medium text-slate-300"
                  >
                    Message <span className="text-rose-400">*</span>
                  </label>
                  <span
                    className={`text-[10px] font-mono ${
                      trimmedLen > 1000
                        ? 'text-rose-400'
                        : trimmedLen >= 5
                          ? 'text-emerald-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {trimmedLen}/1000
                  </span>
                </div>
                <textarea
                  id="feedback-message"
                  required
                  minLength={5}
                  maxLength={1000}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe the bug or suggestion clearly..."
                  className="w-full rounded-lg border border-[#1E293B] bg-[#090D16] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500 resize-none studio-textarea"
                />
              </div>

              <div>
                <label
                  htmlFor="feedback-email"
                  className="block text-[11px] font-medium text-slate-300 mb-1"
                >
                  Reply Email{' '}
                  <span className="text-slate-500 font-normal">(optional)</span>
                </label>
                <input
                  id="feedback-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[#1E293B] bg-[#090D16] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-lg border border-[#334155] text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !isValid}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Submit
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
