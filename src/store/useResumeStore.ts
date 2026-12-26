import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  BulletLine,
  BulletStyle,
  DEFAULT_DRAWER_WIDTH,
  DEFAULT_PHOTO_TRANSFORM,
  DEFAULT_TEMPLATE_SETTINGS,
  EntryCustomLink,
  HeaderField,
  ModularSection,
  PhotoTransform,
  ResumeDocument,
  SchoolRecord,
  SectionEntryItem,
  SectionKeyValueItem,
  SectionType,
  TemplateSettings,
} from '../types/resume';
import { SAMPLE_RESUME } from '../data/sampleResume';
import {
  parseTextToRuns,
  runsToPlainText,
  TextRun,
} from '../utils/inlineRuns';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function cloneSample(): ResumeDocument {
  return JSON.parse(JSON.stringify(SAMPLE_RESUME)) as ResumeDocument;
}

function isProjectSectionMeta(sec: Pick<ModularSection, 'isProjects' | 'id' | 'title'>): boolean {
  return (
    sec.isProjects === true ||
    sec.id === 'sec-projects' ||
    sec.title.toLowerCase().includes('project')
  );
}

/**
 * Convert any legacy `**...**` markdown markers found in persisted plain strings
 * into clean structured `inlineRuns` segments ({ text, bold?: true }) with zero raw asterisks.
 */
function migrateLegacyBoldToRuns(
  sections: ModularSection[],
  existingRuns: Record<string, TextRun[]>
): { sections: ModularSection[]; inlineRuns: Record<string, TextRun[]> } {
  const inlineRuns: Record<string, TextRun[]> = { ...existingRuns };

  const extract = (key: string, text: string): string => {
    if (!text.includes('**')) return text;
    const runs = parseTextToRuns(text);
    if (runs.some((r) => r.bold) && !inlineRuns[key]) {
      inlineRuns[key] = runs;
    }
    return runsToPlainText(runs);
  };

  const migrated = sections.map((sec) => {
    const next: ModularSection = { ...sec };
    if (sec.type === 'entries' && sec.entries) {
      next.entries = sec.entries.map((e) => ({
        ...e,
        techStack: e.techStack
          ? extract(`entry-${e.id}-tech`, e.techStack)
          : e.techStack,
        bullets: e.bullets.map((b) => ({
          ...b,
          text: extract(`entry-bul-${b.id}`, b.text),
        })),
      }));
    } else if (sec.type === 'bullets' && sec.bullets) {
      next.bullets = sec.bullets.map((b) => ({
        ...b,
        text: extract(`sec-bul-${b.id}`, b.text),
      }));
    } else if (sec.type === 'keyValue' && sec.keyValues) {
      next.keyValues = sec.keyValues.map((kv) => ({
        ...kv,
        value: extract(`kv-val-${kv.id}`, kv.value),
      }));
    } else if (sec.type === 'text' && typeof sec.text === 'string') {
      next.text = extract(`sec-txt-${sec.id}`, sec.text);
    }
    return next;
  });

  return { sections: migrated, inlineRuns };
}

/** Migrate legacy `technologies` / `toolsUsed` / project `subtitle` into `techStack`. */
function migrateLegacyProjectEntries(sections: ModularSection[]): ModularSection[] {
  return sections.map((sec) => {
    if (sec.type !== 'entries' || !isProjectSectionMeta(sec)) return sec;
    return {
      ...sec,
      entries: (sec.entries ?? []).map((rawEntry) => {
        const legacy = rawEntry as SectionEntryItem & {
          technologies?: string;
          toolsUsed?: string;
        };
        if (typeof legacy.techStack === 'string') {
          return {
            ...legacy,
            techStackLabel: legacy.techStackLabel || 'Tech Stack',
            techStackEnabled:
              typeof legacy.techStackEnabled === 'boolean'
                ? legacy.techStackEnabled
                : legacy.techStack.trim().length > 0,
          };
        }
        const migratedValue = (
          legacy.technologies ||
          legacy.toolsUsed ||
          legacy.subtitle ||
          ''
        ).trim();
        return {
          ...legacy,
          techStackLabel: legacy.techStackLabel || 'Tech Stack',
          techStack: migratedValue,
          techStackEnabled:
            typeof legacy.techStackEnabled === 'boolean'
              ? legacy.techStackEnabled
              : migratedValue.length > 0,
        };
      }),
    };
  });
}

