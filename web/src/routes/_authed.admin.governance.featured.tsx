import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/governance/featured")({
  component: GovernanceFeatured,
});

function GovernanceFeatured() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [entityId, setEntityId] = useState("");

  useSeo({ title: `${t("admin.governanceFeatured")} — ${t("admin.title")}` });

  const { data: featured, isLoading } = useQuery({
    queryKey: ["admin", "governance", "featured"],
    queryFn: async () => {
      const res = await api.admin.governance.featured.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const addFeatured = useMutation({
    mutationFn: async (eid: string) => {
      const res = await api.admin.governance.featured.$post({ json: { entityId: eid } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "governance", "featured"] });
      setEntityId("");
    },
  });

  const removeFeatured = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.admin.governance.featured[":id"].$delete({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "governance", "featured"] }),
  });

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-white">{t("admin.governanceFeatured")}</h3>

      {/* Add form */}
      <div className="flex gap-2">
        <input
          type="text"
          value={entityId}
          onChange={(e) => setEntityId(e.target.value)}
          placeholder={t("admin.governanceFeaturedPlaceholder")}
          className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none"
        />
        <button
          onClick={() => addFeatured.mutate(entityId)}
          disabled={!entityId || addFeatured.isPending}
          className="rounded-lg bg-stellar px-4 py-2 text-sm font-medium text-white hover:bg-stellar/80 disabled:opacity-50"
        >
          {t("admin.governanceFeaturedAdd")}
        </button>
      </div>

      {/* List */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted">
              <th className="pb-2 font-medium">ID</th>
              <th className="pb-2 font-medium">{t("admin.entityName")}</th>
              <th className="pb-2 font-medium">{t("admin.entityType")}</th>
              <th className="pb-2 font-medium">{t("admin.entityCountry")}</th>
              <th className="pb-2 font-medium">{t("admin.position")}</th>
              <th className="pb-2 font-medium">{t("admin.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {featured?.map((f: {
              id: string;
              entityId: string;
              position: number;
              entityName: string;
              entityType: string;
              entityCountry: string;
            }) => (
              <tr key={f.id} className="border-b border-border/50">
                <td className="py-2 text-muted text-xs">{f.entityId}</td>
                <td className="py-2 text-ink">{f.entityName}</td>
                <td className="py-2 text-muted">{f.entityType}</td>
                <td className="py-2 text-muted">{f.entityCountry}</td>
                <td className="py-2 text-muted">{f.position}</td>
                <td className="py-2">
                  <button
                    onClick={() => removeFeatured.mutate(f.id)}
                    className="text-xs text-red-400 hover:text-red-300"
                  >
                    {t("admin.remove")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
