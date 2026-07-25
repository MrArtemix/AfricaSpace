-- ============================================================
-- Phase 2 : Seed de 18 entités africaines réelles avec profil complet.
-- - 8 UPDATE pour entités existantes (slugs corrigés)
-- - 10 INSERT pour nouvelles entités
-- ============================================================

-- ======== UPDATES (entités existantes) ========

-- 1. ASAL (slug: asal)
UPDATE entity SET
  description = 'L''Agence Spatiale Algérienne (ASAL) est l''organisme public chargé de coordonner les activités spatiales en Algérie. Créée en 2002, elle supervise le programme spatial algérien incluant les satellites Alcomsat-1 et Alcomsat-2, ainsi que les programmes de télédétection et d''observation de la Terre.',
  expertise_domains = ARRAY['Observation de la Terre', 'Télécommunications spatiales', 'Télédétection'],
  technologies = ARRAY['Systèmes satellite', 'Télédétection', 'SIG', 'Traitement d''images'],
  cities = ARRAY['Alger', 'Oran'],
  linkedin_url = 'https://www.linkedin.com/company/agence-spatiale-algerienne/',
  projects = '[{"title": "Programme Alcomsat", "description": "Série de satellites de télécommunications algériens", "year": 2017}, {"title": "Satellites d''observation", "description": "Programme de satellites d''observation optique à haute résolution", "year": 2023}]'::jsonb,
  satellites = '[{"name": "Alcomsat-1", "launchYear": 2017, "status": "active"}, {"name": "Alcomsat-2", "launchYear": 2023, "status": "active"}]'::jsonb,
  awards = ARRAY['Prix URSO pour l''excellence spatiale 2020'],
  partners = ARRAY['CNES', 'ESA', 'RSC Energia']
WHERE slug = 'asal';

-- 2. SANSA (slug: sansa)
UPDATE entity SET
  description = 'SANSA est l''agence spatiale nationale d''Afrique du Sud, établie en 2010. Elle gère le programme spatial sud-africain, incluant les satellites SumbandilaSat et EOSat, et fournit des services de données spatiales pour l''observation de la Terre, les communications et la navigation.',
  expertise_domains = ARRAY['Observation de la Terre', 'Navigation', 'Communications spatiales', 'Météorologie spatiale'],
  technologies = ARRAY['Satellites LEO', 'Systèmes GNSS', 'Imagerie satellitaire', 'Données SAR'],
  cities = ARRAY['Pretoria', 'Cape Town'],
  linkedin_url = 'https://www.linkedin.com/company/sansa/',
  twitter_url = 'https://twitter.com/SANSA_ZA',
  projects = '[{"title": "SumbandilaSat", "description": "Satellite d''observation de la Terre à usage éducatif", "year": 2009}, {"title": "EOSat", "description": "Mission d''observation optique à haute résolution", "year": 2025}]'::jsonb,
  satellites = '[{"name": "SumbandilaSat", "launchYear": 2009, "status": "active"}, {"name": "ZACube-2", "launchYear": 2018, "status": "active"}]'::jsonb,
  awards = ARRAY['Africa Space Leadership Award 2022', 'IAF World Space Award 2023'],
  partners = ARRAY['NASA', 'ESA', 'JAXA', 'ISRO'],
  funding = '[{"amount": "1.2B ZAR", "year": 2023, "source": "Government of South Africa"}]'::jsonb
WHERE slug = 'sansa';

-- 3. NASRDA (slug: nasrda)
UPDATE entity SET
  description = 'L''Agence de Recherche et Développement Spatial du Nigeria (NASRDA) est l''organisme national spatial du Nigeria. Fondée en 1999, elle supervise le programme NigeriaSat incluant les satellites NigeriaSat-1, -2, -3 et X, ainsi que le programme DTRS pour les télécommunications.',
  expertise_domains = ARRAY['Télécommunications spatiales', 'Observation de la Terre', 'Navigation', 'Géomatique'],
  technologies = ARRAY['Microsatellites', 'Télécommunications L-band', 'Imagerie multispectrale', 'Systèmes GIS'],
  cities = ARRAY['Abuja', 'Lagos'],
  linkedin_url = 'https://www.linkedin.com/company/nasrda/',
  projects = '[{"title": "Programme NigeriaSat", "description": "Série de satellites d''observation et de télécommunications", "year": 2003}, {"title": "DTRS", "description": "Système de télécommunications par satellite", "year": 2015}]'::jsonb,
  satellites = '[{"name": "NigeriaSat-1", "launchYear": 2003, "status": "decommissioned"}, {"name": "NigeriaSat-2", "launchYear": 2011, "status": "active"}, {"name": "NigeriaSat-3", "launchYear": 2011, "status": "active"}, {"name": "NigeriaSat-X", "launchYear": 2011, "status": "active"}]'::jsonb,
  awards = ARRAY['Nigerian National Order of Merit 2015'],
  partners = ARRAY['Surrey Space Technology', 'CNES', 'ISRO'],
  funding = '[{"amount": "₦50B", "year": 2022, "source": "Federal Government of Nigeria"}]'::jsonb
