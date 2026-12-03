import type { ReactNode } from "react";

interface SectionHeadingProps {
  title: ReactNode;
  subtitle?: ReactNode;
  as?: "h1" | "h2" | "h3";
  align?: "left" | "center";
  className?: string;
}

/**
 * Editorial section heading pairing Outfit display typography with DM Sans supporting copy.
 */
export function SectionHeading({
  title,
  subtitle,
  as: Tag = "h2",
  align = "left",
  className = "",
}: SectionHeadingProps) {
  const alignment = align === "center" ? "text-center mx-auto" : "text-left";
  const titleSize =
    Tag === "h1"
      ? "text-[clamp(2.45rem,5.4vw,4.5rem)] leading-[1.02] tracking-[-0.03em]"
      : "text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.08] tracking-[-0.025em]";

  return (
    <div className={`${alignment} ${className}`}>
      <Tag className={`font-display font-semibold text-ink ${titleSize}`}>
        {title}
      </Tag>
      {subtitle ? (
        <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-secondary sm:mt-5 sm:text-lg">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
