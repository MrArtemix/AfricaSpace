import { useQuery } from "@tanstack/react-query";
import { BookOpen, FlaskConical, Image, Video, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMagneticTilt } from "~/hooks/use-magnetic-tilt";
import type { Publication } from "~/lib/publications";
import { cn } from "~/lib/utils";
import { api } from "~/lib/api";

const TYPE_COLORS: Record<string, string> = {
  article: "bg-stellar/15 text-stellar",
  press_release: "bg-solar/15 text-solar",
  announcement: "bg-emerald-500/15 text-emerald-300",
  report: "bg-purple-500/15 text-purple-300",
  opinion: "bg-amber-500/15 text-amber-300",
  long_article: "bg-cyan-500/15 text-cyan-300",
  scientific: "bg-indigo-500/15 text-indigo-300",
  photo_album: "bg-pink-500/15 text-pink-300",
  video: "bg-rose-500/15 text-rose-300",
};

const TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  long_article: BookOpen,
  scientific: FlaskConical,
  photo_album: Image,
  video: Video,
};

export function PublicationCard({
  publication,
}: {
  publication: Publication;
}) {
  const { t } = useTranslation();
  const tilt = useMagneticTilt(3);
  const TypeIcon = TYPE_ICONS[publication.type];
  const [showFull, setShowFull] = useState(false);

  const { data: fullData, isLoading: loadingFull } = useQuery({
    queryKey: ["publication", "slug", publication.slug],
    queryFn: async () => {
      const res = await api.publications["by-slug"][":slug"].$get({ param: { slug: publication.slug } });
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
    enabled: showFull,
  });

  return (
    <>
      <div
        ref={tilt.ref}
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        className="magnetic-tilt entity-card specular-surface group rounded-2xl border border-border/80 bg-surface/50 overflow-hidden"
      >
        {!showFull && (
          <>
            {publication.imageUrl && (
              <div className="aspect-[16/9] w-full overflow-hidden">
                <img src={publication.imageUrl} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
            )}
            <div className="flex flex-col gap-3 p-5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", TYPE_COLORS[publication.type] ?? "bg-surface-2 text-muted")}>
                  {TypeIcon && <TypeIcon className="size-3" />}
                  {t(`publicationType.${publication.type}`)}
                </span>
                {publication.lang && <span className="text-xs text-muted uppercase">{publication.lang}</span>}
              </div>
              <h3 className="font-semibold text-ink transition-colors group-hover:text-solar-dim line-clamp-2">{publication.title}</h3>
              {publication.author && <p className="text-xs text-muted">{publication.author}</p>}
              {publication.summary && <p className="text-sm text-muted line-clamp-3">{publication.summary}</p>}
            </div>
            <span className="entity-card-trail" aria-hidden />
          </>
        )}

        {showFull && (
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", TYPE_COLORS[publication.type] ?? "bg-surface-2 text-muted")}>
                  {TypeIcon && <TypeIcon className="size-3" />}
                  {t(`publicationType.${publication.type}`)}
                </span>
              </div>
              <button type="button" onClick={() => setShowFull(false)} className="size-7 flex items-center justify-center rounded-full bg-surface-2/80 text-muted hover:text-ink transition-colors">
                <X className="size-4" />
              </button>
            </div>
            <h3 className="text-lg font-bold text-ink leading-snug mb-2">{publication.title}</h3>
            {publication.author && <p className="text-sm text-muted mb-3">Par {publication.author}</p>}
            {publication.imageUrl && (
              <div className="w-full mb-4 rounded-xl overflow-hidden">
                <img src={publication.imageUrl} alt="" className="w-full max-h-[520px] object-cover" />
              </div>
            )}
            {fullData && (
              <div className="space-y-4">
                {fullData.summary && <p className="text-[15px] text-ink/80 leading-relaxed font-medium">{fullData.summary}</p>}
                {fullData.content && <div className="text-[15px] text-ink/80 leading-relaxed whitespace-pre-wrap">{fullData.content}</div>}
              </div>
            )}
            {loadingFull && (
              <div className="space-y-3 py-4">
                <div className="skeleton h-4 w-full rounded" />
                <div className="skeleton h-4 w-5/6 rounded" />
              </div>
            )}
          </div>
        )}

        {!showFull && (
          <button type="button" onClick={() => setShowFull(true)} className="w-full px-5 pb-4 text-left text-sm font-semibold text-solar hover:text-solar-dim transition-colors">
            {t("feed.see_more")}
          </button>
        )}
      </div>
    </>
  );
}

export function PublicationCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/80 bg-surface/50 p-5 space-y-3">
      <div className="flex gap-2">
        <div className="skeleton h-5 w-20 rounded-full" />
        <div className="skeleton h-5 w-8 rounded-full" />
      </div>
      <div className="skeleton h-5 w-3/4 rounded" />
      <div className="space-y-1.5">
        <div className="skeleton h-3.5 w-full rounded" />
        <div className="skeleton h-3.5 w-2/3 rounded" />
      </div>
      <div className="flex justify-between pt-1">
        <div className="skeleton h-3.5 w-32 rounded" />
        <div className="skeleton h-3.5 w-20 rounded" />
      </div>
    </div>
  );
}