function cloneSectionWithNewIds(sec: ModularSection): ModularSection {
  return {
    ...sec,
    id: makeId('sec'),
    title: `${sec.title} (Copy)`,
    ...(sec.entries
      ? {
          entries: sec.entries.map((e) => ({
            ...e,
            id: makeId('ent'),
            bullets: e.bullets.map((b) => ({ ...b, id: makeId('eb') })),
          })),
        }
      : {}),
    ...(sec.bullets
      ? {
          bullets: sec.bullets.map((b) => ({ ...b, id: makeId('bul') })),
        }
      : {}),
    ...(sec.keyValues
      ? {
          keyValues: sec.keyValues.map((kv) => ({ ...kv, id: makeId('kv') })),
        }
      : {}),
  };
}

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error';

interface ResumeStore extends ResumeDocument {
  // Cloud sync metadata (kept alongside LocalStorage instant fallback)
  activeResumeId: string | null;
  activeResumeTitle: string;
  syncStatus: SyncStatus;
  lastSavedAt: number | null;
  loadResumeDocument: (
    doc: ResumeDocument,
    meta?: { id: string | null; title: string }
  ) => void;
  setSyncMeta: (patch: {
    activeResumeId?: string | null;
    activeResumeTitle?: string;
    syncStatus?: SyncStatus;
    lastSavedAt?: number | null;
  }) => void;
  clearCloudSession: () => void;

  // Profile & fully customizable dynamic headerFields (NO logo mutations — strictly locked)
  setCvHeaderLabel: (label: string) => void;
  setDrawerWidth: (width: number) => void;
  addHeaderField: (label?: string, value?: string) => string;
  updateHeaderField: (
    id: string,
    patch: Partial<Omit<HeaderField, 'id'>>
  ) => void;
  deleteHeaderField: (id: string) => void;
  moveHeaderFieldOrder: (id: string, direction: 'up' | 'down') => void;
  reorderHeaderFields: (sourceId: string, targetId: string) => void;

  setPhotoDataUrl: (url: string | null) => void;
  updatePhotoTransform: (patch: Partial<PhotoTransform>) => void;
  resetPhotoTransform: () => void;

  // Template Settings
  updateSettings: (patch: Partial<TemplateSettings>) => void;
  resetTemplateDefaults: () => void;

  // Education (exact official layout: SEM 1-8 SGPA + CGPA, Higher Secondary & Secondary)
  toggleEducation: () => void;
  updateEducationField: (
    field:
      | 'heading'
      | 'graduationLabel'
      | 'schoolingLabel',
    value: string
  ) => void;
  updateEducationBullet: (
    which: 'graduationBullet' | 'schoolingBullet',
    style: BulletStyle
  ) => void;
  updateSemesterValue: (
    sem: number,
    field: 'sgpa' | 'cgpa',
    value: string
  ) => void;
  updateSchoolRecord: (
    id: string,
    patch: Partial<Omit<SchoolRecord, 'id'>>
  ) => void;
  addSchoolRecord: () => void;
  duplicateSchoolRecord: (id: string) => void;
  deleteSchoolRecord: (id: string) => void;

  // Education note bullets (per-line bulletStyle + bold)
  addEducationNote: (afterId?: string, style?: BulletStyle) => string;
  updateEducationNote: (id: string, patch: Partial<Omit<BulletLine, 'id'>>) => void;
  duplicateEducationNote: (id: string) => void;
  deleteEducationNote: (id: string) => void;

  // Pages
  addPage: () => number;
  deletePage: (pageNumber: number) => void;

  // Modular Sections
  addSection: (type: SectionType, title: string, page?: number) => string;
  duplicateSection: (id: string) => string | null;
  renameSection: (id: string, title: string) => void;
  toggleSectionVisibility: (id: string) => void;
  deleteSection: (id: string) => void;
  moveSectionPage: (id: string, page: number) => void;
  moveSectionOrder: (id: string, direction: 'up' | 'down') => void;
  reorderSections: (sourceId: string, targetId: string) => void;

