import { useEffect, useState } from "react";
import { CheckCircle2, Info, XCircle, X } from "lucide-react";
import { cn } from "~/lib/utils";

type ToastProps = {
  type: "success" | "error" | "info";
  message: string;
  onClose: () => void;
  duration?: number;
};

export function Toast({ type, message, onClose, duration = 4000 }: ToastProps) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExiting(true);
      setTimeout(onClose, 200);
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const icons = {
    success: <CheckCircle2 className="size-5 text-emerald-400" />,
    error: <XCircle className="size-5 text-red-400" />,
    info: <Info className="size-5 text-stellar" />,
  };

  const borderColors = {
    success: "border-emerald-500/30",
    error: "border-red-500/30",
    info: "border-stellar/30",
  };

  return (
    <div
      className={cn(
        "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border bg-surface px-4 py-3 shadow-lg",
        borderColors[type],
        isExiting ? "toast-exit" : "toast-enter",
      )}
      role="alert"
    >
      {icons[type]}
      <span className="text-sm text-ink">{message}</span>
      <button
        type="button"
        onClick={() => {
          setIsExiting(true);
          setTimeout(onClose, 200);
        }}
        className="ml-2 text-muted hover:text-ink"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
