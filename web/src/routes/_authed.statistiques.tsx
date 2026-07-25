import { useQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  ArcElement,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Building2, Globe2, Loader2, Rocket, Users } from "lucide-react";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { useTranslation } from "react-i18next";
import { authClient } from "~/lib/auth";
import { entityStatsQueryOptions } from "~/lib/entities";
import { isoToFlag } from "~/lib/flag";
import { isPlatformAdminRole } from "~/lib/platform-admins";
import { useSeo } from "~/lib/seo";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
);

export const Route = createFileRoute("/_authed/statistiques")({
  beforeLoad: async () => {
    const { data } = await authClient.getSession();
    const role = (data?.user as { role?: string } | undefined)?.role;
    if (!isPlatformAdminRole(role)) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: StatsPage,
});

const CHART_COLORS = [
  "#e8c97a",
  "#4f7cff",
  "#5ad1e8",
  "#34d399",
  "#f472b6",
  "#a78bfa",
  "#fb923c",
  "#94a3b8",
];

const chartDefaults = {
  color: "#8b93ad",
  borderColor: "#232a45",
};

function StatsPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useQuery(entityStatsQueryOptions());

  useSeo({
    title: `${t("stats.title")} — Africa Space`,
    description: t("stats.subtitle"),
    url: "https://africaspace.africa/statistiques",
  });

  if (isLoading) {
    return (
      <div className="py-32 text-center text-muted">
        <Loader2 className="mx-auto size-6 animate-spin" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-32 text-center text-muted">
        {t("stats.error")}
      </div>
    );
  }

  const { totals, byCountry, byType, byFoundedYear } = data;

  const counters = [
    { label: t("stats.total_entities"), value: totals.entities, icon: Globe2 },
    { label: t("stats.total_countries"), value: totals.countries, icon: Building2 },
    { label: t("stats.total_startups"), value: totals.startups, icon: Rocket },
    { label: t("stats.total_agencies"), value: totals.agencies, icon: Users },
  ];

  const countryChart = {
    labels: byCountry.map((c) => `${isoToFlag(c.value)} ${c.value}`),
    datasets: [
      {
        label: t("stats.entities"),
        data: byCountry.map((c) => c.count),
        backgroundColor: "#4f7cff",
        borderRadius: 6,
        barThickness: 14,
      },
    ],
  };

  const typeChart = {
    labels: byType.map((row) => t(`entityType.${row.value}`)),
    datasets: [
      {
        data: byType.map((row) => row.count),
        backgroundColor: byType.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]),
        borderWidth: 0,
      },
    ],
  };

  const foundedChart = {
    labels: byFoundedYear.map((r) => String(r.year)),
    datasets: [
      {
        label: t("stats.creations"),
        data: byFoundedYear.map((r) => r.count),
        borderColor: "#e8c97a",
        backgroundColor: "rgba(232, 201, 122, 0.15)",
        fill: true,
        tension: 0.3,
        pointRadius: 2,
      },
    ],
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
        {t("stats.title")}
      </h1>
      <p className="mt-2 max-w-2xl text-muted">{t("stats.subtitle")}</p>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counters.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-border bg-surface/60 p-5"
          >
            <c.icon className="size-5 text-stellar-dim" />
            <p className="mt-3 text-2xl font-bold text-ink tabular-nums">
              {c.value.toLocaleString("fr-FR")}
            </p>
            <p className="mt-1 text-xs text-muted">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface/50 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            {t("stats.by_country")}
          </h2>
          <div className="mt-4 h-[360px]">
            <Bar
              data={countryChart}
              options={{
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: {
                    ticks: { color: chartDefaults.color },
                    grid: { color: chartDefaults.borderColor },
                  },
                  y: {
                    ticks: { color: chartDefaults.color, font: { size: 11 } },
                    grid: { display: false },
                  },
                },
              }}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface/50 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            {t("stats.by_type")}
          </h2>
          <div className="mx-auto mt-4 h-[320px] max-w-sm">
            <Doughnut
              data={typeChart}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: "bottom",
                    labels: { color: chartDefaults.color, boxWidth: 12, font: { size: 11 } },
                  },
                },
              }}
            />
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-surface/50 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          {t("stats.founded_evolution")}
        </h2>
        <p className="mt-1 text-xs text-muted">
          {t("stats.founded_note", { count: totals.withFoundedYear })}
        </p>
        <div className="mt-4 h-[280px]">
          <Line
            data={foundedChart}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: {
                  ticks: {
                    color: chartDefaults.color,
                    maxRotation: 0,
                    autoSkip: true,
                    maxTicksLimit: 12,
                  },
                  grid: { color: chartDefaults.borderColor },
                },
                y: {
                  ticks: { color: chartDefaults.color },
                  grid: { color: chartDefaults.borderColor },
                  beginAtZero: true,
                },
              },
            }}
          />
        </div>
      </section>
    </div>
  );
}
