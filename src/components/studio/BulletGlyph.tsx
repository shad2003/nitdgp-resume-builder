import React from 'react';
import {
  BULLET_GLYPH_MAP,
  BulletStyle,
  normalizeBulletStyle,
} from '../../types/resume';

interface BulletGlyphProps {
  style: BulletStyle | string;
  className?: string;
}

/**
 * Crisp inline SVG glyph for `disc`, `circle`, `square`, and `arrow`/`triangle`,
 * optically matched in weight and baseline alignment to `❖` (diamond4).
 * Uses `currentColor` and `print-color-adjust: exact` for crisp PDF export.
 */
export const BulletGlyph: React.FC<BulletGlyphProps> = ({
  style,
  className = '',
}) => {
  const normalized = normalizeBulletStyle(style);

  if (normalized === 'none') return null;

  const baseSlot = `inline-flex items-center justify-center w-3.5 shrink-0 select-none ${className}`;
  const printStyle: React.CSSProperties = {
    WebkitPrintColorAdjust: 'exact',
    printColorAdjust: 'exact',
  };

  if (normalized === 'disc') {
    return (
      <span className={baseSlot} aria-hidden="true" style={printStyle}>
        <svg
          viewBox="0 0 12 12"
          className="w-[0.68em] h-[0.68em] min-w-[6px] min-h-[6px] fill-current block"
          style={printStyle}
        >
          <circle cx="6" cy="6" r="4.3" />
        </svg>
      </span>
    );
  }

  if (normalized === 'circle') {
    return (
      <span className={baseSlot} aria-hidden="true" style={printStyle}>
        <svg
          viewBox="0 0 12 12"
          className="w-[0.7em] h-[0.7em] min-w-[6px] min-h-[6px] block"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          style={printStyle}
        >
          <circle cx="6" cy="6" r="3.9" />
        </svg>
      </span>
    );
  }

  if (normalized === 'square') {
    return (
      <span className={baseSlot} aria-hidden="true" style={printStyle}>
        <svg
          viewBox="0 0 12 12"
          className="w-[0.66em] h-[0.66em] min-w-[6px] min-h-[6px] fill-current block"
          style={printStyle}
        >
          <rect x="2" y="2" width="8" height="8" rx="0.6" />
        </svg>
      </span>
    );
  }

  if (normalized === 'arrow') {
    return (
      <span className={baseSlot} aria-hidden="true" style={printStyle}>
        <svg
          viewBox="0 0 12 12"
          className="w-[0.78em] h-[0.78em] min-w-[7px] min-h-[7px] fill-current block"
          style={printStyle}
        >
          <polygon points="2.2,1.5 10.4,6 2.2,10.5" />
        </svg>
      </span>
    );
  }

  // Keep `diamond4` (❖), `star` (★), and `checkbox` (☑) intact as native glyphs
  return (
    <span
      className={`${baseSlot} leading-none`}
      aria-hidden="true"
      style={printStyle}
    >
      {BULLET_GLYPH_MAP[normalized]}
    </span>
  );
};
