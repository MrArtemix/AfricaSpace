import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  Briefcase,
  Calendar,
  Check,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { nicheQueryOptions } from "~/lib/niche";
import { type EventItem, eventsQueryOptions } from "~/lib/events";

export const Route = createFileRoute("/_authed/workspace-opportunities")({
  component: OpportunitiesPage,
});

type OpportunityForm = {
  title: string;
  type: "job" | "grant" | "partnership" | "scholarship" | "conference" | "launch" | "hackathon";
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  registrationUrl: string;
  isVirtual: boolean;
};

const OPPORTUNITY_TYPES = [
  { value: "job", label: "Emploi", color: "bg-blue-500/10 text-blue-400" },
  { value: "grant", label: "Subvention", color: "bg-green-500/10 text-green-400" },
  { value: "partnership", label: "Partenariat", color: "bg-purple-500/10 text-purple-400" },
  { value: "scholarship", label: "Bourse", color: "bg-orange-500/10 text-orange-400" },
  { value: "conference", label: "Conférence", color: "bg-stellar/10 text-stellar" },
  { value: "launch", label: "Lancement", color: "bg-solar/10 text-solar" },
  { value: "hackathon", label: "Hackathon", color: "bg-pink-500/10 text-pink-400" },
] as const;

function OpportunitiesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: niche } = useQuery(nicheQueryOptions());
  const entityId = niche?.id;

  const { data, isLoading } = useQuery(
    eventsQueryOptions({}),
  );

  const opportunities = (data?.data ?? []).filter(
    (e) => !entityId || e.entityId === entityId,
  );

  const [showModal, setShowModal] = useState(false);
  const [editingOpp, setEditingOpp] = useState<EventItem | null>(null);
  const [form, setForm] = useState<OpportunityForm>({
    title: "",
    type: "job",
    description: "",
    location: "",
    startDate: "",
    endDate: "",
    registrationUrl: "",
    isVirtual: false,
  });

  const resetForm = useCallback(() => {
    setForm({
      title: "",
      type: "job",
      description: "",
      location: "",
      startDate: "",
      endDate: "",
      registrationUrl: "",
      isVirtual: false,
    });
    setEditingOpp(null);
    setShowModal(false);
  }, []);

  const createMutation = useMutation({
    mutationFn: async (data: OpportunityForm) => {
      const res = await api.events.$post({
        json: {
          title: data.title,
          type: data.type as any,
          description: data.description || undefined,
          startDate: data.startDate,
          endDate: data.endDate || undefined,
          location: data.location || undefined,
          isVirtual: data.isVirtual,
          registrationUrl: data.registrationUrl || undefined,
        },
      });
      if (!res.ok) throw new Error("Failed to create opportunity");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["events"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<OpportunityForm>) => {
      if (!editingOpp) return;
      const res = await api.events[":id"].$patch({
        param: { id: editingOpp.id },
        json: data,
      });
      if (!res.ok) throw new Error("Failed to update opportunity");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["events"] });
      resetForm();
    },
  });

  const handleSubmit = () => {
    if (editingOpp) {
      updateMutation.mutate(form);
    } else {
      createMutation.mutate(form);
    }
  };

  const handleEdit = (opp: EventItem) => {
    setForm({
      title: opp.title,
      type: opp.type as OpportunityForm["type"],
      description: opp.description ?? "",
      location: opp.location ?? "",
      startDate: opp.startDate ? new Date(opp.startDate).toISOString().slice(0, 16) : "",
      endDate: opp.endDate ? new Date(opp.endDate).toISOString().slice(0, 16) : "",
      registrationUrl: opp.registrationUrl ?? "",
      isVirtual: opp.isVirtual ?? false,
    });
    setEditingOpp(opp);
    setShowModal(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t("opportunities.title")}</h1>
          <p className="mt-1 text-sm text-muted">
            {t("opportunities.subtitle", { count: opportunities.length })}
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
          {t("opportunities.new")}
        </button>
      </div>

      {isLoading ? (
        <div className="py-24 text-center text-muted">
          <Loader2 className="mx-auto size-6 animate-spin" />
        </div>
      ) : opportunities.length === 0 ? (
        <div className="mt-12 rounded-xl border border-border bg-surface p-12 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-surface-2">
            <Briefcase className="size-8 text-muted" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-ink">
            {t("opportunities.empty_title")}
          </h2>
          <p className="mt-2 text-sm text-muted">{t("opportunities.empty_desc")}</p>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="mt-6 rounded-xl bg-solar px-5 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim"
          >
            {t("opportunities.create_first")}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((opp) => {
            const typeInfo = OPPORTUNITY_TYPES.find((t) => t.value === opp.type);
            return (
              <div
                key={opp.id}
                className="group rounded-xl border border-border bg-surface p-5 transition-colors hover:border-stellar/30"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${typeInfo?.color ?? "bg-surface-2 text-muted"}`}>
                      {typeInfo?.label ?? opp.type}
                    </span>
                    <h3 className="mt-2 font-semibold text-ink line-clamp-1">{opp.title}</h3>
                    {opp.description && (
                      <p className="mt-1 text-sm text-muted line-clamp-2">{opp.description}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                      {opp.startDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="size-3" />
                          {new Date(opp.startDate).toLocaleDateString("fr")}
                        </span>
                      )}
                      {opp.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3" />
                          {opp.location}
                        </span>
                      )}
                      {opp.isVirtual && (
                        <span className="rounded-full bg-stellar/10 px-2 py-0.5 text-stellar">
                          Virtuel
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEdit(opp)}
                    className="rounded-lg p-1.5 text-muted opacity-0 group-hover:opacity-100 hover:bg-surface-2 hover:text-ink transition-opacity"
                  >
                    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <OpportunityModal
          form={form}
          setForm={setForm}
          isEditing={!!editingOpp}
          isLoading={createMutation.isPending || updateMutation.isPending}
          onSubmit={handleSubmit}
          onClose={resetForm}
        />
      )}
    </div>
  );
}

function OpportunityModal({
  form,
  setForm,
  isEditing,
  isLoading,
  onSubmit,
  onClose,
}: {
  form: OpportunityForm;
  setForm: React.Dispatch<React.SetStateAction<OpportunityForm>>;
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
            {isEditing ? t("opportunities.edit") : t("opportunities.new")}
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
            <span className="text-sm font-medium text-ink">{t("opportunities.title_label")} *</span>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="input mt-1.5"
              placeholder={t("opportunities.title_placeholder")}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("opportunities.type")} *</span>
            <select
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({ ...f, type: e.target.value as OpportunityForm["type"] }))
              }
              className="input mt-1.5"
            >
              {OPPORTUNITY_TYPES.map((ot) => (
                <option key={ot.value} value={ot.value}>
                  {ot.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("opportunities.description")}</span>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="input mt-1.5 resize-none"
              rows={4}
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-ink">{t("opportunities.location")}</span>
              <input
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                className="input mt-1.5"
                placeholder="ex: Dakar, Sénégal"
              />
            </label>

            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.isVirtual}
                  onChange={(e) => setForm((f) => ({ ...f, isVirtual: e.target.checked }))}
                  className="size-4 rounded border-border accent-stellar"
                />
                <span className="text-sm text-ink">{t("opportunities.virtual")}</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-ink">{t("opportunities.start_date")} *</span>
              <input
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className="input mt-1.5"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-ink">{t("opportunities.end_date")}</span>
              <input
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className="input mt-1.5"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-ink">{t("opportunities.registration_url")}</span>
            <input
              type="url"
              value={form.registrationUrl}
              onChange={(e) => setForm((f) => ({ ...f, registrationUrl: e.target.value }))}
              className="input mt-1.5"
              placeholder="https://..."
            />
          </label>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 text-sm text-muted hover:bg-surface hover:text-ink"
          >
            {t("opportunities.cancel")}
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!form.title || !form.startDate || isLoading}
            className="flex items-center gap-2 rounded-xl bg-solar px-5 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            {isEditing ? t("opportunities.save") : t("opportunities.create")}
          </button>
        </div>
      </div>
    </div>
  );
}
