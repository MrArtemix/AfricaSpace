import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
  speed: number;
  driftX: number;
  driftY: number;
  hue: "warm" | "cool" | "white";
  vx: number;
  vy: number;
}

export function Starfield({
  count = 50,
  constellation = false,
  constellationDistance = 120,
  constellationOpacity = 0.12,
}: {
  count?: number;
  constellation?: boolean;
  constellationDistance?: number;
  constellationOpacity?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const stars: Star[] = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.offsetWidth,
      y: Math.random() * canvas.offsetHeight,
      size: Math.random() * 1.8 + 0.4,
      opacity: Math.random() * 0.55 + 0.35,
      speed: Math.random() * 0.0008 + 0.00025,
      driftX: (Math.random() - 0.5) * 0.015,
      driftY: (Math.random() - 0.5) * 0.01,
      hue: Math.random() > 0.82 ? "warm" : Math.random() > 0.55 ? "cool" : "white",
      vx: 0,
      vy: 0,
    }));

    let animFrame: number;

    function draw() {
      if (!canvas || !ctx) return;
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);
      const time = Date.now();

      for (const star of stars) {
        star.x += star.driftX;
        star.y += star.driftY;
        if (star.x < 0) star.x = w;
        if (star.x > w) star.x = 0;
        if (star.y < 0) star.y = h;
        if (star.y > h) star.y = 0;

        const flicker = Math.sin(time * star.speed) * 0.35 + 0.7;
        const alpha = star.opacity * flicker;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        if (star.hue === "warm") {
          ctx.fillStyle = `rgba(242, 224, 180, ${alpha})`;
        } else if (star.hue === "cool") {
          ctx.fillStyle = `rgba(157, 176, 255, ${alpha})`;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        }
        ctx.fill();
      }

      if (constellation) {
        for (let i = 0; i < stars.length; i++) {
          for (let j = i + 1; j < stars.length; j++) {
            const dx = stars[i].x - stars[j].x;
            const dy = stars[i].y - stars[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < constellationDistance) {
              const strength = 1 - dist / constellationDistance;
              const flickerA = Math.sin(time * 0.0003 + i * 0.5) * 0.3 + 0.7;
              ctx.beginPath();
              ctx.moveTo(stars[i].x, stars[i].y);
              ctx.lineTo(stars[j].x, stars[j].y);
              ctx.strokeStyle = `rgba(79, 124, 255, ${strength * constellationOpacity * flickerA})`;
              ctx.lineWidth = strength * 0.6;
              ctx.stroke();
            }
          }
        }
      }

      animFrame = requestAnimationFrame(draw);
    }

    draw();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animFrame);
    };
  }, [count, constellation, constellationDistance, constellationOpacity]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 opacity-75"
    />
  );
}
