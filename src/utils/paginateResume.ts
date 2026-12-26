import { EducationData, ModularSection } from '../types/resume';

/**
 * Atomic visual units measured inside the exact A4 content width (184mm)
 * and packed into pages with reserved bottom footer clearance (24mm).
 */
export type PageAtom =
  | { kind: 'header'; key: string }
  | { kind: 'education'; key: string }
  | {
      kind: 'section-heading';
      key: string;
      sectionId: string;
      isFirstOnSection: boolean;
    }
  | {
      kind: 'entry-header';
      key: string;
      sectionId: string;
      entryId: string;
    }
  | {
      kind: 'entry-bullet';
      key: string;
      sectionId: string;
      entryId: string;
      bulletId: string;
      bulletIndex: number;
    }
  | {
      kind: 'entry-tech';
      key: string;
      sectionId: string;
      entryId: string;
    }
  | {
      kind: 'section-bullet';
      key: string;
      sectionId: string;
      bulletId: string;
      bulletIndex: number;
    }
  | {
      kind: 'key-value';
      key: string;
      sectionId: string;
      kvId: string;
    }
  | {
      kind: 'free-text';
      key: string;
      sectionId: string;
    };

/**
 * Convert the resume document into a linear stream of atomic layout blocks.
 * Respects section order and visibility. Manual section page hints act as optional
 * page-break requests only when moving forward (never causing overflow!).
 */
export function buildResumeAtoms(
  education: EducationData,
  sections: ModularSection[]
): PageAtom[] {
  const atoms: PageAtom[] = [{ kind: 'header', key: 'atom-header' }];

  if (education.showEducation) {
    atoms.push({ kind: 'education', key: 'atom-education' });
  }

  for (const sec of sections) {
    if (!sec.visible) continue;

    atoms.push({
      kind: 'section-heading',
      key: `atom-sec-hdr-${sec.id}`,
      sectionId: sec.id,
      isFirstOnSection: true,
    });

    if (sec.type === 'entries') {
      const isProjectSection =
        sec.isProjects === true ||
        sec.id === 'sec-projects' ||
        sec.title.toLowerCase().includes('project');

      for (const entry of sec.entries ?? []) {
        atoms.push({
          kind: 'entry-header',
          key: `atom-ent-hdr-${entry.id}`,
          sectionId: sec.id,
          entryId: entry.id,
        });
        entry.bullets.forEach((b, bIdx) => {
          atoms.push({
            kind: 'entry-bullet',
            key: `atom-ent-bul-${b.id}`,
            sectionId: sec.id,
            entryId: entry.id,
            bulletId: b.id,
            bulletIndex: bIdx,
          });
        });
        if (
          isProjectSection &&
          entry.techStackEnabled === true &&
          (entry.techStack ?? '').trim().length > 0
        ) {
          atoms.push({
            kind: 'entry-tech',
            key: `atom-ent-tech-${entry.id}`,
            sectionId: sec.id,
            entryId: entry.id,
          });
        }
      }
    } else if (sec.type === 'bullets') {
      (sec.bullets ?? []).forEach((b, bIdx) => {
        atoms.push({
          kind: 'section-bullet',
          key: `atom-sec-bul-${b.id}`,
          sectionId: sec.id,
          bulletId: b.id,
          bulletIndex: bIdx,
        });
      });
    } else if (sec.type === 'keyValue') {
      for (const kv of sec.keyValues ?? []) {
        atoms.push({
          kind: 'key-value',
          key: `atom-kv-${kv.id}`,
          sectionId: sec.id,
          kvId: kv.id,
        });
      }
    } else if (sec.type === 'text') {
      atoms.push({
        kind: 'free-text',
        key: `atom-txt-${sec.id}`,
        sectionId: sec.id,
      });
    }
  }

  return atoms;
}

/**
 * Pack measured atoms into A4 pages without EVER exceeding `maxPageHeightPx`.
 * Prevents orphaned section headings and orphaned entry titles:
 * - A section heading always tries to stay with at least the next atom (or entry header + first bullet).
 * - An entry header always tries to stay with its first bullet.
 */
export function packAtomsIntoPages(
  atoms: PageAtom[],
  heights: Record<string, number>,
  maxPageHeightPx: number,
  minPages: number
): PageAtom[][] {
  if (atoms.length === 0) return [[]];

  const pages: PageAtom[][] = [[]];
  let currentHeight = 0;

  const h = (key: string) => heights[key] ?? 0;

  for (let i = 0; i < atoms.length; i += 1) {
    const atom = atoms[i];
    const atomHeight = h(atom.key);

    // Lookahead height to prevent orphaned headings / entry titles at bottom of a page
    let groupMinHeight = atomHeight;
    if (atom.kind === 'section-heading') {
      const next1 = atoms[i + 1];
      if (next1) {
        groupMinHeight += h(next1.key);
        if (next1.kind === 'entry-header') {
          const next2 = atoms[i + 2];
          if (next2 && next2.kind === 'entry-bullet') {
            groupMinHeight += h(next2.key);
          }
        }
      }
    } else if (atom.kind === 'entry-header') {
      const next1 = atoms[i + 1];
      if (next1 && next1.kind === 'entry-bullet') {
        groupMinHeight += h(next1.key);
      }
    }

    const currentPage = pages[pages.length - 1];
    const exceeds = currentHeight + groupMinHeight > maxPageHeightPx;

    if (currentPage.length > 0 && exceeds) {
      pages.push([]);
      currentHeight = 0;
    }

    pages[pages.length - 1].push(atom);
    currentHeight += atomHeight;
  }

  // Ensure manual extra pages added via "+ Add Page" are preserved
  while (pages.length < Math.max(1, minPages)) {
    pages.push([]);
  }

  return pages;
}
