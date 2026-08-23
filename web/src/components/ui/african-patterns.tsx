import { ScrollReveal } from "./scroll-reveal";

type DividerVariant = "diamonds" | "zigzag" | "dots" | "chevron" | "stars" | "waves" | "tribal" | "constellation";

const DIVIDER_VARIANTS: DividerVariant[] = [
  "diamonds",
  "zigzag",
  "dots",
  "chevron",
  "stars",
  "waves",
  "tribal",
  "constellation",
];

/**
 * Bogolan-inspired divider with 8 cycling variants.
 * Each renders a different bold African geometric pattern.
 */
export function BogolanDivider({ index = 0 }: { index?: number }) {
  const variant = DIVIDER_VARIANTS[index % DIVIDER_VARIANTS.length];

  return (
    <ScrollReveal>
      <div className="african-divider" role="separator" aria-hidden>
        <svg
          className="african-divider__svg"
          viewBox="0 0 800 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMid meet"
        >
          {variant === "diamonds" && <PatternDiamonds />}
          {variant === "zigzag" && <PatternZigzag />}
          {variant === "dots" && <PatternDots />}
          {variant === "chevron" && <PatternChevron />}
          {variant === "stars" && <PatternStars />}
          {variant === "waves" && <PatternWaves />}
          {variant === "tribal" && <PatternTribal />}
          {variant === "constellation" && <PatternConstellation />}
        </svg>
      </div>
    </ScrollReveal>
  );
}

/* ── 1. diamonds — losanges empilés ── */
function PatternDiamonds() {
  return (
    <>
      {Array.from({ length: 18 }).map((_, i) => {
        const cx = 22 + i * 44;
        return (
          <g key={i} opacity={0.2 + (i % 3) * 0.05}>
            <path
              d={`M${cx} 1 L${cx + 8} 9 L${cx} 17 L${cx - 8} 9 Z`}
              stroke="var(--color-stellar)"
              strokeWidth="0.9"
              fill="none"
            />
            <path
              d={`M${cx} 5 L${cx + 4} 9 L${cx} 13 L${cx - 4} 9 Z`}
              fill="var(--color-solar)"
              opacity="0.45"
            />
            <circle cx={cx} cy={9} r="1" fill="var(--color-stellar)" opacity="0.3" />
          </g>
        );
      })}
    </>
  );
}

/* ── 2. zigzag — double dent de scie ── */
function PatternZigzag() {
  const top = Array.from({ length: 41 })
    .map((_, i) => `${i * 20},${i % 2 === 0 ? 2 : 8}`)
    .join(" ");
  const bot = Array.from({ length: 41 })
    .map((_, i) => `${i * 20},${i % 2 === 0 ? 10 : 16}`)
    .join(" ");
  return (
    <>
      <polyline points={top} stroke="var(--color-stellar)" strokeWidth="0.9" fill="none" opacity="0.22" />
      <polyline points={bot} stroke="var(--color-solar)" strokeWidth="0.7" fill="none" opacity="0.16" />
    </>
  );
}

/* ── 3. dots — Points tribaux ── */
function PatternDots() {
  return (
    <>
      {Array.from({ length: 22 }).map((_, i) => {
        const cx = 18 + i * 36;
        const size = i % 5 === 0 ? 3 : i % 2 === 0 ? 1.8 : 1;
        const color = i % 5 === 0 ? "var(--color-solar)" : "var(--color-stellar)";
        return (
          <circle
            key={i}
            cx={cx}
            cy={9}
            r={size}
            fill={color}
            opacity={i % 5 === 0 ? 0.35 : 0.18}
          />
        );
      })}
    </>
  );
}

/* ── 4. chevron — flèches africaines ── */
function PatternChevron() {
  return (
    <>
      {Array.from({ length: 16 }).map((_, i) => {
        const cx = 25 + i * 50;
        return (
          <g key={i} opacity={0.2 + (i % 2) * 0.06}>
            <path
              d={`M${cx - 10} 2 L${cx} 16 L${cx + 10} 2`}
              stroke="var(--color-stellar)"
              strokeWidth="0.8"
              fill="none"
            />
            <path
              d={`M${cx - 6} 5 L${cx} 13 L${cx + 6} 5`}
              stroke="var(--color-solar)"
              strokeWidth="0.6"
              fill="none"
              opacity="0.55"
            />
            <circle cx={cx} cy={9} r="0.8" fill="var(--color-solar)" opacity="0.4" />
          </g>
        );
      })}
    </>
  );
}

