/**
 * Transformation des données ASPEX JSON vers le format AfricaSpace.
 *
 * Lit les 6 fichiers JSON extraits, applique les mappings :
 *   - Catégorie → entityType enum
 *   - Domaine → sector enum
 *   - Nom pays → ISO-3166-1 alpha-2
 *   - Nom continent → standard
 *   - Type d'événement → eventType enum
 *
 * Sortie : 3 fichiers JSON prêts pour l'import Drizzle.
 *   - entities-transformed.json
 *   - events-transformed.json
 *   - team-members.json
 */

import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

const DATA_DIR = join(import.meta.dir, "data");

// ─── MAPPINGS ───────────────────────────────────────────────────

const CATEGORY_TO_TYPE: Record<string, string> = {
  "Agence spatiale": "gov_agency",
  "Startup / NewSpace": "startup",
  "Entreprise privée": "private_company",
  "Données / Géospatial": "private_company",
  "Centre de recherche": "research_lab",
  "Université": "university",
  "Org. intergouvernementale": "international_org",
  "Fondation / ONG": "ngo",
  "Cluster / Parc techno": "ngo",
  "Incubateur / Accélérateur": "ngo",
  "Opérateur satellite": "private_company",
  "Fabricant composants": "private_company",
  "Fonds d'investissement": "ngo",
  "Entreprise de lancement": "private_company",
  "PME / Services spatiaux": "private_company",
  "Infrastructure spatiale": "gov_agency",
};

const DOMAIN_TO_SECTOR: Record<string, string> = {
  "Observation terrestre": "earth_observation",
  "Télécommunications": "telecom",
  "Navigation": "navigation",
  "Exploration spatiale": "exploration",
  "Services de lancement": "launch_services",
  "Éducation / Formation": "education",
  "Défense": "defense",
  "Données": "earth_observation",
  "Géospatial": "earth_observation",
  "Propulsion": "exploration",
  "Nanosatellites": "earth_observation",
  "IoT": "telecom",
  "IA": "earth_observation",
  "AIS": "telecom",
  "ADS-B": "earth_observation",
  "IoT spatial": "telecom",
  "Imagerie": "earth_observation",
  "Cartographie": "earth_observation",
  "Télédétection": "earth_observation",
};

const EVENT_TYPE_MAP: Record<string, string> = {
  "Salon continental spatial B2B/B2G": "salon",
  "Salon international": "salon",
  "Salon": "salon",
  "Conférence": "conference",
  "Conference": "conference",
  "Forum": "conference",
  "Hackathon": "hackathon",
  "Compétition": "competition",
  "Competition": "competition",
  "Formation": "training",
  "Mission spatiale": "launch",
  "Lancement": "launch",
  "Institutionnel": "institutional",
};

