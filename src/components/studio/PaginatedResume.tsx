import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useResumeStore } from '../../store/useResumeStore';
import { resolveResumeFontStack } from '../../types/resume';
import {
  buildResumeAtoms,
  packAtomsIntoPages,
  PageAtom,
} from '../../utils/paginateResume';
import { AtomRenderer } from './AtomRenderer';

interface PaginatedResumeProps {
  readOnly?: boolean;
  onOpenPhotoAdjuster?: () => void;
  onPageCountChange?: (count: number) => void;
  pageRefs: React.MutableRefObject<Record<number, HTMLDivElement | null>>;
}

export const PaginatedResume: React.FC<PaginatedResumeProps> = ({
  readOnly = false,
  onOpenPhotoAdjuster,
  onPageCountChange,
  pageRefs,
}) => {
  const { profile, education, sections, settings, totalPages } = useResumeStore();

  const fontStack = useMemo(
    () => resolveResumeFontStack(settings.fontFamily),
    [settings.fontFamily]
  );

  const atoms = useMemo(
    () => buildResumeAtoms(education, sections),
    [education, sections]
  );

  const measureContainerRef = useRef<HTMLDivElement>(null);
  const usableHeightProbeRef = useRef<HTMLDivElement>(null);

  const [pages, setPages] = useState<PageAtom[][]>(() => [atoms]);

  const recomputePages = useCallback(() => {
    const container = measureContainerRef.current;
    const probe = usableHeightProbeRef.current;
    if (!container || !probe) return;

    const maxPageHeightPx = probe.getBoundingClientRect().height || 937;
    const heights: Record<string, number> = {};

    const children = container.querySelectorAll<HTMLElement>('[data-atom-key]');
    children.forEach((el) => {
      const k = el.getAttribute('data-atom-key');
      if (k) {
        heights[k] = Math.ceil(el.getBoundingClientRect().height);
      }
    });

    const packed = packAtomsIntoPages(
      atoms,
      heights,
      maxPageHeightPx,
      totalPages
    );
    setPages((prev) => {
      if (
        prev.length === packed.length &&
        prev.every(
          (pg, i) =>
            pg.length === packed[i].length &&
            pg.every((a, j) => a.key === packed[i][j].key)
        )
      ) {
        return prev;
      }
      return packed;
    });
    onPageCountChange?.(packed.length);
  }, [atoms, totalPages, onPageCountChange]);

  // Measure immediately on data / typography / font changes
  useLayoutEffect(() => {
    recomputePages();
  }, [recomputePages, profile, education, sections, settings, fontStack]);

  // Re-measure when web fonts finish loading or any measured block resizes
  useEffect(() => {
    let active = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (active) recomputePages();
      });
    }
    const timer = window.setTimeout(() => {
      if (active) recomputePages();
    }, 350);

    const container = measureContainerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }

    const ro = new ResizeObserver(() => {
      if (active) recomputePages();
    });
    ro.observe(container);

    return () => {
      active = false;
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, [recomputePages, fontStack]);

  return (
    <>
      {/* Hidden exact-width measurer (210mm - 26mm = 184mm) + 248mm safe usable height probe */}
      <div
        aria-hidden="true"
        className="no-print"
        style={{
          position: 'fixed',
          left: '-99999px',
          top: 0,
          width: '184mm',
          visibility: 'hidden',
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <div
          ref={usableHeightProbeRef}
          style={{ position: 'absolute', height: '248mm', width: '1px' }}
        />
        <div
          ref={measureContainerRef}
          style={{
            fontFamily: fontStack,
            lineHeight: settings.lineSpacing,
            overflowWrap: 'anywhere',
            wordBreak: 'break-word',
          }}
        >
          {atoms.map((atom) => (
            <div key={atom.key} data-atom-key={atom.key} className="min-w-0 max-w-full">
              <AtomRenderer atom={atom} measureMode />
            </div>
          ))}
        </div>
      </div>

      {/* Rendered A4 Page Stack (Page 1 .. Page N) */}
      {pages.map((pageAtoms, pIdx) => {
        const pageNum = pIdx + 1;
        return (
          <div
            key={`a4-page-${pageNum}`}
            ref={(el) => {
              pageRefs.current[pageNum] = el;
            }}
            data-page-number={pageNum}
            className="resume-page print-page-slot flex flex-col items-center"
          >
            <div className="no-print w-full flex items-center justify-between mb-1.5 px-1 text-[11px] font-mono text-slate-500">
              <span>
                Page {pageNum} of {pages.length}
                {pageNum === 1 ? ' — Official Header & Academics' : ''}
              </span>
              <span>210 × 297 mm</span>
            </div>

            <article
              className="a4-sheet"
              style={{
                fontFamily: fontStack,
                lineHeight: settings.lineSpacing,
              }}
              aria-label={`Resume Page ${pageNum}`}
            >
              {/* Content Zone (guaranteed <= 184mm wide and <= 248mm tall) */}
              <div className="w-full min-w-0 max-w-full">
                {pageAtoms.length > 0 ? (
                  pageAtoms.map((atom, aIdx) => (
                    <AtomRenderer
                      key={atom.key}
                      atom={atom}
                      readOnly={readOnly}
                      isFirstAtomOnPage={aIdx === 0}
                      onOpenPhotoAdjuster={onOpenPhotoAdjuster}
                    />
                  ))
                ) : (
                  <div className="h-[210mm] flex items-center justify-center no-print">
                    <div className="border border-dashed border-neutral-300 rounded-md px-6 py-8 text-center">
                      <p className="font-sans text-xs font-medium text-neutral-500">
                        Page {pageNum} is currently empty
                      </p>
                      <p className="font-sans text-[11px] text-neutral-400 mt-1">
                        Overflow content from earlier pages flows here
                        automatically, or add more sections from the left drawer.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Strictly Locked, Non-Editable TnP Footer pinned in bottom 18mm band */}
              <footer className="a4-footer" contentEditable={false}>
                <div className="w-full flex items-center gap-3.5">
                  <div
                    className="flex-1"
                    style={{ borderTop: '1.5px solid #7f9ec4' }}
                  />
                  <div className="text-center font-serif leading-[1.28] shrink-0 text-[#546d8c]">
                    <div className="text-[9.5px] font-medium tracking-[0.02em]">
                      Training and Placement Cell
                    </div>
                    <div className="text-[9px] tracking-[0.015em]">
                      National Institute of Technology Durgapur
                    </div>
                  </div>
                  <div
                    className="flex-1"
                    style={{ borderTop: '1.5px solid #7f9ec4' }}
                  />
                </div>
              </footer>
            </article>
          </div>
        );
      })}
    </>
  );
};
