import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/contact-requests")({
  component: AdminContactRequests,
});

function AdminContactRequests() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<string>("");

  useSeo({ title: `${t("admin.title")} — ${t("admin.contactRequests")}` });

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "contact-requests", status],
    queryFn: async () => {
      const params: Record<string, string> = { page: "1" };
      if (status) params.status = status;
      const res = await api["contact-requests"].$get({ query: params });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold text-white">{t("admin.contactRequests")}</h2>

      <div className="mb-4 flex gap-2">
        {["", "pending", "approved", "rejected"].map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`rounded-lg px-3 py-1 text-sm ${status === s ? "bg-stellar/20 text-stellar" : "text-muted hover:text-ink"}`}
          >
            {s || t("admin.all")}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-muted">{t("directory.loading")}</p>
      ) : data?.data?.length === 0 ? (
        <p className="text-muted">{t("admin.noData")}</p>
      ) : (
        <div className="space-y-3">
          {data?.data?.map((cr: { id: string; subject: string; message: string; status: string; createdAt: string; senderId: string; recipientEntityId: string }) => (
            <div key={cr.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-white">{cr.subject}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${
                  cr.status === "approved" ? "bg-emerald-500/20 text-emerald-400" :
                  cr.status === "rejected" ? "bg-red-500/20 text-red-400" :
                  "bg-amber-500/20 text-amber-400"
                }`}>
                  {cr.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted line-clamp-2">{cr.message}</p>
              <p className="mt-2 text-xs text-muted">
                {new Date(cr.createdAt).toLocaleDateString("fr")} · {cr.senderId}
              </p>
            </div>
          ))}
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
