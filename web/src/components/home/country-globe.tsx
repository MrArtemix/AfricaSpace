import { useRef, useEffect, useMemo } from "react";

/* ─── Coordonnées ─── */
const COUNTRY_COORDS: Record<string, { lat: number; lng: number }> = {
  DZ: { lat: 28.0, lng: 3.0 }, AO: { lat: -11.2, lng: 17.9 }, BJ: { lat: 6.5, lng: 2.6 },
  BW: { lat: -22.3, lng: 24.7 }, BF: { lat: 12.2, lng: -1.5 }, BI: { lat: -3.4, lng: 29.9 },
  CM: { lat: 7.4, lng: 12.4 }, CV: { lat: 16.0, lng: -24.0 }, CF: { lat: 6.6, lng: 20.5 },
  TD: { lat: 15.5, lng: 19.0 }, KM: { lat: -11.9, lng: 43.5 }, CG: { lat: -0.2, lng: 15.8 },
  CD: { lat: -4.0, lng: 21.8 }, CI: { lat: 7.5, lng: -5.5 }, DJ: { lat: 11.8, lng: 42.6 },
  EG: { lat: 26.8, lng: 30.8 }, GQ: { lat: 1.5, lng: 10.0 }, ER: { lat: 15.2, lng: 39.0 },
  ET: { lat: 9.0, lng: 40.0 }, GA: { lat: -0.8, lng: 11.6 }, GM: { lat: 13.5, lng: -15.3 },
  GH: { lat: 7.9, lng: -1.0 }, GN: { lat: 9.9, lng: -9.7 }, GW: { lat: 11.8, lng: -15.2 },
  KE: { lat: -0.3, lng: 37.9 }, LS: { lat: -29.6, lng: 28.2 }, LR: { lat: 6.4, lng: -9.4 },
  LY: { lat: 26.3, lng: 17.2 }, MG: { lat: -18.8, lng: 46.9 }, MW: { lat: -13.5, lng: 34.0 },
  ML: { lat: 17.6, lng: -4.0 }, MR: { lat: 21.0, lng: -10.9 }, MU: { lat: -20.3, lng: 57.6 },
  MA: { lat: 31.8, lng: -7.0 }, MZ: { lat: -18.7, lng: 35.5 }, NA: { lat: -22.0, lng: 17.0 },
  NE: { lat: 17.6, lng: 8.0 }, NG: { lat: 9.6, lng: 8.0 }, RW: { lat: -2.0, lng: 30.0 },
  EH: { lat: 24.2, lng: -12.9 }, ST: { lat: 0.3, lng: 6.7 }, SN: { lat: 14.5, lng: -14.5 },
  SC: { lat: -4.7, lng: 55.5 }, SL: { lat: 8.5, lng: -11.8 }, SO: { lat: 5.0, lng: 46.0 },
  ZA: { lat: -30.6, lng: 22.9 }, SS: { lat: 7.5, lng: 30.0 }, SD: { lat: 15.5, lng: 30.0 },
  SZ: { lat: -26.5, lng: 31.5 }, TZ: { lat: -6.0, lng: 35.0 }, TG: { lat: 8.6, lng: 0.8 },
  TN: { lat: 34.0, lng: 9.5 }, UG: { lat: 1.3, lng: 32.4 }, ZM: { lat: -13.1, lng: 27.8 },
  ZW: { lat: -19.0, lng: 29.5 },
};

