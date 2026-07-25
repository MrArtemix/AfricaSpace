import { Link, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSeo } from "~/lib/seo";

export const Route = createFileRoute("/$")({ component: NotFoundPage });

function NotFoundPage() {
  const { t } = useTranslation();

  useSeo({
    title: `${t("pages.not_found_title")} — Africa Space`,
    description: t("pages.not_found_desc"),
  });

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-6 text-7xl font-bold text-stellar/30">404</div>
      <h1 className="mb-3 text-2xl font-bold text-ink">
        {t("pages.not_found_title")}
      </h1>
      <p className="mb-8 max-w-md text-muted">
        {t("pages.not_found_desc")}
      </p>
      <Link
        to="/"
        className="rounded-xl bg-solar px-6 py-3 font-semibold text-night transition-colors hover:bg-solar-dim"
      >
        {t("pages.not_found_back")}
      </Link>
    </div>
  );
}