  // Entries CRUD
  addEntry: (sectionId: string) => string;
  duplicateEntry: (sectionId: string, entryId: string) => void;
  updateEntry: (
    sectionId: string,
    entryId: string,
    patch: Partial<Omit<SectionEntryItem, 'id' | 'bullets' | 'customLinks'>>
  ) => void;
  addEntryCustomLink: (sectionId: string, entryId: string) => string;
  updateEntryCustomLink: (
    sectionId: string,
    entryId: string,
    linkId: string,
    patch: Partial<Omit<EntryCustomLink, 'id'>>
  ) => void;
  deleteEntryCustomLink: (
    sectionId: string,
    entryId: string,
    linkId: string
  ) => void;
  deleteEntry: (sectionId: string, entryId: string) => void;
  moveEntryOrder: (sectionId: string, entryId: string, direction: 'up' | 'down') => void;

  // Entry Bullets CRUD
  addEntryBullet: (
    sectionId: string,
    entryId: string,
    afterBulletId?: string,
    defaultStyle?: BulletStyle
  ) => string;
  updateEntryBullet: (
    sectionId: string,
    entryId: string,
    bulletId: string,
    patch: Partial<Omit<BulletLine, 'id'>>
  ) => void;
  duplicateEntryBullet: (sectionId: string, entryId: string, bulletId: string) => void;
  deleteEntryBullet: (sectionId: string, entryId: string, bulletId: string) => void;

  // Section Bullets CRUD
  addBulletItem: (
    sectionId: string,
    afterBulletId?: string,
    defaultStyle?: BulletStyle
  ) => string;
  updateBulletItem: (
    sectionId: string,
    bulletId: string,
    patch: Partial<Omit<BulletLine, 'id'>>
  ) => void;
  duplicateBulletItem: (sectionId: string, bulletId: string) => void;
  deleteBulletItem: (sectionId: string, bulletId: string) => void;
  moveBulletOrder: (sectionId: string, bulletId: string, direction: 'up' | 'down') => void;

  // Key-Value CRUD
  addKeyValueItem: (
    sectionId: string,
    afterId?: string,
    defaultStyle?: BulletStyle
  ) => string;
  updateKeyValueItem: (
    sectionId: string,
    kvId: string,
    patch: Partial<Omit<SectionKeyValueItem, 'id'>>
  ) => void;
  duplicateKeyValueItem: (sectionId: string, kvId: string) => void;
  deleteKeyValueItem: (sectionId: string, kvId: string) => void;
  moveKeyValueOrder: (sectionId: string, kvId: string, direction: 'up' | 'down') => void;

  // Text CRUD
  updateSectionText: (sectionId: string, text: string) => void;
  toggleSectionTextBold: (sectionId: string) => void;

  // Reset
  resetToSample: () => void;

  // Inline rich text runs ({ text, href?, bold? }) keyed by field ID
  setFieldRuns: (
    fieldKey: string,
    runs: import('../utils/inlineRuns').TextRun[] | null
  ) => void;
}

