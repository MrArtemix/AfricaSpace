import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono/client";
import { api } from "./api";

export type FeedResponse = InferResponseType<typeof api.feed.$get>;
export type FeedItem = FeedResponse["data"][number];

export type FeedLikesResponse = InferResponseType<typeof api.feed.likes.$get>;

export type FeedBookmarksResponse = InferResponseType<
  typeof api.feed.bookmarks.$get
>;

export function feedQueryOptions(cursor?: string) {
  return queryOptions({
    queryKey: ["feed", { cursor }],
    queryFn: async () => {
      const res = await api.feed.$get({ query: { cursor } });
      if (!res.ok) throw new Error("Failed to load feed.");
      return res.json();
    },
  });
}

export function feedLikesQueryOptions(ids: string[]) {
  return queryOptions({
    queryKey: ["feed", "likes", ids],
    queryFn: async () => {
      const res = await api.feed.likes.$get({ query: { ids: ids.join(",") } });
      if (!res.ok) throw new Error("Failed to load likes.");
      return res.json();
    },
    enabled: ids.length > 0,
  });
}

export function feedBookmarksQueryOptions(cursor?: string) {
  return queryOptions({
    queryKey: ["feed", "bookmarks", { cursor }],
    queryFn: async () => {
      const res = await api.feed.bookmarks.$get({ query: { cursor } });
      if (!res.ok) throw new Error("Failed to load bookmarks.");
      return res.json();
    },
  });
}

type InteractionBody = InferRequestType<typeof api.feed.like.$post>["json"];

export function useLikeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      contentId,
      contentType,
      liked,
    }: InteractionBody & { liked: boolean }) => {
      if (liked) {
        const res = await api.feed.like.$delete({
          json: { contentId, contentType },
        });
        if (!res.ok) throw new Error("Unlike failed.");
        return res.json();
      }
      const res = await api.feed.like.$post({
        json: { contentId, contentType },
      });
      if (!res.ok) throw new Error("Like failed.");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });
}

export function useBookmarkMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      contentId,
      contentType,
      bookmarked,
    }: InteractionBody & { bookmarked: boolean }) => {
      if (bookmarked) {
        const res = await api.feed.bookmark.$delete({
          json: { contentId, contentType },
        });
        if (!res.ok) throw new Error("Unbookmark failed.");
        return res.json();
      }
      const res = await api.feed.bookmark.$post({
        json: { contentId, contentType },
      });
      if (!res.ok) throw new Error("Bookmark failed.");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });
}
