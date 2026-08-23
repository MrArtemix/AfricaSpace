import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Calendar } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { publicationsQueryOptions } from "~/lib/publications";
import { ScrollReveal } from "~/components/ui/scroll-reveal";

export function RecentPublicationsSection() {
  const { t } = useTranslation();
  const { data: pubsRes, isLoading } = useQuery(
    publicationsQueryOptions({ sort: "newest", page: 1 }),
  );
  const pubs = pubsRes?.data?.slice(0, 3) ?? [];

  return (
    <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
      <ScrollReveal>
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
          {t("home.pubs_live_label")}
        </p>
        <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("home.pubs_live_title")}
        </h2>
        <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
          {t("home.pubs_live_subtitle")}
        </p>
      </ScrollReveal>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-panel h-44 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (!pubs || pubs.length === 0) ? (
        <div className="text-center">
          <p className="text-sm text-muted">{t("home.pubs_live_empty")}</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pubs.map((pub, i) => (
            <ScrollReveal key={pub.id} delay={i * 80}>
              <Link
                to="/publications"
                className="group glass-panel specular-surface flex h-full flex-col rounded-2xl p-6 transition-all duration-300 hover:border-stellar/25 hover:shadow-[0_12px_40px_rgba(0,0,0,0.3)]"
              >
                {/* Type badge */}
                <div className="mb-4 inline-flex items-center gap-1.5 self-start rounded-full border border-stellar/15 bg-stellar/[0.06] px-3 py-1 text-[0.6rem] font-bold uppercase tracking-[0.15em] text-stellar-dim/80">
                  <FileText className="size-3" />
                  {t(`publicationType.${pub.type}`, pub.type)}
                </div>

                {/* Title */}
                <h3 className="font-display mb-3 flex-1 text-base font-semibold leading-snug text-ink transition-colors group-hover:text-stellar-dim line-clamp-3">
                  {pub.title}
                </h3>

                {/* Meta */}
                {(pub.publishedAt || pub.author) && (
                  <div className="mt-auto flex items-center gap-3 text-xs text-muted/60">
                    {pub.publishedAt && (
                      <span className="flex items-center gap-1.5">
                        <Calendar className="size-3" />
                        {new Date(pub.publishedAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    )}
                    {pub.author && (
                      <span className="truncate">
                        {pub.author}
                      </span>
                    )}
                  </div>
                )}
              </Link>
            </ScrollReveal>
          ))}
        </div>
      )}

      <ScrollReveal delay={200}>
        <div className="mt-10 text-center">
          <Link
            to="/publications"
            className="btn-primary magnetic-cta inline-flex h-12 items-center gap-2 rounded-xl border border-stellar/30 bg-stellar/10 px-6 font-semibold text-stellar-dim backdrop-blur-sm transition-all duration-300 hover:bg-stellar/20 hover:shadow-[0_0_24px_rgba(79,124,255,0.15)]"
          >
            {t("home.pubs_live_all")}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </ScrollReveal>
    </section>
  );
}