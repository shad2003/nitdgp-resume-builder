import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { PhotoTransform } from '../../types/resume';

interface PhotoAdjusterModalProps {
  open: boolean;
  photoDataUrl: string;
  transform: PhotoTransform;
  onChange: (patch: Partial<PhotoTransform>) => void;
  onReset: () => void;
  onClose: () => void;
}

export const PhotoAdjusterModal: React.FC<PhotoAdjusterModalProps> = ({
  open,
  photoDataUrl,
  transform,
  onChange,
  onReset,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-xl bg-[#0F172A] border border-[#334155] shadow-2xl p-4 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Adjust Photo</h3>
            <p className="text-[11px] text-slate-400">
              Zoom and pan inside the passport frame.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition-colors"
            aria-label="Close photo adjuster"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live passport-size preview */}
        <div className="flex justify-center">
          <div className="w-[104px] h-[126px] border border-black bg-white overflow-hidden shadow-inner">
            <img
              src={photoDataUrl}
              alt="Passport framing preview"
              className="w-full h-full object-cover select-none pointer-events-none"
              style={{
                transform: `translate(${transform.offsetX * 0.4}%, ${
                  transform.offsetY * 0.4
                }%) scale(${transform.zoom})`,
                transformOrigin: 'center center',
              }}
            />
          </div>
        </div>

        {/* Zoom & Pan Sliders */}
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-slate-300 font-medium">Zoom</span>
              <span className="font-mono text-slate-400">
                {transform.zoom.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={2.5}
              step={0.05}
              value={transform.zoom}
              onChange={(e) =>
                onChange({ zoom: parseFloat(e.target.value) })
              }
              className="w-full accent-violet-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-slate-300 font-medium">Horizontal Pan</span>
              <span className="font-mono text-slate-400">
                {transform.offsetX}%
              </span>
            </div>
            <input
              type="range"
              min={-100}
              max={100}
              step={2}
              value={transform.offsetX}
              onChange={(e) =>
                onChange({ offsetX: parseInt(e.target.value, 10) })
              }
              className="w-full accent-violet-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-slate-300 font-medium">Vertical Pan</span>
              <span className="font-mono text-slate-400">
                {transform.offsetY}%
              </span>
            </div>
            <input
              type="range"
              min={-100}
              max={100}
              step={2}
              value={transform.offsetY}
              onChange={(e) =>
                onChange({ offsetY: parseInt(e.target.value, 10) })
              }
              className="w-full accent-violet-500"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#334155] text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
