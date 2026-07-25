-- Extensions Postgres requises, appliquées AVANT les migrations Drizzle.
-- postgis  : géolocalisation des entités et événements (carte).
-- vector   : recherche sémantique future (suggestions de partenariats, V3).
-- pg_trgm  : suggestions de recherche approchée (RM-ANN, "recherches voisines").
-- unaccent : recherche insensible aux accents.
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
