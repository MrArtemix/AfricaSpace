import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/logs")({
  component: AdminLogs,
});

function AdminLogs() {
  const { t } = useTranslation();

  useSeo({ title: `${t("admin.title")} — ${t("admin.auditLogs")}` });

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "logs"],
    queryFn: async () => {
      const res = await api.admin.logs.$get({ query: { page: "1" } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold text-white">{t("admin.auditLogs")}</h2>

      {isLoading ? (
        <p className="text-muted">{t("directory.loading")}</p>
      ) : data?.data?.length === 0 ? (
        <p className="text-muted">{t("admin.noData")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="pb-2 pr-4">{t("admin.logDate")}</th>
                <th className="pb-2 pr-4">{t("admin.logAction")}</th>
                <th className="pb-2 pr-4">{t("admin.logTarget")}</th>
                <th className="pb-2">{t("admin.logUser")}</th>
              </tr>
            </thead>
            <tbody>
              {data?.data?.map((log: { id: string; userId: string; action: string; targetType: string; targetId: string | null; createdAt: string }) => (
                <tr key={log.id} className="border-b border-border/50">
                  <td className="py-2 pr-4 text-muted">
                    {log.createdAt ? new Date(log.createdAt).toLocaleDateString("fr") : "—"}
                  </td>
                  <td className="py-2 pr-4">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${
                      log.action.includes("certified") ? "bg-amber-500/20 text-amber-400" :
                      log.action.includes("verified") ? "bg-emerald-500/20 text-emerald-400" :
                      log.action.includes("rejected") ? "bg-red-500/20 text-red-400" :
                      "bg-blue-500/20 text-blue-400"
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-muted">
                    {log.targetType}:{log.targetId ?? "—"}
                  </td>
                  <td className="py-2 text-muted">{log.userId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data?.meta && (
        <p className="mt-4 text-sm text-muted">
          {data.meta.total} {t("admin.totalResults")}
        </p>
      )}
    </div>
  );
}