const FLAG_COLORS: Record<string, string[]> = {
  DZ: ["#006233", "#FFFFFF", "#D21034"], AO: ["#CC092F", "#000000", "#FFCB00"],
  BJ: ["#008751", "#FCD116", "#E8112D"], BW: ["#75AADB", "#FFFFFF", "#000000"],
  BF: ["#009E49", "#FCD116", "#EF2B2D"], BI: ["#1EB53A", "#FFFFFF", "#CE1126"],
  CM: ["#007A5E", "#CE1126", "#FCD116"], CV: ["#003893", "#FFFFFF", "#CF2027"],
  CF: ["#003082", "#FFFFFF", "#008000"], TD: ["#002664", "#FECB00", "#C8102E"],
  KM: ["#FFC61E", "#FFFFFF", "#3A75C4"], CG: ["#009241", "#FCD116", "#CE1021"],
  CD: ["#007FFF", "#CE1021", "#F7D618"], CI: ["#FF7800", "#FFFFFF", "#009E60"],
  DJ: ["#6AB2E7", "#FFFFFF", "#12AD2B"], EG: ["#CE1126", "#FFFFFF", "#000000"],
  GQ: ["#007A5E", "#FFFFFF", "#E8112D"], ER: ["#1EB53A", "#4189DD", "#E8112D"],
  ET: ["#009A44", "#FCD116", "#E8112D"], GA: ["#009E60", "#FCD116", "#3A75C4"],
  GM: ["#CE1126", "#FFFFFF", "#0C1C8C"], GH: ["#CE1126", "#FCD116", "#006B3F"],
  GN: ["#CE1126", "#FCD116", "#009460"], GW: ["#CE1126", "#FCD116", "#009460"],
  KE: ["#000000", "#FFFFFF", "#BB0000"], LS: ["#0000FF", "#FFFFFF", "#009543"],
  LR: ["#BF0A30", "#FFFFFF", "#002868"], LY: ["#239E46", "#FFFFFF", "#000000"],
  MG: ["#FC3D32", "#FFFFFF", "#007E3A"], MW: ["#000000", "#CE1126", "#339E35"],
  ML: ["#14B53A", "#FCD116", "#CE1126"], MR: ["#D01C1F", "#FFD700", "#006233"],
  MU: ["#1A206D", "#FFD500", "#00A551"], MA: ["#C1272D", "#006233"],
  MZ: ["#009A44", "#FCD116", "#CE1126"], NA: ["#003580", "#FFFFFF", "#009543"],
  NE: ["#E05206", "#FFFFFF", "#0DB02B"], NG: ["#008751", "#FFFFFF"],
  RW: ["#00A551", "#FCD116", "#00A1DE"], EH: ["#000000", "#FFFFFF", "#CE1126"],
  ST: ["#12AD2B", "#FCD116", "#CE1126"], SN: ["#00853F", "#FCD116", "#E31B23"],
  SC: ["#003F87", "#FCD116", "#D21034"], SL: ["#1EB53A", "#FFFFFF", "#0072C6"],
  SO: ["#4189DD", "#FFFFFF"], ZA: ["#007A4D", "#FCD116", "#DE3831"],
  SS: ["#000000", "#FFFFFF", "#009A44"], SD: ["#CE1126", "#FFFFFF", "#000000"],
  SZ: ["#003087", "#FCD116", "#CE1126"], TZ: ["#1EB53A", "#FCD116", "#00A3DD"],
  TG: ["#006A4E", "#FFD100", "#CE1126"], TN: ["#CE1126", "#FFFFFF"],
  UG: ["#000000", "#FCD116", "#D90000"], ZM: ["#198A00", "#DE3831", "#F7A600"],
  ZW: ["#006400", "#FCD116", "#CE1126"],
};

const DEFAULT_COLORS = ["#4f7cff", "#e8c97a", "#9db0ff"];

function project(lat: number, lng: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = lng * (Math.PI / 180);
  return {
    x: radius * Math.sin(phi) * Math.cos(theta),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

/* ─── Petites étoiles filantes ─── */
function drawShootingStar(ctx: CanvasRenderingContext2D, t: number, w: number, h: number) {
  const phase = (t * 0.003) % 1;
  const x = (phase * w * 1.4) - w * 0.2;
  const y = h * 0.15 + Math.sin(phase * 12) * 20;
  const alpha = Math.sin(phase * Math.PI) * 0.5;
  if (alpha <= 0) return;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 30, y + 8);
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const tail = ctx.createLinearGradient(x, y, x - 30, y + 8);
  tail.addColorStop(0, `rgba(255,255,255,${alpha * 0.8})`);
  tail.addColorStop(1, "transparent");
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 30, y + 8);
  ctx.strokeStyle = tail;
  ctx.lineWidth = 1;
  ctx.stroke();
}