/* ── 5. stars — étoiles à 8 branches ── */
function PatternStars() {
  return (
    <>
      {Array.from({ length: 12 }).map((_, i) => {
        const cx = 30 + i * 66;
        const isBig = i % 3 === 0;
        const r = isBig ? 6 : 3.5;
        return (
          <g key={i} opacity={isBig ? 0.28 : 0.15}>
            <line x1={cx - r} y1={9} x2={cx + r} y2={9} stroke={isBig ? "var(--color-solar)" : "var(--color-stellar)"} strokeWidth="0.7" />
            <line x1={cx} y1={9 - r} x2={cx} y2={9 + r} stroke={isBig ? "var(--color-solar)" : "var(--color-stellar)"} strokeWidth="0.7" />
            <line x1={cx - r * 0.6} y1={9 - r * 0.6} x2={cx + r * 0.6} y2={9 + r * 0.6} stroke={isBig ? "var(--color-stellar)" : "var(--color-solar)"} strokeWidth="0.4" />
            <line x1={cx + r * 0.6} y1={9 - r * 0.6} x2={cx - r * 0.6} y2={9 + r * 0.6} stroke={isBig ? "var(--color-stellar)" : "var(--color-solar)"} strokeWidth="0.4" />
            {isBig && <circle cx={cx} cy={9} r="1.5" fill="var(--color-solar)" opacity="0.5" />}
          </g>
        );
      })}
    </>
  );
}

/* ── 6. waves — ondulations marines africaines ── */
function PatternWaves() {
  const y1 = 9;
  const amplitude = 4;
  let d1 = "M0 " + y1;
  let d2 = "M0 " + y1;
  for (let x = 0; x <= 800; x += 40) {
    const cp1y = y1 + (x % 80 === 0 ? -amplitude : amplitude);
    const cp2y = y1 + (x % 80 === 0 ? amplitude : -amplitude);
    d1 += ` C${x + 10} ${cp1y}, ${x + 30} ${cp2y}, ${x + 40} ${y1}`;
    d2 += ` C${x + 10} ${cp1y + 2}, ${x + 30} ${cp2y + 2}, ${x + 40} ${y1 + 2}`;
  }
  return (
    <>
      <path d={d1} stroke="var(--color-stellar)" strokeWidth="0.8" fill="none" opacity="0.22" />
      <path d={d2} stroke="var(--color-solar)" strokeWidth="0.6" fill="none" opacity="0.15" />
    </>
  );
}

/* ── 7. tribal — triangles + losanges composés ── */
function PatternTribal() {
  return (
    <>
      {Array.from({ length: 10 }).map((_, i) => {
        const cx = 40 + i * 80;
        return (
          <g key={i} opacity={0.22}>
            {/* Central diamond */}
            <path
              d={`M${cx} 1 L${cx + 12} 9 L${cx} 17 L${cx - 12} 9 Z`}
              stroke="var(--color-solar)"
              strokeWidth="0.8"
              fill="var(--color-solar)"
              fillOpacity="0.08"
            />
            {/* Left triangle */}
            <path
              d={`M${cx - 28} 9 L${cx - 16} 3 L${cx - 16} 15 Z`}
              stroke="var(--color-stellar)"
              strokeWidth="0.6"
              fill="var(--color-stellar)"
              fillOpacity="0.06"
            />
            {/* Right triangle */}
            <path
              d={`M${cx + 28} 9 L${cx + 16} 3 L${cx + 16} 15 Z`}
              stroke="var(--color-stellar)"
              strokeWidth="0.6"
              fill="var(--color-stellar)"
              fillOpacity="0.06"
            />
            {/* Connecting bars */}
            <line x1={cx - 16} y1={9} x2={cx - 12} y2={9} stroke="var(--color-border)" strokeWidth="0.8" opacity="0.5" />
            <line x1={cx + 12} y1={9} x2={cx + 16} y2={9} stroke="var(--color-border)" strokeWidth="0.8" opacity="0.5" />
          </g>
        );
      })}
    </>
  );
}

