export type BulletStyle =
  | 'diamond4'
  | 'disc'
  | 'star'
  | 'circle'
  | 'checkbox'
  | 'square'
  | 'arrow'
  | 'none';

export type SectionType = 'entries' | 'bullets' | 'keyValue' | 'text';

export type RailTab = 'content' | 'template' | 'pages' | 'account';

export type StudioMode = 'editor' | 'preview';

export interface BulletOption {
  id: BulletStyle;
  glyph: string;
  label: string;
  code: string;
}

export const BULLET_OPTIONS: BulletOption[] = [
  { id: 'diamond4', glyph: '❖', label: 'Four-Diamond', code: 'U+2756' },
  { id: 'disc', glyph: '•', label: 'Dot', code: 'SVG' },
  { id: 'star', glyph: '★', label: 'Star', code: 'U+2605' },
  { id: 'circle', glyph: '◦', label: 'Circle', code: 'SVG' },
  { id: 'checkbox', glyph: '☑', label: 'Check Box', code: 'U+2611' },
  { id: 'square', glyph: '▪', label: 'Square', code: 'SVG' },
  { id: 'arrow', glyph: '▸', label: 'Triangle', code: 'SVG' },
  { id: 'none', glyph: '', label: 'None', code: 'NONE' },
];

export const BULLET_GLYPH_MAP: Record<BulletStyle, string> = {
  diamond4: '❖',
  disc: '•',
  star: '★',
  circle: '◦',
  checkbox: '☑',
  square: '▪',
  arrow: '▸',
  none: '',
};

/**
 * Normalize legacy or alias bullet values per line without mutating other lines.
 */
export function normalizeBulletStyle(raw?: string | null): BulletStyle {
  if (!raw) return 'none';
  const v = raw.trim().toLowerCase();
  if (v === 'diamond4' || v === '❖' || v === 'diamond') return 'diamond4';
  if (v === 'disc' || v === 'dot' || v === '.' || v === '•' || v === 'bullet') {
    return 'disc';
  }
  if (v === 'circle' || v === '◦' || v === 'hollow' || v === 'o') {
    return 'circle';
  }
  if (v === 'square' || v === 'box' || v === 'rect' || v === '▪') {
    return 'square';
  }
  if (
    v === 'arrow' ||
    v === 'triangle' ||
    v === 'right' ||
    v === '▸' ||
    v === '>'
  ) {
    return 'arrow';
  }
  if (v === 'star' || v === '★') return 'star';
  if (v === 'checkbox' || v === '☑' || v === 'check') return 'checkbox';
  if (v === 'none' || v === '') return 'none';
  return 'diamond4';
}

export interface BulletLine {
  id: string;
  text: string;
  bulletStyle: BulletStyle;
  bold?: boolean;
}

export interface HeaderField {
  id: string;
  label: string;
  value: string;
  bold?: boolean;
  isName?: boolean;
}

export interface PhotoTransform {
  zoom: number; // 1 to 2.5
  offsetX: number; // -100 to 100
  offsetY: number; // -100 to 100
}

export const DEFAULT_PHOTO_TRANSFORM: PhotoTransform = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

export interface StudentProfile {
  cvHeaderLabel: string; // Single editable top heading ("CURRICULUM VITAE" or Name)
  headerFields: HeaderField[]; // Fully customizable dynamic array
  photoDataUrl: string | null;
  photoTransform: PhotoTransform;
}

export interface SemesterRecord {
  sem: number;
  sgpa: string;
  cgpa: string;
}

export interface SchoolRecord {
  id: string;
  year: string;
  examination: string;
  institutionBoard: string;
  score: string;
}

export interface EducationData {
  showEducation: boolean;
  heading: string;
  graduationLabel: string;
  graduationBullet: BulletStyle;
  schoolingLabel: string;
  schoolingBullet: BulletStyle;
  semesters: SemesterRecord[];
  schoolRecords: SchoolRecord[];
  notes: BulletLine[];
}

export interface EntryCustomLink {
  id: string;
  label: string;
  url: string;
}

export interface SectionEntryItem {
  id: string;
  title: string;
  subtitle: string; // Used as Org / Location for non-project entries
  date: string;
  link: string; // Legacy/general link for non-project entries
  githubUrl: string; // Mandatory project link ("Github")
  websiteUrl: string; // Mandatory project link ("Website")
  customLinks: EntryCustomLink[]; // Optional additional links
  techStackLabel?: string; // Project bottom row label (default: "Tech Stack")
  techStack?: string; // Project bottom row value
  techStackEnabled?: boolean; // Toggle visibility (true for seeded non-empty, false for new blank)
  boldTitle?: boolean;
  bullets: BulletLine[];
}

