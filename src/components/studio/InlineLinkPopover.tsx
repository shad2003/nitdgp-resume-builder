import React, { useEffect, useRef, useState } from 'react';
import { Link2, Trash2, X } from 'lucide-react';
import { normalizeUrl } from '../../utils/url';

export interface LinkPopoverRequest {
  selectedText: string;
  initialUrl: string;
  rect: { top: number; left: number; bottom: number };
  onApply: (normalizedUrl: string) => void;
  onRemove: () => void;
}

interface InlineLinkPopoverProps {
  request: LinkPopoverRequest | null;
  onClose: () => void;
}

/**
 * Compact popover opened when selecting text and pressing Ctrl+K / Cmd+K
 * (or clicking the inline link trigger). Allows applying or removing an HTTPS link.
 */
export const InlineLinkPopover: React.FC<InlineLinkPopoverProps> = ({
  request,
  onClose,
}) => {
  const [url, setUrl] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!request) return;
    setUrl(request.initialUrl || '');
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  }, [request]);

  useEffect(() => {
    if (!request) return;
    const onOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [request, onClose]);

  if (!request) return null;

  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 720;
  const popW = 292;
  const left = Math.min(Math.max(12, request.rect.left), viewportW - popW - 12);
  const preferBelow = request.rect.bottom + 148 < viewportH;
  const top = preferBelow
    ? Math.max(12, request.rect.bottom + 6)
    : Math.max(12, request.rect.top - 140);

  const handleApply = (e?: React.FormEvent) => {
    e?.preventDefault();
    const normalized = normalizeUrl(url);
    if (!normalized) {
      request.onRemove();
    } else {
      request.onApply(normalized);
    }
    onClose();
  };

  return (
    <div
      ref={boxRef}
      className="no-print fixed z-[90] w-[292px] rounded-xl bg-[#0F172A] border border-[#334155] shadow-2xl p-3 space-y-2.5 text-slate-100"
      style={{ top, left }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Link2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
          <span className="text-xs font-semibold text-white truncate">
            {request.initialUrl ? 'Edit Link' : 'Add Link'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-white p-0.5 rounded"
          aria-label="Close link popover"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-[10.5px] text-slate-400 truncate">
        Text:{' '}
        <span className="text-slate-200 font-medium">
          “{request.selectedText}”
        </span>
      </p>

      <form onSubmit={handleApply} className="space-y-2">
        <input
          ref={inputRef}
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="example.com or https://..."
          aria-label="Link URL"
          className="w-full bg-[#090D16] border border-[#1E293B] rounded-md px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
        />

        <div className="flex items-center justify-between gap-1.5">
          {request.initialUrl ? (
            <button
              type="button"
              onClick={() => {
                request.onRemove();
                onClose();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-[11px] font-medium text-rose-300 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              Remove Link
            </button>
          ) : (
            <span className="text-[9.5px] text-slate-500">
              Auto-adds https://
            </span>
          )}
          <button
            type="submit"
            className="px-3 py-1.5 rounded-md bg-violet-600 hover:bg-violet-500 text-[11px] font-semibold text-white transition-colors"
          >
            Apply
          </button>
        </div>
      </form>
    </div>
  );
};
