import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Calendar,
  Camera,
  Globe2,
  Map,
  Radar,
  Rocket,
  Search,
  BarChart3,
  Users,
  Shield,
  Zap,
  ChevronRight,
  ArrowUp,
  Send,
  Sparkles,
  Satellite,
  Star,
  Radio,
  TrendingUp,
  Globe,
  Orbit,
  ChevronLeft,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { CountUp } from "~/components/count-up";
import { ScrollReveal } from "~/components/ui/scroll-reveal";
import { Starfield } from "~/components/ui/starfield";
import { useMagneticTilt } from "~/hooks/use-magnetic-tilt";
import { useSparkleParticles } from "~/hooks/use-sparkle-particles";
import { AfSASection } from "~/components/home/afsa-section";
import { barometreQueryOptions } from "~/lib/barometre";
import { MemberNationsSection } from "./member-nations-section";
import { InstitutionalMetricsSection } from "./institutional-metrics-section";
import { UpcomingEventsSection } from "./upcoming-events-section";
import { RecentPublicationsSection } from "./recent-publications-section";
import { DiplomaticCtaSection } from "./diplomatic-cta-section";
import { BogolanDivider, AfricanGrid } from "~/components/ui/african-patterns";

/* ─── Sub-components ─── */

function AnimatedTitle({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <span className="block">
      {words.map((word, i) => (
        <span
          key={`${word}-${i}`}
          className="hero-word"
          style={{ animationDelay: `${150 + i * 80}ms` }}
        >
          {word}{" "}
        </span>
      ))}
    </span>
  );
}

let dividerIndex = 0;

function SectionDivider() {
  const idx = dividerIndex++;
  if (dividerIndex > 100) dividerIndex = 0;
  return <BogolanDivider index={idx} />;
}

const heroScenes = [
  "/video_scenes_pour_le_hero_homme/1.mp4",
  "/video_scenes_pour_le_hero_homme/1~2.mp4",
  "/video_scenes_pour_le_hero_homme/2.mp4",
  "/video_scenes_pour_le_hero_homme/3.mp4",
  "/video_scenes_pour_le_hero_homme/4.mp4",
  "/video_scenes_pour_le_hero_homme/5.mp4",
  "/video_scenes_pour_le_hero_homme/6.mp4",
  "/video_scenes_pour_le_hero_homme/7.mp4",
  "/video_scenes_pour_le_hero_homme/8.mp4",
  "/video_scenes_pour_le_hero_homme/9.mp4",
  "/video_scenes_pour_le_hero_homme/10.mp4",
  "/video_scenes_pour_le_hero_homme/11.mp4",
  "/video_scenes_pour_le_hero_homme/12.mp4",
  "/video_scenes_pour_le_hero_homme/13.mp4",
];

function HeroVideo({ onSize }: { onSize?: (w: number, h: number) => void }) {
  const [active, setActive] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    const onEnded = () => {
      setActive((p) => (p + 1) % heroScenes.length);
    };

    vid.addEventListener("ended", onEnded);
    return () => vid.removeEventListener("ended", onEnded);
  }, [active]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.src = heroScenes[active]!;
    vid.load();
    vid.play().catch(() => {});
  }, [active]);

  // Report native video dimensions so the section can match them
  const handleLoadedMetadata = () => {
    const vid = videoRef.current;
    if (vid && onSize) onSize(vid.videoWidth, vid.videoHeight);
  };

  return (
    <div className="absolute inset-0 overflow-hidden bg-void">
      <video
        ref={videoRef}
        className="absolute inset-0 size-full object-contain"
        muted
        playsInline
        preload="auto"
        onLoadedMetadata={handleLoadedMetadata}
      />
      {/* Overlays for text readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-void/50 via-void/20 to-void/70" />
      <div className="absolute inset-0 bg-gradient-to-r from-void/30 via-transparent to-void/30" />
    </div>
  );
}

function OrbitalRings() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
      <div className="orbital-ring size-[320px] sm:size-[420px] md:size-[520px]" />
      <div className="orbital-ring orbital-ring--2 absolute size-[220px] sm:size-[300px] md:size-[380px]" />
    </div>
  );
}

function MouseGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = glowRef.current;
    if (!el) return;
    let x = 0, y = 0, tx = 0, ty = 0;

    const onMove = (e: MouseEvent) => {
      tx = e.clientX;
      ty = e.clientY;
    };

    function tick() {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      requestAnimationFrame(tick);
    }

    window.addEventListener("mousemove", onMove, { passive: true });
    const raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={glowRef} className="mouse-glow hidden lg:block" />;
}

function HeroSparkles() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useSparkleParticles(sectionRef);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-20"
      />
      <section ref={sectionRef} className="relative overflow-hidden bg-cosmos">
        {/* Hero content will be passed as children via wrapper */}
      </section>
    </>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  body,
  delay = 0,
  span2 = false,
}: {
  icon: typeof Globe2;
  title: string;
  body: string;
  delay?: number;
  span2?: boolean;
}) {
  const tilt = useMagneticTilt(4);

  return (
    <ScrollReveal delay={delay}>
      <div
        ref={tilt.ref}
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        className={`magnetic-tilt h-full ${span2 ? "sm:col-span-2" : ""}`}
      >
        <div className="group glass-panel specular-surface flex h-full flex-col gap-4 rounded-2xl p-6 transition-all duration-300 hover:border-stellar/30 hover:shadow-[0_16px_48px_rgba(0,0,0,0.3)]">
          <div className="flex size-12 items-center justify-center rounded-xl border border-border/70 bg-surface-2/80 text-stellar transition-all duration-300 group-hover:border-stellar/50 group-hover:bg-stellar/10 group-hover:shadow-[0_0_24px_rgba(79,124,255,0.15)]">
            <Icon className="size-6 transition-transform duration-300 group-hover:scale-110" />
          </div>
          <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
          <p className="text-sm leading-relaxed text-muted">{body}</p>
        </div>
      </div>
    </ScrollReveal>
  );
}

function PillarCard({
  to,
  params,
  icon: Icon,
  title,
  body,
}: {
  to: "/directory" | "/map" | "/events" | "/entity/$slug";
  params?: { slug: string };
  icon: typeof Globe2;
  title: string;
  body: string;
}) {
  const tilt = useMagneticTilt(5);

  return (
    <div
      ref={tilt.ref}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
      className="magnetic-tilt h-full"
    >
      <Link
        to={to}
        params={params}
        className="group glass-panel specular-surface flex h-full flex-col gap-3 rounded-2xl p-6 transition-all duration-300 hover:border-solar/35 hover:shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
      >
        <div className="flex size-11 items-center justify-center rounded-xl border border-border/70 bg-surface-2/80 text-solar transition-all duration-300 group-hover:border-solar/40 group-hover:shadow-[0_0_20px_rgba(232,201,122,0.2)] group-hover:text-solar-dim">
          <Icon className="size-5 transition-transform duration-300 group-hover:scale-110" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
          <ArrowRight className="size-4 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-solar" />
        </div>
        <p className="text-sm leading-relaxed text-muted">{body}</p>
      </Link>
    </div>
  );
}

