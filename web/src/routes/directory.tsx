import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Map as MapIcon, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { EntityCard } from "~/components/entity/entity-card";
import { toggleCsv } from "~/lib/entity-filters";
import { entitiesQueryOptions } from "~/lib/entities";
import { isoToFlag } from "~/lib/flag";
import { useSeo } from "~/lib/seo";
import { cn } from "~/lib/utils";

type Sort = "relevance" | "name" | "created" | "country";
const SORTS: Sort[] = ["relevance", "name", "created", "country"];

type DirectorySearch = {
  search?: string;
  country?: string;
  type?: string;
  sector?: string;
  sort?: Sort;
  page?: number;
  asa?: boolean;
};

export const Route = createFileRoute("/directory")({
  validateSearch: (s: Record<string, unknown>): DirectorySearch => ({
    search: typeof s.search === "string" && s.search ? s.search : undefined,
    country: typeof s.country === "string" && s.country ? s.country : undefined,
    type: typeof s.type === "string" && s.type ? s.type : undefined,
    sector: typeof s.sector === "string" && s.sector ? s.sector : undefined,
    sort: SORTS.includes(s.sort as Sort) ? (s.sort as Sort) : undefined,
    page: Number(s.page) > 1 ? Number(s.page) : undefined,
    asa: s.asa === true || s.asa === "true" ? true : undefined,
  }),
  component: Directory,
});

