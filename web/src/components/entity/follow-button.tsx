import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserCheck, UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { cn } from "~/lib/utils";

interface FollowButtonProps {
  entityId: string;
  className?: string;
}

export function FollowButton({ entityId, className }: FollowButtonProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: following } = useQuery({
    queryKey: ["me", "following"],
    queryFn: async () => {
      const res = await api.me.following.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const isFollowing = following?.some((e: { entityId: string }) => e.entityId === entityId) ?? false;

  const { data: followers } = useQuery({
    queryKey: ["entity", entityId, "followers"],
    queryFn: async () => {
      const res = await api.entities[":id"].followers.$get({ param: { id: entityId } });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { mutate: toggleFollow, isPending } = useMutation({
    mutationFn: async () => {
      if (isFollowing) {
        const res = await api.entities[":id"].follow.$delete({ param: { id: entityId } });
        if (!res.ok) throw new Error("Failed");
      } else {
        const res = await api.entities[":id"].follow.$post({ param: { id: entityId } });
        if (!res.ok) throw new Error("Failed");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me", "following"] });
      queryClient.invalidateQueries({ queryKey: ["entity", entityId, "followers"] });
    },
  });

  const count = followers?.count ?? 0;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <button
        type="button"
        disabled={isPending}
        onClick={() => toggleFollow()}
        className={cn(
          "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all duration-150",
          isFollowing
            ? "border-solar/30 bg-solar/15 text-solar"
            : "border-border text-muted hover:text-ink",
          isPending && "opacity-50 cursor-not-allowed"
        )}
      >
        {isFollowing ? (
          <UserCheck className="size-4" />
        ) : (
          <UserPlus className="size-4" />
        )}
        {isFollowing ? t("entity.following") : t("entity.follow")}
      </button>
      <span className="text-sm text-muted">
        {count} {count === 1 ? t("entity.follower_singular") : t("entity.follower_plural")}
      </span>
    </div>
  );
}
