interface QuickMarkSectionProps {
  lat: string;
  lon: string;
  onLatChange: (next: string) => void;
  onLonChange: (next: string) => void;
  onFlyTo: (lat: string, lon: string) => void;
}

export function QuickMarkSection({
  lat,
  lon,
  onLatChange,
  onLonChange,
  onFlyTo,
}: QuickMarkSectionProps) {
  return (
    <section className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="lat-field" className="mb-1 block text-xs text-ink-muted">
            Lat
          </label>
          <input
            id="lat-field"
            type="text"
            value={lat}
            onChange={(e) => onLatChange(e.target.value)}
            placeholder="44.2334"
            className="w-full rounded-xl border border-white/12 bg-raw-terminal/75 px-2.5 py-2 font-mono text-xs text-ink-primary outline-none focus:border-radar-cyan"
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
            onChange={(e) => onLonChange(e.target.value)}
            placeholder="-98.4821"
            className="w-full rounded-xl border border-white/12 bg-raw-terminal/75 px-2.5 py-2 font-mono text-xs text-ink-primary outline-none focus:border-radar-cyan"
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => onFlyTo(lat, lon)}
        className="w-full cursor-pointer rounded-xl border border-radar-cyan/45 bg-radar-cyan/15 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-radar-cyan transition hover:bg-radar-cyan/25"
      >
        Fly to Coord
      </button>
    </section>
  );
}
