/**
 * Seed d'enrichissement des programmes — objectives, impacts, analytics, technologies, documents.
 * Idempotent : met à jour les programmes existants par slug.
 *
 *   bun run scripts/seed-programs-detail.ts
 */
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { program } from "../src/db/schema/business";

type Objective   = { label: string; description?: string; icon?: string };
type Impact      = { metric: string; value: string; unit?: string; icon?: string; description?: string };
type Analytic    = { label: string; value: number; max?: number; unit?: string; color?: string };
type Technology  = { name: string; category?: string; description?: string };
type Document    = { title: string; type: string; url: string; date?: string; language?: string };

type ProgramDetail = {
  slug: string;
  objectives:   Objective[];
  impacts:      Impact[];
  analytics:    Analytic[];
  technologies: Technology[];
  documents:    Document[];
};

const DETAILS: ProgramDetail[] = [
  // ── AEOI ────────────────────────────────────────────────────────────────────
  {
    slug: "african-earth-observation-initiative-aeoi",
    objectives: [
      { label: "Coordination continentale", icon: "globe", description: "Fédérer les 55 agences spatiales africaines dans un réseau unifié de partage de données d'observation de la Terre." },
      { label: "Gestion des catastrophes", icon: "alert", description: "Réduire de 40% le délai de réponse aux inondations, sécheresses et feux de brousse grâce aux alertes satellitaires en temps réel." },
      { label: "Sécurité alimentaire", icon: "leaf", description: "Couvrir 60% des zones agricoles africaines avec des services de cartographie des cultures et d'alerte précoce." },
      { label: "Déforestation & eau", icon: "droplets", description: "Surveiller 100% du couvert forestier critique et les grands bassins hydrographiques du continent." },
      { label: "Renforcement des capacités", icon: "users", description: "Former 500 techniciens en traitement de données satellitaires dans 30 pays d'ici 2028." },
    ],
    impacts: [
      { metric: "Pays couverts", value: "55", unit: "nations", icon: "globe", description: "Couverture de l'ensemble des États membres de l'Union Africaine." },
      { metric: "Superficie surveillée", value: "30.4", unit: "M km²", icon: "map", description: "Totalité du continent africain sous surveillance satellitaire continue." },
      { metric: "Agriculteurs bénéficiaires", value: "250", unit: "millions", icon: "sprout", description: "Petits exploitants agricoles bénéficiant des alertes et cartes de précision." },
      { metric: "Réduction délai d'alerte", value: "40", unit: "%", icon: "zap", description: "Amélioration du temps de réponse aux catastrophes naturelles." },
      { metric: "Données partagées/an", value: "850", unit: "TB", icon: "database", description: "Volume annuel de données satellitaires échangées entre les agences membres." },
      { metric: "Économies de coûts", value: "35", unit: "M USD/an", icon: "trending-down", description: "Réduction des coûts d'acquisition de données grâce à la mutualisation." },
    ],
    analytics: [
      { label: "Avancement global", value: 32, max: 100, unit: "%", color: "emerald" },
      { label: "Pays connectés", value: 18, max: 55, unit: "/ 55", color: "blue" },
      { label: "Budget consommé", value: 38, max: 120, unit: "M USD", color: "amber" },
      { label: "Ingénieurs formés", value: 45, max: 500, unit: "/ 500", color: "violet" },
      { label: "Stations sol opérationnelles", value: 3, max: 12, unit: "/ 12", color: "teal" },
    ],
    technologies: [
      { name: "Sentinel-1/2 (SAR + Optique)", category: "Satellites", description: "Constellation ESA pour imagerie radar et multispectrale toutes météos." },
      { name: "SPOT 6/7 & Pléiades", category: "Satellites", description: "Satellites CNES haute résolution (1,5 m) pour cartographie détaillée." },
      { name: "Landsat 8/9 (NASA/USGS)", category: "Satellites", description: "Archives multi-décennales pour analyse des changements à long terme." },
      { name: "Google Earth Engine", category: "Plateforme cloud", description: "Traitement à grande échelle des séries temporelles satellitaires." },
      { name: "QGIS / GDAL", category: "Logiciel SIG", description: "Outils open-source pour l'analyse géospatiale au niveau des agences nationales." },
      { name: "API REST GeoJSON", category: "Infrastructure", description: "Interface standardisée pour l'échange de données entre agences membres." },
      { name: "Centre de données Addis-Abeba", category: "Infrastructure", description: "Hub continental avec 5 PB de capacité de stockage et redondance régionale." },
    ],
    documents: [
      { title: "Protocole d'accord continental AEOI", type: "Accord", url: "https://africaspace.africa/docs/aeoi-mou-2024.pdf", date: "2024-07-01", language: "FR/EN/AR" },
      { title: "Plan stratégique AEOI 2025–2030", type: "Rapport", url: "https://africaspace.africa/docs/aeoi-strategic-plan.pdf", date: "2025-01-15", language: "FR/EN" },
      { title: "Rapport de lancement phase pilote", type: "Rapport", url: "https://africaspace.africa/docs/aeoi-pilot-report.pdf", date: "2025-03-01", language: "EN" },
      { title: "Communiqué de presse AfSA — AEOI", type: "Communiqué", url: "https://africaspace.africa/docs/aeoi-press-release.pdf", date: "2025-01-15", language: "FR/EN/AR/SW" },
    ],
  },

  // ── NigeriaSat-4 ─────────────────────────────────────────────────────────────
  {
    slug: "nigeriasat-4",
    objectives: [
      { label: "Souveraineté satellitaire", icon: "satellite", description: "Doter le Nigeria d'un satellite national de haute résolution (2,5 m) opéré depuis le centre NASRDA à Abuja." },
      { label: "Surveillance agricole Sahel", icon: "leaf", description: "Cartographier 80% des terres agricoles nigérianes et des zones sahéliennes voisines pour la sécurité alimentaire." },
      { label: "Gestion des ressources en eau", icon: "droplets", description: "Surveiller le bassin du Niger, le lac Tchad et les nappes phréatiques transfrontalières." },
      { label: "Suivi de l'urbanisation", icon: "building", description: "Cartographier l'expansion urbaine des 10 plus grandes villes nigérianes avec une mise à jour trimestrielle." },
      { label: "Aide humanitaire", icon: "heart", description: "Fournir des images d'urgence en moins de 6h lors de crises sécuritaires ou de catastrophes naturelles." },
    ],
    impacts: [
      { metric: "Résolution spatiale", value: "2.5", unit: "m", icon: "crosshair", description: "Résolution panchromatique — la meilleure jamais atteinte par un satellite nigérian." },
      { metric: "Surface couverte/jour", value: "1.2", unit: "M km²", icon: "map", description: "Capacité de couverture quotidienne en mode grande fauchée." },
      { metric: "Agriculteurs bénéficiaires", value: "35", unit: "millions", icon: "sprout" },
      { metric: "Durée de vie prévue", value: "5", unit: "ans", icon: "clock" },
      { metric: "Temps de revisite", value: "2–3", unit: "jours", icon: "refresh-cw", description: "Fréquence de revisite sur un point donné du territoire nigérian." },
      { metric: "Pays desservis", value: "7", unit: "pays", icon: "globe", description: "Nigeria + 6 pays sahéliens voisins couverts par la fauchée." },
    ],
    analytics: [
      { label: "Conception (PDR/CDR)", value: 0, max: 100, unit: "%", color: "stellar" },
      { label: "Budget engagé", value: 12, max: 55, unit: "M USD", color: "amber" },
      { label: "Mois avant lancement", value: 0, max: 24, unit: "mois", color: "blue" },
    ],
    technologies: [
      { name: "Caméra multispectrale 2,5 m", category: "Capteur optique", description: "4 bandes spectrales (B, G, R, PIR) + panchromatique — fabriquée par SSTL Surrey." },
      { name: "Bus SSTL-150", category: "Plateforme satellite", description: "Plateforme éprouvée de 150 kg en orbite basse (LEO, ~600 km)." },
      { name: "Système de contrôle ADCS", category: "Attitude & Contrôle", description: "Précision de pointage < 0,01° pour imagerie haute résolution." },
      { name: "Liaison X-band 300 Mbps", category: "Télécommunications", description: "Téléchargement vers la station sol d'Abuja en bande X haute débit." },
      { name: "Station sol Abuja (NASRDA)", category: "Infrastructure sol", description: "Station de contrôle et de réception dédiée, mise à niveau pour NigeriaSat-4." },
      { name: "Propulsion électrique (ion)", category: "Propulsion", description: "Maintien à poste et désorbitation en fin de vie." },
    ],
    documents: [
      { title: "Contrat NASRDA–SSTL NigeriaSat-4", type: "Accord", url: "https://africaspace.africa/docs/nigeriasat4-contract.pdf", date: "2025-11-01", language: "EN" },
      { title: "Fiche technique NigeriaSat-4", type: "Fiche technique", url: "https://africaspace.africa/docs/nigeriasat4-datasheet.pdf", date: "2025-12-01", language: "EN" },
      { title: "Étude d'impact environnemental", type: "Rapport", url: "https://africaspace.africa/docs/nigeriasat4-eia.pdf", date: "2026-01-15", language: "EN" },
    ],
  },

  // ── Alsat-2 ──────────────────────────────────────────────────────────────────
  {
    slug: "alsat-2-water-resources-monitoring-mission",
    objectives: [
      { label: "Surveillance des nappes phréatiques", icon: "droplets", description: "Cartographier trimestriellement les nappes phréatiques sahariennes et sub-sahariennes grâce au SAR en bande L." },
      { label: "Agriculture irriguée", icon: "leaf", description: "Couvrir 90% des périmètres irrigués du Maghreb et du Sahel pour optimiser la gestion de l'eau agricole." },
      { label: "Dynamique des oueds", icon: "waves", description: "Suivre en temps réel les crues soudaines et l'évolution des cours d'eau saisonniers dans les zones arides." },
      { label: "Coopération régionale", icon: "handshake", description: "Partager les données avec 8 pays du Maghreb et du Sahel pour une gestion transfrontalière des bassins versants." },
      { label: "Alerte précoce sécheresse", icon: "alert", description: "Déclencher des alertes agricoles 3 semaines avant les épisodes de sécheresse détectés par radar." },
    ],
    impacts: [
      { metric: "Surface surveillée", value: "8.5", unit: "M km²", icon: "map", description: "Maghreb + Sahel occidental, zones arides et semi-arides." },
      { metric: "Résolution SAR", value: "3", unit: "m", icon: "crosshair" },
      { metric: "Pays bénéficiaires", value: "8", unit: "pays", icon: "globe" },
      { metric: "Agriculteurs ciblés", value: "12", unit: "millions", icon: "sprout" },
      { metric: "Disponibilité données", value: "24/7", unit: "", icon: "clock", description: "Acquisition jour et nuit, toutes conditions météo grâce au radar SAR." },
      { metric: "Révision du stock d'eau", value: "±5", unit: "cm précision", icon: "ruler", description: "Précision de mesure du niveau des nappes phréatiques." },
    ],
    analytics: [
      { label: "Phase de développement", value: 65, max: 100, unit: "%", color: "teal" },
      { label: "Budget consommé", value: 28, max: 90, unit: "M USD", color: "amber" },
      { label: "Stations sol actives", value: 1, max: 4, unit: "/ 4", color: "blue" },
    ],
    technologies: [
      { name: "Radar SAR bande C (Sentinel-1 compatible)", category: "Capteur radar", description: "Imagerie radar synthétique en bande C, pénètre les nuages et la végétation." },
      { name: "InSAR (Interférométrie SAR)", category: "Technique de traitement", description: "Mesure des déformations de surface et variations du niveau d'eau au cm près." },
      { name: "Bus Airbus AstroBus-S", category: "Plateforme satellite", description: "Plateforme légère 300 kg en orbite solaire synchrone (SSO, ~520 km)." },
      { name: "Antenne SAR déployable 5 m", category: "Antenne", description: "Grand réflecteur déployable en orbite pour fauchée de 80 km de large." },
      { name: "Station sol Arzew (ASAL)", category: "Infrastructure sol", description: "Complexe de contrôle et de réception des données radar à Arzew, Algérie." },
      { name: "Logiciel SNAP (ESA)", category: "Traitement données", description: "Plateforme open-source ESA pour le traitement des données SAR Sentinel/Alsat." },
    ],
    documents: [
      { title: "Accord cadre ASAL–Airbus D&S", type: "Accord", url: "https://africaspace.africa/docs/alsat2-airbus-agreement.pdf", date: "2025-10-01", language: "FR/EN/AR" },
      { title: "Cahier des charges scientifiques Alsat-2 Water", type: "Rapport", url: "https://africaspace.africa/docs/alsat2-science-requirements.pdf", date: "2025-10-15", language: "FR/AR" },
      { title: "Communiqué de lancement de mission", type: "Communiqué", url: "https://africaspace.africa/docs/alsat2-water-press.pdf", date: "2026-04-01", language: "FR/AR/EN" },
    ],
  },
];

