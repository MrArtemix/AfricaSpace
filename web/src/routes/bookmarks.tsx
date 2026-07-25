import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "~/lib/auth";
import { feedBookmarksQueryOptions } from "~/lib/feed";
import { useSeo } from "~/lib/seo";
import { FeedCard } from "~/components/feed/feed-card";
import { FeedSkeleton } from "~/components/feed/feed-skeleton";
import { Bookmark } from "lucide-react";
import { api } from "~/lib/api";

export const Route = createFileRoute("/bookmarks")({
  component: BookmarksPage,
});

function BookmarksPage() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const sentinelRef = useRef<HTMLDivElement>(null);

  useSeo({
    title: `${t("bookmarks.title")} — Africa Space`,
  });

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["feed", "bookmarks"],
    queryFn: async ({ pageParam }) => {
      const res = await api.feed.bookmarks.$get({
        query: { cursor: pageParam as string | undefined },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });

  const allBookmarks = data?.pages.flatMap((p) => p.data) ?? [];

  const feedItems = allBookmarks
    .filter((b) => b.data)
    .map((b) => ({
      ...b.data!,
      entityType: b.contentType,
      likeCount: 0,
    }));

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-ink mb-4">
          {t("bookmarks.title")}
        </h1>
        <p className="text-muted mb-6">
          {t("bookmarks.login_required")}
        </p>
        <Link
          to="/auth/signin"
          className="inline-flex items-center gap-2 rounded-xl bg-solar px-6 py-3 text-sm font-semibold text-black hover:bg-solar-dim transition-colors"
        >
          {t("auth.login", "Se connecter")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold text-ink mb-8">
        {t("bookmarks.title")}
      </h1>

      {isLoading ? (
        <FeedSkeleton />
      ) : feedItems.length === 0 ? (
        <div className="text-center py-16">
          <div className="flex justify-center mb-4">
            <div className="flex size-16 items-center justify-center rounded-full bg-surface-2">
              <Bookmark className="size-8 text-muted" />
            </div>
          </div>
          <p className="text-muted text-lg mb-2">
            {t("bookmarks.empty")}
          </p>
          <p className="text-muted text-sm mb-6">
            {t("bookmarks.empty_hint")}
          </p>
          <Link
            to="/feed"
            className="inline-flex items-center gap-2 rounded-xl bg-solar px-6 py-3 text-sm font-semibold text-black hover:bg-solar-dim transition-colors"
          >
            {t("feed.title")}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {feedItems.map((item) => (
            <FeedCard
              key={`${item.entityType}-${item.id}`}
              item={item as any}
              isBookmarked
            />
          ))}

          <div ref={sentinelRef} className="h-4" />

          {isFetchingNextPage && <FeedSkeleton />}
        </div>
      )}
    </div>
  );
}
