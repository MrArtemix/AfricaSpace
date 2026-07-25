import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  Calendar,
  Check,
  FolderKanban,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { nicheQueryOptions } from "~/lib/niche";
import { type Program, programsQueryOptions } from "~/lib/programs";

export const Route = createFileRoute("/_authed/projects")({
  component: ProjectsPage,
});

type ProjectForm = {
  title: string;
  domain: "earth_observation" | "telecom" | "navigation" | "exploration" | "education" | "research" | "defense";
  status: "planned" | "active" | "completed" | "cancelled" | "suspended";
  summary: string;
  content: string;
  startDate: string;
  endDate: string;
  budget: string;
};

const DOMAINS = [
  { value: "earth_observation", label: "Observation Terre" },
  { value: "telecom", label: "Télécommunications" },
  { value: "navigation", label: "Navigation" },
  { value: "exploration", label: "Exploration" },
  { value: "education", label: "Éducation" },
  { value: "research", label: "Recherche" },
  { value: "defense", label: "Défense" },
] as const;

const STATUS_LIST = [
  { value: "planned", label: "Planifié", color: "text-blue-400" },
  { value: "active", label: "En cours", color: "text-green-400" },
  { value: "completed", label: "Terminé", color: "text-gray-400" },
  { value: "cancelled", label: "Annulé", color: "text-red-400" },
  { value: "suspended", label: "Suspendu", color: "text-yellow-400" },
] as const;

function ProjectsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: niche } = useQuery(nicheQueryOptions());
  const entityId = niche?.id;

  const { data, isLoading } = useQuery({
    ...programsQueryOptions({ entityId: entityId ?? "" }),
    enabled: !!entityId,
  });

  const projects = data?.data ?? [];

  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Program | null>(null);
  const [form, setForm] = useState<ProjectForm>({
    title: "",
    domain: "earth_observation",
    status: "planned",
    summary: "",
    content: "",
    startDate: "",
    endDate: "",
    budget: "",
  });

  const resetForm = useCallback(() => {
    setForm({
      title: "",
      domain: "earth_observation",
      status: "planned",
      summary: "",
      content: "",
      startDate: "",
      endDate: "",
      budget: "",
    });
    setEditingProject(null);
    setShowModal(false);
  }, []);

  const createMutation = useMutation({
    mutationFn: async (data: ProjectForm) => {
      const res = await api.programs.$post({
        json: {
          entityId: entityId!,
          title: data.title,
          domain: data.domain,
          status: data.status,
          summary: data.summary || undefined,
          content: data.content || undefined,
          startDate: data.startDate || undefined,
          endDate: data.endDate || undefined,
          budget: data.budget || undefined,
        },
      });
      if (!res.ok) throw new Error("Failed to create project");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["programs"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<ProjectForm>) => {
      if (!editingProject) return;
      const res = await api.programs[":id"].$patch({
        param: { id: editingProject.id },
        json: data,
      });
      if (!res.ok) throw new Error("Failed to update project");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["programs"] });
      resetForm();
    },
  });

  const handleSubmit = () => {
    if (editingProject) {
      updateMutation.mutate(form);
    } else {
      createMutation.mutate(form);
    }
  };

  const handleEdit = (project: Program) => {
    setForm({
      title: project.title,
      domain: project.domain,
      status: project.status,
      summary: project.summary ?? "",
      content: "",
      startDate: project.startDate
        ? new Date(project.startDate).toISOString().split("T")[0]
        : "",
      endDate: project.endDate
        ? new Date(project.endDate).toISOString().split("T")[0]
        : "",
      budget: project.budget ?? "",
    });
    setEditingProject(project);
    setShowModal(true);
  };

  if (!entityId) {
    return (
      <div className="py-24 text-center text-muted">{t("projects.no_entity")}</div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t("projects.title")}</h1>
          <p className="mt-1 text-sm text-muted">
            {t("projects.subtitle", { count: projects.length })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-solar px-4 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim"
        >
          <Plus className="size-4" />
          {t("projects.new")}
        </button>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-muted">
          <Loader2 className="mx-auto size-6 animate-spin" />
        </div>
      ) : projects.length === 0 ? (
        <div className="mt-12 rounded-xl border border-border bg-surface p-12 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-surface-2">
            <FolderKanban className="size-8 text-muted" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-ink">
            {t("projects.empty_title")}
          </h2>
          <p className="mt-2 text-sm text-muted">{t("projects.empty_desc")}</p>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="mt-6 rounded-xl bg-solar px-5 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim"
          >
            {t("projects.create_first")}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group rounded-xl border border-border bg-surface p-5 transition-colors hover:border-stellar/30"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-stellar/10 px-2.5 py-0.5 text-xs font-medium text-stellar">
                      {DOMAINS.find((d) => d.value === project.domain)?.label ?? project.domain}
                    </span>
                    <span className={`text-xs font-medium ${STATUS_LIST.find((s) => s.value === project.status)?.color ?? "text-muted"}`}>
                      {STATUS_LIST.find((s) => s.value === project.status)?.label ?? project.status}
                    </span>
                  </div>
                  <h3 className="mt-2 font-semibold text-ink line-clamp-1">{project.title}</h3>
                  {project.summary && (
                    <p className="mt-1 text-sm text-muted line-clamp-2">{project.summary}</p>
                  )}
                  <div className="mt-3 flex items-center gap-3 text-xs text-muted">
                    {project.startDate && (
                      <span className="flex items-center gap-1">
                        <Calendar className="size-3" />
                        {new Date(project.startDate).toLocaleDateString("fr")}
                      </span>
                    )}
                    {project.budget && (
                      <span>{project.budget}</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleEdit(project)}
                  className="rounded-lg p-1.5 text-muted opacity-0 group-hover:opacity-100 hover:bg-surface-2 hover:text-ink transition-opacity"
                >
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <ProjectModal
          form={form}
          setForm={setForm}
          isEditing={!!editingProject}
          isLoading={createMutation.isPending || updateMutation.isPending}
          onSubmit={handleSubmit}
          onClose={resetForm}
        />
      )}
    </div>
  );
}

