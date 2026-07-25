import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSession } from "~/lib/auth";
import { api } from "~/lib/api";
import { cn } from "~/lib/utils";

type BookmarkButtonProps = {
  contentId: string;
  contentType: "publication" | "discovery";
  isBookmarked?: boolean;
  className?: string;
};

export function BookmarkButton({
  contentId,
  contentType,
  isBookmarked = false,
  className,
}: BookmarkButtonProps) {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      if (isBookmarked) {
        const res = await api.feed.bookmark.$delete({ json: { contentType, contentId } });
        if (!res.ok) throw new Error("Failed");
      } else {
        const res = await api.feed.bookmark.$post({ json: { contentType, contentId } });
        if (!res.ok) throw new Error("Failed");
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["feed", "bookmarks"] });
    },
  });

  const handleClick = () => {
    if (!session) return;
    mutation.mutate();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!session}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        isBookmarked
          ? "text-solar hover:bg-solar/10"
          : "text-muted hover:bg-surface-2 hover:text-ink",
        !session && "opacity-50 cursor-not-allowed",
        className,
      )}
    >
      <Bookmark
        className={cn("size-5", isBookmarked && "fill-solar")}
      />
      {t("feed.bookmark")}
    </button>
  );
}
