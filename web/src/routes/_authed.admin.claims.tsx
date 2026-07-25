import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, FileText } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";
import { ConfirmDialog } from "~/components/ui/modal";

export const Route = createFileRoute("/_authed/admin/claims")({
  component: AdminClaims,
});

function AdminClaims() {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const [approveId, setApproveId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  useSeo({ title: t("admin.claims") });

  const { data: claims, isLoading } = useQuery({
    queryKey: ["admin", "claims"],
    queryFn: async () => {
      const res = await api.claims.pending.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const approve = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.claims[":id"].approve.$post({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      setApproveId(null);
      qc.invalidateQueries({ queryKey: ["admin", "claims"] });
    },
  });

  const reject = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const res = await api.claims[":id"].reject.$post({
        param: { id },
        json: { reason },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      setRejectId(null);
      setRejectionReason("");
      qc.invalidateQueries({ queryKey: ["admin", "claims"] });
    },
  });

  return (
    <div>
      {/* Approve confirmation dialog */}
      <ConfirmDialog
        open={!!approveId}
        onClose={() => setApproveId(null)}
        onConfirm={() => {
          if (approveId) approve.mutate(approveId);
        }}
        title={t("admin.confirmApproveTitle")}
        description={t("admin.confirmApproveDesc")}
        confirmLabel={t("admin.approve")}
      />

      {/* Reject dialog with reason */}
      {rejectId && (
        <dialog
          open
          onClose={() => {
            setRejectId(null);
            setRejectionReason("");
          }}
          className="backdrop:bg-void/80 bg-surface border border-border rounded-2xl shadow-elevated p-6 max-w-md w-full"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-ink">
              {t("admin.rejectClaim")}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {t("admin.rejectReasonHint")}
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder={t("admin.rejectReason")}
              rows={4}
              className="mt-4 w-full rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm text-ink placeholder:text-muted focus:border-stellar/60 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-muted">
              {rejectionReason.length}/500
            </p>
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setRejectId(null);
                  setRejectionReason("");
                }}
                className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-2"
              >
                {t("admin.cancel")}
              </button>
              <button
                type="button"
                disabled={rejectionReason.length < 3 || reject.isPending}
                onClick={() => {
                  if (rejectId && rejectionReason.length >= 3) {
                    reject.mutate({ id: rejectId, reason: rejectionReason });
                  }
                }}
                className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
              >
                {reject.isPending ? "..." : t("admin.confirmReject")}
              </button>
            </div>
          </div>
        </dialog>
      )}

      {isLoading ? (
        <p className="text-muted">{t("directory.loading")}</p>
      ) : !claims?.length ? (
        <p className="text-muted">{t("admin.noClaims")}</p>
      ) : (
        <div className="space-y-4">
          {claims.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-ink">{c.entityName}</h3>
                  <p className="text-xs text-muted">
                    {t("admin.claimBy")} {c.fullName} — {c.contactRole ?? "—"}
                  </p>
                  <p className="mt-2 text-sm text-muted">{c.justification}</p>

                  {c.documentUrl && (
                    <a
                      href={c.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs text-stellar hover:text-stellar-dim"
                    >
                      <FileText className="size-3.5" />
                      {t("admin.viewDocument")}
                      <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => setApproveId(c.id)}
                    disabled={approve.isPending}
                    className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    ✓ {t("admin.approve")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectId(c.id)}
                    disabled={reject.isPending}
                    className="rounded-lg bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    ✕ {t("admin.reject")}
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[10px] text-muted">
                {new Date(c.createdAt).toLocaleDateString("fr")}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