/** Mapping noms de pays complets → ISO-3166-1 alpha-2 */
const COUNTRY_TO_ISO: Record<string, string> = {
  // Afrique
  "Afrique du Sud": "ZA", "Nigeria": "NG", "Kenya": "KE", "Égypte": "EG",
  "Egypte": "EG", "Ghana": "GH", "Rwanda": "RW", "Éthiopie": "ET",
  "Ethiopie": "ET", "Zimbabwe": "ZW", "Maroc": "MA", "Algérie": "DZ",
  "Algerie": "DZ", "Sénégal": "SN", "Senegal": "SN", "Angola": "AO",
  "Tanzanie": "TZ", "Ouganda": "UG", "Cameroun": "CM", "Côte d'Ivoire": "CI",
  "Cote d'Ivoire": "CI", "Tunisie": "TN", "Botswana": "BW", "Mozambique": "MZ",
  "Zambie": "ZM", "Niger": "NE", "Mali": "ML", "Burkina Faso": "BF",
  "Guinée": "GN", "Guinee": "GN", "Madagascar": "MG", "RD Congo": "CD",
  "République démocratique du Congo": "CD", "République du Congo": "CG",
  "République Congo": "CG", "Congo": "CG", "Gabon": "GA", "Namibie": "NA",
  "Namibia": "NA", "Libye": "LY", "Liban": "LB", "Soudan": "SD",
  "Soudan du Sud": "SS", "Tchad": "TD", "Somalie": "SO", "Érythrée": "ER",
  "Erythree": "ER", "Djibouti": "DJ", "Comores": "KM", "Maurice": "MU",
  "Île Maurice": "MU", "Seychelles": "SC", "Cap-Vert": "CV", "Cabo Verde": "CV",
  "Lesotho": "LS", "Eswatini": "SZ", "Swaziland": "SZ", "Malawi": "MW",
  "Burundi": "BI", "République centrafricaine": "CF", "Centrafrique": "CF",
  "Guinée-Bissau": "GW", "Guinee-Bissau": "GW", "Sierra Leone": "SL",
  "Liberia": "LR", "Togo": "TG", "Bénin": "BJ", "Benin": "BJ",
  "Gambie": "GM", "Gambia": "GM", "Guinée équatoriale": "GQ",
  "Guinee equatoriale": "GQ", "São Tomé-et-Príncipe": "ST",
  // Amériques
  "États-Unis": "US", "Etats-Unis": "US", "USA": "US", "États Unis": "US",
  "Canada": "CA", "Brésil": "BR", "Bresil": "BR", "Mexique": "MX",
  "Argentine": "AR", "Colombie": "CO", "Chili": "CL", "Pérou": "PE",
  "Perou": "PE", "Équateur": "EC", "Equateur": "EC", "Venezuela": "VE",
  "Bolivie": "BO", "Paraguay": "PY", "Uruguay": "UY", "Costa Rica": "CR",
  "Panama": "PA", "Guatemala": "GT", "Honduras": "HN", "El Salvador": "SV",
  "Nicaragua": "NI", "Cuba": "CU", "Haïti": "HT", "Haiti": "HT",
  "République dominicaine": "DO", "Trinidad et Tobago": "TT",
  "Jamaïque": "JM", "Jamaique": "JM", "Barbade": "BB",
  // Europe
  "France": "FR", "Allemagne": "DE", "Royaume-Uni": "GB", "UK": "GB",
  "Royaume Uni": "GB", "Italie": "IT", "Espagne": "ES", "Pays-Bas": "NL",
  "Pays Bas": "NL", "Belgique": "BE", "Suisse": "CH", "Suède": "SE",
  "Suede": "SE", "Norvège": "NO", "Norvege": "NO", "Finlande": "FI",
  "Danemark": "DK", "Pologne": "PL", "Portugal": "PT", "Autriche": "AT",
  "Irlande": "IE", "Grèce": "GR", "Grece": "GR", "Tchéquie": "CZ",
  "Tchequie": "CZ", "Roumanie": "RO", "Hongrie": "HU", "Bulgarie": "BG",
  "Croatie": "HR", "Slovénie": "SI", "Slovenie": "SI", "Slovaquie": "SK",
  "Estonie": "EE", "Lettonie": "LV", "Lituanie": "LT",
  "Luxembourg": "LU", "Chypre": "CY", "Malte": "MT", "Islande": "IS",
  "Serbie": "RS", "Monténégro": "ME", "Montenegro": "ME", "Albanie": "AL",
  "Macédoine du Nord": "MK", "Bosnie-Herzégovine": "BA", "Kosovo": "XK",
  "Ukraine": "UA", "Biélorussie": "BY", "Russie": "RU",
  // Asie
  "Chine": "CN", "Japon": "JP", "Inde": "IN", "Corée du Sud": "KR",
  "Coree du Sud": "KR", "Corée du Nord": "KP", "Coree du Nord": "KP",
  "Indonésie": "ID", "Indonesie": "ID", "Thaïlande": "TH", "Thailande": "TH",
  "Viêt Nam": "VN", "Viet Nam": "VN", "Vietnam": "VN", "Malaisie": "MY",
  "Malaysia": "MY", "Singapour": "SG", "Singapore": "SG", "Philippines": "PH",
  "Taïwan": "TW", "Taiwan": "TW", "Bangladesh": "BD", "Pakistan": "PK",
  "Sri Lanka": "LK", "Népal": "NP", "Nepal": "NP", "Myanmar": "MM",
  "Cambodge": "KH", "Laos": "LA", "Mongolie": "MN", "Kazakhstan": "KZ",
  "Ouzbékistan": "UZ", "Azerbaïdjan": "AZ", "Azerbadjan": "AZ",
  "Géorgie": "GE", "Georgie": "GE", "Arménie": "AM", "Armenie": "AM",
  "Turquie": "TR", "Israel": "IL", "Israël": "IL", "Émirats arabes unis": "AE",
  "Emirats arabes unis": "AE", "EAU": "AE", "Arabie saoudite": "SA",
  "Arabie Saoudite": "SA", "Qatar": "QA", "Koweït": "KW", "Koweit": "KW",
  "Bahreïn": "BH", "Bahrain": "BH", "Oman": "OM", "Jordanie": "JO",
  "Irak": "IQ", "Iran": "IR", "Syrie": "SY",
  // Océanie
  "Australie": "AU", "Nouvelle-Zélande": "NZ", "Nouvelle Zelande": "NZ",
  "Fidji": "FJ", "Papouasie-Nouvelle-Guinée": "PG",
  // Multilatéral / Organisations
  "Multilatéral": "INT", "Multilateral": "INT", "International": "INT",
  "Union Européenne": "INT", "Union Europeenne": "INT",
};

