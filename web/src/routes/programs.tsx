import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Rocket, Search } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { programsQueryOptions, type Program } from "~/lib/programs";
import { ProgramCard } from "~/components/programs/program-card";
import { useSeo } from "~/lib/seo";
import { cn } from "~/lib/utils";

export const Route = createFileRoute("/programs")({
  component: ProgramsPage,
});

function ProgramsPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [domainFilter, setDomainFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<"newest" | "oldest" | "title">("newest");
  const [search, setSearch] = useState("");

  useSeo({
    title: `${t("programs.title")} — Africa Space`,
    description: t("programs.subtitle"),
  });

  const { data, isLoading } = useQuery(
    programsQueryOptions({
      domain: domainFilter ?? undefined,
      status: statusFilter ?? undefined,
      sort,
      search: search || undefined,
      page,
    }),
  );

  const resetFilters = () => {
    setDomainFilter(null);
    setStatusFilter(null);
    setSort("newest");
    setSearch("");
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-ink">{t("programs.title")}</h1>
      <p className="mt-1 text-muted">{t("programs.subtitle")}</p>

      <div className="mt-6 flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t("directory.search_placeholder", "Search a program, an entity…")}
            className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={domainFilter ?? ""}
            onChange={(e) => {
              setDomainFilter(e.target.value || null);
              setPage(1);
            }}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink focus:border-stellar focus:outline-none"
          >
            <option value="">{t("programs.field_domain", "Domain")}</option>
            <option value="earth_observation">{t("programDomain.earth_observation")}</option>
            <option value="telecom">{t("programDomain.telecom")}</option>
            <option value="navigation">{t("programDomain.navigation")}</option>
            <option value="exploration">{t("programDomain.exploration")}</option>
            <option value="education">{t("programDomain.education")}</option>
            <option value="research">{t("programDomain.research")}</option>
            <option value="defense">{t("programDomain.defense")}</option>
          </select>

          <select
            value={statusFilter ?? ""}
            onChange={(e) => {
              setStatusFilter(e.target.value || null);
              setPage(1);
            }}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink focus:border-stellar focus:outline-none"
          >
            <option value="">{t("programs.field_status", "Status")}</option>
            <option value="planned">{t("programStatus.planned")}</option>
            <option value="active">{t("programStatus.active")}</option>
            <option value="completed">{t("programStatus.completed")}</option>
            <option value="cancelled">{t("programStatus.cancelled")}</option>
            <option value="suspended">{t("programStatus.suspended")}</option>
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as typeof sort);
              setPage(1);
            }}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink focus:border-stellar focus:outline-none"
          >
          <option value="newest">{t("programs.sort_newest", "Newest")}</option>
          <option value="oldest">{t("programs.sort_oldest", "Oldest")}</option>
          <option value="title">{t("programs.sort_title", "Title")}</option>
          </select>

          {(domainFilter || statusFilter || sort !== "newest" || search) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-muted hover:text-solar transition-colors"
            >
              {t("directory.reset", "Reset")}
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-8 space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton items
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
      ) : !data?.data.length ? (
        <div className="mt-16 rounded-2xl border border-border bg-surface/60 p-12 text-center">
          <p className="text-muted">{t("programs.empty")}</p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {data.data.map((p) => (
            <ProgramCard key={p.id} program={p} />
          ))}
        </div>
      )}

      {data && data.meta.totalPages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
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
    </div>
  );
}
