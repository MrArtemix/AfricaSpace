import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { useSession } from "~/lib/auth";
import { nicheQueryOptions } from "~/lib/niche";
import { canAccessModeration } from "~/lib/platform-admins";

export const Route = createFileRoute("/_authed/moderation")({
  component: Moderation,
});

function Moderation() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const { data: niche } = useQuery(nicheQueryOptions());
  const role = (session?.user as { role?: string } | undefined)?.role ?? "member";
  const allowed = canAccessModeration(role, niche?.slug);

  const claims = useQuery({
    queryKey: ["mod", "claims"],
    queryFn: async () => {
      const res = await api.claims.pending.$get();
      if (!res.ok) throw new Error();
      return res.json();
    },
    enabled: allowed,
  });
  const events = useQuery({
    queryKey: ["mod", "events"],
    queryFn: async () => {
      const res = await api.events.pending.$get();
      if (!res.ok) throw new Error();
      return res.json();
    },
    enabled: allowed,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["mod"] });
    qc.invalidateQueries({ queryKey: ["barometre"] });
  };

  if (!allowed) {
    return (
      <div className="py-24 text-center text-muted">{t("moderation.forbidden")}</div>
    );
  }

  async function approveClaim(id: string) {
    await api.claims[":id"].approve.$post({ param: { id } });
    refresh();
  }
  async function rejectClaim(id: string) {
    const reason = window.prompt(t("moderation.reject_reason"));
    if (!reason) return;
    await api.claims[":id"].reject.$post({ param: { id }, json: { reason } });
    refresh();
  }
  async function approveEvent(id: string) {
    await api.events[":id"].approve.$post({ param: { id } });
    refresh();
  }
  async function rejectEvent(id: string) {
    const reason = window.prompt(t("moderation.reject_reason"));
    if (!reason) return;
    await api.events[":id"].reject.$post({ param: { id }, json: { reason } });
    refresh();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold text-ink">{t("moderation.title")}</h1>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          {t("moderation.claims")}
        </h2>
        {claims.data && claims.data.length > 0 ? (
          <div className="space-y-3">
            {claims.data.map((cl) => (
              <Row
                key={cl.id}
                title={cl.entityName}
                subtitle={`${cl.fullName}${cl.contactRole ? ` · ${cl.contactRole}` : ""}`}
                body={cl.justification}
                onApprove={() => approveClaim(cl.id)}
                onReject={() => rejectClaim(cl.id)}
                approveLabel={t("moderation.approve")}
                rejectLabel={t("moderation.reject")}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">{t("moderation.none")}</p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          {t("moderation.events")}
        </h2>
        {events.data && events.data.length > 0 ? (
          <div className="space-y-3">
            {events.data.map((ev) => (
              <Row
                key={ev.id}
                title={ev.title}
                subtitle={ev.type}
                onApprove={() => approveEvent(ev.id)}
                onReject={() => rejectEvent(ev.id)}
                approveLabel={t("moderation.approve")}
                rejectLabel={t("moderation.reject")}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">{t("moderation.none")}</p>
        )}
      </section>
    </div>
  );
}

function Row({
  title,
  subtitle,
  body,
  onApprove,
  onReject,
  approveLabel,
  rejectLabel,
}: {
  title: string;
  subtitle?: string;
  body?: string;
  onApprove: () => void;
  onReject: () => void;
  approveLabel: string;
  rejectLabel: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface/60 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">{title}</h3>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={onApprove}
            title={approveLabel}
            className="inline-flex size-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
          >
            <Check className="size-4" />
          </button>
          <button
            type="button"
            onClick={onReject}
            title={rejectLabel}
            className="inline-flex size-9 items-center justify-center rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
      {body && <p className="mt-2 line-clamp-3 text-sm text-muted">{body}</p>}
    </div>
  );
}
