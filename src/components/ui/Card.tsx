import type { HTMLAttributes, ReactNode } from "react";

// Flat card container with passive 1px slate border (#CBD5E1), zero shadows.
export function Card({ className = "", children, ...props }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={`panel p-5 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`font-serif text-lg font-semibold leading-[1.3] text-ink-900 ${className}`}>{children}</h2>
  );
}

export function CardDescription({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mt-1 text-sm leading-[1.6] text-ink-500 ${className}`}>{children}</p>;
}