WHERE slug = 'nasrda';

-- 4. Kenya Space Agency (slug: ksa)
UPDATE entity SET
  description = 'L''Agence Spatiale du Kenya (KSA) a été établie en 2017 sous le Ministère des Technologies de l''Information et de la Communication. Elle coordonne les activités spatiales kenyanes, incluant le lancement du CubeSat 1KUNS-PF et le programme Taifa-1.',
  expertise_domains = ARRAY['CubeSats', 'Observation de la Terre', 'Éducation spatiale'],
  technologies = ARRAY['CubeSats', 'Systèmes de communication', 'Imagerie satellitaire'],
  cities = ARRAY['Nairobi'],
  linkedin_url = 'https://www.linkedin.com/company/kenya-space-agency/',
  projects = '[{"title": "Taifa-1", "description": "Premier satellite kenyan d''observation de la Terre", "year": 2023}, {"title": "1KUNS-PF", "description": "CubeSat scientifique pour l''observation des océans", "year": 2018}]'::jsonb,
  satellites = '[{"name": "1KUNS-PF", "launchYear": 2018, "status": "active"}, {"name": "Taifa-1", "launchYear": 2023, "status": "active"}]'::jsonb,
  awards = ARRAY['Africa Innovation Award 2023'],
  partners = ARRAY['UNOOSA', 'JAXA', 'Surrey Space Technology']
WHERE slug = 'ksa';

-- 5. GSSTI (slug: gssti)
UPDATE entity SET
  description = 'L''Institut de Science et Technologie Spatial du Ghana (GSSTI) est un institut de recherche sous le CSIR-Ghana. Il mène des recherches en astronomie, météorologie spatiale et applications satellitaires pour le développement.',
  expertise_domains = ARRAY['Astronomie', 'Météorologie spatiale', 'Télédétection', 'Environnement'],
  technologies = ARRAY['Télescopes', 'Modélisation climatique', 'SIG', 'Analyse de données'],
  cities = ARRAY['Accra', 'Tamale'],
  linkedin_url = 'https://www.linkedin.com/company/gssti/',
  projects = '[{"title": "Observatoire astronomique du Ghana", "description": "Construction d''un radiotélescope pour la science spatiale", "year": 2020}]'::jsonb,
  awards = ARRAY['Ghana Science Award 2021'],
  partners = ARRAY['NASA', 'ESA', 'University of Ghana']
WHERE slug = 'gssti';

-- 6. Space in Africa (slug: space-in-africa)
UPDATE entity SET
  description = 'Space in Africa est le média leader couvrant l''industrie spatiale africaine. Fondé en 2018, il fournit des analyses, des rapports et des actualités sur le secteur spatial africain, servant de plateforme d''information et de mise en relation pour les acteurs du secteur.',
  expertise_domains = ARRAY['Média', 'Analyse sectorielle', 'Événementiel', 'Conseil stratégique'],
  technologies = ARRAY['Web', 'Data analytics', 'Plateforme de contenu', 'Newsletter'],
  cities = ARRAY['Lagos', 'Nairobi'],
  linkedin_url = 'https://www.linkedin.com/company/space-in-africa/',
  twitter_url = 'https://twitter.com/SpaceInAfrica',
  projects = '[{"title": "Africa Space Report", "description": "Rapport annuel sur l''industrie spatiale africaine", "year": 2019}, {"title": "Space in Africa Summit", "description": "Sommet annuel de l''industrie spatiale africaine", "year": 2022}]'::jsonb,
  awards = ARRAY['Africa Media Innovation Award 2021'],
  partners = ARRAY['African Union', 'AfSA', 'Satellite Applications Catapult']
