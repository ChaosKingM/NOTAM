import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { AlertTriangle, Upload, X } from 'lucide-react';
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
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const files = Array.from(input.files || []);
    input.value = '';
    if (files.length > 0) onUpload(files);
  };

  const handleDragEnter = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);

    const files = Array.from(event.dataTransfer.files || []);
    if (files.length > 0) {
      onUpload(files);
    }
  };

  return (
    <Tooltip.Provider delayDuration={150}>
      <section className="space-y-3">
        <label
          htmlFor="kml-file-input"
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed p-3.5 text-center transition ${
            isDragging
              ? 'scale-[1.01] border-radar-cyan bg-radar-cyan/22 shadow-[0_0_20px_rgba(0,190,240,0.22)]'
              : 'border-radar-cyan/45 bg-radar-cyan/8 hover:border-radar-cyan hover:bg-radar-cyan/15'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-radar-cyan">
            <Upload className="h-3.5 w-3.5 shrink-0" />
            {isDragging ? 'Drop KML / KMZ Files Here' : '+ Add or Drop KML / KMZ Files'}
          </span>
          <small className="text-[11px] text-ink-muted">
            {isDragging
              ? 'Release to stack onto map'
              : 'Click or drag & drop · Multiple layers · Up to 50 MB'}
          </small>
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
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 transition ${
                    isHidden
                      ? 'border-white/6 bg-white/[0.025] opacity-65'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full border border-white/40 transition-opacity ${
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
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                      <span>
                        {layer.featureCount} feature{layer.featureCount === 1 ? '' : 's'}
                        {isHidden ? ' · Hidden' : ''}
                      </span>

                      {layer.warning && (
                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>
                            <button
                              type="button"
                              aria-label={`Partial import notice for ${layer.fileName}: ${layer.warning}`}
                              className="inline-flex cursor-help items-center gap-1 rounded-md border border-caution-gold/35 bg-caution-gold/10 px-1.5 py-0.5 text-[10px] font-medium leading-none text-caution-gold transition hover:bg-caution-gold/20"
                            >
                              <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                              <span>Partial</span>
                            </button>
                          </Tooltip.Trigger>
                          <Tooltip.Portal>
                            <Tooltip.Content
                              side="top"
                              sideOffset={6}
                              className="z-50 max-w-[260px] rounded-lg border border-caution-gold/35 bg-cockpit-void/95 px-2.5 py-2 text-[11px] leading-relaxed text-caution-gold shadow-xl backdrop-blur-md"
                            >
                              {layer.warning}
                              <Tooltip.Arrow className="fill-cockpit-void/95" />
                            </Tooltip.Content>
                          </Tooltip.Portal>
                        </Tooltip.Root>
                      )}
                    </div>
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
    </Tooltip.Provider>
  );
}
