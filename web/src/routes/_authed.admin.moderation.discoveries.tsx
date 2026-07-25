import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/moderation/discoveries")({
  component: ModerationDiscoveries,
});

const STATUS_TABS = ["pending", "approved", "rejected"] as const;

function ModerationDiscoveries() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);

  useSeo({ title: `${t("admin.moderationDiscoveries")} — ${t("admin.title")}` });

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "moderation", "discoveries", status, page],
    queryFn: async () => {
      const res = await api.admin.moderation.discoveries.$get({
        query: { status, page: String(page) },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const moderate = useMutation({
    mutationFn: async ({ id, status: s }: { id: string; status: "approved" | "rejected" }) => {
      const res = await api.admin.moderation.discoveries[":id"].$put({
        param: { id },
        json: { status: s },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "moderation", "discoveries"] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-lg bg-surface-2 p-1">
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1); }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              status === s ? "bg-stellar text-white" : "text-muted hover:text-ink"
            }`}
          >
            {t(`admin.${s}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-muted">{t("directory.loading")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th className="pb-2 font-medium">{t("admin.title")}</th>
                <th className="pb-2 font-medium">{t("admin.type")}</th>
                <th className="pb-2 font-medium">Domain</th>
                <th className="pb-2 font-medium">{t("admin.entity")}</th>
                <th className="pb-2 font-medium">{t("admin.createdBy")}</th>
                <th className="pb-2 font-medium">{t("admin.date")}</th>
                <th className="pb-2 font-medium">{t("admin.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((d: { id: string; title: string; type: string; domain: string; entityName: string; createdByName: string; createdAt: string }) => (
                <tr key={d.id} className="border-b border-border/50">
                  <td className="py-2 text-ink">{d.title}</td>
                  <td className="py-2 text-muted">{d.type}</td>
                  <td className="py-2 text-muted">{d.domain}</td>
                  <td className="py-2 text-muted">{d.entityName}</td>
                  <td className="py-2 text-muted">{d.createdByName ?? "—"}</td>
                  <td className="py-2 text-muted text-xs">{new Date(d.createdAt).toLocaleDateString("fr")}</td>
                  <td className="py-2 flex gap-2">
                    {status === "pending" && (
                      <>
                        <button
                          onClick={() => moderate.mutate({ id: d.id, status: "approved" })}
                          className="text-xs text-emerald-400 hover:text-emerald-300"
                        >
                          {t("admin.approve")}
                        </button>
                        <button
                          onClick={() => moderate.mutate({ id: d.id, status: "rejected" })}
                          className="text-xs text-red-400 hover:text-red-300"
                        >
                          {t("admin.reject")}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-center gap-2">
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="rounded-lg px-3 py-1 text-sm text-muted hover:bg-white/5 disabled:opacity-30">←</button>
        <span className="px-3 py-1 text-sm text-muted">{page} / {data?.meta.totalPages ?? 1}</span>
        <button onClick={() => setPage((p) => p + 1)} disabled={page >= (data?.meta.totalPages ?? 1)} className="rounded-lg px-3 py-1 text-sm text-muted hover:bg-white/5 disabled:opacity-30">→</button>
      </div>
    </div>
  );
}
