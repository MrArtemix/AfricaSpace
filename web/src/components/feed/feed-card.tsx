import { useQuery } from "@tanstack/react-query";
import { Building2, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { FeedItem } from "~/lib/feed";
import { isoToFlag } from "~/lib/flag";
import { cn } from "~/lib/utils";
import { LikeButton } from "~/components/ui/like-button";
import { BookmarkButton } from "~/components/ui/bookmark-button";
import { ShareButton } from "~/components/ui/share-button";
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
  biodiversity: "bg-emerald-500/15 text-emerald-300",
  geology: "bg-amber-500/15 text-amber-300",
  climate: "bg-cyan-500/15 text-cyan-300",
  wildlife: "bg-pink-500/15 text-pink-300",
  space: "bg-indigo-500/15 text-indigo-300",
  ocean: "bg-blue-500/15 text-blue-300",
  technology: "bg-purple-500/15 text-purple-300",
};

function formatRelativeTime(date: Date): string {
  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffH = Math.floor(diffMin / 60);
  const diffD = Math.floor(diffH / 24);
  const diffM = Math.floor(diffD / 30);
  const diffY = Math.floor(diffD / 365);

  if (diffMin < 1) return "à l'instant";
  if (diffMin < 60) return `il y a ${diffMin} min`;
  if (diffH < 24) return `il y a ${diffH}h`;
  if (diffD < 30) return `il y a ${diffD}j`;
  if (diffM < 12) return `il y a ${diffM} mois`;
  return `il y a ${diffY} ans`;
}

