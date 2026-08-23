import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Satellite,
  Rocket,
  Shield,
  Calendar,
  ExternalLink,
  Globe2,
  BarChart3,
  Users,
  Building2,
  ArrowRight,
} from "lucide-react";
import { useSeo } from "~/lib/seo";
import { barometreQueryOptions } from "~/lib/barometre";
import { ScrollReveal } from "~/components/ui/scroll-reveal";
import { CountUp } from "~/components/count-up";
import { CountryGlobeHero } from "~/components/home/country-globe";

function flag(code: string) {
  if (!code) return "";
  return [...code.toUpperCase()]
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join("");
}

interface NationDetail {
  name: string;
  code: string;
  status: "advanced" | "satellite" | "active" | "emerging";
  agency?: string;
  satellite?: string;
  programStart?: string;
  launches?: number;
  details?: string;
}

const NATIONS: Record<string, NationDetail> = {
  DZ: { name: "Algérie", code: "DZ", status: "advanced", agency: "ASAL", satellite: "AlSat-1B", programStart: "2002", launches: 6, details: "Agence Spatiale Algérienne. 6 satellites lancés, programme national actif." },
  AO: { name: "Angola", code: "AO", status: "advanced", agency: "GGPEN", satellite: "AngoSat-2", programStart: "2017", launches: 2, details: "Gabinete de Gestão do Programa Espacial Nacional. 2 satellites de télécoms." },
  BJ: { name: "Bénin", code: "BJ", status: "active", programStart: "2020", details: "Centre Spatial du Bénin en développement. Partenariat avec l'Inde pour satellite." },
  BW: { name: "Botswana", code: "BW", status: "emerging", details: "Politique spatiale nationale en développement. Membre de l'Union Africaine des Télécommunications spatiales." },
  BF: { name: "Burkina Faso", code: "BF", status: "emerging", details: "Programme spatial naissant. Observatoire d'astronomie de Ouagadougou." },
  BI: { name: "Burundi", code: "BI", status: "emerging", details: "Membre de l'Union Africaine. Intérêt croissant pour les applications satellitaires." },
  CM: { name: "Cameroun", code: "CM", status: "active", programStart: "2018", details: "Conseil National de la Télédétection. Projet de satellite CamSat." },
  CV: { name: "Cap-Vert", code: "CV", status: "emerging", details: "Partenariat avec le Portugal pour l'observation côtière par satellite." },
  CF: { name: "République Centrafricaine", code: "CF", status: "emerging", details: "Membre de l'UA. Aucun programme spatial national déclaré." },
  TD: { name: "Tchad", code: "TD", status: "emerging", details: "Utilisation de données satellitaires pour la gestion des ressources en eau." },
  KM: { name: "Comores", code: "KM", status: "emerging", details: "Petit État insulaire. Intérêt pour l'observation spatiale climatique." },
  CG: { name: "Congo", code: "CG", status: "active", programStart: "1965", details: "Pionnier africain. Premier satellite congolais en 1965 avec l'URSS." },
  CD: { name: "République Démocratique du Congo", code: "CD", status: "active", programStart: "2015", details: "Agence Congolaise de l'Espace (ACE). Projet de satellite RDC-Sat." },
  CI: { name: "Côte d'Ivoire", code: "CI", status: "active", agency: "ASCI", programStart: "2019", details: "Agence Spatiale de Côte d'Ivoire. Hôte de l'Africa Space Expo 2026." },
  DJ: { name: "Djibouti", code: "DJ", status: "emerging", details: "Station de suivi satellite. Projet de centre spatial en partenariat avec la Chine." },
  EG: { name: "Égypte", code: "EG", status: "advanced", agency: "EGSA", satellite: "EgyptSat-2", programStart: "1998", launches: 9, details: "Agence Spatiale Égyptienne. Plus ancien programme spatial africain. 9 satellites lancés." },
  GQ: { name: "Guinée Équatoriale", code: "GQ", status: "emerging", details: "Membre UA. Aucun programme spatial national connu." },
  ER: { name: "Érythrée", code: "ER", status: "emerging", details: "Membre UA. Développement des télécommunications spatiales." },
  ET: { name: "Éthiopie", code: "ET", status: "advanced", agency: "ESSIA", satellite: "ETRSS-1", programStart: "2016", launches: 1, details: "Ethiopian Space Science and Technology Institute. Satellite d'observation lancé en 2019." },
  GA: { name: "Gabon", code: "GA", status: "emerging", details: "Agence Gabonaise d'Études et d'Observations Spatiales (AGEOS). Station de réception satellite." },
  GM: { name: "Gambie", code: "GM", status: "emerging", details: "Membre UA. Utilisation de données satellitaires pour l'agriculture." },
  GH: { name: "Ghana", code: "GH", status: "advanced", agency: "GHSDA", satellite: "GhanaSat-1", programStart: "2017", launches: 1, details: "Ghana Space Science and Technology Institute. Premier satellite GhanaSat-1 lancé en 2017." },
  GN: { name: "Guinée", code: "GN", status: "emerging", details: "Membre UA. Applications satellitaires pour les ressources naturelles." },
  GW: { name: "Guinée-Bissau", code: "GW", status: "emerging", details: "Membre UA. Aucun programme spatial actif." },
  KE: { name: "Kenya", code: "KE", status: "advanced", agency: "KSA", satellite: "Taifa-1", programStart: "2017", launches: 2, details: "Kenya Space Agency. Satellite Taifa-1 lancé en 2023. Hub spatial à Kigali." },
  LS: { name: "Lesotho", code: "LS", status: "emerging", details: "Membre UA. Applications de télédétection pour la gestion des ressources." },
  LR: { name: "Liberia", code: "LR", status: "emerging", details: "Membre UA. Aucun programme spatial actif." },
  LY: { name: "Libye", code: "LY", status: "active", programStart: "1998", details: "Centre de Télédétection et de Recherche Spatiale. Ancien programme de satellite." },
  MG: { name: "Madagascar", code: "MG", status: "active", programStart: "2018", details: "Agence Spatiale de Madagascar en création. Projet de satellite de surveillance." },
  MW: { name: "Malawi", code: "MW", status: "emerging", details: "Membre UA. Programme de formation en ingénierie satellitaire." },
  ML: { name: "Mali", code: "ML", status: "emerging", details: "Membre UA. Applications de télédétection pour l'agriculture sahélienne." },
  MR: { name: "Mauritanie", code: "MR", status: "emerging", details: "Membre UA. Utilisation de données satellitaires pour la météo et l'environnement." },
  MU: { name: "Maurice", code: "MU", status: "active", agency: "MRIC", programStart: "2018", details: "Mauritius Research and Innovation Council. Projet de satellite MIR-Sat1." },
  MA: { name: "Maroc", code: "MA", status: "advanced", agency: "CRTS", satellite: "Mohammed VI-B", programStart: "2001", launches: 3, details: "Centre Royal de Télédétection Spatiale. Satellites Mohammed VI A et B d'observation." },
  MZ: { name: "Mozambique", code: "MZ", status: "active", programStart: "2020", details: "Agence Espacial de Moçambique. Projet de satellite d'observation." },
  NA: { name: "Namibie", code: "NA", status: "emerging", details: "Membre UA. Station de suivi satellite à Swakopmund." },
  NE: { name: "Niger", code: "NE", status: "emerging", details: "Membre UA. Applications satellitaires pour la gestion des ressources du Sahel." },
  NG: { name: "Nigeria", code: "NG", status: "advanced", agency: "NASRDA", satellite: "NigeriaSat-2", programStart: "1999", launches: 7, details: "National Space Research and Development Agency. 7 satellites lancés. Leader spatial africain." },
  RW: { name: "Rwanda", code: "RW", status: "advanced", agency: "RSA", satellite: "RWASAT-1", programStart: "2019", launches: 1, details: "Rwanda Space Agency. Satellite RWASAT-1 lancé en 2019. Hub spatial régional." },
  EH: { name: "Sahara Occidental", code: "EH", status: "emerging", details: "Territoire contesté. Aucun programme spatial." },
  ST: { name: "Sao Tomé-et-Principe", code: "ST", status: "emerging", details: "Petit État insulaire. Aucun programme spatial national." },
  SN: { name: "Sénégal", code: "SN", status: "active", agency: "ASN", programStart: "2020", details: "Agence Spatiale Sénégalaise. Projet de satellite SEN-SAT en partenariat avec la France." },
  SC: { name: "Seychelles", code: "SC", status: "emerging", details: "Membre UA. Applications spatiales pour l'observation océanique." },
  SL: { name: "Sierra Leone", code: "SL", status: "emerging", details: "Membre UA. Aucun programme spatial actif." },
  SO: { name: "Somalie", code: "SO", status: "emerging", details: "Membre UA. Reconstruction post-conflit. Aucun programme spatial." },
  ZA: { name: "Afrique du Sud", code: "ZA", status: "advanced", agency: "SANSA", satellite: "SumbandilaSat", programStart: "1995", launches: 12, details: "South African National Space Agency. Plus de 12 satellites. Leader spatial incontesté du continent." },
  SS: { name: "Soudan du Sud", code: "SS", status: "emerging", details: "Plus jeune nation du monde. Aucun programme spatial national." },
  SD: { name: "Soudan", code: "SD", status: "advanced", agency: "SRC", satellite: "SRSS-1", programStart: "2004", launches: 1, details: "Space Research Centre. Satellite d'observation lancé en 2019." },
  SZ: { name: "Eswatini", code: "SZ", status: "emerging", details: "Membre UA. Aucun programme spatial national." },
  TZ: { name: "Tanzanie", code: "TZ", status: "active", programStart: "2018", details: "Tanzania Space Agency en création. Projet de satellite d'éducation." },
  TG: { name: "Togo", code: "TG", status: "emerging", details: "Membre UA. Applications satellitaires pour l'agriculture et la gestion côtière." },
  TN: { name: "Tunisie", code: "TN", status: "advanced", agency: "CNCT", satellite: "Tunisat-1", programStart: "2012", launches: 2, details: "Centre National de la Cartographie et de la Télédétection. 2 satellites lancés." },
  UG: { name: "Ouganda", code: "UG", status: "active", satellite: "PearlAfricaSat-1", programStart: "2022", launches: 1, details: "Uganda Space Agency. PearlAfricaSat-1 lancé en 2022 avec la NASA." },
  ZM: { name: "Zambie", code: "ZM", status: "active", programStart: "2018", details: "Zambia Space Agency. Projet de satellite ZAMSAT d'observation." },
  ZW: { name: "Zimbabwe", code: "ZW", status: "active", satellite: "ZIMSAT-1", programStart: "2022", launches: 1, details: "Zimbabwe National Geospatial and Space Agency. ZIMSAT-1 lancé en 2022." },
};