function ProjectModal({
  form,
  setForm,
  isEditing,
  isLoading,
  onSubmit,
  onClose,
}: {
  form: ProjectForm;
  setForm: React.Dispatch<React.SetStateAction<ProjectForm>>;
  isEditing: boolean;
  isLoading: boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-void/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-border bg-night p-6 shadow-elevated max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">
            {isEditing ? t("projects.edit") : t("projects.new")}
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
            <span className="text-sm font-medium text-ink">{t("projects.title_label")} *</span>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="input mt-1.5"
              placeholder={t("projects.title_placeholder")}
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-ink">{t("projects.domain")} *</span>
              <select
                value={form.domain}
                onChange={(e) =>
                  setForm((f) => ({ ...f, domain: e.target.value as ProjectForm["domain"] }))
                }
                className="input mt-1.5"
              >
                {DOMAINS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-ink">{t("projects.status")} *</span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as ProjectForm["status"] }))
                }
                className="input mt-1.5"
              >
                {STATUS_LIST.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-ink">{t("projects.start_date")}</span>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className="input mt-1.5"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-ink">{t("projects.end_date")}</span>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className="input mt-1.5"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("projects.budget")}</span>
            <input
              value={form.budget}
              onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
              className="input mt-1.5"
              placeholder="ex: 2.5M USD"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("projects.summary")}</span>
            <textarea
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              className="input mt-1.5 resize-none"
              rows={2}
              maxLength={500}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("projects.description")}</span>
            <textarea
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              className="input mt-1.5 resize-none"
              rows={5}
            />
          </label>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 text-sm text-muted hover:bg-surface hover:text-ink"
          >
            {t("projects.cancel")}
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!form.title || isLoading}
            className="flex items-center gap-2 rounded-xl bg-solar px-5 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            {isEditing ? t("projects.save") : t("projects.create")}
          </button>
        </div>
      </div>
    </div>
  );
}