export interface SectionKeyValueItem {
  id: string;
  label: string;
  value: string;
  bulletStyle: BulletStyle;
  boldValue?: boolean;
}

export interface ModularSection {
  id: string;
  title: string;
  type: SectionType;
  visible: boolean;
  page: number;
  isProjects?: boolean;
  entries?: SectionEntryItem[];
  bullets?: BulletLine[];
  keyValues?: SectionKeyValueItem[];
  text?: string;
  boldText?: boolean;
}

export type ResumeFontId =
  | 'academic-serif'
  | 'georgia'
  | 'times-new-roman'
  | 'garamond'
  | 'merriweather'
  | 'inter'
  | 'arial'
  | 'calibri'
  | 'roboto'
  | 'plus-jakarta-sans'
  | 'ibm-plex-sans';

export interface ResumeFontOption {
  id: ResumeFontId;
  label: string;
  category: 'serif' | 'sans';
  cssStack: string;
}

export const RESUME_FONTS: ResumeFontOption[] = [
  // Serif
  {
    id: 'academic-serif',
    label: 'Academic Serif',
    category: 'serif',
    cssStack: '"Source Serif 4", Georgia, "Times New Roman", serif',
  },
  {
    id: 'georgia',
    label: 'Georgia',
    category: 'serif',
    cssStack: 'Georgia, "Times New Roman", serif',
  },
  {
    id: 'times-new-roman',
    label: 'Times New Roman',
    category: 'serif',
    cssStack: '"Times New Roman", Times, Georgia, serif',
  },
  {
    id: 'garamond',
    label: 'Garamond',
    category: 'serif',
    cssStack: '"EB Garamond", Garamond, Georgia, serif',
  },
  {
    id: 'merriweather',
    label: 'Merriweather',
    category: 'serif',
    cssStack: '"Merriweather", Georgia, serif',
  },
  // Sans-Serif
  {
    id: 'inter',
    label: 'Inter',
    category: 'sans',
    cssStack: '"Inter", ui-sans-serif, system-ui, Arial, sans-serif',
  },
  {
    id: 'arial',
    label: 'Arial',
    category: 'sans',
    cssStack: 'Arial, Helvetica, sans-serif',
  },
  {
    id: 'calibri',
    label: 'Calibri',
    category: 'sans',
    cssStack: 'Calibri, "Carlito", "Segoe UI", Arial, sans-serif',
  },
  {
    id: 'roboto',
    label: 'Roboto',
    category: 'sans',
    cssStack: '"Roboto", Arial, Helvetica, sans-serif',
  },
  {
    id: 'plus-jakarta-sans',
    label: 'Plus Jakarta Sans',
    category: 'sans',
    cssStack: '"Plus Jakarta Sans", "Inter", Arial, sans-serif',
  },
  {
    id: 'ibm-plex-sans',
    label: 'IBM Plex Sans',
    category: 'sans',
    cssStack: '"IBM Plex Sans", "Inter", Arial, sans-serif',
  },
];

export function resolveResumeFontStack(fontId: string | undefined): string {
  // Gracefully map legacy 'serif' / 'sans' values if present in saved LocalStorage
  if (fontId === 'serif') return RESUME_FONTS[0].cssStack;
  if (fontId === 'sans') return RESUME_FONTS[5].cssStack;
  const found = RESUME_FONTS.find((f) => f.id === fontId);
  return found ? found.cssStack : RESUME_FONTS[0].cssStack;
}

export interface TemplateSettings {
  fontSizeScale: number; // 0.90 to 1.60
  lineSpacing: number; // 1.15 to 1.65
  sectionSpacing: number; // 6 to 28 (px)
  fontFamily: ResumeFontId;
}

export const DEFAULT_TEMPLATE_SETTINGS: TemplateSettings = {
  fontSizeScale: 1.15,
  lineSpacing: 1.35,
  sectionSpacing: 14,
  fontFamily: 'academic-serif',
};

export const DEFAULT_DRAWER_WIDTH = 380;

export interface ResumeDocument {
  profile: StudentProfile;
  education: EducationData;
  sections: ModularSection[];
  settings: TemplateSettings;
  totalPages: number;
  drawerWidth: number;
  /** Per-field inline rich segments ({ text, href?, bold? }) keyed by stable field ID. */
  inlineRuns?: Record<string, import('../utils/inlineRuns').TextRun[]>;
}