export function FeedCard({
  item,
  isLiked = false,
  isBookmarked = false,
}: {
  item: FeedItem;
  isLiked?: boolean;
  isBookmarked?: boolean;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(false);
  const [showFull, setShowFull] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  const { data: fullData, isLoading: loadingFull } = useQuery({
    queryKey: ["publication", "slug", item.slug],
    queryFn: async () => {
      const res = await api.publications["by-slug"][":slug"].$get({ param: { slug: item.slug } });
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
    enabled: showFull,
  });

  const checkClamp = useCallback(() => {
    const el = textRef.current;
    if (!el) return;
    setIsClamped(el.scrollHeight > el.clientHeight + 1);
  }, []);

  const isPublication = item.entityType === "publication";
  const entityHref = `/entity/${item.entitySlug}`;

  return (
    <article className="group relative rounded-xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-2">
        <a href={`/entity/${item.entitySlug}`} className="relative z-20">
          {item.entityLogoUrl ? (
            <img src={item.entityLogoUrl} alt="" className="size-10 rounded-full object-cover ring-2 ring-border transition-transform hover:scale-105" />
          ) : (
            <div className="flex size-10 items-center justify-center rounded-full bg-surface-2 ring-2 ring-border transition-transform hover:scale-105">
              <Building2 className="size-5 text-muted" />
            </div>
          )}
        </a>
        <div className="min-w-0 flex-1">
          <a href={`/entity/${item.entitySlug}`} className="relative z-20 text-sm font-semibold text-ink hover:underline leading-tight">
            {isoToFlag(item.entityCountry)} {item.entityName}
          </a>
          <div className="flex items-center gap-2 text-xs text-muted">
            {item.publishedAt && <time>{formatRelativeTime(new Date(item.publishedAt))}</time>}
            <span>·</span>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium leading-none", TYPE_COLORS[item.type] ?? "bg-surface-2 text-muted")}>
              {t(`publicationType.${item.type}`)}
            </span>
          </div>
        </div>
      </div>

      {/* Summary — truncatable */}
      {!showFull && (
        <div className="px-4 pb-3">
          <h3 className="text-[15px] font-semibold text-ink leading-snug mb-1 group-hover:underline">
            {item.title}
          </h3>
          {item.summary && (
            <div className="relative">
              <p
                ref={textRef}
                onLoad={checkClamp}
                className={cn("text-sm text-muted leading-relaxed whitespace-pre-line", !expanded && "line-clamp-3")}
              >
                {item.summary}
              </p>
              {isClamped && !expanded && (
                <button type="button" className="relative z-20 mt-0.5 text-sm font-semibold text-muted hover:text-ink transition-colors" onClick={(e) => { e.stopPropagation(); setExpanded(true); }}>
                  {t("feed.see_more")}
                </button>
              )}
              {expanded && isClamped && (
                <button type="button" className="relative z-20 mt-0.5 text-sm font-semibold text-muted hover:text-ink transition-colors" onClick={(e) => { e.stopPropagation(); setExpanded(false); }}>
                  {t("feed.see_less")}
                </button>
              )}
            </div>
          )}
          {item.imageUrl && (
            <div className="mt-3 w-full cursor-pointer" onClick={() => { if (isPublication) setShowFull(true); }}>
              <img src={item.imageUrl} alt="" className="w-full max-h-[520px] object-cover rounded-lg" />
            </div>
          )}
        </div>
      )}

      {/* Expanded full content — inline */}
      {showFull && (
        <div className="px-4 pb-3">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-ink leading-snug">{item.title}</h3>
            <button type="button" onClick={() => setShowFull(false)} className="relative z-20 shrink-0 ml-2 size-7 flex items-center justify-center rounded-full bg-surface-2/80 text-muted hover:text-ink transition-colors">
              <X className="size-4" />
            </button>
          </div>

          {fullData?.author && <p className="text-sm text-muted mb-3">Par {fullData.author}</p>}

          {item.imageUrl && (
            <div className="w-full mb-4 rounded-xl overflow-hidden">
              <img src={item.imageUrl} alt="" className="w-full max-h-[520px] object-cover" />
            </div>
          )}

          {fullData && (
            <div className="space-y-4">
              {fullData.summary && (
                <p className="text-[15px] text-ink/80 leading-relaxed font-medium">{fullData.summary}</p>
              )}

              {fullData.content && (
                <div className="text-[15px] text-ink/80 leading-relaxed whitespace-pre-wrap">{fullData.content}</div>
              )}

              {fullData.type === "scientific" && fullData.metadata && (
                <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 space-y-2">
                  {Array.isArray((fullData.metadata as Record<string, unknown>).authors) && ((fullData.metadata as Record<string, unknown>).authors as string[]).length > 0 && (
                    <p className="text-sm text-ink/80">
                      <span className="font-semibold text-ink">Auteurs : </span>
                      {((fullData.metadata as Record<string, unknown>).authors as string[]).join(", ")}
                    </p>
                  )}
                  {Boolean((fullData.metadata as Record<string, unknown>).institution) && (
                    <p className="text-sm text-ink/80">
                      <span className="font-semibold text-ink">Institution : </span>
                      {(fullData.metadata as Record<string, unknown>).institution as string}
                    </p>
                  )}
                  {Boolean((fullData.metadata as Record<string, unknown>).doi) && (
                    <p className="text-xs text-muted font-mono">DOI: {(fullData.metadata as Record<string, unknown>).doi as string}</p>
                  )}
                  {Array.isArray((fullData.metadata as Record<string, unknown>).keywords) && ((fullData.metadata as Record<string, unknown>).keywords as string[]).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {((fullData.metadata as Record<string, unknown>).keywords as string[]).map((kw, i) => (
                        <span key={i} className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">{kw}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {fullData.type === "video" && Boolean((fullData.metadata as Record<string, unknown>)?.embedUrl) && (
                <div className="rounded-xl overflow-hidden aspect-video">
                  <iframe src={(fullData.metadata as Record<string, unknown>).embedUrl as string} className="w-full h-full" allowFullScreen />
                </div>
              )}

              {fullData.type === "photo_album" && Array.isArray((fullData.metadata as Record<string, unknown>)?.images) && (
                <div className="grid grid-cols-2 gap-2">
                  {((fullData.metadata as Record<string, unknown>).images as { url: string; caption?: string }[]).map((img, i) => (
                    <img key={i} src={img.url} alt={img.caption ?? ""} className="w-full aspect-square object-cover rounded-lg" />
                  ))}
                </div>
              )}

              {fullData.type === "long_article" && Array.isArray((fullData.metadata as Record<string, unknown>)?.references) && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Références</h4>
                  <ol className="space-y-1">
                    {((fullData.metadata as Record<string, unknown>).references as string[]).map((ref, i) => (
                      <li key={i} className="text-sm text-ink/70 pl-4 relative">
                        <span className="absolute left-0 text-muted text-xs">[{i + 1}]</span>
                        {ref}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {loadingFull && (
            <div className="space-y-3 py-4">
              <div className="skeleton h-4 w-full rounded" />
              <div className="skeleton h-4 w-5/6 rounded" />
              <div className="skeleton h-4 w-4/5 rounded" />
            </div>
          )}
        </div>
      )}

      {/* Like count */}
      {(item.likeCount ?? 0) > 0 && (
        <div className="flex items-center gap-1.5 px-4 py-2 text-xs text-muted">
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-solar text-[10px] text-black">🚀</span>
          {item.likeCount}
        </div>
      )}

      {/* Divider */}
      <div className="mx-4 border-t border-border" />

      {/* Action bar */}
      <div className="relative z-20 flex items-center justify-between px-2 py-1">
        <LikeButton contentId={item.id} contentType={item.entityType as "publication" | "discovery"} likeCount={item.likeCount} isLiked={isLiked} />
        <button type="button" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink transition-colors" onClick={() => setShowFull(!showFull)}>
          <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t("feed.comment")}
        </button>
        <ShareButton title={item.title} url={typeof window !== "undefined" ? window.location.origin + `/publications/${item.slug}` : ""} description={item.summary ?? undefined} variant="minimal" />
        <BookmarkButton contentId={item.id} contentType={item.entityType as "publication" | "discovery"} isBookmarked={isBookmarked} />
      </div>
    </article>
  );
}
