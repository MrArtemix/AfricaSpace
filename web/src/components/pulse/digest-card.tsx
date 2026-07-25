import { useMutation } from "@tanstack/react-query";
import { Copy, Mail, Share2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "~/lib/auth";
import type {
  HeartbeatResponse,
  OpportunitiesResponse,
} from "~/lib/pulse";
import { sendPulseDigestEmail } from "~/lib/pulse";

function buildDigestText(
  heartbeat: HeartbeatResponse | undefined,
  opportunities: OpportunitiesResponse | undefined,
  locale: string,
): string {
  const fr = locale.startsWith("fr");
  const v = heartbeat?.vitals;
  const d = heartbeat?.deltas;
  const lines: string[] = [
    fr ? "📡 Pulse continentale — Africa Space" : "📡 Continental Pulse — Africa Space",
    "",
    fr
      ? `Entités: ${v?.entities ?? "—"} · Pays: ${v?.countries ?? "—"} · Satellites: ${v?.satellites ?? "—"} · Agences: ${v?.agencies ?? "—"}`
      : `Entities: ${v?.entities ?? "—"} · Countries: ${v?.countries ?? "—"} · Satellites: ${v?.satellites ?? "—"} · Agencies: ${v?.agencies ?? "—"}`,
    fr
      ? `Signaux: +${d?.signals24h ?? 0} (24 h) / +${d?.signals7d ?? 0} (7 j)`
      : `Signals: +${d?.signals24h ?? 0} (24h) / +${d?.signals7d ?? 0} (7d)`,
  ];

  if (heartbeat?.lastSignal) {
    lines.push(
      fr
        ? `Dernier signal: ${heartbeat.lastSignal.title}`
        : `Last signal: ${heartbeat.lastSignal.title}`,
    );
  }
  if (heartbeat?.nextMajorEvent) {
    lines.push(
      fr
        ? `Prochain événement: ${heartbeat.nextMajorEvent.title}`
        : `Next event: ${heartbeat.nextMajorEvent.title}`,
    );
  }

  const topOpps = (opportunities?.data ?? []).slice(0, 3);
  if (topOpps.length > 0) {
    lines.push("");
    lines.push(fr ? "À venir:" : "Upcoming:");
    for (const o of topOpps) {
      lines.push(`· ${o.title} (${o.daysUntil}d)`);
    }
  }

  lines.push("");
  lines.push("https://africaspace.africa/pulse");
  return lines.join("\n");
}

export function PulseDigestCard({
  heartbeat,
  opportunities,
}: {
  heartbeat?: HeartbeatResponse;
  opportunities?: OpportunitiesResponse;
}) {
  const { t, i18n } = useTranslation();
  const { data: session } = useSession();
  const [copied, setCopied] = useState(false);
  const [mailMsg, setMailMsg] = useState<string | null>(null);

  const text = buildDigestText(heartbeat, opportunities, i18n.language);
  const v = heartbeat?.vitals;
  const d = heartbeat?.deltas;

  const emailMut = useMutation({
    mutationFn: () => sendPulseDigestEmail({ toSelf: true }),
    onSuccess: () => setMailMsg(t("pulse.digest_email_sent")),
    onError: () => setMailMsg(t("pulse.digest_email_error")),
  });

  async function copyDigest() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  async function shareDigest() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: t("pulse.digest_title"),
          text,
          url: `${window.location.origin}/pulse`,
        });
        return;
      } catch {
        // fall through to copy
      }
    }
    await copyDigest();
  }

  return (
    <section
      aria-label={t("pulse.digest_title")}
      className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-surface via-surface to-stellar/5"
    >
      <div className="border-b border-border/60 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stellar-dim">
              {t("pulse.digest_badge")}
            </p>
            <h2 className="font-display text-lg font-semibold text-ink">
              {t("pulse.digest_title")}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyDigest}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-void/40 px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-stellar/40 hover:text-ink"
            >
              <Copy className="size-3.5" />
              {copied ? t("pulse.digest_copied") : t("pulse.digest_copy")}
            </button>
            <button
              type="button"
              onClick={shareDigest}
              className="inline-flex items-center gap-1.5 rounded-lg bg-solar/15 px-3 py-1.5 text-xs font-semibold text-solar-dim transition-colors hover:bg-solar/25"
            >
              <Share2 className="size-3.5" />
              {t("pulse.digest_share")}
            </button>
            {session?.user && (
              <button
                type="button"
                onClick={() => {
                  setMailMsg(null);
                  emailMut.mutate();
                }}
                disabled={emailMut.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stellar/30 bg-stellar/10 px-3 py-1.5 text-xs font-medium text-stellar-dim transition-colors hover:bg-stellar/20 disabled:opacity-50"
              >
                <Mail className="size-3.5" />
                {emailMut.isPending
                  ? t("pulse.digest_email_sending")
                  : t("pulse.digest_email")}
              </button>
            )}
          </div>
        </div>
        {mailMsg && (
          <p className="mt-2 text-xs text-muted">{mailMsg}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-px bg-border/40 sm:grid-cols-4">
        {[
          { label: t("pulse.stat_entities"), value: v?.entities },
          { label: t("pulse.stat_countries"), value: v?.countries },
          { label: t("pulse.stat_missions"), value: v?.satellites },
          { label: t("pulse.stat_agencies"), value: v?.agencies },
        ].map((cell) => (
          <div key={cell.label} className="bg-surface px-3 py-3 text-center">
            <p className="font-display text-xl font-bold tabular-nums text-ink">
              {cell.value?.toLocaleString(i18n.language.startsWith("fr") ? "fr-FR" : "en-GB") ??
                "—"}
            </p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
              {cell.label}
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-2 px-4 py-3 text-sm sm:px-5">
        <p className="text-muted">
          <span className="font-medium text-ink">{t("pulse.delta_label")}: </span>
          <span className="text-solar">+{d?.signals24h ?? 0}</span>
          <span className="text-muted"> / +{d?.signals7d ?? 0}</span>
          <span className="text-muted"> ({t("pulse.delta_hint")})</span>
        </p>
        {heartbeat?.lastSignal && (
          <p className="line-clamp-1 text-muted">
            <span className="font-medium text-ink">{t("pulse.last_signal")}: </span>
            {heartbeat.lastSignal.title}
          </p>
        )}
        {heartbeat?.nextMajorEvent && (
          <p className="line-clamp-1 text-muted">
            <span className="font-medium text-solar-dim">{t("pulse.next_event")}: </span>
            {heartbeat.nextMajorEvent.title}
          </p>
        )}
      </div>
    </section>
  );
}