/* ── 8. constellation — points connectés ── */
function PatternConstellation() {
  const nodes = [
    { x: 30, y: 5 }, { x: 80, y: 13 }, { x: 140, y: 6 },
    { x: 195, y: 14 }, { x: 260, y: 4 }, { x: 320, y: 12 },
    { x: 385, y: 7 }, { x: 440, y: 15 }, { x: 510, y: 5 },
    { x: 565, y: 11 }, { x: 630, y: 3 }, { x: 690, y: 13 },
    { x: 750, y: 8 },
  ];
  return (
    <>
      {nodes.map((n, i) => {
        if (i === nodes.length - 1) return null;
        const next = nodes[i + 1]!;
        return (
          <line
            key={`l-${i}`}
            x1={n.x} y1={n.y} x2={next.x} y2={next.y}
            stroke="var(--color-border)"
            strokeWidth="0.4"
            opacity="0.35"
          />
        );
      })}
      {nodes.map((n, i) => {
        const isBig = i % 4 === 0;
        return (
          <g key={`n-${i}`}>
            {isBig && (
              <circle cx={n.x} cy={n.y} r="3" fill="var(--color-stellar)" opacity="0.08" />
            )}
            <circle
              cx={n.x} cy={n.y}
              r={isBig ? 2 : 1}
              fill={isBig ? "var(--color-solar)" : "var(--color-stellar)"}
              opacity={isBig ? 0.35 : 0.2}
            />
          </g>
        );
      })}
    </>
  );
}

/**
 * Kente-inspired strip — woven horizontal band above footer.
 */
export function KenteStrip() {
  return (
    <div className="kente-strip" role="separator" aria-hidden>
      <svg
        className="kente-strip__svg"
        viewBox="0 0 1200 4"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <rect x="0" y="0" width="1200" height="1" fill="var(--color-solar)" opacity="0.2" />
        <rect x="0" y="1.5" width="1200" height="0.8" fill="var(--color-stellar)" opacity="0.16" />
        <rect x="0" y="3" width="1200" height="0.8" fill="var(--color-solar)" opacity="0.12" />
        {Array.from({ length: 60 }).map((_, i) => {
          const x = 10 + i * 20;
          const isSolar = i % 3 === 0;
          return (
            <rect
              key={i}
              x={x}
              y={isSolar ? 0 : 0.5}
              width="0.8"
              height={isSolar ? 4 : 3}
              fill={isSolar ? "var(--color-solar)" : "var(--color-stellar)"}
              opacity={isSolar ? 0.22 : 0.12}
            />
          );
        })}
      </svg>
    </div>
  );
}

/**
 * African grid overlay — diamond lattice background.
 */
export function AfricanGrid({ className = "" }: { className?: string }) {
  return (
    <div className={`african-grid ${className}`} aria-hidden>
      <svg
        className="african-grid__svg"
        viewBox="0 0 400 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="african-diamond-grid"
            x="0"
            y="0"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M20 2 L38 20 L20 38 L2 20 Z"
              stroke="var(--color-stellar)"
              strokeWidth="0.4"
              fill="none"
              opacity="0.5"
            />
            <path
              d="M20 10 L30 20 L20 30 L10 20 Z"
              stroke="var(--color-solar)"
              strokeWidth="0.3"
              fill="none"
              opacity="0.35"
            />
            <circle cx="20" cy="20" r="1" fill="var(--color-solar)" opacity="0.4" />
            <path d="M0 0 L8 0 L0 8 Z" fill="var(--color-stellar)" opacity="0.12" />
            <path d="M40 40 L32 40 L40 32 Z" fill="var(--color-stellar)" opacity="0.12" />
          </pattern>
        </defs>
        <rect width="400" height="400" fill="url(#african-diamond-grid)" />
      </svg>
    </div>
  );
}

/**
 * Ndébéle-inspired corner accent.
 */
export function NdébéleAccent({ position = "bottom-right" }: { position?: "bottom-right" | "bottom-left" | "top-right" | "top-left" }) {
  const posClass =
    position === "bottom-right"
      ? "african-accent--br"
      : position === "bottom-left"
        ? "african-accent--bl"
        : position === "top-right"
          ? "african-accent--tr"
          : "african-accent--tl";

  return (
    <div className={`african-accent ${posClass}`} aria-hidden>
      <svg
        width="48"
        height="48"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M48 48 L48 32 L32 48 Z" fill="var(--color-solar)" opacity="0.2" />
        <path d="M48 48 L48 38 L38 48 Z" fill="var(--color-stellar)" opacity="0.18" />
        <path d="M48 48 L48 44 L44 48 Z" fill="var(--color-solar)" opacity="0.25" />
        <line x1="30" y1="48" x2="48" y2="30" stroke="var(--color-solar)" strokeWidth="0.5" opacity="0.3" />
      </svg>
    </div>
  );
}
