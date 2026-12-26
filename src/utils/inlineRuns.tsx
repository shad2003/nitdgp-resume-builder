import React from 'react';
import { normalizeUrl } from './url';

export interface TextRun {
  text: string;
  href?: string;
  bold?: boolean;
}

/** Merge adjacent runs that share identical formatting and drop empty runs. */
export function normalizeRuns(runs: TextRun[]): TextRun[] {
  const out: TextRun[] = [];
  for (const r of runs) {
    if (!r.text) continue;
    const href = r.href ? normalizeUrl(r.href) : undefined;
    const bold = Boolean(r.bold);
    const prev = out[out.length - 1];
    if (prev && prev.href === href && Boolean(prev.bold) === bold) {
      prev.text += r.text;
    } else {
      out.push({
        text: r.text,
        ...(href ? { href } : {}),
        ...(bold ? { bold: true } : {}),
      });
    }
  }
  return out;
}

export function runsToPlainText(runs: TextRun[]): string {
  return runs.map((r) => r.text).join('');
}

/** Convert legacy **bold** strings into clean TextRun[] with zero raw asterisks. */
export function parseTextToRuns(raw: string): TextRun[] {
  if (!raw) return [];
  if (!raw.includes('**')) return [{ text: raw }];

  const runs: TextRun[] = [];
  const parts = raw.split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      runs.push({ text: part.slice(2, -2), bold: true });
    } else {
      const cleaned = part.replace(/\*\*/g, '');
      if (cleaned) runs.push({ text: cleaned });
    }
  }
  return normalizeRuns(runs);
}

/** Split runs at exact character offset boundaries and return mapped runs. */
function sliceAndMapRuns(
  runs: TextRun[],
  start: number,
  end: number,
  transform: (run: TextRun) => TextRun
): TextRun[] {
  if (start >= end) return runs;
  const next: TextRun[] = [];
  let cursor = 0;

  for (const run of runs) {
    const rStart = cursor;
    const rEnd = cursor + run.text.length;
    cursor = rEnd;

    if (rEnd <= start || rStart >= end) {
      next.push(run);
      continue;
    }

    const beforeLen = Math.max(0, start - rStart);
    const overlapEnd = Math.min(run.text.length, end - rStart);

    if (beforeLen > 0) {
      next.push({ ...run, text: run.text.slice(0, beforeLen) });
    }
    const middleText = run.text.slice(beforeLen, overlapEnd);
    if (middleText) {
      next.push(transform({ ...run, text: middleText }));
    }
    if (overlapEnd < run.text.length) {
      next.push({ ...run, text: run.text.slice(overlapEnd) });
    }
  }

  return normalizeRuns(next);
}

/** Apply a normalized hyperlink URL to the selected character range. */
export function applyLinkToRuns(
  runs: TextRun[],
  start: number,
  end: number,
  rawUrl: string
): TextRun[] {
  const href = normalizeUrl(rawUrl);
  if (!href) return removeLinkFromRuns(runs, start, end);
  return sliceAndMapRuns(runs, start, end, (r) => ({ ...r, href }));
}

/** Remove hyperlinks overlapping the selected character range. */
export function removeLinkFromRuns(
  runs: TextRun[],
  start: number,
  end: number
): TextRun[] {
  return sliceAndMapRuns(runs, start, end, (r) => {
    const { href: _drop, ...rest } = r;
    return rest;
  });
}

/** Return the first href intersecting [start, end], if any. */
export function findHrefInRange(
  runs: TextRun[],
  start: number,
  end: number
): string | undefined {
  let cursor = 0;
  for (const run of runs) {
    const rStart = cursor;
    const rEnd = cursor + run.text.length;
    cursor = rEnd;
    if (start === end) {
      if (start >= rStart && start <= rEnd && run.href) return run.href;
    } else if (rEnd > start && rStart < end && run.href) {
      return run.href;
    }
  }
  return undefined;
}

