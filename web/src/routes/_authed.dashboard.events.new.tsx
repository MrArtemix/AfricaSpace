import { useMutation } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/dashboard/events/new")({
  component: NewEventPage,
});

const EVENT_TYPES = [
  "conference", "launch", "salon", "astronomical",
  "hackathon", "competition", "institutional", "training",
] as const;

function NewEventPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useSeo({
    title: t("dashboard.newEvent"),
    description: t("dashboard.newEventDesc"),
  });

  const [form, setForm] = useState({
    title: "",
    type: "conference",
    description: "",
    startDate: "",
    endDate: "",
    location: "",
    isVirtual: false,
    liveUrl: "",
    registrationUrl: "",
    lang: "fr",
    tags: "",
  });

  const set = (key: string, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  const createEvent = useMutation({
    mutationFn: async () => {
      const res = await api.events.$post({
        json: {
          title: form.title,
          type: form.type as (typeof EVENT_TYPES)[number],
          description: form.description || undefined,
          startDate: new Date(form.startDate).toISOString(),
          endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
          location: form.location || undefined,
          isVirtual: form.isVirtual,
          liveUrl: form.liveUrl || undefined,
          registrationUrl: form.registrationUrl || undefined,
          lang: form.lang,
          tags: form.tags ? form.tags.split(",").map((s) => s.trim()).filter(Boolean) : [],
        },
      });
      if (!res.ok) {
        throw new Error("Erreur lors de la création.");
      }
      return res.json();
    },
    onSuccess: (data) => {
      navigate({ to: "/event/$id", params: { id: data.id } });
    },
  });

  const input =
    "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-stellar focus:outline-none focus:ring-1 focus:ring-stellar/40";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link
        to="/dashboard"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> {t("dashboard.back")}
      </Link>

      <h1 className="mb-6 text-xl font-bold text-white">{t("dashboard.newEvent")}</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createEvent.mutate();
        }}
        className="space-y-5"
      >
        {/* Titre */}
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">
            {t("dashboard.eventTitle")} *
          </label>
          <input
            className={input}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            required
            maxLength={255}
          />
        </div>

        {/* Type */}
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">
            {t("dashboard.eventType")} *
          </label>
          <select
            className={input}
            value={form.type}
            onChange={(e) => set("type", e.target.value)}
          >
            {EVENT_TYPES.map((tp) => (
              <option key={tp} value={tp}>
                {t(`eventType.${tp}`)}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">
            {t("eventsPage.description")}
          </label>
          <textarea
            className={input + " min-h-[100px] resize-y"}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            maxLength={2000}
          />
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              {t("dashboard.startDate")} *
            </label>
            <input
              type="datetime-local"
              className={input}
              value={form.startDate}
              onChange={(e) => set("startDate", e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              {t("dashboard.endDate")}
            </label>
            <input
              type="datetime-local"
              className={input}
              value={form.endDate}
              onChange={(e) => set("endDate", e.target.value)}
            />
          </div>
        </div>

        {/* Lieu */}
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">
            {t("dashboard.location")}
          </label>
          <input
            className={input}
            value={form.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder="Paris, France"
          />
        </div>

        {/* Virtuel */}
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.isVirtual}
            onChange={(e) => set("isVirtual", e.target.checked)}
            className="rounded border-border"
          />
          {t("eventsPage.virtual")}
        </label>

        {/* URLs */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              {t("dashboard.liveUrl")}
            </label>
            <input
              type="url"
              className={input}
              value={form.liveUrl}
              onChange={(e) => set("liveUrl", e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              {t("dashboard.registrationUrl")}
            </label>
            <input
              type="url"
              className={input}
              value={form.registrationUrl}
              onChange={(e) => set("registrationUrl", e.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">
            {t("dashboard.tags")}
          </label>
          <input
            className={input}
            value={form.tags}
            onChange={(e) => set("tags", e.target.value)}
            placeholder="space, africa, conference"
          />
        </div>

        {/* Submit */}
        {createEvent.isError && (
          <p className="text-sm text-red-400">{createEvent.error.message}</p>
        )}
        <button
          type="submit"
          disabled={createEvent.isPending || !form.title || !form.startDate}
          className="w-full rounded-lg bg-stellar px-4 py-2.5 text-sm font-semibold text-void transition hover:bg-stellar-dim disabled:opacity-50"
        >
          {createEvent.isPending ? "..." : t("dashboard.createEvent")}
        </button>
      </form>
    </div>
  );
}