export const useResumeStore = create<ResumeStore>()(
  persist(
    (set, get) => ({
      ...cloneSample(),
      activeResumeId: null,
      activeResumeTitle: 'NIT DGP Placement CV',
      syncStatus: 'idle' as SyncStatus,
      lastSavedAt: null,

      loadResumeDocument: (doc, meta) => {
        const sample = cloneSample();
        const rawSections = Array.isArray(doc.sections)
          ? doc.sections
          : sample.sections;
        const techMigrated = migrateLegacyProjectEntries(rawSections);
        const { sections, inlineRuns } = migrateLegacyBoldToRuns(
          techMigrated,
          doc.inlineRuns ?? {}
        );
        set({
          profile: { ...sample.profile, ...doc.profile },
          education: { ...sample.education, ...doc.education },
          sections,
          settings: { ...sample.settings, ...doc.settings },
          totalPages: Math.max(1, doc.totalPages ?? sample.totalPages),
          drawerWidth: doc.drawerWidth ?? sample.drawerWidth,
          inlineRuns,
          ...(meta
            ? {
                activeResumeId: meta.id,
                activeResumeTitle: meta.title,
                syncStatus: meta.id ? ('saved' as SyncStatus) : ('idle' as SyncStatus),
                lastSavedAt: meta.id ? Date.now() : null,
              }
            : {}),
        });
      },

      setSyncMeta: (patch) => set((state) => ({ ...state, ...patch })),

      clearCloudSession: () =>
        set((state) => {
          if (state.activeResumeId) {
            return {
              ...cloneSample(),
              activeResumeId: null,
              activeResumeTitle: 'NIT DGP Placement CV',
              syncStatus: 'idle' as SyncStatus,
              lastSavedAt: null,
            };
          }
          return {
            activeResumeId: null,
            activeResumeTitle: 'NIT DGP Placement CV',
            syncStatus: 'idle' as SyncStatus,
            lastSavedAt: null,
          };
        }),

      setCvHeaderLabel: (cvHeaderLabel) =>
        set((state) => ({
          profile: { ...state.profile, cvHeaderLabel },
        })),

      setDrawerWidth: (drawerWidth) => set({ drawerWidth }),

      addHeaderField: (label = 'New Field', value = '') => {
        const id = makeId('hf');
        set((state) => ({
          profile: {
            ...state.profile,
            headerFields: [
              ...state.profile.headerFields,
              { id, label, value, bold: false },
            ],
          },
        }));
        return id;
      },

      updateHeaderField: (id, patch) =>
        set((state) => ({
          profile: {
            ...state.profile,
            headerFields: state.profile.headerFields.map((f) =>
              f.id === id ? { ...f, ...patch } : f
            ),
          },
        })),

      deleteHeaderField: (id) =>
        set((state) => ({
          profile: {
            ...state.profile,
            headerFields: state.profile.headerFields.filter((f) => f.id !== id),
          },
        })),

      moveHeaderFieldOrder: (id, direction) =>
        set((state) => {
          const fields = [...state.profile.headerFields];
          const idx = fields.findIndex((f) => f.id === id);
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (idx === -1 || targetIdx < 0 || targetIdx >= fields.length) {
            return state;
          }
          const [moved] = fields.splice(idx, 1);
          fields.splice(targetIdx, 0, moved);
          return { profile: { ...state.profile, headerFields: fields } };
        }),

      reorderHeaderFields: (sourceId, targetId) =>
        set((state) => {
          if (sourceId === targetId) return state;
          const fields = [...state.profile.headerFields];
          const sourceIdx = fields.findIndex((f) => f.id === sourceId);
          const targetIdx = fields.findIndex((f) => f.id === targetId);
          if (sourceIdx === -1 || targetIdx === -1) return state;
          const [moved] = fields.splice(sourceIdx, 1);
          fields.splice(targetIdx, 0, moved);
          return { profile: { ...state.profile, headerFields: fields } };
        }),

      setPhotoDataUrl: (url) =>
        set((state) => ({
          profile: {
            ...state.profile,
            photoDataUrl: url,
            photoTransform: { ...DEFAULT_PHOTO_TRANSFORM },
          },
        })),

      updatePhotoTransform: (patch) =>
        set((state) => ({
          profile: {
            ...state.profile,
            photoTransform: { ...state.profile.photoTransform, ...patch },
          },
        })),

      resetPhotoTransform: () =>
        set((state) => ({
          profile: {
            ...state.profile,
            photoTransform: { ...DEFAULT_PHOTO_TRANSFORM },
          },
        })),

      updateSettings: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),

      resetTemplateDefaults: () =>
        set({
          settings: { ...DEFAULT_TEMPLATE_SETTINGS },
          drawerWidth: DEFAULT_DRAWER_WIDTH,
        }),

      toggleEducation: () =>
        set((state) => ({
          education: {
            ...state.education,
            showEducation: !state.education.showEducation,
          },
        })),

      updateEducationField: (field, value) =>
        set((state) => ({
          education: { ...state.education, [field]: value },
        })),

      updateEducationBullet: (which, style) =>
        set((state) => ({
          education: { ...state.education, [which]: style },
        })),

      updateSemesterValue: (sem, field, value) =>
        set((state) => ({
          education: {
            ...state.education,
            semesters: state.education.semesters.map((s) =>
              s.sem === sem ? { ...s, [field]: value } : s
            ),
          },
        })),

      updateSchoolRecord: (id, patch) =>
        set((state) => ({
          education: {
            ...state.education,
            schoolRecords: state.education.schoolRecords.map((r) =>
              r.id === id ? { ...r, ...patch } : r
            ),
          },
        })),

      addSchoolRecord: () =>
        set((state) => ({
          education: {
            ...state.education,
            schoolRecords: [
              ...state.education.schoolRecords,
              {
                id: makeId('edu'),
                year: '20XX',
                examination: 'Examination',
                institutionBoard: 'Institution / Board',
                score: '—',
              },
            ],
          },
        })),

      duplicateSchoolRecord: (id) =>
        set((state) => {
          const idx = state.education.schoolRecords.findIndex((r) => r.id === id);
          if (idx === -1) return state;
          const next = [...state.education.schoolRecords];
          next.splice(idx + 1, 0, { ...next[idx], id: makeId('edu') });
          return { education: { ...state.education, schoolRecords: next } };
        }),

      deleteSchoolRecord: (id) =>
        set((state) => ({
          education: {
            ...state.education,
            schoolRecords: state.education.schoolRecords.filter((r) => r.id !== id),
          },
        })),

      addEducationNote: (afterId, style = 'disc') => {
        const newId = makeId('edun');
        set((state) => {
          const notes = [...(state.education.notes ?? [])];
          const item: BulletLine = { id: newId, text: '', bulletStyle: style };
          if (afterId) {
            const idx = notes.findIndex((n) => n.id === afterId);
            if (idx !== -1) {
              notes.splice(idx + 1, 0, item);
              return { education: { ...state.education, notes } };
            }
          }
          notes.push(item);
          return { education: { ...state.education, notes } };
        });
        return newId;
      },

      updateEducationNote: (id, patch) =>
        set((state) => ({
          education: {
            ...state.education,
            notes: (state.education.notes ?? []).map((n) =>
              n.id === id ? { ...n, ...patch } : n
            ),
          },
        })),

      duplicateEducationNote: (id) =>
        set((state) => {
          const notes = [...(state.education.notes ?? [])];
          const idx = notes.findIndex((n) => n.id === id);
          if (idx === -1) return state;
          notes.splice(idx + 1, 0, { ...notes[idx], id: makeId('edun') });
          return { education: { ...state.education, notes } };
        }),

      deleteEducationNote: (id) =>
        set((state) => ({
          education: {
            ...state.education,
            notes: (state.education.notes ?? []).filter((n) => n.id !== id),
          },
        })),

      addPage: () => {
        const nextTotal = get().totalPages + 1;
        set({ totalPages: nextTotal });
        return nextTotal;
      },

      deletePage: (pageNumber) =>
        set((state) => {
          if (state.totalPages <= 1) return state;
          const nextTotal = state.totalPages - 1;
          const sections = state.sections.map((sec) => {
            if (sec.page === pageNumber) {
              return { ...sec, page: Math.max(1, pageNumber - 1) };
            }
            if (sec.page > pageNumber) {
              return { ...sec, page: sec.page - 1 };
            }
            return sec;
          });
          return { totalPages: nextTotal, sections };
        }),

      addSection: (type, title, page) => {
        const id = makeId('sec');
        const targetPage = Math.min(
          Math.max(1, page ?? get().totalPages),
          get().totalPages
        );
        const newSection: ModularSection = {
          id,
          title: title.trim() || 'Custom Section',
          type,
          visible: true,
          page: targetPage,
          ...(type === 'entries'
            ? {
                entries: [
                  {
                    id: makeId('ent'),
                    title: 'Role or Project Title',
                    subtitle: 'Organization / Tech Stack',
                    date: 'Month Year – Present',
                    link: '',
                    githubUrl: '',
                    websiteUrl: '',
                    customLinks: [],
                    boldTitle: true,
                    bullets: [
                      {
                        id: makeId('eb'),
                        bulletStyle: 'diamond4',
                        text: 'Describe your impact with measurable outcomes.',
                      },
                    ],
                  },
                ],
              }
            : {}),
          ...(type === 'bullets'
            ? {
                bullets: [
                  {
                    id: makeId('bul'),
                    bulletStyle: 'diamond4',
                    text: 'Highlight a concise achievement, certification, or activity.',
                  },
                ],
              }
            : {}),
          ...(type === 'keyValue'
            ? {
                keyValues: [
                  {
                    id: makeId('kv'),
                    bulletStyle: 'diamond4',
                    label: 'Category',
                    value: 'Item 1, Item 2, Item 3',
                  },
                ],
              }
            : {}),
          ...(type === 'text'
            ? {
                text: 'Write a concise academic summary, research interest, or declaration.',
                boldText: false,
              }
            : {}),
        };
        set((state) => ({ sections: [...state.sections, newSection] }));
        return id;
      },

      duplicateSection: (id) => {
        const existing = get().sections.find((s) => s.id === id);
        if (!existing) return null;
        const copy = cloneSectionWithNewIds(existing);
        set((state) => {
          const idx = state.sections.findIndex((s) => s.id === id);
          const next = [...state.sections];
          next.splice(idx + 1, 0, copy);
          return { sections: next };
        });
        return copy.id;
      },

      renameSection: (id, title) =>
        set((state) => ({
          sections: state.sections.map((s) => (s.id === id ? { ...s, title } : s)),
        })),

      toggleSectionVisibility: (id) =>
        set((state) => ({
          sections: state.sections.map((s) =>
            s.id === id ? { ...s, visible: !s.visible } : s
          ),
        })),

      deleteSection: (id) =>
        set((state) => ({
          sections: state.sections.filter((s) => s.id !== id),
        })),

      moveSectionPage: (id, page) =>
        set((state) => ({
          sections: state.sections.map((s) =>
            s.id === id
              ? { ...s, page: Math.min(Math.max(1, page), state.totalPages) }
              : s
          ),
        })),

      moveSectionOrder: (id, direction) =>
        set((state) => {
          const idx = state.sections.findIndex((s) => s.id === id);
          if (idx === -1) return state;
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= state.sections.length) return state;
          const next = [...state.sections];
          const [moved] = next.splice(idx, 1);
          const neighbor = state.sections[targetIdx];
          next.splice(targetIdx, 0, { ...moved, page: neighbor.page });
          return { sections: next };
        }),

      reorderSections: (sourceId, targetId) =>
        set((state) => {
          if (sourceId === targetId) return state;
          const sourceIdx = state.sections.findIndex((s) => s.id === sourceId);
          const targetIdx = state.sections.findIndex((s) => s.id === targetId);
          if (sourceIdx === -1 || targetIdx === -1) return state;
          const next = [...state.sections];
          const targetPage = next[targetIdx].page;
          const [moved] = next.splice(sourceIdx, 1);
          next.splice(targetIdx, 0, { ...moved, page: targetPage });
          return { sections: next };
        }),

      addEntry: (sectionId) => {
        const id = makeId('ent');
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            const entries = s.entries ?? [];
            const isProj = isProjectSectionMeta(s);
            return {
              ...s,
              entries: [
                ...entries,
                {
                  id,
                  title: isProj ? 'New Project Title' : 'New Entry Title',
                  subtitle: isProj ? '' : 'Organization / Location',
                  date: '2025',
                  link: '',
                  githubUrl: '',
                  websiteUrl: '',
                  customLinks: [],
                  techStackLabel: 'Tech Stack',
                  techStack: '',
                  techStackEnabled: false,
                  boldTitle: true,
                  bullets: [
                    {
                      id: makeId('eb'),
                      bulletStyle: 'diamond4',
                      text: 'Key accomplishment or responsibility.',
                    },
                  ],
                },
              ],
            };
          }),
        }));
        return id;
      },

      duplicateEntry: (sectionId, entryId) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            const entries = [...(s.entries ?? [])];
            const idx = entries.findIndex((e) => e.id === entryId);
            if (idx === -1) return s;
            const copy: SectionEntryItem = {
              ...entries[idx],
              id: makeId('ent'),
              bullets: entries[idx].bullets.map((b) => ({
                ...b,
                id: makeId('eb'),
              })),
            };
            entries.splice(idx + 1, 0, copy);
            return { ...s, entries };
          }),
        })),

      updateEntry: (sectionId, entryId, patch) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              entries: (s.entries ?? []).map((e) =>
                e.id === entryId ? { ...e, ...patch } : e
              ),
            };
          }),
        })),

      addEntryCustomLink: (sectionId, entryId) => {
        const id = makeId('lnk');
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              entries: (s.entries ?? []).map((e) =>
                e.id === entryId
                  ? {
                      ...e,
                      customLinks: [
                        ...(e.customLinks ?? []),
                        { id, label: 'Link', url: '' },
                      ],
                    }
                  : e
              ),
            };
          }),
        }));
        return id;
      },

      updateEntryCustomLink: (sectionId, entryId, linkId, patch) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              entries: (s.entries ?? []).map((e) => {
                if (e.id !== entryId) return e;
                return {
                  ...e,
                  customLinks: (e.customLinks ?? []).map((lnk) =>
                    lnk.id === linkId ? { ...lnk, ...patch } : lnk
                  ),
                };
              }),
            };
          }),
        })),

      deleteEntryCustomLink: (sectionId, entryId, linkId) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              entries: (s.entries ?? []).map((e) => {
                if (e.id !== entryId) return e;
                return {
                  ...e,
                  customLinks: (e.customLinks ?? []).filter(
                    (lnk) => lnk.id !== linkId
                  ),
                };
              }),
            };
          }),
        })),

      deleteEntry: (sectionId, entryId) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              entries: (s.entries ?? []).filter((e) => e.id !== entryId),
            };
          }),
        })),

      moveEntryOrder: (sectionId, entryId, direction) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            const entries = [...(s.entries ?? [])];
            const idx = entries.findIndex((e) => e.id === entryId);
            const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (idx === -1 || targetIdx < 0 || targetIdx >= entries.length) return s;
            const [moved] = entries.splice(idx, 1);
            entries.splice(targetIdx, 0, moved);
            return { ...s, entries };
          }),
        })),

      addEntryBullet: (sectionId, entryId, afterBulletId, defaultStyle = 'diamond4') => {
        const newId = makeId('eb');
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              entries: (s.entries ?? []).map((e) => {
                if (e.id !== entryId) return e;
                const bullets = [...e.bullets];
                const item: BulletLine = {
                  id: newId,
                  text: '',
                  bulletStyle: defaultStyle,
                };
                if (afterBulletId) {
                  const idx = bullets.findIndex((b) => b.id === afterBulletId);
                  if (idx !== -1) {
                    bullets.splice(idx + 1, 0, item);
                    return { ...e, bullets };
                  }
                }
                bullets.push(item);
                return { ...e, bullets };
              }),
            };
          }),
        }));
        return newId;
      },

      updateEntryBullet: (sectionId, entryId, bulletId, patch) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              entries: (s.entries ?? []).map((e) => {
                if (e.id !== entryId) return e;
                return {
                  ...e,
                  bullets: e.bullets.map((b) =>
                    b.id === bulletId ? { ...b, ...patch } : b
                  ),
                };
              }),
            };
          }),
        })),

      duplicateEntryBullet: (sectionId, entryId, bulletId) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              entries: (s.entries ?? []).map((e) => {
                if (e.id !== entryId) return e;
                const bullets = [...e.bullets];
                const idx = bullets.findIndex((b) => b.id === bulletId);
                if (idx === -1) return e;
                bullets.splice(idx + 1, 0, {
                  ...bullets[idx],
                  id: makeId('eb'),
                });
                return { ...e, bullets };
              }),
            };
          }),
        })),

      deleteEntryBullet: (sectionId, entryId, bulletId) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              entries: (s.entries ?? []).map((e) => {
                if (e.id !== entryId) return e;
                return {
                  ...e,
                  bullets: e.bullets.filter((b) => b.id !== bulletId),
                };
              }),
            };
          }),
        })),

      addBulletItem: (sectionId, afterBulletId, defaultStyle = 'diamond4') => {
        const newId = makeId('bul');
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            const bullets = [...(s.bullets ?? [])];
            const item: BulletLine = {
              id: newId,
              text: '',
              bulletStyle: defaultStyle,
            };
            if (afterBulletId) {
              const idx = bullets.findIndex((b) => b.id === afterBulletId);
              if (idx !== -1) {
                bullets.splice(idx + 1, 0, item);
                return { ...s, bullets };
              }
            }
            bullets.push(item);
            return { ...s, bullets };
          }),
        }));
        return newId;
      },

      updateBulletItem: (sectionId, bulletId, patch) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              bullets: (s.bullets ?? []).map((b) =>
                b.id === bulletId ? { ...b, ...patch } : b
              ),
            };
          }),
        })),

      duplicateBulletItem: (sectionId, bulletId) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            const bullets = [...(s.bullets ?? [])];
            const idx = bullets.findIndex((b) => b.id === bulletId);
            if (idx === -1) return s;
            bullets.splice(idx + 1, 0, {
              ...bullets[idx],
              id: makeId('bul'),
            });
            return { ...s, bullets };
          }),
        })),

      deleteBulletItem: (sectionId, bulletId) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              bullets: (s.bullets ?? []).filter((b) => b.id !== bulletId),
            };
          }),
        })),

      moveBulletOrder: (sectionId, bulletId, direction) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            const bullets = [...(s.bullets ?? [])];
            const idx = bullets.findIndex((b) => b.id === bulletId);
            const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (idx === -1 || targetIdx < 0 || targetIdx >= bullets.length) return s;
            const [moved] = bullets.splice(idx, 1);
            bullets.splice(targetIdx, 0, moved);
            return { ...s, bullets };
          }),
        })),

      addKeyValueItem: (sectionId, afterId, defaultStyle = 'diamond4') => {
        const newId = makeId('kv');
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            const keyValues = [...(s.keyValues ?? [])];
            const item: SectionKeyValueItem = {
              id: newId,
              label: 'Category',
              value: '',
              bulletStyle: defaultStyle,
            };
            if (afterId) {
              const idx = keyValues.findIndex((kv) => kv.id === afterId);
              if (idx !== -1) {
                keyValues.splice(idx + 1, 0, item);
                return { ...s, keyValues };
              }
            }
            keyValues.push(item);
            return { ...s, keyValues };
          }),
        }));
        return newId;
      },

      updateKeyValueItem: (sectionId, kvId, patch) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              keyValues: (s.keyValues ?? []).map((kv) =>
                kv.id === kvId ? { ...kv, ...patch } : kv
              ),
            };
          }),
        })),

      duplicateKeyValueItem: (sectionId, kvId) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            const keyValues = [...(s.keyValues ?? [])];
            const idx = keyValues.findIndex((kv) => kv.id === kvId);
            if (idx === -1) return s;
            keyValues.splice(idx + 1, 0, {
              ...keyValues[idx],
              id: makeId('kv'),
            });
            return { ...s, keyValues };
          }),
        })),

      deleteKeyValueItem: (sectionId, kvId) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              keyValues: (s.keyValues ?? []).filter((kv) => kv.id !== kvId),
            };
          }),
        })),

      moveKeyValueOrder: (sectionId, kvId, direction) =>
        set((state) => ({
          sections: state.sections.map((s) => {
            if (s.id !== sectionId) return s;
            const keyValues = [...(s.keyValues ?? [])];
            const idx = keyValues.findIndex((kv) => kv.id === kvId);
            const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (idx === -1 || targetIdx < 0 || targetIdx >= keyValues.length) {
              return s;
            }
            const [moved] = keyValues.splice(idx, 1);
            keyValues.splice(targetIdx, 0, moved);
            return { ...s, keyValues };
          }),
        })),

      updateSectionText: (sectionId, text) =>
        set((state) => ({
          sections: state.sections.map((s) =>
            s.id === sectionId ? { ...s, text } : s
          ),
        })),

      toggleSectionTextBold: (sectionId) =>
        set((state) => ({
          sections: state.sections.map((s) =>
            s.id === sectionId ? { ...s, boldText: !s.boldText } : s
          ),
        })),

      resetToSample: () => set({ ...cloneSample() }),

      setFieldRuns: (fieldKey, runs) =>
        set((state) => {
          const next = { ...(state.inlineRuns ?? {}) };
          if (!runs || runs.length === 0) {
            delete next[fieldKey];
          } else {
            next[fieldKey] = runs;
          }
          return { inlineRuns: next };
        }),
    }),
    {
      name: 'nitdgp-resume-studio-v9',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<ResumeDocument>) ?? {};
        const rawSections = Array.isArray(persisted.sections)
          ? persisted.sections
          : currentState.sections;
        const techMigrated = migrateLegacyProjectEntries(rawSections);
        const { sections, inlineRuns } = migrateLegacyBoldToRuns(
          techMigrated,
          persisted.inlineRuns ?? currentState.inlineRuns ?? {}
        );
        return {
          ...currentState,
          ...persisted,
          sections,
          inlineRuns,
        };
      },
    }
  )
);
