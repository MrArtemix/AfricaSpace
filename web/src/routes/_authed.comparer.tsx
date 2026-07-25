import { useQueries } from "@tanstack/react-query";
import { Link, createFileRoute, redirect } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { EntityPicker } from "~/components/entity/entity-picker";
import { authClient } from "~/lib/auth";
import {
  entityDetailQueryOptions,
  type EntityDetail,
  type EntityListItem,
} from "~/lib/entities";
import { isoToFlag } from "~/lib/flag";
import { isPlatformAdminRole } from "~/lib/platform-admins";
import { useSeo } from "~/lib/seo";
import { cn } from "~/lib/utils";

type CompareSearch = { a?: string; b?: string; c?: string };

export const Route = createFileRoute("/_authed/comparer")({
  beforeLoad: async () => {
    const { data } = await authClient.getSession();
    const role = (data?.user as { role?: string } | undefined)?.role;
    if (!isPlatformAdminRole(role)) {
      throw redirect({ to: "/dashboard" });
    }
  },
  validateSearch: (s: Record<string, unknown>): CompareSearch => ({
    a: typeof s.a === "string" && s.a ? s.a : undefined,
    b: typeof s.b === "string" && s.b ? s.b : undefined,
    c: typeof s.c === "string" && s.c ? s.c : undefined,
  }),
  component: ComparePage,
});

function dash(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

function satelliteCount(e: EntityDetail | undefined): string {
  if (!e) return "—";
  const sats = Array.isArray(e.satellites) ? e.satellites : [];
  return String(sats.length);
}

function expertiseLabel(e: EntityDetail | undefined): string {
  if (!e) return "—";
  const domains = Array.isArray(e.expertiseDomains) ? e.expertiseDomains : [];
  if (!domains.length) return "—";
  return domains.join(", ");
}

function ComparePage() {
  const { t } = useTranslation();
  const navigate = Route.useNavigate();
  const sp = Route.useSearch();
  const slugs = useMemo(
    () => [sp.a, sp.b, sp.c].filter((s): s is string => !!s),
    [sp.a, sp.b, sp.c],
  );

  useSeo({
    title: `${t("compare.title")} — Africa Space`,
    description: t("compare.subtitle"),
    url: "https://africaspace.africa/comparer",
  });

  const details = useQueries({
    queries: slugs.map((slug) => ({
      ...entityDetailQueryOptions(slug),
    })),
  });

  const entities = details.map((q) => q.data).filter(Boolean) as EntityDetail[];
  const loading = details.some((q) => q.isLoading);

  const setSlugs = (next: string[]) => {
    navigate({
      search: {
        a: next[0],
        b: next[1],
        c: next[2],
      },
      replace: true,
    });
  };

  const addEntity = (item: EntityListItem) => {
    if (slugs.includes(item.slug) || slugs.length >= 3) return;
    setSlugs([...slugs, item.slug]);
  };

  const removeAt = (index: number) => {
    setSlugs(slugs.filter((_, i) => i !== index));
  };

  const rows: { key: string; label: string; values: string[] }[] = [
    {
      key: "country",
      label: t("compare.row_country"),
      values: entities.map((e) => `${isoToFlag(e.country)} ${e.country}`),
    },
    {
      key: "type",
      label: t("compare.row_type"),
      values: entities.map((e) => t(`entityType.${e.type}`)),
    },
    {
      key: "founded",
      label: t("compare.row_founded"),
      values: entities.map((e) => dash(e.foundedYear)),
    },
    {
      key: "staff",
      label: t("compare.row_staff"),
      values: entities.map((e) => dash(e.staff)),
    },
    {
      key: "satellites",
      label: t("compare.row_satellites"),
      values: entities.map((e) => satelliteCount(e)),
    },
    {
      key: "expertise",
      label: t("compare.row_expertise"),
      values: entities.map((e) => expertiseLabel(e)),
    },
  ];

  // Pad values for rows when still loading fewer columns
  const colCount = Math.max(slugs.length, 1);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
        {t("compare.title")}
      </h1>
      <p className="mt-2 max-w-2xl text-muted">{t("compare.subtitle")}</p>

      <div className="mt-8 space-y-3">
        <p className="text-sm text-muted">
          {t("compare.pick_hint", { count: slugs.length, max: 3 })}
        </p>
        {slugs.length < 3 && (
          <EntityPicker excludeSlugs={slugs} onSelect={addEntity} />
        )}
      </div>

      {slugs.length === 0 && (
        <p className="mt-10 rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted">
          {t("compare.empty")}
        </p>
      )}

      {slugs.length >= 2 && (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[36rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-surface/80">
                <th className="sticky left-0 z-10 bg-surface/95 px-4 py-3 text-left font-medium text-muted backdrop-blur">
                  {t("compare.criteria")}
                </th>
                {slugs.map((slug, i) => {
                  const e = details[i]?.data;
                  return (
                    <th key={slug} className="min-w-[10rem] px-4 py-3 text-left">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {e ? (
                            <Link
                              to="/entity/$slug"
                              params={{ slug: e.slug }}
                              className="font-semibold text-ink hover:text-solar"
                            >
                              {e.acronym || e.name}
                            </Link>
                          ) : (
                            <span className="font-semibold text-muted">{slug}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAt(i)}
                          className="shrink-0 rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-ink"
                          aria-label={t("compare.remove")}
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {loading && entities.length < 2 ? (
                <tr>
                  <td
                    colSpan={colCount + 1}
                    className="px-4 py-10 text-center text-muted"
                  >
                    {t("directory.loading")}
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr
                    key={row.key}
                    className={cn(
                      "border-b border-border/70",
                      idx % 2 === 0 ? "bg-surface/30" : "bg-transparent",
                    )}
                  >
                    <th className="sticky left-0 z-10 bg-night/95 px-4 py-3 text-left font-medium text-muted backdrop-blur">
                      {row.label}
                    </th>
                    {slugs.map((_, i) => (
                      <td key={`${row.key}-${i}`} className="px-4 py-3 text-ink/90">
                        {row.values[i] ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {slugs.length === 1 && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface/40 px-4 py-3">
          <p className="text-sm text-muted">{t("compare.need_more")}</p>
          <button
            type="button"
            onClick={() => removeAt(0)}
            className="shrink-0 rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:text-ink"
          >
            {t("compare.remove")}
          </button>
        </div>
      )}
    </div>
  );
}
