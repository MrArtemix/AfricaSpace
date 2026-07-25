import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/entities/$id")({
  component: AdminEntityDetail,
});

function AdminEntityDetail() {
  const { id } = Route.useParams();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [statusReason, setStatusReason] = useState("");

  useSeo({ title: `${t("admin.entityDetail")} — ${t("admin.title")}` });

  const { data: entity, isLoading } = useQuery({
    queryKey: ["admin", "entity", id],
    queryFn: async () => {
      const res = await api.admin.entities[":id"].$get({ param: { id } });
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
  });

  const { data: activity } = useQuery({
    queryKey: ["admin", "entity", id, "activity"],
    queryFn: async () => {
      const res = await api.admin.entities[":id"].activity.$get({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const toggleVerify = useMutation({
    mutationFn: async () => {
      const res = await api.admin.entities[":id"].verify.$put({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "entity", id] }),
  });

  const toggleCertify = useMutation({
    mutationFn: async () => {
      const res = await api.admin.entities[":id"].certify.$put({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "entity", id] }),
  });

  const changeStatus = useMutation({
    mutationFn: async ({ status, reason }: { status: "active" | "suspended" | "archived"; reason?: string }) => {
      const res = await api.admin.entities[":id"].status.$put({
        param: { id },
        json: { status, reason },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "entity", id] });
      setStatusReason("");
    },
  });

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;
  if (!entity) return <p className="text-muted">{t("directory.notFound")}</p>;

  const isSuspended = entity.suspendedAt != null;
  const isArchived = entity.archivedAt != null;

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        to="/admin/entities"
        className="inline-block text-sm text-muted hover:text-stellar"
      >
        ← {t("admin.backToEntities")}
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">{entity.name}</h2>
          <p className="text-sm text-muted">
            {entity.slug} · {entity.country} · {t(`entityType.${entity.type}`)}
          </p>
        </div>
        <div className="flex gap-2">
          <StatusBadge verified={entity.verified} asaCertified={entity.asaCertified} suspended={isSuspended} archived={isArchived} />
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => toggleVerify.mutate()}
          disabled={toggleVerify.isPending || isArchived}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            entity.verified
              ? "bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
              : "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
          } disabled:opacity-50`}
        >
          {entity.verified ? t("admin.unverify") : t("admin.verify")}
        </button>
        <button
          onClick={() => toggleCertify.mutate()}
          disabled={toggleCertify.isPending || isArchived}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            entity.asaCertified
              ? "bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
              : "bg-solar/15 text-solar hover:bg-solar/25"
          } disabled:opacity-50`}
        >
          {entity.asaCertified ? t("admin.uncertify") : t("admin.certify")}
        </button>
        {!isSuspended && !isArchived && (
          <button
            onClick={() => changeStatus.mutate({ status: "suspended", reason: statusReason || undefined })}
            disabled={changeStatus.isPending}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {t("admin.suspend")}
          </button>
        )}
        {isSuspended && (
          <button
            onClick={() => changeStatus.mutate({ status: "active" })}
            disabled={changeStatus.isPending}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {t("admin.unsuspend")}
          </button>
        )}
        {!isArchived && (
          <button
            onClick={() => changeStatus.mutate({ status: "archived", reason: statusReason || undefined })}
            disabled={changeStatus.isPending}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {t("admin.archive")}
          </button>
        )}
      </div>

      {/* Suspension reason input */}
      {(isSuspended || isArchived) && entity.suspensionReason && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <p className="text-xs font-medium text-amber-300">{t("admin.suspensionReason")}</p>
          <p className="mt-1 text-sm text-muted">{entity.suspensionReason}</p>
        </div>
      )}

      {/* Info cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <InfoCard label={t("admin.publications")} value={entity.counts.publications} color="text-purple-400" />
        <InfoCard label={t("adminDashboard.stats_discoveries")} value={entity.counts.discoveries} color="text-cyan-400" />
        <InfoCard label={t("adminDashboard.stats_programs")} value={entity.counts.programs} color="text-rose-400" />
        <InfoCard label={t("entitySections.missions")} value={entity.counts.missions} color="text-blue-400" />
        <InfoCard label={t("adminDashboard.stats_followers")} value={entity.counts.followers} color="text-orange-400" />
        <InfoCard label={t("admin.teamMembers")} value={entity.counts.teamMembers} color="text-emerald-400" />
      </div>

      {/* Details */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Identity */}
        <div className="rounded-xl border border-border bg-surface p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.identity")}</h3>
          <dl className="space-y-3">
            <DetailRow label="ID" value={entity.id} />
            <DetailRow label="Slug" value={entity.slug} />
            <DetailRow label={t("admin.entityCountry")} value={entity.country} />
            <DetailRow label={t("admin.entityType")} value={t(`entityType.${entity.type}`)} />
            <DetailRow label={t("admin.sectors")} value={entity.sectors?.join(", ") || "—"} />
            <DetailRow label={t("admin.plan")} value={entity.plan} />
            {entity.foundedYear && <DetailRow label={t("admin.foundedYear")} value={String(entity.foundedYear)} />}
            {entity.staff && <DetailRow label={t("admin.staff")} value={String(entity.staff)} />}
            {entity.budget && <DetailRow label={t("admin.budget")} value={entity.budget} />}
          </dl>
        </div>

        {/* Contact */}
        <div className="rounded-xl border border-border bg-surface p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.contact")}</h3>
          <dl className="space-y-3">
            <DetailRow label="Email" value={entity.contactEmail || "—"} />
            <DetailRow label={t("admin.phone")} value={entity.contactPhone || "—"} />
            <DetailRow label={t("admin.website")} value={entity.website || "—"} />
            <DetailRow label={t("admin.address")} value={entity.address || "—"} />
          </dl>
        </div>
      </div>

      {/* Description */}
      {entity.description && (
        <div className="rounded-xl border border-border bg-surface p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.description")}</h3>
          <p className="text-sm text-muted whitespace-pre-wrap">{entity.description}</p>
        </div>
      )}

      {/* Audit trail */}
      {entity.recentAudit && entity.recentAudit.length > 0 && (
        <div className="rounded-xl border border-border bg-surface p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.auditTrail")}</h3>
          <div className="space-y-2">
            {entity.recentAudit.map((log: { id: string; action: string; targetType: string; targetId: string | null; changes: unknown; createdAt: string }) => (
              <div key={log.id} className="flex items-center gap-3 text-sm">
                <span className="text-xs text-muted">
                  {new Date(log.createdAt).toLocaleDateString("fr")}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${
                  log.action.includes("certified") ? "bg-amber-500/20 text-amber-400" :
                  log.action.includes("verified") ? "bg-emerald-500/20 text-emerald-400" :
                  log.action.includes("suspended") ? "bg-red-500/20 text-red-400" :
                  log.action.includes("archived") ? "bg-gray-500/20 text-gray-400" :
                  "bg-blue-500/20 text-blue-400"
                }`}>
                  {log.action}
                </span>
                {log.changes != null && (
                  <span className="text-xs text-muted truncate max-w-[200px]">
                    {JSON.stringify(log.changes as Record<string, unknown>)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent activity */}
      {activity && (
        <div className="rounded-xl border border-border bg-surface p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.recentActivity")}</h3>
          <div className="space-y-4">
            {activity.events?.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-muted">{t("admin.events")}</h4>
                {activity.events.map((ev: { id: string; title: string; status: string; createdAt: string }) => (
                  <div key={ev.id} className="flex items-center gap-3 py-1 text-sm">
                    <span className="text-ink">{ev.title}</span>
                    <StatusDot status={ev.status} />
                    <span className="text-xs text-muted">{new Date(ev.createdAt).toLocaleDateString("fr")}</span>
                  </div>
                ))}
              </div>
            )}
            {activity.publications?.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-muted">{t("admin.publications")}</h4>
                {activity.publications.map((p: { id: string; title: string; status: string; createdAt: string }) => (
                  <div key={p.id} className="flex items-center gap-3 py-1 text-sm">
                    <span className="text-ink">{p.title}</span>
                    <StatusDot status={p.status} />
                    <span className="text-xs text-muted">{new Date(p.createdAt).toLocaleDateString("fr")}</span>
                  </div>
                ))}
              </div>
            )}
            {activity.discoveries?.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-muted">{t("adminDashboard.stats_discoveries")}</h4>
                {activity.discoveries.map((d: { id: string; title: string; status: string; createdAt: string }) => (
                  <div key={d.id} className="flex items-center gap-3 py-1 text-sm">
                    <span className="text-ink">{d.title}</span>
                    <StatusDot status={d.status} />
                    <span className="text-xs text-muted">{new Date(d.createdAt).toLocaleDateString("fr")}</span>
                  </div>
                ))}
              </div>
            )}
            {activity.programs?.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-muted">{t("adminDashboard.stats_programs")}</h4>
                {activity.programs.map((pg: { id: string; title: string; moderationStatus: string; createdAt: string }) => (
                  <div key={pg.id} className="flex items-center gap-3 py-1 text-sm">
                    <span className="text-ink">{pg.title}</span>
                    <StatusDot status={pg.moderationStatus} />
                    <span className="text-xs text-muted">{new Date(pg.createdAt).toLocaleDateString("fr")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p>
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

function StatusBadge({ verified, asaCertified, suspended, archived }: {
  verified: boolean; asaCertified: boolean; suspended: boolean; archived: boolean;
}) {
  if (archived) return <span className="rounded-full bg-gray-500/20 px-2 py-0.5 text-xs text-gray-400">Archivé</span>;
  if (suspended) return <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-xs text-red-400">Suspendu</span>;
  return (
    <div className="flex gap-1">
      {verified && <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-400">Vérifié</span>}
      {asaCertified && <span className="rounded-full bg-solar/20 px-2 py-0.5 text-xs text-solar">AfSA</span>}
    </div>
  );
}

function StatusDot({ status }: { status: string }) {
  const color =
    status === "approved" ? "bg-emerald-400" :
    status === "pending" ? "bg-amber-400" :
    status === "rejected" ? "bg-red-400" :
    "bg-gray-400";
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} />;
}
