import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  copyNotamJson,
  copyNotamRaw,
  downloadNotamCsv,
  downloadNotamGeoJson,
  formatNotamTimestamp,
} from '../../services/export-service';
import type { NotamItem } from '../../types/notam';
import { ExportSplitButton } from './ExportSplitButton';

interface NotamDetailsCardProps {
  notam: NotamItem;
  currentIndex: number;
  stackTotal: number;
  isMobile?: boolean;
  onStep: (delta: number) => void;
  onClose: () => void;
}

export function NotamDetailsCard({
  notam,
  currentIndex,
  stackTotal,
  isMobile = false,
  onStep,
  onClose,
}: NotamDetailsCardProps) {
  const [isRawOpen, setIsRawOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setFeedback(null);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [notam]);

  const showTempFeedback = (text: string, isError = false) => {
    setFeedback({ text, isError });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setFeedback(null), 2200);
  };

  const handleDownloadCsv = () => {
    downloadNotamCsv(notam);
    showTempFeedback('CSV downloaded');
  };

  const handleDownloadGeoJson = () => {
    downloadNotamGeoJson(notam);
    showTempFeedback('GeoJSON exported');
  };

  const handleCopyRaw = async () => {
    const ok = await copyNotamRaw(notam);
    showTempFeedback(ok ? 'Raw NOTAM copied' : 'Clipboard permission denied', !ok);
  };

  const handleCopyJson = async () => {
    const ok = await copyNotamJson(notam);
    showTempFeedback(ok ? 'JSON copied' : 'Clipboard permission denied', !ok);
  };

  const explicitCoords = notam.coordinates.filter((c) => !c.isGenerated);
  const primaryCoord = explicitCoords[0];
  const extraCoordCount = Math.max(0, explicitCoords.length - 1);
  const allCoordsTooltip = explicitCoords
    .map((c) => `${c.lat.toFixed(4)}, ${c.lon.toFixed(4)}`)
    .join(' | ');

  const geometrySummary =
    notam.geometryType === 'RADIUS' && notam.radius
      ? `${notam.radius}NM RADIUS`
      : notam.geometryType;

  const formattedDates =
    notam.dates.length > 0 ? notam.dates.map(formatNotamTimestamp).join(' → ') : 'N/A';

  const hasGeometry = notam.coordinates.length > 0;

  return (
    <aside
      id="selection-details"
      aria-label="NOTAM Inspector"
      style={isMobile ? { bottom: 'var(--mobile-sheet-bottom)' } : undefined}
      className={
        isMobile
          ? 'hud-glass fixed inset-x-3 z-20 flex max-h-[58dvh] flex-col overflow-hidden rounded-2xl !border-active-amber/40'
          : 'hud-glass fixed right-4 top-4 z-20 flex max-h-[calc(100vh-116px)] w-[min(360px,calc(100vw-96px))] flex-col overflow-hidden rounded-2xl !border-active-amber/40'
      }
    >
      {isMobile && (
        <div className="flex shrink-0 justify-center pt-2">
          <span aria-hidden="true" className="h-1 w-9 rounded-full bg-active-amber/45" />
        </div>
      )}

      {/* Inspector Header Bar */}
      <header
        className={`flex shrink-0 items-center justify-between gap-2 px-4 pb-2 ${
          isMobile ? 'pt-2' : 'pt-3.5'
        }`}
      >
        <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-active-amber">
          <span>Inspector</span>
          {stackTotal > 1 && (
            <>
              <span className="text-active-amber/45">·</span>
              <span>
                {currentIndex + 1} / {stackTotal}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          {stackTotal > 1 && (
            <nav aria-label="Overlapping NOTAMs" className="mr-1 flex items-center gap-0.5">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => onStep(-1)}
                title="Previous overlapping NOTAM"
                aria-label="Previous NOTAM"
                className={`flex cursor-pointer items-center justify-center rounded-md text-radar-cyan transition hover:bg-white/10 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent ${
                  isMobile ? 'h-8 w-8' : 'h-6 w-6'
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={currentIndex === stackTotal - 1}
                onClick={() => onStep(1)}
                title="Next overlapping NOTAM"
                aria-label="Next NOTAM"
                className={`flex cursor-pointer items-center justify-center rounded-md text-radar-cyan transition hover:bg-white/10 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent ${
                  isMobile ? 'h-8 w-8' : 'h-6 w-6'
                }`}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}

          <button
            type="button"
            onClick={onClose}
            title="Close inspector (Esc)"
            aria-label="Close inspector"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition hover:bg-white/10 hover:text-ink-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Scrollable Telemetry Body */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-3">
        {/* Headline: NOTAM ID + Geometry */}
        <div className="space-y-1">
          <h3 className="text-sm font-bold leading-snug tracking-tight text-ink-primary">
            {notam.notamId ? (
              <>
                <span className="font-mono text-ink-primary">{notam.notamId}</span>
                <span className="mx-1.5 text-ink-muted">·</span>
                <span className="text-radar-cyan">{geometrySummary}</span>
              </>
            ) : (
              <span className="text-radar-cyan">{geometrySummary}</span>
            )}
          </h3>

          {notam.navaids.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Navaids:
              </span>
              {notam.navaids.map((nav) => (
                <span
                  key={nav}
                  className="rounded border border-radar-cyan/30 bg-radar-cyan/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-radar-cyan"
                >
                  {nav}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Structured Tabular Telemetry Grid */}
        <div className="grid grid-cols-2 gap-2">
          <div
            title={allCoordsTooltip || undefined}
            className="rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2"
          >
            <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Coordinates
            </div>
            <div className="truncate font-mono text-[11px] font-medium text-ink-primary">
              {primaryCoord
                ? `${primaryCoord.lat.toFixed(4)}, ${primaryCoord.lon.toFixed(4)}`
                : 'Route / Navaid'}
            </div>
            {extraCoordCount > 0 && (
              <div className="mt-0.5 font-mono text-[10px] text-radar-cyan">
                +{extraCoordCount} {extraCoordCount === 1 ? 'vertex' : 'vertices'}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2">
            <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Altitude
            </div>
            <div
              title={notam.altitudes.join(' / ') || 'N/A'}
              className="truncate font-mono text-[11px] font-medium text-ink-primary"
            >
              {notam.altitudes.join(' / ') || 'N/A'}
            </div>
          </div>

          <div className="col-span-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2">
            <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Validity UTC
            </div>
            <div className="font-mono text-[11px] font-medium text-ink-primary">
              {formattedDates}
            </div>
            {notam.description && (
              <div className="mt-1 text-[11px] text-ink-muted">{notam.description}</div>
            )}
          </div>
        </div>

        {/* Collapsible Raw NOTAM Text Terminal */}
        {isRawOpen && (
          <div className="rounded-xl border border-white/10 bg-raw-terminal/90 p-2.5">
            <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
              Full Raw NOTAM
            </div>
            <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-ink-primary">
              {notam.fullRaw || notam.raw || 'N/A'}
            </pre>
          </div>
        )}

        {/* Inline Action Feedback */}
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
              feedback.isError
                ? 'border-alert-coral/35 bg-alert-coral/12 text-alert-coral'
                : 'border-signal-green/35 bg-signal-green/10 text-signal-green'
            }`}
          >
            {!feedback.isError && <Check className="h-3.5 w-3.5 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* Footer Action Bar: Collapsible Raw Text Toggle + CSV Split-Button Dropdown */}
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 px-4 py-3">
        <button
          type="button"
          onClick={() => setIsRawOpen((prev) => !prev)}
          aria-expanded={isRawOpen}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
            isRawOpen
              ? 'border-radar-cyan/45 bg-radar-cyan/12 text-radar-cyan'
              : 'border-white/12 bg-white/[0.05] text-ink-primary hover:border-white/20 hover:bg-white/10'
          }`}
        >
          <span>Raw Text</span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 transition-transform ${
              isRawOpen ? 'rotate-180' : 'rotate-0'
            }`}
          />
        </button>

        <ExportSplitButton
          onDownloadCsv={handleDownloadCsv}
          onCopyRaw={handleCopyRaw}
          onCopyJson={handleCopyJson}
          onDownloadGeoJson={handleDownloadGeoJson}
          hasGeometry={hasGeometry}
          preferredSide={isMobile ? 'top' : 'bottom'}
        />
      </footer>
    </aside>
  );
}
