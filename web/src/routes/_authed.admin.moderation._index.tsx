import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/moderation/_index")({
  component: ModerationOverview,
});

function ModerationOverview() {
  const { t } = useTranslation();

  useSeo({ title: `${t("admin.moderation")} — ${t("admin.title")}` });

  const [pubs, disc, progs] = useQuery({
    queryKey: ["admin", "moderation", "overview"],
    queryFn: async () => {
      const [p, d, pr] = await Promise.all([
        api.admin.moderation.publications.$get({ query: { status: "pending", page: "1" } }),
        api.admin.moderation.discoveries.$get({ query: { status: "pending", page: "1" } }),
        api.admin.moderation.programs.$get({ query: { status: "pending", page: "1" } }),
      ]);
      return [
        p.ok ? (await p.json()).meta.total : 0,
        d.ok ? (await d.json()).meta.total : 0,
        pr.ok ? (await pr.json()).meta.total : 0,
      ] as const;
    },
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/admin/moderation/publications"
          className="rounded-xl border border-border bg-surface p-6 hover:border-stellar/50 transition-colors"
        >
          <p className="text-xs text-muted">{t("admin.moderationPublications")}</p>
          <p className="mt-1 text-3xl font-bold text-amber-400">{pubs.data?.[0] ?? "—"}</p>
          <p className="text-xs text-muted">{t("admin.moderationPending")}</p>
        </Link>
        <Link
          to="/admin/moderation/discoveries"
          className="rounded-xl border border-border bg-surface p-6 hover:border-stellar/50 transition-colors"
        >
          <p className="text-xs text-muted">{t("admin.moderationDiscoveries")}</p>
          <p className="mt-1 text-3xl font-bold text-cyan-400">{disc.data?.[1] ?? "—"}</p>
          <p className="text-xs text-muted">{t("admin.moderationPending")}</p>
        </Link>
        <Link
          to="/admin/moderation/programs"
          className="rounded-xl border border-border bg-surface p-6 hover:border-stellar/50 transition-colors"
        >
          <p className="text-xs text-muted">{t("admin.moderationPrograms")}</p>
          <p className="mt-1 text-3xl font-bold text-purple-400">{progs.data?.[2] ?? "—"}</p>
          <p className="text-xs text-muted">{t("admin.moderationPending")}</p>
        </Link>
      </div>
    </div>
  );
}
