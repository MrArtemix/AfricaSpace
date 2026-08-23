import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Building2, CalendarDays, Globe2, Rocket, Search, SlidersHorizontal, Star, TrendingUp, X,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  programsQueryOptions,
  programStatsQueryOptions,
  statusColor,
  DOMAIN_COLORS,
  type Program,
} from "~/lib/programs";
import { ProgramCard } from "~/components/programs/program-card";
import { useSeo } from "~/lib/seo";
import { cn } from "~/lib/utils";

export const Route = createFileRoute("/programs")({
  component: ProgramsPage,
});

// Ordre d'affichage souhaité pour les domaines
const DOMAIN_ORDER = [
  "earth_observation",
  "telecom",
  "exploration",
  "navigation",
  "research",
  "education",
  "defense",
];

function ProgramsPage() {
  const { t } = useTranslation();
  const routerState = useRouterState();
  const isDetail = routerState.location.pathname.split("/").length > 2;
  const [page, setPage] = useState(1);
  const [domainFilter, setDomainFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [countryFilter, setCountryFilter] = useState<string>("");
  const [sort, setSort] = useState<"newest" | "oldest" | "title">("newest");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  useSeo({
    title: `${t("programs.title")} — Africa Space`,
    description: t("programs.subtitle"),
  });

  const { data, isLoading } = useQuery(
    programsQueryOptions({
      domain: domainFilter ?? undefined,
      status: statusFilter ?? undefined,
      country: countryFilter || undefined,
      sort,
      search: search || undefined,
      page,
    }),
  );

  const { data: stats } = useQuery(programStatsQueryOptions());

  const { data: featuredData } = useQuery(
    programsQueryOptions({ featured: true, page: 1 }),
  );
  const featuredProgram = featuredData?.data[0];

  const resetFilters = () => {
    setDomainFilter(null);
    setStatusFilter(null);
    setCountryFilter("");
    setSort("newest");
    setSearch("");
    setPage(1);
  };

  const hasFilters = !!(domainFilter || statusFilter || countryFilter || sort !== "newest" || search);

  // Grouper les programmes par domaine quand aucun filtre de domaine actif
  const groupByDomain = !domainFilter && !search && !statusFilter && !countryFilter;
  const programs = data?.data ?? [];

  const grouped: Record<string, Program[]> = {};
  if (groupByDomain) {
    for (const p of programs) {
      grouped[p.domain] ??= [];
      grouped[p.domain]!.push(p);
    }
  }

  const domainKeys = groupByDomain
    ? DOMAIN_ORDER.filter((d) => grouped[d]?.length)
    : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      {isDetail ? (
        <Outlet />
      ) : (
        <>
          {/* ── En-tête ────────────────────────────────────────────────────── */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-ink">{t("programs.title")}</h1>
        <p className="mt-1 text-muted">{t("programs.subtitle")}</p>

        {/* Indicateurs agrégés */}
        {stats && (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              icon={<Rocket className="size-4 text-emerald-400" />}
              label={t("programs.stats_active", "Actifs")}
              value={stats.active}
              accent="text-emerald-400"
            />
            <StatCard
              icon={<TrendingUp className="size-4 text-stellar-dim" />}
              label={t("programs.stats_total", "Total")}
              value={stats.total}
              accent="text-stellar-dim"
            />
            <StatCard
              icon={<Globe2 className="size-4 text-blue-400" />}
              label={t("programs.stats_countries", "Pays couverts")}
              value={stats.countriesCount}
              accent="text-blue-400"
            />
            <StatCard
              icon={<CalendarDays className="size-4 text-amber-400" />}
              label={t("programs.stats_completed", "Complétés")}
              value={stats.completed}
              accent="text-amber-400"
            />
          </div>
        )}
      </div>

      {/* ── Programme vedette (featured) ──────────────────────────────── */}
      {featuredProgram && !hasFilters && (
        <FeaturedHero program={featuredProgram} />
      )}

      {/* ── Barre de recherche + filtres ──────────────────────────────── */}
      <div className="mt-6 flex flex-col gap-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder={t("directory.search_placeholder", "Rechercher un programme, une entité…")}
              className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition-colors",
              showFilters
                ? "border-stellar bg-stellar/10 text-stellar-dim"
                : "border-border bg-surface text-muted hover:border-stellar/50",
            )}
          >
            <SlidersHorizontal className="size-4" />
            <span className="hidden sm:inline">{t("directory.filters", "Filtres")}</span>
            {hasFilters && (
              <span className="ml-0.5 flex size-4 items-center justify-center rounded-full bg-stellar text-[10px] font-bold text-deep">
                !
              </span>
            )}
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm text-muted hover:text-solar transition-colors"
            >
              <X className="size-4" />
              <span className="hidden sm:inline">{t("directory.reset", "Réinitialiser")}</span>
            </button>
          )}
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface/60 p-3">
            <select
              value={domainFilter ?? ""}
              onChange={(e) => { setDomainFilter(e.target.value || null); setPage(1); }}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink focus:border-stellar focus:outline-none"
            >
              <option value="">{t("programs.field_domain", "Domaine")}</option>
              {DOMAIN_ORDER.map((d) => (
                <option key={d} value={d}>{t(`programDomain.${d}`)}</option>
              ))}
            </select>

            <select
              value={statusFilter ?? ""}
              onChange={(e) => { setStatusFilter(e.target.value || null); setPage(1); }}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink focus:border-stellar focus:outline-none"
            >
              <option value="">{t("programs.field_status", "Statut")}</option>
              {["planned","active","completed","cancelled","suspended"].map((s) => (
                <option key={s} value={s}>{t(`programStatus.${s}`)}</option>
              ))}
            </select>

            <input
              type="text"
              value={countryFilter}
              onChange={(e) => { setCountryFilter(e.target.value.toUpperCase().slice(0, 2)); setPage(1); }}
              placeholder={t("programs.filter_country", "Pays (ex: MA)")}
              maxLength={2}
              className="w-28 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none"
            />

            <select
              value={sort}
              onChange={(e) => { setSort(e.target.value as typeof sort); setPage(1); }}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink focus:border-stellar focus:outline-none"
            >
              <option value="newest">{t("programs.sort_newest", "Plus récents")}</option>
              <option value="oldest">{t("programs.sort_oldest", "Plus anciens")}</option>
              <option value="title">{t("programs.sort_title", "Titre A→Z")}</option>
            </select>
          </div>
        )}
      </div>

      {/* ── Résultats ─────────────────────────────────────────────────── */}
      {isLoading ? (
        <ProgramsSkeleton />
      ) : !programs.length ? (
        <div className="mt-16 rounded-2xl border border-border bg-surface/60 p-12 text-center">
          <p className="text-muted">{t("programs.empty")}</p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 text-sm text-solar hover:underline"
            >
              {t("directory.reset", "Réinitialiser les filtres")}
            </button>
          )}
        </div>
      ) : groupByDomain ? (
        // Vue groupée par domaine
        <div className="mt-8 space-y-10">
          {domainKeys.map((domain) => (
            <section key={domain}>
              <div className="mb-3 flex items-center gap-2">
                <span className={cn("text-xs font-bold uppercase tracking-widest", DOMAIN_COLORS[domain])}>
                  {t(`programDomain.${domain}`)}
                </span>
                <span className="text-xs text-muted">
                  ({grouped[domain]?.length ?? 0})
                </span>
                <button
                  type="button"
                  onClick={() => { setDomainFilter(domain); setShowFilters(false); }}
                  className="ml-auto text-xs text-muted hover:text-solar transition-colors"
                >
                  {t("programs.see_all", "Voir tous →")}
                </button>
              </div>
              <div className="space-y-3">
                {(grouped[domain] ?? []).map((p) => (
                  <ProgramCard key={p.id} program={p} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        // Vue liste plate (quand filtre actif)
        <div className="mt-8 space-y-3">
          {programs.map((p) => (
            <ProgramCard key={p.id} program={p} />
          ))}
        </div>
      )}

      {/* ── Pagination ────────────────────────────────────────────────── */}
      {data && data.meta.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded-lg px-3 py-1 text-sm text-muted hover:bg-white/5 disabled:opacity-30"
          >
            ← {t("directory.prev")}
          </button>
          <span className="px-3 py-1 text-sm text-muted">
            {t("directory.page_of", { page, total: data.meta.totalPages })}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= data.meta.totalPages}
            className="rounded-lg px-3 py-1 text-sm text-muted hover:bg-white/5 disabled:opacity-30"
          >
            {t("directory.next")} →
          </button>
        </div>
      )}
      </>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface/60 p-4">
      <div className="flex items-center gap-2 text-xs text-muted mb-1">
        {icon}
        {label}
      </div>
      <p className={cn("text-2xl font-bold", accent)}>{value.toLocaleString()}</p>
    </div>
  );
}

function FeaturedHero({ program }: { program: Program }) {
  const { t } = useTranslation();
  const sc = statusColor(program.status);

  return (
    <Link
      to="/programs/$slug"
      params={{ slug: program.slug }}
      className="group relative mt-6 block overflow-hidden rounded-2xl border border-border bg-surface/60 transition-all hover:border-stellar/40"
    >
      {program.imageUrl && (
        <div className="aspect-[21/7] w-full overflow-hidden">
          <img
            src={program.imageUrl}
            alt={program.title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 brightness-50"
          />
        </div>
      )}
      <div className={cn("p-6", program.imageUrl && "absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-deep/90 via-deep/40 to-transparent")}>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="flex items-center gap-1 rounded-full bg-solar/20 px-2.5 py-0.5 text-xs font-semibold text-solar">
            <Star className="size-3" />
            {t("programs.featured", "Programme vedette")}
          </span>
          <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium", sc)}>
            {t(`programStatus.${program.status}`)}
          </span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
            {t(`programDomain.${program.domain}`)}
          </span>
        </div>
        <h2 className="text-xl font-bold text-ink sm:text-2xl">{program.title}</h2>
        {program.summary && (
          <p className="mt-1 text-sm text-muted line-clamp-2 max-w-2xl">{program.summary}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
          {program.startDate && (
            <span className="flex items-center gap-1">
              <CalendarDays className="size-3" />
              {new Date(program.startDate).toLocaleDateString()}
              {program.endDate && ` → ${new Date(program.endDate).toLocaleDateString()}`}
            </span>
          )}
          {program.budget && <span>{program.budget}</span>}
          {program.entityName && (
            <span className="flex items-center gap-1">
              <Building2 className="size-3" />
              {program.entityName}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function ProgramsSkeleton() {
  return (
    <div className="mt-8 space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: skeleton statique
        <div key={`skel-prog-${i}`} className="rounded-2xl border border-border bg-surface/60 p-5">
          <div className="flex items-start gap-4">
            <div className="skeleton size-10 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-3">
              <div className="skeleton h-4 w-32 rounded-full" />
              <div className="skeleton h-5 w-3/4 rounded" />
              <div className="skeleton h-3 w-1/2 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
