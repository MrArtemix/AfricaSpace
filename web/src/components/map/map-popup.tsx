import { Link } from "@tanstack/react-router";
import { BadgeCheck, Calendar } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isoToFlag } from "~/lib/flag";
import type { EventPopupState, EntityPopupState, MapPopupState } from "./types";

type MapPopupContentProps = {
  popup: MapPopupState;
  onZoom: () => void;
};

export function MapPopupContent({ popup, onZoom }: MapPopupContentProps) {
  if (popup.kind === "event") {
    return <EventPopup popup={popup} />;
  }
  return <EntityPopup popup={popup} onZoom={onZoom} />;
}

function EntityPopup({
  popup,
  onZoom,
}: {
  popup: EntityPopupState;
  onZoom: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="min-w-[200px] max-w-[280px] p-2">
      <div className="flex items-center gap-1.5">
        <h3 className="font-semibold text-ink">
          {popup.acronym || popup.name}
        </h3>
        {popup.asaCertified && (
          <BadgeCheck className="size-4 shrink-0 text-solar" />
        )}
      </div>
      <p className="mt-0.5 text-xs text-muted">
        {isoToFlag(popup.country)} {t(`entityType.${popup.type}`)}
      </p>
      {popup.shortBio && (
        <p className="mt-1.5 line-clamp-2 text-xs text-ink/80">{popup.shortBio}</p>
      )}
      {popup.sectors.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {popup.sectors.slice(0, 3).map((s) => (
            <span
              key={s}
              className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] text-muted"
            >
              {t(`sector.${s}`)}
            </span>
          ))}
          {popup.sectors.length > 3 && (
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] text-muted">
              +{popup.sectors.length - 3}
            </span>
          )}
        </div>
      )}
      <div className="mt-2 flex items-center gap-3">
        <Link
          to="/entity/$slug"
          params={{ slug: popup.slug }}
          className="text-sm font-medium text-stellar-dim hover:text-stellar"
        >
          {t("map.view_entity")} →
        </Link>
        <button
          type="button"
          onClick={onZoom}
          className="text-xs text-muted hover:text-ink"
        >
          {t("map.zoom_in")}
        </button>
      </div>
    </div>
  );
}

function EventPopup({ popup }: { popup: EventPopupState }) {
  const { t } = useTranslation();
  const date = new Date(popup.startDate).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return (
    <div className="min-w-[200px] max-w-[280px] p-2">
      <div className="flex items-start gap-1.5">
        <Calendar className="mt-0.5 size-4 shrink-0 text-rose-400" />
        <h3 className="font-semibold text-ink">{popup.title}</h3>
      </div>
      <p className="mt-1 text-xs text-muted">
        {t(`eventType.${popup.type}`, { defaultValue: popup.type })} ·{" "}
        {t(`events.phase_${popup.phase}`, { defaultValue: popup.phase })}
      </p>
      <p className="mt-0.5 text-xs text-muted">
        {date}
        {popup.location ? ` · ${popup.location}` : ""}
      </p>
      <Link
        to="/events"
        className="mt-2 inline-block text-sm font-medium text-stellar-dim hover:text-stellar"
      >
        {t("map.view_events")} →
      </Link>
    </div>
  );
}
