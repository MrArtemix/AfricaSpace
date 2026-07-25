#!/usr/bin/env python3
"""
Extraction des données ASPEX depuis Excel vers JSON.
Base source : BASE_DE_SAUVEGARDE_DES_RESULTATS_DE_RECHERCHE.xlsx

Sortie : 6 fichiers JSON dans api/scripts/data/
  - entities.json      (~634 entités de la Base Complète)
  - events.json        (~76 événements spatiaux mondiaux)
  - contacts.json      (~642 contacts & coordonnées)
  - history.json       (~120 jalons historiques)
  - africa.json        (~89 entités focus Afrique)
  - ci.json            (~18 entités focus Côte d'Ivoire)
"""

import json
import re
import openpyxl
from pathlib import Path

INPUT_FILE = Path(__file__).parent.parent.parent / "BASE_DE_SAUVEGARDE_DES_RESULTATS_DE_RECHERCHE.xlsx"
OUTPUT_DIR = Path(__file__).parent / "data"


def clean_str(val):
    """Nettoyer une valeur string : strip, None si vide."""
    if val is None:
        return None
    s = str(val).strip()
    return s if s else None


def clean_int(val):
    """Convertir en int ou None."""
    if val is None:
        return None
    try:
        return int(float(str(val).strip()))
    except (ValueError, TypeError):
        return None


def clean_float(val):
    """Convertir en float ou None."""
    if val is None:
        return None
    try:
        return float(str(val).strip().replace(",", "."))
    except (ValueError, TypeError):
        return None


def extract_entities():
    """
    Extraire toutes les entités de la feuille 'Base Complète'.
    Colonnes (0-indexed) :
      0: ID, 1: Source, 2: Continent, 3: Pays, 4: Ville,
      5: Catégorie, 6: Nom Officiel, 7: Acronyme, 8: Statut,
      9: Année, 10: Domaine Principal, 11: Description, 12: Site Web,
      13: Email, 14: Responsables, 15: Numéros, 16: Réseaux Sociaux,
      17: CA(MUSD), 18: Emplois, 19: R&D(MUSD), 20: Brevets,
      21: Valo.(MUSD), 22: RangMondial, 23: Fondateurs/Tutelle,
      24: Financement, 25: JalonsHist., 26: Lat., 27: Lon., 28: Profondeur
    """
    wb = openpyxl.load_workbook(INPUT_FILE, read_only=True, data_only=True)
    ws = wb["Base Complète"]

    entities = []
    # Trouver la ligne d'en-tête (ligne 4 = row index 3 en 0-based)
    # Les données commencent à la ligne 6 (row index 5 en 0-based)
    for row in ws.iter_rows(min_row=6, max_row=ws.max_row, values_only=True):
        # Filtrer : ignorer les lignes sans ID ou qui ne commencent pas par SP-
        id_val = clean_str(row[0])
        if not id_val or not id_val.startswith("SP-"):
            continue

        entity = {
            "externalRef": id_val,
            "source": clean_str(row[1]),
            "continent": clean_str(row[2]),
            "country": clean_str(row[3]),
            "city": clean_str(row[4]),
            "category": clean_str(row[5]),
            "name": clean_str(row[6]),
            "acronym": clean_str(row[7]),
            "status": clean_str(row[8]),
            "foundedYear": clean_int(row[9]),
            "domain": clean_str(row[10]),
            "description": clean_str(row[11]),
            "websiteUrl": clean_str(row[12]),
            "email": clean_str(row[13]),
            "leaders": clean_str(row[14]),
            "phone": clean_str(row[15]),
            "socialLinksRaw": clean_str(row[16]),
            "ca": clean_float(row[17]),
            "employees": clean_int(row[18]),
            "rdBudget": clean_float(row[19]),
            "patents": clean_int(row[20]),
            "valuation": clean_float(row[21]),
            "worldRanking": clean_int(row[22]),
            "founders": clean_str(row[23]),
            "funding": clean_str(row[24]),
            "milestones": clean_str(row[25]),
            "lat": clean_float(row[26]),
            "lon": clean_float(row[27]),
            "depth": clean_str(row[28]),
        }
        entities.append(entity)

    wb.close()
    return entities


