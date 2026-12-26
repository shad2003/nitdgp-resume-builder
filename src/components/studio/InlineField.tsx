import React, { useMemo, useState } from 'react';
import { useResumeStore } from '../../store/useResumeStore';
import {
  applyLinkToRuns,
  findHrefInRange,
  parseTextToRuns,
  patchRunsWithPlainText,
  removeLinkFromRuns,
  renderRuns,
  runsToPlainText,
  TextRun,
  toggleBoldInRuns,
} from '../../utils/inlineRuns';
import { LinkPopoverRequest } from './InlineLinkPopover';

/** Lightweight global listener so BuilderPage mounts InlineLinkPopover once at root. */
type PopoverListener = (req: LinkPopoverRequest | null) => void;
const popoverListeners = new Set<PopoverListener>();

export function subscribeLinkPopover(listener: PopoverListener): () => void {
  popoverListeners.add(listener);
  return () => {
    popoverListeners.delete(listener);
  };
}

export function emitLinkPopover(req: LinkPopoverRequest | null) {
  popoverListeners.forEach((fn) => fn(req));
}

interface InlineFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  /** Stable key for persisting inline { text, href?, bold? } runs in Zustand. */
  runsKey?: string;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  multiline?: boolean;
  readOnly?: boolean;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  focusId?: string;
  ariaLabel?: string;
  onEnter?: () => void;
  onBackspaceEmpty?: () => void;
  onToggleBold?: () => void;
}

/**
 * Controlled live-overlay inline editor backed by native <input>/<textarea>.
 * - Mirror <span> renders REAL <strong> bold & <a> links IMMEDIATELY even while focused!
 * - Native <input>/<textarea> sits right on top with transparent text + visible caret,
 *   guaranteeing ZERO cursor jumping, clean pasting, and instant Ctrl/Cmd+B bold feedback.
 * - Mirror uses pointer-events-none; <a> tags use pointer-events-auto so links stay clickable
 *   while adjacent plain text clicks focus the editor cleanly.
 */
