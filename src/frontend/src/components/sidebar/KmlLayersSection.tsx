import type { ChangeEvent } from 'react';
import { ChevronDown, X } from 'lucide-react';
import type { KmlLayerEntry } from '../../types/kml';
import type { KmlStatusState } from '../../hooks/useSkyjosMap';

interface KmlLayersSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  layers: KmlLayerEntry[];
  status: KmlStatusState | null;
  onUpload: (files: File[]) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export function KmlLayersSection({
  isOpen,
  onToggle,
  layers,
  status,
  onUpload,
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
    <section className="space-y-2.5">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between rounded-lg px-1 py-1 text-left transition hover:text-white"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          KML / KMZ Layers
        </h2>
        <ChevronDown
          className={`h-4 w-4 text-ink-muted transition-transform ${
            isOpen ? 'rotate-0' : '-rotate-90'
          }`}
        />
      </button>

      {isOpen && (
        <div className="space-y-2.5">
          <label
            htmlFor="kml-file-input"
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-radar-cyan/45 bg-radar-cyan/5 p-3 text-center transition hover:border-radar-cyan hover:bg-radar-cyan/15"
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
              className={`rounded-lg border px-2.5 py-2 text-xs ${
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
            <ul className="max-h-52 space-y-1.5 overflow-y-auto">
              {layers.map((layer) => (
                <li
                  key={layer.id}
                  className="flex items-start gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2"
                >
                  <span
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
                    style={{ backgroundColor: layer.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-ink-primary">
                      {layer.fileName}
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      {layer.featureCount} feature{layer.featureCount === 1 ? '' : 's'}
                    </div>
                    {layer.warning && (
                      <div className="mt-1 text-[11px] text-caution-gold">⚠ {layer.warning}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(layer.id)}
                    aria-label={`Remove ${layer.fileName}`}
                    className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-ink-muted transition hover:border-alert-coral/50 hover:bg-alert-coral/20 hover:text-alert-coral"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {layers.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="w-full cursor-pointer rounded-lg border border-alert-coral/40 bg-alert-coral/10 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-alert-coral transition hover:bg-alert-coral/20"
            >
              Clear All KML
            </button>
          )}
        </div>
      )}
    </section>
  );
}