/** Mapping noms de continents → standard */
const CONTINENT_MAP: Record<string, string> = {
  "AFRIQUE": "Africa",
  "AMÉRIQUES": "Americas",
  "AMERIQUES": "Americas",
  "EUROPE": "Europe",
  "ASIE": "Asia",
  "MOYEN-ORIENT": "Middle East",
  "MOYEN ORIENT": "Middle East",
  "OCÉANIE": "Oceania",
  "OCEANIE": "Oceania",
  "MULTILATÉRAL": "International",
  "MULTILATERAL": "International",
  "EURASIE": "Eurasia",
};

// ─── FONCTIONS UTILITAIRES ──────────────────────────────────────

function generateId(prefix: string, index: number): string {
  return `${prefix}_${String(index).padStart(6, "0")}`;
}

function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80);
}

function mapCategory(category: string | null): string {
  if (!category) return "private_company";
  return CATEGORY_TO_TYPE[category] || "private_company";
}

function mapDomainToSectors(domain: string | null): string[] {
  if (!domain) return ["earth_observation"];

  const sectors: string[] = [];
  const lowerDomain = domain.toLowerCase();

  for (const [key, value] of Object.entries(DOMAIN_TO_SECTOR)) {
    if (lowerDomain.includes(key.toLowerCase())) {
      if (!sectors.includes(value)) {
        sectors.push(value);
      }
    }
  }

  return sectors.length > 0 ? sectors : ["earth_observation"];
}

function mapCountryToISO(country: string | null): string {
  if (!country) return "XX";
  // Essayer le mapping direct
  if (COUNTRY_TO_ISO[country]) return COUNTRY_TO_ISO[country];
  // Essayer en minuscules
  const lower = country.toLowerCase();
  for (const [name, iso] of Object.entries(COUNTRY_TO_ISO)) {
    if (name.toLowerCase() === lower) return iso;
  }
  // Si c'est déjà un code ISO (2 lettres)
  if (/^[A-Z]{2}$/.test(country)) return country;
  return "XX";
}

function mapContinent(continent: string | null): string {
  if (!continent) return "Unknown";
  return CONTINENT_MAP[continent.toUpperCase()] || continent;
}

function mapEventType(type: string | null): string {
  if (!type) return "conference";

  for (const [key, value] of Object.entries(EVENT_TYPE_MAP)) {
    if (type.toLowerCase().includes(key.toLowerCase())) {
      return value;
    }
  }

  return "conference";
}

