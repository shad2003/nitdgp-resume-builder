import React from 'react';
import { useRef } from 'react';
import {
  Crop,
  ExternalLink,
  EyeOff,
  Github,
  Globe,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import nitdgpLogo from '../../assets/NIT_Durgapur_Logo.png';
import { useResumeStore } from '../../store/useResumeStore';
import { PageAtom } from '../../utils/paginateResume';
import { normalizeUrl } from '../../utils/url';
import { InlineField } from './InlineField';
import { BulletPicker } from './BulletPicker';

interface AtomRendererProps {
  atom: PageAtom;
  readOnly?: boolean;
  isFirstAtomOnPage?: boolean;
  measureMode?: boolean;
  onOpenPhotoAdjuster?: () => void;
}

function focusById(id: string) {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(`[data-focus-id="${id}"]`);
    if (el) {
      el.focus();
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }
  });
}

export const AtomRenderer: React.FC<AtomRendererProps> = ({
  atom,
  readOnly = false,
  isFirstAtomOnPage = false,
  measureMode = false,
  onOpenPhotoAdjuster,
}) => {
  const store = useResumeStore();
  const { profile, education, sections, settings } = store;
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handleCanvasPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        store.setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const baseFontPx = 10.6 * settings.fontSizeScale;
  const lineSpacing = settings.lineSpacing;
  const sectionSpacing = settings.sectionSpacing;
  const effectiveReadOnly = readOnly || measureMode;

  /* ---------------- HEADER (Page 1 Top) ---------------- */
  if (atom.kind === 'header') {
    return (
      <header className="group/hdr relative pb-2 border-b-[1.5px] border-black resume-atomic-item">
        <h1
          className="text-center font-bold tracking-[0.08em] uppercase text-black leading-tight mb-1.5"
          style={{ fontSize: `${baseFontPx * 1.42}px` }}
        >
          <InlineField
            runsKey="cv-header-label"
            value={profile.cvHeaderLabel}
            onChange={(v) => store.setCvHeaderLabel(v)}
            placeholder="CURRICULUM VITAE or Your Full Name"
            align="center"
            readOnly={effectiveReadOnly}
            ariaLabel="Top centered heading"
          />
        </h1>

        <div className="flex items-start justify-between gap-3">
          {/* Strictly Locked NIT Durgapur Logo (Top-Left, Zero Controls) */}
          <div className="shrink-0 w-[26mm] h-[26mm] flex items-center justify-center mt-0.5">
            <img
              src={nitdgpLogo}
              alt="National Institute of Technology Durgapur Logo"
              className="w-full h-full object-contain select-none pointer-events-none"
              draggable={false}
            />
          </div>

          {/* Middle Column: Dynamic Vertical Header Fields */}
          <div
            className="flex-1 min-w-0 max-w-full space-y-[1px] text-black"
            style={{
              fontSize: `${baseFontPx * 0.86}px`,
              lineHeight: 1.24,
              overflowWrap: 'anywhere',
              wordBreak: 'break-word',
            }}
          >
            {profile.headerFields.map((field) => (
              <div
                key={field.id}
                className={`group/hrow grid grid-cols-[26mm_8px_minmax(0,1fr)] items-baseline min-w-0 max-w-full ${
                  !field.value.trim() ? 'print-empty-hide' : ''
                }`}
              >
                <div className="font-semibold text-black truncate">
                  <InlineField
                    focusId={measureMode ? undefined : `${field.id}-label`}
                    value={field.label}
                    onChange={(label) =>
                      store.updateHeaderField(field.id, { label })
                    }
                    placeholder="Label"
                    readOnly={effectiveReadOnly}
                    ariaLabel={`${field.label} label`}
                  />
                </div>
                <span className="text-black font-semibold text-center select-none">
                  :
                </span>
                <div className="flex items-baseline gap-1 min-w-0">
                  <div className="flex-1 min-w-0 max-w-full">
                    <InlineField
                      multiline
                      runsKey={`hf-val-${field.id}`}
                      focusId={measureMode ? undefined : `${field.id}-value`}
                      value={field.value}
                      onChange={(value) =>
                        store.updateHeaderField(field.id, { value })
                      }
                      onEnter={() => {
                        const el = document.activeElement;
                        if (el instanceof HTMLElement) el.blur();
                      }}
                      placeholder={`Enter ${field.label}`}
                      bold={field.isName ? true : field.bold}
                      readOnly={effectiveReadOnly}
                      ariaLabel={`${field.label} value`}
                    />
                  </div>
                  {!effectiveReadOnly && (
                    <button
                      type="button"
                      onClick={() => store.deleteHeaderField(field.id)}
                      title="Delete header field"
                      className="no-print shrink-0 p-0.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover/hrow:opacity-100 focus-within:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {!effectiveReadOnly && (
              <div className="no-print absolute right-0 -bottom-2.5 z-10 opacity-0 group-hover/hdr:opacity-100 focus-within:opacity-100 transition-opacity font-sans">
                <button
                  type="button"
                  onClick={() => {
                    const id = store.addHeaderField('Label', '');
                    focusById(`${id}-label`);
                  }}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8.5px] font-medium bg-white hover:bg-neutral-100 text-neutral-600 border border-neutral-300 shadow-sm"
                >
                  <Plus className="w-2.5 h-2.5" /> Add Header Field
                </button>
              </div>
            )}
          </div>

          {/* Top-Right Clickable Passport-Size Photo Box */}
          <div
            role={effectiveReadOnly ? undefined : 'button'}
            tabIndex={effectiveReadOnly ? undefined : 0}
            aria-label={
              effectiveReadOnly
                ? undefined
                : profile.photoDataUrl
                  ? 'Change passport photo'
                  : 'Upload passport photo'
            }
            onClick={() => {
              if (!effectiveReadOnly) photoInputRef.current?.click();
            }}
            onKeyDown={(e) => {
              if (
                !effectiveReadOnly &&
                (e.key === 'Enter' || e.key === ' ')
              ) {
                e.preventDefault();
                photoInputRef.current?.click();
              }
            }}
            className={`group/photo relative shrink-0 w-[24mm] h-[30mm] border border-black bg-white overflow-hidden flex items-center justify-center mt-0.5 ${
              effectiveReadOnly ? '' : 'cursor-pointer'
            }`}
          >
            {!effectiveReadOnly && (
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handleCanvasPhotoChange}
                className="hidden no-print"
              />
            )}

            {profile.photoDataUrl ? (
              <>
                <img
                  src={profile.photoDataUrl}
                  alt="Candidate passport photo"
                  className="w-full h-full object-cover select-none"
                  style={{
                    transform: `translate(${
                      profile.photoTransform.offsetX * 0.4
                    }%, ${profile.photoTransform.offsetY * 0.4}%) scale(${
                      profile.photoTransform.zoom
                    })`,
                    transformOrigin: 'center center',
                  }}
                />
                {!effectiveReadOnly && (
                  <>
                    <div className="no-print absolute inset-0 bg-black/45 opacity-0 group-hover/photo:opacity-100 transition-opacity flex flex-col items-center justify-center text-white font-sans pointer-events-none">
                      <Upload className="w-3 h-3 mb-0.5" />
                      <span className="text-[7.5px] font-medium leading-tight">
                        Change Photo
                      </span>
                    </div>
                    {onOpenPhotoAdjuster && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenPhotoAdjuster();
                        }}
                        className="no-print absolute inset-x-0 bottom-0 bg-black/75 hover:bg-violet-700 text-white text-[7.5px] font-sans font-medium py-0.5 flex items-center justify-center gap-0.5 opacity-0 group-hover/photo:opacity-100 transition-opacity z-10"
                        title="Adjust photo zoom & pan"
                      >
                        <Crop className="w-2.5 h-2.5" /> Adjust
                      </button>
                    )}
                  </>
                )}
              </>
            ) : (
              <div className="no-print w-full h-full flex flex-col items-center justify-center text-center px-1 text-neutral-400 group-hover/photo:text-neutral-700 group-hover/photo:bg-neutral-50 transition-colors">
                <Upload className="w-3 h-3 mb-1 opacity-60 group-hover/photo:opacity-100" />
                <span className="text-[7px] uppercase tracking-wider font-sans leading-tight group-hover/photo:font-semibold">
                  Upload
                  <br />
                  Photo
                </span>
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  /* ---------------- EDUCATIONAL QUALIFICATION ---------------- */
  if (atom.kind === 'education') {
    return (
      <section
        className="group/edu resume-atomic-item"
        style={{ paddingTop: `${sectionSpacing}px` }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-black pb-0.5 mb-1.5">
          <h2
            className="font-bold uppercase tracking-[0.07em] text-black flex-1"
            style={{ fontSize: `${baseFontPx * 0.98}px` }}
          >
            <InlineField
              value={education.heading}
              onChange={(v) => store.updateEducationField('heading', v)}
              placeholder="Educational Qualification:"
              readOnly={effectiveReadOnly}
              ariaLabel="Education section heading"
            />
          </h2>
          {!effectiveReadOnly && (
            <div className="no-print flex items-center gap-1 opacity-0 group-hover/edu:opacity-100 focus-within:opacity-100 transition-opacity font-sans">
              <button
                type="button"
                onClick={() => store.addSchoolRecord()}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border border-neutral-300"
                title="Add row to Higher Secondary & Secondary table"
              >
                <Plus className="w-2.5 h-2.5" /> Row
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = store.addEducationNote();
                  focusById(id);
                }}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border border-neutral-300"
                title="Add note line inside Education"
              >
                <Plus className="w-2.5 h-2.5" /> Line
              </button>
            </div>
          )}
        </div>

        {/* • Graduation */}
        <div
          className="flex items-center gap-1 font-bold text-black mb-1"
          style={{ fontSize: `${baseFontPx * 0.9}px` }}
        >
          <BulletPicker
            value={education.graduationBullet}
            onChange={(style) =>
              store.updateEducationBullet('graduationBullet', style)
            }
            readOnly={effectiveReadOnly}
          />
          <InlineField
            value={education.graduationLabel}
            onChange={(v) => store.updateEducationField('graduationLabel', v)}
            placeholder="Graduation"
            bold
            readOnly={effectiveReadOnly}
            ariaLabel="Graduation subheading"
          />
        </div>

        {/* Table 1: SEM | 1..8, SGPA row, CGPA row */}
        <table
          className="edu-table"
          style={{ fontSize: `${baseFontPx * 0.84}px` }}
        >
          <thead>
            <tr>
              <th className="text-center font-bold w-[12%]">SEM</th>
              {education.semesters.map((s) => (
                <th key={s.sem} className="text-center font-bold w-[11%]">
                  {s.sem}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="text-center font-bold">SGPA</td>
              {education.semesters.map((s) => (
                <td key={s.sem} className="text-center">
                  <InlineField
                    value={s.sgpa}
                    onChange={(v) =>
                      store.updateSemesterValue(s.sem, 'sgpa', v)
                    }
                    placeholder="—"
                    align="center"
                    readOnly={effectiveReadOnly}
                    ariaLabel={`Semester ${s.sem} SGPA`}
                  />
                </td>
              ))}
            </tr>
            <tr>
              <td className="text-center font-bold">CGPA</td>
              {education.semesters.map((s) => (
                <td key={s.sem} className="text-center">
                  <InlineField
                    value={s.cgpa}
                    onChange={(v) =>
                      store.updateSemesterValue(s.sem, 'cgpa', v)
                    }
                    placeholder="—"
                    align="center"
                    readOnly={effectiveReadOnly}
                    ariaLabel={`Semester ${s.sem} CGPA`}
                  />
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* • Higher Secondary & Secondary */}
        <div
          className="flex items-center gap-1 font-bold text-black mt-2 mb-1"
          style={{ fontSize: `${baseFontPx * 0.9}px` }}
        >
          <BulletPicker
            value={education.schoolingBullet}
            onChange={(style) =>
              store.updateEducationBullet('schoolingBullet', style)
            }
            readOnly={effectiveReadOnly}
          />
          <InlineField
            value={education.schoolingLabel}
            onChange={(v) => store.updateEducationField('schoolingLabel', v)}
            placeholder="Higher Secondary & Secondary"
            bold
            readOnly={effectiveReadOnly}
            ariaLabel="Higher Secondary and Secondary subheading"
          />
        </div>

        {/* Table 2: Year | Degree/Examination | Institution/Board | CGPA/Percentage */}
        <table
          className="edu-table"
          style={{ fontSize: `${baseFontPx * 0.84}px` }}
        >
          <thead>
            <tr>
              <th className="text-center font-bold w-[12%]">Year</th>
              <th className="text-left font-bold w-[24%]">
                Degree/Examination
              </th>
              <th className="text-left font-bold">Institution/Board</th>
              <th className="text-center font-bold w-[18%]">
                CGPA/Percentage
              </th>
            </tr>
          </thead>
          <tbody>
            {education.schoolRecords.map((rec) => (
              <tr key={rec.id} className="group/row relative">
                <td className="text-center">
                  <InlineField
                    value={rec.year}
                    onChange={(v) =>
                      store.updateSchoolRecord(rec.id, { year: v })
                    }
                    placeholder="20XX"
                    align="center"
                    readOnly={effectiveReadOnly}
                    ariaLabel="Passing year"
                  />
                </td>
                <td className="font-medium">
                  <InlineField
                    value={rec.examination}
                    onChange={(v) =>
                      store.updateSchoolRecord(rec.id, { examination: v })
                    }
                    placeholder="Class XII"
                    readOnly={effectiveReadOnly}
                    ariaLabel="Degree or examination"
                  />
                </td>
                <td>
                  <InlineField
                    value={rec.institutionBoard}
                    onChange={(v) =>
                      store.updateSchoolRecord(rec.id, { institutionBoard: v })
                    }
                    placeholder="Institution / Board"
                    readOnly={effectiveReadOnly}
                    ariaLabel="Institution and board"
                    className="w-full"
                  />
                </td>
                <td className="text-center font-semibold relative">
                  <InlineField
                    value={rec.score}
                    onChange={(v) =>
                      store.updateSchoolRecord(rec.id, { score: v })
                    }
                    placeholder="— %"
                    align="center"
                    readOnly={effectiveReadOnly}
                    ariaLabel="CGPA or Percentage"
                  />
                  {!effectiveReadOnly && education.schoolRecords.length > 1 && (
                    <span className="no-print absolute -right-1 top-1/2 -translate-y-1/2 translate-x-full flex items-center pl-1 opacity-0 group-hover/row:opacity-100 focus-within:opacity-100 transition-opacity font-sans">
                      <button
                        type="button"
                        onClick={() => store.deleteSchoolRecord(rec.id)}
                        className="p-0.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete row"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Optional Education Note Lines */}
        {(education.notes ?? []).length > 0 && (
          <ul className="mt-1.5 space-y-0.5">
            {education.notes.map((note, idx) => (
              <li
                key={note.id}
                className="group/line flex items-start gap-1 text-neutral-900"
                style={{
                  fontSize: `${baseFontPx * 0.89}px`,
                  lineHeight: lineSpacing,
                }}
              >
                <BulletPicker
                  value={note.bulletStyle}
                  onChange={(style) =>
                    store.updateEducationNote(note.id, { bulletStyle: style })
                  }
                  readOnly={effectiveReadOnly}
                />
                <div className="flex-1 min-w-0">
                  <InlineField
                    multiline
                    runsKey={`edu-note-${note.id}`}
                    focusId={measureMode ? undefined : note.id}
                    value={note.text}
                    onChange={(text) =>
                      store.updateEducationNote(note.id, { text })
                    }
                    placeholder="Education note (e.g. Relevant Coursework, Minor)..."
                    readOnly={effectiveReadOnly}
                    onEnter={() => {
                      const newId = store.addEducationNote(
                        note.id,
                        note.bulletStyle
                      );
                      focusById(newId);
                    }}
                    onBackspaceEmpty={() => {
                      const prev = education.notes[idx - 1];
                      store.deleteEducationNote(note.id);
                      if (prev) focusById(prev.id);
                    }}
                  />
                </div>
                {!effectiveReadOnly && (
                  <button
                    type="button"
                    onClick={() => store.deleteEducationNote(note.id)}
                    className="no-print shrink-0 p-0.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover/line:opacity-100 focus-within:opacity-100 transition-opacity mt-0.5"
                    title="Delete line"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  /* ---------------- SECTION HEADING ---------------- */
  if (atom.kind === 'section-heading') {
    const section = sections.find((s) => s.id === atom.sectionId);
    if (!section) return null;

    return (
      <div
        className="group/sec resume-atomic-item"
        style={{
          paddingTop: isFirstAtomOnPage ? '2px' : `${sectionSpacing}px`,
        }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-black pb-0.5 mb-1.5">
          <h2
            className="font-bold uppercase tracking-[0.07em] text-black flex-1 min-w-0"
            style={{ fontSize: `${baseFontPx * 0.98}px` }}
          >
            <InlineField
              value={section.title}
              onChange={(title) => store.renameSection(section.id, title)}
              placeholder="SECTION HEADING"
              bold
              readOnly={effectiveReadOnly}
              ariaLabel={`Section heading ${section.title}`}
            />
          </h2>

          {!effectiveReadOnly && (
            <div className="no-print shrink-0 flex items-center gap-0.5 opacity-0 group-hover/sec:opacity-100 focus-within:opacity-100 transition-opacity font-sans">
              {section.type === 'entries' && (
                <button
                  type="button"
                  onClick={() => {
                    const newEntryId = store.addEntry(section.id);
                    focusById(`${newEntryId}-title`);
                  }}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border border-neutral-300"
                  title="Add entry"
                >
                  <Plus className="w-2.5 h-2.5" /> Entry
                </button>
              )}
              {section.type === 'bullets' && (
                <button
                  type="button"
                  onClick={() => {
                    const last = section.bullets?.[section.bullets.length - 1];
                    const id = store.addBulletItem(
                      section.id,
                      last?.id,
                      last?.bulletStyle ?? 'diamond4'
                    );
                    focusById(id);
                  }}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border border-neutral-300"
                  title="Add bullet line"
                >
                  <Plus className="w-2.5 h-2.5" /> Line
                </button>
              )}
              {section.type === 'keyValue' && (
                <button
                  type="button"
                  onClick={() => {
                    const last =
                      section.keyValues?.[section.keyValues.length - 1];
                    const id = store.addKeyValueItem(
                      section.id,
                      last?.id,
                      last?.bulletStyle ?? 'diamond4'
                    );
                    focusById(`${id}-label`);
                  }}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border border-neutral-300"
                  title="Add key-value row"
                >
                  <Plus className="w-2.5 h-2.5" /> Row
                </button>
              )}
              <button
                type="button"
                onClick={() => store.toggleSectionVisibility(section.id)}
                className="p-0.5 rounded text-neutral-400 hover:text-black hover:bg-neutral-200"
                title="Hide section"
              >
                <EyeOff className="w-2.5 h-2.5" />
              </button>
              <button
                type="button"
                onClick={() => store.deleteSection(section.id)}
                className="p-0.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-50"
                title="Delete section"
              >
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ---------------- ENTRY HEADER ---------------- */
  if (atom.kind === 'entry-header') {
    const section = sections.find((s) => s.id === atom.sectionId);
    const entry = section?.entries?.find((e) => e.id === atom.entryId);
    if (!section || !entry) return null;

    const entryIdx =
      section.entries?.findIndex((e) => e.id === atom.entryId) ?? 0;
    const isProjectSection =
      section.isProjects === true ||
      section.id === 'sec-projects' ||
      section.title.toLowerCase().includes('project');

    const githubHref = normalizeUrl(entry.githubUrl);
    const websiteHref = normalizeUrl(entry.websiteUrl);
    const validCustomLinks = (entry.customLinks ?? []).filter((lnk) =>
      normalizeUrl(lnk.url)
    );
    const hasAnyVisibleProjectLink =
      Boolean(githubHref) ||
      Boolean(websiteHref) ||
      validCustomLinks.length > 0;

    return (
      <div
        className="group/entry resume-atomic-item"
        style={{ paddingTop: entryIdx === 0 || isFirstAtomOnPage ? '0px' : '6px' }}
      >
        {/* Clickable top row: Title | Github | Website (+ custom links) — Date aligned right */}
        <div className="flex items-baseline justify-between gap-2 min-w-0 max-w-full">
          <div className="min-w-0 max-w-full flex-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span
              className="text-black font-bold min-w-0 max-w-full"
              style={{ fontSize: `${baseFontPx * 0.95}px` }}
            >
              <InlineField
                runsKey={`entry-${entry.id}-title`}
                focusId={measureMode ? undefined : `${entry.id}-title`}
                value={entry.title}
                bold
                onChange={(v) =>
                  store.updateEntry(section.id, entry.id, { title: v })
                }
                placeholder="Entry Title"
                readOnly={effectiveReadOnly}
                ariaLabel="Entry title"
              />
            </span>

            {isProjectSection ? (
              hasAnyVisibleProjectLink && (
                <span
                  className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-sans text-neutral-800"
                  style={{ fontSize: `${baseFontPx * 0.78}px` }}
                >
                  {githubHref && (
                    <>
                      <span className="text-neutral-400 select-none">|</span>
                      <a
                        href={githubHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={githubHref}
                        className="inline-flex items-center gap-0.5 text-black hover:text-violet-700 underline decoration-neutral-400 hover:decoration-violet-600 underline-offset-2 font-medium"
                      >
                        <Github className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                        <span>Github</span>
                      </a>
                    </>
                  )}
                  {websiteHref && (
                    <>
                      <span className="text-neutral-400 select-none">|</span>
                      <a
                        href={websiteHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={websiteHref}
                        className="inline-flex items-center gap-0.5 text-black hover:text-violet-700 underline decoration-neutral-400 hover:decoration-violet-600 underline-offset-2 font-medium"
                      >
                        <Globe className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                        <span>Website</span>
                      </a>
                    </>
                  )}
                  {validCustomLinks.map((lnk) => {
                    const href = normalizeUrl(lnk.url);
                    return (
                      <React.Fragment key={lnk.id}>
                        <span className="text-neutral-400 select-none">|</span>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={href}
                          className="inline-flex items-center gap-0.5 text-black hover:text-violet-700 underline decoration-neutral-400 hover:decoration-violet-600 underline-offset-2 font-medium"
                        >
                          <ExternalLink
                            className="w-2.5 h-2.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{lnk.label || 'Link'}</span>
                        </a>
                      </React.Fragment>
                    );
                  })}
                </span>
              )
            ) : (
              <>
                {(entry.subtitle.trim().length > 0 || !effectiveReadOnly) && (
                  <span
                    className={`text-neutral-800 italic inline-flex items-baseline gap-1 min-w-0 max-w-full ${
                      !entry.subtitle.trim() ? 'print-empty-hide' : ''
                    }`}
                    style={{ fontSize: `${baseFontPx * 0.89}px` }}
                  >
                    {entry.subtitle.trim().length > 0 ? (
                      <span>—</span>
                    ) : (
                      <span className="print-empty-hide">—</span>
                    )}
                    <InlineField
                      runsKey={`entry-${entry.id}-subtitle`}
                      value={entry.subtitle}
                      onChange={(v) =>
                        store.updateEntry(section.id, entry.id, { subtitle: v })
                      }
                      placeholder="Org / Location"
                      readOnly={effectiveReadOnly}
                      ariaLabel="Organization or subtitle"
                    />
                  </span>
                )}
                {entry.link ? (
                  <a
                    href={normalizeUrl(entry.link)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-neutral-700 hover:text-black underline underline-offset-2 font-sans"
                    style={{ fontSize: `${baseFontPx * 0.76}px` }}
                  >
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    <span className="break-all">{entry.link}</span>
                  </a>
                ) : (
                  !effectiveReadOnly && (
                    <span
                      className="hidden group-hover/entry:inline-block focus-within:inline-block print:hidden text-neutral-500 font-sans"
                      style={{ fontSize: `${baseFontPx * 0.76}px` }}
                    >
                      <InlineField
                        value={entry.link}
                        onChange={(v) =>
                          store.updateEntry(section.id, entry.id, { link: v })
                        }
                        placeholder="[link]"
                        readOnly={effectiveReadOnly}
                        ariaLabel="Entry link"
                      />
                    </span>
                  )
                )}
              </>
            )}
          </div>

          <div className="shrink-0 flex items-center gap-1">
            <span
              className={`font-semibold text-neutral-900 whitespace-nowrap ${
                !entry.date.trim() ? 'print-empty-hide' : ''
              }`}
              style={{ fontSize: `${baseFontPx * 0.83}px` }}
            >
              <InlineField
                runsKey={`entry-${entry.id}-date`}
                value={entry.date}
                onChange={(v) =>
                  store.updateEntry(section.id, entry.id, { date: v })
                }
                placeholder="Date"
                align="right"
                readOnly={effectiveReadOnly}
                ariaLabel="Entry date"
              />
            </span>
            {!effectiveReadOnly && (
              <div className="no-print flex items-center gap-0.5 opacity-0 group-hover/entry:opacity-100 focus-within:opacity-100 transition-opacity font-sans">
                <button
                  type="button"
                  onClick={() => {
                    const last = entry.bullets[entry.bullets.length - 1];
                    const id = store.addEntryBullet(
                      section.id,
                      entry.id,
                      last?.id,
                      last?.bulletStyle ?? 'diamond4'
                    );
                    focusById(id);
                  }}
                  className="p-0.5 rounded text-neutral-400 hover:text-black hover:bg-neutral-200"
                  title="Add bullet to this entry"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  onClick={() => store.deleteEntry(section.id, entry.id)}
                  className="p-0.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-50"
                  title="Delete entry"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- PROJECT TECH STACK (optional, strictly no ghost placeholder) ---------------- */
  if (atom.kind === 'entry-tech') {
    const section = sections.find((s) => s.id === atom.sectionId);
    const entry = section?.entries?.find((e) => e.id === atom.entryId);
    if (!section || !entry) return null;
    if (entry.techStackEnabled !== true) return null;
    const techValue = entry.techStack ?? '';
    if (techValue.trim().length === 0) return null;
    const techLabel = entry.techStackLabel || 'Tech Stack';

    return (
      <div
        className="group/tech resume-atomic-item flex items-baseline gap-1 text-neutral-900 pt-[2px] pl-[1.35em] min-w-0 max-w-full"
        style={{
          fontSize: `${baseFontPx * 0.87}px`,
          lineHeight: lineSpacing,
        }}
      >
        <span className="font-bold text-black shrink-0 inline-flex items-baseline gap-0.5">
          <InlineField
            runsKey={`entry-${entry.id}-tech-label`}
            value={techLabel}
            bold
            onChange={(v) =>
              store.updateEntry(section.id, entry.id, {
                techStackLabel: v || 'Tech Stack',
              })
            }
            placeholder=""
            readOnly={effectiveReadOnly}
            ariaLabel="Tech stack label"
          />
          <span>:</span>
        </span>
        <div className="flex-1 min-w-0 max-w-full italic text-neutral-800">
          <InlineField
            multiline
            runsKey={`entry-${entry.id}-tech`}
            value={techValue}
            onChange={(v) =>
              store.updateEntry(section.id, entry.id, {
                techStack: v,
                ...(v.trim().length === 0 ? { techStackEnabled: false } : {}),
              })
            }
            placeholder=""
            readOnly={effectiveReadOnly}
            ariaLabel="Tech stack value"
            onEnter={() => {
              const el = document.activeElement;
              if (el instanceof HTMLElement) el.blur();
            }}
          />
        </div>
        {!effectiveReadOnly && (
          <button
            type="button"
            onClick={() =>
              store.updateEntry(section.id, entry.id, {
                techStackEnabled: false,
              })
            }
            title="Hide tech stack row"
            aria-label="Hide tech stack row"
            className="no-print shrink-0 px-1 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover/tech:opacity-100 focus-within:opacity-100 transition-opacity font-sans text-[10px] leading-tight"
          >
            ×
          </button>
        )}
      </div>
    );
  }

  /* ---------------- ENTRY BULLET ---------------- */
  if (atom.kind === 'entry-bullet') {
    const section = sections.find((s) => s.id === atom.sectionId);
    const entry = section?.entries?.find((e) => e.id === atom.entryId);
    const b = entry?.bullets.find((item) => item.id === atom.bulletId);
    if (!section || !entry || !b) return null;

    return (
      <div
        className="group/line resume-atomic-item flex items-start gap-1 text-neutral-900 pt-[2px]"
        style={{
          fontSize: `${baseFontPx * 0.92}px`,
          lineHeight: lineSpacing,
        }}
      >
        <BulletPicker
          value={b.bulletStyle}
          onChange={(style) =>
            store.updateEntryBullet(section.id, entry.id, b.id, {
              bulletStyle: style,
            })
          }
          readOnly={effectiveReadOnly}
        />
        <div className="flex-1 min-w-0 max-w-full">
          <InlineField
            multiline
            runsKey={`entry-bul-${b.id}`}
            focusId={measureMode ? undefined : b.id}
            value={b.text}
            onChange={(text) =>
              store.updateEntryBullet(section.id, entry.id, b.id, { text })
            }
            placeholder="Type line... (Enter adds new line)"
            readOnly={effectiveReadOnly}
            ariaLabel="Entry bullet point"
            onEnter={() => {
              const newId = store.addEntryBullet(
                section.id,
                entry.id,
                b.id,
                b.bulletStyle
              );
              focusById(newId);
            }}
            onBackspaceEmpty={() => {
              const prev = entry.bullets[atom.bulletIndex - 1];
              store.deleteEntryBullet(section.id, entry.id, b.id);
              if (prev) focusById(prev.id);
            }}
          />
        </div>
        {!effectiveReadOnly && (
          <button
            type="button"
            onClick={() => store.deleteEntryBullet(section.id, entry.id, b.id)}
            className="no-print shrink-0 p-0.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover/line:opacity-100 focus-within:opacity-100 transition-opacity mt-0.5"
            title="Delete line"
          >
            <Trash2 className="w-2.5 h-2.5" />
          </button>
        )}
      </div>
    );
  }

  /* ---------------- SECTION BULLET ---------------- */
  if (atom.kind === 'section-bullet') {
    const section = sections.find((s) => s.id === atom.sectionId);
    const item = section?.bullets?.find((b) => b.id === atom.bulletId);
    if (!section || !item) return null;

    return (
      <div
        className="group/line resume-atomic-item flex items-start gap-1 text-neutral-900 pt-[2px]"
        style={{
          fontSize: `${baseFontPx * 0.92}px`,
          lineHeight: lineSpacing,
        }}
      >
        <BulletPicker
          value={item.bulletStyle}
          onChange={(style) =>
            store.updateBulletItem(section.id, item.id, { bulletStyle: style })
          }
          readOnly={effectiveReadOnly}
        />
        <div className="flex-1 min-w-0 max-w-full">
          <InlineField
            multiline
            runsKey={`sec-bul-${item.id}`}
            focusId={measureMode ? undefined : item.id}
            value={item.text}
            onChange={(text) =>
              store.updateBulletItem(section.id, item.id, { text })
            }
            placeholder="Type line... (Enter adds new line)"
            readOnly={effectiveReadOnly}
            ariaLabel="Bullet line"
            onEnter={() => {
              const newId = store.addBulletItem(
                section.id,
                item.id,
                item.bulletStyle
              );
              focusById(newId);
            }}
            onBackspaceEmpty={() => {
              const prev = section.bullets?.[atom.bulletIndex - 1];
              store.deleteBulletItem(section.id, item.id);
              if (prev) focusById(prev.id);
            }}
          />
        </div>
        {!effectiveReadOnly && (
          <button
            type="button"
            onClick={() => store.deleteBulletItem(section.id, item.id)}
            className="no-print shrink-0 p-0.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover/line:opacity-100 focus-within:opacity-100 transition-opacity mt-0.5"
            title="Delete line"
          >
            <Trash2 className="w-2.5 h-2.5" />
          </button>
        )}
      </div>
    );
  }

  /* ---------------- KEY-VALUE ROW ---------------- */
  if (atom.kind === 'key-value') {
    const section = sections.find((s) => s.id === atom.sectionId);
    const kv = section?.keyValues?.find((k) => k.id === atom.kvId);
    if (!section || !kv) return null;

    return (
      <div
        className={`group/line resume-atomic-item flex items-start gap-1 text-neutral-900 pt-[3px] ${
          !kv.label.trim() && !kv.value.trim() ? 'print-empty-hide' : ''
        }`}
        style={{
          fontSize: `${baseFontPx * 0.92}px`,
          lineHeight: lineSpacing,
        }}
      >
        <BulletPicker
          value={kv.bulletStyle}
          onChange={(style) =>
            store.updateKeyValueItem(section.id, kv.id, { bulletStyle: style })
          }
          readOnly={effectiveReadOnly}
        />
        <div className="flex-1 min-w-0 max-w-full flex items-start gap-1">
          <span className="font-bold text-black shrink-0 inline-flex items-baseline">
            <InlineField
              focusId={measureMode ? undefined : `${kv.id}-label`}
              value={kv.label}
              bold
              onChange={(label) =>
                store.updateKeyValueItem(section.id, kv.id, { label })
              }
              placeholder="Category"
              readOnly={effectiveReadOnly}
              ariaLabel="Key label"
            />
            <span className={!kv.label.trim() ? 'print-empty-hide' : ''}>:</span>
          </span>
          <div className="flex-1 min-w-0 max-w-full">
            <InlineField
              multiline
              runsKey={`kv-val-${kv.id}`}
              focusId={measureMode ? undefined : `${kv.id}-value`}
              value={kv.value}
              onChange={(value) =>
                store.updateKeyValueItem(section.id, kv.id, { value })
              }
              placeholder="Values..."
              readOnly={effectiveReadOnly}
              ariaLabel="Key value"
              onEnter={() => {
                const newId = store.addKeyValueItem(
                  section.id,
                  kv.id,
                  kv.bulletStyle
                );
                focusById(`${newId}-label`);
              }}
            />
          </div>
        </div>
        {!effectiveReadOnly && (
          <button
            type="button"
            onClick={() => store.deleteKeyValueItem(section.id, kv.id)}
            className="no-print shrink-0 p-0.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover/line:opacity-100 focus-within:opacity-100 transition-opacity mt-0.5"
            title="Delete row"
          >
            <Trash2 className="w-2.5 h-2.5" />
          </button>
        )}
      </div>
    );
  }

  /* ---------------- FREE TEXT ---------------- */
  if (atom.kind === 'free-text') {
    const section = sections.find((s) => s.id === atom.sectionId);
    if (!section) return null;

    return (
      <div
        className="resume-atomic-item text-neutral-900"
        style={{
          fontSize: `${baseFontPx * 0.92}px`,
          lineHeight: lineSpacing,
        }}
      >
        <InlineField
          multiline
          runsKey={`sec-txt-${section.id}`}
          value={section.text ?? ''}
          onChange={(text) => store.updateSectionText(section.id, text)}
          placeholder="Write free text content..."
          readOnly={effectiveReadOnly}
          ariaLabel="Free text section"
        />
      </div>
    );
  }

  return null;
};
