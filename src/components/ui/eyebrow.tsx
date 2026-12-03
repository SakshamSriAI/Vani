import type { ReactNode } from "react";

interface EyebrowProps {
  children: ReactNode;
  pulse?: boolean;
  className?: string;
}

/**
 * Technical editorial eyebrow label in IBM Plex Mono.
 */
export function Eyebrow({
  children,
  pulse = false,
  className = "",
}: EyebrowProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated/90 px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-olive ${className}`}
    >
      {pulse ? (
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-terracotta opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-terracotta" />
        </span>
      ) : null}
      <span>{children}</span>
    </span>
  );
}
