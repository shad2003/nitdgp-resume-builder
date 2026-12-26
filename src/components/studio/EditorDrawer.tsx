import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudOff,
  Crop,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  Github,
  Globe,
  GripVertical,
  LayoutGrid,
  Lock,
  LogOut,
  MessageSquarePlus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useResumeStore } from '../../store/useResumeStore';
import { isVerifiedUser, useAuthStore } from '../../store/useAuthStore';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import { PwaInstallGuideModal } from '../ui/PwaInstallGuideModal';
import { FeedbackModal } from '../FeedbackModal';
import {
  ModularSection,
  RailTab,
  RESUME_FONTS,
  resolveResumeFontStack,
  ResumeFontId,
  SectionType,
} from '../../types/resume';
import { normalizeUrl } from '../../utils/url';
import {
  parseTextToRuns,
  patchRunsWithPlainText,
  runsToPlainText,
} from '../../utils/inlineRuns';
import { BulletPicker } from './BulletPicker';
import { AutoTextarea } from './AutoTextarea';

interface EditorDrawerProps {
  activeTab: RailTab;
  renderedPageCount: number;
  onJumpToPage: (pageNumber: number) => void;
  onOpenPhotoAdjuster: () => void;
}

const SECTION_TYPE_LABELS: Record<SectionType, string> = {
  entries: 'Entries',
  bullets: 'Bullets',
  keyValue: 'Key-Value',
  text: 'Free Text',
};

const inputCls =
  'w-full bg-[#090D16] border border-[#1E293B] rounded-md px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500 transition-colors';

const labelCls = 'block text-[11px] font-medium text-slate-400 mb-1';

