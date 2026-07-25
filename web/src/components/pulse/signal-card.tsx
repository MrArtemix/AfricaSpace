import {
  Building2,
  CalendarDays,
  FileText,
  FlaskConical,
  Radar,
  Rocket,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { isoToFlag } from "~/lib/flag";
import type { PulseSignal } from "~/lib/pulse";
import { cn } from "~/lib/utils";

const TYPE_META: Record<
  string,
  { icon: typeof FileText; color: string }
> = {
  publication: { icon: FileText, color: "bg-stellar/15 text-stellar" },
  discovery: { icon: FlaskConical, color: "bg-emerald-500/15 text-emerald-300" },
  event: { icon: CalendarDays, color: "bg-solar/15 text-solar" },
  entity: { icon: Building2, color: "bg-purple-500/15 text-purple-300" },
  mission: { icon: Rocket, color: "bg-cyan-500/15 text-cyan-300" },
};

function formatRelative(iso: string, locale: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffH = Math.floor(diffMin / 60);
  const diffD = Math.floor(diffH / 24);
  if (diffMin < 1) return locale.startsWith("fr") ? "à l'instant" : "just now";
  if (diffMin < 60)
    return locale.startsWith("fr") ? `il y a ${diffMin} min` : `${diffMin}m ago`;
  if (diffH < 24)
    return locale.startsWith("fr") ? `il y a ${diffH}h` : `${diffH}h ago`;
  if (diffD < 30)
    return locale.startsWith("fr") ? `il y a ${diffD}j` : `${diffD}d ago`;
  return date.toLocaleDateString(locale.startsWith("fr") ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function PulseSignalCard({ signal }: { signal: PulseSignal }) {
  const { t, i18n } = useTranslation();
  const meta = TYPE_META[signal.signalType] ?? {
    icon: Radar,
    color: "bg-surface-2 text-muted",
  };
  const Icon = meta.icon;

  const subtypeLabel = signal.subtype
    ? t(`publicationType.${signal.subtype}`, {
        defaultValue: t(`entityType.${signal.subtype}`, {
          defaultValue: t(`eventType.${signal.subtype}`, {
            defaultValue: signal.subtype,
          }),
        }),
      })
    : null;

  return (
    <article className="group rounded-xl border border-border bg-surface transition-colors hover:border-stellar/30">
      <a href={signal.href} className="flex gap-3 px-4 py-4 sm:gap-4">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            meta.color,
          )}
        >
          {signal.entityLogoUrl && signal.signalType === "entity" ? (
            <img
              src={signal.entityLogoUrl}
              alt=""
              className="size-10 rounded-full object-cover"
            />
          ) : (
            <Icon className="size-4" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                meta.color,
              )}
            >
              {t(`pulse.signal_${signal.signalType}`)}
            </span>
            {subtypeLabel && (
              <>
                <span>·</span>
                <span>{subtypeLabel}</span>
              </>
            )}
            <span>·</span>
            <time dateTime={signal.occurredAt}>
              {formatRelative(signal.occurredAt, i18n.language)}
            </time>
          </div>

          <h3 className="mt-1.5 text-[15px] font-semibold leading-snug text-ink group-hover:underline">
            {signal.title}
          </h3>

          {signal.summary && (
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">
              {signal.summary}
            </p>
          )}

          {signal.entityName && signal.signalType !== "entity" && (
            <p className="mt-2 text-xs text-muted">
              {isoToFlag(signal.entityCountry)} {signal.entityName}
            </p>
          )}
          {signal.signalType === "entity" && signal.entityCountry && (
            <p className="mt-2 text-xs text-muted">
              {isoToFlag(signal.entityCountry)} {signal.entityCountry}
            </p>
          )}
        </div>

        {signal.imageUrl && signal.signalType !== "entity" && (
          <img
            src={signal.imageUrl}
            alt=""
            className="hidden size-16 shrink-0 rounded-lg object-cover sm:block"
          />
        )}
      </a>
    </article>
  );
}
