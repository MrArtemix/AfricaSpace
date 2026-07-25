import { createFileRoute, redirect } from "@tanstack/react-router";

/** Ancienne page AfSA → fiche entité (évite le doublon avec l'annuaire). */
export const Route = createFileRoute("/asa")({
  beforeLoad: () => {
    throw redirect({
      to: "/entity/$slug",
      params: { slug: "afsa" },
    });
  },
});