export const EditorDrawer: React.FC<EditorDrawerProps> = ({
  activeTab,
  renderedPageCount,
  onJumpToPage,
  onOpenPhotoAdjuster,
}) => {
  const store = useResumeStore();
  const { user, isAdmin, logout } = useAuthStore();
  const {
    isInstalled,
    isIosSafari,
    guideOpen,
    triggerInstall,
    closeGuide,
  } = usePwaInstall();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getPlainText = (raw: string, runsKey: string) => {
    const existing = store.inlineRuns?.[runsKey];
    const fallbackRuns = parseTextToRuns(raw);
    const fallbackPlain = runsToPlainText(fallbackRuns);
    if (existing && runsToPlainText(existing) === fallbackPlain) {
      return runsToPlainText(existing);
    }
    return fallbackPlain;
  };

  const syncPlainEdit = (
    raw: string,
    nextPlain: string,
    runsKey: string,
    commitPlain: (v: string) => void
  ) => {
    const existing = store.inlineRuns?.[runsKey] ?? parseTextToRuns(raw);
    const patched = patchRunsWithPlainText(existing, nextPlain);
    const hasRich = patched.some((r) => Boolean(r.href) || Boolean(r.bold));
    store.setFieldRuns(runsKey, hasRich ? patched : null);
    commitPlain(nextPlain);
  };

  const [headerExpanded, setHeaderExpanded] = useState(true);
  const [eduExpanded, setEduExpanded] = useState(false);
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(
    'sec-achievements'
  );
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);

  const [draggedSecId, setDraggedSecId] = useState<string | null>(null);
  const [dragOverSecId, setDragOverSecId] = useState<string | null>(null);

  const [draggedHfId, setDraggedHfId] = useState<string | null>(null);
  const [dragOverHfId, setDragOverHfId] = useState<string | null>(null);

  const [showAddSection, setShowAddSection] = useState(false);
  const [newSecTitle, setNewSecTitle] = useState('');
  const [newSecType, setNewSecType] = useState<SectionType>('entries');
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        store.setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddSection = () => {
    const createdId = store.addSection(newSecType, newSecTitle, renderedPageCount);
    setExpandedSectionId(createdId);
    setNewSecTitle('');
    setShowAddSection(false);
  };

  const renderSectionEditor = (sec: ModularSection) => {
    if (sec.type === 'entries') {
      const entries = sec.entries ?? [];
      return (
        <div className="space-y-3 mt-2">
          {entries.map((entry, eIdx) => (
            <div
              key={entry.id}
              className="rounded-md bg-[#0B1020] border border-[#1E293B] p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-400">
                  Entry {eIdx + 1}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={eIdx === 0}
                    onClick={() => store.moveEntryOrder(sec.id, entry.id, 'up')}
                    className="text-slate-500 hover:text-slate-200 disabled:opacity-25 p-0.5"
                    title="Move entry up"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={eIdx === entries.length - 1}
                    onClick={() =>
                      store.moveEntryOrder(sec.id, entry.id, 'down')
                    }
                    className="text-slate-500 hover:text-slate-200 disabled:opacity-25 p-0.5"
                    title="Move entry down"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => store.deleteEntry(sec.id, entry.id)}
                    className="text-slate-500 hover:text-rose-400 p-0.5 transition-colors"
                    title="Delete entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                className={`${inputCls} font-semibold`}
                value={entry.title}
                onChange={(e) =>
                  store.updateEntry(sec.id, entry.id, {
                    title: e.target.value,
                  })
                }
                placeholder="Role / Project title"
              />
              {sec.isProjects === true ||
              sec.id === 'sec-projects' ||
              sec.title.toLowerCase().includes('project') ? (
                <>
                  <input
                    className={inputCls}
                    value={entry.date}
                    onChange={(e) =>
                      store.updateEntry(sec.id, entry.id, {
                        date: e.target.value,
                      })
                    }
                    placeholder="Tenure / Date range"
                  />

                  {/* Optional, removable, label-editable Tech Stack row */}
                  <div className="space-y-1.5 pt-1 border-t border-[#1E293B]">
                    {entry.techStackEnabled === true ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            className={`${inputCls} font-semibold`}
                            value={entry.techStackLabel ?? 'Tech Stack'}
                            onChange={(e) =>
                              store.updateEntry(sec.id, entry.id, {
                                techStackLabel: e.target.value,
                              })
                            }
                            placeholder="Tech Stack"
                            aria-label="Tech stack label"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              store.updateEntry(sec.id, entry.id, {
                                techStackEnabled: false,
                              })
                            }
                            title="Remove / hide tech stack row"
                            aria-label="Remove tech stack"
                            className="shrink-0 w-7 h-7 rounded-md border border-[#1E293B] bg-[#090D16] hover:border-rose-500/50 text-slate-400 hover:text-rose-400 flex items-center justify-center transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <AutoTextarea
                          runsKey={`entry-${entry.id}-tech`}
                          className={inputCls}
                          value={getPlainText(
                            entry.techStack ?? '',
                            `entry-${entry.id}-tech`
                          )}
                          onChange={(e) =>
                            syncPlainEdit(
                              entry.techStack ?? '',
                              e.target.value,
                              `entry-${entry.id}-tech`,
                              (techStack) =>
                                store.updateEntry(sec.id, entry.id, {
                                  techStack,
                                })
                            )
                          }
                          placeholder="React, Node.js, PostgreSQL..."
                          aria-label="Tech stack value"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          store.updateEntry(sec.id, entry.id, {
                            techStackEnabled: true,
                            techStackLabel:
                              entry.techStackLabel || 'Tech Stack',
                          })
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-dashed border-[#334155] text-[10.5px] font-medium text-violet-300 hover:bg-violet-600/10 hover:border-violet-500/60 transition-colors"
                      >
                        <Plus className="w-3 h-3" /> Add Tech Stack
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    className={inputCls}
                    value={entry.subtitle}
                    onChange={(e) =>
                      store.updateEntry(sec.id, entry.id, {
                        subtitle: e.target.value,
                      })
                    }
                    placeholder="Org / Location"
                  />
                  <input
                    className={inputCls}
                    value={entry.date}
                    onChange={(e) =>
                      store.updateEntry(sec.id, entry.id, {
                        date: e.target.value,
                      })
                    }
                    placeholder="Date range"
                  />
                </div>
              )}
              {/* Mandatory Project Links (Github + Website cannot be deleted) */}
              {sec.isProjects === true ||
              sec.id === 'sec-projects' ||
              sec.title.toLowerCase().includes('project') ? (
                <div className="space-y-1.5 pt-1 border-t border-[#1E293B]">
                  <span className="block text-[10px] font-medium text-slate-400">
                    Project Links (clickable in PDF)
                  </span>

                  {/* Mandatory Github row */}
                  <div className="flex items-center gap-1.5">
                    <span className="w-16 shrink-0 inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-300">
                      <Github className="w-3 h-3 text-slate-400 shrink-0" />
                      Github
                    </span>
                    <input
                      className={inputCls}
                      value={entry.githubUrl ?? ''}
                      onChange={(e) =>
                        store.updateEntry(sec.id, entry.id, {
                          githubUrl: e.target.value,
                        })
                      }
                      placeholder="github.com/username/repo"
                      aria-label="Github URL"
                    />
                    {normalizeUrl(entry.githubUrl) && (
                      <a
                        href={normalizeUrl(entry.githubUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open Github link"
                        className="p-1.5 rounded bg-[#090D16] border border-[#1E293B] text-slate-400 hover:text-violet-300 hover:border-violet-500/50 shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {/* Mandatory Website row */}
                  <div className="flex items-center gap-1.5">
                    <span className="w-16 shrink-0 inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-300">
                      <Globe className="w-3 h-3 text-slate-400 shrink-0" />
                      Website
                    </span>
                    <input
                      className={inputCls}
                      value={entry.websiteUrl ?? ''}
                      onChange={(e) =>
                        store.updateEntry(sec.id, entry.id, {
                          websiteUrl: e.target.value,
                        })
                      }
                      placeholder="your-project.vercel.app"
                      aria-label="Website URL"
                    />
                    {normalizeUrl(entry.websiteUrl) && (
                      <a
                        href={normalizeUrl(entry.websiteUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open Website link"
                        className="p-1.5 rounded bg-[#090D16] border border-[#1E293B] text-slate-400 hover:text-violet-300 hover:border-violet-500/50 shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {/* Optional custom links */}
                  {(entry.customLinks ?? []).map((lnk) => (
                    <div key={lnk.id} className="flex items-center gap-1">
                      <input
                        className={`${inputCls} w-20 shrink-0 px-1.5`}
                        value={lnk.label}
                        onChange={(e) =>
                          store.updateEntryCustomLink(
                            sec.id,
                            entry.id,
                            lnk.id,
                            { label: e.target.value }
                          )
                        }
                        placeholder="Label"
                      />
                      <input
                        className={inputCls}
                        value={lnk.url}
                        onChange={(e) =>
                          store.updateEntryCustomLink(
                            sec.id,
                            entry.id,
                            lnk.id,
                            { url: e.target.value }
                          )
                        }
                        placeholder="https://..."
                      />
                      <button
                        type="button"
                        onClick={() =>
                          store.deleteEntryCustomLink(sec.id, entry.id, lnk.id)
                        }
                        className="text-slate-500 hover:text-rose-400 p-1 shrink-0"
                        title="Remove custom link"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => store.addEntryCustomLink(sec.id, entry.id)}
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-violet-400 hover:text-violet-300 pt-0.5"
                  >
                    <Plus className="w-3 h-3" /> Add custom link
                  </button>
                </div>
              ) : (
                <input
                  className={inputCls}
                  value={entry.link}
                  onChange={(e) =>
                    store.updateEntry(sec.id, entry.id, {
                      link: e.target.value,
                    })
                  }
                  placeholder="Optional link (e.g. github.com/...)"
                />
              )}

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-slate-400">
                    Bullet Lines
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const last = entry.bullets[entry.bullets.length - 1];
                      store.addEntryBullet(
                        sec.id,
                        entry.id,
                        last?.id,
                        last?.bulletStyle ?? 'diamond4'
                      );
                    }}
                    className="text-[10px] text-violet-400 hover:text-violet-300 flex items-center gap-0.5 font-medium"
                  >
                    <Plus className="w-3 h-3" /> Add Line
                  </button>
                </div>
                {entry.bullets.map((b) => (
                  <div key={b.id} className="flex items-start gap-1.5">
                    <BulletPicker
                      variant="dark"
                      value={b.bulletStyle}
                      onChange={(style) =>
                        store.updateEntryBullet(sec.id, entry.id, b.id, {
                          bulletStyle: style,
                        })
                      }
                    />
                    <AutoTextarea
                      runsKey={`entry-bul-${b.id}`}
                      className={inputCls}
                      value={getPlainText(b.text, `entry-bul-${b.id}`)}
                      onChange={(e) =>
                        syncPlainEdit(
                          b.text,
                          e.target.value,
                          `entry-bul-${b.id}`,
                          (text) =>
                            store.updateEntryBullet(sec.id, entry.id, b.id, {
                              text,
                            })
                        )
                      }
                      placeholder="Describe impact or metric..."
                    />
                    <button
                      type="button"
                      onClick={() =>
                        store.deleteEntryBullet(sec.id, entry.id, b.id)
                      }
                      className="text-slate-500 hover:text-rose-400 p-1 shrink-0"
                      title="Remove line"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => store.addEntry(sec.id)}
            className="w-full py-1.5 rounded-md border border-dashed border-[#334155] text-xs font-medium text-violet-300 hover:bg-violet-600/10 hover:border-violet-500/60 transition-colors flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Entry
          </button>
        </div>
      );
    }

    if (sec.type === 'bullets') {
      const bullets = sec.bullets ?? [];
      return (
        <div className="space-y-1.5 mt-2">
          {bullets.map((item, bIdx) => (
            <div key={item.id} className="flex items-start gap-1.5">
              <BulletPicker
                variant="dark"
                value={item.bulletStyle}
                onChange={(style) =>
                  store.updateBulletItem(sec.id, item.id, {
                    bulletStyle: style,
                  })
                }
              />
              <AutoTextarea
                runsKey={`sec-bul-${item.id}`}
                className={inputCls}
                value={getPlainText(item.text, `sec-bul-${item.id}`)}
                onChange={(e) =>
                  syncPlainEdit(
                    item.text,
                    e.target.value,
                    `sec-bul-${item.id}`,
                    (text) =>
                      store.updateBulletItem(sec.id, item.id, { text })
                  )
                }
                placeholder="Write bullet point..."
              />
              <div className="flex flex-col gap-0.5 shrink-0">
                <button
                  type="button"
                  disabled={bIdx === 0}
                  onClick={() => store.moveBulletOrder(sec.id, item.id, 'up')}
                  className="text-slate-500 hover:text-slate-200 disabled:opacity-25 p-0.5"
                  title="Move up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => store.deleteBulletItem(sec.id, item.id)}
                  className="text-slate-500 hover:text-rose-400 p-0.5"
                  title="Delete line"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const last = bullets[bullets.length - 1];
              store.addBulletItem(
                sec.id,
                last?.id,
                last?.bulletStyle ?? 'diamond4'
              );
            }}
            className="w-full py-1.5 rounded-md border border-dashed border-[#334155] text-xs font-medium text-violet-300 hover:bg-violet-600/10 hover:border-violet-500/60 transition-colors flex items-center justify-center gap-1 mt-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Bullet Line
          </button>
        </div>
      );
    }

    if (sec.type === 'keyValue') {
      const kvs = sec.keyValues ?? [];
      return (
        <div className="space-y-2 mt-2">
          {kvs.map((kv, idx) => (
            <div
              key={kv.id}
              className="rounded-md bg-[#0B1020] border border-[#1E293B] p-2 space-y-1.5"
            >
              <div className="flex items-center gap-1">
                <BulletPicker
                  variant="dark"
                  value={kv.bulletStyle}
                  onChange={(style) =>
                    store.updateKeyValueItem(sec.id, kv.id, {
                      bulletStyle: style,
                    })
                  }
                />
                <input
                  className={`${inputCls} font-semibold`}
                  value={kv.label}
                  onChange={(e) =>
                    store.updateKeyValueItem(sec.id, kv.id, {
                      label: e.target.value,
                    })
                  }
                  placeholder="Label (e.g. Languages)"
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => store.moveKeyValueOrder(sec.id, kv.id, 'up')}
                  className="text-slate-500 hover:text-slate-200 disabled:opacity-25 p-0.5 shrink-0"
                  title="Move up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => store.deleteKeyValueItem(sec.id, kv.id)}
                  className="text-slate-500 hover:text-rose-400 shrink-0 p-0.5"
                  title="Delete row"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <AutoTextarea
                runsKey={`kv-val-${kv.id}`}
                className={inputCls}
                value={getPlainText(kv.value, `kv-val-${kv.id}`)}
                onChange={(e) =>
                  syncPlainEdit(
                    kv.value,
                    e.target.value,
                    `kv-val-${kv.id}`,
                    (value) =>
                      store.updateKeyValueItem(sec.id, kv.id, { value })
                  )
                }
                placeholder="Comma-separated values..."
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const last = kvs[kvs.length - 1];
              store.addKeyValueItem(
                sec.id,
                last?.id,
                last?.bulletStyle ?? 'diamond4'
              );
            }}
            className="w-full py-1.5 rounded-md border border-dashed border-[#334155] text-xs font-medium text-violet-300 hover:bg-violet-600/10 hover:border-violet-500/60 transition-colors flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Row
          </button>
        </div>
      );
    }

    return (
      <div className="mt-2">
        <AutoTextarea
          runsKey={`sec-txt-${sec.id}`}
          className={inputCls}
          value={getPlainText(sec.text ?? '', `sec-txt-${sec.id}`)}
          onChange={(e) =>
            syncPlainEdit(
              sec.text ?? '',
              e.target.value,
              `sec-txt-${sec.id}`,
              (text) => store.updateSectionText(sec.id, text)
            )
          }
          placeholder="Write free text content..."
        />
      </div>
    );
  };

  /* ---------------- TAB: CONTENT ---------------- */
  if (activeTab === 'content') {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-3 border-b border-[#1E293B] shrink-0">
          <h2 className="text-sm font-semibold text-white">Edit Content</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Click directly on the A4 sheet or edit here — synced live.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-3">
          {/* Header & Student Profile (Dynamic headerFields array) */}
          <div className="rounded-lg border border-[#1E293B] bg-[#0B1020]/70 overflow-hidden">
            <button
              type="button"
              onClick={() => setHeaderExpanded((v) => !v)}
              className="w-full px-3 py-2.5 flex items-center justify-between text-left hover:bg-slate-800/40 transition-colors"
            >
              <span className="text-xs font-semibold text-slate-100">
                Header & Student Profile ({store.profile.headerFields.length})
              </span>
              {headerExpanded ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {headerExpanded && (
              <div className="px-3 pb-3 pt-1 border-t border-[#1E293B] space-y-3">
                {/* Single Editable Top Heading + One-Click Preset Chips */}
                <div className="space-y-1.5">
                  <label className={labelCls}>Top Centered Heading</label>
                  <input
                    className={`${inputCls} font-semibold`}
                    value={store.profile.cvHeaderLabel}
                    onChange={(e) => store.setCvHeaderLabel(e.target.value)}
                    placeholder="CURRICULUM VITAE or Your Full Name"
                    aria-label="Top centered heading"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => store.setCvHeaderLabel('CURRICULUM VITAE')}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors ${
                        store.profile.cvHeaderLabel === 'CURRICULUM VITAE'
                          ? 'bg-violet-600/25 border-violet-500 text-violet-200'
                          : 'bg-[#090D16] border-[#1E293B] text-slate-400 hover:text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      CURRICULUM VITAE
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nameRow = store.profile.headerFields.find(
                          (f) => f.isName || f.label.toLowerCase() === 'name'
                        );
                        const resolved =
                          nameRow?.value.trim() || 'Your Full Name';
                        store.setCvHeaderLabel(resolved);
                      }}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors ${
                        store.profile.cvHeaderLabel !== 'CURRICULUM VITAE' &&
                        store.profile.cvHeaderLabel.trim().length > 0
                          ? 'bg-violet-600/25 border-violet-500 text-violet-200'
                          : 'bg-[#090D16] border-[#1E293B] text-slate-400 hover:text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      Use Name
                    </button>
                  </div>
                </div>

                {/* Dark-Themed Passport-Size Photo Upload Card */}
                <div className="flex items-center gap-3 p-2.5 rounded-md bg-[#090D16] border border-[#1E293B]">
                  <div className="w-11 h-14 rounded-[3px] border border-[#334155] bg-[#111827] overflow-hidden shrink-0 flex items-center justify-center">
                    {store.profile.photoDataUrl ? (
                      <img
                        src={store.profile.photoDataUrl}
                        alt="Passport preview"
                        className="w-full h-full object-cover"
                        style={{
                          transform: `translate(${
                            store.profile.photoTransform.offsetX * 0.4
                          }%, ${
                            store.profile.photoTransform.offsetY * 0.4
                          }%) scale(${store.profile.photoTransform.zoom})`,
                          transformOrigin: 'center center',
                        }}
                      />
                    ) : (
                      <User className="w-5 h-5 text-[#94A3B8]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-semibold text-slate-200">
                      Passport-Size Photo
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Top-right corner, thin black border.
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-violet-600 hover:bg-violet-500 text-[10.5px] font-medium text-white transition-colors"
                      >
                        <Upload className="w-3 h-3" />
                        {store.profile.photoDataUrl ? 'Replace' : 'Upload'}
                      </button>
                      {store.profile.photoDataUrl && (
                        <>
                          <button
                            type="button"
                            onClick={onOpenPhotoAdjuster}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-violet-500/40 bg-violet-600/15 hover:bg-violet-600/25 text-[10.5px] font-medium text-violet-200 transition-colors"
                          >
                            <Crop className="w-3 h-3" />
                            Adjust Photo
                          </button>
                          <button
                            type="button"
                            onClick={() => store.setPhotoDataUrl(null)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#334155] hover:border-rose-500/60 text-[10.5px] text-slate-300 hover:text-rose-300 transition-colors"
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Locked Emblem Notice */}
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-900/80 border border-[#1E293B] text-[10.5px] text-slate-400">
                  <Lock className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span>
                    Official NIT Durgapur logo is locked top-left on Page 1.
                  </span>
                </div>



                {/* Dynamic Header Fields */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-400">
                      Header Fields (drag or arrows)
                    </span>
                    <button
                      type="button"
                      onClick={() => store.addHeaderField('New Field', '')}
                      className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-violet-600/20 border border-violet-500/40 text-[10px] font-medium text-violet-300 hover:bg-violet-600 hover:text-white transition-colors"
                    >
                      <Plus className="w-3 h-3" /> Add Header Field
                    </button>
                  </div>

                  {store.profile.headerFields.map((field, idx) => {
                    const isDragOver =
                      dragOverHfId === field.id && draggedHfId !== field.id;
                    return (
                      <div
                        key={field.id}
                        draggable
                        onDragStart={() => setDraggedHfId(field.id)}
                        onDragEnd={() => {
                          setDraggedHfId(null);
                          setDragOverHfId(null);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverHfId(field.id);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (draggedHfId && draggedHfId !== field.id) {
                            store.reorderHeaderFields(draggedHfId, field.id);
                          }
                          setDraggedHfId(null);
                          setDragOverHfId(null);
                        }}
                        className={`rounded-md border p-1.5 space-y-1 bg-[#090D16] transition-colors ${
                          isDragOver
                            ? 'border-violet-400 ring-1 ring-violet-500/40'
                            : 'border-[#1E293B]'
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          <span
                            className="cursor-grab active:cursor-grabbing text-slate-600 hover:text-slate-300 shrink-0"
                            title="Drag to reorder"
                          >
                            <GripVertical className="w-3 h-3" />
                          </span>
                          <input
                            className={`${inputCls} font-medium px-1.5 py-1`}
                            value={field.label}
                            onChange={(e) =>
                              store.updateHeaderField(field.id, {
                                label: e.target.value,
                              })
                            }
                            placeholder="Label"
                            aria-label={`${field.label} label`}
                          />
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              store.moveHeaderFieldOrder(field.id, 'up')
                            }
                            className="p-0.5 text-slate-500 hover:text-slate-200 disabled:opacity-25 shrink-0"
                            title="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={
                              idx === store.profile.headerFields.length - 1
                            }
                            onClick={() =>
                              store.moveHeaderFieldOrder(field.id, 'down')
                            }
                            className="p-0.5 text-slate-500 hover:text-slate-200 disabled:opacity-25 shrink-0"
                            title="Move down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => store.deleteHeaderField(field.id)}
                            className="p-0.5 text-slate-500 hover:text-rose-400 shrink-0"
                            title="Delete field"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <input
                          className={`${inputCls} px-2 py-1 ${
                            field.isName ? 'font-semibold' : ''
                          }`}
                          value={field.value}
                          onChange={(e) =>
                            store.updateHeaderField(field.id, {
                              value: e.target.value,
                            })
                          }
                          placeholder={`Enter ${field.label}`}
                          aria-label={`${field.label} value`}
                        />
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => store.addHeaderField('New Field', '')}
                    className="w-full py-1.5 rounded-md border border-dashed border-[#334155] text-xs font-medium text-violet-300 hover:bg-violet-600/10 hover:border-violet-500/60 transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Header Field
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Exact Official Educational Qualification Tables */}
          <div className="rounded-lg border border-[#1E293B] bg-[#0B1020]/70 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2.5 hover:bg-slate-800/40 transition-colors">
              <button
                type="button"
                onClick={() => setEduExpanded((v) => !v)}
                className="flex-1 flex items-center gap-1.5 text-left"
              >
                <span className="text-xs font-semibold text-slate-100">
                  Educational Qualification
                </span>
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={store.toggleEducation}
                  className="text-slate-400 hover:text-white p-0.5"
                  title={
                    store.education.showEducation
                      ? 'Hide Education tables'
                      : 'Show Education tables'
                  }
                >
                  {store.education.showEducation ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setEduExpanded((v) => !v)}
                  className="text-slate-400"
                >
                  {eduExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {eduExpanded && (
              <div className="px-3 pb-3 pt-2 border-t border-[#1E293B] space-y-3">
                <p className="text-[10.5px] text-slate-400">
                  Pure #FFFFFF background & 1px solid #000 borders. Every cell
                  is directly editable here and on Page 1.
                </p>

                <div>
                  <label className={labelCls}>Section Heading</label>
                  <input
                    className={inputCls}
                    value={store.education.heading}
                    onChange={(e) =>
                      store.updateEducationField('heading', e.target.value)
                    }
                  />
                </div>

                {/* Graduation Table (SEM 1-8, SGPA + CGPA) */}
                <div className="space-y-2 pt-1 border-t border-[#1E293B]">
                  <div className="flex items-center gap-1.5">
                    <BulletPicker
                      variant="dark"
                      value={store.education.graduationBullet}
                      onChange={(style) =>
                        store.updateEducationBullet('graduationBullet', style)
                      }
                    />
                    <input
                      className={`${inputCls} font-semibold`}
                      value={store.education.graduationLabel}
                      onChange={(e) =>
                        store.updateEducationField(
                          'graduationLabel',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div>
                    <span className={labelCls}>SGPA (SEM 1 – 8)</span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {store.education.semesters.map((s) => (
                        <div key={`sgpa-${s.sem}`}>
                          <span className="block text-[9.5px] text-slate-500 mb-0.5 text-center">
                            S{s.sem}
                          </span>
                          <input
                            className={`${inputCls} text-center px-1`}
                            value={s.sgpa}
                            onChange={(e) =>
                              store.updateSemesterValue(
                                s.sem,
                                'sgpa',
                                e.target.value
                              )
                            }
                            aria-label={`Sem ${s.sem} SGPA`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className={labelCls}>CGPA (SEM 1 – 8)</span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {store.education.semesters.map((s) => (
                        <div key={`cgpa-${s.sem}`}>
                          <span className="block text-[9.5px] text-slate-500 mb-0.5 text-center">
                            S{s.sem}
                          </span>
                          <input
                            className={`${inputCls} text-center px-1`}
                            value={s.cgpa}
                            onChange={(e) =>
                              store.updateSemesterValue(
                                s.sem,
                                'cgpa',
                                e.target.value
                              )
                            }
                            aria-label={`Sem ${s.sem} CGPA`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Higher Secondary & Secondary Table */}
                <div className="space-y-2 pt-2 border-t border-[#1E293B]">
                  <div className="flex items-center gap-1.5">
                    <BulletPicker
                      variant="dark"
                      value={store.education.schoolingBullet}
                      onChange={(style) =>
                        store.updateEducationBullet('schoolingBullet', style)
                      }
                    />
                    <input
                      className={`${inputCls} font-semibold`}
                      value={store.education.schoolingLabel}
                      onChange={(e) =>
                        store.updateEducationField(
                          'schoolingLabel',
                          e.target.value
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={store.addSchoolRecord}
                      className="shrink-0 text-[10px] text-violet-400 hover:text-violet-300 flex items-center gap-0.5 font-medium"
                    >
                      <Plus className="w-3 h-3" /> Row
                    </button>
                  </div>

                  {store.education.schoolRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-md bg-[#090D16] border border-[#1E293B] p-2 space-y-1.5"
                    >
                      <div className="flex items-center gap-1">
                        <input
                          className={`${inputCls} w-20 text-center`}
                          value={rec.year}
                          onChange={(e) =>
                            store.updateSchoolRecord(rec.id, {
                              year: e.target.value,
                            })
                          }
                          placeholder="20XX"
                        />
                        <input
                          className={`${inputCls} font-medium`}
                          value={rec.examination}
                          onChange={(e) =>
                            store.updateSchoolRecord(rec.id, {
                              examination: e.target.value,
                            })
                          }
                          placeholder="Class XII"
                        />
                        {store.education.schoolRecords.length > 1 && (
                          <button
                            type="button"
                            onClick={() => store.deleteSchoolRecord(rec.id)}
                            className="text-slate-500 hover:text-rose-400 shrink-0 p-0.5"
                            title="Remove row"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-[1fr_84px] gap-1.5">
                        <input
                          className={inputCls}
                          value={rec.institutionBoard}
                          onChange={(e) =>
                            store.updateSchoolRecord(rec.id, {
                              institutionBoard: e.target.value,
                            })
                          }
                          placeholder="Institution / Board"
                        />
                        <input
                          className={`${inputCls} text-center`}
                          value={rec.score}
                          onChange={(e) =>
                            store.updateSchoolRecord(rec.id, {
                              score: e.target.value,
                            })
                          }
                          placeholder="% / CGPA"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Education Note Lines */}
                <div className="space-y-1.5 pt-1 border-t border-[#1E293B]">
                  <div className="flex items-center justify-between">
                    <span className={labelCls}>Education Note Lines</span>
                    <button
                      type="button"
                      onClick={() => store.addEducationNote()}
                      className="text-[10px] text-violet-400 hover:text-violet-300 flex items-center gap-0.5 font-medium"
                    >
                      <Plus className="w-3 h-3" /> Add Line
                    </button>
                  </div>
                  {(store.education.notes ?? []).map((note) => (
                    <div key={note.id} className="flex items-start gap-1.5">
                      <BulletPicker
                        variant="dark"
                        value={note.bulletStyle}
                        onChange={(style) =>
                          store.updateEducationNote(note.id, {
                            bulletStyle: style,
                          })
                        }
                      />
                      <AutoTextarea
                        runsKey={`edu-note-${note.id}`}
                        className={inputCls}
                        value={getPlainText(note.text, `edu-note-${note.id}`)}
                        onChange={(e) =>
                          syncPlainEdit(
                            note.text,
                            e.target.value,
                            `edu-note-${note.id}`,
                            (text) =>
                              store.updateEducationNote(note.id, { text })
                          )
                        }
                        placeholder="e.g. Relevant Coursework, Minor..."
                      />
                      <button
                        type="button"
                        onClick={() => store.deleteEducationNote(note.id)}
                        className="text-slate-500 hover:text-rose-400 p-1 shrink-0"
                        title="Delete line"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Modular Sections Engine */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2 px-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Modular Sections ({store.sections.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAddSection((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-violet-600/20 border border-violet-500/40 text-[11px] font-medium text-violet-300 hover:bg-violet-600 hover:text-white transition-colors"
              >
                <Plus className="w-3 h-3" /> Custom Section
              </button>
            </div>

            {showAddSection && (
              <div className="mb-3 rounded-lg border border-violet-500/50 bg-[#0B1020] p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Add Custom Section
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAddSection(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  className={inputCls}
                  value={newSecTitle}
                  onChange={(e) => setNewSecTitle(e.target.value)}
                  placeholder="e.g. Publications, Certifications, Declaration"
                />
                <div>
                  <label className={labelCls}>Format</label>
                  <select
                    className={inputCls}
                    value={newSecType}
                    onChange={(e) =>
                      setNewSecType(e.target.value as SectionType)
                    }
                  >
                    <option value="entries">Entries (Title + Bullets)</option>
                    <option value="bullets">Bullet List</option>
                    <option value="keyValue">Key-Value Rows</option>
                    <option value="text">Free Text</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleAddSection}
                  className="w-full py-1.5 rounded-md bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
                >
                  Create Section
                </button>
              </div>
            )}

            <div className="space-y-2">
              {store.sections.map((sec, idx) => {
                const isExpanded = expandedSectionId === sec.id;
                const isDragOver =
                  dragOverSecId === sec.id && draggedSecId !== sec.id;
                return (
                  <div
                    key={sec.id}
                    draggable
                    onDragStart={() => setDraggedSecId(sec.id)}
                    onDragEnd={() => {
                      setDraggedSecId(null);
                      setDragOverSecId(null);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverSecId(sec.id);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedSecId && draggedSecId !== sec.id) {
                        store.reorderSections(draggedSecId, sec.id);
                      }
                      setDraggedSecId(null);
                      setDragOverSecId(null);
                    }}
                    className={`rounded-lg border bg-[#0B1020]/70 overflow-hidden transition-all ${
                      isDragOver
                        ? 'border-violet-400 ring-1 ring-violet-500/50'
                        : 'border-[#1E293B]'
                    } ${!sec.visible ? 'opacity-65' : ''}`}
                  >
                    <div className="px-2 py-2 flex items-center gap-1">
                      <span
                        className="cursor-grab active:cursor-grabbing text-slate-600 hover:text-slate-300 shrink-0"
                        title="Drag to reorder"
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSectionId(isExpanded ? null : sec.id)
                        }
                        className="flex-1 min-w-0 text-left flex items-center gap-1"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        {editingTitleId === sec.id ? (
                          <input
                            autoFocus
                            className="bg-[#090D16] border border-violet-500 rounded px-1.5 py-0.5 text-xs text-white w-full focus:outline-none"
                            value={sec.title}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              store.renameSection(sec.id, e.target.value)
                            }
                            onBlur={() => setEditingTitleId(null)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === 'Escape') {
                                setEditingTitleId(null);
                              }
                            }}
                          />
                        ) : (
                          <span
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              setEditingTitleId(sec.id);
                            }}
                            title="Double-click to rename"
                            className="text-xs font-semibold text-slate-100 truncate"
                          >
                            {sec.title}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => store.moveSectionOrder(sec.id, 'up')}
                        className="p-0.5 text-slate-500 hover:text-slate-200 disabled:opacity-25"
                        title="Move up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === store.sections.length - 1}
                        onClick={() => store.moveSectionOrder(sec.id, 'down')}
                        className="p-0.5 text-slate-500 hover:text-slate-200 disabled:opacity-25"
                        title="Move down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => store.toggleSectionVisibility(sec.id)}
                        className="p-0.5 text-slate-400 hover:text-white"
                        title={sec.visible ? 'Hide section' : 'Show section'}
                      >
                        {sec.visible ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteSection(sec.id)}
                        className="p-0.5 text-slate-500 hover:text-rose-400"
                        title="Delete section"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="px-3 pb-3 pt-2 border-t border-[#1E293B]">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <input
                            className={`${inputCls} py-1 font-medium`}
                            value={sec.title}
                            onChange={(e) =>
                              store.renameSection(sec.id, e.target.value)
                            }
                            placeholder="Section heading"
                          />
                          <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-[#1E293B]">
                            {SECTION_TYPE_LABELS[sec.type]}
                          </span>
                        </div>
                        {renderSectionEditor(sec)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- TAB: TEMPLATE (Font Size 90%–160% + Spacing Sliders) ---------------- */
  if (activeTab === 'template') {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-3 border-b border-[#1E293B] shrink-0">
          <h2 className="text-sm font-semibold text-white">
            Customize Template
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Clean font & spacing controls — auto-paginated to A4.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">


          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-medium text-slate-400">
                Resume Font
              </span>
              <span className="text-[10px] text-violet-400">
                {RESUME_FONTS.find((f) => f.id === store.settings.fontFamily)
                  ?.category === 'sans'
                  ? 'Sans-Serif'
                  : 'Serif'}
              </span>
            </div>
            <select
              value={store.settings.fontFamily}
              onChange={(e) =>
                store.updateSettings({
                  fontFamily: e.target.value as ResumeFontId,
                })
              }
              aria-label="Resume font family"
              className="w-full bg-[#090D16] border border-[#1E293B] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-violet-500 transition-colors"
              style={{
                fontFamily: resolveResumeFontStack(store.settings.fontFamily),
              }}
            >
              <optgroup label="Serif">
                {RESUME_FONTS.filter((f) => f.category === 'serif').map(
                  (font) => (
                    <option key={font.id} value={font.id}>
                      {font.label}
                    </option>
                  )
                )}
              </optgroup>
              <optgroup label="Sans-Serif">
                {RESUME_FONTS.filter((f) => f.category === 'sans').map(
                  (font) => (
                    <option key={font.id} value={font.id}>
                      {font.label}
                    </option>
                  )
                )}
              </optgroup>
            </select>
            <p
              className="mt-1.5 text-[11px] text-slate-400 px-2.5 py-1.5 rounded-md bg-[#090D16] border border-[#1E293B] truncate"
              style={{
                fontFamily: resolveResumeFontStack(store.settings.fontFamily),
              }}
            >
              Preview: National Institute of Technology Durgapur — 9.12 CGPA
            </p>
          </div>

          <div className="rounded-xl border border-[#1E293B] bg-[#0B1020] p-3.5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Font & Spacing
              </span>
              <button
                type="button"
                onClick={store.resetTemplateDefaults}
                className="inline-flex items-center gap-1 text-[10.5px] font-medium text-violet-400 hover:text-violet-300 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Defaults
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-slate-300">
                  Font Size
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {Math.round(store.settings.fontSizeScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.9}
                max={1.6}
                step={0.01}
                value={store.settings.fontSizeScale}
                onChange={(e) =>
                  store.updateSettings({
                    fontSizeScale: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-violet-500"
              />
              <div className="flex justify-between text-[9.5px] text-slate-500 font-mono mt-0.5">
                <span>90%</span>
                <span>115%</span>
                <span>160%</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-slate-300">
                  Line Spacing
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {store.settings.lineSpacing.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={1.15}
                max={1.65}
                step={0.02}
                value={store.settings.lineSpacing}
                onChange={(e) =>
                  store.updateSettings({
                    lineSpacing: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-violet-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-slate-300">
                  Section Spacing
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {store.settings.sectionSpacing}px
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={28}
                step={1}
                value={store.settings.sectionSpacing}
                onChange={(e) =>
                  store.updateSettings({
                    sectionSpacing: parseInt(e.target.value, 10),
                  })
                }
                className="w-full accent-violet-500"
              />
            </div>
          </div>

          <div className="rounded-lg border border-violet-500/30 bg-violet-600/10 p-3 space-y-1.5">
            <div className="text-xs font-semibold text-violet-200">
              ❖ Per-Line Bullets, Bold & Inline Links
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Select any text while editing and press{' '}
              <kbd className="font-mono text-[10px] bg-slate-900 px-1 rounded">
                Ctrl+K
              </kbd>{' '}
              (or{' '}
              <kbd className="font-mono text-[10px] bg-slate-900 px-1 rounded">
                Cmd+K
              </kbd>
              ) to attach a clickable link, or{' '}
              <kbd className="font-mono text-[10px] bg-slate-900 px-1 rounded">
                Ctrl+B
              </kbd>{' '}
              for inline bold. Click any bullet glyph to change that line
              independently.
            </p>
          </div>

          <div className="pt-2 border-t border-[#1E293B]">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full py-2 rounded-lg border border-[#1E293B] hover:border-rose-500/50 text-xs font-medium text-slate-300 hover:text-rose-300 flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to Sample NIT DGP Data
              </button>
            ) : (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 space-y-2">
                <p className="text-[11px] text-rose-200">
                  Overwrite your local edits with the default sample CV?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      store.resetToSample();
                      setConfirmReset(false);
                    }}
                    className="flex-1 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 py-1.5 rounded border border-[#334155] text-xs text-slate-200 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- TAB: PAGES ---------------- */
  if (activeTab === 'pages') {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-3 border-b border-[#1E293B] shrink-0 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Pages</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {renderedPageCount} A4{' '}
              {renderedPageCount === 1 ? 'sheet' : 'sheets'} • Auto-paginated
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const p = store.addPage();
              onJumpToPage(p);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-2.5">
          <div className="rounded-lg border border-violet-500/30 bg-violet-600/10 p-3 text-[11px] text-slate-300 leading-relaxed">
            Content automatically spills onto Page N+1 whenever a sheet fills
            up — keeping a reserved 28mm footer band clear on every page.
          </div>

          {Array.from({ length: renderedPageCount }, (_, i) => {
            const pageNum = i + 1;
            return (
              <div
                key={pageNum}
                className="rounded-lg border border-[#1E293B] bg-[#0B1020] p-3 flex items-center justify-between"
              >
                <button
                  type="button"
                  onClick={() => onJumpToPage(pageNum)}
                  className="text-xs font-semibold text-white hover:text-violet-300 transition-colors"
                >
                  Page {pageNum}
                  {pageNum === 1 && (
                    <span className="ml-2 text-[10px] font-normal px-1.5 py-0.5 rounded bg-violet-600/20 text-violet-300 border border-violet-500/30">
                      Header + Education
                    </span>
                  )}
                </button>
                {store.totalPages > 1 && pageNum === store.totalPages && (
                  <button
                    type="button"
                    onClick={() => store.deletePage(pageNum)}
                    className="text-slate-500 hover:text-rose-400 p-1"
                    title="Remove extra blank page slot"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* ---------------- TAB: ACCOUNT ---------------- */
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[#1E293B] shrink-0">
        <h2 className="text-sm font-semibold text-white">Account & Sync</h2>
        <p className="text-[11px] text-slate-400 mt-0.5">
          {user ? 'Cloud Auto-Save Connected' : 'Local Draft Mode'}
        </p>
      </div>
      <div className="p-4 space-y-4">
        {user ? (
          <div className="rounded-xl border border-[#1E293B] bg-[#0B1020] p-4 space-y-4">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account avatar'}
                  className="w-11 h-11 rounded-full border border-[#334155] object-cover shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-sm font-bold text-violet-200 shrink-0">
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-white truncate">
                  {user.displayName || 'Student Account'}
                </h3>
                <p className="text-[11px] text-slate-400 truncate">
                  {user.email}
                </p>
              </div>
            </div>

            {store.activeResumeId ? (
              <div className="rounded-lg bg-[#090D16] border border-[#1E293B] p-2.5 space-y-1">
                <span className="block text-[10px] text-slate-500 uppercase tracking-wider">
                  Active Cloud Resume
                </span>
                <input
                  value={store.activeResumeTitle}
                  onChange={(e) =>
                    store.setSyncMeta({ activeResumeTitle: e.target.value })
                  }
                  className={`${inputCls} py-1 font-medium`}
                  aria-label="Active resume title"
                />
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 leading-relaxed">
                You are currently editing a local browser draft. Open the
                dashboard to import or select a cloud-synced resume.
              </p>
            )}

            <div className="space-y-2">
              <Link
                to="/dashboard"
                className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Open My Resumes Dashboard
              </Link>
              {isVerifiedUser(user) && isAdmin && (
                <Link
                  to="/admin"
                  className="w-full py-2 rounded-lg border border-violet-500/40 bg-violet-600/10 hover:bg-violet-600/20 text-xs font-semibold text-violet-200 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-violet-300" />
                  Admin
                </Link>
              )}
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => void triggerInstall()}
                  className="w-full py-2 rounded-lg border border-[#334155] bg-[#090D16] hover:border-violet-500/60 text-xs font-medium text-slate-200 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-violet-400" />
                  Install App
                </button>
              )}
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="w-full py-2 rounded-lg border border-[#334155] bg-[#090D16] hover:border-violet-500/60 text-xs font-medium text-slate-200 hover:text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-violet-400" />
                Report a Bug / Feedback
              </button>
              <button
                type="button"
                onClick={() => {
                  void logout();
                }}
                className="w-full py-2 rounded-lg border border-[#334155] hover:border-rose-500/50 text-xs font-medium text-slate-300 hover:text-rose-300 flex items-center justify-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Log Out
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[#1E293B] bg-[#0B1020] p-4 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-violet-600/15 border border-violet-500/30 flex items-center justify-center mx-auto">
              <CloudOff className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-white">
                Sign in to sync across devices
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                Your current draft is auto-saved locally in this browser. Sign
                in with Google to back up multiple resumes to the cloud and
                export PDFs.
              </p>
            </div>
            <Link
              to="/login?redirect=/builder"
              className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <Cloud className="w-3.5 h-3.5" />
              Continue with Google
            </Link>
            {!isInstalled && (
              <button
                type="button"
                onClick={() => void triggerInstall()}
                className="w-full py-2 rounded-lg border border-[#334155] bg-[#090D16] hover:border-violet-500/60 text-xs font-medium text-slate-200 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-violet-400" />
                Install App
              </button>
            )}
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="w-full py-2 rounded-lg border border-[#334155] bg-[#090D16] hover:border-violet-500/60 text-xs font-medium text-slate-200 hover:text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-violet-400" />
              Report a Bug / Feedback
            </button>
          </div>
        )}
      </div>

      <PwaInstallGuideModal
        open={guideOpen}
        isIosSafari={isIosSafari}
        onClose={closeGuide}
      />

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />
    </div>
  );
};
