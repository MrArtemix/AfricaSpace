import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  BarChart3,
  Eye,
  FileText,
  FolderKanban,
  Loader2,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { nicheQueryOptions } from "~/lib/niche";
import { publicationsQueryOptions } from "~/lib/publications";
import { programsQueryOptions } from "~/lib/programs";

export const Route = createFileRoute("/_authed/analytics")({
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { t } = useTranslation();
  const { data: niche } = useQuery(nicheQueryOptions());
  const entityId = niche?.id;

  const { data: publications } = useQuery({
    ...publicationsQueryOptions({ entityId: entityId ?? "" }),
    enabled: !!entityId,
  });

  const { data: programs } = useQuery({
    ...programsQueryOptions({ entityId: entityId ?? "" }),
    enabled: !!entityId,
  });

  const stats = [
    {
      label: t("analytics.profile_views"),
      value: "1,247",
      change: "+12.5%",
      trend: "up",
      icon: Eye,
      color: "text-blue-400",
    },
    {
      label: t("analytics.followers"),
      value: "89",
      change: "+5.2%",
      trend: "up",
      icon: Users,
      color: "text-green-400",
    },
    {
      label: t("analytics.publications"),
      value: String(publications?.meta?.total ?? 0),
      change: "+3",
      trend: "up",
      icon: FileText,
      color: "text-purple-400",
    },
    {
      label: t("analytics.projects"),
      value: String(programs?.meta?.total ?? 0),
      change: "+1",
      trend: "up",
      icon: FolderKanban,
      color: "text-orange-400",
    },
  ];

  const engagementData = [
    { label: t("analytics.likes"), value: 234 },
    { label: t("analytics.comments"), value: 56 },
    { label: t("analytics.shares"), value: 89 },
  ];

  const topContent = [
    { title: "Programme d'observation Terre", views: 342, type: "project" },
    { title: "Partenariat avec l'ESA", views: 256, type: "publication" },
    { title: "Lancement satellite", views: 198, type: "event" },
  ];

  const trafficSources = [
    { label: t("analytics.direct"), value: 45 },
    { label: t("analytics.search"), value: 28 },
    { label: t("analytics.social"), value: 18 },
    { label: t("analytics.referral"), value: 9 },
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t("analytics.title")}</h1>
          <p className="mt-1 text-sm text-muted">{t("analytics.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <select className="input w-auto text-sm">
            <option value="7d">{t("analytics.last_7_days")}</option>
            <option value="30d">{t("analytics.last_30_days")}</option>
            <option value="90d">{t("analytics.last_90_days")}</option>
          </select>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border bg-surface p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">{stat.label}</span>
              <stat.icon className={`size-5 ${stat.color}`} />
            </div>
            <p className="mt-2 text-2xl font-bold text-ink">{stat.value}</p>
            <div className="mt-1 flex items-center gap-1 text-xs">
              {stat.trend === "up" ? (
                <TrendingUp className="size-3 text-green-400" />
              ) : (
                <TrendingDown className="size-3 text-red-400" />
              )}
              <span className={stat.trend === "up" ? "text-green-400" : "text-red-400"}>
                {stat.change}
              </span>
              <span className="text-muted">{t("analytics.vs_last_period")}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 text-sm font-semibold text-ink">{t("analytics.engagement")}</h2>
          <div className="space-y-4">
            {engagementData.map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <span className="text-sm text-muted">{item.label}</span>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-32 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full bg-stellar"
                      style={{ width: `${(item.value / 300) * 100}%` }}
                    />
                  </div>
                  <span className="w-12 text-right text-sm font-medium text-ink">
                    {item.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 text-sm font-semibold text-ink">{t("analytics.top_content")}</h2>
          <div className="space-y-3">
            {topContent.map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-lg bg-surface-2 p-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{item.title}</p>
                  <p className="text-xs text-muted capitalize">{item.type}</p>
                </div>
                <span className="text-sm font-medium text-stellar">{item.views} {t("analytics.views")}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 text-sm font-semibold text-ink">{t("analytics.traffic_sources")}</h2>
          <div className="space-y-4">
            {trafficSources.map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <span className="text-sm text-muted">{item.label}</span>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-32 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full bg-solar"
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                  <span className="w-12 text-right text-sm font-medium text-ink">
                    {item.value}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 text-sm font-semibold text-ink">{t("analytics.recent_activity")}</h2>
          <div className="space-y-3">
            {[
              { action: t("analytics.viewed_profile"), time: "Il y a 2h", user: "Jean Dupont" },
              { action: t("analytics.viewed_profile"), time: "Il y a 5h", user: "Marie Koné" },
              { action: t("analytics.followed"), time: "Hier", user: "Ahmed Ben Ali" },
              { action: t("analytics.viewed_profile"), time: "Hier", user: "Sophie Martin" },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium text-ink">{item.user}</span>
                  <span className="text-muted"> {item.action}</span>
                </div>
                <span className="text-xs text-muted">{item.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
