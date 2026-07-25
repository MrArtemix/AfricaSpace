import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/governance/sectors")({
  component: GovernanceSectors,
});

function GovernanceSectors() {
  const { t } = useTranslation();

  useSeo({ title: `${t("admin.governanceSectors")} — ${t("admin.title")}` });

  const { data: sectors, isLoading } = useQuery({
    queryKey: ["admin", "governance", "sectors"],
    queryFn: async () => {
      const res = await api.admin.governance.sectors.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;

  const sectorLabels: Record<string, string> = {
    earth_observation: "Earth Observation",
    telecom: "Telecom",
    navigation: "Navigation",
    exploration: "Exploration",
    launch_services: "Launch Services",
    education: "Education",
    media: "Media",
    defense: "Defense",
  };

  return (
    <div>
      <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.governanceSectors")}</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {sectors?.map((s: { key: string; count: number }) => (
          <div key={s.key} className="rounded-xl border border-border bg-surface p-4">
            <p className="text-sm font-medium text-ink">{sectorLabels[s.key] ?? s.key}</p>
            <p className="mt-1 text-2xl font-bold text-stellar">{s.count}</p>
            <p className="text-xs text-muted">{t("admin.entities").toLowerCase()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