function Directory() {
  const { t } = useTranslation();
  const sp = Route.useSearch();
  const navigate = Route.useNavigate();

  useSeo({
    title: t("nav.directory"),
    description: t("home.subtitle"),
    url: "https://africaspace.africa/directory",
  });

  const { data, isLoading, isError } = useQuery(entitiesQueryOptions(sp));

  const [term, setTerm] = useState(sp.search ?? "");
  useEffect(() => setTerm(sp.search ?? ""), [sp.search]);
  useEffect(() => {
    const id = setTimeout(() => {
      if (term !== (sp.search ?? "")) {
        navigate({
          search: (p) => ({ ...p, search: term || undefined, page: undefined }),
        });
      }
    }, 300);
    return () => clearTimeout(id);
  }, [term, sp.search, navigate]);

  const setFilter = (patch: Partial<DirectorySearch>) =>
    navigate({
      search: (p) => {
        const merged = { ...p, ...patch };
        if (!("page" in patch)) merged.page = undefined;
        return merged;
      },
    });

  const activeCount =
    (sp.country ? 1 : 0) +
    (sp.type ? sp.type.split(",").length : 0) +
    (sp.sector ? sp.sector.split(",").length : 0) +
    (sp.asa ? 1 : 0);

  const facets = data?.facets;
  const typeSet = new Set(sp.type ? sp.type.split(",") : []);
  const sectorSet = new Set(sp.sector ? sp.sector.split(",") : []);

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 md:grid-cols-[240px_1fr]">
      <aside className="glass-panel space-y-6 rounded-2xl p-4 md:sticky md:top-24 md:self-start">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">
            {t("directory.filters")}
            {activeCount > 0 && (
              <span className="ml-1 text-muted">({activeCount})</span>
            )}
          </h2>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() =>
                navigate({ search: (p) => ({ search: p.search, sort: p.sort }) })
              }
              className="text-xs text-stellar-dim transition-colors hover:text-stellar"
            >
              {t("directory.reset")}
            </button>
          )}
        </div>

        <label className="chip-interactive flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted hover:bg-surface hover:text-ink">
          <input
            type="checkbox"
            checked={!!sp.asa}
            onChange={() => setFilter({ asa: sp.asa ? undefined : true })}
            className="accent-solar"
          />
          {t("directory.asa_only")}
        </label>

        <FacetGroup
          title={t("directory.country")}
          values={facets?.countries ?? []}
          label={(v) => `${isoToFlag(v)} ${v}`}
          active={(v) => sp.country === v}
          onToggle={(v) => setFilter({ country: sp.country === v ? undefined : v })}
        />
        <FacetGroup
          title={t("directory.type")}
          values={facets?.types ?? []}
          label={(v) => t(`entityType.${v}`)}
          active={(v) => typeSet.has(v)}
          onToggle={(v) => setFilter({ type: toggleCsv(sp.type, v) })}
        />
        <FacetGroup
          title={t("directory.sector")}
          values={facets?.sectors ?? []}
          label={(v) => t(`sector.${v}`)}
          active={(v) => sectorSet.has(v)}
          onToggle={(v) => setFilter({ sector: toggleCsv(sp.sector, v) })}
        />
      </aside>

      <div className="space-y-6">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={t("directory.search_placeholder")}
            className="input h-12 w-full rounded-xl border border-border bg-surface/80 pl-10 pr-10 text-ink placeholder:text-muted backdrop-blur-sm"
          />
          {term && (
            <button
              type="button"
              onClick={() => setTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-ink"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            {isLoading
              ? t("directory.loading")
              : t("directory.results", { count: data?.meta.total ?? 0 })}
          </p>
          <div className="flex items-center gap-3">
            <Link
              to="/map"
              search={{
                country: sp.country,
                type: sp.type,
                sector: sp.sector,
                asa: sp.asa,
              }}
              className="inline-flex items-center gap-1.5 text-sm text-stellar-dim hover:text-stellar"
            >
              <MapIcon className="size-4" />
              {t("map.view_on_map")}
            </Link>
            <select
              value={sp.sort ?? "relevance"}
              onChange={(e) => setFilter({ sort: e.target.value as Sort })}
              className="h-9 rounded-lg border border-border bg-surface px-2 text-sm text-ink focus:outline-none"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isError ? (
          <p className="py-16 text-center text-muted">{t("directory.error")}</p>
        ) : data && data.data.length === 0 ? (
          <p className="py-16 text-center text-muted">
            {t("directory.no_results")}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data?.data.map((e, i) => (
              <div
                key={e.id}
                className="stagger-item"
                style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
              >
                <EntityCard entity={e} />
              </div>
            ))}
          </div>
        )}

        {data && data.meta.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              disabled={sp.page ? sp.page <= 1 : true}
              onClick={() =>
                setFilter({ page: Math.max(1, (sp.page ?? 1) - 1) })
              }
              className="chip-interactive rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink disabled:opacity-40"
            >
              {t("directory.prev")}
            </button>
            <span className="text-sm text-muted">
              {t("directory.page_of", {
                page: sp.page ?? 1,
                total: data.meta.totalPages,
              })}
            </span>
            <button
              type="button"
              disabled={(sp.page ?? 1) >= data.meta.totalPages}
              onClick={() => setFilter({ page: (sp.page ?? 1) + 1 })}
              className="chip-interactive rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink disabled:opacity-40"
            >
              {t("directory.next")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function FacetGroup({
  title,
  values,
  label,
  active,
  onToggle,
}: {
  title: string;
  values: { value: string | null; count: number }[];
  label: (v: string) => string;
  active: (v: string) => boolean;
  onToggle: (v: string) => void;
}) {
  const items = values.filter((v): v is { value: string; count: number } =>
    Boolean(v.value),
  );
  if (items.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
        {title}
      </h3>
      <div className="space-y-0.5">
        {items.slice(0, 12).map((it) => (
          <button
            key={it.value}
            type="button"
            onClick={() => onToggle(it.value)}
            className={cn(
              "chip-interactive flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm",
              active(it.value)
                ? "bg-stellar/10 text-ink ring-1 ring-stellar/25"
                : "text-muted hover:bg-surface hover:text-ink",
            )}
          >
            <span className="truncate">{label(it.value)}</span>
            <span className="ml-2 shrink-0 text-xs text-muted">{it.count}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
