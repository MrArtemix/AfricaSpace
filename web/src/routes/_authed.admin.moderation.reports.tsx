import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/moderation/reports")({
  component: ModerationReports,
});

const STATUS_TABS = ["pending", "resolved", "dismissed"] as const;

const REASON_LABELS: Record<string, string> = {
  spam: "Spam",
  inappropriate: "Inapproprié",
  fake: "Faux",
  other: "Autre",
};

const TARGET_LABELS: Record<string, string> = {
  publication: "Publication",
  discovery: "Découverte",
  program: "Programme",
  entity: "Entité",
};

function ModerationReports() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  useSeo({ title: `${t("admin.moderationReports")} — ${t("admin.title")}` });

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "moderation", "reports", status, page],
    queryFn: async () => {
      const res = await api.admin.moderation.reports.$get({
        query: { status, page: String(page) },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: detail } = useQuery({
    queryKey: ["admin", "moderation", "reports", selectedId],
    queryFn: async () => {
      if (!selectedId) return null;
      const res = await api.admin.moderation.reports[":id"].$get({ param: { id: selectedId } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!selectedId,
  });

  const resolveReport = useMutation({
    mutationFn: async ({ id, status: s, note }: { id: string; status: "resolved" | "dismissed"; note?: string }) => {
      const res = await api.admin.moderation.reports[":id"].$put({
        param: { id },
        json: { status: s, resolutionNote: note },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "moderation", "reports"] });
      setSelectedId(null);
      setResolutionNote("");
    },
  });

  return (
    <div className="space-y-4">
      {/* Status tabs */}
      <div className="flex gap-1 rounded-lg bg-surface-2 p-1">
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1); setSelectedId(null); }}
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
        <div className="grid gap-4 lg:grid-cols-2">
          {/* List */}
          <div className="space-y-2">
            {data?.data.map((r: {
              id: string;
              reporterName: string;
              targetType: string;
              targetId: string;
              reason: string;
              description: string | null;
              createdAt: string;
            }) => (
              <button
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  selectedId === r.id
                    ? "border-stellar bg-stellar/10"
                    : "border-border bg-surface hover:border-border/80"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-medium text-amber-400">
                      {REASON_LABELS[r.reason] ?? r.reason}
                    </span>
                    <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-medium text-muted">
                      {TARGET_LABELS[r.targetType] ?? r.targetType}
                    </span>
                  </div>
                  <span className="text-xs text-muted">
                    {new Date(r.createdAt).toLocaleDateString("fr")}
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink">
                  {r.description ?? t("admin.noData")}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {t("admin.reportedBy")}: {r.reporterName ?? "—"}
                </p>
              </button>
            ))}
            {data?.data.length === 0 && (
              <p className="text-sm text-muted">{t("admin.noData")}</p>
            )}
          </div>

          {/* Detail panel */}
          <div className="rounded-xl border border-border bg-surface p-6">
            {detail ? (
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-muted">{t("admin.reportDetail")}</h4>
                  <dl className="mt-2 space-y-2">
                    <DetailRow label={t("admin.reportedBy")} value={detail.reporterName ?? detail.reporterEmail ?? "—"} />
                    <DetailRow label={t("admin.type")} value={TARGET_LABELS[detail.targetType] ?? detail.targetType} />
                    <DetailRow label={t("admin.target")} value={detail.targetId} />
                    <DetailRow label={t("admin.reason")} value={REASON_LABELS[detail.reason] ?? detail.reason} />
                    <DetailRow label={t("admin.description")} value={detail.description ?? "—"} />
                    <DetailRow label={t("admin.date")} value={new Date(detail.createdAt).toLocaleString("fr")} />
                  </dl>
                </div>

                {detail.status === "pending" && (
                  <div className="space-y-3">
                    <textarea
                      value={resolutionNote}
                      onChange={(e) => setResolutionNote(e.target.value)}
                      placeholder={t("admin.resolutionNote")}
                      rows={2}
                      className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none resize-none"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => resolveReport.mutate({ id: detail.id, status: "resolved", note: resolutionNote })}
                        disabled={resolveReport.isPending}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {t("admin.resolve")}
                      </button>
                      <button
                        onClick={() => resolveReport.mutate({ id: detail.id, status: "dismissed" })}
                        disabled={resolveReport.isPending}
                        className="rounded-lg bg-surface-2 px-3 py-1.5 text-sm font-medium text-muted hover:text-ink disabled:opacity-50"
                      >
                        {t("admin.dismiss")}
                      </button>
                    </div>
                  </div>
                )}

                {detail.status !== "pending" && (
                  <div className="rounded-lg bg-surface-2 p-3">
                    <p className="text-xs text-muted">{t("admin.resolvedBy")}: {detail.reviewedBy ?? "—"}</p>
                    {detail.resolutionNote && (
                      <p className="mt-1 text-sm text-ink">{detail.resolutionNote}</p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">{t("admin.selectReport")}</p>
            )}
          </div>
        </div>
      )}

      {/* Pagination */}
      <div className="flex justify-center gap-2">
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="rounded-lg px-3 py-1 text-sm text-muted hover:bg-white/5 disabled:opacity-30">←</button>
        <span className="px-3 py-1 text-sm text-muted">{page} / {data?.meta.totalPages ?? 1}</span>
        <button onClick={() => setPage((p) => p + 1)} disabled={page >= (data?.meta.totalPages ?? 1)} className="rounded-lg px-3 py-1 text-sm text-muted hover:bg-white/5 disabled:opacity-30">→</button>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-sm text-ink text-right max-w-[60%] truncate">{value}</dd>
    </div>
  );
}
