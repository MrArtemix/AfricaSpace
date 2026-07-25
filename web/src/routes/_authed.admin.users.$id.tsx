import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/users/$id")({
  component: AdminUserDetail,
});

function AdminUserDetail() {
  const { id } = Route.useParams();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [banReason, setBanReason] = useState("");

  useSeo({ title: `${t("admin.userDetail")} — ${t("admin.title")}` });

  const { data: userData, isLoading } = useQuery({
    queryKey: ["admin", "user", id],
    queryFn: async () => {
      const res = await api.admin.users[":id"].$get({ param: { id } });
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
  });

  const changeRole = useMutation({
    mutationFn: async (role: string) => {
      const res = await api.admin.users[":id"].role.$put({
        param: { id },
        json: { role: role as "member" | "moderator" | "admin" | "asa" },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "user", id] }),
  });

  const banUser = useMutation({
    mutationFn: async (reason: string) => {
      const res = await api.admin.users[":id"].ban.$put({
        param: { id },
        json: { reason },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "user", id] });
      setBanReason("");
    },
  });

  const unbanUser = useMutation({
    mutationFn: async () => {
      const res = await api.admin.users[":id"].unban.$put({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "user", id] }),
  });

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;
  if (!userData) return <p className="text-muted">{t("admin.notFound")}</p>;

  const isBanned = userData.banned === true;

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        to="/admin/users"
        className="inline-block text-sm text-muted hover:text-stellar"
      >
        ← {t("admin.backToUsers")}
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">{userData.name}</h2>
          <p className="text-sm text-muted">{userData.email}</p>
        </div>
        <div className="flex gap-2">
          {isBanned && (
            <span className="rounded-full bg-red-500/20 px-3 py-1 text-xs font-medium text-red-400">
              {t("admin.banned")}
            </span>
          )}
          {userData.twoFactorEnabled && (
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-medium text-emerald-400">
              2FA
            </span>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2">
        <select
          value={userData.role ?? "member"}
          onChange={(e) => changeRole.mutate(e.target.value)}
          disabled={changeRole.isPending}
          className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink focus:outline-none"
        >
          <option value="member">member</option>
          <option value="reviewer">reviewer</option>
          <option value="moderator">moderator</option>
          <option value="admin">admin</option>
          <option value="asa">asa</option>
        </select>
        {!isBanned ? (
          <>
            <input
              type="text"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder={t("admin.banReason")}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-ink placeholder:text-muted focus:outline-none"
            />
            <button
              onClick={() => banUser.mutate(banReason || "No reason provided")}
              disabled={banUser.isPending || !banReason}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {t("admin.ban")}
            </button>
          </>
        ) : (
          <button
            onClick={() => unbanUser.mutate()}
            disabled={unbanUser.isPending}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {t("admin.unban")}
          </button>
        )}
      </div>

      {/* Ban info */}
      {isBanned && userData.banReason && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <p className="text-xs font-medium text-red-300">{t("admin.banReason")}</p>
          <p className="mt-1 text-sm text-muted">{userData.banReason}</p>
          {userData.banExpires && (
            <p className="mt-1 text-xs text-muted">
              {t("admin.banExpires")} {new Date(userData.banExpires).toLocaleDateString("fr")}
            </p>
          )}
        </div>
      )}

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InfoCard label={t("admin.memberships")} value={userData.memberships?.length ?? 0} color="text-blue-400" />
        <InfoCard label={t("admin.publications")} value={userData.counts?.publications ?? 0} color="text-purple-400" />
        <InfoCard label={t("admin.events")} value={userData.counts?.events ?? 0} color="text-emerald-400" />
        <InfoCard label={t("admin.auditActions")} value={userData.recentAudit?.length ?? 0} color="text-amber-400" />
      </div>

      {/* Details */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile */}
        <div className="rounded-xl border border-border bg-surface p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.profile")}</h3>
          <dl className="space-y-3">
            <DetailRow label="ID" value={userData.id} />
            <DetailRow label={t("admin.name")} value={userData.name} />
            <DetailRow label="Email" value={userData.email} />
            <DetailRow label={t("admin.role")} value={userData.role ?? "member"} />
            <DetailRow
              label={t("admin.registered")}
              value={new Date(userData.createdAt).toLocaleDateString("fr")}
            />
          </dl>
        </div>

        {/* Memberships */}
        <div className="rounded-xl border border-border bg-surface p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.memberships")}</h3>
          {userData.memberships && userData.memberships.length > 0 ? (
            <div className="space-y-3">
              {userData.memberships.map((m: { organizationId: string; orgName: string; role: string; createdAt: string }) => (
                <div key={m.organizationId} className="flex items-center justify-between rounded-lg bg-surface-2 p-3">
                  <div>
                    <p className="font-medium text-ink">{m.orgName}</p>
                    <p className="text-xs text-muted">
                      {t("admin.since")} {new Date(m.createdAt).toLocaleDateString("fr")}
                    </p>
                  </div>
                  <span className="rounded-full bg-stellar/15 px-2 py-0.5 text-xs font-medium text-stellar">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">{t("admin.noMemberships")}</p>
          )}
        </div>
      </div>

      {/* Last session */}
      {userData.lastSession && (
        <div className="rounded-xl border border-border bg-surface p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.lastSession")}</h3>
          <dl className="space-y-3">
            <DetailRow
              label={t("admin.lastLogin")}
              value={new Date(userData.lastSession.createdAt).toLocaleString("fr")}
            />
            <DetailRow label="IP" value={userData.lastSession.ipAddress || "—"} />
            <DetailRow label="User Agent" value={userData.lastSession.userAgent || "—"} />
          </dl>
        </div>
      )}

      {/* Audit trail */}
      {userData.recentAudit && userData.recentAudit.length > 0 && (
        <div className="rounded-xl border border-border bg-surface p-6">
          <h3 className="mb-4 text-lg font-semibold text-white">{t("admin.auditTrail")}</h3>
          <div className="space-y-2">
            {userData.recentAudit.map((log: { id: string; action: string; targetType: string; targetId: string | null; changes: unknown; createdAt: string }) => (
              <div key={log.id} className="flex items-center gap-3 text-sm">
                <span className="text-xs text-muted">
                  {new Date(log.createdAt).toLocaleDateString("fr")}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${
                  log.action.includes("certified") ? "bg-amber-500/20 text-amber-400" :
                  log.action.includes("verified") ? "bg-emerald-500/20 text-emerald-400" :
                  log.action.includes("suspended") || log.action.includes("banned") ? "bg-red-500/20 text-red-400" :
                  log.action.includes("role") ? "bg-purple-500/20 text-purple-400" :
                  "bg-blue-500/20 text-blue-400"
                }`}>
                  {log.action}
                </span>
                <span className="text-xs text-muted">
                  {log.targetType}:{log.targetId ?? "—"}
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
