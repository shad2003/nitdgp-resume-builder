import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  FileUp,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { extractResumeText } from '../lib/extractResumeText';
import {
  mapParsedResumeToDocument,
  ParsedResumePayload,
} from '../lib/resumeImportMapper';
import { ResumeDocument } from '../types/resume';

export type ImportProgressStage =
  | 'idle'
  | 'extracting'
  | 'mapping'
  | 'opening';

const STAGE_LABEL: Record<Exclude<ImportProgressStage, 'idle'>, string> = {
  extracting: 'Extracting text...',
  mapping: 'Mapping sections...',
  opening: 'Opening editor...',
};

interface UploadResumeDropzoneProps {
  onParsed: (result: { title: string; doc: ResumeDocument }) => Promise<void> | void;
  onCancelOrBlank?: () => void;
  compact?: boolean;
  initialFile?: File | null;
  onInitialFileConsumed?: () => void;
}

export const UploadResumeDropzone: React.FC<UploadResumeDropzoneProps> = ({
  onParsed,
  onCancelOrBlank,
  compact = false,
  initialFile = null,
  onInitialFileConsumed,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const cancelledRef = useRef(false);
  const consumedInitialRef = useRef<File | null>(null);

  const [stage, setStage] = useState<ImportProgressStage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const isBusy = stage !== 'idle';

  const handleCancel = () => {
    cancelledRef.current = true;
    abortRef.current?.abort();
    abortRef.current = null;
    setStage('idle');
    setError(null);
    onCancelOrBlank?.();
  };

  const processFile = async (file: File) => {
    cancelledRef.current = false;
    setError(null);
    setStage('extracting');

    try {
      const rawText = await extractResumeText(file);
      if (cancelledRef.current) return;

      setStage('mapping');
      const controller = new AbortController();
      abortRef.current = controller;

      const resp = await fetch('/api/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText }),
        signal: controller.signal,
      });

      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'Resume parser API is only available on Vercel deployment (or local `vercel dev`). Start from a blank template or deploy to test AI auto-fill.'
        );
      }

      const json = (await resp.json()) as {
        data?: ParsedResumePayload;
        error?: string;
      };

      if (!resp.ok || !json.data) {
        throw new Error(
          json.error ||
            'Could not parse your resume right now. Please try again or start from a blank template.'
        );
      }

      if (cancelledRef.current) return;

      setStage('opening');
      const mapped = mapParsedResumeToDocument(json.data);
      await onParsed(mapped);
    } catch (err) {
      if (cancelledRef.current) return;
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to read resume file. Please try again.'
      );
      setStage('idle');
    } finally {
      abortRef.current = null;
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (isBusy) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  // Auto-process a file handed off from `/` after Google Sign-In (once only)
  useEffect(() => {
    if (!initialFile || consumedInitialRef.current === initialFile) return;
    consumedInitialRef.current = initialFile;
    onInitialFileConsumed?.();
    void processFile(initialFile);
  });

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleFileChange}
        className="hidden"
      />

      {isBusy ? (
        <div className="rounded-xl border border-violet-500/40 bg-violet-600/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Loader2 className="w-5 h-5 animate-spin text-violet-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">
                {STAGE_LABEL[stage]}
              </p>
              <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-400">
                <span
                  className={
                    stage === 'extracting' ? 'text-violet-300 font-medium' : ''
                  }
                >
                  Extract
                </span>
                <span>→</span>
                <span
                  className={
                    stage === 'mapping' ? 'text-violet-300 font-medium' : ''
                  }
                >
                  Map
                </span>
                <span>→</span>
                <span
                  className={
                    stage === 'opening' ? 'text-violet-300 font-medium' : ''
                  }
                >
                  Open
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-[#334155] bg-[#0F172A] hover:border-slate-500 text-xs font-medium text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Cancel / Start Blank
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`rounded-xl border border-dashed transition-colors ${
            dragActive
              ? 'border-violet-500 bg-violet-600/10'
              : 'border-[#334155] bg-[#090D16] hover:border-violet-500/60'
          } ${compact ? 'p-3' : 'p-4'}`}
        >
          <div
            className={`flex ${
              compact
                ? 'flex-col items-stretch gap-2.5'
                : 'flex-col sm:flex-row sm:items-center justify-between gap-3'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-violet-600/15 border border-violet-500/30 flex items-center justify-center shrink-0">
                <FileUp className="w-4 h-4 text-violet-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <span>Upload Existing Resume</span>
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-violet-600/15 border border-violet-500/30 text-[9.5px] font-medium text-violet-300">
                    <Sparkles className="w-2.5 h-2.5" />
                    Auto-Fill
                  </span>
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Drop a text-based <strong className="text-slate-300">.pdf</strong>{' '}
                  or <strong className="text-slate-300">.docx</strong> (max 5 MB)
                  to populate your NIT DGP CV.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors shrink-0 cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5" />
              Upload Resume (PDF/DOCX)
            </button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 leading-relaxed"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-rose-300 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
