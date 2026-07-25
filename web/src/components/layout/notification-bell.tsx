import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";

/** Cloche + centre de notifications in-app (F-NOTIF-01). */
export function NotificationBell() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await api.notifications.$get();
      if (!res.ok) throw new Error();
      return res.json();
    },
    refetchInterval: 60_000,
  });

  const readAll = useMutation({
    mutationFn: async () => {
      await api.notifications["read-all"].$post();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const unread = data?.unread ?? 0;
  const items = data?.data ?? [];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open && unread > 0) readAll.mutate();
        }}
        className="relative rounded-lg p-2 text-muted hover:bg-surface hover:text-ink"
        aria-label={t("notif.title")}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-solar text-[10px] font-bold text-night">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="absolute right-0 z-50 mt-2 max-h-96 w-80 overflow-y-auto rounded-2xl border border-border bg-surface p-2 shadow-2xl">
            <div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
              {t("notif.title")}
            </div>
            {items.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted">
                {t("notif.empty")}
              </p>
            ) : (
              items.map((n) => (
                <a
                  key={n.id}
                  href={n.url ?? "#"}
                  className="block rounded-xl px-3 py-2.5 hover:bg-surface-2"
                >
                  <div className="text-sm font-medium text-ink">{n.title}</div>
                  {n.body && (
                    <div className="mt-0.5 line-clamp-2 text-xs text-muted">
                      {n.body}
                    </div>
                  )}
                </a>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
