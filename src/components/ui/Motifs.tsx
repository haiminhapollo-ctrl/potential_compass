// Brand & UI vector marks (inline SVG, transparent background, zero blur/shadows).
// BrandLogo (ShuttleLogo) uses extracted #1E3A5F navy + #B45309 burnt-orange with tight viewBox.

export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="2 2 98 96" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(-45 50 50)">
        <path
          fill="#1E3A5F"
          fillRule="evenodd"
          d="M-16 50 C8 36 30 35 50 35 C70 35 92 36 116 50 C92 64 70 65 50 65 C30 65 8 64 -16 50 Z M26 42 H74 A8 8 0 0 1 74 58 H26 A8 8 0 0 1 26 42 Z M47.5 60.8 A2.4 2.4 0 1 0 52.3 60.8 A2.4 2.4 0 1 0 47.5 60.8 Z"
        />
        <path d="M14 50 H86" stroke="#B45309" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M29 43.5 V56.5 M71 43.5 V56.5" stroke="#B45309" strokeWidth="4" strokeLinecap="round" />
        <path d="M33 45.5 V54.5 M67 45.5 V54.5" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" />
        <path
          d="M37 44.5 L42.5 50 L37 55.5 M43 44.5 L48.5 50 L43 55.5 M49 44.5 L54.5 50 L49 55.5 M55 44.5 L60.5 50 L55 55.5 M61 44.5 L64.5 48 M61 55.5 L64.5 52"
          stroke="#B45309"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path
        d="M52 54 C59 64 71 67 79 57 C85 49 89 37 98 33"
        stroke="#B45309"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const ShuttleLogo = BrandLogo;

// Minimalist subtle hairline divider replacing legacy brocade pattern.
export function BrocadeRule({ className = "" }: { className?: string }) {
  return <div className={`h-px w-full bg-[#D2D2D7]/80 ${className}`} aria-hidden="true" />;
}

export function BackChevron({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 3L5 8l5 5" />
    </svg>
  );
}

export function CheckMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 8.5l3 3 7-7" />
    </svg>
  );
}

export function AlertIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden="true"
    >
      <path d="M8 2L1.5 13.5h13L8 2z" />
      <path d="M8 6.5v3.5M8 11.75v.25" />
    </svg>
  );
}
