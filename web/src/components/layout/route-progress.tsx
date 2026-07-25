import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { cn } from "~/lib/utils";

/** Barre de progression orbitale en haut de page lors des navigations. */
export function RouteProgress() {
  const router = useRouter();
  const [active, setActive] = useState(false);
  const [done, setDone] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const unsubBefore = router.subscribe("onBeforeNavigate", () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setDone(false);
      setActive(true);
    });
    const unsubLoad = router.subscribe("onLoad", () => {
      setDone(true);
      hideTimer.current = setTimeout(() => {
        setActive(false);
        setDone(false);
      }, 320);
    });
    return () => {
      unsubBefore();
      unsubLoad();
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [router]);

  if (!active) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] overflow-hidden"
      aria-hidden
    >
      <div
        className={cn(
          "route-progress-bar h-full origin-left",
          done ? "route-progress-bar--done" : "route-progress-bar--run",
        )}
      />
    </div>
  );
}
