import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Trash2, UserPlus, Shield } from "lucide-react";

export const Route = createFileRoute("/_authed/entity-admin/$slug/members")({
  component: EntityAdminMembers,
});

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

const ORG_ROLE_LABELS: Record<string, string> = {
  entity_owner: "Owner",
  entity_admin: "Admin",
  entity_manager: "Manager",
  entity_editor: "Editor",
  entity_viewer: "Viewer",
};

type Member = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: string;
  createdAt: string;
};

type Org = {
  id: string;
  name: string;
};

function EntityAdminMembers() {
  const { slug } = Route.useParams();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("entity_viewer");

  const getOrgId = async (): Promise<string> => {
    const res = await fetch(`${API}/entities/${slug}`);
    if (!res.ok) throw new Error("Not found");
    const ent = await res.json();
    return ent.organizationId;
  };

  const { data: members, isLoading } = useQuery<Member[]>({
    queryKey: ["entity-admin", slug, "members"],
    queryFn: async () => {
      const orgId = await getOrgId();
      const res = await fetch(`${API}/organizations/${orgId}/members`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const invite = useMutation({
    mutationFn: async () => {
      const orgId = await getOrgId();
      const res = await fetch(`${API}/organizations/${orgId}/members/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entity-admin", slug, "members"] });
      setShowInvite(false);
      setInviteEmail("");
      setInviteRole("entity_viewer");
    },
  });

  const changeRole = useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: string }) => {
      const orgId = await getOrgId();
      const res = await fetch(`${API}/organizations/${orgId}/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entity-admin", slug, "members"] }),
  });

  const remove = useMutation({
    mutationFn: async (memberId: string) => {
      const orgId = await getOrgId();
      const res = await fetch(`${API}/organizations/${orgId}/members/${memberId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entity-admin", slug, "members"] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">{t("entitySections.members", "Membres")}</h2>
        <button
          onClick={() => setShowInvite(!showInvite)}
          className="flex items-center gap-2 rounded-xl bg-stellar px-4 py-2 text-sm font-medium text-white hover:bg-stellar/80"
        >
          <UserPlus className="size-4" />
          {t("entity.inviteMember", "Inviter")}
        </button>
      </div>

      {/* Invite form */}
      {showInvite && (
        <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder={t("entity.inviteEmailPlaceholder", "email@example.com")}
            className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none"
          />
          <div className="flex items-center gap-3">
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-ink focus:outline-none"
            >
              <option value="entity_viewer">{ORG_ROLE_LABELS.entity_viewer}</option>
              <option value="entity_editor">{ORG_ROLE_LABELS.entity_editor}</option>
              <option value="entity_manager">{ORG_ROLE_LABELS.entity_manager}</option>
              <option value="entity_admin">{ORG_ROLE_LABELS.entity_admin}</option>
            </select>
            <button
              onClick={() => invite.mutate()}
              disabled={!inviteEmail || invite.isPending}
              className="rounded-lg bg-stellar px-4 py-2 text-sm font-medium text-white hover:bg-stellar/80 disabled:opacity-50"
            >
              {t("entity.sendInvite", "Envoyer")}
            </button>
            <button
              onClick={() => setShowInvite(false)}
              className="rounded-lg px-4 py-2 text-sm text-muted hover:text-ink"
            >
              {t("common.cancel", "Annuler")}
            </button>
          </div>
        </div>
      )}

      {/* Members list */}
      {isLoading ? (
        <p className="text-muted">{t("directory.loading")}</p>
      ) : (
        <div className="space-y-2">
          {members?.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-surface-2 flex items-center justify-center">
                  <span className="text-sm font-bold text-muted">
                    {m.userName?.charAt(0) ?? m.userEmail?.charAt(0) ?? "?"}
                  </span>
                </div>
                <div>
                  <p className="font-medium text-ink">{m.userName ?? m.userEmail}</p>
                  <p className="text-xs text-muted">{m.userEmail}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={m.role}
                  onChange={(e) => changeRole.mutate({ memberId: m.id, role: e.target.value })}
                  disabled={changeRole.isPending}
                  className="rounded-lg border border-border bg-surface-2 px-2 py-1 text-xs text-ink focus:outline-none"
                >
                  <option value="entity_owner">{ORG_ROLE_LABELS.entity_owner}</option>
                  <option value="entity_admin">{ORG_ROLE_LABELS.entity_admin}</option>
                  <option value="entity_manager">{ORG_ROLE_LABELS.entity_manager}</option>
                  <option value="entity_editor">{ORG_ROLE_LABELS.entity_editor}</option>
                  <option value="entity_viewer">{ORG_ROLE_LABELS.entity_viewer}</option>
                </select>
                <span className="flex items-center gap-1 rounded-full bg-stellar/15 px-2 py-0.5 text-[10px] font-medium text-stellar">
                  <Shield className="size-3" />
                  {ORG_ROLE_LABELS[m.role] ?? m.role}
                </span>
                {m.role !== "entity_owner" && (
                  <button
                    onClick={() => {
                      if (window.confirm(t("entity.confirmRemoveMember", "Retirer ce membre ?"))) {
                        remove.mutate(m.id);
                      }
                    }}
                    className="rounded-lg p-1.5 text-muted hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {members?.length === 0 && (
            <p className="text-sm text-muted">{t("entity.noMembers", "Aucun membre.")}</p>
          )}
        </div>
      )}

      <div className="rounded-xl border border-border bg-surface/50 p-4">
        <p className="text-xs text-muted">
          {t("entity.membersHint", "Les membres ont accès au workspace de l'entité selon leur rôle. L'owner a le contrôle total.")}
        </p>
      </div>
    </div>
  );
}
