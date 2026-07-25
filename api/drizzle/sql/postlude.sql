-- Colonnes et index custom, appliqués APRÈS les migrations Drizzle.
-- Non générables par drizzle-kit (colonne tsvector générée, index GIST/GIN).

-- Recherche plein-texte pondérée (RM-ANN-03 : nom=A, description=B).
-- Cast ::regconfig obligatoire pour que to_tsvector soit IMMUTABLE (exigence
-- d'une colonne générée STORED). Config 'simple' insensible à la casse ; les
-- accents sont gérés côté requête via unaccent. Le filtrage par secteur se fait
-- sur la colonne `sectors`, pas via le plein-texte.
ALTER TABLE entity
  ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('simple'::regconfig, coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(acronym, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(description, '')), 'B') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(short_bio, '')), 'B')
  ) STORED;

CREATE INDEX IF NOT EXISTS entity_search_idx ON entity USING GIN (search_vector);

-- Index géospatiaux (carte, requêtes bbox / proximité).
CREATE INDEX IF NOT EXISTS entity_coordinates_idx ON entity USING GIST (coordinates);
CREATE INDEX IF NOT EXISTS event_coordinates_idx ON event USING GIST (coordinates);

-- Suggestions de recherche approchée sur le nom (RM-ANN "recherches voisines").
CREATE INDEX IF NOT EXISTS entity_name_trgm_idx ON entity USING GIN (name gin_trgm_ops);

-- Index de filtrage courants (F-ANN-02).
CREATE INDEX IF NOT EXISTS entity_country_idx ON entity (country);
CREATE INDEX IF NOT EXISTS entity_type_idx ON entity (type);
CREATE INDEX IF NOT EXISTS entity_verified_idx ON entity (verified);
CREATE INDEX IF NOT EXISTS event_start_date_idx ON event (start_date);
