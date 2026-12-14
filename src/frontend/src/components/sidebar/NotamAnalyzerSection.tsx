interface NotamAnalyzerSectionProps {
  value: string;
  onChange: (next: string) => void;
  onAnalyze: (rawText: string) => void;
  onClearAll: () => void;
}

export function NotamAnalyzerSection({
  value,
  onChange,
  onAnalyze,
  onClearAll,
}: NotamAnalyzerSectionProps) {
  const handleReset = () => {
    onChange('');
    onClearAll();
  };

  return (
    <section className="space-y-3">
      <textarea
        id="notam-input"
        rows={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste NOTAM text here... (Example: !PNM 07/580 ZMP OBST...)"
        className="w-full resize-y rounded-xl border border-white/12 bg-raw-terminal/75 p-3 font-mono text-xs leading-relaxed text-ink-primary outline-none transition focus:border-radar-cyan"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onAnalyze(value)}
          className="flex-1 cursor-pointer rounded-xl bg-radar-cyan px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-ink-on-accent transition hover:opacity-90"
        >
          Analyze &amp; Plot
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="cursor-pointer rounded-xl border border-alert-coral/40 bg-alert-coral/10 px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-alert-coral transition hover:bg-alert-coral/20"
        >
          Reset
        </button>
      </div>
    </section>
  );
}
