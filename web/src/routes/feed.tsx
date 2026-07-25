import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "~/lib/auth";
import { feedQueryOptions, feedLikesQueryOptions } from "~/lib/feed";
import { useSeo } from "~/lib/seo";
import { FeedCard } from "~/components/feed/feed-card";
import { FeedSkeleton } from "~/components/feed/feed-skeleton";
import { UserPlus } from "lucide-react";
import { api } from "~/lib/api";

export const Route = createFileRoute("/feed")({
  component: FeedPage,
});

function FeedPage() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const sentinelRef = useRef<HTMLDivElement>(null);

  useSeo({
    title: `${t("feed.title")} — Africa Space`,
    description: t("feed.description"),
  });

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["feed"],
    queryFn: async ({ pageParam }) => {
      const res = await api.feed.$get({ query: { cursor: pageParam as string | undefined } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });

  const allItems = data?.pages.flatMap((p) => p.data) ?? [];

  const likeIds = allItems.map(
    (item) => `${item.entityType}/${item.id}`,
  );

  const { data: likesData } = useQuery(
    feedLikesQueryOptions(likeIds),
  );

  const likedSet = new Set(likesData?.liked ?? []);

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
          {t("feed.title")}
        </h1>
        <p className="text-muted mb-6">
          {t("feed.login_required")}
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
        {t("feed.title")}
      </h1>

      {isLoading ? (
        <FeedSkeleton />
      ) : allItems.length === 0 ? (
        <div className="text-center py-16">
          <div className="flex justify-center mb-4">
            <div className="flex size-16 items-center justify-center rounded-full bg-surface-2">
              <UserPlus className="size-8 text-muted" />
            </div>
          </div>
          <p className="text-muted text-lg mb-2">
            {t("feed.empty")}
          </p>
          <p className="text-muted text-sm mb-6">
            {t("feed.empty_hint")}
          </p>
          <Link
            to="/directory"
            className="inline-flex items-center gap-2 rounded-xl bg-solar px-6 py-3 text-sm font-semibold text-black hover:bg-solar-dim transition-colors"
          >
            {t("feed.explore_entities")}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {allItems.map((item) => (
            <FeedCard
              key={`${item.entityType}-${item.id}`}
              item={item}
              isLiked={likedSet.has(`${item.entityType}/${item.id}`)}
            />
          ))}

          <div ref={sentinelRef} className="h-4" />

          {isFetchingNextPage && <FeedSkeleton />}

          {!hasNextPage && allItems.length > 0 && (
            <p className="text-center text-muted text-sm py-4">
              {t("feed.end_of_feed")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
