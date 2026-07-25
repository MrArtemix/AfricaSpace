import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/governance/countries")({
  component: GovernanceCountries,
});

function GovernanceCountries() {
  const { t } = useTranslation();

  useSeo({ title: `${t("admin.governanceCountries")} — ${t("admin.title")}` });

  const { data: countries, isLoading } = useQuery({
    queryKey: ["admin", "governance", "countries"],
    queryFn: async () => {
      const res = await api.admin.governance.countries.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;

  return (
    <div>
      <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.governanceCountries")}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted">
              <th className="pb-2 font-medium">{t("admin.governanceCountry")}</th>
              <th className="pb-2 font-medium">{t("admin.entities")}</th>
            </tr>
          </thead>
          <tbody>
            {countries?.map((c: { country: string; count: number }) => (
              <tr key={c.country} className="border-b border-border/50">
                <td className="py-2 text-ink">{c.country}</td>
                <td className="py-2 text-muted">{c.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
