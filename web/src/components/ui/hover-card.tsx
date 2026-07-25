import { type ReactNode } from "react";
import { usePointerGlow } from "~/hooks/use-pointer-glow";
import { cn } from "~/lib/utils";

type HoverCardProps = {
  children: ReactNode;
  className?: string;
  glow?: "solar" | "stellar" | "none";
};

export function HoverCard({ children, className, glow = "none" }: HoverCardProps) {
  const pointer = usePointerGlow();

  return (
    <div
      ref={pointer.ref}
      onPointerMove={pointer.onPointerMove}
      onPointerLeave={pointer.onPointerLeave}
      className={cn(
        "specular-surface rounded-2xl border border-border/80 bg-surface/55 p-5",
        "hover:-translate-y-1 hover:border-stellar/35",
        glow === "solar" && "hover:shadow-[0_0_30px_rgba(232,201,122,0.15)]",
        glow === "stellar" && "hover:shadow-[0_0_30px_rgba(79,124,255,0.15)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
