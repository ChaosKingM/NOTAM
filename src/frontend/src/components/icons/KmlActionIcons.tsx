interface IconProps {
  className?: string;
}

/**
 * Outlined eye SVG for visible KML/KMZ layers.
 */
export function EyeOutlineIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M2.5 12s3.8-6.5 9.5-6.5S21.5 12 21.5 12s-3.8 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/**
 * Filled eye with diagonal slash SVG for hidden KML/KMZ layers.
 * Clearly distinguishes hidden (filled + slashed) from visible (outlined).
 */
export function EyeOffFilledIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 5.5c5.7 0 9.5 6.5 9.5 6.5a16.8 16.8 0 0 1-3.38 4.02L6.98 6.88A10.6 10.6 0 0 1 12 5.5Zm-6.62 2.98L16.52 17.62A10.7 10.7 0 0 1 12 18.5C6.3 18.5 2.5 12 2.5 12a16.7 16.7 0 0 1 2.88-3.52Z"
        fill="currentColor"
      />
      <path
        d="M3.5 3.5 20.5 20.5"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Four corner brackets framing an inner bounding box ([ ⬚ ]).
 * Visually distinct from Quick Mark's crosshair icon.
 */
export function FitBoundsIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 8V5a1 1 0 0 1 1-1h3" />
      <path d="M20 8V5a1 1 0 0 0-1-1h-3" />
      <path d="M4 16v3a1 1 0 0 0 1 1h3" />
      <path d="M20 16v3a1 1 0 0 1-1 1h-3" />
      <rect x="8.5" y="8.5" width="7" height="7" rx="1.2" strokeWidth={1.6} />
    </svg>
  );
}