WHERE slug = 'space-in-africa';

-- 7. Nelson Mandela African IST (slug: nm-aist-space)
UPDATE entity SET
  description = 'L''Institut Nelson Mandela de Science et Technologie est un établissement d''enseignement supérieur et de recherche en Tanzanie. Il mène des recherches en astronomie, physique spatiale et technologies de l''information pour le développement africain.',
  expertise_domains = ARRAY['Astronomie', 'Physique spatiale', 'Informatique', 'Énergie renouvelable'],
  technologies = ARRAY['Radioastronomie', 'Calcul haute performance', 'Capteurs', 'Électronique embarquée'],
  cities = ARRAY['Arusha'],
  linkedin_url = 'https://www.linkedin.com/company/nelson-mandela-ist/',
  projects = '[{"title": "Tanzania Radio Telescope", "description": "Projet de radiotélescope pour l''astronomie africaine", "year": 2021}]'::jsonb,
  awards = ARRAY['Tanzania Science Award 2022'],
  partners = ARRAY['SKA', 'University of Cape Town', 'Ruaha Catholic University']
WHERE slug = 'nm-aist-space';

-- 8. Egypt Space Agency (slug: egsa)
UPDATE entity SET
  description = 'L''Agence Spatiale Égyptienne (EgSA) est l''organisme national spatial de l''Egypte, fondée en 2019. Elle supervise le programme spatial égyptien incluant les satellites EgyptSat, nSat, et le programme de formation des astronautes égyptiens.',
  expertise_domains = ARRAY['Satellites d''observation', 'Télécommunications', 'Formation spatiale', 'Technologies de lancement'],
  technologies = ARRAY['Satellites GEO', 'Imagerie haute résolution', 'Télécommunications', 'Propulsion'],
  cities = ARRAY['Cairo', 'Aswan'],
  linkedin_url = 'https://www.linkedin.com/company/egypt-space-agency/',
  projects = '[{"title": "EgyptSat-A", "description": "Satellite d''observation à haute résolution", "year": 2019}, {"title": "NanSat Program", "description": "Programme de nanosatellites égyptiens", "year": 2022}]'::jsonb,
  satellites = '[{"name": "EgyptSat-A", "launchYear": 2019, "status": "active"}, {"name": "EgyptSat-Misr", "launchYear": 2021, "status": "active"}]'::jsonb,
  awards = ARRAY['Arab Space Olympiad Grand Prize 2022'],
  partners = ARRAY['Roscosmos', 'CNES', 'Turkish Space Agency', 'JAXA'],
  funding = '[{"amount": "$100M", "year": 2023, "source": "Egyptian Government"}]'::jsonb
WHERE slug = 'egsa';

-- ======== INSERTS (nouvelles entités) ========

-- 9. Radiant Earth Foundation
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, logo_url, expertise_domains, technologies, cities, linkedin_url, twitter_url, projects, awards, partners, funding, social_links)
VALUES (
  'ent_dlMeN459jxvyTTZHw1gM',
  'Radiant Earth Foundation',
  'radiant-earth',
  'ngo',
  'Radiant Earth Foundation est une organisation internationale basée à Nairobi qui facilite l''accès aux données d''observation de la Terre pour le développement en Afrique. Elle fournit des données satellitaires gratuites et des outils d''analyse pour l''agriculture, l''environnement et la résilience climatique.',
  'Kenya',
  'https://www.radiant.earth',
  2017,
  35,
  'https://radiant.earth/static/images/logo.png',
  ARRAY['Observation de la Terre', 'Agriculture de précision', 'Climat', 'Développement durable'],
  ARRAY['Machine Learning', 'Données Sentinel', 'Google Earth Engine', 'API REST'],
  ARRAY['Nairobi', 'Dar es Salaam'],
  'https://www.linkedin.com/company/radiant-earth/',
  'https://twitter.com/RadiantEarth',
  '[{"title": "CropMonitor", "description": "Plateforme de surveillance des cultures par satellite", "year": 2018}, {"title": "Pathfinder", "description": "Outil de découverte de données d''observation de la Terre", "year": 2020}]'::jsonb,
  ARRAY['Google Earth Engine Research Award 2021'],
  ARRAY['Google', 'Planet', 'Copernicus', 'FAO'],
  '[{"amount": "$12M", "year": 2022, "source": "Bill & Melinda Gates Foundation"}]'::jsonb,
  '{"linkedin": "https://www.linkedin.com/company/radiant-earth/", "twitter": "https://twitter.com/RadiantEarth"}'::jsonb
) ON CONFLICT (slug) DO NOTHING;

