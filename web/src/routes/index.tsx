import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LandingPage } from "~/components/home/landing-page";
import { useSeo } from "~/lib/seo";

function Index() {
  const { t } = useTranslation();
  useSeo({
    title: t("pages.home_title", "Africa Space"),
    description: t("pages.home_desc", "L'annuaire du secteur spatial africain"),
  });
  return <LandingPage />;
}

export const Route = createFileRoute("/")({
  component: Index,
});
