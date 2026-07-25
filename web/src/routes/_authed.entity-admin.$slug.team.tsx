import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Pencil, Trash2, Plus, User, X } from "lucide-react";

export const Route = createFileRoute("/_authed/entity-admin/$slug/team")({
  component: EntityAdminTeam,
});

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

type TeamMember = {
  id: string;
  name: string;
  title: string | null;
  bio: string | null;
  email: string | null;
  phone: string | null;
  order: number;
  isPublic: boolean;
};

type FormData = {
  name: string;
  title: string;
  bio: string;
  email: string;
  phone: string;
};

const EMPTY_FORM: FormData = { name: "", title: "", bio: "", email: "", phone: "" };

function EntityAdminTeam() {
  const { slug } = Route.useParams();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);

  const getEntityId = async (): Promise<string> => {
    const res = await fetch(`${API}/entities/${slug}`);
    if (!res.ok) throw new Error("Not found");
    const ent = await res.json();
    return ent.id;
  };

  const { data: members, isLoading } = useQuery<TeamMember[]>({
    queryKey: ["entity-admin", slug, "team"],
    queryFn: async () => {
      const eid = await getEntityId();
      const res = await fetch(`${API}/entities/${eid}/team`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const eid = await getEntityId();
      const res = await fetch(`${API}/entities/${eid}/team`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          title: form.title || undefined,
          bio: form.bio || undefined,
          email: form.email || undefined,
          phone: form.phone || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entity-admin", slug, "team"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API}/team/${editing}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          title: form.title || null,
          bio: form.bio || null,
          email: form.email || null,
          phone: form.phone || null,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entity-admin", slug, "team"] });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API}/team/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entity-admin", slug, "team"] });
    },
  });

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setShowForm(false);
    setEditing(null);
  };

  const startEdit = (m: TeamMember) => {
    setEditing(m.id);
    setForm({
      name: m.name,
      title: m.title ?? "",
      bio: m.bio ?? "",
      email: m.email ?? "",
      phone: m.phone ?? "",
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) updateMutation.mutate();
    else createMutation.mutate();
  };

  const set = (key: keyof FormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  if (isLoading) return <p className="text-muted">{t("directory.loading")}</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">
          {t("entitySections.team", "Équipe")}
        </h2>
        {!showForm && (
          <button
            type="button"
            onClick={() => {
              setShowForm(true);
              setEditing(null);
              setForm(EMPTY_FORM);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-stellar px-3 py-1.5 text-sm font-medium text-black hover:bg-stellar/80"
          >
            <Plus className="size-4" />
            {t("entitySections.addMember", "Ajouter")}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-border bg-surface p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-ink">
              {editing
                ? t("entitySections.editMember", "Modifier le membre")
                : t("entitySections.newMember", "Nouveau membre")}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="rounded p-1 text-muted hover:text-ink"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={form.name}
              onChange={set("name")}
              placeholder={`${t("team.name", "Nom")} *`}
              required
              className="rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
            />
            <input
              value={form.title}
              onChange={set("title")}
              placeholder={t("team.title", "Titre / Poste")}
              className="rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={form.email}
              onChange={set("email")}
              type="email"
              placeholder={t("team.email", "Email")}
              className="rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
            />
            <input
              value={form.phone}
              onChange={set("phone")}
              placeholder={t("team.phone", "Téléphone")}
              className="rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
            />
          </div>
          <textarea
            value={form.bio}
            onChange={set("bio")}
            placeholder={t("team.bio", "Biographie")}
            rows={3}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-ink placeholder-muted focus:border-stellar/60 focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="rounded-lg bg-stellar px-4 py-1.5 text-sm font-medium text-black disabled:opacity-50"
            >
              {(createMutation.isPending || updateMutation.isPending)
                ? "..."
                : editing
                  ? t("entitySections.save", "Enregistrer")
                  : t("entitySections.create", "Créer")}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg px-3 py-1.5 text-sm text-muted hover:text-ink"
            >
              {t("entitySections.cancel", "Annuler")}
            </button>
          </div>
        </form>
      )}

      {!members || members.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <User className="mx-auto mb-3 size-10 text-muted" />
          <p className="text-sm text-muted">
            {t("entitySections.noMembers", "Aucun membre d'équipe")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex items-start gap-4 rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-stellar/20 text-sm font-bold text-stellar">
                {m.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">{m.name}</p>
                {m.title && (
                  <p className="text-sm text-muted">{m.title}</p>
                )}
                {m.bio && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{m.bio}</p>
                )}
                {m.email && (
                  <p className="mt-1 text-xs text-muted">{m.email}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(m)}
                  className="rounded p-1.5 text-muted hover:bg-white/5 hover:text-ink"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(t("entitySections.confirmDelete", "Supprimer ce membre ?")))
                      deleteMutation.mutate(m.id);
                  }}
                  className="rounded p-1.5 text-muted hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
