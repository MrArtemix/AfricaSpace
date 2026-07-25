/**
 * Seed de programmes spatiaux réalistes pour les entités existantes (F-PRG).
 *
 * Idempotent : vérifie l'existence par titre + entityId avant insertion.
 * Les slugs sont dérivés du titre et garantis uniques.
 *
 *   bun run seed:programs
 */
import { and, eq, sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { entity, program } from "../src/db/schema/business";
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
  daysAgo: number;
};

const PROGRAMS: ProgramData[] = [
  {
    entitySlug: "afsa",
    title: "African Earth Observation Initiative (AEOI)",
    domain: "earth_observation",
    status: "active",
    summary:
      "Programme continental de coordination des capacités d'observation de la Terre, partage de données satellitaires en temps réel pour la gestion des catastrophes, l'agriculture de précision et le suivi de la déforestation.",
    content: `L'AEOI est le programme phare de l'AfSA. Il fédère les agences nationales pour créer un système intégré de surveillance environnementale du continent.

Budget initial : 120 MUSD sur 5 ans.
Partenaires : Banque Africaine de Développement, ESA, CNES.`,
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
    summary:
      "Formation de 100 jeunes ingénieurs spatiaux africains d'ici 2028, avec bourses, masters et stages dans les agences partenaires.",
    content: `Programme de renforcement des capacités humaines pour l'écosystème spatial africain.

- 100 ingénieurs formés d'ici 2028
- Masters en partenariat avec UM6P, SANSA, NASRDA
- Stages opérationnels dans les agences spatiales`,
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

async function main() {
  console.log("\n🚀 Seed programmes spatiaux\n");

  let inserted = 0;
  let skipped = 0;
  let notFound = 0;
  const errors: string[] = [];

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
          publishedAt,
          moderationStatus: "approved",
        })
        .onConflictDoNothing({ target: program.slug })
        .returning({ id: program.id });

      if (created) {
        inserted++;
        console.log(`  [+] [${prog.domain}] ${prog.title}`);
      } else {
        skipped++;
      }
    } catch (err) {
      errors.push(`${prog.title}: ${err}`);
    }
  }

  const totals = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(program);

  console.log("\n── Récapitulatif ──");
  console.log(`  Insérées   : ${inserted}`);
  console.log(`  Ignorées   : ${skipped}`);
  console.log(`  Introuvables : ${notFound}`);
  if (errors.length) {
    console.log(`  Erreurs    : ${errors.length}`);
    for (const e of errors) console.log(`    ✗ ${e}`);
  }
  console.log(`  Total en base : ${totals[0]?.count ?? 0} programmes\n`);

  await pool.end();
}

main().catch(async (err) => {
  console.error("❌ Seed programmes échoué :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
