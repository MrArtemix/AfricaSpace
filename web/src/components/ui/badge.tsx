import { type ReactNode } from "react";
import { cn } from "~/lib/utils";

type BadgeVariant = "default" | "solar" | "stellar" | "success" | "warning" | "danger";
type BadgeSize = "sm" | "md";

type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  className?: string;
};

const variants: Record<BadgeVariant, string> = {
  default: "bg-surface-2 text-muted",
  solar: "bg-solar/15 text-solar",
  stellar: "bg-stellar/15 text-stellar",
  success: "bg-emerald-500/15 text-emerald-300",
  warning: "bg-amber-500/15 text-amber-300",
  danger: "bg-red-500/15 text-red-300",
};

const dotColors: Record<BadgeVariant, string> = {
  default: "bg-muted",
  solar: "bg-solar",
  stellar: "bg-stellar",
  success: "bg-emerald-400",
  warning: "bg-amber-400",
  danger: "bg-red-400",
};

const sizes: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-1 text-xs",
};

export function Badge({
  children,
  variant = "default",
  size = "md",
  dot = false,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {dot && (
        <span className={cn("size-1.5 rounded-full", dotColors[variant])} />
      )}
      {children}
    </span>
  );
}
