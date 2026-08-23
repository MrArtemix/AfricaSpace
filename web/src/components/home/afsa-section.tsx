import { Link } from "@tanstack/react-router";
import { Landmark, Globe2, Users, Calendar, Rocket, Satellite, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ScrollReveal } from "~/components/ui/scroll-reveal";
import { useCountdown } from "~/hooks/use-countdown";

const ASPEX_DATE = new Date("2026-09-17T08:00:00");

function CountdownDisplay({ parts, labels }: { parts: ReturnType<typeof useCountdown>; labels: string[] }) {
  if (!parts) return null;

  const items = [
    { label: labels[0], value: parts.days },
    { label: labels[1], value: parts.hours },
    { label: labels[2], value: parts.minutes },
    { label: labels[3], value: parts.seconds },
  ];

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-3" role="timer" aria-live="polite">
      {items.map((item, i) => (
        <div key={item.label} className="flex flex-col items-center gap-1">
          <span className="font-display text-2xl font-bold tabular-nums text-ink sm:text-3xl">
            {String(item.value).padStart(2, "0")}
          </span>
          <span className="text-[0.6rem] font-medium uppercase tracking-widest text-muted/60">
            {item.label}
          </span>
          {i < items.length - 1 && (
            <span className="hidden sm:inline text-border text-xl mx-0.5">:</span>
          )}
        </div>
      ))}
    </div>
  );
}

export function AfSASection() {
  const { t } = useTranslation();
  const countdown = useCountdown(ASPEX_DATE);

  const programs = [
    {
      icon: Satellite,
      title: t("home.afsa_program_1_title"),
      desc: t("home.afsa_program_1_desc"),
    },
    {
      icon: Globe2,
      title: t("home.afsa_program_2_title"),
      desc: t("home.afsa_program_2_desc"),
    },
    {
      icon: Rocket,
      title: t("home.afsa_program_3_title"),
      desc: t("home.afsa_program_3_desc"),
    },
    {
      icon: Landmark,
      title: t("home.afsa_program_4_title"),
      desc: t("home.afsa_program_4_desc"),
    },
  ];

  const countdownLabels = [
    t("home.aspex_days"),
    t("home.aspex_hours"),
    t("home.aspex_minutes"),
    t("home.aspex_seconds"),
  ];

  return (
    <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* AfSA — colonne principale */}
        <div className="lg:col-span-3">
          <ScrollReveal>
            <div className="glass-panel specular-surface h-full overflow-hidden rounded-3xl p-6 sm:p-8 transition-all duration-300 hover:border-solar/25 hover:shadow-[0_16px_48px_rgba(0,0,0,0.3)]">
              <div className="flex flex-col gap-6">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-solar/20 bg-solar/5 px-4 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.15em] text-solar-dim">
                    <div className="size-1.5 rounded-full bg-solar animate-pulse" />
                    {t("home.afsa_badge")}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                    {t("home.afsa_title")}
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
                    {t("home.afsa_mandate")}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:gap-6">
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-surface-2/80 text-stellar">
                      <Users className="size-5" />
                    </div>
                    <div>
                      <p className="text-[0.65rem] font-medium uppercase tracking-wider text-muted/60">
                        {t("home.afsa_members")}
                      </p>
                      <p className="font-display text-lg font-semibold text-ink">55</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-surface-2/80 text-solar">
                      <Landmark className="size-5" />
                    </div>
                    <div>
                      <p className="text-[0.65rem] font-medium uppercase tracking-wider text-muted/60">
                        {t("home.afsa_hq")}
                      </p>
                      <p className="font-display text-sm font-semibold text-ink">Le Caire, Égypte</p>
                    </div>
                  </div>

                  <div className="col-span-2 flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-surface-2/80 text-stellar-dim">
                      <Calendar className="size-5" />
                    </div>
                    <div>
                      <p className="text-[0.65rem] font-medium uppercase tracking-wider text-muted/60">
                        {t("home.afsa_founded")}
                      </p>
                      <p className="font-display text-sm font-semibold text-ink">
                        {t("home.afsa_founded_value")}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to="/asa"
                    className="btn-primary inline-flex h-11 items-center gap-2 rounded-xl bg-solar px-5 text-sm font-semibold text-night transition-all duration-300 hover:shadow-[0_0_24px_rgba(232,201,122,0.25)]"
                  >
                    {t("home.afsa_action")}
                    <ArrowRight className="size-4" />
                  </Link>
                  <Link
                    to="/directory"
                    className="btn-secondary inline-flex h-11 items-center gap-2 rounded-xl border border-border/60 bg-surface/60 px-5 text-sm font-semibold text-ink backdrop-blur-sm transition-all duration-300 hover:border-solar/25 hover:bg-surface-80"
                  >
                    {t("hero.cta_explore")}
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* Colonne droite : ASPEX + Programmes */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Compte à rebours ASPEX */}
          <ScrollReveal delay={120}>
            <div className="glass-panel specular-surface flex h-full flex-col justify-between rounded-3xl p-6 transition-all duration-300 hover:border-solar/25 hover:shadow-[0_12px_40px_rgba(0,0,0,0.3)]">
              <div>
                <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-stellar/15 bg-stellar/[0.06] px-4 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-stellar-dim">
                  <div className="size-1.5 rounded-full bg-stellar animate-pulse" />
                  {t("home.aspex_label")}
                </span>
                <h3 className="font-display mt-4 text-lg font-semibold text-ink sm:text-xl">
                  {t("home.aspex_title")}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted/80 sm:text-sm">
                  {t("home.aspex_subtitle")}
                </p>
              </div>

              <div className="mt-6">
                <p className="mb-3 text-center text-xs font-semibold uppercase tracking-widest text-muted/50">
                  {t("home.aspex_cta")}
                </p>
                <CountdownDisplay parts={countdown} labels={countdownLabels} />
              </div>

              <Link
                to="/events"
                className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-stellar-dim transition-colors duration-300 hover:text-solar"
              >
                {t("home.aspex_cta")}
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </ScrollReveal>

          {/* Programmes prioritaires */}
          <ScrollReveal delay={240}>
            <div className="glass-panel specular-surface flex-1 rounded-3xl p-6 transition-all duration-300 hover:border-stellar/20 hover:shadow-[0_12px_40px_rgba(0,0,0,0.3)]">
              <h3 className="font-display text-base font-semibold text-ink">
                {t("home.afsa_programs_title")}
              </h3>
              <div className="mt-4 space-y-3">
                {programs.map((p) => {
                  const Icon = p.icon;
                  return (
                    <div key={p.title} className="flex items-start gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-surface-2/60 text-muted">
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink">{p.title}</p>
                        <p className="mt-0.5 text-[0.7rem] leading-relaxed text-muted/80 line-clamp-2">
                          {p.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