function parseDate(dateStr: string | null): { start: string | null; end: string | null } {
  if (!dateStr) return { start: null, end: null };

  const monthMap: Record<string, number> = {
    "janvier": 1, "février": 2, "mars": 3, "avril": 4,
    "mai": 5, "juin": 6, "juillet": 7, "août": 8,
    "septembre": 9, "octobre": 10, "novembre": 11, "décembre": 12,
    "january": 1, "february": 2, "march": 3, "april": 4,
    "may": 5, "june": 6, "july": 7, "august": 8,
    "september": 9, "october": 10, "november": 11, "december": 12,
  };

  let month = 1;
  let year = 2026;

  for (const [name, num] of Object.entries(monthMap)) {
    if (dateStr.toLowerCase().includes(name)) {
      month = num;
      break;
    }
  }

  const yearMatch = dateStr.match(/\d{4}/);
  if (yearMatch) {
    year = parseInt(yearMatch[0]);
  }

  // Pattern multi-jours : "17-18-19 septembre 2026"
  const multiDayMatch = dateStr.match(/(\d{1,2})[-–](\d{1,2})[-–](\d{1,2})/);
  if (multiDayMatch) {
    const startDay = parseInt(multiDayMatch[1]!);
    const endDay = parseInt(multiDayMatch[3]!);
    return {
      start: `${year}-${String(month).padStart(2, "0")}-${String(startDay).padStart(2, "0")}`,
      end: `${year}-${String(month).padStart(2, "0")}-${String(endDay).padStart(2, "0")}`,
    };
  }

  // Pattern range : "2-5 mars 2026"
  const rangeMatch = dateStr.match(/(\d{1,2})[-–](\d{1,2})\s/);
  if (rangeMatch) {
    const startDay = parseInt(rangeMatch[1]!);
    const endDay = parseInt(rangeMatch[2]!);
    return {
      start: `${year}-${String(month).padStart(2, "0")}-${String(startDay).padStart(2, "0")}`,
      end: `${year}-${String(month).padStart(2, "0")}-${String(endDay).padStart(2, "0")}`,
    };
  }

  // Un seul jour
  const singleDayMatch = dateStr.match(/(\d{1,2})\s/);
  if (singleDayMatch) {
    const day = parseInt(singleDayMatch[1]!);
    return {
      start: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      end: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    };
  }

  return { start: `${year}-01-01`, end: null };
}

function parseSocialLinks(socialStr: string | null): Record<string, string> {
  if (!socialStr) return {};

  const links: Record<string, string> = {};
  const parts = socialStr.split("|").map((s) => s.trim());

  for (const part of parts) {
    if (!part) continue;
    if (part.includes("linkedin.com")) {
      links.linkedin = part;
    } else if (part.includes("twitter.com") || part.includes("x.com")) {
      links.twitter = part;
    } else if (part.includes("facebook.com")) {
      links.facebook = part;
    } else if (part.includes("youtube.com")) {
      links.youtube = part;
    } else if (part.includes("instagram.com")) {
      links.instagram = part;
    }
  }

  return links;
}

function cleanEmail(email: string | null): string | null {
  if (!email) return null;
  email = email.trim().toLowerCase();
  if (email.includes("@") && email.includes(".") && email.length < 100) {
    return email;
  }
  return null;
}

function cleanUrl(url: string | null): string | null {
  if (!url) return null;
  url = url.trim();
  if (url === "–" || url === "-" || url === "N/A" || url === "n/a") return null;
  if (url && !url.startsWith("http")) {
    url = `https://${url}`;
  }
  return url;
}

function cleanPhone(phone: string | null): string | null {
  if (!phone) return null;
  phone = phone.trim();
  if (phone === "–" || phone === "-" || phone === "N/A") return null;
  return phone;
}

// ─── TRANSFORMATION DES ENTITÉS ─────────────────────────────────

interface RawEntity {
  externalRef: string;
  source: string | null;
  continent: string | null;
  country: string | null;
  city: string | null;
  category: string | null;
  name: string | null;
  acronym: string | null;
  status: string | null;
  foundedYear: number | null;
  domain: string | null;
  description: string | null;
  websiteUrl: string | null;
  email: string | null;
  leaders: string | null;
  phone: string | null;
  socialLinksRaw: string | null;
  ca: number | null;
  employees: number | null;
  rdBudget: number | null;
  patents: number | null;
  valuation: number | null;
  worldRanking: number | null;
  founders: string | null;
  funding: string | null;
  milestones: string | null;
  lat: number | null;
  lon: number | null;
  depth: string | null;
}

interface TransformedEntity {
  id: string;
  externalRef: string;
  slug: string;
  name: string;
  acronym: string | null;
  country: string;
  continent: string;
  type: string;
  sectors: string[];
  languages: string[];
  shortBio: string | null;
  description: string | null;
  website: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  socialLinks: Record<string, string>;
  foundedYear: number | null;
  staff: number | null;
  budget: string | null;
  verified: boolean;
  asaCertified: boolean;
  plan: string;
  coordinates: { lat: number; lng: number } | null;
  showCoordinates: boolean;
  createdAt: string;
}

