import { useState } from 'react';

interface NotamAnalyzerSectionProps {
  onAnalyze: (rawText: string) => void;
  onClearAll: () => void;
}

export function NotamAnalyzerSection({ onAnalyze, onClearAll }: NotamAnalyzerSectionProps) {
  const [notamInput, setNotamInput] = useState('');

  const handleReset = () => {
    setNotamInput('');
    onClearAll();
  };

  return (
    <section className="space-y-2.5">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
        NOTAM Analyzer
      </h2>
      <textarea
        id="notam-input"
        rows={5}
        value={notamInput}
        onChange={(e) => setNotamInput(e.target.value)}
        placeholder="Paste NOTAM text here... (Example: !PNM 07/580 ZMP OBST...)"
        className="w-full rounded-lg border border-white/12 bg-raw-terminal/70 p-2.5 font-mono text-xs text-ink-primary outline-none transition focus:border-radar-cyan"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onAnalyze(notamInput)}
          className="flex-1 cursor-pointer rounded-lg bg-radar-cyan px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-ink-on-accent transition hover:opacity-90"
        >
          Analyze &amp; Plot
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="cursor-pointer rounded-lg border border-alert-coral/40 bg-alert-coral/10 px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-alert-coral transition hover:bg-alert-coral/20"
        >
          Reset
        </button>
      </div>
    </section>
  );
}
