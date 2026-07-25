import { createFileRoute, redirect } from "@tanstack/react-router";
import { authClient } from "~/lib/auth";
import { WorkspaceLayout } from "~/components/workspace";

/**
 * Layout protégé : exige une session. Les routes sous `_authed/` (tableau de
 * bord, édition de niche...) en héritent. Redirige vers /auth/signin sinon.
 * Utilise le WorkspaceLayout avec sidebar navigation.
 */
export const Route = createFileRoute("/_authed")({
  beforeLoad: async () => {
    const { data } = await authClient.getSession();
    if (!data) throw redirect({ to: "/auth/signin" });
  },
  component: WorkspaceLayout,
});
