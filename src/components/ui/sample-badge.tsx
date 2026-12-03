interface SampleBadgeProps {
  label?: string;
  className?: string;
}

/**
 * Clearly marks illustrative UI mockups and sample metrics as non-live preview data.
 */
export function SampleBadge({
  label = "Illustrative Preview · Sample Data",
  className = "",
}: SampleBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-hairline bg-parchment px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted ${className}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full bg-olive-soft"
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
