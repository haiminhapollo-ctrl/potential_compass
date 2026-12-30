// Restrained monochrome heritage marks (inline SVG, strictly under 1KB each).
// LacArrow has been retired. BrocadeRule is strictly for landing and student home headers only.

const RAYS = 14;
const STAR_POINTS = Array.from({ length: RAYS * 2 }, (_, i) => {
  const r = i % 2 ? 4.4 : 10.6;
  const a = (Math.PI * i) / RAYS - Math.PI / 2;
  return `${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

export function SunStar({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11.2" fill="none" stroke="currentColor" strokeWidth="1" />
      <polygon points={STAR_POINTS} />
    </svg>
  );
}

// Multi-color 8-pointed compass rose brand logo (inline SVG, under 1KB).
export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {/* Diagonal rays */}
      <polygon points="50,50 29.1,50 18.8,18.8 50,29.1" fill="#274c77" />
      <polygon points="50,50 50,29.1 81.2,18.8 70.9,50" fill="#e11d74" />
      <polygon points="50,50 70.9,50 81.2,81.2 50,70.9" fill="#881337" />
      <polygon points="50,50 50,70.9 18.8,81.2 29.1,50" fill="#14532d" />
      {/* Cardinal rays */}
      <polygon points="50,6.2 65.4,34.6 50,50 34.6,34.6" fill="#0052cc" />
      <polygon points="93.8,50 65.4,65.4 50,50 65.4,34.6" fill="#c81e1e" />
      <polygon points="50,93.8 34.6,65.4 50,50 65.4,65.4" fill="#16a34a" />
      <polygon points="6.2,50 34.6,34.6 50,50 34.6,65.4" fill="#1b263b" />
      {/* Center diamonds */}
      <polygon points="50,37.4 62.6,50 50,62.6 37.4,50" fill="#d97706" />
      <polygon points="50,44.2 55.8,50 50,55.8 44.2,50" fill="#c2410c" />
    </svg>
  );
}

// Ultra-thin (4px) monochrome #1E3A5F geometric brocade rule.
// Use ONLY on the landing page and student home header — never repeat inside cards.
export function BrocadeRule({ className = "" }: { className?: string }) {
  return (
    <div
      className={`h-1 w-full bg-[#1E3A5F] ${className}`}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='4'%3E%3Crect width='12' height='4' fill='%23F8F8F6'/%3E%3Cpath d='M0 2L2 0L4 2L2 4ZM6 2L8 0L10 2L8 4Z' fill='%231E3A5F'/%3E%3C/svg%3E\")",
        backgroundRepeat: "repeat-x",
        backgroundSize: "12px 4px",
      }}
      aria-hidden="true"
    />
  );
}

export function BackChevron({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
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
      strokeWidth="2"
      strokeLinecap="square"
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
