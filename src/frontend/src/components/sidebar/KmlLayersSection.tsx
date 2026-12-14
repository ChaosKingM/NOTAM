import type { ChangeEvent } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { KmlLayerEntry } from '../../types/kml';
import type { KmlStatusState } from '../../hooks/useSkyjosMap';
import { EyeOffFilledIcon, EyeOutlineIcon, FitBoundsIcon } from '../icons/KmlActionIcons';

interface KmlLayersSectionProps {
  layers: KmlLayerEntry[];
  status: KmlStatusState | null;
  onUpload: (files: File[]) => void;
  onToggleVisibility: (id: string) => void;
  onFocusLayer: (id: string) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export function KmlLayersSection({
  layers,
  status,
  onUpload,
  onToggleVisibility,
  onFocusLayer,
  onRemove,
  onClearAll,
}: KmlLayersSectionProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const files = Array.from(input.files || []);
    input.value = '';
    if (files.length > 0) onUpload(files);
  };

  return (
    <section className="space-y-3">
      <label
        htmlFor="kml-file-input"
        className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-radar-cyan/45 bg-radar-cyan/8 p-3.5 text-center transition hover:border-radar-cyan hover:bg-radar-cyan/15"
      >
        <span className="text-xs font-semibold text-radar-cyan">+ Add KML / KMZ Files</span>
        <small className="text-[11px] text-ink-muted">Read-only · Stack multiple layers</small>
      </label>
      <input
        id="kml-file-input"
        type="file"
        multiple
        accept=".kml,.kmz"
        onChange={handleChange}
        className="sr-only"
      />

      {status && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-xl border px-3 py-2 text-xs ${
            status.tone === 'error'
              ? 'border-alert-coral/45 bg-alert-coral/15 text-alert-coral'
              : status.tone === 'warning'
                ? 'border-caution-gold/40 bg-caution-gold/10 text-caution-gold'
                : 'border-radar-cyan/35 bg-radar-cyan/10 text-radar-cyan'
          }`}
        >
          {status.message}
        </div>
      )}

      {layers.length > 0 && (
        <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-0.5">
          {layers.map((layer) => {
            const isHidden = !layer.visible;
            const hasBounds = layer.bbox !== null;

            return (
              <li
                key={layer.id}
                className={`flex items-start gap-2 rounded-xl border px-2.5 py-2 transition ${
                  isHidden
                    ? 'border-white/6 bg-white/[0.025] opacity-65'
                    : 'border-white/10 bg-white/5'
                }`}
              >
                <span
                  className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full border border-white/40 transition-opacity ${
                    isHidden ? 'opacity-35' : 'opacity-100'
                  }`}
                  style={{ backgroundColor: layer.color }}
                />

                <div className="min-w-0 flex-1">
                  <div
                    className={`truncate text-xs font-semibold transition ${
                      isHidden
                        ? 'text-ink-muted line-through decoration-white/25'
                        : 'text-ink-primary'
                    }`}
                    title={layer.fileName}
                  >
                    {layer.fileName}
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    {layer.featureCount} feature{layer.featureCount === 1 ? '' : 's'}
                    {isHidden ? ' · Hidden' : ''}
                  </div>
                  {layer.warning && (
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-caution-gold">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      <span>{layer.warning}</span>
                    </div>
                  )}
                </div>

                {/* Per-layer Vector Action Controls: Visibility (Eye), Fit-to-Bounds, Remove */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleVisibility(layer.id)}
                    title={isHidden ? 'Show layer' : 'Hide layer'}
                    aria-label={`${isHidden ? 'Show' : 'Hide'} ${layer.fileName}`}
                    aria-pressed={isHidden}
                    className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition ${
                      isHidden
                        ? 'border-white/10 bg-white/8 text-ink-muted hover:border-white/25 hover:text-ink-primary'
                        : 'border-white/10 bg-white/5 text-ink-primary hover:border-radar-cyan/45 hover:bg-radar-cyan/15 hover:text-radar-cyan'
                    }`}
                  >
                    {isHidden ? (
                      <EyeOffFilledIcon className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOutlineIcon className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!hasBounds}
                    onClick={() => onFocusLayer(layer.id)}
                    title={hasBounds ? 'Fit map to layer bounds' : 'No bounds available'}
                    aria-label={`Fit bounds to ${layer.fileName}`}
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-radar-cyan transition hover:border-radar-cyan/50 hover:bg-radar-cyan/18 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/10 disabled:hover:bg-white/5"
                  >
                    <FitBoundsIcon className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemove(layer.id)}
                    title="Remove layer"
                    aria-label={`Remove ${layer.fileName}`}
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-ink-muted transition hover:border-alert-coral/50 hover:bg-alert-coral/20 hover:text-alert-coral"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {layers.length > 0 && (
        <button
          type="button"
          onClick={onClearAll}
          className="w-full cursor-pointer rounded-xl border border-alert-coral/40 bg-alert-coral/10 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-alert-coral transition hover:bg-alert-coral/20"
        >
          Clear All KML
        </button>
      )}
    </section>
  );
}