/* ─── Composant globe sophistiqué pour la page détail ─── */
export function CountryGlobeHero({
  code,
  size = 240,
}: {
  code: string;
  size?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = useMemo(() => FLAG_COLORS[code] ?? DEFAULT_COLORS, [code]);
  const coords = useMemo(() => COUNTRY_COORDS[code] ?? { lat: 0, lng: 20 }, [code]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const c = canvas.getContext("2d");
    if (!c) return;

    const dpr = window.devicePixelRatio || 1;
    const w = size;
    const h = size;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    c.scale(dpr, dpr);

    const cx = w / 2;
    const cy = h / 2;
    const R = w * 0.32;
    const [primary = "#4f7cff", secondary = "#e8c97a", tertiary = "#9db0ff"] = colors;

    let frame = 0;
    let animId = 0;

    function draw() {
      const ctx = c!;
      ctx.clearRect(0, 0, w, h);
      frame++;
      const t = frame;

      const rotation = t * 0.006;
      const tilt = 0.35;

      /* ── Lueur de fond ── */
      const bgGrad = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.6);
      bgGrad.addColorStop(0, `${primary}12`);
      bgGrad.addColorStop(0.3, `${primary}08`);
      bgGrad.addColorStop(0.7, `${secondary}04`);
      bgGrad.addColorStop(1, "transparent");
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.6, 0, Math.PI * 2);
      ctx.fillStyle = bgGrad;
      ctx.fill();

      /* ── Orbital ring 1 (horizontal) ── */
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 1.25, R * 0.25, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `${primary}20`;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      /* ── Orbital ring 2 (incliné) ── */
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 1.45, R * 0.35, 0.6, 0, Math.PI * 2);
      ctx.strokeStyle = `${secondary}15`;
      ctx.lineWidth = 0.5;
      ctx.stroke();

      /* ── Points orbitaux ── */
      const orbAngle = t * 0.015;
      const orbX1 = cx + Math.cos(orbAngle) * R * 1.25;
      const orbY1 = cy + Math.sin(orbAngle) * R * 0.25;
      ctx.beginPath();
      ctx.arc(orbX1, orbY1, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.shadowColor = primary;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;

      const orbX2 = cx + Math.cos(orbAngle + 2.1) * R * 1.45;
      const orbY2 = cy + Math.sin(orbAngle + 2.1) * R * 0.35;
      ctx.beginPath();
      ctx.arc(orbX2, orbY2, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = secondary;
      ctx.shadowColor = secondary;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;

      /* ── Grille de points wireframe ── */
      const step = 14;
      for (let lat = -84; lat <= 84; lat += step) {
        for (let lng = 0; lng < 360; lng += step) {
          const p = project(lat, lng + rotation * (180 / Math.PI), R);
          const rx = p.x * Math.cos(tilt) - p.z * Math.sin(tilt);
          const rz = p.x * Math.sin(tilt) + p.z * Math.cos(tilt);
          const ry = p.y;
          if (rz < -R * 0.15) continue;
          const depth = (rz / R + 1) / 2;
          const px = cx + rx;
          const py = cy + ry;
          ctx.beginPath();
          ctx.arc(px, py, 0.6 + 0.8 * depth, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${depth * 0.3})`;
          ctx.fill();
        }
      }

      /* ── Méridiens (lignes verticales) ── */
      ctx.strokeStyle = `rgba(255,255,255,0.04)`;
      ctx.lineWidth = 0.5;
      for (let lng = 0; lng < 360; lng += 30) {
        ctx.beginPath();
        const rotated = lng + rotation * (180 / Math.PI);
        for (let lat = -90; lat <= 90; lat += 2) {
          const p = project(lat, rotated, R);
          const rx = p.x * Math.cos(tilt) - p.z * Math.sin(tilt);
          const rz = p.x * Math.sin(tilt) + p.z * Math.cos(tilt);
          if (rz < -R * 0.05) continue;
          const px = cx + rx;
          const py = cy + p.y;
          lat === -90 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      /* ── Parallèles (lignes horizontales) ── */
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        for (let a = 0; a <= 360; a += 3) {
          const p = project(lat, a + rotation * (180 / Math.PI), R);
          const rx = p.x * Math.cos(tilt) - p.z * Math.sin(tilt);
          const rz = p.x * Math.sin(tilt) + p.z * Math.cos(tilt);
          if (rz < -R * 0.05) continue;
          const px = cx + rx;
          const py = cy + p.y;
          a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      /* ── Marqueur du pays (pulse radial) ── */
      const p = project(coords.lat, coords.lng + rotation * (180 / Math.PI), R);
      const mx = p.x * Math.cos(tilt) - p.z * Math.sin(tilt);
      const mz = p.x * Math.sin(tilt) + p.z * Math.cos(tilt);
      const my = p.y;

      if (mz > -R * 0.1) {
        const px = cx + mx;
        const py = cy + my;
        const pulse = 1 + 0.25 * Math.sin(t * 0.04);

        /* Vague d'expansion */
        const wave = ((t * 0.02) % 1) * 30;
        for (let wv = 0; wv < 3; wv++) {
          const r = wave + wv * 10;
          const a = 0.25 - r / 120;
          if (a <= 0) continue;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.strokeStyle = `${primary}${Math.floor(a * 40).toString(16).padStart(2, "0")}`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        /* Glow radial */
        const glowGrad = ctx.createRadialGradient(px, py, 0, px, py, 14 * pulse);
        glowGrad.addColorStop(0, `${primary}99`);
        glowGrad.addColorStop(0.3, `${primary}44`);
        glowGrad.addColorStop(0.6, `${secondary}22`);
        glowGrad.addColorStop(1, "transparent");
        ctx.beginPath();
        ctx.arc(px, py, 14 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = glowGrad;
        ctx.fill();

        /* Core */
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = secondary;
        ctx.shadowColor = primary;
        ctx.shadowBlur = 20;
        ctx.fill();

        /* Core inner */
        ctx.beginPath();
        ctx.arc(px, py, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 0;
        ctx.fill();

        /* Ligne de connexion (downlink) */
        const downY = cy + R * 0.85;
        ctx.beginPath();
        ctx.moveTo(px, py);
        const cpY = (py + downY) / 2 - 10;
        ctx.quadraticCurveTo(px, cpY, px, downY);
        ctx.strokeStyle = `${primary}30`;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        /* Point de réception */
        ctx.beginPath();
        ctx.arc(px, downY, 2, 0, Math.PI * 2);
        ctx.fillStyle = `${primary}50`;
        ctx.fill();
      }

      /* ── Étoiles filantes ── */
      drawShootingStar(ctx, t, w, h);

      /* ── Scan line holographique ── */
      const scanY = ((t * 1.5) % (h + 40)) - 20;
      const scanGrad = ctx.createLinearGradient(0, scanY - 10, 0, scanY + 10);
      scanGrad.addColorStop(0, "transparent");
      scanGrad.addColorStop(0.5, `${primary}15`);
      scanGrad.addColorStop(1, "transparent");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(cx - R * 0.8, scanY - 10, R * 1.6, 20);
      ctx.beginPath();
      ctx.moveTo(cx - R * 0.8, scanY);
      ctx.lineTo(cx + R * 0.8, scanY);
      ctx.strokeStyle = `${primary}30`;
      ctx.lineWidth = 0.5;
      ctx.stroke();

      animId = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(animId);
  }, [code, size, colors, coords]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="shrink-0"
      aria-hidden
    />
  );
}