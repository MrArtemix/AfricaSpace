import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { discoveriesQueryOptions } from "~/lib/discoveries";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/discoveries")({
  component: DiscoveriesPage,
});

function DiscoveriesPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);

  useSeo({
    title: `${t("discoveries.title")} — Africa Space`,
    description: t("discoveries.subtitle"),
  });

  const { data, isLoading } = useQuery(discoveriesQueryOptions({ page }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-ink">{t("discoveries.title")}</h1>
      <p className="mt-1 text-muted">{t("discoveries.subtitle")}</p>

      {isLoading ? (
        <p className="py-16 text-center text-muted">{t("directory.loading")}</p>
      ) : !data?.data.length ? (
        <p className="py-16 text-center text-muted">{t("discoveries.empty")}</p>
      ) : (
        <div className="mt-8 space-y-4">
          {data.data.map((d) => (
            <div key={d.id} className="rounded-2xl border border-border bg-surface/60 p-5">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                  {t(`discoveries.type_${d.type}`)}
                </span>
                <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                  {d.domain}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-ink">{d.title}</h2>
              {d.summary && (
                <p className="mt-1 text-sm text-muted line-clamp-3">{d.summary}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {data && data.meta.totalPages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          <button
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