def extract_events():
    """
    Extraire les événements spatiaux mondiaux de la feuille 'Événements Spatiaux Mondiaux'.
    Structure complexe avec des sections par région et des KPIs fusionnés.
    """
    wb = openpyxl.load_workbook(INPUT_FILE, read_only=True, data_only=True)
    ws = wb["Événements Spatiaux Mondiaux"]

    events = []
    current_region = None

    for row in ws.iter_rows(min_row=1, max_row=ws.max_row, values_only=True):
        val = str(row[0]).strip() if row[0] else ""

        # Détecter les sections par région
        region_keywords = [
            "AFRIQUE", "AMÉRIQUES", "AMERIQUES", "EUROPE",
            "ASIE", "MOYEN-ORIENT", "MOYEN ORIENT", "OCÉANIE", "OCEANIE", "MONDE"
        ]
        if any(r in val.upper() for r in region_keywords):
            current_region = val.split(" - ")[0].strip()
            continue

        # Ignorer les headers, lignes vides, et numéros de KPI
        if not row[0]:
            continue
        val_str = str(row[0]).strip()
        # Ignorer si ce n'est pas un numéro d'événement
        if not val_str.isdigit():
            continue

        # Vérifier qu'il y a un nom d'événement
        if not row[1] or not str(row[1]).strip():
            continue

        event = {
            "region": current_region,
            "number": int(val_str),
            "name": clean_str(row[1]),
            "acronym": clean_str(row[2]),
            "dates": clean_str(row[3]),
            "location": clean_str(row[4]),
            "regionCountry": clean_str(row[5]),
            "type": clean_str(row[6]),
            "organizer": clean_str(row[7]),
            "attendees": clean_str(row[8]),
            "theme": clean_str(row[9]),
            "relevance": clean_str(row[10]),
            "websiteUrl": clean_str(row[11]),
            "source": clean_str(row[12]),
        }
        events.append(event)

    wb.close()
    return events


def extract_contacts():
    """
    Extraire les contacts & coordonnées de la feuille 'Contacts & Coordonnées'.
    Colonnes :
      0: ID, 1: Nom/Organisation, 2: Pays, 3: Responsable direct,
      4: Email direct, 5: Téléphone, 6: Site Web, 7: Priorité ASPEX
    """
    wb = openpyxl.load_workbook(INPUT_FILE, read_only=True, data_only=True)
    ws = wb["Contacts & Coordonnées"]

    contacts = []
    current_priority = None

    for row in ws.iter_rows(min_row=4, max_row=ws.max_row, values_only=True):
        val = str(row[0]).strip() if row[0] else ""

        # Détecter les sections de priorité
        if val.startswith(("A -", "B -", "C -", "D -")):
            current_priority = val.split(" - ")[0].strip()
            continue

        # Ignorer les headers
        if val == "ID" or val == "":
            continue

        if not val.startswith("SP-"):
            continue

        contact = {
            "externalRef": val,
            "name": clean_str(row[1]),
            "country": clean_str(row[2]),
            "leader": clean_str(row[3]),
            "email": clean_str(row[4]),
            "phone": clean_str(row[5]),
            "websiteUrl": clean_str(row[6]),
            "priority": current_priority,
        }
        contacts.append(contact)

    wb.close()
    return contacts


def extract_history():
    """
    Extraire l'historique complet des jalons spatiaux de la feuille 'Historique Complet'.
    Colonnes :
      0: ID, 1: ID_Entité, 2: Année, 3: Ère Spatiale, 4: Durée(ans),
      5: TypeÉvénement, 6: Impact/10, 7: Cat. Impact, 8: Titre Événement,
      9: Description Complète, 10: Entité(Nom Officiel), 11: Acro.,
      12: Pays, 13: Région, 14: Continent, 15: Tags, 16: Note contextuelle,
      17: Source URL, 18: Lat., 19: Lon.
    """
    wb = openpyxl.load_workbook(INPUT_FILE, read_only=True, data_only=True)
    ws = wb["Historique Complet"]

    milestones = []
    for row in ws.iter_rows(min_row=5, max_row=ws.max_row, values_only=True):
        id_val = clean_str(row[0])
        if not id_val or not id_val.startswith("HIS-"):
            continue

        milestone = {
            "id": id_val,
            "entityRef": clean_str(row[1]),
            "year": clean_int(row[2]),
            "era": clean_str(row[3]),
            "duration": clean_str(row[4]),
            "eventType": clean_str(row[5]),
            "impactScore": clean_int(row[6]),
            "impactCategory": clean_str(row[7]),
            "title": clean_str(row[8]),
            "description": clean_str(row[9]),
            "entityName": clean_str(row[10]),
            "acronym": clean_str(row[11]),
            "country": clean_str(row[12]),
            "region": clean_str(row[13]),
            "continent": clean_str(row[14]),
            "tags": clean_str(row[15]),
            "contextNote": clean_str(row[16]),
            "sourceUrl": clean_str(row[17]),
            "lat": clean_float(row[18]),
            "lon": clean_float(row[19]),
        }
        milestones.append(milestone)

    wb.close()
    return milestones


