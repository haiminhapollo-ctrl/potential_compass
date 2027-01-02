import type { HTMLAttributes, ReactNode } from "react";

// Elevated pure white card surface with subtle #D2D2D7/60 border and generous Apple whitespace.
export function Card({ className = "", children, ...props }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={`panel p-6 md:p-8 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`text-xl font-semibold tracking-tight text-[#1D1D1F] md:text-2xl ${className}`}>
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mt-1.5 text-sm leading-relaxed text-[#6E6E73] ${className}`}>{children}</p>;
}