function transformEntity(raw: RawEntity, index: number): TransformedEntity {
  const type = mapCategory(raw.category);
  const sectors = mapDomainToSectors(raw.domain);
  const country = mapCountryToISO(raw.country);
  const continent = mapContinent(raw.continent);
  const socialLinks = parseSocialLinks(raw.socialLinksRaw);
  const email = cleanEmail(raw.email);
  const website = cleanUrl(raw.websiteUrl);
  const phone = cleanPhone(raw.phone);

  // Vérification du statut
  const verified = raw.status === "Active" || raw.status === "Actif" || raw.status === "active";

  // ID et slug
  const id = generateId("ent", index);
  const slug = slugify(raw.acronym ?? raw.name ?? `entity-${index}`);

  // Bio courte (max 160 car.)
  let shortBio: string | null = null;
  if (raw.description) {
    shortBio = raw.description.substring(0, 160);
    if (raw.description.length > 160) shortBio += "...";
  }

  // Budget formaté
  let budget: string | null = null;
  if (raw.ca) {
    budget = `${raw.ca} MUSD`;
  } else if (raw.rdBudget) {
    budget = `${raw.rdBudget} MUSD (R&D)`;
  }

  // Adresse
  const address = raw.city ? `${raw.city}, ${raw.country || ""}` : null;

  // Coordonnées
  const coordinates = raw.lat && raw.lon
    ? { lat: raw.lat, lng: raw.lon }
    : null;

  // Langues (déduites du pays)
  const languages: string[] = [];
  if (country === "FR" || country === "BE" || country === "CH" || country === "SN" ||
      country === "CI" || country === "MA" || country === "TN" || country === "DZ" ||
      country === "CM" || country === "GA" || country === "CG" || country === "ML" ||
      country === "BF" || country === "NE" || country === "TD" || country === "MG" ||
      country === "RW" || country === "BI") {
    languages.push("fr");
  }
  if (["US", "GB", "CA", "AU", "NZ", "IE", "SG", "KE", "GH", "ZA", "NG", "ET", "TZ", "RW"].includes(country)) {
    languages.push("en");
  }
  if (["EG", "DZ", "MA", "TN", "LY", "SD", "IQ", "SA", "AE", "QA", "KW", "BH", "OM", "JO", "SY"].includes(country)) {
    languages.push("ar");
  }
  if (["BR", "PT", "AO", "MZ", "CV", "ST", "GW", "TL"].includes(country)) {
    languages.push("pt");
  }

  return {
    id,
    externalRef: raw.externalRef,
    slug,
    name: raw.name || "Unknown Entity",
    acronym: raw.acronym,
    country,
    continent,
    type,
    sectors,
    languages,
    shortBio,
    description: raw.description,
    website,
    contactEmail: email,
    contactPhone: phone,
    address,
    socialLinks,
    foundedYear: raw.foundedYear,
    staff: raw.employees,
    budget,
    verified,
    asaCertified: false,
    plan: "free",
    coordinates,
    showCoordinates: coordinates !== null,
    createdAt: new Date().toISOString(),
  };
}

// ─── TRANSFORMATION DES ÉVÉNEMENTS ──────────────────────────────

interface RawEvent {
  region: string | null;
  number: number | null;
  name: string | null;
  acronym: string | null;
  dates: string | null;
  location: string | null;
  regionCountry: string | null;
  type: string | null;
  organizer: string | null;
  attendees: string | null;
  theme: string | null;
  relevance: string | null;
  websiteUrl: string | null;
  source: string | null;
}

interface TransformedEvent {
  id: string;
  title: string;
  type: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  location: string | null;
  isVirtual: boolean;
  liveUrl: string | null;
  publisher: string;
  status: string;
  organizer: string | null;
  lang: string;
  registrationUrl: string | null;
  tags: string[];
  createdAt: string;
}

