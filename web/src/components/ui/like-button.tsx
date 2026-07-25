import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Rocket } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "~/lib/auth";
import { api } from "~/lib/api";
import { cn } from "~/lib/utils";

type LikeButtonProps = {
  contentId: string;
  contentType: "publication" | "discovery";
  likeCount?: number | null;
  isLiked?: boolean;
  className?: string;
};

export function LikeButton({
  contentId,
  contentType,
  likeCount = 0,
  isLiked = false,
  className,
}: LikeButtonProps) {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const qc = useQueryClient();
  const [phase, setPhase] = useState<"idle" | "launch" | "return">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null);

  const launch = useCallback(() => {
    if (isLiked || phase !== "idle") return;
    setPhase("launch");
    timerRef.current = setTimeout(() => setPhase("return"), 400);
    timerRef.current = setTimeout(() => setPhase("idle"), 750);
  }, [isLiked, phase]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (isLiked) {
        const res = await api.feed.like.$delete({ json: { contentType, contentId } });
        if (!res.ok) throw new Error("Failed");
      } else {
        const res = await api.feed.like.$post({ json: { contentType, contentId } });
        if (!res.ok) throw new Error("Failed");
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["feed", "likes"] });
    },
  });

  const handleClick = () => {
    if (!session) return;
    launch();
    mutation.mutate();
  };

  const isActive = isLiked || phase !== "idle";
  const showLaunch = phase === "launch";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!session}
      className={cn(
        "relative inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors select-none",
        isActive
          ? "text-solar hover:bg-solar/10"
          : "text-muted hover:bg-surface-2 hover:text-ink",
        !session && "opacity-50 cursor-not-allowed",
        className,
      )}
    >
      {/* Shockwave ring */}
      {showLaunch && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-start pl-2.5">
          <span className="animate-shockwave size-6 rounded-full border-2 border-solar/60" />
        </span>
      )}

      <span className="relative inline-flex items-center justify-center">
        {/* Smoke particles behind rocket */}
        {showLaunch && (
          <>
            <span className="absolute -left-0.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-muted/40 animate-smoke-left" />
            <span className="absolute left-0.5 top-1/2 size-1 -translate-y-1/2 rounded-full bg-muted/30 animate-smoke-mid" />
            <span className="absolute left-1 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-muted/50 animate-smoke-right" />
          </>
        )}

        {/* Exhaust flame */}
        {showLaunch && (
          <span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2">
            <span className="block h-3 w-2 rounded-full bg-gradient-to-t from-orange-500 via-solar to-white animate-flame" />
          </span>
        )}

        {/* Rocket icon */}
        <Rocket
          className={cn(
            "size-5 transition-colors duration-150",
            isActive && "fill-solar text-solar",
            showLaunch && "animate-rocket-fly",
            phase === "return" && "animate-rocket-settle",
          )}
          strokeWidth={isActive ? 0 : 1.5}
        />

        {/* Sparkle stars */}
        {showLaunch && (
          <>
            <span className="animate-sparkle absolute -top-2 -right-1 text-[8px]">✦</span>
            <span className="animate-sparkle absolute -top-1 -left-2 text-[6px]" style={{ animationDelay: "0.08s" }}>✦</span>
            <span className="animate-sparkle absolute top-0 -right-2 text-[7px]" style={{ animationDelay: "0.15s" }}>✦</span>
          </>
        )}
      </span>

      {t("feed.like")}
      {(likeCount ?? 0) > 0 && (
        <span
          className={cn(
            "text-xs tabular-nums transition-transform",
            phase === "launch" && "animate-count-pop",
          )}
        >
          {likeCount}
        </span>
      )}
    </button>
  );
}
