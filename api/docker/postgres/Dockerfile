# Postgres 16 + PostGIS 3.4 + pgvector.
# PostGIS pour la carte (coordonnées des entités), pgvector pour la
# recherche sémantique future (suggestions de partenariats, V3).
FROM postgis/postgis:16-3.4

RUN apt-get update \
    && apt-get install -y --no-install-recommends postgresql-16-pgvector \
    && rm -rf /var/lib/apt/lists/*
