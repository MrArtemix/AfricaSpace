import { useEffect, useState } from "react";
import { type CountdownParts, getCountdownParts } from "~/lib/event-ui";

/** Live countdown ticking every second. Pauses updates when tab is hidden. */
export function useCountdown(target: Date | string | null | undefined): CountdownParts | null {
  const [parts, setParts] = useState<CountdownParts | null>(() =>
    target ? getCountdownParts(target) : null,
  );

  useEffect(() => {
    if (!target) {
      setParts(null);
      return;
    }

    const tick = () => setParts(getCountdownParts(target));
    tick();

    let id: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (id) return;
      id = setInterval(tick, 1000);
    };
    const stop = () => {
      if (!id) return;
      clearInterval(id);
      id = undefined;
    };

    const onVis = () => {
      if (document.hidden) stop();
      else {
        tick();
        start();
      }
    };

    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [target]);

  return parts;
}
