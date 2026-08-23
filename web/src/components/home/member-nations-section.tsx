import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Satellite,
  Globe2,
  Rocket,
  Shield,
  Eye,
} from "lucide-react";
import { ScrollReveal } from "~/components/ui/scroll-reveal";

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

const NATIONS: NationDetail[] = [
  { name: "Algérie", code: "DZ", status: "advanced", agency: "ASAL", satellite: "AlSat-1B", programStart: "2002", launches: 6, details: "Agence Spatiale Algérienne. 6 satellites lancés, programme national actif." },
  { name: "Angola", code: "AO", status: "advanced", agency: "GGPEN", satellite: "AngoSat-2", programStart: "2017", launches: 2, details: "Gabinete de Gestão do Programa Espacial Nacional. 2 satellites de télécoms." },
  { name: "Bénin", code: "BJ", status: "active", programStart: "2020", details: "Centre Spatial du Bénin en développement. Partenariat avec l'Inde pour satellite." },
  { name: "Botswana", code: "BW", status: "emerging", details: "Politique spatiale nationale en développement. Membre de l'Union Africaine des Télécommunications spatiales." },
  { name: "Burkina Faso", code: "BF", status: "emerging", details: "Programme spatial naissant. Observatoire d'astronomie de Ouagadougou." },
  { name: "Burundi", code: "BI", status: "emerging", details: "Membre de l'Union Africaine. Intérêt croissant pour les applications satellitaires." },
  { name: "Cameroun", code: "CM", status: "active", programStart: "2018", details: "Conseil National de la Télédétection. Projet de satellite CamSat." },
  { name: "Cap-Vert", code: "CV", status: "emerging", details: "Partenariat avec le Portugal pour l'observation côtière par satellite." },
  { name: "République Centrafricaine", code: "CF", status: "emerging", details: "Membre de l'UA. Aucun programme spatial national déclaré." },
  { name: "Tchad", code: "TD", status: "emerging", details: "Utilisation de données satellitaires pour la gestion des ressources en eau." },
  { name: "Comores", code: "KM", status: "emerging", details: "Petit État insulaire. Intérêt pour l'observation spatiale climatique." },
  { name: "Congo", code: "CG", status: "active", programStart: "1965", details: "Pionnier africain. Premier satellite congolais en 1965 avec l'URSS." },
  { name: "République Démocratique du Congo", code: "CD", status: "active", programStart: "2015", details: "Agence Congolaise de l'Espace (ACE). Projet de satellite RDC-Sat." },
  { name: "Côte d'Ivoire", code: "CI", status: "active", agency: "ASCI", programStart: "2019", details: "Agence Spatiale de Côte d'Ivoire. Hôte de l'Africa Space Expo 2026." },
  { name: "Djibouti", code: "DJ", status: "emerging", details: "Station de suivi satellite. Projet de centre spatial en partenariat avec la Chine." },
  { name: "Égypte", code: "EG", status: "advanced", agency: "EGSA", satellite: "EgyptSat-2", programStart: "1998", launches: 9, details: "Agence Spatiale Égyptienne. Plus ancien programme spatial africain. 9 satellites lancés." },
  { name: "Guinée Équatoriale", code: "GQ", status: "emerging", details: "Membre UA. Aucun programme spatial national connu." },
  { name: "Érythrée", code: "ER", status: "emerging", details: "Membre UA. Développement des télécommunications spatiales." },
  { name: "Éthiopie", code: "ET", status: "advanced", agency: "ESSIA", satellite: "ETRSS-1", programStart: "2016", launches: 1, details: "Ethiopian Space Science and Technology Institute. Satellite d'observation lancé en 2019." },
  { name: "Gabon", code: "GA", status: "emerging", details: "Agence Gabonaise d'Études et d'Observations Spatiales (AGEOS). Station de réception satellite." },
  { name: "Gambie", code: "GM", status: "emerging", details: "Membre UA. Utilisation de données satellitaires pour l'agriculture." },
  { name: "Ghana", code: "GH", status: "advanced", agency: "GHSDA", satellite: "GhanaSat-1", programStart: "2017", launches: 1, details: "Ghana Space Science and Technology Institute. Premier satellite GhanaSat-1 lancé en 2017." },
  { name: "Guinée", code: "GN", status: "emerging", details: "Membre UA. Applications satellitaires pour les ressources naturelles." },
  { name: "Guinée-Bissau", code: "GW", status: "emerging", details: "Membre UA. Aucun programme spatial actif." },
  { name: "Kenya", code: "KE", status: "advanced", agency: "KSA", satellite: "Taifa-1", programStart: "2017", launches: 2, details: "Kenya Space Agency. Satellite Taifa-1 lancé en 2023. Hub spatial à Kigali." },
  { name: "Lesotho", code: "LS", status: "emerging", details: "Membre UA. Applications de télédétection pour la gestion des ressources." },
  { name: "Liberia", code: "LR", status: "emerging", details: "Membre UA. Aucun programme spatial actif." },
  { name: "Libye", code: "LY", status: "active", programStart: "1998", details: "Centre de Télédétection et de Recherche Spatiale. Ancien programme de satellite." },
  { name: "Madagascar", code: "MG", status: "active", programStart: "2018", details: "Agence Spatiale de Madagascar en création. Projet de satellite de surveillance." },
  { name: "Malawi", code: "MW", status: "emerging", details: "Membre UA. Programme de formation en ingénierie satellitaire." },
  { name: "Mali", code: "ML", status: "emerging", details: "Membre UA. Applications de télédétection pour l'agriculture sahélienne." },
  { name: "Mauritanie", code: "MR", status: "emerging", details: "Membre UA. Utilisation de données satellitaires pour la météo et l'environnement." },
  { name: "Maurice", code: "MU", status: "active", agency: "MRIC", programStart: "2018", details: "Mauritius Research and Innovation Council. Projet de satellite MIR-Sat1." },
  { name: "Maroc", code: "MA", status: "advanced", agency: "CRTS", satellite: "Mohammed VI-B", programStart: "2001", launches: 3, details: "Centre Royal de Télédétection Spatiale. Satellites Mohammed VI A et B d'observation." },
  { name: "Mozambique", code: "MZ", status: "active", programStart: "2020", details: "Agence Espacial de Moçambique. Projet de satellite d'observation." },
  { name: "Namibie", code: "NA", status: "emerging", details: "Membre UA. Station de suivi satellite à Swakopmund." },
  { name: "Niger", code: "NE", status: "emerging", details: "Membre UA. Applications satellitaires pour la gestion des ressources du Sahel." },
  { name: "Nigeria", code: "NG", status: "advanced", agency: "NASRDA", satellite: "NigeriaSat-2", programStart: "1999", launches: 7, details: "National Space Research and Development Agency. 7 satellites lancés. Leader spatial africain." },
  { name: "Rwanda", code: "RW", status: "advanced", agency: "RSA", satellite: "RWASAT-1", programStart: "2019", launches: 1, details: "Rwanda Space Agency. Satellite RWASAT-1 lancé en 2019. Hub spatial régional." },
  { name: "Sahara Occidental", code: "EH", status: "emerging", details: "Territoire contesté. Aucun programme spatial." },
  { name: "Sao Tomé-et-Principe", code: "ST", status: "emerging", details: "Petit État insulaire. Aucun programme spatial national." },
  { name: "Sénégal", code: "SN", status: "active", agency: "ASN", programStart: "2020", details: "Agence Spatiale Sénégalaise. Projet de satellite SEN-SAT en partenariat avec la France." },
  { name: "Seychelles", code: "SC", status: "emerging", details: "Membre UA. Applications spatiales pour l'observation océanique." },
  { name: "Sierra Leone", code: "SL", status: "emerging", details: "Membre UA. Aucun programme spatial actif." },
  { name: "Somalie", code: "SO", status: "emerging", details: "Membre UA. Reconstruction post-conflit. Aucun programme spatial." },
  { name: "Afrique du Sud", code: "ZA", status: "advanced", agency: "SANSA", satellite: "SumbandilaSat", programStart: "1995", launches: 12, details: "South African National Space Agency. Plus de 12 satellites. Leader spatial incontesté du continent." },
  { name: "Soudan du Sud", code: "SS", status: "emerging", details: "Plus jeune nation du monde. Aucun programme spatial national." },
  { name: "Soudan", code: "SD", status: "advanced", agency: "SRC", satellite: "SRSS-1", programStart: "2004", launches: 1, details: "Space Research Centre. Satellite d'observation lancé en 2019." },
  { name: "Eswatini", code: "SZ", status: "emerging", details: "Membre UA. Aucun programme spatial national." },
  { name: "Tanzanie", code: "TZ", status: "active", programStart: "2018", details: "Tanzania Space Agency en création. Projet de satellite d'éducation." },
  { name: "Togo", code: "TG", status: "emerging", details: "Membre UA. Applications satellitaires pour l'agriculture et la gestion côtière." },
  { name: "Tunisie", code: "TN", status: "advanced", agency: "CNCT", satellite: "Tunisat-1", programStart: "2012", launches: 2, details: "Centre National de la Cartographie et de la Télédétection. 2 satellites lancés." },
  { name: "Ouganda", code: "UG", status: "active", satellite: "PearlAfricaSat-1", programStart: "2022", launches: 1, details: "Uganda Space Agency. PearlAfricaSat-1 lancé en 2022 avec la NASA." },
  { name: "Zambie", code: "ZM", status: "active", programStart: "2018", details: "Zambia Space Agency. Projet de satellite ZAMSAT d'observation." },
  { name: "Zimbabwe", code: "ZW", status: "active", satellite: "ZIMSAT-1", programStart: "2022", launches: 1, details: "Zimbabwe National Geospatial and Space Agency. ZIMSAT-1 lancé en 2022." },
];

