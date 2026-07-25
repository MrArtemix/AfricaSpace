import { type ReactNode } from "react";
import { cn } from "~/lib/utils";

type CardProps = {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  glow?: "solar" | "stellar" | "none";
};

export function Card({ children, className, hover = true, glow = "none" }: CardProps) {
  return (
    <div
      className={cn(
        "glass-panel rounded-2xl p-5",
        hover && "card-tilt specular-surface",
        glow === "solar" && "hover:shadow-[0_0_30px_rgba(232,201,122,0.15)]",
        glow === "stellar" && "hover:shadow-[0_0_30px_rgba(79,124,255,0.15)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mb-4", className)}>{children}</div>;
}

export function CardTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={cn("text-lg font-semibold text-ink", className)}>{children}</h3>;
}

export function CardDescription({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-sm text-muted", className)}>{children}</p>;
}

export function CardContent({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(className)}>{children}</div>;
}

export function CardFooter({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mt-4 flex items-center gap-2", className)}>{children}</div>;
}
