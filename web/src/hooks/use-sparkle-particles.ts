import { useCallback, useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: "solar" | "stellar" | "white";
}

export function useSparkleParticles(containerRef: React.RefObject<HTMLElement | null>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const mousePos = useRef({ x: 0, y: 0 });
  const lastEmit = useRef(0);

  const emit = useCallback((x: number, y: number) => {
    const now = Date.now();
    if (now - lastEmit.current < 40) return;
    lastEmit.current = now;

    for (let i = 0; i < 2; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 1.5 + 0.3;
      const hueRand = Math.random();
      particles.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        life: 1,
        maxLife: Math.random() * 0.6 + 0.4,
        size: Math.random() * 2.5 + 0.8,
        hue: hueRand > 0.6 ? "solar" : hueRand > 0.3 ? "stellar" : "white",
      });
    }

    if (particles.current.length > 60) {
      particles.current = particles.current.slice(-60);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef?.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };
    resize();

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mousePos.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
      emit(mousePos.current.x, mousePos.current.y);
    };

    container.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("resize", resize);

    let animFrame: number;

    function draw() {
      if (!canvas || !ctx) return;
      const rect = container.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      particles.current = particles.current.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.02;
        p.life -= 0.02;

        if (p.life <= 0) return false;

        const alpha = p.life * 0.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);

        if (p.hue === "solar") {
          ctx.fillStyle = `rgba(232, 201, 122, ${alpha})`;
          ctx.shadowColor = "rgba(232, 201, 122, 0.4)";
        } else if (p.hue === "stellar") {
          ctx.fillStyle = `rgba(79, 124, 255, ${alpha})`;
          ctx.shadowColor = "rgba(79, 124, 255, 0.4)";
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.shadowColor = "rgba(255, 255, 255, 0.3)";
        }
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;

        return true;
      });

      animFrame = requestAnimationFrame(draw);
    }

    draw();

    return () => {
      container.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animFrame);
    };
  }, [containerRef, emit]);

  return canvasRef;
}