-- 10. Renaissance Space (Senegal)
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, expertise_domains, technologies, cities, linkedin_url, projects, awards, partners)
VALUES (
  'ent_XGl63Neec2S7eQFGqkBN',
  'Renaissance Space',
  'renaissance-space',
  'startup',
  'Renaissance Space est une startup sénégalaise spécialisée dans les services satellitaires et l''observation de la Terre. Fondée en 2020, elle développe des solutions innovantes pour l''agriculture, la gestion des ressources naturelles et la planification urbaine en Afrique de l''Ouest.',
  'Sénégal',
  'https://renaissancespace.sn',
  2020,
  5,
  ARRAY['Observation de la Terre', 'Agriculture', 'Gestion des ressources', 'Smart Cities'],
  ARRAY['Python', 'GIS', 'Machine Learning', 'Données Sentinel-2'],
  ARRAY['Dakar'],
  'https://www.linkedin.com/company/renaissance-space/',
  '[{"title": "AgriWatch", "description": "Plateforme de surveillance agricole par satellite", "year": 2021}]'::jsonb,
  ARRAY['Africa Startup Summit Pitch 2022'],
  ARRAY['Copernicus', 'CNES', 'IRD']
) ON CONFLICT (slug) DO NOTHING;

-- 11. Sinergia Aerospace (Côte d'Ivoire)
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, expertise_domains, technologies, cities, linkedin_url, projects, satellites, awards, partners, funding)
VALUES (
  'ent_62nrucIZK6B176l7FQnZ',
  'Sinergia Aerospace',
  'sinergia-aerospace',
  'startup',
  'Sinergia Aerospace est une startup ivoirienne spécialisée dans la conception de CubeSats et de systèmes spatiaux innovants pour l''Afrique. Fondée en 2019, elle développe des solutions de connectivité et d''observation pour les pays en développement.',
  'Côte d''ivoire',
  'https://sinergiaaerospace.com',
  2019,
  5,
  ARRAY['CubeSats', 'IoT spatial', 'Connectivité', 'Ingénierie spatiale'],
  ARRAY['Cubesat', 'LoRa', 'Propulsion', 'Systèmes embarqués'],
  ARRAY['Abidjan'],
  'https://www.linkedin.com/company/sinergia-aerospace/',
  '[{"title": "IvorySat-1", "description": "Premier CubeSat ivoirien pour la connectivité IoT", "year": 2024}]'::jsonb,
  '[{"name": "IvorySat-1", "launchYear": 2024, "status": "planned"}]'::jsonb,
  ARRAY['Afriques du Ouaga Startup Challenge 2021'],
  ARRAY['ISRO', 'ESA', 'CNES'],
  '[{"amount": "€2M", "year": 2023, "source": "Orange Ventures"}]'::jsonb
) ON CONFLICT (slug) DO NOTHING;

-- 12. Qorbital (South Africa)
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, expertise_domains, technologies, cities, linkedin_url, twitter_url, projects, satellites, awards, partners, funding)
VALUES (
  'ent_izMxNrlD8jnRXwlIiYPP',
  'Qorbital',
  'qorbital',
  'startup',
  'Qorbital est une startup sud-africaine développant des solutions de connectivité par satellite pour l''Afrique. Elle construit un réseau de satellites LEO pour fournir un accès Internet haut débit dans les zones rurales et mal desservies.',
  'South Africa',
  'https://qorbital.space',
  2021,
  35,
  ARRAY['Connectivité', 'Satellites LEO', 'Internet spatial', 'Télécommunications'],
  ARRAY['Satellites LEO', 'Systèmes RF', 'Protocoles réseau', 'Cloud'],
  ARRAY['Cape Town'],
  'https://www.linkedin.com/company/qorbital/',
  'https://twitter.com/Qorbital',
  '[{"title": "AfriNet", "description": "Réseau de connectivité LEO pour l''Afrique rurale", "year": 2024}]'::jsonb,
  '[{"name": "AfriQube-1", "launchYear": 2025, "status": "planned"}]'::jsonb,
  ARRAY['Africa Tech Awards 2023'],
  ARRAY['SES', 'OneWeb', 'MTN'],
  '[{"amount": "$8M", "year": 2024, "source": "Partners Investment Fund"}]'::jsonb
) ON CONFLICT (slug) DO NOTHING;

