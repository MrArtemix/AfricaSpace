import { useCallback, useRef } from "react";
import type { PointerEvent } from "react";

/** Incline la surface selon le curseur (tilt 3D subtil). */
export function useMagneticTilt<T extends HTMLElement = HTMLDivElement>(
  maxDeg = 6,
) {
  const ref = useRef<T>(null);

  const onPointerMove = useCallback(
    (e: PointerEvent<T>) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty("--tilt-x", `${(-py * maxDeg).toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${(px * maxDeg).toFixed(2)}deg`);
      el.style.setProperty("--glow-x", `${(px + 0.5) * 100}%`);
      el.style.setProperty("--glow-y", `${(py + 0.5) * 100}%`);
      el.dataset.tilting = "true";
    },
    [maxDeg],
  );

  const onPointerLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-x", "0deg");
    el.style.setProperty("--tilt-y", "0deg");
    el.style.setProperty("--glow-x", "50%");
    el.style.setProperty("--glow-y", "40%");
    el.dataset.tilting = "false";
  }, []);

  return { ref, onPointerMove, onPointerLeave };
}
