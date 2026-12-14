import type { KeyboardEvent } from 'react';
import { Radar, X } from 'lucide-react';

interface NotamAnalyzerSectionProps {
  value: string;
  shownCount: number;
  totalCount: number;
  onChange: (next: string) => void;
  onAnalyze: (rawText: string) => void;
  onClearAll: () => void;
}

export function NotamAnalyzerSection({
  value,
  shownCount,
  totalCount,
  onChange,
  onAnalyze,
  onClearAll,
}: NotamAnalyzerSectionProps) {
  const hasInput = value.trim().length > 0;
  const canReset = hasInput || totalCount > 0;

  const handleReset = () => {
    onChange('');
    onClearAll();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && hasInput) {
      event.preventDefault();
      onAnalyze(value);
    }
  };

  return (
    <section className="space-y-3">
      <textarea
        id="notam-input"
        rows={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Paste NOTAM text here...&#10;Example: !PNM 07/580 ZMP OBST WIND TURBINE 5NM RADIUS OF 442334N0984821W 2381FT (590FT AGL)"
        className="w-full resize-y rounded-xl border border-white/12 bg-raw-terminal/85 p-3 font-mono text-xs leading-relaxed text-ink-primary placeholder:text-ink-muted/60 outline-none transition focus:border-radar-cyan"
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!hasInput}
          onClick={() => onAnalyze(value)}
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-radar-cyan px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-ink-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Radar className="h-3.5 w-3.5 shrink-0" />
          <span>Analyze &amp; Plot</span>
        </button>

        <button
          type="button"
          disabled={!canReset}
          onClick={handleReset}
          title="Clear text and remove plotted NOTAMs"
          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-alert-coral/35 bg-alert-coral/10 px-3 py-2.5 text-xs font-semibold text-alert-coral transition hover:bg-alert-coral/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <X className="h-3.5 w-3.5 shrink-0" />
          <span>Reset</span>
        </button>
      </div>

      <div className="flex items-center justify-between text-[11px] text-ink-muted">
        <span className="font-mono text-[10px] opacity-80">Ctrl+Enter to plot</span>
        {totalCount > 0 && (
          <span className="font-mono text-radar-cyan">
            {shownCount === totalCount
              ? `${totalCount} plotted`
              : `${shownCount} / ${totalCount} shown`}
          </span>
        )}
      </div>
    </section>
  );
}