function transformEvent(raw: RawEvent, index: number): TransformedEvent {
  const type = mapEventType(raw.type);
  const { start, end } = parseDate(raw.dates);
  const url = cleanUrl(raw.websiteUrl);

  // Tags basés sur la région et le type
  const tags: string[] = [];
  if (raw.region) {
    const r = raw.region.toLowerCase();
    if (r.includes("afrique")) tags.push("african");
    if (r.includes("monde")) tags.push("global");
  }
  if (type === "salon" || type === "conference") tags.push("networking");

  return {
    id: generateId("evt", index),
    title: raw.name || "Unknown Event",
    type,
    description: raw.theme || raw.relevance || null,
    startDate: start,
    endDate: end,
    location: raw.location,
    isVirtual: false,
    liveUrl: null,
    publisher: "entity",
    status: "approved",
    organizer: raw.organizer,
    lang: "fr",
    registrationUrl: url,
    tags,
    createdAt: new Date().toISOString(),
  };
}

// ─── EXTRACTION DES TEAM MEMBERS ────────────────────────────────

interface TeamMember {
  entityId: string;
  entityExternalRef: string;
  name: string;
  title: string | null;
}

function isLikelyPersonName(name: string): boolean {
  // Rejeter les noms trop courts ou qui ressemblent à des descriptions
  if (name.length < 3 || name.length > 80) return false;

  // Rejeter les entrées qui contiennent des mots-clés de description
  const descKeywords = [
    "propulsion", "satellite", "nanosatellite", "cubesat", "fournisseur",
    "technologie", "solution", "service", "système", " plateforme",
    "innovation", "développement", "recherche", "conception", "fabrication",
    "opérateur", "prestataire", "consultant", "chef", "directeur",
    "responsable", "manager", "coordonnateur", "spécialiste",
    "engineer", "scientist", "technician", "provider", "supplier",
    "platform", "system", "solution", "service", "technology",
    "development", "research", "design", "manufacturing",
    "top", "leader", "pioneer", "expert", "alumni",
  ];

  const lowerName = name.toLowerCase();
  for (const kw of descKeywords) {
    if (lowerName.includes(kw)) return false;
  }

  // Doit contenir au moins un espace (nom + prénom) ou être un nom reconnu
  // Accepter les noms avec parenthèses (titres)
  const cleanName = name.replace(/\([^)]+\)/g, "").trim();
  if (cleanName.split(/\s+/).length < 1) return false;

  // Rejeter les noms qui commencent par une minuscule (probablement une description)
  if (/^[a-z]/.test(cleanName) && !/^[A-Z]/.test(cleanName)) return false;

  return true;
}

function extractTeamMembers(
  rawEntities: RawEntity[],
  transformedEntities: TransformedEntity[]
): TeamMember[] {
  const members: TeamMember[] = [];

  for (const raw of rawEntities) {
    if (!raw.leaders) continue;

    const transformed = transformedEntities.find(
      (e) => e.externalRef === raw.externalRef
    );
    if (!transformed) continue;

    // Séparer les leaders par | ou , seulement si c'est une liste
    const leaders = raw.leaders.includes("|")
      ? raw.leaders.split("|").map((l) => l.trim())
      : raw.leaders.split(",").map((l) => l.trim());

    for (const leader of leaders) {
      if (!leader || leader.length < 3) continue;

      // Extraire le titre entre parenthèses s'il existe
      const titleMatch = leader.match(/\(([^)]+)\)/);
      const title = titleMatch ? titleMatch[1] : null;
      const name = title
        ? leader.replace(/\([^)]+\)/, "").trim()
        : leader;

      if (name.length < 3) continue;
      if (!isLikelyPersonName(name)) continue;

      members.push({
        entityId: transformed.id,
        entityExternalRef: raw.externalRef,
        name,
        title: title ?? null,
      });
    }
  }

  return members;
}

// ─── DÉDUPLICATION ──────────────────────────────────────────────

function deduplicateEntities(entities: RawEntity[]): RawEntity[] {
  const seen = new Map<string, RawEntity>();

  for (const entity of entities) {
    const key = entity.externalRef;
    if (!seen.has(key)) {
      seen.set(key, entity);
    } else {
      // Garder la version avec plus de données
      const existing = seen.get(key)!;
      const existingFields = Object.values(existing).filter((v) => v != null && v !== "").length;
      const newFields = Object.values(entity).filter((v) => v != null && v !== "").length;
      if (newFields > existingFields) {
        seen.set(key, entity);
      }
    }
  }

  return Array.from(seen.values());
}

// ─── FONCTION PRINCIPALE ────────────────────────────────────────

