/**
 * Seed de programmes spatiaux réalistes pour les entités existantes (F-PRG).
 *
 * Idempotent : vérifie l'existence par titre + entityId avant insertion.
 * Les slugs sont dérivés du titre et garantis uniques.
 * Inclut partenaires (program_partner) et jalons (program_milestone).
 *
 *   bun run seed:programs
 */
import { and, eq, sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { entity, program, programPartner, programMilestone } from "../src/db/schema/business";
import { programDomain, programStatus } from "../src/db/schema/enums";
import { newId } from "../src/lib/ids";
import { slugify } from "../src/lib/slug";

type ProgramData = {
  entitySlug: string;
  title: string;
  domain: (typeof programDomain.enumValues)[number];
  status: (typeof programStatus.enumValues)[number];
  summary: string;
  content?: string;
  imageUrl?: string;
  startDate?: string;
  endDate?: string;
  budget?: string;
  countries?: string[];
  featured?: boolean;
  daysAgo: number;
};

type PartnerData = {
  programTitle: string;
  name: string;
  acronym?: string;
  type: string;
  country?: string;
  websiteUrl?: string;
  sortOrder?: number;
};

type MilestoneData = {
  programTitle: string;
  title: string;
  description?: string;
  date: string;
  achieved: boolean;
  icon: string;
  sortOrder: number;
};

const PROGRAMS: ProgramData[] = [
  {
    entitySlug: "afsa",
    title: "African Earth Observation Initiative (AEOI)",
    domain: "earth_observation",
    status: "active",
    featured: true,
    countries: ["DZ","AO","BJ","BW","BF","BI","CM","CV","CF","TD","KM","CG","CD","CI","DJ","EG","GQ","ER","SZ","ET","GA","GM","GH","GN","GW","KE","LS","LR","LY","MG","MW","ML","MR","MU","MA","MZ","NA","NE","NG","RW","ST","SN","SL","SO","ZA","SS","SD","TZ","TG","TN","UG","ZM","ZW"],
    summary:
      "Programme continental de coordination des capacités d'observation de la Terre, partage de données satellitaires en temps réel pour la gestion des catastrophes, l'agriculture de précision et le suivi de la déforestation.",
    content: `L'AEOI est le programme phare de l'AfSA. Il fédère les 55 agences nationales africaines pour créer un système intégré de surveillance environnementale du continent.

Axes prioritaires :
- Gestion des catastrophes naturelles (inondations, sécheresses, feux de brousse)
- Agriculture de précision et sécurité alimentaire
- Suivi de la déforestation et des ressources en eau
- Cartographie de l'urbanisation rapide

Budget initial : 120 MUSD sur 5 ans.
Partenaires : Banque Africaine de Développement, ESA, CNES, NASA, JAXA.`,
    imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200",
    startDate: "2025-01-01",
    endDate: "2030-01-01",
    budget: "120 MUSD",
    daysAgo: 90,
  },
  {
    entitySlug: "afsa",
    title: "African Space Engineers Training Program",
    domain: "education",
    status: "active",
    countries: ["ZA","NG","MA","ET","KE","EG","SN","CI","GH","TZ"],
    summary:
      "Formation de 100 jeunes ingénieurs spatiaux africains d'ici 2028, avec bourses, masters et stages dans les agences partenaires.",
    content: `Programme de renforcement des capacités humaines pour l'écosystème spatial africain.

- 100 ingénieurs formés d'ici 2028
- Masters en partenariat avec UM6P, SANSA, NASRDA
- Stages opérationnels dans les agences spatiales
- Réseau alumni pan-africain`,
    startDate: "2025-06-01",
    endDate: "2028-12-31",
    budget: "25 MUSD",
    daysAgo: 60,
  },
  {
    entitySlug: "nasrda",
    title: "NigeriaSat-4",
    domain: "earth_observation",
    status: "active",
    countries: ["NG","BJ","GH","CM","NE","TD","BF"],
    summary:
      "Satellite d'observation de la Terre à haute résolution (2,5 m) pour la surveillance agricole, la gestion des ressources en eau et l'aide humanitaire.",
    content: `Développé avec Surrey Satellite Technology Ltd (SSTL).

Capacités principales :
- Caméra multispectrale 2,5 m
- Surveillance agricole Sahel
- Gestion des ressources en eau
- Suivi de l'urbanisation`,
    imageUrl: "https://images.unsplash.com/photo-1517976487492-5750f3195933?w=1200",
    startDate: "2026-03-01",
    endDate: "2031-03-01",
    budget: "55 MUSD",
    daysAgo: 30,
  },
  {
    entitySlug: "nasrda",
    title: "Nigeria Satellite Communications Constellation",
    domain: "telecom",
    status: "planned",
    countries: ["NG"],
    summary:
      "Constellation de satellites de télécommunications pour la connectivité rurale et le backhaul mobile au Nigeria.",
    content: `Projet de constellation nationale pour réduire la fracture numérique.

Objectifs :
- 5 000 villages ruraux connectés
- Backhaul pour opérateurs télécoms
- Services gouvernementaux sécurisés`,
    startDate: "2027-01-01",
    endDate: "2032-12-31",
    budget: "210 MUSD",
    daysAgo: 15,
  },
  {
    entitySlug: "ksa",
    title: "Taifa Earth Observation & Agricultural Intelligence Program",
    domain: "earth_observation",
    status: "active",
    countries: ["KE","TZ","UG","RW","ET","SD"],
    summary:
      "Programme intégré d'observation de la Terre et d'agriculture de précision basé sur les données de Taifa-1 et Taifa-2.",
    content: `Exploitation des données Taifa pour les petits exploitants agricoles.

Services déployés :
- Cartographie des sols
- Suivi hydrique
- Alertes précoces cultures`,
    startDate: "2025-01-01",
    endDate: "2029-12-31",
    budget: "18 MUSD",
    daysAgo: 45,
  },
  {
    entitySlug: "ksa",
    title: "Kenya Space Law & Regulatory Framework Initiative",
    domain: "education",
    status: "planned",
    countries: ["KE"],
    summary:
      "Élaboration et adoption d'un cadre législatif national régissant les activités spatiales au Kenya.",
    content: `Objectifs :
- Loi spatiale nationale adoptée
- Autorité de régulation spatiale créée
- Harmonisation avec le droit international`,
    startDate: "2026-06-01",
    endDate: "2028-06-01",
    budget: "2.5 MUSD",
    daysAgo: 20,
  },
  {
    entitySlug: "sansa",
    title: "African Space Engineers Programme",
    domain: "education",
    status: "active",
    countries: ["ZA","NG","MA","KE","ET","GH","SN","TZ"],
    summary:
      "Bourses et formation pour 100 jeunes ingénieurs spatiaux africains d'ici 2028, avec stages pratiques et mentorat international.",
    content: `Partenaires : UM6P, KSA, NASRDA, ESA.

Parcours :
- Master ingénierie spatiale
- Stages SANSA Hermanus / Hartebeesthoek
- Mentorat industriel`,
    startDate: "2025-09-01",
    endDate: "2028-12-31",
    budget: "25 M ZAR",
    daysAgo: 70,
  },
  {
    entitySlug: "sansa",
    title: "Sumbandila-2 Satellite Development",
    domain: "earth_observation",
    status: "planned",
    countries: ["ZA"],
    summary:
      "Deuxième génération du satellite sud-africain Sumbandila, avec capacités améliorées d'imagerie et de communication.",
    content: `Successeur de Sumbandila-1.

Améliorations :
- Résolution 1,5 m
- Bandes spectrales étendues
- Durée de vie 7 ans`,
    imageUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1200",
    startDate: "2027-01-01",
    endDate: "2030-12-31",
    budget: "180 M ZAR",
    daysAgo: 25,
  },
  {
    entitySlug: "asal",
    title: "Alsat-2 Water Resources Monitoring Mission",
    domain: "earth_observation",
    status: "active",
    countries: ["DZ","TN","MA","LY","MR","ML","NE","TD"],
    summary:
      "Mission satellitaire dédiée à la surveillance des ressources hydriques dans les zones arides et semi-arides du Maghreb et du Sahel.",
    content: `Radar SAR jour et nuit, à travers les nuages.

Applications :
- Nappe phréatique
- Humidité des sols agricoles
- Dynamique des oueds`,
    startDate: "2026-04-01",
    endDate: "2031-04-01",
    budget: "90 M USD",
    daysAgo: 35,
  },
  {
    entitySlug: "asal",
    title: "Algeria-Nigeria Satellite Data Cooperation Program",
    domain: "telecom",
    status: "active",
    countries: ["DZ","NG"],
    summary:
      "Accord de coopération technique pour le partage en temps réel de données satellitaires et la formation conjointe d'ingénieurs.",
    content: `Partenaires : ASAL + NASRDA.

Axes :
- Partage données satellitaires
- Formation techniciens/ingénieurs
- Harmonisation standards géospatiaux`,
    startDate: "2025-09-01",
    endDate: "2028-09-01",
    budget: "12 M USD",
    daysAgo: 55,
  },
  {
    entitySlug: "dragonfly",
    title: "Electric Propulsion Thrusters for LEO Constellations",
    domain: "research",
    status: "active",
    countries: ["ZA"],
    summary:
      "Développement et livraison de propulsionneurs électriques compacts pour constellations de satellites en orbite basse.",
    content: `Première livraison : 24 unités à un opérateur européen.

Caractéristiques :
- Poussée 10 mN
- Efficacité énergétique optimisée
- Compatible CubeSats et mini-satellites`,
    imageUrl: "https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?w=1200",
    startDate: "2025-01-01",
    endDate: "2027-12-31",
    budget: "35 M ZAR",
    daysAgo: 40,
  },
  {
    entitySlug: "dragonfly",
    title: "African Space Components Industry Development Program",
    domain: "research",
    status: "planned",
    countries: ["ZA","NG","KE","MA","EG"],
    summary:
      "Programme de développement de l'industrie africaine de composants spatiaux, avec création d'une usine de propulsion au Cap.",
    content: `Objectifs :
- Usine de propulsion électrique au Cap
- Certification spatiale régionale
- Export vers marché NewSpace mondial`,
    startDate: "2027-01-01",
    endDate: "2032-12-31",
    budget: "150 M ZAR",
    daysAgo: 10,
  },
  {
    entitySlug: "um6p",
    title: "Master en Sciences et Ingénierie Spatiales",
    domain: "education",
    status: "active",
    countries: ["MA","DZ","TN","SN","CI","CM","MR"],
    summary:
      "Premier master en ingénierie spatiale du Maghreb, dispensé à l'UM6P en partenariat avec le CRTS.",
    content: `Programme 2 ans, français et anglais.

Modules :
- Mécanique spatiale
- Traitement d'images satellitaires
- Électronique embarquée
- Propulsion spatiale`,
    startDate: "2025-09-01",
    endDate: "2027-06-30",
    budget: "8 M MAD",
    daysAgo: 50,
  },
  {
    entitySlug: "um6p",
    title: "Coastal Plastic Pollution Monitoring by Satellite",
    domain: "earth_observation",
    status: "completed",
    countries: ["MA"],
    summary:
      "Étude pilote combinant imagerie satellite Sentinel-2 et drones pour quantifier la pollution plastique sur 40 km de côtes marocaines.",
    content: `Résultats :
- 12,4 morceaux/m²
- 340% d'augmentation en saison estivale
- Méthodologie déployable sur tout le littoral africain`,
    startDate: "2024-03-01",
    endDate: "2025-03-01",
    budget: "1.2 M MAD",
    daysAgo: 180,
  },
  {
    entitySlug: "crts",
    title: "AfricaSat Data Hub — Open Data Portal",
    domain: "education",
    status: "active",
    countries: ["MA","DZ","TN","SN","EG","KE","NG","ZA","ET","GH"],
    summary:
      "Portail open data offrant un accès gratuit aux données satellitaires Sentinel, Landsat et SPOT pour les chercheurs africains.",
    content: `Données disponibles :
- Sentinel-1, 2, 5P (ESA)
- Landsat 8/9 (NASA/USGS)
- SPOT / Pléiades (CNES)

Interface : FR / AR / EN / SW`,
    imageUrl: "https://images.unsplash.com/photo-1454789548928-9efd52dc4031?w=1200",
    startDate: "2025-06-01",
    endDate: "2030-06-01",
    budget: "3 M MAD",
    daysAgo: 65,
  },
  {
    entitySlug: "crts",
    title: "Sahara Oases Preservation Monitoring Program",
    domain: "earth_observation",
    status: "active",
    countries: ["MA","DZ","TN","LY","MR","ML","NE"],
    summary:
      "Suivi satellitaire de 23 oasis sahariennes pour évaluer la dégradation des écosystèmes et guider les actions de préservation.",
    content: `20 ans de données Landsat/Sentinel.

Résultats :
- 18% de perte de superficie cultivée
- 42% des oasis en dégradation NDVI
- Observatoire permanent recommandé`,
    startDate: "2025-01-01",
    endDate: "2028-12-31",
    budget: "2.5 M MAD",
    daysAgo: 100,
  },
  {
    entitySlug: "fes",
    title: "Étoiles d'Afrique — Spatial Education in Schools",
    domain: "education",
    status: "active",
    countries: ["CI","SN","ML","BF","GN","BJ","TG"],
    summary:
      "Programme de sensibilisation spatiale déployé dans 50 écoles secondaires de Côte d'Ivoire : ateliers CubeSat, astronomie, concours.",
    content: `Partenaires : AfSA, UNESCO.

Budget : 150 M FCFA / 2 ans.

Activités :
- Ateliers construction CubeSat
- Astronomie observationnelle
- Concours national projets spatiaux`,
    startDate: "2025-09-01",
    endDate: "2027-06-30",
    budget: "150 M FCFA",
    daysAgo: 75,
  },
  {
    entitySlug: "fes",
    title: "ForestWatch Africa — Satellite Monitoring for Protected Areas",
    domain: "earth_observation",
    status: "completed",
    countries: ["CI"],
    summary:
      "Surveillance satellitaire du parc national de la Comoé pour lutter contre le braconnage et la déforestation.",
    content: `Résultats après 18 mois :
- 34% d'augmentation des interceptions
- 12 zones de déforestation détectées
- 20% de réduction du temps de patrouille`,
    startDate: "2024-01-01",
    endDate: "2025-06-30",
    budget: "800 M FCFA",
    daysAgo: 200,
  },
  {
    entitySlug: "aadyah",
    title: "ForestWatch Africa Service Deployment",
    domain: "earth_observation",
    status: "active",
    countries: ["CI","GH","LR","CM","CD"],
    summary:
      "Déploiement commercial du service de monitoring forestier par IA et données satellitaires en Afrique de l'Ouest.",
    content: `Pays couverts : CI, GH, LR.
Contrats en cours : CM, RDC.

Détection en temps réel :
- Défrichements illégaux
- Feux de forêt
- Routes clandestines`,
    imageUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1200",
    startDate: "2025-06-01",
    endDate: "2028-12-31",
    budget: "2.5 M USD",
    daysAgo: 45,
  },
  {
    entitySlug: "essti",
    title: "EthioSat-1 Telecommunications Satellite",
    domain: "telecom",
    status: "planned",
    countries: ["ET","SS","SO","DJ","ER","SD","KE"],
    summary:
      "Premier satellite de télécommunications éthiopien pour la connectivité rurale, la télévision directe et le backhaul mobile.",
    content: `Position : orbite géostationnaire 48° Est.
24 répéteurs bande Ku/Ka.

Couverture :
- 5 000 villages ruraux
- 20 M de foyers TV
- Backhaul opérateurs`,
    startDate: "2027-10-01",
    endDate: "2032-10-01",
    budget: "350 M ETB",
    daysAgo: 18,
  },
  {
    entitySlug: "essti",
    title: "Ethiopia-Morocco Space Engineers Training Partnership",
    domain: "education",
    status: "planned",
    countries: ["ET","MA"],
    summary:
      "Partenariat ESSTI-UM6P pour former 30 ingénieurs spatiaux éthiopiens au Maroc.",
    content: `Master + stages CRTS + doctorat conjoint.

30 ingénieurs formés d'ici 2028.`,
    startDate: "2026-09-01",
    endDate: "2028-09-01",
    budget: "4 M USD",
    daysAgo: 22,
  },
];

// ─── Partenaires par programme ───────────────────────────────────────────────

const PARTNERS: PartnerData[] = [
  // AEOI (AfSA)
  { programTitle: "African Earth Observation Initiative (AEOI)", name: "European Space Agency", acronym: "ESA", type: "agency", country: "EU", websiteUrl: "https://www.esa.int", sortOrder: 0 },
  { programTitle: "African Earth Observation Initiative (AEOI)", name: "Centre National d'Études Spatiales", acronym: "CNES", type: "agency", country: "FR", websiteUrl: "https://cnes.fr", sortOrder: 1 },
  { programTitle: "African Earth Observation Initiative (AEOI)", name: "Banque Africaine de Développement", acronym: "BAD", type: "funder", country: "CI", websiteUrl: "https://www.afdb.org", sortOrder: 2 },
  { programTitle: "African Earth Observation Initiative (AEOI)", name: "NASA", acronym: "NASA", type: "agency", country: "US", websiteUrl: "https://nasa.gov", sortOrder: 3 },
  { programTitle: "African Earth Observation Initiative (AEOI)", name: "JAXA", acronym: "JAXA", type: "agency", country: "JP", websiteUrl: "https://jaxa.jp", sortOrder: 4 },
  // African Space Engineers Training Program (AfSA)
  { programTitle: "African Space Engineers Training Program", name: "Université Mohammed VI Polytechnique", acronym: "UM6P", type: "university", country: "MA", sortOrder: 0 },
  { programTitle: "African Space Engineers Training Program", name: "South African National Space Agency", acronym: "SANSA", type: "agency", country: "ZA", sortOrder: 1 },
  { programTitle: "African Space Engineers Training Program", name: "National Space Research and Development Agency", acronym: "NASRDA", type: "agency", country: "NG", sortOrder: 2 },
  // NigeriaSat-4
  { programTitle: "NigeriaSat-4", name: "Surrey Satellite Technology Ltd", acronym: "SSTL", type: "industry", country: "GB", websiteUrl: "https://www.sstl.co.uk", sortOrder: 0 },
  { programTitle: "NigeriaSat-4", name: "European Space Agency", acronym: "ESA", type: "agency", country: "EU", sortOrder: 1 },
  // SANSA African Space Engineers
  { programTitle: "African Space Engineers Programme", name: "European Space Agency", acronym: "ESA", type: "agency", country: "EU", sortOrder: 0 },
  { programTitle: "African Space Engineers Programme", name: "Université Mohammed VI Polytechnique", acronym: "UM6P", type: "university", country: "MA", sortOrder: 1 },
  { programTitle: "African Space Engineers Programme", name: "Kenya Space Agency", acronym: "KSA", type: "agency", country: "KE", sortOrder: 2 },
  // Alsat-2
  { programTitle: "Alsat-2 Water Resources Monitoring Mission", name: "Airbus Defence & Space", acronym: "Airbus D&S", type: "industry", country: "FR", websiteUrl: "https://www.airbus.com/space", sortOrder: 0 },
  { programTitle: "Alsat-2 Water Resources Monitoring Mission", name: "Agence Française de Développement", acronym: "AFD", type: "funder", country: "FR", sortOrder: 1 },
  // AfricaSat Data Hub
  { programTitle: "AfricaSat Data Hub — Open Data Portal", name: "European Space Agency", acronym: "ESA", type: "agency", country: "EU", sortOrder: 0 },
  { programTitle: "AfricaSat Data Hub — Open Data Portal", name: "NASA / USGS", acronym: "NASA", type: "agency", country: "US", sortOrder: 1 },
  { programTitle: "AfricaSat Data Hub — Open Data Portal", name: "CNES / Airbus", type: "agency", country: "FR", sortOrder: 2 },
  // Étoiles d'Afrique
  { programTitle: "Étoiles d'Afrique — Spatial Education in Schools", name: "Agence Spatiale Africaine", acronym: "AfSA", type: "institution", sortOrder: 0 },
  { programTitle: "Étoiles d'Afrique — Spatial Education in Schools", name: "UNESCO", type: "institution", country: "FR", websiteUrl: "https://unesco.org", sortOrder: 1 },
  // ForestWatch Deployment
  { programTitle: "ForestWatch Africa Service Deployment", name: "European Space Agency", acronym: "ESA", type: "agency", country: "EU", sortOrder: 0 },
  { programTitle: "ForestWatch Africa Service Deployment", name: "Planet Labs", type: "industry", country: "US", sortOrder: 1 },
  // Electric Propulsion
  { programTitle: "Electric Propulsion Thrusters for LEO Constellations", name: "South African National Space Agency", acronym: "SANSA", type: "agency", country: "ZA", sortOrder: 0 },
  // Algeria-Nigeria Cooperation
  { programTitle: "Algeria-Nigeria Satellite Data Cooperation Program", name: "National Space Research and Development Agency", acronym: "NASRDA", type: "agency", country: "NG", sortOrder: 0 },
];

// ─── Jalons par programme ─────────────────────────────────────────────────────

const MILESTONES: MilestoneData[] = [
  // AEOI
  { programTitle: "African Earth Observation Initiative (AEOI)", title: "Signature du protocole d'accord continental", date: "2024-07-01", achieved: true, icon: "award", sortOrder: 0, description: "Signature par 42 États membres de l'Union Africaine." },
  { programTitle: "African Earth Observation Initiative (AEOI)", title: "Lancement de la phase pilote (10 pays)", date: "2025-01-15", achieved: true, icon: "launch", sortOrder: 1, description: "Démarrage avec ZA, NG, KE, EG, MA, ET, DZ, SN, GH, TZ." },
  { programTitle: "African Earth Observation Initiative (AEOI)", title: "Mise en service du centre de données continental", date: "2026-06-01", achieved: false, icon: "milestone", sortOrder: 2, description: "Data center à Addis-Abeba + noeuds régionaux Nairobi, Lagos, Rabat." },
  { programTitle: "African Earth Observation Initiative (AEOI)", title: "Extension aux 55 États membres", date: "2027-12-31", achieved: false, icon: "orbit", sortOrder: 3 },
  { programTitle: "African Earth Observation Initiative (AEOI)", title: "Revue mi-parcours", date: "2027-06-01", achieved: false, icon: "milestone", sortOrder: 4 },
  { programTitle: "African Earth Observation Initiative (AEOI)", title: "Fin de phase 1 et renouvellement de mandat", date: "2030-01-01", achieved: false, icon: "completed", sortOrder: 5 },
  // NigeriaSat-4
  { programTitle: "NigeriaSat-4", title: "Signature contrat SSTL", date: "2025-11-01", achieved: true, icon: "award", sortOrder: 0 },
  { programTitle: "NigeriaSat-4", title: "Revue de conception préliminaire (PDR)", date: "2026-03-01", achieved: false, icon: "milestone", sortOrder: 1 },
  { programTitle: "NigeriaSat-4", title: "Revue de conception détaillée (CDR)", date: "2026-09-01", achieved: false, icon: "milestone", sortOrder: 2 },
  { programTitle: "NigeriaSat-4", title: "Intégration et tests au sol", date: "2027-06-01", achieved: false, icon: "milestone", sortOrder: 3 },
  { programTitle: "NigeriaSat-4", title: "Lancement orbital", date: "2028-03-01", achieved: false, icon: "launch", sortOrder: 4 },
  { programTitle: "NigeriaSat-4", title: "Mise en service opérationnelle", date: "2028-06-01", achieved: false, icon: "orbit", sortOrder: 5 },
  // Alsat-2
  { programTitle: "Alsat-2 Water Resources Monitoring Mission", title: "Validation du cahier des charges", date: "2025-10-01", achieved: true, icon: "award", sortOrder: 0 },
  { programTitle: "Alsat-2 Water Resources Monitoring Mission", title: "Lancement du satellite SAR", date: "2026-04-15", achieved: false, icon: "launch", sortOrder: 1 },
  { programTitle: "Alsat-2 Water Resources Monitoring Mission", title: "Première image opérationnelle", date: "2026-07-01", achieved: false, icon: "data", sortOrder: 2 },
  { programTitle: "Alsat-2 Water Resources Monitoring Mission", title: "Extension réseau de stations sol Sahel", date: "2028-01-01", achieved: false, icon: "milestone", sortOrder: 3 },
  // African Space Engineers Training Program (AfSA)
  { programTitle: "African Space Engineers Training Program", title: "Appel à candidatures ouvert", date: "2025-06-01", achieved: true, icon: "launch", sortOrder: 0 },
  { programTitle: "African Space Engineers Training Program", title: "Première promotion (30 ingénieurs)", date: "2025-09-15", achieved: true, icon: "milestone", sortOrder: 1 },
  { programTitle: "African Space Engineers Training Program", title: "Deuxième promotion (35 ingénieurs)", date: "2026-09-15", achieved: false, icon: "milestone", sortOrder: 2 },
  { programTitle: "African Space Engineers Training Program", title: "Objectif 100 ingénieurs atteint", date: "2028-06-30", achieved: false, icon: "completed", sortOrder: 3 },
  // EthioSat-1
  { programTitle: "EthioSat-1 Telecommunications Satellite", title: "Approbation budgétaire parlementaire", date: "2027-01-01", achieved: false, icon: "award", sortOrder: 0 },
  { programTitle: "EthioSat-1 Telecommunications Satellite", title: "Appel d'offres international", date: "2027-04-01", achieved: false, icon: "milestone", sortOrder: 1 },
  { programTitle: "EthioSat-1 Telecommunications Satellite", title: "Signature contrat maître d'œuvre", date: "2027-10-01", achieved: false, icon: "award", sortOrder: 2 },
  { programTitle: "EthioSat-1 Telecommunications Satellite", title: "Lancement GEO 48°E", date: "2030-04-01", achieved: false, icon: "launch", sortOrder: 3 },
  { programTitle: "EthioSat-1 Telecommunications Satellite", title: "Mise en service commerciale", date: "2030-10-01", achieved: false, icon: "orbit", sortOrder: 4 },
];

async function main() {
  console.log("\n🚀 Seed programmes spatiaux (+ partenaires + jalons)\n");

  let inserted = 0;
  let skipped = 0;
  let notFound = 0;
  const errors: string[] = [];

  // Map title → programId pour les partenaires/jalons
  const programIdByTitle = new Map<string, string>();

  const entityCache = new Map<string, string>();

  async function getEntityId(slug: string): Promise<string | null> {
    if (entityCache.has(slug)) return entityCache.get(slug)!;
    const [ent] = await db
      .select({ id: entity.id })
      .from(entity)
      .where(eq(entity.slug, slug))
      .limit(1);
    if (ent) {
      entityCache.set(slug, ent.id);
      return ent.id;
    }
    return null;
  }

  for (const prog of PROGRAMS) {
    const entitySlug = prog.entitySlug;
    const entityId = await getEntityId(entitySlug);
    if (!entityId) {
      notFound++;
      console.log(`  ✗ Entité slug="${entitySlug}" introuvable — skip "${prog.title}"`);
      continue;
    }

    const [already] = await db
      .select({ id: program.id })
      .from(program)
      .where(and(eq(program.entityId, entityId), eq(program.title, prog.title)))
      .limit(1);
    if (already) {
      programIdByTitle.set(prog.title, already.id);
      skipped++;
      continue;
    }

    const baseSlug = slugify(prog.title);
    let slug = baseSlug;
    let i = 2;
    while (true) {
      const [existing] = await db
        .select({ id: program.id })
        .from(program)
        .where(eq(program.slug, slug))
        .limit(1);
      if (!existing) break;
      slug = `${baseSlug}-${i++}`;
    }

    const publishedAt = new Date(Date.now() - prog.daysAgo * 24 * 60 * 60 * 1000);

    try {
      const [created] = await db
        .insert(program)
        .values({
          id: newId("program"),
          entityId,
          title: prog.title,
          slug,
          domain: prog.domain,
          status: prog.status,
          summary: prog.summary,
          content: prog.content ?? null,
          imageUrl: prog.imageUrl ?? null,
          startDate: prog.startDate ? new Date(prog.startDate) : null,
          endDate: prog.endDate ? new Date(prog.endDate) : null,
          budget: prog.budget ?? null,
          countries: prog.countries ?? [],
          featured: prog.featured ?? false,
          publishedAt,
          moderationStatus: "approved",
        })
        .onConflictDoNothing({ target: program.slug })
        .returning({ id: program.id });

      if (created) {
        programIdByTitle.set(prog.title, created.id);
        inserted++;
        console.log(`  [+] [${prog.domain}] ${prog.title}`);
      } else {
        skipped++;
      }
    } catch (err) {
      errors.push(`${prog.title}: ${err}`);
    }
  }

  // ── 2. Partenaires ───────────────────────────────────────────────────────────
  console.log("\n  → Seed partenaires…");
  let partnersInserted = 0;
  for (const p of PARTNERS) {
    const programId = programIdByTitle.get(p.programTitle);
    if (!programId) continue;

    const [existing] = await db
      .select({ id: programPartner.id })
      .from(programPartner)
      .where(and(eq(programPartner.programId, programId), eq(programPartner.name, p.name)))
      .limit(1);
    if (existing) continue;

    await db.insert(programPartner).values({
      id: newId("partner"),
      programId,
      name: p.name,
      acronym: p.acronym ?? null,
      type: p.type,
      country: p.country ?? null,
      websiteUrl: p.websiteUrl ?? null,
      sortOrder: p.sortOrder ?? 0,
    });
    partnersInserted++;
  }
  console.log(`  Partenaires insérés : ${partnersInserted}`);

  // ── 3. Jalons ────────────────────────────────────────────────────────────────
  console.log("\n  → Seed jalons…");
  let milestonesInserted = 0;
  for (const m of MILESTONES) {
    const programId = programIdByTitle.get(m.programTitle);
    if (!programId) continue;

    const [existing] = await db
      .select({ id: programMilestone.id })
      .from(programMilestone)
      .where(and(eq(programMilestone.programId, programId), eq(programMilestone.title, m.title)))
      .limit(1);
    if (existing) continue;

    await db.insert(programMilestone).values({
      id: newId("milestone"),
      programId,
      title: m.title,
      description: m.description ?? null,
      date: new Date(m.date),
      achieved: m.achieved,
      icon: m.icon,
      sortOrder: m.sortOrder,
    });
    milestonesInserted++;
  }
  console.log(`  Jalons insérés : ${milestonesInserted}`);

  // ── Récapitulatif ─────────────────────────────────────────────────────────────
  const totals = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(program);

  console.log("\n── Récapitulatif ──");
  console.log(`  Programmes insérés   : ${inserted}`);
  console.log(`  Programmes ignorés   : ${skipped}`);
  console.log(`  Entités introuvables : ${notFound}`);
  console.log(`  Partenaires insérés  : ${partnersInserted}`);
  console.log(`  Jalons insérés       : ${milestonesInserted}`);
  if (errors.length) {
    console.log(`  Erreurs              : ${errors.length}`);
    for (const e of errors) console.log(`    ✗ ${e}`);
  }
  console.log(`  Total en base        : ${totals[0]?.count ?? 0} programmes\n`);

  await pool.end();
}

main().catch(async (err) => {
  console.error("❌ Seed programmes échoué :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
