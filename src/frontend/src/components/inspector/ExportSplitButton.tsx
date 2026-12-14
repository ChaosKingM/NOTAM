import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Code2, Copy, Download, Layers } from 'lucide-react';

interface ExportSplitButtonProps {
  onDownloadCsv: () => void;
  onCopyRaw: () => void;
  onCopyJson: () => void;
  onDownloadGeoJson: () => void;
  hasGeometry: boolean;
  preferredSide?: 'top' | 'bottom';
}

export function ExportSplitButton({
  onDownloadCsv,
  onCopyRaw,
  onCopyJson,
  onDownloadGeoJson,
  hasGeometry,
  preferredSide = 'bottom',
}: ExportSplitButtonProps) {
  return (
    <div className="inline-flex items-stretch overflow-hidden rounded-xl bg-radar-cyan text-ink-on-accent shadow-[0_6px_18px_rgba(0,190,240,0.22)]">
      {/* Default 1-Click Primary Action: Export CSV */}
      <button
        type="button"
        onClick={onDownloadCsv}
        title="Download NOTAM as CSV (default)"
        className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-2 text-xs font-bold tracking-wide transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Export CSV</span>
      </button>

      {/* Hairline Vertical Split Divider */}
      <span aria-hidden="true" className="w-px self-stretch bg-ink-on-accent/25" />

      {/* Dropdown Trigger */}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label="More export options"
            title="More export formats"
            className="inline-flex cursor-pointer items-center justify-center px-2 py-2 transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 data-[state=open]:bg-black/15"
          >
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side={preferredSide}
            align="end"
            sideOffset={6}
            collisionPadding={12}
            className="z-50 min-w-[232px] rounded-xl border border-radar-cyan/35 bg-cockpit-void/95 p-1.5 text-xs text-ink-primary shadow-[0_14px_38px_rgba(0,0,0,0.75)] backdrop-blur-md"
          >
            <DropdownMenu.Item
              onSelect={onDownloadCsv}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-radar-cyan/14 px-2.5 py-2 text-radar-cyan outline-none transition data-[highlighted]:bg-radar-cyan/24"
            >
              <span className="inline-flex items-center gap-2 font-semibold">
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span>Download CSV</span>
              </span>
              <span className="font-mono text-[10px] text-radar-cyan/90">CSV</span>
            </DropdownMenu.Item>

            <DropdownMenu.Item
              onSelect={onCopyRaw}
              className="mt-0.5 flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-ink-primary outline-none transition data-[highlighted]:bg-white/10"
            >
              <span className="inline-flex items-center gap-2">
                <Copy className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <span>Copy NOTAM text</span>
              </span>
              <span className="font-mono text-[10px] text-ink-muted">TXT</span>
            </DropdownMenu.Item>

            <DropdownMenu.Item
              onSelect={onCopyJson}
              className="mt-0.5 flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-ink-primary outline-none transition data-[highlighted]:bg-white/10"
            >
              <span className="inline-flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <span>Copy as JSON</span>
              </span>
              <span className="font-mono text-[10px] text-ink-muted">JSON</span>
            </DropdownMenu.Item>

            <DropdownMenu.Separator className="my-1 h-px bg-white/10" />

            <DropdownMenu.Item
              disabled={!hasGeometry}
              onSelect={onDownloadGeoJson}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-ink-primary outline-none transition data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[highlighted]:bg-white/10"
            >
              <span className="inline-flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <span>Export GeoJSON</span>
              </span>
              <span className="font-mono text-[10px] text-ink-muted">GIS</span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
