import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface QuickMarkSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  onFlyTo: (lat: string, lon: string) => void;
}

export function QuickMarkSection({ isOpen, onToggle, onFlyTo }: QuickMarkSectionProps) {
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');

  return (
    <section className="space-y-2.5">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between rounded-lg px-1 py-1 text-left transition hover:text-white"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Quick Mark
        </h2>
        <ChevronDown
          className={`h-4 w-4 text-ink-muted transition-transform ${
            isOpen ? 'rotate-0' : '-rotate-90'
          }`}
        />
      </button>

      {isOpen && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="lat-field" className="mb-1 block text-xs text-ink-muted">
                Lat
              </label>
              <input
                id="lat-field"
                type="text"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="44.2334"
                className="w-full rounded-lg border border-white/12 bg-raw-terminal/70 px-2.5 py-2 font-mono text-xs text-ink-primary outline-none focus:border-radar-cyan"
              />
            </div>
            <div>
              <label htmlFor="lon-field" className="mb-1 block text-xs text-ink-muted">
                Lon
              </label>
              <input
                id="lon-field"
                type="text"
                value={lon}
                onChange={(e) => setLon(e.target.value)}
                placeholder="-98.4821"
                className="w-full rounded-lg border border-white/12 bg-raw-terminal/70 px-2.5 py-2 font-mono text-xs text-ink-primary outline-none focus:border-radar-cyan"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onFlyTo(lat, lon)}
            className="w-full cursor-pointer rounded-lg border border-radar-cyan/45 bg-radar-cyan/15 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-radar-cyan transition hover:bg-radar-cyan/25"
          >
            Fly to Coord
          </button>
        </div>
      )}
    </section>
  );
}
