import { useQuery } from "@tanstack/react-query";
import { LogOut, Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { NotificationBell } from "~/components/layout/notification-bell";
import { LocaleSwitch } from "~/components/layout/locale-switch";
import { authClient } from "~/lib/auth";

type WorkspaceHeaderProps = {
  onOpenMobile: () => void;
};

export function WorkspaceHeader({ onOpenMobile }: WorkspaceHeaderProps) {
  const { t } = useTranslation();

  const { data: session } = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const { data } = await authClient.getSession();
      return data;
    },
  });

  const signOut = async () => {
    await authClient.signOut();
    window.location.href = "/";
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-border bg-night/80 px-4 backdrop-blur-sm sm:gap-x-6 lg:px-8">
      <button
        type="button"
        className="-m-2.5 p-2.5 text-muted transition-colors hover:text-ink lg:hidden"
        onClick={onOpenMobile}
        aria-label={t("workspace.open_menu")}
      >
        <Menu className="size-6" />
      </button>

      <div className="flex flex-1 items-center gap-x-4 self-stretch lg:gap-x-5">
        <div className="flex flex-1" />

        <LocaleSwitch />
        <NotificationBell />

        {session?.user && (
          <div className="flex items-center gap-5">
            {session.user.image ? (
              <img
                src={session.user.image}
                alt=""
                className="size-8 rounded-full object-cover"
              />
            ) : (
              <div className="flex size-8 items-center justify-center rounded-full bg-surface-2 text-sm font-bold text-muted">
                {(session.user.name as string)?.charAt(0).toUpperCase() ?? "U"}
              </div>
            )}
            <div className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
            <button
              type="button"
              onClick={signOut}
              className="-m-2.5 p-2.5 text-muted transition-colors hover:text-ink sm:p-0 sm:hover:bg-transparent"
              aria-label={t("dashboard.signout")}
              title={t("dashboard.signout")}
            >
              <LogOut className="size-5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
