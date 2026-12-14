import type { FormEvent } from 'react';
import { ArrowUpRight, Crosshair, X } from 'lucide-react';
import type { QuickMarkEntry } from '../../hooks/useSkyjosMap';

interface QuickMarkSectionProps {
  lat: string;
  lon: string;
  marks: QuickMarkEntry[];
  error: string | null;
  onLatChange: (next: string) => void;
  onLonChange: (next: string) => void;
  onFlyTo: (lat: string, lon: string) => boolean;
  onFocusMark: (id: string) => void;
  onRemoveMark: (id: string) => void;
  onClearMarks: () => void;
}

export function QuickMarkSection({
  lat,
  lon,
  marks,
  error,
  onLatChange,
  onLonChange,
  onFlyTo,
  onFocusMark,
  onRemoveMark,
  onClearMarks,
}: QuickMarkSectionProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onFlyTo(lat, lon);
  };

  return (
    <section className="space-y-3">
      <p className="text-[11px] leading-relaxed text-ink-muted">
        Jump directly to decimal degrees or aeronautical DMS coordinates.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="lat-field" className="mb-1 block text-[11px] text-ink-muted">
              Lat
            </label>
            <input
              id="lat-field"
              type="text"
              value={lat}
              onChange={(e) => onLatChange(e.target.value)}
              placeholder="44.2334"
              className="w-full rounded-xl border border-white/12 bg-raw-terminal/75 px-2.5 py-2 font-mono text-xs text-ink-primary placeholder:text-ink-muted/50 outline-none transition focus:border-radar-cyan"
            />
          </div>
          <div>
            <label htmlFor="lon-field" className="mb-1 block text-[11px] text-ink-muted">
              Lon
            </label>
            <input
              id="lon-field"
              type="text"
              value={lon}
              onChange={(e) => onLonChange(e.target.value)}
              placeholder="-98.4821"
              className="w-full rounded-xl border border-white/12 bg-raw-terminal/75 px-2.5 py-2 font-mono text-xs text-ink-primary placeholder:text-ink-muted/50 outline-none transition focus:border-radar-cyan"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-alert-coral/40 bg-alert-coral/12 px-3 py-2 text-[11px] leading-snug text-alert-coral"
          >
            {error}
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-radar-cyan/45 bg-radar-cyan/15 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-radar-cyan transition hover:bg-radar-cyan/25"
          >
            <span>Fly to Coord</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
          </button>

          <button
            type="button"
            disabled={marks.length === 0}
            onClick={onClearMarks}
            title="Remove all Quick Marks from map"
            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-alert-coral/35 bg-alert-coral/10 px-3 py-2.5 text-xs font-semibold text-alert-coral transition hover:bg-alert-coral/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="h-3.5 w-3.5 shrink-0" />
            <span>Clear</span>
          </button>
        </div>
      </form>

      {marks.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Active Marks ({marks.length})
          </div>
          <ul className="max-h-44 space-y-1.5 overflow-y-auto pr-0.5">
            {marks.map((mark) => (
              <li
                key={mark.id}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-[#ff5722] shadow-[0_0_6px_rgba(255,87,34,0.65)]"
                />
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink-primary">
                  {mark.label}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onFocusMark(mark.id)}
                    title="Fly to mark"
                    aria-label={`Fly to mark ${mark.label}`}
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-radar-cyan transition hover:border-radar-cyan/50 hover:bg-radar-cyan/18"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveMark(mark.id)}
                    title="Remove mark"
                    aria-label={`Remove mark ${mark.label}`}
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-ink-muted transition hover:border-alert-coral/50 hover:bg-alert-coral/20 hover:text-alert-coral"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
