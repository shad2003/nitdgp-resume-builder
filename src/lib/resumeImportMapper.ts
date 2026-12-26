import {
  DEFAULT_DRAWER_WIDTH,
  DEFAULT_PHOTO_TRANSFORM,
  DEFAULT_TEMPLATE_SETTINGS,
  HeaderField,
  ModularSection,
  ResumeDocument,
  SchoolRecord,
  SemesterRecord,
} from '../types/resume';

/** Shape returned by `/api/parse-resume` after strict server-side Zod validation. */
export interface ParsedResumePayload {
  title?: string;
  profile: {
    name: string;
    degree: string;
    rollNumber: string;
    gender: string;
    dateOfBirth: string;
    category: string;
    email: string;
    phone: string;
    address: string;
    github: string;
    linkedin: string;
    extraFields?: Array<{ label: string; value: string }>;
  };
  education: {
    semesters: Array<{ sem: number; sgpa: string; cgpa: string }>;
    schoolRecords: Array<{
      year: string;
      examination: string;
      institutionBoard: string;
      score: string;
    }>;
  };
  achievements: string[];
  experience: Array<{
    title: string;
    subtitle: string;
    date: string;
    bullets: string[];
  }>;
  projects: Array<{
    title: string;
    date: string;
    githubUrl: string;
    websiteUrl: string;
    techStack: string;
    bullets: string[];
  }>;
  skills: Array<{ label: string; value: string }>;
  positionsOfResponsibility: Array<{
    title: string;
    subtitle: string;
    date: string;
    bullets: string[];
  }>;
  extracurriculars: string[];
  additionalSections?: Array<{
    title: string;
    bullets: string[];
  }>;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function buildHeaderFields(p: ParsedResumePayload['profile']): HeaderField[] {
  const fields: HeaderField[] = [];
  const pushIf = (
    id: string,
    label: string,
    value: string,
    opts?: { bold?: boolean; isName?: boolean }
  ) => {
    const clean = (value || '').trim();
    if (!clean) return;
    fields.push({
      id,
      label,
      value: clean,
      ...(opts?.bold ? { bold: true } : {}),
      ...(opts?.isName ? { isName: true } : {}),
    });
  };

  pushIf('hf-name', 'Name', p.name, { bold: true, isName: true });
  pushIf('hf-program', 'Degree', p.degree);
  pushIf('hf-roll', 'Roll number', p.rollNumber);
  pushIf('hf-gender', 'Gender', p.gender);
  pushIf('hf-dob', 'Date of Birth', p.dateOfBirth);
  pushIf('hf-category', 'Category', p.category);
  pushIf('hf-email', 'E-mail', p.email);
  pushIf('hf-contact', 'Contact', p.phone);
  pushIf('hf-address', 'Address', p.address);
  pushIf('hf-github', 'GitHub', p.github);
  pushIf('hf-linkedin', 'LinkedIn', p.linkedin);

  for (const extra of p.extraFields ?? []) {
    if (extra.label.trim() && extra.value.trim()) {
      fields.push({
        id: makeId('hf'),
        label: extra.label.trim(),
        value: extra.value.trim(),
      });
    }
  }

  // Ensure at least a Name row exists for easy editing
  if (fields.length === 0) {
    fields.push({
      id: 'hf-name',
      label: 'Name',
      value: '',
      bold: true,
      isName: true,
    });
  }

  return fields;
}

/**
 * Converts a strict Zod-validated parsed payload from `/api/parse-resume`
 * into a complete `ResumeDocument` compatible with the NIT DGP Resume Builder.
 * Never invents missing facts, metrics, grades, links, or photos.
 */
export function mapParsedResumeToDocument(
  parsed: ParsedResumePayload
): { title: string; doc: ResumeDocument } {
  const semMap = new Map<number, { sgpa: string; cgpa: string }>();
  for (const s of parsed.education?.semesters ?? []) {
    if (s.sem >= 1 && s.sem <= 8) {
      semMap.set(s.sem, {
        sgpa: (s.sgpa || '').trim() || '—',
        cgpa: (s.cgpa || '').trim() || '—',
      });
    }
  }

  const semesters: SemesterRecord[] = Array.from({ length: 8 }, (_, idx) => {
    const sem = idx + 1;
    const found = semMap.get(sem);
    return {
      sem,
      sgpa: found?.sgpa || '—',
      cgpa: found?.cgpa || '—',
    };
  });

  const schoolRecords: SchoolRecord[] = (
    parsed.education?.schoolRecords ?? []
  ).map((rec) => ({
    id: makeId('sch'),
    year: (rec.year || '').trim(),
    examination: (rec.examination || '').trim(),
    institutionBoard: (rec.institutionBoard || '').trim(),
    score: (rec.score || '').trim(),
  }));

  if (schoolRecords.length === 0) {
    schoolRecords.push(
      {
        id: 'class-12',
        year: '',
        examination: 'Class XII',
        institutionBoard: '',
        score: '',
      },
      {
        id: 'class-10',
        year: '',
        examination: 'Class X',
        institutionBoard: '',
        score: '',
      }
    );
  }

  const sections: ModularSection[] = [];

  if ((parsed.achievements ?? []).length > 0) {
    sections.push({
      id: 'sec-achievements',
      title: 'Achievements',
      type: 'bullets',
      visible: true,
      page: 1,
      bullets: parsed.achievements.map((text) => ({
        id: makeId('ach'),
        bulletStyle: 'diamond4',
        text: text.trim(),
      })),
    });
  }

  if ((parsed.experience ?? []).length > 0) {
    sections.push({
      id: 'sec-experience',
      title: 'Work Experience / Internships',
      type: 'entries',
      visible: true,
      page: 1,
      entries: parsed.experience.map((exp) => ({
        id: makeId('exp'),
        title: (exp.title || '').trim(),
        subtitle: (exp.subtitle || '').trim(),
        date: (exp.date || '').trim(),
        link: '',
        githubUrl: '',
        websiteUrl: '',
        customLinks: [],
        boldTitle: true,
        bullets: (exp.bullets ?? []).map((text) => ({
          id: makeId('eb'),
          bulletStyle: 'diamond4',
          text: text.trim(),
        })),
      })),
    });
  }

  if ((parsed.projects ?? []).length > 0) {
    sections.push({
      id: 'sec-projects',
      title: 'Projects',
      type: 'entries',
      visible: true,
      page: 1,
      isProjects: true,
      entries: parsed.projects.map((proj) => {
        const tech = (proj.techStack || '').trim();
        return {
          id: makeId('proj'),
          title: (proj.title || '').trim(),
          subtitle: '',
          date: (proj.date || '').trim(),
          link: '',
          githubUrl: (proj.githubUrl || '').trim(),
          websiteUrl: (proj.websiteUrl || '').trim(),
          customLinks: [],
          techStackLabel: 'Tech Stack',
          techStack: tech,
          techStackEnabled: tech.length > 0,
          boldTitle: true,
          bullets: (proj.bullets ?? []).map((text) => ({
            id: makeId('pb'),
            bulletStyle: 'diamond4',
            text: text.trim(),
          })),
        };
      }),
    });
  }

  if ((parsed.skills ?? []).length > 0) {
    sections.push({
      id: 'sec-skills',
      title: 'Skills Summary',
      type: 'keyValue',
      visible: true,
      page: 2,
      keyValues: parsed.skills.map((sk) => ({
        id: makeId('sk'),
        bulletStyle: 'diamond4',
        label: (sk.label || '').trim(),
        value: (sk.value || '').trim(),
      })),
    });
  }

  if ((parsed.positionsOfResponsibility ?? []).length > 0) {
    sections.push({
      id: 'sec-por',
      title: 'Positions of Responsibility',
      type: 'entries',
      visible: true,
      page: 2,
      entries: parsed.positionsOfResponsibility.map((por) => ({
        id: makeId('por'),
        title: (por.title || '').trim(),
        subtitle: (por.subtitle || '').trim(),
        date: (por.date || '').trim(),
        link: '',
        githubUrl: '',
        websiteUrl: '',
        customLinks: [],
        boldTitle: true,
        bullets: (por.bullets ?? []).map((text) => ({
          id: makeId('porb'),
          bulletStyle: 'diamond4',
          text: text.trim(),
        })),
      })),
    });
  }

  if ((parsed.extracurriculars ?? []).length > 0) {
    sections.push({
      id: 'sec-extra',
      title: 'Extracurricular Activities',
      type: 'bullets',
      visible: true,
      page: 2,
      bullets: parsed.extracurriculars.map((text) => ({
        id: makeId('ex'),
        bulletStyle: 'disc',
        text: text.trim(),
      })),
    });
  }

  for (const extraSec of parsed.additionalSections ?? []) {
    if (!extraSec.title?.trim() || !(extraSec.bullets ?? []).length) continue;
    sections.push({
      id: makeId('sec'),
      title: extraSec.title.trim(),
      type: 'bullets',
      visible: true,
      page: 2,
      bullets: extraSec.bullets.map((text) => ({
        id: makeId('bul'),
        bulletStyle: 'diamond4',
        text: text.trim(),
      })),
    });
  }

  const candidateName = (parsed.profile?.name || '').trim();
  const title =
    (parsed.title || '').trim() ||
    (candidateName ? `${candidateName} — Imported CV` : 'Imported Resume');

  return {
    title,
    doc: {
      profile: {
        cvHeaderLabel: 'CURRICULUM VITAE',
        headerFields: buildHeaderFields(parsed.profile),
        photoDataUrl: null,
        photoTransform: { ...DEFAULT_PHOTO_TRANSFORM },
      },
      education: {
        showEducation: true,
        heading: 'Educational Qualification:',
        graduationLabel: 'Graduation',
        graduationBullet: 'disc',
        schoolingLabel: 'Higher Secondary & Secondary',
        schoolingBullet: 'disc',
        semesters,
        schoolRecords,
        notes: [],
      },
      sections,
      settings: { ...DEFAULT_TEMPLATE_SETTINGS },
      totalPages: 2,
      drawerWidth: DEFAULT_DRAWER_WIDTH,
      inlineRuns: {},
    },
  };
}