/** Toggle bold on the selected character range inside TextRun[]. */
export function toggleBoldInRuns(
  runs: TextRun[],
  start: number,
  end: number
): TextRun[] {
  if (start >= end) return runs;
  let allBold = true;
  let hasOverlap = false;
  let cursor = 0;
  for (const run of runs) {
    const rStart = cursor;
    const rEnd = cursor + run.text.length;
    cursor = rEnd;
    if (rEnd > start && rStart < end) {
      hasOverlap = true;
      if (!run.bold) allBold = false;
    }
  }
  if (!hasOverlap) return runs;
  const targetBold = !allBold;
  return sliceAndMapRuns(runs, start, end, (r) => ({
    ...r,
    ...(targetBold ? { bold: true } : { bold: undefined }),
  }));
}

/**
 * Apply a single plain-text edit (diff between previous plain text and next plain text)
 * onto existing TextRun[], preserving inline bold & href spans cleanly with ZERO cursor jumping.
 */
export function patchRunsWithPlainText(
  existingRuns: TextRun[],
  nextPlain: string
): TextRun[] {
  const prevPlain = runsToPlainText(existingRuns);
  if (prevPlain === nextPlain) return existingRuns;
  if (existingRuns.length === 0) return nextPlain ? [{ text: nextPlain }] : [];

  // Longest common prefix
  let prefix = 0;
  const minLen = Math.min(prevPlain.length, nextPlain.length);
  while (prefix < minLen && prevPlain[prefix] === nextPlain[prefix]) {
    prefix += 1;
  }

  // Longest common suffix
  let prevSuffix = prevPlain.length;
  let nextSuffix = nextPlain.length;
  while (
    prevSuffix > prefix &&
    nextSuffix > prefix &&
    prevPlain[prevSuffix - 1] === nextPlain[nextSuffix - 1]
  ) {
    prevSuffix -= 1;
    nextSuffix -= 1;
  }

  const inserted = nextPlain.slice(prefix, nextSuffix);

  // Pick style of the run immediately touching the edit point
  let inheritStyle: { href?: string; bold?: boolean } = {};
  let cursor = 0;
  for (const r of existingRuns) {
    const rStart = cursor;
    const rEnd = cursor + r.text.length;
    cursor = rEnd;
    if (prefix > rStart && prefix <= rEnd) {
      inheritStyle = {
        ...(r.href && prefix < rEnd ? { href: r.href } : {}),
        ...(r.bold ? { bold: true } : {}),
      };
      break;
    }
  }

  const out: TextRun[] = [];
  cursor = 0;
  let insertedPlaced = false;

  for (const r of existingRuns) {
    const rStart = cursor;
    const rEnd = cursor + r.text.length;
    cursor = rEnd;

    if (rEnd <= prefix) {
      out.push(r);
      continue;
    }

    if (rStart >= prevSuffix) {
      if (!insertedPlaced && inserted) {
        out.push({ text: inserted, ...inheritStyle });
        insertedPlaced = true;
      }
      out.push(r);
      continue;
    }

    // Overlaps edited region
    if (rStart < prefix) {
      out.push({ ...r, text: r.text.slice(0, prefix - rStart) });
    }
    if (!insertedPlaced && inserted) {
      out.push({ text: inserted, ...inheritStyle });
      insertedPlaced = true;
    }
    if (rEnd > prevSuffix) {
      out.push({ ...r, text: r.text.slice(prevSuffix - rStart) });
    }
  }

  if (!insertedPlaced && inserted) {
    out.push({ text: inserted, ...inheritStyle });
  }

  return normalizeRuns(out);
}

/** Render TextRun[] into real JSX with clickable <a> links and <strong> bold segments. */
export function renderRuns(runs: TextRun[]): React.ReactNode {
  return runs.map((run, idx) => {
    let content: React.ReactNode = run.text;
    if (run.bold) {
      content = <strong className="font-bold">{content}</strong>;
    }
    if (run.href) {
      const href = normalizeUrl(run.href);
      return (
        <a
          key={idx}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          title={href}
          className="pointer-events-auto underline decoration-neutral-500 hover:decoration-violet-600 hover:text-violet-700 underline-offset-2"
        >
          {content}
        </a>
      );
    }
    return <React.Fragment key={idx}>{content}</React.Fragment>;
  });
}