const STATUS_CONFIG = {
  advanced: { color: "bg-solar", label: "Agence + Satellite", labelEn: "Agency + Satellite", badgeClass: "bg-solar/10 text-solar border-solar/20" },
  satellite: { color: "bg-stellar", label: "Satellite lancé", labelEn: "Satellite launched", badgeClass: "bg-stellar/10 text-stellar border-stellar/20" },
  active: { color: "bg-green-400", label: "Programme actif", labelEn: "Active program", badgeClass: "bg-green-400/10 text-green-400 border-green-400/20" },
  emerging: { color: "bg-muted/40", label: "Émergent", labelEn: "Emerging", badgeClass: "bg-white/[0.04] text-muted/70 border-border/40" },
} as const;

function CountryPage() {
  const { code } = Route.useParams();
  const { t, i18n } = useTranslation();
  const isEn = i18n.resolvedLanguage === "en";
  const { data: baro } = useQuery(barometreQueryOptions());
  const metrics = baro?.metrics ?? [];
  const byKey = Object.fromEntries(metrics.map((m) => [m.key, Number(m.value) || 0]));

  const nation = NATIONS[code.toUpperCase()];
  if (!nation) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <h1 className="mb-4 font-display text-2xl font-bold text-ink">
            {isEn ? "Country not found" : "Pays non trouvé"}
          </h1>
          <Link to="/" className="text-sm text-stellar-dim hover:underline">
            {isEn ? "Back to home" : "Retour à l'accueil"}
          </Link>
        </div>
      </div>
    );
  }

  const cfg = STATUS_CONFIG[nation.status];
  const statusLabel = isEn ? cfg.labelEn : cfg.label;

  return (
    <div className="min-h-screen">
      {/* Back nav */}
      <div className="mx-auto max-w-5xl px-4 pt-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          {isEn ? "Back to home" : "Retour à l'accueil"}
        </Link>
      </div>

      {/* Hero header */}
      <section className="relative overflow-hidden pb-8 pt-6">
        <div className="pointer-events-none absolute inset-0 bg-cosmos" />
        <div className="relative z-10 mx-auto max-w-5xl px-4">
          <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <CountryGlobeHero code={nation.code} size={160} />
            <div>
              <h1 className="font-display text-4xl font-bold text-ink sm:text-5xl">
                {nation.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wider ${cfg.badgeClass}`}>
                  <span className={`size-1.5 rounded-full ${cfg.color}`} />
                  {statusLabel}
                </span>
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted/60">
                  <Globe2 className="size-3.5" />
                  {isEn ? "African Union member" : "Membre de l'Union Africaine"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats cards */}
      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Satellite, value: nation.satellite ? 1 : 0, label: isEn ? "Satellites launched" : "Satellites lancés" },
            { icon: Building2, value: nation.agency ? 1 : 0, label: isEn ? "Space agency" : "Agence spatiale" },
            { icon: Calendar, value: nation.programStart ?? "—", label: isEn ? "Program started" : "Programme depuis" },
            { icon: Rocket, value: nation.launches ?? 0, label: isEn ? "Launches" : "Lancements" },
          ].map((s, i) => (
            <ScrollReveal key={s.label} delay={i * 60}>
              <div className="glass-panel flex flex-col items-center gap-2 rounded-2xl px-5 py-6 text-center transition-all duration-300 hover:border-solar/30">
                <s.icon className="size-5 text-solar" />
                {typeof s.value === "number" ? (
                  <span className="font-display text-3xl font-bold text-ink">
                    <CountUp value={s.value} />
                    <span className="text-xl text-solar-dim">+</span>
                  </span>
                ) : (
                  <span className="font-display text-3xl font-bold text-ink">{s.value}</span>
                )}
                <span className="text-xs font-medium uppercase tracking-wider text-muted">{s.label}</span>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Details */}
      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="glass-panel rounded-2xl p-8">
          <h2 className="font-display mb-6 text-xl font-semibold text-ink">
            {isEn ? "Space overview" : "Aperçu spatial"}
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            {nation.agency && (
              <div className="flex items-center gap-4 rounded-xl border border-border/30 bg-white/[0.02] p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-stellar/10">
                  <Building2 className="size-5 text-stellar-dim" />
                </div>
                <div>
                  <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-muted/50">
                    {isEn ? "Space agency" : "Agence spatiale"}
                  </p>
                  <p className="text-sm font-semibold text-ink/90">{nation.agency}</p>
                </div>
              </div>
            )}

            {nation.satellite && (
              <div className="flex items-center gap-4 rounded-xl border border-border/30 bg-white/[0.02] p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-solar/10">
                  <Satellite className="size-5 text-solar" />
                </div>
                <div>
                  <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-muted/50">
                    {isEn ? "Flagship satellite" : "Satellite principal"}
                  </p>
                  <p className="text-sm font-semibold text-ink/90">{nation.satellite}</p>
                </div>
              </div>
            )}

            {nation.programStart && (
              <div className="flex items-center gap-4 rounded-xl border border-border/30 bg-white/[0.02] p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.04]">
                  <Calendar className="size-5 text-muted/60" />
                </div>
                <div>
                  <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-muted/50">
                    {isEn ? "Program since" : "Programme depuis"}
                  </p>
                  <p className="text-sm font-semibold text-ink/90">{nation.programStart}</p>
                </div>
              </div>
            )}

            {nation.launches !== undefined && (
              <div className="flex items-center gap-4 rounded-xl border border-border/30 bg-white/[0.02] p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-400/10">
                  <Rocket className="size-5 text-green-400" />
                </div>
                <div>
                  <p className="text-[0.6rem] font-semibold uppercase tracking-wider text-muted/50">
                    {isEn ? "Launches" : "Lancements"}
                  </p>
                  <p className="text-sm font-semibold text-ink/90">
                    {nation.launches} {isEn ? "satellite(s) launched" : "satellite(s) lancé(s)"}
                  </p>
                </div>
              </div>
            )}
          </div>

          {nation.details && (
            <div className="mt-5 rounded-xl border border-border/30 bg-white/[0.02] px-5 py-4">
              <p className="text-sm leading-relaxed text-muted/80">{nation.details}</p>
            </div>
          )}
        </div>
      </section>

      {/* Global barometer context */}
      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="glass-panel rounded-2xl p-8">
          <h2 className="font-display mb-6 text-xl font-semibold text-ink">
            {isEn ? "Continental context" : "Contexte continental"}
          </h2>
          <div className="grid gap-5 sm:grid-cols-3">
            <div className="flex flex-col items-center gap-2 rounded-xl border border-border/30 bg-white/[0.02] p-5 text-center">
              <BarChart3 className="size-5 text-stellar-dim" />
              <span className="font-display text-2xl font-bold text-ink">
                <CountUp value={byKey.satellites_active ?? 58} />
              </span>
              <span className="text-[0.6rem] font-bold uppercase tracking-wider text-muted/60">
                {isEn ? "African satellites" : "Satellites africains"}
              </span>
            </div>
            <div className="flex flex-col items-center gap-2 rounded-xl border border-border/30 bg-white/[0.02] p-5 text-center">
              <Users className="size-5 text-solar" />
              <span className="font-display text-2xl font-bold text-ink">
                <CountUp value={byKey.asaf_agencies_count ?? 12} />
              </span>
              <span className="text-[0.6rem] font-bold uppercase tracking-wider text-muted/60">
                {isEn ? "Space agencies" : "Agences spatiales"}
              </span>
            </div>
            <div className="flex flex-col items-center gap-2 rounded-xl border border-border/30 bg-white/[0.02] p-5 text-center">
              <Globe2 className="size-5 text-green-400" />
              <span className="font-display text-2xl font-bold text-ink">
                <CountUp value={byKey.africa_entities_count ?? 89} />
              </span>
              <span className="text-[0.6rem] font-bold uppercase tracking-wider text-muted/60">
                {isEn ? "African entities" : "Entités africaines"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-4">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/directory"
            search={{ country: nation.code } as never}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-solar px-6 font-semibold text-night transition-all duration-300 hover:shadow-[0_0_30px_rgba(232,201,122,0.3)]"
          >
            <ExternalLink className="size-4" />
            {isEn ? "View entities from this country" : "Voir les entités de ce pays"}
            <ArrowRight className="size-4" />
          </Link>
          <Link
            to="/map"
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-border/60 bg-surface/60 px-6 font-semibold text-ink backdrop-blur-md transition-all duration-300 hover:border-solar/30"
          >
            <Globe2 className="size-4" />
            {isEn ? "View on map" : "Voir sur la carte"}
          </Link>
        </div>
      </section>
    </div>
  );
}

export const Route = createFileRoute("/country/$code")({
  component: CountryPage,
});