const STATUS_CONFIG = {
  advanced: {
    color: "bg-solar",
    label: "Agence + Satellite",
    labelEn: "Agency + Satellite",
    badgeClass: "bg-solar/10 text-solar border-solar/20",
    ring: "ring-solar/30",
    glow: "shadow-[0_0_24px_rgba(232,201,122,0.15)]",
  },
  satellite: {
    color: "bg-stellar",
    label: "Satellite lancé",
    labelEn: "Satellite launched",
    badgeClass: "bg-stellar/10 text-stellar border-stellar/20",
    ring: "ring-stellar/30",
    glow: "shadow-[0_0_24px_rgba(79,124,255,0.15)]",
  },
  active: {
    color: "bg-green-400",
    label: "Programme actif",
    labelEn: "Active program",
    badgeClass: "bg-green-400/10 text-green-400 border-green-400/20",
    ring: "ring-green-400/30",
    glow: "shadow-[0_0_24px_rgba(74,222,128,0.15)]",
  },
  emerging: {
    color: "bg-muted/40",
    label: "Émergent",
    labelEn: "Emerging",
    badgeClass: "bg-white/[0.04] text-muted/70 border-border/40",
    ring: "ring-border/30",
    glow: "",
  },
} as const;

const STATUS_ORDER = { advanced: 0, satellite: 1, active: 2, emerging: 3 };