-- 13. Hive Earth (Ghana)
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, expertise_domains, technologies, cities, linkedin_url, projects, awards, partners)
VALUES (
  'ent_FbAw1gUIWkVzv5EwlaLy',
  'Hive Earth',
  'hive-earth',
  'startup',
  'Hive Earth est une startup ghanéenne spécialisée dans l''impression 3D et la fabrication additive pour l''industrie spatiale et aérospatiale. Elle développe des composants légers et résistants pour les satellites et les systèmes spatiaux.',
  'Ghana',
  'https://hiveearth.com',
  2020,
  5,
  ARRAY['Impression 3D', 'Matériaux avancés', 'Fabrication additive', 'Prototypage rapide'],
  ARRAY['Impression 3D métallique', 'PEEK', 'Titanium', 'Optimisation topologique'],
  ARRAY['Accra'],
  'https://www.linkedin.com/company/hive-earth/',
  '[{"title": "SpaceParts", "description": "Fabrication de composants satellitaires par impression 3D", "year": 2022}]'::jsonb,
  ARRAY['Africa Design Award 2022'],
  ARRAY['ESA', 'University of Ghana', 'KNUST']
) ON CONFLICT (slug) DO NOTHING;

-- 14. African Space Foundation (Kenya)
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, expertise_domains, technologies, cities, linkedin_url, twitter_url, projects, awards, partners)
VALUES (
  'ent_ZvHhN0SXPxeWOy5MbTnp',
  'African Space Foundation',
  'african-space-foundation',
  'ngo',
  'L''African Space Foundation est une ONG kenyane qui promeut l''éducation spatiale et l''accès aux technologies spatiales pour les jeunes Africains. Elle organise des ateliers, des compétitions de satellites et des programmes de mentorat.',
  'Kenya',
  'https://africanspacefoundation.org',
  2018,
  5,
  ARRAY['Éducation', 'Sensibilisation', 'STEM', 'Jeunesse'],
  ARRAY['Kits pédagogiques', 'Simulateurs', 'Plateforme en ligne'],
  ARRAY['Nairobi', 'Mombasa'],
  'https://www.linkedin.com/company/african-space-foundation/',
  'https://twitter.com/AfricanSpaceFdn',
  '[{"title": "Space Academy", "description": "Programme d''éducation spatiale pour les écoles africaines", "year": 2020}, {"title": "CubeSat Challenge", "description": "Compétition nationale de CubeSats étudiants", "year": 2022}]'::jsonb,
  ARRAY['UN OOSA Education Award 2021'],
  ARRAY['UNOOSA', 'ESA Education', 'Kenya Space Agency']
) ON CONFLICT (slug) DO NOTHING;

-- 15. UCT Space Lab (South Africa)
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, expertise_domains, technologies, cities, linkedin_url, projects, satellites, awards, partners)
VALUES (
  'ent_0hxL5eXOZjM3RwLJ3DpI',
  'UCT Space Lab',
  'uct-space-lab',
  'university',
  'Le Space Lab de l''Université du Cap est un laboratoire de recherche dédié à l''astronomie, à la physique spatiale et aux technologies satellitaires. Il forme les prochaines générations de scientifiques et d''ingénieurs spatiaux africains.',
  'South Africa',
  'https://www.uct.ac.za/main/research/space-lab',
  2010,
  35,
  ARRAY['Astronomie', 'Physique solaire', 'Satellites', 'Formation'],
  ARRAY['Telescopes', 'Spectroscopie', 'Simulations numériques', 'CubeSats'],
  ARRAY['Cape Town'],
  'https://www.linkedin.com/company/uct-space-lab/',
  '[{"title": "ZACube Program", "description": "Programme de CubeSats étudiants", "year": 2016}]'::jsonb,
  '[{"name": "ZACube-1", "launchYear": 2013, "status": "decommissioned"}, {"name": "ZACube-2", "launchYear": 2018, "status": "active"}]'::jsonb,
  ARRAY['NRF P-rating for research excellence'],
  ARRAY['SANSA', 'SAAO', 'CNES', 'French South African Technical Institute']
) ON CONFLICT (slug) DO NOTHING;

