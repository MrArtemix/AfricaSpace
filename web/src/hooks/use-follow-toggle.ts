import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "~/lib/api";

export function useFollowToggle(entityId: string) {
  const qc = useQueryClient();

  const { data: following } = useQuery({
    queryKey: ["me", "following"],
    queryFn: async () => {
      const res = await api.me.following.$get();
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const isFollowing = following?.some((e: any) => e.id === entityId) ?? false;

  const followMutation = useMutation({
    mutationFn: async () => {
      if (isFollowing) {
        const res = await api.entities[":id"].follow.$delete({
          param: { id: entityId },
        });
        if (!res.ok) throw new Error("Failed");
        return res.json();
      }
      const res = await api.entities[":id"].follow.$post({
        param: { id: entityId },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["me", "following"] });
      qc.invalidateQueries({ queryKey: ["entity", entityId, "followers"] });
    },
  });

  return {
    isFollowing,
    toggle: followMutation.mutate,
    isLoading: followMutation.isPending,
  };
}
