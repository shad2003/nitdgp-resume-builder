import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useResumeStore } from '../../store/useResumeStore';
import {
  applyLinkToRuns,
  findHrefInRange,
  parseTextToRuns,
  removeLinkFromRuns,
  runsToPlainText,
  TextRun,
  toggleBoldInRuns,
} from '../../utils/inlineRuns';
import { emitLinkPopover } from './InlineField';

interface AutoTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
  /** Optional Zustand inlineRuns key to enable live Ctrl/Cmd+B bold & Ctrl/Cmd+K links inside the drawer. */
  runsKey?: string;
}

/**
 * Clean dark auto-expanding textarea with `resize-none` and zero corner resize grip.
 * When `runsKey` is provided, renders a live dark-themed rich overlay displaying real
 * `<strong>` bold and underlined links right inside the drawer while preserving native caret/selection!
 */
export const AutoTextarea: React.FC<AutoTextareaProps> = ({
  value,
  runsKey,
  className = '',
  placeholder = '',
  onChange,
  onKeyDown,
  ...rest
}) => {
  const ref = useRef<HTMLTextAreaElement>(null);

  const storedRuns = useResumeStore((s) =>
    runsKey ? s.inlineRuns?.[runsKey] : undefined
  );
  const setFieldRuns = useResumeStore((s) => s.setFieldRuns);

  const effectiveRuns: TextRun[] = useMemo(() => {
    const fallbackRuns = parseTextToRuns(value);
    const fallbackPlain = runsToPlainText(fallbackRuns);
    if (storedRuns && runsToPlainText(storedRuns) === fallbackPlain) {
      return storedRuns;
    }
    return fallbackRuns;
  }, [storedRuns, value]);

  const syncHeight = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight + 2, 38)}px`;
  }, []);

  useLayoutEffect(() => {
    syncHeight();
  }, [value, syncHeight]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let active = true;
    const raf = requestAnimationFrame(() => {
      if (active) syncHeight();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (active) syncHeight();
      });
    }
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (active) syncHeight();
          })
        : null;
    ro?.observe(el);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [syncHeight]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.ctrlKey || e.metaKey;
    if (runsKey && mod && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      e.stopPropagation();
      const el = e.currentTarget;
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      if (start !== end) {
        const nextRuns = toggleBoldInRuns(effectiveRuns, start, end);
        const hasRich = nextRuns.some(
          (r) => Boolean(r.href) || Boolean(r.bold)
        );
        setFieldRuns(runsKey, hasRich ? nextRuns : null);
        requestAnimationFrame(() => {
          el.focus();
          el.setSelectionRange(start, end);
        });
      }
      return;
    }

    if (runsKey && mod && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      e.stopPropagation();
      const el = e.currentTarget;
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      if (start === end) return;
      const plain = runsToPlainText(effectiveRuns);
      const r = el.getBoundingClientRect();
      emitLinkPopover({
        selectedText: plain.slice(start, end),
        initialUrl: findHrefInRange(effectiveRuns, start, end) ?? '',
        rect: { top: r.top, left: r.left, bottom: r.bottom },
        onApply: (normalizedUrl) => {
          const nextRuns = applyLinkToRuns(
            effectiveRuns,
            start,
            end,
            normalizedUrl
          );
          const hasRich = nextRuns.some(
            (run) => Boolean(run.href) || Boolean(run.bold)
          );
          setFieldRuns(runsKey, hasRich ? nextRuns : null);
        },
        onRemove: () => {
          const nextRuns = removeLinkFromRuns(effectiveRuns, start, end);
          const hasRich = nextRuns.some(
            (run) => Boolean(run.href) || Boolean(run.bold)
          );
          setFieldRuns(runsKey, hasRich ? nextRuns : null);
        },
      });
      return;
    }

    onKeyDown?.(e);
  };

  // When `runsKey` is NOT provided, render a simple dark auto-expanding textarea
  if (!runsKey) {
    return (
      <textarea
        ref={ref}
        rows={1}
        value={value}
        placeholder={placeholder}
        onChange={onChange}
        onKeyDown={onKeyDown}
        className={`studio-textarea resize-none overflow-hidden ${className}`}
        {...rest}
      />
    );
  }

  // With `runsKey`: dark live rich-overlay mirror so Ctrl+B bold & Ctrl+K links show immediately!
  return (
    <div className="relative grid w-full min-w-0">
      <div
        aria-hidden="true"
        className="col-start-1 row-start-1 w-full bg-[#090D16] border border-transparent rounded-md px-2.5 py-1.5 text-xs leading-[normal] text-slate-100 whitespace-pre-wrap break-words pointer-events-none"
        style={{
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
          minHeight: '38px',
        }}
      >
        {value ? (
          effectiveRuns.map((run, idx) => {
            let content: React.ReactNode = run.text;
            if (run.bold) {
              content = <strong className="font-bold text-white">{content}</strong>;
            }
            if (run.href) {
              return (
                <span
                  key={idx}
                  className="underline decoration-violet-400 text-violet-300 underline-offset-2"
                >
                  {content}
                </span>
              );
            }
            return <React.Fragment key={idx}>{content}</React.Fragment>;
          })
        ) : (
          <span className="text-slate-500">{placeholder}</span>
        )}
      </div>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        placeholder=""
        onChange={onChange}
        onKeyDown={handleKeyDown}
        className={`live-overlay-input-dark studio-textarea col-start-1 row-start-1 w-full resize-none overflow-hidden bg-transparent border border-[#1E293B] rounded-md px-2.5 py-1.5 text-xs leading-[normal] focus:outline-none focus:border-violet-500 transition-colors`}
        style={{
          color: 'transparent',
          caretColor: '#e2e8f0',
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
        }}
        {...rest}
      />
    </div>
  );
};