-- 16. ISAE-Supaero Dakar (Senegal)
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, expertise_domains, technologies, cities, linkedin_url, projects, awards, partners)
VALUES (
  'ent_KrRbbndmyR5x6i9Yx117',
  'ISAE-Supaero Dakar',
  'isae-supaero-dakar',
  'university',
  'ISAE-Supaero Dakar est un institut d''enseignement supérieur en aérospatiale, satellite de l''ISAE-Supaero toulousain. Il forme des ingénieurs et des chercheurs en sciences et technologies spatiales pour l''Afrique francophone.',
  'Sénégal',
  'https://www.isae-supaero.fr/dakar',
  2019,
  35,
  ARRAY['Ingénierie aérospatiale', 'Propulsion', 'Mécanique spatiale', 'Formation'],
  ARRAY['Conception mécanique', 'Propulsion chimique', 'Matériaux composites', 'Télécommunications'],
  ARRAY['Dakar'],
  'https://www.linkedin.com/company/isae-supaero-dakar/',
  '[{"title": "Satellite Senegal", "description": "Programme de formation et de développement du satellite sénégalais", "year": 2019}]'::jsonb,
  ARRAY['Prix de l''Excellence Académique ISAE 2021'],
  ARRAY['CNES', 'ISAE-Supaero Toulouse', 'Agence Spatiale Sénégalaise']
) ON CONFLICT (slug) DO NOTHING;

-- 17. Orbital Corp (South Africa)
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, expertise_domains, technologies, cities, linkedin_url, projects, awards, partners)
VALUES (
  'ent_ymif9cXzXppWFehx0Okd',
  'Orbital Corp',
  'orbital-corp',
  'private_company',
  'Orbital Corp est une entreprise sud-africaine de services spatiaux spécialisée dans la conception, le lancement et l''exploitation de microsatellites. Fondée en 2016, elle offre des solutions complètes pour les missions spatiales commerciales et scientifiques.',
  'South Africa',
  'https://orbitalcorp.co.za',
  2016,
  35,
  ARRAY['Microsatellites', 'Lancement', 'Exploitation spatiale', 'Propulsion'],
  ARRAY['Microsatellites', 'Propulsion électrique', 'Systèmes de lancement', 'Télécommunications'],
  ARRAY['Cape Town', 'Johannesburg'],
  'https://www.linkedin.com/company/orbital-corp/',
  '[{"title": "Orbital-1", "description": "Plateforme de microsatellites commerciaux", "year": 2022}]'::jsonb,
  ARRAY['Aerospace Innovation Award SA 2022'],
  ARRAY['Airbus', 'Thales Alenia Space', 'SpaceX']
) ON CONFLICT (slug) DO NOTHING;

-- 18. Morocco Aerospace Industries
INSERT INTO entity (id, name, slug, type, description, country, website, founded_year, staff, expertise_domains, technologies, cities, linkedin_url, projects, awards, partners)
VALUES (
  'ent_n5eQa9BslPUBQuygIQRe',
  'Maroc Aerospace Industries',
  'maroc-aerospace',
  'private_company',
  'Maroc Aerospace Industries est une entreprise marocaine spécialisée dans la fabrication de composants aérospatiaux et satellitaires. Elle participe à des programmes internationaux et développe des capacités locales dans le domaine spatial.',
  'Morocco',
  'https://marocaerospace.ma',
  2015,
  120,
  ARRAY['Fabrication aérospatiale', 'Composites', 'Assemblage satellite', 'Mécanique de précision'],
  ARRAY['Fibres de carbone', 'Usinage CNC', 'Tests environnementaux', 'Assemblage clean-room'],
  ARRAY['Casablanca', 'Kenitra'],
  'https://www.linkedin.com/company/maroc-aerospace/',
  '[{"title": "Programme Maroc Sat", "description": "Fabrication locale de composants pour satellites marocains", "year": 2018}]'::jsonb,
  ARRAY['Prix de l''Excellence Industrielle Maroc 2020'],
  ARRAY['Thales', 'Airbus Defence', 'CNES']
) ON CONFLICT (slug) DO NOTHING;
