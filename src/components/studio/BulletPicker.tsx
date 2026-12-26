import React, { useEffect, useRef, useState } from 'react';
import {
  BULLET_OPTIONS,
  BulletStyle,
  normalizeBulletStyle,
} from '../../types/resume';
import { BulletGlyph } from './BulletGlyph';

interface BulletPickerProps {
  value: BulletStyle | string;
  onChange: (next: BulletStyle) => void;
  variant?: 'paper' | 'dark';
  readOnly?: boolean;
}

/**
 * Compact per-line bullet picker using crisp inline SVG `BulletGlyph`.
 * Opens a small popover containing ❖, • (dot), ★, ◦ (circle), ☑, ▪ (square), ▸ (triangle), and None.
 */
export const BulletPicker: React.FC<BulletPickerProps> = ({
  value,
  onChange,
  variant = 'paper',
  readOnly = false,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const normalized = normalizeBulletStyle(value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  // Optical vertical alignment offset matching first line of text across all fonts & scales
  const paperAlignCls =
    normalized === 'diamond4' || normalized === 'star' || normalized === 'checkbox'
      ? 'translate-y-[0.02em]'
      : 'translate-y-[0.26em]';

  if (variant === 'paper') {
    if (readOnly) {
      if (normalized === 'none') return null;
      return (
        <span
          className={`w-3.5 shrink-0 flex items-center justify-center text-black ${paperAlignCls}`}
          aria-hidden="true"
        >
          <BulletGlyph style={normalized} />
        </span>
      );
    }

    return (
      <div
        ref={containerRef}
        className={`relative w-3.5 shrink-0 flex items-center justify-center ${
          open ? 'z-50' : ''
        } ${normalized === 'none' ? 'print:hidden' : ''} ${
          normalized === 'none' ? 'translate-y-[0.18em]' : paperAlignCls
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title="Change bullet symbol for this line only"
          aria-label="Change bullet symbol"
          className={`w-3.5 h-3.5 flex items-center justify-center rounded-[2px] transition-colors print:bg-transparent print:ring-0 ${
            normalized === 'none'
              ? 'text-neutral-300 opacity-0 group-hover/line:opacity-100 focus:opacity-100 hover:bg-amber-100 text-[9px] font-sans'
              : 'text-black hover:bg-amber-100 hover:ring-1 hover:ring-amber-300'
          }`}
        >
          {normalized === 'none' ? (
            '○'
          ) : (
            <BulletGlyph style={normalized} />
          )}
        </button>

        {open && (
          <div
            className="no-print absolute left-0 top-full mt-1 z-50 bg-[#0F172A] border border-[#334155] rounded-lg shadow-2xl p-1.5 flex items-center gap-0.5 font-sans"
            onMouseDown={(e) => e.stopPropagation()}
          >
            {BULLET_OPTIONS.map((opt) => {
              const active = opt.id === normalized;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange(opt.id);
                    setOpen(false);
                  }}
                  title={`${opt.label}`}
                  className={`min-w-[26px] h-7 px-1 rounded flex items-center justify-center text-xs transition-colors ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-200 hover:bg-slate-700/80'
                  }`}
                >
                  {opt.id === 'none' ? (
                    <span className="text-[9px] font-medium px-0.5">None</span>
                  ) : (
                    <BulletGlyph style={opt.id} />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Dark drawer variant
  return (
    <div ref={containerRef} className={`relative shrink-0 ${open ? 'z-50' : ''}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Bullet style for this line"
        className={`w-7 h-7 rounded-md border flex items-center justify-center text-xs transition-colors ${
          normalized === 'none'
            ? 'bg-[#090D16] border-[#1E293B] text-slate-500 text-[9px] font-medium'
            : 'bg-[#090D16] border-[#334155] text-violet-300 hover:border-violet-500'
        }`}
      >
        {normalized === 'none' ? '—' : <BulletGlyph style={normalized} />}
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 bg-[#0F172A] border border-[#334155] rounded-lg shadow-2xl p-1.5 flex items-center gap-0.5">
          {BULLET_OPTIONS.map((opt) => {
            const active = opt.id === normalized;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onChange(opt.id);
                  setOpen(false);
                }}
                title={`${opt.label}`}
                className={`min-w-[26px] h-7 px-1 rounded flex items-center justify-center text-xs transition-colors ${
                  active
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-200 hover:bg-slate-700/80'
                }`}
              >
                {opt.id === 'none' ? (
                  <span className="text-[9px] font-medium px-0.5">None</span>
                ) : (
                  <BulletGlyph style={opt.id} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
