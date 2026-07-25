import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { publicationsQueryOptions } from "~/lib/publications";
import { useSeo } from "~/lib/seo";
import {
  PublicationCard,
  PublicationCardSkeleton,
  PublicationFilters,
} from "~/components/publication";

export const Route = createFileRoute("/publications")({
  component: PublicationsPage,
});

function PublicationsPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);

  useSeo({
    title: `${t("publications.title")} — Africa Space`,
    description: t("publications.subtitle"),
  });

  const { data, isLoading } = useQuery(
    publicationsQueryOptions({
      type: typeFilter ?? undefined,
      page,
    }),
  );

  const handleFilterChange = (type: string | null) => {
    setTypeFilter(type);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-ink">{t("publications.title")}</h1>
      <p className="mt-1 text-muted">{t("publications.subtitle")}</p>

      <div className="mt-6">
        <PublicationFilters active={typeFilter} onChange={handleFilterChange} />
      </div>

      {isLoading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <PublicationCardSkeleton key={i} />
          ))}
        </div>
      ) : !data?.data.length ? (
        <div className="mt-16 rounded-2xl border border-border bg-surface/60 p-12 text-center">
          <p className="text-muted">{t("publications.empty")}</p>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.data.map((p) => (
              <PublicationCard key={p.id} publication={p} />
            ))}
          </div>

          {data.meta.totalPages > 1 && (
            <div className="mt-10 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-lg px-3 py-1 text-sm text-muted hover:bg-white/5 disabled:opacity-30"
              >
                ← {t("directory.prev")}
              </button>
              <span className="px-3 py-1 text-sm text-muted">
                {t("directory.page_of", {
                  page,
                  total: data.meta.totalPages,
                })}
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
