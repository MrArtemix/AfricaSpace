import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  Check,
  Edit,
  Loader2,
  Mail,
  Phone,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { nicheQueryOptions } from "~/lib/niche";
import type { TeamMember, TeamMemberResponse } from "~/lib/team-members";
import { teamMembersQueryOptions } from "~/lib/team-members";

export const Route = createFileRoute("/_authed/team")({
  component: TeamPage,
});

type TeamMemberForm = {
  name: string;
  title: string;
  bio: string;
  email: string;
  phone: string;
  order: number;
};

function TeamPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: niche } = useQuery(nicheQueryOptions());
  const entityId = niche?.id;

  const { data: members = [], isLoading } = useQuery({
    ...teamMembersQueryOptions(entityId ?? ""),
    enabled: !!entityId,
  });

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberForm>({
    name: "",
    title: "",
    bio: "",
    email: "",
    phone: "",
    order: 0,
  });

  const resetForm = useCallback(() => {
    setForm({ name: "", title: "", bio: "", email: "", phone: "", order: 0 });
    setEditingMember(null);
    setShowAddModal(false);
  }, []);

  const createMutation = useMutation({
    mutationFn: async (data: TeamMemberForm) => {
      const res = await api.entities[":entityId"]["team"].$post({
        param: { entityId: entityId! },
        json: data,
      });
      if (!res.ok) throw new Error("Failed to create member");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team", entityId] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<TeamMemberForm>) => {
      if (!editingMember) return;
      const res = await api.team[":id"].$patch({
        param: { id: editingMember.id },
        json: data,
      });
      if (!res.ok) throw new Error("Failed to update member");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team", entityId] });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.team[":id"].$delete({
        param: { id },
      });
      if (!res.ok) throw new Error("Failed to delete member");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team", entityId] });
    },
  });

  const handleSubmit = () => {
    if (editingMember) {
      updateMutation.mutate(form);
    } else {
      createMutation.mutate(form);
    }
  };

  const handleEdit = (member: TeamMember) => {
    setForm({
      name: member.name,
      title: member.title ?? "",
      bio: member.bio ?? "",
      email: member.email ?? "",
      phone: member.phone ?? "",
      order: member.order ?? 0,
    });
    setEditingMember(member);
    setShowAddModal(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm(t("team.delete_confirm"))) {
      deleteMutation.mutate(id);
    }
  };

  if (!entityId) {
    return (
      <div className="py-24 text-center text-muted">
        {t("team.no_entity")}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t("team.title")}</h1>
          <p className="mt-1 text-sm text-muted">
            {t("team.subtitle", { count: members.length })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-solar px-4 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim"
        >
          <Plus className="size-4" />
          {t("team.add_member")}
        </button>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-muted">
          <Loader2 className="mx-auto size-6 animate-spin" />
        </div>
      ) : members.length === 0 ? (
        <div className="mt-12 rounded-xl border border-border bg-surface p-12 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-surface-2">
            <Plus className="size-8 text-muted" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-ink">
            {t("team.empty_title")}
          </h2>
          <p className="mt-2 text-sm text-muted">{t("team.empty_desc")}</p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="mt-6 rounded-xl bg-solar px-5 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim"
          >
            {t("team.add_first_member")}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <TeamMemberCard
              key={member.id}
              member={member}
              onEdit={() => handleEdit(member)}
              onDelete={() => handleDelete(member.id)}
            />
          ))}
        </div>
      )}

      {showAddModal && (
        <AddMemberModal
          form={form}
          setForm={setForm}
          isEditing={!!editingMember}
          isLoading={createMutation.isPending || updateMutation.isPending}
          onSubmit={handleSubmit}
          onClose={resetForm}
        />
      )}
    </div>
  );
}

function TeamMemberCard({
  member,
  onEdit,
  onDelete,
}: {
  member: TeamMember;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="group relative rounded-xl border border-border bg-surface p-5 transition-colors hover:border-stellar/30">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {member.photoUrl ? (
            <img
              src={member.photoUrl}
              alt={member.name}
              className="size-12 rounded-full object-cover"
            />
          ) : (
            <div className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-lg font-bold text-muted">
              {member.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold text-ink">{member.name}</p>
            {member.title && (
              <p className="text-sm text-muted">{member.title}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={onEdit}
            className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-ink"
          >
            <Edit className="size-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg p-1.5 text-muted hover:bg-red-500/10 hover:text-red-400"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      {member.bio && (
        <p className="mt-3 text-sm text-muted line-clamp-2">{member.bio}</p>
      )}

      <div className="mt-4 flex items-center gap-3 text-xs text-muted">
        {member.email && (
          <span className="flex items-center gap-1">
            <Mail className="size-3" />
            {member.email}
          </span>
        )}
        {member.phone && (
          <span className="flex items-center gap-1">
            <Phone className="size-3" />
            {member.phone}
          </span>
        )}
      </div>
    </div>
  );
}

function AddMemberModal({
  form,
  setForm,
  isEditing,
  isLoading,
  onSubmit,
  onClose,
}: {
  form: TeamMemberForm;
  setForm: React.Dispatch<React.SetStateAction<TeamMemberForm>>;
  isEditing: boolean;
  isLoading: boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-void/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-night p-6 shadow-elevated">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">
            {isEditing ? t("team.edit_member") : t("team.add_member")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-ink">{t("team.name")} *</span>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="input mt-1.5"
              placeholder={t("team.name_placeholder")}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("team.title")}</span>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="input mt-1.5"
              placeholder={t("team.title_placeholder")}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("team.bio")}</span>
            <textarea
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              className="input mt-1.5 resize-none"
              rows={3}
              placeholder={t("team.bio_placeholder")}
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-ink">{t("team.email")}</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="input mt-1.5"
                placeholder="email@example.com"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-ink">{t("team.phone")}</span>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="input mt-1.5"
                placeholder="+212 600 000 000"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("team.order")}</span>
            <input
              type="number"
              value={form.order}
              onChange={(e) =>
                setForm((f) => ({ ...f, order: Number(e.target.value) }))
              }
              className="input mt-1.5"
              min={0}
            />
          </label>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 text-sm text-muted hover:bg-surface hover:text-ink"
          >
            {t("team.cancel")}
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!form.name || isLoading}
            className="flex items-center gap-2 rounded-xl bg-solar px-5 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            {isEditing ? t("team.save") : t("team.add")}
          </button>
        </div>
      </div>
    </div>
  );
}