function main() {
  console.log("🔄 Transformation des données ASPEX...\n");

  // 1. Lire les données brutes
  const rawEntities: RawEntity[] = JSON.parse(
    readFileSync(join(DATA_DIR, "entities.json"), "utf-8")
  );
  const rawEvents: RawEvent[] = JSON.parse(
    readFileSync(join(DATA_DIR, "events.json"), "utf-8")
  );

  console.log(`📥 Données brutes :`);
  console.log(`   - ${rawEntities.length} entités`);
  console.log(`   - ${rawEvents.length} événements\n`);

  // 2. Dédupliquer les entités
  const uniqueEntities = deduplicateEntities(rawEntities);
  console.log(`🔍 Après déduplication : ${uniqueEntities.length} entités uniques\n`);

  // 3. Transformer les entités
  const transformedEntities = uniqueEntities.map((e, i) => transformEntity(e, i));

  // Vérifier les slugs uniques
  const slugCounts = new Map<string, number>();
  for (const e of transformedEntities) {
    const count = slugCounts.get(e.slug) || 0;
    if (count > 0) {
      e.slug = `${e.slug}-${count + 1}`;
    }
    slugCounts.set(e.slug, count + 1);
  }

  writeFileSync(
    join(DATA_DIR, "entities-transformed.json"),
    JSON.stringify(transformedEntities, null, 2),
    "utf-8"
  );
  console.log(`✅ ${transformedEntities.length} entités transformées`);

  // 4. Transformer les événements
  const transformedEvents = rawEvents
    .filter((e) => e.name)
    .map((e, i) => transformEvent(e, i));
  writeFileSync(
    join(DATA_DIR, "events-transformed.json"),
    JSON.stringify(transformedEvents, null, 2),
    "utf-8"
  );
  console.log(`✅ ${transformedEvents.length} événements transformés`);

  // 5. Extraire les team members
  const teamMembers = extractTeamMembers(uniqueEntities, transformedEntities);
  writeFileSync(
    join(DATA_DIR, "team-members.json"),
    JSON.stringify(teamMembers, null, 2),
    "utf-8"
  );
  console.log(`✅ ${teamMembers.length} team members extraits`);

  // 6. Statistiques
  console.log(`\n📊 Statistiques de transformation :`);

  const types = new Map<string, number>();
  for (const e of transformedEntities) {
    types.set(e.type, (types.get(e.type) || 0) + 1);
  }
  console.log(`   Types d'entités :`);
  for (const [type, count] of [...types.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`     ${type}: ${count}`);
  }

  const sectors = new Map<string, number>();
  for (const e of transformedEntities) {
    for (const s of e.sectors) {
      sectors.set(s, (sectors.get(s) || 0) + 1);
    }
  }
  console.log(`   Secteurs :`);
  for (const [sector, count] of [...sectors.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`     ${sector}: ${count}`);
  }

  const countries = new Set(transformedEntities.map((e) => e.country).filter((c) => c !== "XX"));
  console.log(`   Pays uniques : ${countries.size}`);

  const continents = new Map<string, number>();
  for (const e of transformedEntities) {
    continents.set(e.continent, (continents.get(e.continent) || 0) + 1);
  }
  console.log(`   Continents :`);
  for (const [cont, count] of [...continents.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`     ${cont}: ${count}`);
  }

  const eventTypes = new Map<string, number>();
  for (const e of transformedEvents) {
    eventTypes.set(e.type, (eventTypes.get(e.type) || 0) + 1);
  }
  console.log(`   Types d'événements :`);
  for (const [type, count] of [...eventTypes.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`     ${type}: ${count}`);
  }

  // Entités avec/sans coordonnées
  const withCoords = transformedEntities.filter((e) => e.coordinates).length;
  const withEmail = transformedEntities.filter((e) => e.contactEmail).length;
  const withWebsite = transformedEntities.filter((e) => e.website).length;
  console.log(`\n   Avec coordonnées : ${withCoords}/${transformedEntities.length}`);
  console.log(`   Avec email : ${withEmail}/${transformedEntities.length}`);
  console.log(`   Avec site web : ${withWebsite}/${transformedEntities.length}`);

  console.log(`\n✅ Transformation terminée !`);
  console.log(`Fichiers générés dans : ${DATA_DIR}`);
}

main();