export const InlineField: React.FC<InlineFieldProps> = ({
  value,
  onChange,
  runsKey,
  placeholder = '',
  className = '',
  style,
  multiline = false,
  readOnly = false,
  bold = false,
  align = 'left',
  focusId,
  ariaLabel,
  onEnter,
  onBackspaceEmpty,
  onToggleBold,
}) => {
  const [focused, setFocused] = useState(false);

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

  const plainValue = useMemo(
    () => runsToPlainText(effectiveRuns),
    [effectiveRuns]
  );

  const alignClass =
    align === 'center'
      ? 'text-center'
      : align === 'right'
        ? 'text-right'
        : 'text-left';

  const weightClass = bold ? 'font-bold' : '';

  if (readOnly) {
    if (!plainValue) return null;
    return (
      <span
        className={`block min-w-0 max-w-full whitespace-pre-wrap ${alignClass} ${weightClass} ${className}`}
        style={{
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
          ...style,
        }}
      >
        {renderRuns(effectiveRuns)}
      </span>
    );
  }

  const commitRuns = (nextRuns: TextRun[]) => {
    const nextPlain = runsToPlainText(nextRuns);
    if (runsKey) {
      const hasRich = nextRuns.some((r) => Boolean(r.href) || Boolean(r.bold));
      setFieldRuns(runsKey, hasRich ? nextRuns : null);
    }
    // Only push plain text update when text characters actually changed
    if (nextPlain !== value) {
      onChange(nextPlain);
    }
  };

  const handleOpenLinkPopover = (
    el: HTMLInputElement | HTMLTextAreaElement
  ) => {
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (start === end) return;

    const selectedText = plainValue.slice(start, end);
    const existingHref = findHrefInRange(effectiveRuns, start, end) ?? '';
    const r = el.getBoundingClientRect();

    emitLinkPopover({
      selectedText,
      initialUrl: existingHref,
      rect: { top: r.top, left: r.left, bottom: r.bottom },
      onApply: (normalizedUrl) => {
        const nextRuns = applyLinkToRuns(
          effectiveRuns,
          start,
          end,
          normalizedUrl
        );
        commitRuns(nextRuns);
      },
      onRemove: () => {
        const nextRuns = removeLinkFromRuns(effectiveRuns, start, end);
        commitRuns(nextRuns);
      },
    });
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      e.stopPropagation();
      handleOpenLinkPopover(e.currentTarget);
      return;
    }
    if (mod && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      e.stopPropagation();
      const el = e.currentTarget;
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      if (start !== end) {
        const nextRuns = toggleBoldInRuns(effectiveRuns, start, end);
        commitRuns(nextRuns);
        requestAnimationFrame(() => {
          el.focus();
          el.setSelectionRange(start, end);
        });
      } else if (onToggleBold) {
        onToggleBold();
      }
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      if (!multiline || onEnter) {
        e.preventDefault();
        if (onEnter) {
          onEnter();
        } else {
          e.currentTarget.blur();
        }
      }
    } else if (
      e.key === 'Backspace' &&
      plainValue.length === 0 &&
      onBackspaceEmpty
    ) {
      e.preventDefault();
      onBackspaceEmpty();
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const raw = e.target.value;
    const nextPlain =
      multiline && !onEnter ? raw : raw.replace(/\r?\n/g, ' ');
    const patchedRuns = patchRunsWithPlainText(effectiveRuns, nextPlain);
    if (runsKey) {
      const hasRich = patchedRuns.some(
        (r) => Boolean(r.href) || Boolean(r.bold)
      );
      setFieldRuns(runsKey, hasRich ? patchedRuns : null);
    }
    onChange(nextPlain);
  };

  const hasLinks = effectiveRuns.some((r) => Boolean(r.href));

  // Single-line auto-width inline input (live bold & link mirror underneath transparent text)
  if (!multiline) {
    return (
      <span
        className={`inline-grid align-baseline min-w-0 max-w-full relative ${alignClass} ${weightClass} ${className}`}
        style={{
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
          ...style,
        }}
      >
        <span
          aria-hidden="true"
          className={`col-start-1 row-start-1 whitespace-pre-wrap min-w-[1ch] max-w-full px-[1px] rounded-[2px] pointer-events-none ${alignClass} ${
            focused
              ? 'bg-amber-50'
              : hasLinks
                ? 'relative z-20'
                : ''
          } ${!plainValue ? 'text-neutral-300 italic font-normal' : ''}`}
          style={{
            overflowWrap: 'anywhere',
            wordBreak: 'break-word',
          }}
        >
          {plainValue ? (
            renderRuns(effectiveRuns)
          ) : (
            <span className="print-placeholder">{placeholder || ' '}</span>
          )}
        </span>
        <input
          type="text"
          size={1}
          value={plainValue}
          data-focus-id={focusId}
          aria-label={ariaLabel || placeholder || 'Editable field'}
          placeholder=""
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          spellCheck={false}
          className={`live-overlay-input col-start-1 row-start-1 w-full min-w-0 max-w-full border-0 outline-none m-0 p-0 px-[1px] rounded-[2px] cursor-text bg-transparent hover:bg-amber-200/20 focus:ring-1 focus:ring-violet-500 print:hidden ${alignClass} ${
            focused ? 'z-30' : 'z-10'
          }`}
          style={{
            textTransform: 'inherit',
            font: 'inherit',
            color: 'transparent',
            caretColor: '#111827',
            letterSpacing: 'inherit',
            fontWeight: 'inherit',
          }}
        />
      </span>
    );
  }

  // Multi-line auto-grow textarea (live bold & link mirror underneath transparent text)
  return (
    <span
      className={`grid w-full min-w-0 max-w-full relative ${alignClass} ${weightClass} ${className}`}
      style={{
        overflowWrap: 'anywhere',
        wordBreak: 'break-word',
        ...style,
      }}
    >
      <span
        aria-hidden="true"
        className={`col-start-1 row-start-1 min-w-0 max-w-full whitespace-pre-wrap min-h-[1.2em] px-[1px] rounded-[2px] pointer-events-none ${alignClass} ${
          focused
            ? 'bg-amber-50'
            : hasLinks
              ? 'relative z-20'
              : ''
        } ${!plainValue ? 'text-neutral-300 italic font-normal' : ''}`}
        style={{
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
        }}
      >
        {plainValue ? (
          renderRuns(
            plainValue.endsWith('\n')
              ? [...effectiveRuns, { text: ' ' }]
              : effectiveRuns
          )
        ) : (
          <span className="print-placeholder">{placeholder || ' '}</span>
        )}
      </span>
      <textarea
        rows={1}
        value={plainValue}
        data-focus-id={focusId}
        aria-label={ariaLabel || placeholder || 'Editable text'}
        placeholder=""
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        spellCheck={false}
        className={`live-overlay-input col-start-1 row-start-1 w-full h-full min-w-0 max-w-full resize-none overflow-hidden border-0 outline-none m-0 p-0 px-[1px] rounded-[2px] cursor-text bg-transparent hover:bg-amber-200/20 focus:ring-1 focus:ring-violet-500 print:hidden ${alignClass} ${
          focused ? 'z-30' : 'z-10'
        }`}
        style={{
          font: 'inherit',
          color: 'transparent',
          caretColor: '#111827',
          letterSpacing: 'inherit',
          lineHeight: 'inherit',
          fontWeight: 'inherit',
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
        }}
      />
    </span>
  );
};
