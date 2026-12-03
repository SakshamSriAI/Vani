import type { ReactNode } from "react";

type ContainerSize = "narrow" | "default" | "wide";

interface ContainerProps {
  children: ReactNode;
  size?: ContainerSize;
  className?: string;
}

const SIZE_CLASSES: Record<ContainerSize, string> = {
  narrow: "max-w-4xl",
  default: "max-w-6xl",
  wide: "max-w-7xl",
};

/**
 * Editorial page container with responsive horizontal padding and max-width constraints.
 */
export function Container({
  children,
  size = "wide",
  className = "",
}: ContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-5 sm:px-8 lg:px-10 ${SIZE_CLASSES[size]} ${className}`}
    >
      {children}
    </div>
  );
}
