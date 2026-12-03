import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface BaseStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-olive text-parchment hover:bg-olive-hover border border-transparent shadow-sm",
  secondary:
    "bg-elevated text-ink border border-border-strong hover:bg-muted-surface",
  ghost:
    "bg-transparent text-ink-secondary hover:text-ink hover:bg-muted-surface/70 border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm gap-2",
  md: "h-11 px-5 text-sm sm:text-base gap-2.5",
  lg: "h-12 px-6 sm:px-7 text-base gap-2.5",
};

const BASE_CLASSES =
  "inline-flex items-center justify-center rounded-full font-sans font-medium tracking-[-0.01em] transition-all duration-200 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive disabled:pointer-events-none disabled:opacity-50 active:translate-y-[0.5px]";

function getButtonClasses(
  variant: ButtonVariant,
  size: ButtonSize,
  className: string,
): string {
  return `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`;
}

export type ButtonProps = BaseStyleProps &
  ButtonHTMLAttributes<HTMLButtonElement>;

/**
 * Primary interactive button primitive using Vani's Vintage Paper / Midnight Editorial palette.
 */
export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClasses(variant, size, className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export type ButtonLinkProps = BaseStyleProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
    href: string;
  };

/**
 * Semantic Next.js Link styled identically to Button for navigation CTAs.
 */
export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={getButtonClasses(variant, size, className)}
      {...rest}
    >
      {children}
    </Link>
  );
}
