import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/_authed/admin/events")({
  component: AdminEvents,
});

function AdminEvents() {
  const { t } = useTranslation();
  const qc = useQueryClient();

  useSeo({ title: t("admin.events") });

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "events"],
    queryFn: async () => {
      const res = await api.events.pending.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const approve = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.events[":id"].approve.$post({ param: { id } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "events"] }),
  });

  const reject = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.events[":id"].reject.$post({
        param: { id },
        json: { reason: "Rejected by admin" },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "events"] }),
  });

  const fmt = new Intl.DateTimeFormat("fr", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div>
      {isLoading ? (
        <p className="text-muted">{t("directory.loading")}</p>
      ) : !data?.length ? (
        <p className="text-muted">{t("admin.noPendingEvents")}</p>
      ) : (
        <div className="space-y-4">
          {data.map((ev) => (
            <div
              key={ev.id}
              className="rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <Link
                    to="/event/$id"
                    params={{ id: ev.id }}
                    className="font-semibold text-ink hover:text-stellar"
                  >
                    {ev.title}
                  </Link>
                  <p className="text-xs text-muted">
                    {t(`eventType.${ev.type}`)} — {fmt.format(new Date(ev.startDate))}
                  </p>
                  {ev.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{ev.description}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => approve.mutate(ev.id)}
                    disabled={approve.isPending}
                    className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    ✓ {t("admin.approve")}
                  </button>
                  <button
                    onClick={() => reject.mutate(ev.id)}
                    disabled={reject.isPending}
                    className="rounded-lg bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    ✕ {t("admin.reject")}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
