import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "~/lib/utils";

type GlowButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solar" | "stellar" | "ghost";
  size?: "sm" | "md" | "lg";
};

export const GlowButton = forwardRef<HTMLButtonElement, GlowButtonProps>(
  ({ variant = "solar", size = "md", className, children, ...props }, ref) => {
    const variants = {
      solar: "bg-solar text-night hover:bg-solar-dim hover:shadow-[0_0_20px_rgba(232,201,122,0.3)]",
      stellar: "bg-stellar text-white hover:bg-stellar-dim hover:shadow-[0_0_20px_rgba(79,124,255,0.3)]",
      ghost: "bg-transparent text-ink hover:bg-surface-2",
    };

    const sizes = {
      sm: "h-9 px-3 text-sm",
      md: "h-11 px-5 text-sm",
      lg: "h-12 px-6 text-base",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-xl font-semibold",
          "transition-all duration-200 ease-out",
          "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stellar focus-visible:ring-offset-2 focus-visible:ring-offset-void",
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);
