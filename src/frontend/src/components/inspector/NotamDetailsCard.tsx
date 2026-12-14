import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { copyNotamJson, copyNotamRaw, downloadNotamCsv } from '../../services/export-service';
import type { NotamItem } from '../../types/notam';

interface NotamDetailsCardProps {
  notam: NotamItem;
  currentIndex: number;
  stackTotal: number;
  onStep: (delta: number) => void;
  onClose: () => void;
}

export function NotamDetailsCard({
  notam,
  currentIndex,
  stackTotal,
  onStep,
  onClose,
}: NotamDetailsCardProps) {
  const [feedback, setFeedback] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setFeedback('');
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [notam]);

  const showTempFeedback = (message: string) => {
    setFeedback(message);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setFeedback(''), 2200);
  };

  const handleCopyRaw = async () => {
    const ok = await copyNotamRaw(notam);
    showTempFeedback(ok ? 'Raw NOTAM copied to clipboard!' : 'Clipboard permission denied.');
  };

  const handleCopyJson = async () => {
    const ok = await copyNotamJson(notam);
    showTempFeedback(ok ? 'JSON copied to clipboard!' : 'Clipboard permission denied.');
  };

  const explicitCoords = notam.coordinates.filter((c) => !c.isGenerated);

  return (
    <aside
      id="selection-details"
      className="fixed bottom-8 left-8 z-20 max-h-[calc(100vh-80px)] w-[min(460px,calc(100vw-64px))] overflow-y-auto rounded-xl border border-white/12 bg-glass-panel/85 p-5 shadow-2xl backdrop-blur-md"
    >
      <button
        type="button"
        onClick={onClose}
        title="Close details"
        className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-ink-muted transition hover:bg-white/10 hover:text-alert-coral"
      >
        <X className="h-4 w-4" />
      </button>

      {stackTotal > 1 && (
        <nav className="mb-3 flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-3 py-1.5">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => onStep(-1)}
            aria-label="Previous NOTAM"
            className="cursor-pointer p-1 text-radar-cyan disabled:cursor-default disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono text-xs font-semibold">
            {currentIndex + 1} of {stackTotal}
          </span>
          <button
            type="button"
            disabled={currentIndex === stackTotal - 1}
            onClick={() => onStep(1)}
            aria-label="Next NOTAM"
            className="cursor-pointer p-1 text-radar-cyan disabled:cursor-default disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}

      <div className="mb-3 space-y-1.5 pr-7">
        {notam.notamId && (
          <span className="inline-block rounded-md border border-radar-cyan/50 bg-radar-cyan/15 px-2 py-0.5 font-mono text-xs font-bold text-radar-cyan">
            {notam.notamId}
          </span>
        )}
        <h3 className="text-sm font-bold text-radar-cyan">
          TYPE: {notam.geometryType}
          {notam.radius ? ` (${notam.radius}NM RADIUS)` : ''}
          {notam.navaids.length > 0 ? ` | Navaids: ${notam.navaids.join(', ')}` : ''}
        </h3>
        <p className="text-xs text-ink-primary">
          Coordinates:{' '}
          {explicitCoords.length > 0
            ? explicitCoords.map((c) => `${c.lat.toFixed(4)}, ${c.lon.toFixed(4)}`).join(' | ')
            : 'NOT DEFINED (Route/Navaid)'}
        </p>
        <p className="text-xs text-ink-primary">Altitude: {notam.altitudes.join(' / ') || 'N/A'}</p>
        <p className="text-xs text-ink-primary">
          Dates: {notam.dates.join(' TO ') || 'N/A'}
          {notam.description || ''}
        </p>

        <div className="mt-3 rounded-lg border border-white/10 bg-raw-terminal/80 p-3">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Full NOTAM Text
          </span>
          <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-ink-primary">
            {notam.fullRaw || notam.raw || 'N/A'}
          </pre>
        </div>
      </div>

      <div className="min-h-4 text-xs text-signal-green" aria-live="polite">
        {feedback}
      </div>

      <footer className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={handleCopyRaw}
          className="flex-1 cursor-pointer rounded-lg border border-white/12 bg-white/8 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-ink-primary transition hover:bg-white/15"
        >
          Copy NOTAM
        </button>
        <button
          type="button"
          onClick={handleCopyJson}
          className="flex-1 cursor-pointer rounded-lg border border-white/12 bg-white/8 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-ink-primary transition hover:bg-white/15"
        >
          Copy JSON
        </button>
        <button
          type="button"
          onClick={() => downloadNotamCsv(notam)}
          className="flex-1 cursor-pointer rounded-lg bg-radar-cyan px-2 py-2 text-xs font-bold uppercase tracking-wide text-ink-on-accent transition hover:opacity-90"
        >
          Download CSV
        </button>
      </footer>
    </aside>
  );
}