def extract_africa_focus():
    """
    Extraire le focus Afrique de la feuille 'Focus Afrique'.
    """
    wb = openpyxl.load_workbook(INPUT_FILE, read_only=True, data_only=True)
    ws = wb["Focus Afrique"]

    africa_entities = []
    for row in ws.iter_rows(min_row=8, max_row=ws.max_row, values_only=True):
        id_val = clean_str(row[0])
        if not id_val or not id_val.startswith("SP-"):
            continue

        entity = {
            "externalRef": id_val,
            "country": clean_str(row[1]),
            "category": clean_str(row[2]),
            "name": clean_str(row[3]),
            "acronym": clean_str(row[4]),
            "leader": clean_str(row[5]),
            "email": clean_str(row[6]),
            "phone": clean_str(row[7]),
            "ca": clean_str(row[8]),
            "description": clean_str(row[9]),
        }
        africa_entities.append(entity)

    wb.close()
    return africa_entities


def extract_ci_focus():
    """
    Extraire le focus Côte d'Ivoire de la feuille 'Focus Côte d'Ivoire'.
    """
    wb = openpyxl.load_workbook(INPUT_FILE, read_only=True, data_only=True)
    ws = wb["Focus Côte d'Ivoire"]

    ci_entities = []
    for row in ws.iter_rows(min_row=8, max_row=ws.max_row, values_only=True):
        id_val = clean_str(row[0])
        if not id_val or not id_val.startswith("SP-"):
            continue

        entity = {
            "externalRef": id_val,
            "category": clean_str(row[1]),
            "name": clean_str(row[2]),
            "acronym": clean_str(row[3]),
            "leader": clean_str(row[4]),
            "email": clean_str(row[5]),
            "phone": clean_str(row[6]),
            "websiteUrl": clean_str(row[7]),
            "ca": clean_str(row[8]),
            "description": clean_str(row[9]),
        }
        ci_entities.append(entity)

    wb.close()
    return ci_entities


def write_json(filename, data):
    """Écrire un fichier JSON avec encodage UTF-8."""
    filepath = OUTPUT_DIR / filename
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    return filepath


def main():
    """Exécuter toutes les extractions."""
    print("=" * 60)
    print("EXTRACTION DES DONNÉES ASPEX → JSON")
    print("=" * 60)
    print(f"Source : {INPUT_FILE}")
    print(f"Sortie : {OUTPUT_DIR}\n")

    OUTPUT_DIR.mkdir(exist_ok=True)

    # 1. Entités (Base Complète)
    print("1/6 Extraction des entités (Base Complète)...")
    entities = extract_entities()
    write_json("entities.json", entities)
    print(f"   → {len(entities)} entités extraites")

    # 2. Événements
    print("2/6 Extraction des événements spatiaux mondiaux...")
    events = extract_events()
    write_json("events.json", events)
    print(f"   → {len(events)} événements extraits")

    # 3. Contacts
    print("3/6 Extraction des contacts & coordonnées...")
    contacts = extract_contacts()
    write_json("contacts.json", contacts)
    print(f"   → {len(contacts)} contacts extraits")

    # 4. Historique
    print("4/6 Extraction de l'historique complet...")
    milestones = extract_history()
    write_json("history.json", milestones)
    print(f"   → {len(milestones)} jalons extraits")

    # 5. Focus Afrique
    print("5/6 Extraction du focus Afrique...")
    africa = extract_africa_focus()
    write_json("africa.json", africa)
    print(f"   → {len(africa)} entités africaines extraites")

    # 6. Focus Côte d'Ivoire
    print("6/6 Extraction du focus Côte d'Ivoire...")
    ci = extract_ci_focus()
    write_json("ci.json", ci)
    print(f"   → {len(ci)} entités CI extraites")

    # Résumé
    print("\n" + "=" * 60)
    print("EXTRACTION TERMINÉE")
    print("=" * 60)
    print(f"  entities.json    : {len(entities)} entrées")
    print(f"  events.json      : {len(events)} entrées")
    print(f"  contacts.json    : {len(contacts)} entrées")
    print(f"  history.json     : {len(milestones)} entrées")
    print(f"  africa.json      : {len(africa)} entrées")
    print(f"  ci.json          : {len(ci)} entrées")
    print(f"\nFichiers dans : {OUTPUT_DIR}")

    # Statistiques rapides
    categories = {}
    for e in entities:
        cat = e.get("category") or "Inconnu"
        categories[cat] = categories.get(cat, 0) + 1

    print("\nDistribution des catégories :")
    for cat, count in sorted(categories.items(), key=lambda x: -x[1]):
        print(f"  {cat}: {count}")

    countries = set(e.get("country") for e in entities if e.get("country"))
    print(f"\nPays uniques : {len(countries)}")

    continents = {}
    for e in entities:
        c = e.get("continent") or "Inconnu"
        continents[c] = continents.get(c, 0) + 1
    print("Distribution par continent :")
    for c, count in sorted(continents.items(), key=lambda x: -x[1]):
        print(f"  {c}: {count}")


if __name__ == "__main__":
    main()