const SORTED = [...NATIONS].sort(
  (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status],
);



// ── Main section ──────────────────────────────────────────────────────────────

export function MemberNationsSection() {
  const { t, i18n } = useTranslation();
  const isEn = i18n.resolvedLanguage === "en";

  const stats = [
    { icon: Shield, value: "55", label: isEn ? "Member states" : "États membres" },
    {
      icon: Rocket,
      value: NATIONS.filter((n) => n.status === "advanced").length.toString(),
      label: isEn ? "Have a space agency" : "Ont une agence spatiale",
    },
    {
      icon: Satellite,
      value: NATIONS.filter((n) => n.satellite).length.toString(),
      label: isEn ? "Have launched a satellite" : "Ont lancé un satellite",
    },
    {
      icon: Globe2,
      value: NATIONS.filter((n) => n.status !== "emerging").length.toString(),
      label: isEn ? "Have a space program" : "Ont un programme spatial",
    },
  ];

  return (
    <section className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:py-28">
      <ScrollReveal>
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stellar-dim">
          {t("home.nations_label")}
        </p>
        <h2 className="font-display mx-auto mb-4 max-w-xl text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("home.nations_title")}
        </h2>
        <p className="mx-auto mb-14 max-w-2xl text-center text-base text-muted">
          {t("home.nations_subtitle")}
        </p>
      </ScrollReveal>

      {/* Stats row */}
      <div className="mb-14 grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <ScrollReveal key={s.label} delay={i * 60}>
              <div className="glass-panel flex flex-col items-center gap-2 rounded-2xl px-5 py-6 text-center transition-all duration-300 hover:border-solar/30">
                <Icon className="size-5 text-solar" />
                <span className="font-display text-3xl font-bold text-ink">{s.value}</span>
                <span className="text-xs font-medium uppercase tracking-wider text-muted">
                  {s.label}
                </span>
              </div>
            </ScrollReveal>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mb-8 flex flex-wrap items-center justify-center gap-5">
        {(
          Object.entries(STATUS_CONFIG) as [
            string,
            (typeof STATUS_CONFIG)[keyof typeof STATUS_CONFIG],
          ][]
        ).map(([key, cfg]) => (
          <div key={key} className="flex items-center gap-2">
            <div className={`size-2.5 rounded-full ${cfg.color}`} />
            <span className="text-[0.6rem] font-bold uppercase tracking-wider text-muted/60">
              {cfg.label}
            </span>
          </div>
        ))}
      </div>

      {/* Nations grid — each card links to country detail page */}
      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {SORTED.map((nation, i) => {
          const cfg = STATUS_CONFIG[nation.status];
          return (
            <ScrollReveal key={nation.code} delay={(i % 10) * 30}>
              <Link
                to="/country/$code"
                params={{ code: nation.code.toLowerCase() }}
                className="group glass-panel relative flex w-full overflow-hidden rounded-xl transition-all duration-300 hover:border-solar/25 hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-solar/50"
              >
                <div className="flex w-full items-center gap-3 px-4 py-3">
                  <span className="shrink-0 text-xl leading-none">{flag(nation.code)}</span>
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink/90 transition-colors group-hover:text-ink">
                      {nation.name}
                    </span>
                    <span
                      className={`text-[0.55rem] font-bold uppercase tracking-wider ${
                        nation.status === "advanced"
                          ? "text-solar"
                          : nation.status === "satellite"
                            ? "text-stellar-dim"
                            : nation.status === "active"
                              ? "text-green-400"
                              : "text-muted/50"
                      }`}
                    >
                      {isEn ? cfg.labelEn : cfg.label}
                    </span>
                  </div>
                  {/* eye icon */}
                  <Eye className="size-3.5 shrink-0 text-muted/40 transition-colors group-hover:text-solar-dim" />
                </div>
              </Link>
            </ScrollReveal>
          );
        })}
      </div>

      <ScrollReveal delay={200}>
        <div className="mt-10 text-center">
          <Link
            to="/map"
            className="btn-primary magnetic-cta inline-flex h-12 items-center gap-2 rounded-xl border border-stellar/30 bg-stellar/10 px-6 font-semibold text-stellar-dim backdrop-blur-sm transition-all duration-300 hover:bg-stellar/20 hover:shadow-[0_0_24px_rgba(79,124,255,0.15)]"
          >
            {t("home.nations_cta")}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </ScrollReveal>
    </section>
  );
}
