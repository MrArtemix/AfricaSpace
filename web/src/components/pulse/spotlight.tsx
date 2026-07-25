import { Megaphone, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SpotlightResponse } from "~/lib/pulse";

export function PulseSpotlight({
  data,
}: {
  data?: SpotlightResponse;
}) {
  const { t } = useTranslation();
  const spot = data?.spotlight;
  if (!spot) return null;

  const isExternal = /^https?:\/\//i.test(spot.link);

  return (
    <a
      href={spot.link}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      className="group flex items-start gap-3 rounded-xl border border-solar/25 bg-solar/5 px-4 py-3.5 transition-colors hover:border-solar/40 hover:bg-solar/10"
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-solar/15 text-solar">
        <Megaphone className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-solar-dim">
          {t("pulse.spotlight_label")}
        </p>
        <p className="mt-0.5 font-semibold text-ink">{spot.title}</p>
        {spot.summary && (
          <p className="mt-1 line-clamp-2 text-sm text-muted">{spot.summary}</p>
        )}
      </div>
      <ArrowUpRight className="size-4 shrink-0 text-muted transition-colors group-hover:text-solar" />
    </a>
  );
}
