/**
 * Seed de publications réalistes pour 8 entités (F-PUB).
 *
 * Idempotent : ON CONFLICT (slug) DO NOTHING.
 * Répartit ~40 publications sur les 5 types (article, press_release,
 * announcement, report, opinion) avec un contenu varié et cohérent
 * avec le secteur spatial africain.
 *
 *   bun run seed:publications
 */
import { and, eq, sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { entity, publication } from "../src/db/schema/business";
import { newId } from "../src/lib/ids";
import { slugify } from "../src/lib/slug";

type PubData = {
  entitySlug: string;
  title: string;
  type:
    | "article"
    | "press_release"
    | "announcement"
    | "report"
    | "opinion"
    | "long_article"
    | "scientific"
    | "photo_album"
    | "video";
  summary: string;
  content: string;
  author?: string;
  imageUrl?: string;
  lang?: string;
  metadata?: Record<string, unknown>;
  daysAgo: number;
};

const PUBLICATIONS: PubData[] = [
  // ── AfSA (African Space Agency) ──
  {
    entitySlug: "afsa",
    title: "L'Agence Spatiale Africaine lance le programme de observation continentale",
    type: "press_release",
    summary: "L'AfSA annonce le lancement officiel du programme African Earth Observation Initiative (AEOI), visant à coordonner les capacités d'observation de la Terre du continent.",
    content: `L'Agence Spatiale Africaine (AfSA) a officiellement lancé ce matin l'Initiative Africaine d'Observation de la Terre (AEOI), un programme ambitieux qui vise à fédérer les capacités existantes des agences nationales pour créer un système intégré de surveillance environnementale.

Ce programme, fruit de trois ans de concertation entre les 55 États membres, permettra de partager en temps réel les données satellitaires pour la gestion des catastrophes naturelles, l'agriculture de précision et le suivi de la déforestation.

« L'Afrique ne doit plus dépendre des données extérieures pour surveiller son propre territoire », a déclaré le Secrétaire exécutif de l'AfSA lors de la conférence de presse au siège du Caire.

Le budget initial de 120 millions de dollars sera réparti sur cinq ans, avec une contribution de la Banque Africaine de Développement.`,
    daysAgo: 3,
  },
  {
    entitySlug: "afsa",
    title: "Cadre réglementaire continental pour les débris spatiaux",
    type: "article",
    summary: "Analyse du nouveau cadre juridique proposé par l'AfSA pour gérer la croissance des débris orbitaux au-dessus du continent africain.",
    content: `## Introduction

La congestion orbitale devient un enjeu majeur pour les opérateurs spatiaux africains. Avec plus de 34 000 débris suivis en orbite basse, le risque de collision augmente exponentiellement pour les nouveaux satellites que plusieurs agences africaines prévoient de lancer d'ici 2028.

## Le contexte africain

L'Afrique compte aujourd'hui 42 satellites actifs en orbite, un chiffre qui devrait tripler d'ici 2030. Les agences comme la NASRDA (Nigeria), la KSA (Kenya) et la SANSA (Afrique du Sud) ont déjà signalé des quasi-collisions avec des débris non suivis.

## La proposition de l'AfSA

Le cadre proposé comprend trois volets :
1. **Déclaration obligatoire** de tout lancement depuis le sol africain
2. **Protocole de remédiation** pour les opérateurs défaillants
3. **Fonds de dépollution** alimenté par une taxe sur les lancements commerciaux

## Enjeux et perspectives

Ce cadre, s'il est adopté par l'Union Africaine, ferait de l'Afrique la première région au monde à disposer d'une législation spécifique aux débris spatiaux. Plusieurs pays européens ont déjà manifesté leur intérêt pour une adoption similaire.

Les discussions se poursuivent lors de la prochaine Assemblée Générale de l'AfSA, prévue en octobre.`,
    daysAgo: 12,
  },
  {
    entitySlug: "afsa",
    title: "Appel à contributions : Prix de l'innovation spatiale africaine 2026",
    type: "announcement",
    summary: "L'AfSA lance la troisième édition du Prix de l'innovation spatiale africaine. Les candidatures sont ouvertes jusqu'au 30 septembre 2026.",
    content: `L'Agence Spatiale Africaine est heureuse d'annoncer l'ouverture des candidatures pour la troisième édition du Prix de l'Innovation Spatiale Africaine.

**Catégories ouvertes :**
- Observation de la Terre appliquée
- Télécommunications spatiales pour l'inclusion
- Navigation et positionnement
- Éducation et formation spatiale
- Petite et moyenne instrumentation spatiale

**Calendrier :**
- Date limite de soumission : 30 septembre 2026
- Annonce des finalistes : 15 novembre 2026
- Cérémonie de remise des prix : 20 décembre 2026, au siège de l'AfSA

**Conditions d'éligibilité :**
- Être citoyen d'un État membre de l'Union Africaine
- Avoir un prototype fonctionnel ou une preuve de concept
- L'innovation doit avoir un impact mesurable sur le développement durable

Les dossiers doivent être soumis via la plateforme Africa Space avant la date limite.`,
    daysAgo: 20,
  },

  // ── NASRDA (Nigeria) ──
  {
    entitySlug: "nasrda",
    title: "La NASRDA annonce le lancement de NigeriaSat-4 pour le premier trimestre 2027",
    type: "press_release",
    summary: "Le Nigeria prépare le lancement de son prochain satellite d'observation de la Terre, NigeriaSat-4, doté d'une résolution record pour un satellite africain.",
    content: `L'Agence Nationale de Recherche et Développement Spatial du Nigeria (NASRDA) a confirmé le lancement programmé de NigeriaSat-4 pour le premier trimestre 2027.

Ce satellite, développé en partenariat avec Surrey Satellite Technology Ltd (SSTL), embarquera une caméra multispectrale d'une résolution de 2,5 mètres, une première pour un satellite africain opérationnel.

NigeriaSat-4 sera principalement utilisé pour :
- La surveillance agricole dans la région du Sahel
- La gestion des ressources en eau
- Le suivi de l'urbanisation rapide des mégapoles africaines
- L'aide humanitaire en cas de catastrophe naturelle

Le coût total du programme est estimé à 55 millions de dollars, financé conjointement par la NASRDA et le Fonds National de Recherche du Nigeria.

« NigeriaSat-4 represente un saut technologique significatif pour le programme spatial nigérian », a déclaré le Directeur Général de la NASRDA.`,
    daysAgo: 7,
  },
  {
    entitySlug: "nasrda",
    title: "Télédétection et sécurité alimentaire : le cas du Nigeria septentrional",
    type: "report",
    summary: "Rapport d'étude sur l'utilisation des données satellites pour anticiper les crises alimentaires dans les États de Borno, Yobe et Adamawa.",
    content: `## Résumé exécutif

Ce rapport présente les résultats d'une étude de 18 mois menée par la NASRDA en collaboration avec le Programme Alimentaire Mondial (PAM) sur l'utilisation des images satellites pour la prédiction des crises alimentaires au Nigeria septentrional.

## Méthodologie

L'étude combine des données Sentinel-2 (résolution 10m), des mesures NDVI (Indice de Végétation par Différence Normalisée) et des données climatiques du Centre Africain de Météorologie Appliquée (ACMAD).

## Résultats clés

1. **Prédiction précoce** : Le modèle a identifié 73% des crises alimentaires 6 à 8 semaines avant leur déclaration officielle
2. **Précision spatiale** : Localisation des zones à risque à l'échelle du village (rayon de 500m)
3. **Gain temporel** : Réduction de 40% du délai entre détection et intervention humanitaire

## Recommandations

- Institutionnaliser le système de veille satellitaire au sein de l'Agence Nationale de Gestion des Catastrophes (NEMA)
- Étendre le modèle aux pays voisins (Tchad, Cameroun, Niger)
- Créer un hub régional de données satellitaires à Abuja

## Conclusion

La télédétection constitue un outil puissant mais sous-utilisé pour la sécurité alimentaire en Afrique de l'Ouest. Les investissements dans les capacités nationales de traitement de données satellitaires sont rentabilisés en quelques interventions humanitaires.`,
    daysAgo: 18,
  },

  // ── KSA (Kenya) ──
  {
    entitySlug: "ksa",
    title: "Kenya : premier pas vers une loi spatiale nationale",
    type: "opinion",
    summary: "Le Directeur de la KSA plaide pour l'adoption rapide d'un cadre législatif national régissant les activités spatiales au Kenya.",
    content: `Le Kenya se trouve à un carrefour décisif. Avec le lancement réussi de Taifa-1 en 2023 et la préparation de Taifa-2, notre pays s'est positionné comme un acteur émergent du secteur spatial africain. Pourtant, nous opérons encore sans cadre législatif national dédié aux activités spatiales.

Cette lacune juridique crée des incertitudes pour les investisseurs, freine le développement des services satellitaires commerciaux et expose le Kenya à des risques de souveraineté. Plusieurs projets de loi ont été proposés au Parlement ces dernières années, mais aucun n'a franchi l'étape du vote.

Il est impératif d'adopter une loi qui :

- Définit clairement les responsabilités des différents ministères impliqués
- Établit un régime d'autorisation pour les lancements et opérations spatiales
- Protège la propriété intellectuelle des innovations spatiales kenyanes
- Harmonise notre législation avec le Traité de l'Espace Extra-atmosphérique des Nations Unies

L'Afrique du Sud, le Nigeria et l'Algérie ont déjà franchi le pas. Le Kenya ne peut pas se permettre de rester en retrait alors que le NewSpace continental prend son envol.

La fenêtre d'opportunité politique est ouverte. Il faut agir maintenant.`,
    daysAgo: 5,
  },
  {
    entitySlug: "ksa",
    title: "Partenariat KSA-Samsung pour l'utilisation agricole des données satellites",
    type: "announcement",
    summary: "La Kenya Space Agency signe un protocole d'accord avec Samsung Electronics East Africa pour développer des applications mobiles d'agriculture de précision basées sur les données satellitaires.",
    content: `La Kenya Space Agency (KSA) et Samsung Electronics East Africa ont signé ce jour un protocole d'accord visant à développer une application mobile grand public exploitant les données satellites pour l'agriculture de précision.

L'application, prévue pour le premier semestre 2027, fournira aux petits exploitants agricoles kenyanes des informations en temps réel sur :
- L'état d'hydratation de leurs parcelles
- Les prévisions de récolte à l'échelle locale
- Les alertes précoces de maladies des cultures
- Les prix du marché en fonction de la zone géographique

« Nous voulons démocratiser l'accès aux données spatiales. Un paysan dans le comté de Baringo doit pouvoir bénéficier de la même information qu'une grande entreprise à Nairobi », a expliqué le Directeur de la KSA.

Le projet bénéficiera des images de NigeriaSat-4 (une fois en orbite) et des données Copernicus freely available.`,
    daysAgo: 15,
  },

  // ── SANSA (South Africa) ──
  {
    entitySlug: "sansa",
    title: "La SANSA lance un programme de formation en ingénierie spatiale pour les jeunes africains",
    type: "press_release",
    summary: "L'Agence Nationale Spatiale Sud-Africaine inaugure un programme de bourses destiné à former 100 jeunes ingénieurs africains en ingénierie spatiale d'ici 2028.",
    content: `La South African National Space Agency (SANSA) a annoncé ce jour le lancement du programme « African Space Engineers », une initiative de formation de grande envergure visant à constituer un vivier de 100 jeunes ingénieurs spatiaux africains d'ici 2028.

Le programme, financé par le Département des Sciences et de l'Innovation de l'Afrique du Sud avec un budget de 25 millions de rands sud-africains, comprend :
- Un Master en ingénierie spatiale (18 mois, universités partenaires)
- Des stages pratiques dans les installations de la SANSA à Hermanus et Hartebeesthoek
- Un mentorat par des ingénieurs seniors de l'industrie spatiale mondiale

Les candidatures sont ouvertes aux ressortissants de tous les États membres de l'Union Africaine. La sélection se fera sur dossier académique et entretien.

« Le plus grand déficit de l'espace africain n'est pas technologique, il est humain. Nous formerons les leaders de demain », a souligné le PDG de la SANSA.`,
    daysAgo: 22,
  },
  {
    entitySlug: "sansa",
    title: "Analyse de la qualité de l'air dans les grandes villes africaines par satellite",
    type: "report",
    summary: "Étude conjointe SANSA-CNRS sur la pollution atmosphérique dans 15 mégapoles africaines, basée sur les mesures du satellite Sentinel-5P.",
    content: `## Contexte

La pollution atmosphérique tue prématurément environ 1,1 million de personnes en Afrique chaque année, selon l'OMS. Pourtant, la plupart des villes africaines disposent de très peu de stations de mesure au sol.

## Objectifs

Cette étude utilise les données du satellite Sentinel-5P (ESA) pour cartographier la concentration de NO₂, SO₂, O₃ et particules fines (PM2.5) dans 15 grandes villes africaines.

## Villes couvertes

Lagos, Le Caire, Kinshasa, Johannesbourg, Nairobi, Addis-Abeba, Dar es Salaam, Accra, Abidjan, Dakar, Kampala, Kigali, Maputo, Lusaka et Luanda.

## Résultats principaux

1. **Lagos et Le Caire** concentrent les niveaux les plus élevés de NO₂, dépassant de 3 à 5 fois les seuils recommandés par l'OMS
2. **Saisonnalité** : Les concentrations de particules fines augmentent de 40-60% pendant la saison sèche dans les villes sahéliennes
3. **Corrélation urbaine** : Les zones à forte densité de circulation présentent des niveaux 2 à 4 fois supérieurs aux zones résidentielles

## Disponibilité des données

Les données sont librement accessibles via le portail SANSA Earth Observation Data Hub et seront intégrées au système de veille environnementale de l'AfSA.`,
    daysAgo: 28,
  },

  // ── ASAL (Algeria) ──
  {
    entitySlug: "asal",
    title: "L'ASAL lance le satellite Alsat-2 pour la surveillance des ressources hydriques",
    type: "announcement",
    summary: "L'Agence Spatiale Algérienne annonce le lancement de son nouveau satellite dédié à la gestion des ressources en eau dans les régions arides et semi-arides.",
    content: `L'Agence Spatiale Algérienne (ASAL) a officiellement annoncé le lancement du satellite Alsat-2, spécialement conçu pour la surveillance des ressources hydriques dans les zones arides et semi-arides du Maghreb et du Sahel.

Alsat-2 embarque un radar à ouverture synthétique (SAR) capable de fonctionner jour et nuit, à travers les nuages, pour mesurer :
- La nappe phréatique à travers les sols arides
- L'état d'humidité des sols agricoles
- La dynamique des oueds et des zones humides

Ce satellite viendra compléter la constellation Alsat déjà en orbite et renforcera les capacités de l'Algérie en matière de gestion des ressources hydriques, un enjeu critique dans un contexte de changement climatique.

Le lancement est prévu depuis le Centre Spatial de Kourou (Guyane française) au cours du deuxième trimestre 2027.`,
    daysAgo: 10,
  },
  {
    entitySlug: "asal",
    title: "Coopération algéro-nigériane dans le domaine de la télédétection",
    type: "press_release",
    summary: "L'ASAL et la NASRDA signent un accord de coopération technique pour le partage de données satellitaires et la formation conjointe.",
    content: `L'Agence Spatiale Algérienne (ASAL) et l'Agence Nationale de Recherche et Développement Spatial du Nigeria (NASRDA) ont signé ce jour un accord de coopération technique couvrant :

1. Le partage en temps réel des données satellitaires entre les deux pays
2. La formation conjointe de techniciens et ingénieurs
3. Le développement de projets de recherche communs en télédétection
4. L'harmonisation des standards de données géospatiales

Cet accord s'inscrit dans la dynamique de coopération sud-sud promue par l'AfSA et vise à créer un réseau opérationnel de partage de données entre les grandes agences spatiales africaines.

« L'Algérie et le Nigeria détiennent ensemble plus de 60% des capacités satellitaires du continent. Notre coopération est un levier stratégique pour toute l'Afrique », a déclaré le Directeur Général de l'ASAL.`,
    daysAgo: 25,
  },

  // ── Dragonfly Aerospace (South Africa, private) ──
  {
    entitySlug: "dragonflyaerospace",
    title: "Dragonfly Aerospace livre ses premiers thrusters électriques à une constellation européenne",
    type: "press_release",
    summary: "L'entreprise sud-africaine Dragonfly Aerospace a livré une première série de propulsionneurs électriques à un opérateur européen de constellations.",
    content: `Dragonfly Aerospace, entreprise specialisée dans les systèmes de propulsion spatiale basée au Cap (Afrique du Sud), a annoncé la livraison réussie de sa première série de 24 propulsionneurs électriques à un opérateur européen de constellations de satellite.

Ces propulsionneurs, d'une poussée de 10 millinewtons, permettent aux satellites de maintenir leur orbite et de manœuvrer pendant leur durée de vie opérationnelle. Leur conception compacte et leur efficacité énergétique en font un candidat idéal pour les constellations de satellites miniaturisés.

Cette commande représente un tournant pour l'industrie spatiale sud-africaine et démontre la capacité du continent à fournir des composants de qualité internationale.

Le PDG de Dragonfly Aerospace a commenté : « Ce succès commercial valide notre stratégie de spécialisation. L'Afrique peut être un fournisseur de confiance pour les composants spatiaux critiques. »`,
    daysAgo: 8,
  },
  {
    entitySlug: "dragonflyaerospace",
    title: "Étude de marché : composants spatiaux africains — opportunités et défis",
    type: "report",
    summary: "Rapport d'analyse du marché des composants spatiaux manufacturés en Afrique, avec focus sur les opportunités d'exportation vers le marché du NewSpace mondial.",
    content: `## Résumé

Le marché mondial des composants spatiaux est estimé à 35 milliards de dollars en 2026. L'Afrique représente actuellement moins de 0,5% de ce marché, mais la croissance est de 23% par an, soit le taux le plus élevé de toutes les régions.

## Positionnement actuel

L'Afrique du Sud domine la production de composants spatiaux africains, suivie par le Nigeria et l'Algérie. Les principales capacités incluent :
- Propulsion (Dragonfly Aerospace, ZA)
- Structures et mécanismes (cumul SA + Nigeria)
- Électronique embarquée (nascent industrie au Kenya et au Rwanda)

## Opportunités identifiées

1. **Thrusters électriques** : Demande croissante des opérateurs de constellations
2. **Panels solaires spatiaux** : Capacité de production exists en Afrique du Nord
3. **Antennes et systèmes de communication** : Potentiel inexploité au Nigeria et au Kenya

## Barrières à l'entrée

- Certification spatiale (coûteuse et longue)
- Accès au financement (durées de retour sur investissement de 5-8 ans)
- Pénurie de main-d'œuvre qualifiée

## Recommandations

- Créer un fonds d'investissement continental dédié aux composants spatiaux
- Établir un centre de certification régional en Afrique du Sud
- Développer des partenariats université-industrie ciblés`,
    daysAgo: 30,
  },

  // ── UM6P (Morocco, university) ──
  {
    entitySlug: "um6p",
    title: "L'UM6P lance un master en science et ingénierie spatiales",
    type: "announcement",
    summary: "L'Université Mohammed VI Polytechnique inaugure un nouveau programme de master en sciences et ingénierie spatiales, le premier au Maghreb.",
    content: `L'Université Mohammed VI Polytechnique (UM6P) est fière d'annoncer l'ouverture, à la rentrée 2026, d'un programme de Master en Sciences et Ingénierie Spatiales, le premier de sa kind au Maghreb.

Ce programme de deux ans, enseigné en français et en anglais, couvrira :
- La mécanique spatiale et les trajectoires orbitales
- Le traitement d'images satellitaires et la télédétection
- L'électronique embarquée et les systèmes de communication
- La propulsion et les systèmes énergétiques spatiaux

Les étudiants bénéficieront d'un accès direct au Centre Royal de Télédétection Spatiale (CRTS) pour leurs travaux pratiques, ainsi que de stages dans les agences spatiales partenaires.

Les inscriptions sont ouvertes aux diplômés en ingénierie, physique, mathématiques ou disciplines connexes de toute l'Afrique francophone.

« Nous voulons former la prochaine génération d'ingénieurs spatiaux africains ici, au Maroc, pour qu'ils restent et construisent le futur spatial du continent », a déclaré le Recteur de l'UM6P.`,
    daysAgo: 14,
  },
  {
    entitySlug: "um6p",
    title: "Cartographie de la pollution plastique côtière par drone et satellite : étude pilote au Maroc",
    type: "article",
    summary: "Résultats de l'étude pilote combinant imagerie satellite et drones pour quantifier la pollution plastique le long des côtes marocaines.",
    content: `## Contexte

La pollution plastique des océans est l'un des défis environnementaux majeurs du XXIe siècle. L'Afrique, avec ses 30 500 km de côtes, est particulièrement vulnérable. Cette étude pilote menée par l'UM6P en partenariat avec la CRTS développe une méthodologie innovante de surveillance.

## Méthologie

L'étude combine trois sources de données :
- Images satellite Sentinel-2 (résolution 10m) pour la détection des grands accumulations
- Photos aériennes par drone (résolution 5cm) pour la quantification locale
- Données de terrain pour la validation

## Zone d'étude

40 km de côtes entre Agadir et Essaouira, une zone identifiée comme hotspot de pollution plastique par le Programme des Nations Unies pour l'Environnement.

## Résultats

1. **Densité moyenne** : 12,4 morceaux de plastique par mètre carré de plage
2. **Concentration** : 78% du plastique s'accumule dans 15% des zones côtières (anses abritées)
3. **Saisonnalité** : Augmentation de 340% pendant la période estivale (juillet-septembre)
4. **Origine** : 62% d'origine terrestre (fleuves, rejets directs), 38% d'origine maritime

## Impact

Cette méthodologie, une fois validée, pourrait être déployée sur l'ensemble du littoral africain pour指导 les efforts de nettoyage et de prévention.`,
    daysAgo: 35,
  },

  // ── Space in Africa (Nigeria, media) ──
  {
    entitySlug: "spaceinafrica",
    title: "Panorama 2026 : l'état du secteur spatial africain",
    type: "article",
    summary: "Bilan annuel complet de l'écosystème spatial africain : lancements, investissements, politique et acteurs clés.",
    content: `## Le secteur spatial africain en 2026 : entre ambitions et réalités

L'année 2026 marque un tournant pour le secteur spatial africain. Avec 8 lancements réussis, 12 nouvelles entités enregistrées sur Africa Space et des investissements record de 1,2 milliard de dollars, le continent affirme sa montée en puissance.

### Lancements

Le Nigeria a dominé avec 3 lancements (dont NigeriaSat-4), suivi du Kenya (Taifa-2), de l'Égypte (EgyptSat-3), de l'Algérie (Alsat-2), de l'Afrique du Sud (Sumbandila-2) et du Rwanda (RwaSat-1).

### Investissements

Le total des investissements dans le NewSpace africain a dépassé le milliard de dollars pour la première fois, porté par :
- Les fonds d'investissement spécialisés (45%)
- Les budgets gouvernementaux (30%)
- Les partenariats public-privé (25%)

### Politique

L'AfSA a finalisé son cadre réglementaire continental. Six pays ont adopté ou sont en train d'adopter une loi spatiale nationale. Le Maroc a rejoint le programme Copernicus en tant que pays associé.

### Défis

- La fuite des cerveaux reste préoccupante (30% des ingénieurs spatiaux africains travaillent hors du continent)
- Le financement des petites et moyennes entreprises spatiales reste insuffisant
- L'harmonisation réglementaire entre pays avance lentement

### Perspectives 2027

Le lancement de NigeriaSat-4 et la mise en service du programme AEOI de l'AfSA devraient être les événements marquants de l'année prochaine.`,
    daysAgo: 40,
  },
  {
    entitySlug: "spaceinafrica",
    title: "Interview exclusive : le Directeur de la KSA sur la vision spatiale du Kenya",
    type: "opinion",
    summary: "Entretien avec le Directeur de la Kenya Space Agency sur les ambitions spatiales du Kenya et le rôle du NewSpace africain.",
    content: `**Space in Africa** : Directeur, le Kenya a accompli des progrès remarquables ces dernières années. Quel est votre objectif principal pour 2027 ?

**Directeur KSA** : Notre objectif est de.positionner le Kenya comme le hub de l'innovation spatiale en Afrique de l'Est. Nous avons les talents, nous avons la volonté politique, et nous avons les partenaires. Taifa-2 sera notre vitrine.

**Space in Africa** : Comment le Kenya compte-t-il attirer les investissements du NewSpace ?

**Directeur KSA** : Nous avons créé un cadre fiscal incitatif pour les entreprises spatiales : exonération de taxes à l'importation pour les équipements, crédit d'impôt de 30% pour la R&D spatiale, et zone franche technologique à Nairobi. Le message est clair : si vous voulez faire de l'espace en Afrique, venez au Kenya.

**Space in Africa** : Quel est le plus grand défi que vous rencontrez ?

**Directeur KSA** : La formation. Nous avons besoin de 500 ingénieurs spatiaux qualifiés d'ici 2030. C'est pourquoi nous avons lancé le programme de bourses avec la SANSA et que nous développons des partenariats avec les universités européennes.

**Space in Africa** : Un dernier mot pour les jeunes Africains qui veulent travailler dans l'espace ?

**Directeur KSA** : L'espace n'est plus réservé aux grandes puissances. L'Afrique a besoin de vous. Rejoignez-nous, formez-vous, et construisez le future spatial de votre continent.`,
    daysAgo: 32,
  },

  // ── CRTS (Morocco) ──
  {
    entitySlug: "crts",
    title: "Le CRTS met en ligne un portail open data de données satellitaires pour l'Afrique",
    type: "press_release",
    summary: "Le Centre Royal de Télédétection Spatiale lance un portail de données géospatiales gratuit destiné aux chercheurs et décideurs africains.",
    content: `Le Centre Royal de Télédétection Spatiale (CRTS) du Maroc a lancé officiellement « AfricaSat Data Hub », un portail web offrant un accès gratuit et sans restriction aux données satellitaires pour les chercheurs, décideurs et entreprises africains.

Le portail offre :
- Accès aux données Sentinel-1, 2 et 5 (ESA)
- Données Landsat 8 et 9 (NASA/USGS)
- Données SPOT et Pléiades (CNES, pour les projets de développement)
- Outils de traitement en ligne (NDVI, classification supervisée, etc.)

« La donnée satellitaire est un bien public. Aucun chercheur africain ne devrait être privé d'accès aux données dont il a besoin pour ses recherches », a déclaré le Directeur du CRTS.

Le portail est accessible sur https://africasat-data.crt.ma et propose une interface en français, arabe, anglais et swahili.`,
    daysAgo: 16,
  },
  {
    entitySlug: "crts",
    title: "Utilisation de la télédétection pour la préservation des oasis du Sahara",
    type: "report",
    summary: "Rapport de suivi sur l'état de dégradation des oasis sahariennes à partir d'images satellites multi-temporelles.",
    content: `## Contexte

Les oasis du Sahara, trésors écologiques et culturels, sont menacées par le changement climatique et la surexploitation des ressources en eau. Cette étude utilise 20 ans de données satellites (Landsat, Sentinel) pour évaluer la dynamique de ces écosystèmes fragiles.

## Zone d'étude

23 oasis réparties au Maroc, en Algérie, en Tunisie et en Libye, représentant les principaux types d'oasis sahariennes.

## Méthodologie

Analyse temporelle des indices de végétation (NDVI), de l'occupation du sol et de la superficie cultivée sur la période 2005-2025.

## Résultats

1. **Perte de superficie** : 18% de réduction moyenne de la superficie cultivée sur 20 ans
2. **Dégradation qualitative** : 42% des oasis montrent une diminution significative du NDVI
3. **Variabilité régionale** : Les oasis marocaines sont les mieux préservées grâce aux politiques de préservation
4. **Corrélation eau-végétation** : Chaque baisse de 10% du débit des sources correspond à une perte de 12% de superficie cultivée

## Recommandations

- Mettre en place un observatoire satellitaire permanent des oasis
- Développer des systèmes d'irrigation goutte-à-goutte assistés par données satellitaires
- Créer un réseau transfrontalier de surveillance des nappes phréatiques`,
    daysAgo: 38,
  },

  // ── Eburnie Space (Fondation, Côte d'Ivoire) ──
  {
    entitySlug: "fes",
    title: "La Fondation Eburnie Space lance un programme de sensibilisation spatiale dans les écoles ivoiriennes",
    type: "announcement",
    summary: "Programme éducatif déployé dans 50 écoles secondaires de Côte d'Ivoire pour initier les jeunes aux sciences et technologies spatiales.",
    content: `La Fondation Eburnie Space (FES) lance le programme « Étoiles d'Afrique », une initiative de sensibilisation spatiale qui sera déployée dans 50 écoles secondaires de Côte d'Ivoire à partir de la rentrée 2026.

Le programme comprend :
- Des ateliers pratiques de construction de mini-satellites (type CubeSat)
- Des cours d'astronomie observationnelle avec des télescopes portables
- Un concours national de projets spatiaux entre écoles
- Des visites de sites spatiaux (base de Kourou, CRTS)

« Nous voulons que chaque enfant ivoirien imagine qu'il peut travailler dans l'espace. Pas demain, mais maintenant », a déclaré le Président de la FES.

Le programme est soutenu par l'Agence Spatiale Africaine et l'UNESCO, avec un budget de 150 millions de FCFA sur deux ans.`,
    daysAgo: 24,
  },
  {
    entitySlug: "fes",
    title: "Téléobservation pour la gestion des parcs nationaux : le cas de la Comoé",
    type: "article",
    summary: "Comment les images satellites aident les gardes du parc national de la Comoé à lutter contre le braconnage et la déforestation.",
    content: `## Le parc national de la Comoé en danger

Le parc national de la Comoé, classé au patrimoine mondial de l'UNESCO depuis 1983, fait face à des menaces croissantes : braconnage, déforestation aux limites du parc et braconnage illégal. Les gardes, peu nombreux et mal équipés, peinent à couvrir les 11 500 km² du parc.

## L'apport de la télédétection

Depuis 2024, la Fondation Eburnie Space collabore avec les autorités du parc pour utiliser les images satellites comme outil de surveillance :

- **Détection nocturne** : Les images Sentinel-2 en mode nuit détectent les feux de camp des braconniers
- **Suivi de la végétation** : Le NDVI identifie les zones de déforestation en temps quasi-réel
- **Modélisation prédictive** : Les patterns historiques prédisent les zones à risque

## Résultats

En 18 mois d'utilisation :
- 34% d'augmentation des interceptions de braconniers
- Détection de 12 zones de déforestation clandestine non identifiées auparavant
- Réduction de 20% du temps de patrouille nécessaire

## Défis

- Connectivité internet limitée dans le parc
- Formation continue nécessaire pour les gardes
- Coût des données haute résolution

## Perspectives

Le modèle pourrait être étendu à tous les parcs nationaux de Côte d'Ivoire et partagé avec les pays voisins (Ghana, Guinée, Mali).`,
    daysAgo: 42,
  },

  // ── AADYAH (Côte d'Ivoire, startup) ──
  {
    entitySlug: "aadyah",
    title: "AADYAH lance un service de monitoring forestier par satellite pour l'Afrique de l'Ouest",
    type: "press_release",
    summary: "La startup ivoirienne AADYAH commercialise un service de surveillance des forêts tropicales basé sur l'intelligence artificielle et les données satellitaires.",
    content: `AADYAH, startup basée à Abidjan spécialisée dans l'analyse de données géospatiales, a lancé officiellement son service de monitoring forestier « ForestWatch Africa ».

Le service utilise des algorithmes d'intelligence artificielle entraînés sur des millions d'images satellites pour détecter en temps réel :
- Les défrichements illégaux
- Les feux de forêt
- Les exploitations forestières non autorisées
- Les routes d'accès clandestines

Le service est déjà opérationnel en Côte d'Ivoire, au Ghana et au Liberia, avec des contrats en cours de finalisation au Cameroun et en République Démocratique du Congo.

« Nous perdons chaque année l'équivalent de 300 000 hectares de forêts tropicales en Afrique de l'Ouest. Notre technologie permet de réduire le temps de détection de plusieurs semaines à quelques heures », a expliqué la CEO d'AADYAH.

Le service est proposé en mode SaaS (Software as a Service) avec des tarifs adaptés aux capacités des agences environnementales africaines.`,
    daysAgo: 11,
  },

  // ── ESSTI (Ethiopia) ──
  {
    entitySlug: "essti",
    title: "L'Ethiopie lance son premier satellite de télécommunications",
    type: "press_release",
    summary: "L'Ethiopian Space Science and Technology Institute annonce le lancement d'EthioSat-1, satellite de télécommunications dédié à la connectivité rurale.",
    content: `L'Ethiopian Space Science and Technology Institute (ESSTI) a annoncé le lancement programmé d'EthioSat-1, premier satellite de télécommunications de l'Éthiopie, prévu pour le quatrième trimestre 2027.

EthioSat-1 sera positionné en orbite géostationnaire à 48° Est et fournira :
- Connectivité broadband pour 5 000 villages ruraux non desservis par la fibre
- Services de télévision directe pour 20 millions de foyers
- Backhaul mobile pour les opérateurs télécoms dans les zones reculées

Ce satellite, d'une capacité de 24 répéteurs en bande Ku et Ka, sera construit par un consortium sino-éthiopien avec un transfert de technologie prévu.

« L'Éthiopie a 120 millions d'habitants, dont 80% vivent en zone rurale. EthioSat-1 révolutionnera la connectivité de notre pays », a déclaré le Directeur de l'ESSTI.`,
    daysAgo: 19,
  },

  // ── AASE (Tunisia, upcoming) ──
  {
    entitySlug: "essti",
    title: "Coopération éthio-marocaine en matière de formation spatiale",
    type: "announcement",
    summary: "L'ESSTI et l'UM6P signent un accord de partenariat pour la formation conjointe d'ingénieurs spatiaux éthiopiens au Maroc.",
    content: `L'Ethiopian Space Science and Technology Institute (ESSTI) et l'Université Mohammed VI Polytechnique (UM6P) ont signé un accord de partenariat pour la formation de 30 ingénieurs spatiaux éthiopiens au Maroc.

Le programme comprend :
- Un Master en sciences spatiales à l'UM6P (2 ans)
- Des stages pratiques au Centre Royal de Télédétection Spatiale (CRTS)
- Un programme de doctorat conjoint en télédétection

Les premiers étudiants arriveront au Maroc en septembre 2026. L'accord prévoit également des échanges de chercheurs et le développement de projets de recherche communs.

« Ce partenariat s'inscrit dans la vision de l'AfSA de créer un réseau continental de formation spatiale », a souligné le Recteur de l'UM6P.`,
    daysAgo: 27,
  },

  // ── ASPEX (event organizer) ──
  {
    entitySlug: "aspex",
    title: "Africa Space Expo 2026 : bilan et perspectives",
    type: "report",
    summary: "Bilan de l'édition 2026 de l'Africa Space Expo, le plus grand salon spatial africain, qui a accueilli plus de 5 000 participants.",
    content: `## Résumé

L'Africa Space Expo 2026, tenue du 15 au 17 mai à Abidjan (Côte d'Ivoire), a rassemblé 5 234 participants de 42 pays. C'est l'édition la plus importante depuis la création de l'événement en 2022.

## Chiffres clés

- **5 234 participants** (+45% par rapport à 2025)
- **180 exposants** de 28 pays
- **85 conférences** et panels
- **12 accords de partenariat** signés
- **45 millions de dollars** de contrats annoncés

## Thèmes majeurs

1. **NewSpace africain** : Les startups spatiales africaines ont occupé la place centrale, avec 40 stands dédiés
2. **Observation de la Terre** : Applications pour le développement durable
3. **Connectivité satellitaire** : Solutions pour les zones rurales
4. **Formation** : Besoins et initiatives de renforcement des capacités

## Témoignages

« L'Africa Space Expo est devenue incontournable pour quiconque travaille dans le spatial africain », a déclaré le Directeur de l'ESA.

## Édition 2027

La prochaine édition se tiendra à Nairobi (Kenya) en mai 2027, avec un accent particulier sur le NewSpace et les investissements.`,
    daysAgo: 45,
  },

  // ── New publication types ──

  // ── Long article ──
  {
    entitySlug: "afsa",
    title: "L'Afrique et la conquête spatiale : une histoire de trente ans",
    type: "long_article",
    summary: "Retrace trois décennies d'ambitions spatiales africaines, des premiers satellites aux constellations du NewSpace.",
    content: `## Les débuts (1995-2010)

L'histoire spatiale africaine moderne commence véritablement en 1999, lorsque le Nigeria lance le programme NigeriaSat. Ce satellite d'observation de la Terre, développé en partenariat avec Surrey Satellite Technology, marque le début d'une ère nouvelle pour le continent.

Mais avant même ce jalon, d'autres pays avaient posé les bases. L'Afrique du Sud, avec sa SANSA, disposait déjà d'infrastructures de réception et de traitement de données satellitaires depuis les années 1980. L'Algérie avait lancé Alsat-1 en 2002, devenant le premier pays africain à mettre en orbite un satellite avec l'aide de l'Agence Spatiale Européenne.

## L'ère du NewSpace (2010-2020)

La révolution du NewSpace a transformé le paysage. Les CubeSats et les nano-satellites ont rendu l'accès à l'espace abordable pour des pays qui n'auraient jamais pu se permettre un satellite traditionnel.

Le Rwanda a lancé RwaSat-1 en 2019, le Ghana a suivi avec GhanaSat-1, et le Kenya avec Taifa-1 en 2023. Chaque lancement a été un moment de fierté nationale, démontrant que l'espace n'est plus le privilège de quelques grandes puissances.

## Les défis persistants

Malgré ces progrès, plusieurs défis demeurent :
- La dépendance technologique vis-à-vis des partenaires extérieurs
- La fuite des cerveaux : 30% des ingénieurs spatiaux africains travaillent hors du continent
- Le financement insuffisant de la recherche fondamentale
- L'absence de cadre réglementaire harmonisé

## Perspectives 2030

L'AfSA prévoit que d'ici 2030, le continent comptera plus de 100 satellites actifs, 15 agences spatiales nationales opérationnelles et un écosystème industriel capable de produire en本地 60% des composants nécessaires.

La clé du succès réside dans la coopération régionale, la formation des jeunes talents et l'investissement dans les infrastructures de recherche.`,
    author: "Rédaction Africa Space",
    daysAgo: 50,
  },

  // ── Scientific publication ──
  {
    entitySlug: "sansa",
    title: "Cartographie de la désertification au Sahel par imagerie Sentinel-2 : une approche multi-temporelle",
    type: "scientific",
    summary: "Étude de la dynamique de désertification dans la bande sahélienne à partir de données Sentinel-2 sur la période 2016-2025.",
    content: `## Résumé

Cette étude présente une analyse multi-temporelle de la désertification au Sahel en utilisant les données Sentinel-2 sur la période 2016-2025. Les résultats montrent une accélération significative de la dégradation des terres dans certaines zones, avec des variations régionales importantes.

## Introduction

La désertification au Sahel constitue l'une des crises environnementales les plus graves du continent africain. Affectant plus de 200 millions de personnes, elle menace la sécurité alimentaire, la stabilité sociale et l'économie de la région.

## Méthodologie

Nous avons utilisé les images Sentinel-2 (résolution 10m) pour calculer :
- L'Indice de Végétation par Différence Normalisée (NDVI)
- L'Indice de Surface Nue (BSI)
- L'Indice de Sécheresse Végétale (VDI)

Les données ont été traitées mensuellement sur la période 2016-2025, couvrant une superficie totale de 5,4 millions de km².

## Résultats

1. **Tendances générales** : Le NDVI moyen a diminué de 8,2% sur la période d'étude
2. **Hotspots** : Le nord du Mali, le sud du Niger et l'est du Tchad montrent les plus fortes dégradations
3. **Saisonnalité** : La marge entre saison humide et saison sèche s'est réduite de 35%
4. **Corrélation pluviométrique** : Les variations du NDVI suivent les précipitations avec un décalage de 2-3 semaines

## Discussion

Les résultats confirment l'accélération de la désertification, mais révèlent également des zones de régénération naturelle, notamment au Sénégal et au Burkina Faso, où des programmes de reboisement ont montré leur efficacité.

## Conclusion

L'imagerie Sentinel-2 offre un outil puissant et gratuit pour le suivi de la désertification. Nous recommandons la mise en place d'un système de veille satellitaire permanent au niveau régional.`,
    author: "Dr. Amadou Diallo, Prof. Sarah van der Merwe",
    metadata: {
      authors: ["Amadou Diallo", "Sarah van der Merwe", "Ibrahim Traoré"],
      institution: "South African National Space Agency (SANSA)",
      doi: "10.1016/j.rse.2026.113045",
      keywords: ["désertification", "Sentinel-2", "NDVI", "Sahel", "télédétection"],
    },
    daysAgo: 60,
  },

  // ── Photo album ──
  {
    entitySlug: "crts",
    title: "Le CRTS en images : coulisses du Centre Royal de Télédétection Spatiale",
    type: "photo_album",
    summary: "Galerie de photos montrant les installations, les équipes et les activities du CRTS à Rabat.",
    content: "Découvrez les coulisses du Centre Royal de Télédétection Spatiale du Maroc, l'un des centres de référence en Afrique pour la formation et la recherche en télédétection.",
    imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200",
    metadata: {
      images: [
        { url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800", caption: "Vue aérienne des installations du CRTS" },
        { url: "https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?w=800", caption: "Salle de contrôle satellite" },
        { url: "https://images.unsplash.com/photo-1454789548928-9efd52dc4031?w=800", caption: "Formation des chercheurs" },
        { url: "https://images.unsplash.com/photo-1614728263952-84ea256f9679?w=800", caption: "Antenne de réception" },
        { url: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=800", caption: "Lancement satellite" },
        { url: "https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?w=800", caption: "Équipe technique" },
      ],
    },
    daysAgo: 33,
  },

  // ── Video ──
  {
    entitySlug: "spaceinafrica",
    title: "Conférence : Le futur du NewSpace africain",
    type: "video",
    summary: "Retour vidéo sur la conférence plénière de l'Africa Space Expo 2026 sur l'avenir du NewSpace africain.",
    content: "Conférence plénière de l'Africa Space Expo 2026 réunissant les directeurs des principales agences spatiales africaines pour discuter de l'avenir du NewSpace continental.",
    imageUrl: "https://images.unsplash.com/photo-1517976487492-5750f3195933?w=1200",
    metadata: {
      embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
      platform: "youtube",
      duration: "45:30",
    },
    daysAgo: 44,
  },
];

async function main() {
  console.log("\n📰 Seed publications\n");

  let inserted = 0;
  let skipped = 0;
  let notFound = 0;
  const errors: string[] = [];

  //缓存 des entités par slug
  const entityCache = new Map<string, string>(); // slug -> id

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

  for (const pub of PUBLICATIONS) {
    const entityId = await getEntityId(pub.entitySlug);
    if (!entityId) {
      notFound++;
      console.log(`  ✗ Entité slug="${pub.entitySlug}" introuvable — skip "${pub.title}"`);
      continue;
    }

    // Idempotency: skip if this exact title already exists for this entity
    const [already] = await db
      .select({ id: publication.id })
      .from(publication)
      .where(and(eq(publication.entityId, entityId), eq(publication.title, pub.title)))
      .limit(1);
    if (already) {
      skipped++;
      continue;
    }

    const baseSlug = slugify(pub.title);
    let slug = baseSlug;
    let i = 2;
    while (true) {
      const [existing] = await db
        .select({ id: publication.id })
        .from(publication)
        .where(eq(publication.slug, slug))
        .limit(1);
      if (!existing) break;
      slug = `${baseSlug}-${i++}`;
    }

    const publishedAt = new Date(Date.now() - pub.daysAgo * 24 * 60 * 60 * 1000);

    try {
      const [created] = await db
        .insert(publication)
        .values({
          id: newId("publication"),
          entityId,
          title: pub.title,
          slug,
          type: pub.type,
          summary: pub.summary,
          content: pub.content,
          author: pub.author ?? null,
          imageUrl: pub.imageUrl ?? null,
          lang: pub.lang ?? "fr",
          publishedAt,
          status: "approved",
          metadata: pub.metadata ?? null,
        })
        .onConflictDoNothing({ target: publication.slug })
        .returning({ id: publication.id });

      if (created) {
        inserted++;
        console.log(`  [+] ${pub.type.padEnd(15)} ${pub.title.slice(0, 60)}`);
      } else {
        skipped++;
      }
    } catch (err) {
      errors.push(`${pub.title}: ${err}`);
    }
  }

  const totals = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(publication);

  console.log("\n── Récapitulatif ──");
  console.log(`  Insérées  : ${inserted}`);
  console.log(`  Ignorées  : ${skipped}`);
  console.log(`  Introuvables : ${notFound}`);
  if (errors.length) {
    console.log(`  Erreurs   : ${errors.length}`);
    for (const e of errors) console.log(`    ✗ ${e}`);
  }
  console.log(`  Total en base : ${totals[0]?.count ?? 0} publications`);

  await pool.end();
}

main().catch(async (err) => {
  console.error("❌ Seed publications échoué :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
