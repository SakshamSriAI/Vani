import type { ReactNode } from "react";

interface SurfaceCardProps {
  children: ReactNode;
  elevated?: boolean;
  className?: string;
}

/**
 * Reusable editorial surface container with hairline border and subtle paper elevation.
 */
export function SurfaceCard({
  children,
  elevated = true,
  className = "",
}: SurfaceCardProps) {
  return (
    <div
      className={`rounded-2xl border border-hairline ${
        elevated ? "bg-elevated shadow-[var(--shadow-card)]" : "bg-muted-surface/70"
      } ${className}`}
    >
      {children}
    </div>
  );
}