function StepCard({
  number,
  icon: Icon,
  title,
  body,
}: {
  number: string;
  icon: typeof Rocket;
  title: string;
  body: string;
}) {
  return (
    <div className="relative flex flex-col items-center text-center">
      <div className="mb-4 flex size-16 items-center justify-center rounded-2xl border border-solar/20 bg-solar/5 transition-all duration-300 hover:border-solar/40 hover:bg-solar/10 hover:shadow-[0_0_24px_rgba(232,201,122,0.1)]">
        <Icon className="size-7 text-solar" />
      </div>
      <span className="mb-2 font-display text-xs font-bold uppercase tracking-widest text-solar-dim">
        {number}
      </span>
      <h3 className="mb-2 font-display text-lg font-semibold text-ink">{title}</h3>
      <p className="max-w-xs text-sm leading-relaxed text-muted">{body}</p>
    </div>
  );
}

function LogosSection({ items }: { items: string[] }) {
  const doubled = [...items, ...items];
  return (
    <div className="overflow-hidden">
      <div className="logos-marquee">
        {doubled.map((item, i) => (
          <span
            key={`${item}-${i}`}
            className="flex-shrink-0 whitespace-nowrap rounded-full border border-border/50 bg-surface/40 px-5 py-2 text-sm font-medium text-muted/80 backdrop-blur-sm transition-colors duration-300 hover:border-stellar/30 hover:text-ink"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function FloatingCta() {
  const [visible, setVisible] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <Link
      to="/directory"
      className={`floating-cta btn-primary magnetic-cta inline-flex h-12 items-center gap-2 rounded-xl bg-solar px-5 font-semibold text-night shadow-lg ${visible ? "visible" : ""}`}
    >
      {t("hero.cta_explore")}
      <ArrowRight className="size-4" />
    </Link>
  );
}

/* ─── Live Ticker ─── */

function LiveTicker() {
  const { t } = useTranslation();

  const items = [
    { icon: Satellite, text: t("home.ticker_1"), color: "text-stellar" },
    { icon: Globe, text: t("home.ticker_2"), color: "text-solar" },
    { icon: Radio, text: t("home.ticker_3"), color: "text-stellar" },
    { icon: Orbit, text: t("home.ticker_4"), color: "text-solar" },
    { icon: TrendingUp, text: t("home.ticker_5"), color: "text-stellar" },
    { icon: Rocket, text: t("home.ticker_6"), color: "text-solar" },
  ];

  const doubled = [...items, ...items];

  return (
    <div className="relative overflow-hidden border-y border-border/30 bg-surface/20 py-3 backdrop-blur-sm">
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-void to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-void to-transparent" />
      <div className="ticker-track">
        {doubled.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="ticker-item text-sm text-muted/80">
              <span className={`ticker-dot ${item.color}`} />
              <Icon className={`size-3.5 ${item.color}`} />
              <span>{item.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Growth Bar ─── */

function GrowthBar() {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="mx-auto max-w-xl">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="text-muted">{t("home.growth_label")}</span>
        <span className="font-display font-semibold text-solar">72%</span>
      </div>
      <div className="growth-bar-track">
        <div
          className={`growth-bar-fill ${visible ? "visible" : ""}`}
          style={{ "--growth-progress": "0.72" } as React.CSSProperties}
        />
      </div>
      <p className="mt-2 text-xs text-muted/60">{t("home.growth_hint")}</p>
    </div>
  );
}

/* ─── Testimonials ─── */

function ProfileAvatar({
  name,
  avatarUrl,
  size = "md",
}: {
  name: string;
  avatarUrl?: string;
  size?: "sm" | "md" | "lg";
}) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2);

  const gradients = [
    "from-stellar/30 to-solar/20",
    "from-solar/30 to-stellar/20",
    "from-stellar-dim/25 to-solar-dim/15",
  ];
  const gradient = gradients[name.length % gradients.length];

  const sizes = {
    sm: "size-12 text-sm",
    md: "size-16 text-base",
    lg: "size-20 text-xl",
  };

  return (
    <div className={`relative ${sizes[size]}`}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className="size-full rounded-full object-cover ring-2 ring-border/60 transition-all duration-300 group-hover:ring-solar/30"
        />
      ) : (
        <div
      className={`flex size-full items-center justify-center rounded-full bg-gradient-to-br ${gradient} font-display font-bold text-ink ring-2 ring-border/60 transition-all duration-300 group-hover:ring-solar/30`}
        >
          {initials}
        </div>
      )}
      <div className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-surface bg-green-400" />
    </div>
  );
}

function SpaceCarousel({ items }: { items: Array<{ quote: string; author: string; role: string; organization?: string; event: string; photoUrl: string }> }) {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState<"left" | "right">("right");
  const [warping, setWarping] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const navigate = useCallback((next: number) => {
    setDirection(next > active ? "right" : "left");
    setWarping(true);
    setTimeout(() => {
      setActive(next);
      setBurstKey((k) => k + 1);
      setTimeout(() => setWarping(false), 600);
    }, 200);
  }, [active]);

  useEffect(() => {
    const id = setInterval(() => navigate((active + 1) % items.length), 8000);
    return () => clearInterval(id);
  }, [items.length, navigate, active]);

  const item = items[active]!;
  const photoOnRight = active % 2 === 0;

  const burstParticles = Array.from({ length: 12 }, (_, i) => ({
    angle: (i * 30) * (Math.PI / 180),
    dist: 40 + Math.random() * 60,
  }));

  return (
    <div className="space-carousel relative">
      {/* Warp streaks */}
      {[15, 30, 50, 70, 85].map((left, i) => (
        <div
          key={i}
          className="warp-streak"
          style={{ left: `${left}%`, animationDelay: `${i * 50}ms` }}
          data-warp={warping}
        />
      ))}

      {/* Star burst */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-20" key={burstKey}>
        {burstParticles.map((p, i) => (
          <div
            key={i}
            className="star-burst-particle"
            style={{
              "--tx": `${Math.cos(p.angle) * p.dist}px`,
              "--ty": `${Math.sin(p.angle) * p.dist}px`,
            } as React.CSSProperties}
            data-burst={warping}
          />
        ))}
      </div>

      {/* Card */}
      <div className="relative min-h-[400px] sm:min-h-[360px]">
        <div
          key={active}
          className={`space-carousel-card ${photoOnRight ? "slide-enter-from-right" : "slide-enter-from-left"}`}
          data-active="true"
        >
          <div className="group relative mx-auto flex max-w-4xl overflow-visible rounded-3xl border border-white/[0.06] bg-gradient-to-br from-white/[0.04] via-white/[0.02] to-white/[0.04] shadow-[0_8px_60px_-12px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-500 hover:border-white/[0.1] hover:shadow-[0_20px_80px_-15px_rgba(0,0,0,0.6)]">
            {/* Photo side */}
            <div className="relative hidden w-[42%] shrink-0 sm:block">
              {/* Spatial effects (overflow outside card) */}
              <div className="photo-glow" />
              <div className="photo-orbital-ring" />
              <div className="photo-orbital-ring photo-orbital-ring--2" />
              <div className="photo-orbit-dot photo-orbit-dot--1" />
              <div className="photo-orbit-dot photo-orbit-dot--2" />
              <div className="photo-orbit-dot photo-orbit-dot--3" />
              <div className="photo-corner photo-corner--tl" />
              <div className="photo-corner photo-corner--tr" />
              <div className="photo-corner photo-corner--bl" />
              <div className="photo-corner photo-corner--br" />
              <div className="photo-scan-line" />
              {/* Photo */}
              <div className="relative m-3 h-[calc(100%-24px)] overflow-hidden rounded-2xl">
                <img
                  src={item.photoUrl}
                  alt={item.author}
                  className="photo-parallax size-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/60" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              </div>
              {/* Event badge */}
              <div className="absolute bottom-6 left-6 right-6">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5 text-[0.65rem] font-medium uppercase tracking-widest text-white/90 backdrop-blur-md">
                  <div className="size-1.5 rounded-full bg-solar animate-pulse" />
                  {item.event}
                </div>
              </div>
            </div>
            {/* Quote side */}
            <div className="relative flex flex-1 flex-col justify-between p-8 sm:p-10">
              {/* Decorative quote mark */}
              <div className="pointer-events-none absolute -left-2 -top-4 font-display text-[8rem] leading-none text-gradient opacity-[0.04] select-none">
                &ldquo;
              </div>
              {/* Top accent line */}
              <div className="absolute left-8 right-8 top-0 h-px bg-gradient-to-r from-transparent via-solar/20 to-transparent sm:left-10 sm:right-10" />
              <div className="relative z-10 flex flex-1 flex-col">
                {/* Mobile event badge */}
                <div className="mb-6 inline-flex items-center gap-2 self-start rounded-full border border-stellar/15 bg-stellar/[0.06] px-4 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-stellar-dim/80 sm:hidden">
                  <Calendar className="size-3 opacity-70" />
                  {item.event}
                </div>
                {/* Quote */}
                <blockquote className="mb-8 flex-1 text-[1.2rem] leading-[1.9] text-ink/80 italic sm:text-[1.4rem]">
                  <span className="mr-1 text-solar/40">&ldquo;</span>
                  {item.quote}
                  <span className="ml-1 text-solar/40">&rdquo;</span>
                </blockquote>
                {/* Author */}
                <div className="flex items-center gap-5 border-t border-white/[0.06] pt-7">
                  <div className="relative">
                    <img
                      src={item.photoUrl}
                      alt={item.author}
                      className="size-14 rounded-2xl object-cover ring-2 ring-white/[0.08] transition-all duration-300 group-hover:ring-solar/30"
                    />
                    <div className="absolute -bottom-1 -right-1 size-4 rounded-full border-2 border-surface bg-green-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-[0.95rem] font-semibold text-ink/95 tracking-wide">
                      {item.author}
                    </p>
                    <p className="mt-0.5 text-[0.8rem] text-muted/80">{item.role}</p>
                    {item.organization && (
                      <p className="mt-1 text-[0.6rem] font-bold uppercase tracking-[0.2em] text-solar/50">
                        {item.organization}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="mt-10 flex items-center justify-center gap-6">
        <button
          onClick={() => navigate((active - 1 + items.length) % items.length)}
          className="flex size-10 items-center justify-center rounded-full border border-border/40 bg-white/5 text-muted backdrop-blur-sm transition-all duration-300 hover:border-solar/40 hover:text-solar hover:shadow-[0_0_20px_rgba(232,201,122,0.2)]"
        >
          <ChevronLeft className="size-5" />
        </button>

        {/* Orbital dots */}
        <div className="relative flex items-center gap-3">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => navigate(i)}
              className="group relative"
            >
              <div
                className={`h-2 rounded-full transition-all duration-500 ${
                  i === active
                    ? "w-10 bg-gradient-to-r from-solar to-stellar shadow-[0_0_12px_rgba(232,201,122,0.5)]"
                    : "w-2 bg-border hover:bg-stellar/50"
                }`}
              />
              {i === active && (
                <div className="absolute -inset-1 rounded-full bg-solar/20 blur-sm" />
              )}
            </button>
          ))}
        </div>

        <button
          onClick={() => navigate((active + 1) % items.length)}
          className="flex size-10 items-center justify-center rounded-full border border-border/40 bg-white/5 text-muted backdrop-blur-sm transition-all duration-300 hover:border-solar/40 hover:text-solar hover:shadow-[0_0_20px_rgba(232,201,122,0.2)]"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      {/* Slide counter */}
      <div className="mt-4 text-center font-display text-xs tracking-widest text-muted/60">
        {String(active + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
      </div>
    </div>
  );
}

function TestimonialsSection() {
  const { t } = useTranslation();

  const testimonials = [
    {
      quote: t("home.testimonial_1_quote"),
      author: t("home.testimonial_1_author"),
      role: t("home.testimonial_1_role"),
      organization: "AfSA",
      event: "Sommet Spatial Africain — Addis-Abeba 2025",
      photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=700&fit=crop",
    },
    {
      quote: t("home.testimonial_2_quote"),
      author: t("home.testimonial_2_author"),
      role: t("home.testimonial_2_role"),
      organization: "UGSS",
      event: "Conférence ISU — Accra 2024",
      photoUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=600&h=700&fit=crop",
    },
    {
      quote: t("home.testimonial_3_quote"),
      author: t("home.testimonial_3_author"),
      role: t("home.testimonial_3_role"),
      organization: "OrbitTech KE",
      event: "Africa Space Forum — Nairobi 2025",
      photoUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=600&h=700&fit=crop",
    },
    {
      quote: t("home.testimonial_4_quote"),
      author: t("home.testimonial_4_author"),
      role: t("home.testimonial_4_role"),
      organization: "CSB",
      event: "Congrès Spatial Ouaga — Ouagadougou 2024",
      photoUrl: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=600&h=700&fit=crop",
    },
    {
      quote: t("home.testimonial_5_quote"),
      author: t("home.testimonial_5_author"),
      role: t("home.testimonial_5_role"),
      organization: "IES-Rwanda",
      event: "African Space Education Summit — Kigali 2025",
      photoUrl: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=600&h=700&fit=crop",
    },
    {
      quote: t("home.testimonial_6_quote"),
      author: t("home.testimonial_6_author"),
      role: t("home.testimonial_6_role"),
      organization: "SenSpace",
      event: "Africa Tech Summit — Dakar 2025",
      photoUrl: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=600&h=700&fit=crop",
    },
  ];

  return <SpaceCarousel items={testimonials} />;
}

/* ─── Newsletter ─── */

/* ─── Timeline ─── */

function TimelineSection() {
  const { t } = useTranslation();
  const milestones = [
    { year: t("home.timeline_m1_year"), title: t("home.timeline_m1_title"), desc: t("home.timeline_m1_desc"), icon: Satellite, color: "solar" },
    { year: t("home.timeline_m2_year"), title: t("home.timeline_m2_title"), desc: t("home.timeline_m2_desc"), icon: Globe2, color: "stellar" },
    { year: t("home.timeline_m3_year"), title: t("home.timeline_m3_title"), desc: t("home.timeline_m3_desc"), icon: Radio, color: "solar" },
    { year: t("home.timeline_m4_year"), title: t("home.timeline_m4_title"), desc: t("home.timeline_m4_desc"), icon: Radar, color: "stellar" },
    { year: t("home.timeline_m5_year"), title: t("home.timeline_m5_title"), desc: t("home.timeline_m5_desc"), icon: Rocket, color: "solar" },
    { year: t("home.timeline_m6_year"), title: t("home.timeline_m6_title"), desc: t("home.timeline_m6_desc"), icon: Star, color: "stellar" },
  ];

  return (
    <div className="relative">
      {/* Central line with gradient */}
      <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2">
        <div className="h-full bg-gradient-to-b from-stellar/40 via-solar/30 to-stellar/40" />
        <div className="absolute inset-0 h-full w-px bg-gradient-to-b from-stellar/20 via-solar/10 to-stellar/20 blur-sm" />
      </div>

      <div className="space-y-16">
        {milestones.map((m, i) => {
          const isLeft = i % 2 === 0;
          const Icon = m.icon;
          return (
            <ScrollReveal key={i} delay={i * 120}>
              <div className={`relative flex items-center gap-6 sm:gap-10 ${isLeft ? "flex-row" : "flex-row-reverse"}`}>
                {/* Content */}
                <div className={`flex-1 ${isLeft ? "text-right" : "text-left"}`}>
                  <div className={`timeline-card glass-panel inline-block rounded-2xl px-6 py-6 sm:px-8 sm:py-7 ${isLeft ? "ml-auto" : "mr-auto"} max-w-md`}>
                    <div className={`mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[0.6rem] font-bold uppercase tracking-[0.2em] ${
                      m.color === "solar" ? "bg-solar/10 text-solar" : "bg-stellar/10 text-stellar-dim"
                    }`}>
                      <Icon className="size-3" />
                      {m.year}
                    </div>
                    <h4 className="font-display mb-2 text-lg font-semibold text-ink sm:text-xl">{m.title}</h4>
                    <p className="text-sm leading-relaxed text-muted/80">{m.desc}</p>
                  </div>
                </div>
                {/* Node */}
                <div className="timeline-node relative z-10 flex size-5 shrink-0 items-center justify-center">
                  <div className={`absolute size-8 rounded-full ${
                    m.color === "solar" ? "bg-solar/15" : "bg-stellar/15"
                  } animate-ping`} style={{ animationDuration: `${3 + i * 0.5}s` }} />
                  <div className={`relative size-3.5 rounded-full ring-[3px] ring-void ${
                    m.color === "solar" ? "bg-solar shadow-[0_0_12px_rgba(232,201,122,0.5)]" : "bg-stellar shadow-[0_0_12px_rgba(79,124,255,0.5)]"
                  }`} />
                </div>
                {/* Empty space */}
                <div className="flex-1" />
              </div>
            </ScrollReveal>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Impact / SDGs ─── */

function ImpactSection() {
  const { t } = useTranslation();
  const impacts = [
    { key: "g1", icon: Globe2, color: "text-green-400", accent: "#4ade80", fill: 0.85 },
    { key: "g2", icon: Shield, color: "text-red-400", accent: "#f87171", fill: 0.72 },
    { key: "g3", icon: Radar, color: "text-blue-400", accent: "#60a5fa", fill: 0.90 },
    { key: "g4", icon: Users, color: "text-purple-400", accent: "#c084fc", fill: 0.65 },
  ];

  return (
    <div>
      <div className="grid gap-6 sm:grid-cols-2">
        {impacts.map((item, i) => (
          <ScrollReveal key={item.key} delay={i * 100}>
            <div className="impact-card glass-panel specular-surface group relative overflow-hidden rounded-2xl p-6 transition-all duration-400 hover:border-white/[0.08] hover:shadow-[0_16px_48px_rgba(0,0,0,0.3)]" style={{ "--accent-color": item.accent } as React.CSSProperties}>
              <div className="flex items-start gap-5">
                <div className={`shrink-0 rounded-xl bg-white/[0.04] p-3.5 transition-all duration-300 group-hover:scale-110 group-hover:bg-white/[0.06] ${item.color}`}>
                  <item.icon className="size-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display mb-2 text-lg font-semibold text-ink">
                    {t(`home.impact_${item.key}_title`)}
                  </h4>
                  <p className="mb-5 text-sm leading-relaxed text-muted/80">
                    {t(`home.impact_${item.key}_desc`)}
                  </p>
                  <div className="flex items-baseline gap-3 mb-3">
                    <span className="impact-counter font-display text-4xl font-bold">
                      {t(`home.impact_${item.key}_stat`)}
                    </span>
                    <span className="text-xs font-medium uppercase tracking-wider text-muted/60">
                      {t(`home.impact_${item.key}_stat_label`)}
                    </span>
                  </div>
                  <div className="impact-bar">
                    <div className="impact-bar-fill" style={{ "--fill": item.fill } as React.CSSProperties} />
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* SDGs */}
      <div className="mt-14">
        <ScrollReveal>
          <div className="mb-8 flex items-center justify-center gap-3">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-border/40" />
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-stellar-dim">
              {t("home.sdg_label")}
            </p>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-border/40" />
          </div>
          <p className="mb-8 text-center text-sm text-muted/70">
            {t("home.sdg_title")}
          </p>
        </ScrollReveal>
        <div className="flex flex-wrap justify-center gap-3">
          {[2, 3, 4, 9, 13, 17].map((num, i) => (
            <ScrollReveal key={num} delay={i * 60}>
              <div className="group flex items-center gap-3 rounded-xl border border-white/[0.04] bg-white/[0.02] px-5 py-3 transition-all duration-300 hover:border-solar/20 hover:bg-white/[0.04] hover:shadow-[0_4px_20px_rgba(232,201,122,0.08)]">
                <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-solar/15 to-stellar/10 font-display text-sm font-bold text-solar transition-all duration-300 group-hover:scale-110 group-hover:from-solar/25 group-hover:to-stellar/15">
                  {num}
                </div>
                <span className="text-sm text-muted/80 transition-colors group-hover:text-ink">{t(`home.sdg_${num}`)}</span>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Africa Space Map ─── */

function AfricaMapSection() {
  const { t } = useTranslation();
  const sites = [
    { name: "Kourou (CSG)", x: 28, y: 42, type: "launch" as const },
    { name: "Kigali Hub", x: 58, y: 58, type: "hub" as const },
    { name: "Le Caire", x: 55, y: 25, type: "research" as const },
    { name: "Abuja", x: 35, y: 45, type: "research" as const },
    { name: "Nairobi", x: 62, y: 55, type: "tracking" as const },
    { name: "Dakar", x: 22, y: 38, type: "tracking" as const },
    { name: "Addis-Abeba", x: 60, y: 48, type: "hub" as const },
    { name: "Alger", x: 40, y: 22, type: "launch" as const },
  ];

  const connections = [
    { from: 0, to: 1 },
    { from: 1, to: 3 },
    { from: 2, to: 4 },
    { from: 5, to: 0 },
    { from: 6, to: 1 },
    { from: 7, to: 2 },
  ];

  return (
    <div className="glass-panel relative mx-auto max-w-5xl overflow-hidden rounded-3xl p-1">
      <div className="map-container relative overflow-hidden rounded-2xl">
        {/* Grid */}
        <div className="absolute inset-0 bg-grid opacity-15" />
        {/* Ambient glows */}
        <div className="absolute left-[25%] top-[35%] size-[200px] rounded-full bg-stellar/4 blur-[60px]" />
        <div className="absolute left-[55%] top-[50%] size-[250px] rounded-full bg-solar/4 blur-[80px]" />
        <div className="absolute left-[40%] top-[20%] size-[150px] rounded-full bg-stellar/3 blur-[50px]" />

        {/* Map area */}
        <div className="relative aspect-[16/10] w-full">
          {/* Connections */}
          <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {connections.map((c, i) => {
               const from = sites[c.from]!;
               const to = sites[c.to]!;
              return (
                <line
                  key={i}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="url(#connectionGrad)"
                  strokeWidth="0.15"
                  opacity="0.4"
                  className="map-connection"
                  style={{ animationDelay: `${i * 0.5}s` }}
                />
              );
            })}
            <defs>
              <linearGradient id="connectionGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#4f7cff" />
                <stop offset="100%" stopColor="#e8c97a" />
              </linearGradient>
            </defs>
          </svg>

          {/* Sites */}
          {sites.map((site, i) => {
            const colors = {
              launch: { bg: "bg-solar", glow: "rgba(232,201,122,0.6)", ring: "border-solar/40", label: "Lancement" },
              hub: { bg: "bg-stellar", glow: "rgba(79,124,255,0.6)", ring: "border-stellar/40", label: "Hub" },
              research: { bg: "bg-green-400", glow: "rgba(74,222,128,0.5)", ring: "border-green-400/40", label: "Recherche" },
              tracking: { bg: "bg-purple-400", glow: "rgba(192,132,252,0.5)", ring: "border-purple-400/40", label: "Suivi" },
            };
            const c = colors[site.type];
            return (
              <div
                key={i}
                className="group absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${site.x}%`, top: `${site.y}%` }}
              >
                {/* Outer pulse */}
                <div className={`absolute -inset-3 rounded-full ${c.bg}/20 animate-ping`} style={{ animationDuration: `${2.5 + i * 0.3}s` }} />
                {/* Ring */}
                <div className={`absolute -inset-1.5 rounded-full border ${c.ring} opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:scale-125`} />
                {/* Dot */}
                <div className={`relative size-3 rounded-full ${c.bg}`} style={{ boxShadow: `0 0 10px ${c.glow}` }} />
                {/* Tooltip */}
                <div className="pointer-events-none absolute left-1/2 top-full z-20 mt-3 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/[0.08] bg-surface/95 px-4 py-2.5 text-xs shadow-xl backdrop-blur-md opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-1">
                  <p className="font-display font-semibold text-ink">{site.name}</p>
                  <p className={`mt-0.5 text-[0.6rem] font-bold uppercase tracking-[0.15em] ${
                    site.type === "launch" ? "text-solar" : site.type === "hub" ? "text-stellar-dim" : site.type === "research" ? "text-green-400" : "text-purple-400"
                  }`}>
                    {c.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/[0.04] px-6 py-4">
          {[
            { color: "bg-solar", label: "Lancement" },
            { color: "bg-stellar", label: "Hub" },
            { color: "bg-green-400", label: "Recherche" },
            { color: "bg-purple-400", label: "Suivi" },
          ].map((l) => (
            <div key={l.label} className="flex items-center gap-2">
              <div className={`size-2 rounded-full ${l.color}`} />
              <span className="text-[0.65rem] uppercase tracking-wider text-muted/60">{l.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Blog / Actualités ─── */

function BlogSection() {
  const { t } = useTranslation();
  const posts = [
    { key: "1", color: "from-stellar/25 to-stellar/5", featured: true },
    { key: "2", color: "from-solar/25 to-solar/5", featured: false },
    { key: "3", color: "from-green-400/20 to-green-400/5", featured: false },
  ];

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post, i) => (
        <ScrollReveal key={post.key} delay={i * 80}>
          <div className={`blog-card glass-panel specular-surface group relative flex h-full flex-col overflow-hidden rounded-2xl transition-all duration-400 hover:shadow-[0_20px_60px_rgba(0,0,0,0.3)] ${post.featured ? "sm:col-span-2 lg:col-span-2" : ""}`}>
            {/* Image header */}
            <div className={`relative overflow-hidden ${post.featured ? "h-48 sm:h-56" : "h-36"}`}>
              <div className={`absolute inset-0 bg-gradient-to-br ${post.color}`} />
              <div className="absolute inset-0 bg-grid opacity-10" />
              {/* Floating particles */}
              <div className="absolute left-[20%] top-[30%] size-1 rounded-full bg-white/30 animate-pulse" style={{ animationDuration: "3s" }} />
              <div className="absolute left-[70%] top-[60%] size-1.5 rounded-full bg-white/20 animate-pulse" style={{ animationDuration: "4s", animationDelay: "1s" }} />
              <div className="absolute left-[40%] top-[70%] size-1 rounded-full bg-white/25 animate-pulse" style={{ animationDuration: "2.5s", animationDelay: "0.5s" }} />
              {/* Category badge */}
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[0.6rem] font-bold uppercase tracking-[0.15em] text-white/80 backdrop-blur-sm">
                <div className="size-1 rounded-full bg-solar animate-pulse" />
                {t(`home.blog_${post.key}_category`)}
              </div>
            </div>
            {/* Content */}
            <div className="flex flex-1 flex-col p-6">
              <div className="mb-3 flex items-center gap-2">
                <div className="h-px flex-1 bg-gradient-to-r from-border/40 to-transparent" />
                <p className="text-[0.65rem] font-medium text-muted/50">{t(`home.blog_${post.key}_date`)}</p>
              </div>
              <h4 className={`font-display mb-4 flex-1 font-semibold leading-snug text-ink transition-colors duration-300 group-hover:text-solar-dim ${post.featured ? "text-xl sm:text-2xl" : "text-base"}`}>
                {t(`home.blog_${post.key}_title`)}
              </h4>
              <div className="flex items-center gap-2 text-xs font-medium text-stellar-dim transition-all duration-300 group-hover:gap-3">
                <span>Lire la suite</span>
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1.5" />
              </div>
            </div>
          </div>
        </ScrollReveal>
      ))}
    </div>
  );
}

/* ─── Video / Demo ─── */

function DemoSection() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState(0);
  const tabs = [
    { label: "Annuaire", icon: Search },
    { label: "Carte", icon: Map },
    { label: "Événements", icon: Calendar },
    { label: "Analytics", icon: BarChart3 },
  ];

  useEffect(() => {
    const id = setInterval(() => setActiveTab((p) => (p + 1) % tabs.length), 5000);
    return () => clearInterval(id);
  }, [tabs.length]);

  return (
    <div className="demo-window mx-auto max-w-4xl">
      {/* Title bar */}
      <div className="demo-titlebar">
        <div className="demo-dot demo-dot--red" />
        <div className="demo-dot demo-dot--yellow" />
        <div className="demo-dot demo-dot--green" />
        <div className="ml-4 flex-1 text-center">
          <span className="text-[0.65rem] font-medium text-muted/40">africaspace.com</span>
        </div>
      </div>
      {/* Content */}
      <div className="demo-content relative aspect-video bg-gradient-to-br from-void via-surface to-night">
        <div className="absolute inset-0 bg-grid opacity-10" />
        {/* Ambient glows */}
        <div className="absolute left-[20%] top-[30%] size-[150px] rounded-full bg-stellar/5 blur-[50px]" />
        <div className="absolute right-[20%] bottom-[30%] size-[150px] rounded-full bg-solar/5 blur-[50px]" />

        {/* Mockup UI */}
        <div className="absolute inset-4 sm:inset-8">
          {/* Tabs */}
          <div className="mb-4 flex gap-2 sm:mb-6">
            {tabs.map((tab, i) => {
              const Icon = tab.icon;
              return (
                <button
                  key={i}
                  onClick={() => setActiveTab(i)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.65rem] font-medium transition-all duration-300 sm:px-4 sm:py-2 sm:text-xs ${
                    i === activeTab
                      ? "bg-solar/15 text-solar border border-solar/20"
                      : "bg-white/[0.03] text-muted/50 border border-transparent hover:bg-white/[0.05] hover:text-muted"
                  }`}
                >
                  <Icon className="size-3" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mockup content per tab */}
          <div className="relative h-[calc(100%-50px)] overflow-hidden rounded-xl border border-white/[0.04] bg-white/[0.02]">
            {/* Tab 0: Directory */}
            <div className={`absolute inset-0 transition-all duration-700 ${activeTab === 0 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
              <div className="p-4 sm:p-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className="h-8 flex-1 rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 flex items-center">
                    <Search className="size-3 text-muted/30 mr-2" />
                    <span className="text-[0.6rem] text-muted/30">Rechercher une organisation...</span>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[1, 2, 3, 4].map((j) => (
                    <div key={j} className="flex items-center gap-3 rounded-lg bg-white/[0.03] border border-white/[0.04] p-3">
                      <div className={`size-8 rounded-lg ${j % 2 === 0 ? "bg-stellar/15" : "bg-solar/15"}`} />
                      <div className="flex-1">
                        <div className="mb-1 h-2.5 w-20 rounded bg-white/[0.08]" />
                        <div className="h-2 w-14 rounded bg-white/[0.04]" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tab 1: Map */}
            <div className={`absolute inset-0 transition-all duration-700 ${activeTab === 1 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
              <div className="relative h-full">
                <div className="absolute inset-0 bg-grid opacity-20" />
                {[
                  { x: 30, y: 40 }, { x: 55, y: 35 }, { x: 45, y: 55 },
                  { x: 60, y: 50 }, { x: 35, y: 30 }, { x: 50, y: 65 },
                ].map((p, j) => (
                  <div key={j} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                    <div className={`size-2 rounded-full ${j % 3 === 0 ? "bg-solar" : j % 3 === 1 ? "bg-stellar" : "bg-green-400"} animate-pulse`} style={{ animationDuration: `${2 + j * 0.3}s` }} />
                  </div>
                ))}
              </div>
            </div>

            {/* Tab 2: Events */}
            <div className={`absolute inset-0 transition-all duration-700 ${activeTab === 2 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
              <div className="p-4 sm:p-6 space-y-3">
                {[1, 2, 3].map((j) => (
                  <div key={j} className="flex items-center gap-4 rounded-lg bg-white/[0.03] border border-white/[0.04] p-4">
                    <div className={`size-10 rounded-xl ${j === 1 ? "bg-solar/15" : "bg-stellar/15"} flex items-center justify-center`}>
                      <Calendar className={`size-4 ${j === 1 ? "text-solar" : "text-stellar-dim"}`} />
                    </div>
                    <div className="flex-1">
                      <div className="mb-1.5 h-3 w-32 rounded bg-white/[0.1]" />
                      <div className="h-2 w-24 rounded bg-white/[0.04]" />
                    </div>
                    <div className="h-6 w-16 rounded-full bg-solar/10" />
                  </div>
                ))}
              </div>
            </div>

            {/* Tab 3: Analytics */}
            <div className={`absolute inset-0 transition-all duration-700 ${activeTab === 3 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
              <div className="p-4 sm:p-6">
                <div className="grid gap-3 sm:grid-cols-3 mb-4">
                  {[1, 2, 3].map((j) => (
                    <div key={j} className="rounded-lg bg-white/[0.03] border border-white/[0.04] p-4 text-center">
                      <div className="mb-2 h-6 w-12 mx-auto rounded bg-white/[0.08]" />
                      <div className="h-2 w-16 mx-auto rounded bg-white/[0.04]" />
                    </div>
                  ))}
                </div>
                {/* Chart mockup */}
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.04] p-4">
                  <div className="flex items-end gap-2 h-24">
                    {[40, 65, 50, 80, 60, 90, 75, 95, 70, 85, 60, 100].map((h, j) => (
                      <div key={j} className="flex-1 rounded-t bg-gradient-to-t from-stellar/30 to-solar/20 transition-all duration-500" style={{ height: `${h}%`, animationDelay: `${j * 50}ms` }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function NewsletterSection() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!email.trim()) return;
      setSubmitted(true);
      setEmail("");
    },
    [email],
  );

  return (
    <div className="mx-auto max-w-xl text-center">
      <div className="mb-6 inline-flex size-14 items-center justify-center rounded-2xl bg-solar/10 text-solar">
        <Send className="size-6" />
      </div>
      <h3 className="font-display mb-3 text-2xl font-semibold text-ink">
        {t("home.newsletter_title")}
      </h3>
      <p className="mb-8 text-sm text-muted">
        {t("home.newsletter_body")}
      </p>
      {submitted ? (
        <div className="glass-panel inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-medium text-solar-dim">
          <Sparkles className="size-4" />
          {t("home.newsletter_success")}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("home.newsletter_placeholder")}
            className="newsletter-input flex-1 rounded-xl px-5 py-3 text-sm text-ink"
            required
          />
          <button
            type="submit"
            className="btn-primary inline-flex items-center gap-2 rounded-xl bg-solar px-6 py-3 text-sm font-semibold text-night"
          >
            {t("home.newsletter_cta")}
            <ArrowRight className="size-4" />
          </button>
        </form>
      )}
    </div>
  );
}

function ScrollTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 1200);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="floating-cta glass-panel inline-flex size-12 items-center justify-center rounded-full border border-border/60 bg-surface/80 text-muted backdrop-blur-md transition-all duration-300 hover:border-stellar/40 hover:text-ink hover:shadow-[0_0_20px_rgba(79,124,255,0.15)] visible"
      aria-label="Retour en haut"
    >
      <ArrowUp className="size-5" />
    </button>
  );
}

/* ─══════════════════════════════════════════════════════════════════
   MAIN LANDING PAGE
   ═══════════════════════════════════════════════════════════════════ */

export function LandingPage() {
  const { t } = useTranslation();
  const { data: baro } = useQuery(barometreQueryOptions());
  const titleWords = t("hero.title").split(" ").length;
  const baseDelay = 150 + titleWords * 80;
  const heroRef = useRef<HTMLElement>(null);
  const heroSparkleCanvas = useSparkleParticles(heroRef);

  // Tracks the native video dimensions to size the hero section exactly
  const [videoSize, setVideoSize] = useState<{ w: number; h: number } | null>(null);

  const pillars = [
    {
      to: "/directory" as const,
      icon: Globe2,
      title: t("nav.directory"),
      body: t("home.pillar_directory"),
    },
    {
      to: "/map" as const,
      icon: Map,
      title: t("nav.map"),
      body: t("home.pillar_map"),
    },
    {
      to: "/events" as const,
      icon: Calendar,
      title: t("nav.events"),
      body: t("home.pillar_events"),
    },
    {
      to: "/entity/$slug" as const,
      params: { slug: "afsa" },
      icon: Radar,
      title: t("nav.asa"),
      body: t("home.pillar_asa"),
    },
  ];

  const metrics = baro?.metrics ?? [];
  const byKey = Object.fromEntries(
    metrics.map((m) => [m.key, Number(m.value) || 0]),
  );

  const stats = [
    {
      key: "entities",
      label: t("home.stat_entities"),
      value: baro?.live.entities_referenced ?? byKey.africa_entities_count ?? 0,
    },
    {
      key: "countries",
      label: t("home.stat_countries"),
      value: byKey.countries_with_program || byKey.global_countries_count || 55,
    },
    {
      key: "satellites",
      label: t("home.stat_missions"),
      value: byKey.satellites_active ?? 0,
    },
    {
      key: "agencies",
      label: t("home.stat_events"),
      value: byKey.asaf_agencies_count ?? 0,
    },
  ];

  const partnerLogos = [
    "AfSA", "AU", "ESA", "NASA", "ISRO", "JAXA",
    "CNES", "UKSA", "ASI", "DLR", "CSA", "KARI",
  ];

  return (
    <div>
      <MouseGlow />

      {/* ─── HERO ─── */}
      <section
        ref={heroRef}
        className="relative overflow-hidden"
        style={
          videoSize
            ? { aspectRatio: `${videoSize.w} / ${videoSize.h}` }
            : { minHeight: "100svh" }
        }
      >
        <HeroVideo onSize={(w, h) => setVideoSize({ w, h })} />
        <AfricanGrid />
        <canvas
          ref={heroSparkleCanvas}
          className="pointer-events-none absolute inset-0 z-20"
        />
        <div className="relative z-10 mx-auto flex h-full max-w-5xl flex-col items-center justify-center px-4 py-24 text-center sm:py-32">
          <span
            className="hero-word mb-8 inline-flex items-center gap-2.5 rounded-full border border-border/80 bg-surface/50 px-5 py-2 text-xs font-medium tracking-wide text-solar-dim backdrop-blur-sm"
            style={{ animationDelay: "0ms" }}
          >
            <span className="orbit-dot relative inline-block size-1.5 rounded-full bg-solar" />
            {t("hero.badge")}
          </span>
          <h1 className="font-display max-w-4xl text-balance text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl md:text-7xl">
            <span className="hero-gradient-text block">
              <AnimatedTitle text={t("hero.title")} />
            </span>
          </h1>
          <p
            className="hero-word mt-8 max-w-2xl text-pretty text-lg leading-relaxed text-muted sm:text-xl"
            style={{ animationDelay: `${baseDelay + 100}ms` }}
          >
            {t("hero.subtitle")}
          </p>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/directory"
              className="hero-word btn-primary magnetic-cta flex w-fit h-14 items-center gap-2.5 whitespace-nowrap rounded-2xl bg-solar px-10 text-base font-semibold text-night transition-all duration-300 hover:shadow-[0_0_30px_rgba(232,201,122,0.3)]"
              style={{ animationDelay: `${baseDelay + 250}ms` }}
            >
              {t("hero.cta_explore")}
              <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/map"
              className="hero-word btn-secondary flex w-fit h-14 items-center gap-2 whitespace-nowrap rounded-2xl border border-border/60 bg-surface/60 px-10 text-base font-semibold text-ink backdrop-blur-md transition-all duration-300 hover:border-solar/30 hover:bg-surface/80 hover:shadow-[0_0_24px_rgba(79,124,255,0.15)]"
              style={{ animationDelay: `${baseDelay + 350}ms` }}
            >
              {t("hero.cta_map")}
            </Link>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-void to-transparent" />
      </section>

      {/* ─── LIVE TICKER ─── */}
      <LiveTicker />

      {/* ─── PARTNER LOGOS ─── */}
      <section className="relative z-10 py-12">
        <ScrollReveal>
          <p className="mb-8 text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted">
            {t("home.partners_label")}
          </p>
        </ScrollReveal>
        <LogosSection items={partnerLogos} />
      </section>

      <SectionDivider />

      {/* ─── NATIONS MEMBRES ─── */}
      <MemberNationsSection />

      <SectionDivider />

      {/* ─── AFSA INSTITUTIONNEL ─── */}
      <AfSASection />

      <SectionDivider />

      {/* ─── CHIFFRES OFFICIELS ─── */}
      <InstitutionalMetricsSection />

      <SectionDivider />

      {/* ─── FEATURES (BENTO) ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("home.features_label")}
          </p>
          <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("home.features_title")}
          </h2>
          <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
            {t("home.features_subtitle")}
          </p>
        </ScrollReveal>

        <div className="bento-grid">
          <FeatureCard icon={Search} title={t("home.feature_directory_title")} body={t("home.feature_directory_body")} delay={0} span2 />
          <FeatureCard icon={Map} title={t("home.feature_map_title")} body={t("home.feature_map_body")} delay={70} />
          <FeatureCard icon={Calendar} title={t("home.feature_events_title")} body={t("home.feature_events_body")} delay={140} />
          <FeatureCard icon={BarChart3} title={t("home.feature_pulse_title")} body={t("home.feature_pulse_body")} delay={210} span2 />
          <FeatureCard icon={Users} title={t("home.feature_connect_title")} body={t("home.feature_connect_body")} delay={280} />
          <FeatureCard icon={Shield} title={t("home.feature_trust_title")} body={t("home.feature_trust_body")} delay={350} />
        </div>
      </section>

      <SectionDivider />

      {/* ─── LIVE STATS ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("home.pulse")}
          </p>
          <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            <Link to="/pulse" className="transition-colors hover:text-solar-dim">
              {t("home.pulse_title")}
            </Link>
          </h2>
          <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
            {t("home.pulse_subtitle")}
          </p>
        </ScrollReveal>
        <Link
          to="/pulse"
          className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5"
          aria-label={t("home.pulse_title")}
        >
          {stats.map((stat, i) => (
            <ScrollReveal key={stat.key} delay={i * 60}>
              <div className="stat-glow-border glass-panel specular-surface group relative overflow-hidden rounded-2xl px-5 py-6 text-center transition-all duration-300 hover:border-solar/30 hover:shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-solar/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <p className="font-display text-4xl font-bold tabular-nums text-ink sm:text-5xl">
                  <CountUp value={stat.value} />
                  <span className="text-2xl text-solar-dim">+</span>
                </p>
                <p className="mt-2 text-xs font-medium uppercase tracking-wider text-muted">
                  {stat.label}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </Link>

        <ScrollReveal delay={300}>
          <div className="mt-12">
            <GrowthBar />
          </div>
        </ScrollReveal>
      </section>

      <SectionDivider />

      {/* ─── HOW IT WORKS ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("home.how_label")}
          </p>
          <h2 className="font-display mx-auto mb-16 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("home.how_title")}
          </h2>
        </ScrollReveal>

        <div className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pointer-events-none absolute inset-x-0 top-8 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent lg:block" />
          <ScrollReveal delay={0}>
            <StepCard number="01" icon={Search} title={t("home.how_step1_title")} body={t("home.how_step1_body")} />
          </ScrollReveal>
          <ScrollReveal delay={100}>
            <StepCard number="02" icon={Globe2} title={t("home.how_step2_title")} body={t("home.how_step2_body")} />
          </ScrollReveal>
          <ScrollReveal delay={200}>
            <StepCard number="03" icon={Zap} title={t("home.how_step3_title")} body={t("home.how_step3_body")} />
          </ScrollReveal>
          <ScrollReveal delay={300}>
            <StepCard number="04" icon={Rocket} title={t("home.how_step4_title")} body={t("home.how_step4_body")} />
          </ScrollReveal>
        </div>
      </section>

      <SectionDivider />

      {/* ─── TIMELINE ─── */}
      <section className="relative z-10 mx-auto max-w-5xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("home.timeline_label")}
          </p>
          <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("home.timeline_title")}
          </h2>
          <p className="mx-auto mb-16 max-w-2xl text-center text-base text-muted">
            {t("home.timeline_subtitle")}
          </p>
        </ScrollReveal>
        <TimelineSection />
      </section>

      <SectionDivider />

      {/* ─── TESTIMONIALS / SPEECHES ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("home.testimonials_label")}
          </p>
          <h2 className="font-display mx-auto mb-14 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("home.testimonials_title")}
          </h2>
        </ScrollReveal>
        <TestimonialsSection />
      </section>

      <SectionDivider />

      {/* ─── IMPACT / SDGs ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("home.impact_label")}
          </p>
          <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("home.impact_title")}
          </h2>
          <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
            {t("home.impact_subtitle")}
          </p>
        </ScrollReveal>
        <ImpactSection />
      </section>

      <SectionDivider />

      {/* ─── EXPLORE / PILLARS ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("home.explore")}
          </p>
          <h2 className="font-display mx-auto max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("home.explore_title")}
          </h2>
        </ScrollReveal>

        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {pillars.map((pillar, i) => (
            <ScrollReveal key={`${pillar.to}-${pillar.params?.slug ?? ""}`} delay={i * 70}>
              <PillarCard {...pillar} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      <SectionDivider />

      {/* ─── AFRICA SPACE MAP ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("home.map_label")}
          </p>
          <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("home.map_title")}
          </h2>
          <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
            {t("home.map_subtitle")}
          </p>
        </ScrollReveal>
        <AfricaMapSection />
      </section>

      <SectionDivider />

      {/* ─── NEWSLETTER ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <NewsletterSection />
        </ScrollReveal>
      </section>

      <SectionDivider />

      {/* ─── PROCHAINS ÉVÉNEMENTS ─── */}
      <UpcomingEventsSection />

      <SectionDivider />

      {/* ─── DERNIÈRES PUBLICATIONS ─── */}
      <RecentPublicationsSection />

      <SectionDivider />

      {/* ─── VIDÉO / DÉMO ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
            {t("home.demo_label")}
          </p>
          <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t("home.demo_title")}
          </h2>
          <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
            {t("home.demo_subtitle")}
          </p>
        </ScrollReveal>
        <DemoSection />
      </section>

      <SectionDivider />

      <SectionDivider />

      {/* ─── CTA DIPLOMATIQUE ─── */}
      <DiplomaticCtaSection />

      <SectionDivider />

      {/* ─── CTA FINAL ─── */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-28 pt-8">
        <ScrollReveal>
          <div className="glass-panel relative overflow-hidden rounded-3xl px-8 py-16 text-center sm:px-16 sm:py-20">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -right-20 -top-20 size-[300px] rounded-full bg-stellar/8 blur-[80px]" />
              <div className="absolute -bottom-20 -left-20 size-[250px] rounded-full bg-solar/6 blur-[70px]" />
            </div>
            <div className="relative z-10">
              <h2 className="font-display mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                {t("home.cta_title")}
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-muted">
                {t("home.cta_body")}
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <Link
                  to="/directory"
                  className="btn-primary magnetic-cta inline-flex h-12 items-center gap-2 rounded-xl bg-solar px-6 font-semibold text-night"
                >
                  {t("hero.cta_explore")}
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  to="/register/entity"
                  className="btn-secondary inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-surface/70 px-6 font-semibold text-ink backdrop-blur-sm"
                >
                  {t("home.cta_register")}
                  <ChevronRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      <ScrollTopButton />
      <FloatingCta />
    </div>
  );
}