async function main() {
  console.log("\n🔬 Seed enrichissement détail programmes\n");

  let updated = 0;
  let notFound = 0;

  for (const detail of DETAILS) {
    const [row] = await db
      .select({ id: program.id, title: program.title })
      .from(program)
      .where(eq(program.slug, detail.slug))
      .limit(1);

    if (!row) {
      notFound++;
      console.log(`  ✗ Programme slug="${detail.slug}" introuvable`);
      continue;
    }

    await db.update(program).set({
      objectives:   detail.objectives   as any,
      impacts:      detail.impacts      as any,
      analytics:    detail.analytics    as any,
      technologies: detail.technologies as any,
      documents:    detail.documents    as any,
      updatedAt:    new Date(),
    }).where(eq(program.id, row.id));

    updated++;
    console.log(`  [✓] ${row.title}`);
    console.log(`       ${detail.objectives.length} objectifs · ${detail.impacts.length} impacts · ${detail.analytics.length} analytics · ${detail.technologies.length} technos · ${detail.documents.length} docs`);
  }

  console.log(`\n── Récapitulatif ──`);
  console.log(`  Mis à jour    : ${updated}`);
  console.log(`  Introuvables  : ${notFound}\n`);

  await pool.end();
}

main().catch(async (err) => {
  console.error("❌ Seed échoué :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
