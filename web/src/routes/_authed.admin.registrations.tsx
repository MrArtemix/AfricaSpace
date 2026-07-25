import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";
import { ConfirmDialog } from "~/components/ui/modal";

export const Route = createFileRoute("/_authed/admin/registrations")({
  component: AdminRegistrations,
});

const ENTITY_TYPE_LABELS: Record<string, string> = {
  gov_agency: "Agence gouvernementale",
  private_company: "Entreprise privée",
  startup: "Startup",
  university: "Université",
  research_lab: "Laboratoire de recherche",
  media: "Média",
  ngo: "ONG",
  international_org: "Organisation internationale",
};

function AdminRegistrations() {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const [approveId, setApproveId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useSeo({ title: t("admin.registrations") });

  const { data: requests, isLoading } = useQuery({
    queryKey: ["admin", "registrations"],
    queryFn: async () => {
      const res = await api["entity-requests"].pending.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const approve = useMutation({
    mutationFn: async (id: string) => {
      const res = await api["entity-requests"][":id"].approve.$post({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      setApproveId(null);
      qc.invalidateQueries({ queryKey: ["admin", "registrations"] });
    },
  });

  const reject = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const res = await api["entity-requests"][":id"].reject.$post({
        param: { id },
        json: { reason },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      setRejectId(null);
      setRejectionReason("");
      qc.invalidateQueries({ queryKey: ["admin", "registrations"] });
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6">
            <h3 className="text-lg font-semibold text-ink">{t("admin.rejectRequest")}</h3>
            <p className="mt-2 text-sm text-muted">{t("admin.rejectRequestDesc")}</p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={3}
              className="mt-4 w-full rounded-xl border border-border bg-surface-2 px-4 py-3 text-ink placeholder:text-muted focus:border-stellar focus:outline-none"
              placeholder={t("admin.rejectionReasonPlaceholder")}
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                onClick={() => {
                  setRejectId(null);
                  setRejectionReason("");
                }}
                className="rounded-xl px-4 py-2 text-sm text-muted hover:text-ink"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={() => {
                  if (rejectId && rejectionReason.trim()) {
                    reject.mutate({ id: rejectId, reason: rejectionReason.trim() });
                  }
                }}
                disabled={!rejectionReason.trim() || reject.isPending}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {t("admin.reject")}
              </button>
            </div>
          </div>
        </dialog>
      )}

      {isLoading ? (
        <p className="text-muted">{t("directory.loading")}</p>
      ) : requests?.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface/50 p-12 text-center">
          <FileText className="mx-auto mb-4 size-10 text-muted" />
          <p className="text-muted">{t("admin.noRegistrations")}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests?.map((r: {
            id: string;
            type: string;
            name: string;
            email: string;
            country: string | null;
            entityType: string;
            sectors: string[];
            fullName: string;
            contactRole: string | null;
            justification: string;
            documentUrl: string;
            logoUrl: string;
            bannerUrl: string;
            createdAt: string;
          }) => (
            <div
              key={r.id}
              className="rounded-2xl border border-border bg-surface overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  {r.logoUrl ? (
                    <img
                      src={r.logoUrl}
                      alt={r.name}
                      className="size-10 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="size-10 rounded-lg bg-surface-2 flex items-center justify-center">
                      <span className="text-lg font-bold text-muted">
                        {r.name.charAt(0)}
                      </span>
                    </div>
                  )}
                  <div>
                    <h3 className="font-medium text-ink">{r.name}</h3>
                    <p className="text-xs text-muted">
                      {ENTITY_TYPE_LABELS[r.entityType] ?? r.entityType}
                      {r.country ? ` · ${r.country}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted">
                    {new Date(r.createdAt).toLocaleDateString("fr")}
                  </span>
                  <button
                    onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
                    className="rounded-lg px-3 py-1.5 text-xs text-muted hover:bg-white/5 hover:text-ink"
                  >
                    {expandedId === r.id ? t("admin.hideDetails") : t("admin.showDetails")}
                  </button>
                </div>
              </div>

              {/* Expanded details */}
              {expandedId === r.id && (
                <div className="border-t border-border p-4 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-muted">{t("admin.contactEmail")}</p>
                      <p className="text-sm text-ink">{r.email}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted">{t("admin.fullName")}</p>
                      <p className="text-sm text-ink">{r.fullName}</p>
                    </div>
                    {r.contactRole && (
                      <div>
                        <p className="text-xs text-muted">{t("admin.contactRole")}</p>
                        <p className="text-sm text-ink">{r.contactRole}</p>
                      </div>
                    )}
                    {r.sectors.length > 0 && (
                      <div>
                        <p className="text-xs text-muted">{t("admin.sectors")}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {r.sectors.map((s) => (
                            <span key={s} className="rounded bg-stellar/20 px-1.5 py-0.5 text-xs text-stellar">
                              {t(`sector.${s}`)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-muted">{t("admin.justification")}</p>
                    <p className="mt-1 text-sm text-ink whitespace-pre-wrap">{r.justification}</p>
                  </div>

                  {r.documentUrl && (
                    <div>
                      <p className="text-xs text-muted">{t("admin.supportingDocument")}</p>
                      <a
                        href={r.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-sm text-stellar hover:text-stellar-dim"
                      >
                        <FileText className="size-4" />
                        {t("admin.viewDocument")}
                      </a>
                    </div>
                  )}

                  {r.bannerUrl && (
                    <div>
                      <p className="text-xs text-muted">{t("admin.banner")}</p>
                      <img
                        src={r.bannerUrl}
                        alt={r.name}
                        className="mt-1 h-32 w-full rounded-lg object-cover"
                      />
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setApproveId(r.id)}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                    >
                      {t("admin.approve")}
                    </button>
                    <button
                      onClick={() => setRejectId(r.id)}
                      className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                    >
                      {t("admin.reject")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
