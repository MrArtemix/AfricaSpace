import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { useSeo } from "~/lib/seo";
import { api } from "~/lib/api";

export const Route = createFileRoute("/_authed/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { t } = useTranslation();
  const [notifEvents, setNotifEvents] = useState(true);
  const [notifEntityUpdates, setNotifEntityUpdates] = useState(true);
  const [notifNewsletter, setNotifNewsletter] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useSeo({ title: `${t("pages.settings_title")} — Africa Space` });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const res = await api.me.export.$get();
      if (!res.ok) throw new Error("Export failed");
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `africaspace-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      return data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await api.me.delete.$post();
      if (!res.ok) throw new Error("Delete failed");
      return res.json();
    },
    onSuccess: () => {
      window.location.href = "/";
    },
  });

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-ink">{t("pages.settings_title")}</h1>

      <section className="mt-8 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-4 text-sm font-semibold text-ink">{t("pages.settings_notifications")}</h2>
        <div className="space-y-3">
          <Toggle label={t("pages.settings_notif_events")} checked={notifEvents} onChange={setNotifEvents} />
          <Toggle label={t("pages.settings_notif_entity_updates")} checked={notifEntityUpdates} onChange={setNotifEntityUpdates} />
          <Toggle label={t("pages.settings_notif_newsletter")} checked={notifNewsletter} onChange={setNotifNewsletter} />
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-4 text-sm font-semibold text-ink">{t("pages.settings_language")}</h2>
        <label className="block">
          <span className="sr-only">{t("pages.settings_language")}</span>
          <select className="input w-full max-w-xs">
            <option value="fr">Français</option>
            <option value="en">English</option>
          </select>
        </label>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-4 text-sm font-semibold text-ink">{t("pages.settings_connections")}</h2>
        <p className="text-sm text-muted">Google — Connected</p>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-4 text-sm font-semibold text-ink">{t("pages.settings_data")}</h2>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => exportMutation.mutate()}
            disabled={exportMutation.isPending}
            className="h-10 rounded-lg border border-border bg-surface-2 px-4 text-sm text-ink hover:bg-white/5 disabled:opacity-50"
          >
            {exportMutation.isPending ? "..." : t("pages.settings_export")}
          </button>
          <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4">
            <p className="text-sm text-red-300">{t("pages.settings_delete_confirm")}</p>
            {!deleteConfirm ? (
              <button
                type="button"
                onClick={() => setDeleteConfirm(true)}
                className="mt-3 h-10 rounded-lg border border-red-500/40 px-4 text-sm text-red-300 hover:bg-red-500/10"
              >
                {t("pages.settings_delete")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
                className="mt-3 h-10 rounded-lg bg-red-600 px-4 text-sm text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? "..." : t("pages.settings_delete_confirm_button")}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-ink">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex size-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
          checked ? "bg-solar" : "bg-surface-2"
        }`}
      >
        <span
          className={`pointer-events-none inline-block size-4 translate-x-0.5 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : ""
          }`}
        />
      </button>
    </div>
  );
}
