# -*- coding: utf-8 -*-
"""
Génère public/data/species.json et public/data/taxonomy.json pour la faune terrestre
de France métropolitaine & des Alpes :
  1. Oiseaux (Wikipédia FR : AviList 2026 / UICN France / CAF / INPN)
  2. Mammifères (Wikipédia FR : UICN France / MNHN ; Homo sapiens exclu)
  3. Reptiles (Wikipédia FR : UICN France / SHF / INPN)
  4. Amphibiens (Wikipédia FR : UICN France / SHF / INPN)
Enrichit les descriptions brèves et vignettes 500px via Wikipédia FR,
et les comptages/photos France & 6 départements alpins via iNaturalist API.
"""

from __future__ import annotations

import hashlib
import html
import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT_DIR = SCRIPT_DIR.parent
OUT_DIR = ROOT_DIR / "public" / "data"
sys.path.insert(0, str(SCRIPT_DIR))

from curated_data import (
    ALPINE_BELTS,
    ALPINE_MASSIFS,
    CONFUSION_DUELS,
    CURATED_SPECIES,
    FAMILIES_META,
    LEARNING_PATHS,
    ORDERS_FR,
)
from curated_fauna import (
    CURATED_FAUNA,
    FAUNA_BELT_EMBLEMATICS,
    FAUNA_CONFUSION_DUELS,
    FAUNA_FAMILIES_META,
    FAUNA_LEARNING_PATHS,
    FAUNA_MASSIF_HIGHLIGHTS,
    FAUNA_ORDERS_FR,
)

USER_AGENT = "FauneFranceAlpes/2.0 (https://github.com/MrVal1/birdy; educational natural history atlas)"
FRANCE_PLACE_ID = 6753
ALPS_PLACE_IDS = "30226,30230,30227,99560,30217,99561"  # 74, 73, 38, 05, 04, 06

CLASS_LABELS = {
    "oiseau": "Oiseaux",
    "mammifere": "Mammifères",
    "reptile": "Reptiles",
    "amphibien": "Amphibiens",
}

ALL_ORDERS_FR: dict[str, dict[str, Any]] = {}
for k, v in ORDERS_FR.items():
    ALL_ORDERS_FR[k] = {**v, "animalClass": "oiseau"}
for k, v in FAUNA_ORDERS_FR.items():
    ALL_ORDERS_FR[k] = v

ALL_FAMILIES_META: dict[str, dict[str, Any]] = {**FAMILIES_META, **FAUNA_FAMILIES_META}
ALL_CURATED: dict[str, dict[str, Any]] = {**CURATED_SPECIES, **CURATED_FAUNA}
ALL_LEARNING_PATHS = LEARNING_PATHS + FAUNA_LEARNING_PATHS
ALL_CONFUSION_DUELS = CONFUSION_DUELS + FAUNA_CONFUSION_DUELS

EXCLUDED_SCIENTIFIC_NAMES = {"homo sapiens"}


def fetch_json(url: str, retries: int = 3, timeout: int = 25) -> Any:
    last_err = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as exc:
            last_err = exc
            time.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"Echec requete {url}: {last_err}")


def norm_key(text: str) -> str:
    if not text:
        return ""
    s = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    s = s.lower()
    s = re.sub(r"[^a-z0-9]+", " ", s).strip()
    return s


def slugify(text: str) -> str:
    s = norm_key(text)
    return re.sub(r"\s+", "-", s)


def strip_wiki_markup(text: str) -> str:
    if not text:
        return ""
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", text, flags=re.S | re.I)
    s = re.sub(r"<ref[^>]*/?>", "", s, flags=re.I)
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"\{\{,\}\}", ", ", s)
    s = re.sub(r"\{\{Info\|[^|}]*\|([^|}]+)\}\}", r"\1", s, flags=re.I)
    s = re.sub(r"\{\{langue\|[^|}]*\|([^|}]+)\}\}", r"\1", s, flags=re.I)
    s = re.sub(r"\{\{Lien\|(?:[^|}]*\|)*texte=([^|}]+)(?:\|[^}]*)?\}\}", r"\1", s, flags=re.I)
    s = re.sub(r"\{\{Lien\|([^|}]+)(?:\|[^}]*)?\}\}", r"\1", s, flags=re.I)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]", r"\1", s)
    s = re.sub(r"'{2,}", "", s)
    s = re.sub(r"<br\s*/?>", " ", s, flags=re.I)
    s = re.sub(r"</?(?:small|span|sup|sub|i|b|center)[^>]*>", "", s, flags=re.I)
    s = html.unescape(s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def commons_thumb_url(filename: str | None, width: int = 500) -> str | None:
    if not filename:
        return None
    clean = filename.strip().replace(" ", "_")
    clean = re.sub(r"^(?:Fichier|File):", "", clean, flags=re.I)
    if not clean:
        return None
    md5 = hashlib.md5(clean.encode("utf-8")).hexdigest()
    encoded = urllib.parse.quote(clean, safe="()!$'*,;:@&=+")
    if clean.lower().endswith(".svg"):
        return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{md5[0]}/{md5[:2]}/{encoded}/{width}px-{encoded}.png"
    return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{md5[0]}/{md5[:2]}/{encoded}/{width}px-{encoded}"


def fetch_wikitext(title: str) -> str:
    params = urllib.parse.urlencode(
        {
            "action": "query",
            "titles": title,
            "prop": "revisions",
            "rvprop": "content",
            "rvslots": "main",
            "format": "json",
        }
    )
    data = fetch_json(f"https://fr.wikipedia.org/w/api.php?{params}")
    page = next(iter(data["query"]["pages"].values()))
    return page["revisions"][0]["slots"]["main"]["*"]


def extract_link_target(cell: str) -> tuple[str, str]:
    m = re.search(r"\[\[([^|\]]+)(?:\|([^\]]+))?\]\]", cell)
    if not m:
        txt = strip_wiki_markup(cell)
        return txt, txt
    target = m.group(1).strip()
    label = (m.group(2) or m.group(1)).strip()
    label = strip_wiki_markup(label)
    return label, target


def extract_file(cell: str) -> str | None:
    m = re.search(r"\[\[(?:Fichier|File):([^|\]]+)", cell, flags=re.I)
    return m.group(1).strip() if m else None


def classify_biogeo(raw: str) -> tuple[str, str]:
    label = strip_wiki_markup(raw)
    low = norm_key(label)
    if "endemique" in low:
        return "endemique", label or "Endémique"
    if "erratique" in low:
        return "erratique", label or "Erratique"
    if "allochtone" in low or "introduit" in low or "subspontan" in low or "feral" in low:
        return "introduit", label or "Introduit / Allochtone"
    if "disparu" in low or "extirp" in low or "eteint" in low:
        return "disparu", label or "Disparu"
    if "autochtone" in low:
        return "autochtone", label or "Autochtone"
    return "autochtone", label or "Autochtone"


IGNORED_HEADING_KEYWORDS = ("recapitulatif", "annexes", "notes", "voir aussi", "statuts", "references")


def parse_species_table(
    wikitext: str,
    animal_class: str,
    forced_order: str | None = None,
) -> list[dict[str, Any]]:
    species: list[dict[str, Any]] = []
    current_order = forced_order or ""
    current_family = ""

    lines = wikitext.splitlines()
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i].strip()

        if line.startswith("==") and not line.startswith("===="):
            m_head = re.match(r"^(=+)\s*(.*?)\s*=+$", line)
            if m_head:
                eq_len = len(m_head.group(1))
                raw_title = m_head.group(2)
                cleaned = strip_wiki_markup(raw_title)
                low_c = norm_key(cleaned)

                if any(k in low_c for k in IGNORED_HEADING_KEYWORDS):
                    i += 1
                    continue

                if forced_order is None:
                    if eq_len == 2:
                        if cleaned in ALL_ORDERS_FR:
                            current_order = cleaned
                        else:
                            # Parfois [[Tortue|Testudines]] ou [[Anoures|Anura]]
                            matched = None
                            for cand in ALL_ORDERS_FR:
                                if cand.lower() in raw_title.lower():
                                    matched = cand
                                    break
                            current_order = matched or cleaned
                    elif eq_len == 3:
                        if cleaned.endswith("dae"):
                            current_family = cleaned
                        else:
                            m_fam = re.search(r"([A-Za-z]+dae)", raw_title)
                            if m_fam:
                                current_family = m_fam.group(1)
                else:
                    if cleaned.endswith("dae"):
                        current_family = cleaned
                    else:
                        m_fam = re.search(r"([A-Za-z]+dae)", raw_title)
                        if m_fam:
                            current_family = m_fam.group(1)

        if line.startswith("{|"):
            table_lines = []
            i += 1
            depth = 1
            while i < n and depth > 0:
                tl = lines[i]
                stripped = tl.strip()
                if stripped.startswith("{|"):
                    depth += 1
                elif stripped.startswith("|}"):
                    depth -= 1
                    if depth == 0:
                        break
                table_lines.append(tl)
                i += 1

            table_text = "\n".join(table_lines)
            has_name_col = ("Nom normalis" in table_text) or ("Nom vulgaire" in table_text)
            if not has_name_col or "Nom binominal" not in table_text:
                i += 1
                continue

            rows = re.split(r"\n\|-\s*(?:\n|$)", table_text)
            for row in rows:
                if not row.strip() or row.strip().startswith("!"):
                    continue
                raw_cells: list[str] = []
                row_clean_lines = []
                for rl in row.splitlines():
                    if rl.strip().startswith("!"):
                        continue
                    if rl.strip().startswith("|"):
                        row_clean_lines.append(rl.strip()[1:])
                    elif row_clean_lines:
                        row_clean_lines[-1] += " " + rl.strip()
                for rcl in row_clean_lines:
                    parts = re.split(r"\s*\|\|\s*", rcl)
                    raw_cells.extend(parts)

                if len(raw_cells) < 5:
                    continue

                illu_cell = raw_cells[0]
                name_cell = raw_cells[1]
                sci_cell = raw_cells[2]
                biogeo_cell = raw_cells[3]
                range_cell = raw_cells[4] if len(raw_cells) > 4 else ""
                iucn_global_cell = raw_cells[5] if len(raw_cells) > 5 else ""
                iucn_fr_cell = raw_cells[6] if len(raw_cells) > 6 else ""

                french_name, wiki_title = extract_link_target(name_cell)
                m_sci = re.search(r"''(?:\[\[(?:[^|\]]*\|)?)?([^\]]+?)(?:\]\])?''", sci_cell)
                if m_sci:
                    scientific_name = strip_wiki_markup(m_sci.group(1)).lstrip("[").rstrip("]")
                else:
                    cleaned_sci = strip_wiki_markup(sci_cell)
                    m_bin = re.match(r"([A-Z][a-z]+\s+[a-z\-]+)", cleaned_sci)
                    scientific_name = m_bin.group(1) if m_bin else cleaned_sci

                if not scientific_name or not french_name or " " not in scientific_name:
                    continue
                parts_sci = scientific_name.split()
                if len(parts_sci) >= 2:
                    scientific_name = f"{parts_sci[0]} {parts_sci[1]}"

                if norm_key(scientific_name) in EXCLUDED_SCIENTIFIC_NAMES:
                    continue

                m_auth = re.search(r"<small>(.*?)</small>", sci_cell, flags=re.S | re.I)
                authority = strip_wiki_markup(m_auth.group(1)).strip("()") if m_auth else ""

                m_inpn = re.search(r"\{\{INPN\|(\d+)", row, flags=re.I)
                inpn_id = m_inpn.group(1) if m_inpn else None

                biogeo_status, biogeo_label = classify_biogeo(biogeo_cell)

                m_ig = re.search(r"\{\{Ic[ôo]ne UICN\|([A-Z]{2,3})", iucn_global_cell, flags=re.I)
                iucn_global = m_ig.group(1).upper() if m_ig else "NE"

                iucn_france: list[dict[str, str]] = []
                presence_set: list[str] = []

                if animal_class == "oiseau":
                    for m_fr in re.finditer(
                        r"\{\{(NI|HI|PA|EN|NI\s*\|[^}]*)\}\}\s*\{\{Ic[ôo]ne UICN France\|([A-Za-z]{2,4})",
                        iucn_fr_cell,
                        flags=re.I,
                    ):
                        code = m_fr.group(1).upper().strip()
                        if code in ("NI", "HI", "PA"):
                            if code not in presence_set:
                                presence_set.append(code)
                            iucn_france.append({"presence": code, "status": m_fr.group(2)})

                    if not iucn_france:
                        for seg in re.split(r"<br\s*/?>", iucn_fr_cell, flags=re.I):
                            mp = re.search(r"\{\{(NI|HI|PA)\}\}", seg, flags=re.I)
                            ms = re.search(r"\{\{Ic[ôo]ne UICN France\|([A-Za-z]{2,4})", seg, flags=re.I)
                            if mp:
                                p = mp.group(1).upper()
                                if p not in presence_set:
                                    presence_set.append(p)
                                if ms:
                                    iucn_france.append({"presence": p, "status": ms.group(1)})
                            elif ms and not iucn_france:
                                iucn_france.append({"presence": "PA", "status": ms.group(1)})

                    if not presence_set:
                        presence_set = ["PA"] if biogeo_status == "erratique" else ["NI"]
                else:
                    # Mammifères, Reptiles, Amphibiens : pas de statut NI/HI/PA
                    ms = re.search(r"\{\{Ic[ôo]ne UICN France\|([A-Za-z]{2,4})", iucn_fr_cell, flags=re.I)
                    if ms:
                        iucn_france.append({"presence": "NI", "status": ms.group(1)})

                commons_file = extract_file(illu_cell)
                range_map_file = extract_file(range_cell)

                species.append(
                    {
                        "animalClass": animal_class,
                        "classFr": CLASS_LABELS[animal_class],
                        "frenchName": french_name,
                        "wikiTitle": wiki_title.replace("_", " "),
                        "scientificName": scientific_name,
                        "authority": authority,
                        "order": current_order,
                        "family": current_family,
                        "inpnId": inpn_id,
                        "biogeoStatus": biogeo_status,
                        "biogeoLabel": biogeo_label,
                        "presence": presence_set,
                        "iucnGlobal": iucn_global,
                        "iucnFrance": iucn_france,
                        "commonsFile": commons_file,
                        "rangeMapFile": range_map_file,
                    }
                )
        i += 1

    return species


def clean_extract(text: str) -> str:
    if not text:
        return ""
    s = html.unescape(text)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\s*\(\s*[\/\[][^)\]]+[\/\]]\s*\)", "", s)
    if len(s) > 420:
        cut = s[:420]
        last_dot = max(cut.rfind(". "), cut.rfind(".\u00a0"))
        if last_dot > 150:
            s = cut[: last_dot + 1]
    return s.strip()


def fetch_wiki_summaries_and_thumbs(wiki_titles: list[str]) -> dict[str, dict[str, str | None]]:
    result: dict[str, dict[str, str | None]] = {}
    unique_titles = list(dict.fromkeys([t for t in wiki_titles if t]))
    batch_size = 20
    total_batches = (len(unique_titles) + batch_size - 1) // batch_size

    for b_idx in range(total_batches):
        batch = unique_titles[b_idx * batch_size : (b_idx + 1) * batch_size]
        params = urllib.parse.urlencode(
            {
                "action": "query",
                "prop": "extracts|pageimages",
                "exintro": "1",
                "explaintext": "1",
                "exsentences": "3",
                "exlimit": "20",
                "pithumbsize": "500",
                "pilimit": "50",
                "redirects": "1",
                "format": "json",
                "titles": "|".join(batch),
            }
        )
        try:
            data = fetch_json(f"https://fr.wikipedia.org/w/api.php?{params}")
        except Exception as exc:
            print(f"  [WARN] Batch Wiki {b_idx+1}/{total_batches} erreur: {exc}")
            continue

        q = data.get("query", {})
        pages = q.get("pages", {})
        norm_map = {n["from"]: n["to"] for n in q.get("normalized", [])}
        redir_map = {r["from"]: r["to"] for r in q.get("redirects", [])}

        by_title: dict[str, dict[str, str | None]] = {}
        for p in pages.values():
            if "missing" in p:
                continue
            title = p.get("title", "")
            extract = clean_extract(p.get("extract", ""))
            thumb = p.get("thumbnail", {}).get("source")
            by_title[title] = {"extract": extract, "thumb": thumb, "canonicalTitle": title}

        for orig in batch:
            t = norm_map.get(orig, orig)
            t = redir_map.get(t, t)
            t = redir_map.get(t, t)
            if t in by_title:
                result[orig] = by_title[t]

        if (b_idx + 1) % 5 == 0 or b_idx + 1 == total_batches:
            print(f"  WikiFR batch {b_idx+1}/{total_batches} OK ({len(result)}/{len(unique_titles)} enrichies)")
        time.sleep(0.14)

    return result


def fetch_inat_species_counts(iconic_taxa: str, place_id: str | int, label: str) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for page in (1, 2, 3):
        params = urllib.parse.urlencode(
            {
                "iconic_taxa": iconic_taxa,
                "place_id": str(place_id),
                "quality_grade": "research",
                "locale": "fr",
                "per_page": "500",
                "page": str(page),
            }
        )
        data = fetch_json(f"https://api.inaturalist.org/v1/observations/species_counts?{params}")
        results = data.get("results", [])
        items.extend(results)
        total = data.get("total_results", 0)
        if len(items) >= total or not results:
            break
        time.sleep(0.2)
    print(f"  iNat {iconic_taxa:8s} {label:10s}: {len(items)} taxons")
    return items


def infer_habitats(family_meta: dict[str, Any], brief: str, alpine_tier: str) -> list[str]:
    habs = set(family_meta.get("defaultHabitats", ["plaines_bocages"]))
    low = norm_key(brief)
    if any(k in low for k in ["montagne", "alpin", "alpes", "pyrenees", "altitude", "eboulis", "neves"]):
        habs.add("haute_montagne")
    if any(k in low for k in ["conifere", "epicea", "sapin", "meleze", "pin ", "resineux", "pessiere"]):
        habs.add("foret_coniferes")
    if any(k in low for k in ["feuillu", "chenaie", "hetraie", "bois ", "foret"]):
        habs.add("foret_feuillus")
    if any(k in low for k in ["marais", "etang", "roseliere", "lac ", "humide", "lagune", "estuaire", "mare"]):
        habs.add("zones_humides")
    if any(k in low for k in ["littoral", "cote", "mer ", "ocean", "marin", "pelagique", "plage"]):
        habs.add("littoral_mer")
    if any(k in low for k in ["falaise", "paroi", "rocher", "gorge", "canyon", "rocheux", "grotte"]):
        habs.add("falaises_rochers")
    if any(k in low for k in ["torrent", "ruisseau", "riviere", "fleuve", "cours d eau"]):
        habs.add("torrents_rivieres")
    if any(k in low for k in ["mediterrane", "garrigue", "maquis", "camargue", "provence", "corse"]):
        habs.add("mediterranee")
    if any(k in low for k in ["jardin", "ville", "urbain", "parc ", "village", "grenier"]):
        habs.add("villes_jardins")
    if any(k in low for k in ["prairie", "champ", "agriculture", "bocage", "steppe", "plaine", "haie"]):
        habs.add("plaines_bocages")
    if alpine_tier in ("specialiste", "montagnard"):
        habs.add("haute_montagne")
    return sorted(habs)[:4]


def infer_altitude_belts(alpine_tier: str, habitats: list[str], brief: str) -> tuple[list[str], int, int]:
    low = norm_key(brief)
    if alpine_tier == "specialiste":
        return ["montagnard", "subalpin", "alpin"], 1400, 3000
    if alpine_tier == "montagnard":
        if "foret_coniferes" in habitats or any(k in low for k in ["subalpin", "epicea", "meleze"]):
            return ["montagnard", "subalpin"], 800, 2200
        return ["collineen", "montagnard", "subalpin"], 400, 2000
    if alpine_tier == "present":
        if "haute_montagne" in habitats or "falaises_rochers" in habitats:
            return ["collineen", "montagnard", "subalpin"], 0, 2000
        if "zones_humides" in habitats and "littoral_mer" not in habitats:
            return ["collineen", "montagnard"], 0, 1200
        if "foret_coniferes" in habitats:
            return ["collineen", "montagnard"], 0, 1600
        return ["collineen", "montagnard"], 0, 1300
    return ["collineen"], 0, 600


def primary_iucn_france(iucn_france: list[dict[str, str]], biogeo_status: str) -> str:
    priority = {"CR": 7, "EN": 6, "VU": 5, "NT": 4, "LC": 3, "DD": 2, "RE": 8, "EX": 9, "NA": 1, "NAA": 1, "NAB": 1, "NAD": 1, "NE": 0}
    if not iucn_france:
        return "NA" if biogeo_status in ("erratique", "introduit") else "LC"
    ni = [x for x in iucn_france if x.get("presence") == "NI"]
    pool = ni if ni else iucn_france
    pool_sorted = sorted(pool, key=lambda x: priority.get(x.get("status", "NE").upper(), 0), reverse=True)
    raw = pool_sorted[0].get("status", "NE").upper()
    if raw.startswith("NA"):
        return "NA"
    return raw


def extract_size_cm_from_brief(brief: str) -> str | None:
    m = re.search(r"(?:mesure|taille|longueur)\s+(?:de\s+|d'environ\s+|environ\s+)?(\d{1,3}(?:\s*[àa\-–]\s*\d{1,3})?\s*cm)", brief, flags=re.I)
    if m:
        return m.group(1).replace(" à ", "–").replace(" a ", "–")
    return None


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    print("1/5 Téléchargement des listes officielles Wikipédia FR (Oiseaux, Mammifères, Reptiles, Amphibiens)...")
    w_birds = fetch_wikitext("Liste_des_oiseaux_en_France_métropolitaine")
    w_pass = fetch_wikitext("Liste_des_passereaux_en_France_métropolitaine")
    w_mammals = fetch_wikitext("Liste_des_mammifères_en_France_métropolitaine")
    w_reptiles = fetch_wikitext("Liste_des_reptiles_en_France_métropolitaine")
    w_amphibs = fetch_wikitext("Liste_des_amphibiens_en_France_métropolitaine")

    parsed_all = (
        parse_species_table(w_birds, "oiseau", forced_order=None)
        + parse_species_table(w_pass, "oiseau", forced_order="Passeriformes")
        + parse_species_table(w_mammals, "mammifere", forced_order=None)
        + parse_species_table(w_reptiles, "reptile", forced_order=None)
        + parse_species_table(w_amphibs, "amphibien", forced_order=None)
    )

    by_sci: dict[str, dict[str, Any]] = {}
    for entry in parsed_all:
        key = norm_key(entry["scientificName"])
        if key not in by_sci:
            by_sci[key] = entry

    raw_species = list(by_sci.values())
    counts_by_class = {}
    for s in raw_species:
        counts_by_class[s["animalClass"]] = counts_by_class.get(s["animalClass"], 0) + 1
    print(f"  Espèces parsées par classe : {counts_by_class} (total = {len(raw_species)})")

    if counts_by_class.get("oiseau", 0) < 600:
        raise RuntimeError("Trop peu d'oiseaux parsés !")
    if counts_by_class.get("mammifere", 0) < 120:
        raise RuntimeError("Trop peu de mammifères parsés !")
    if counts_by_class.get("reptile", 0) < 35 or counts_by_class.get("amphibien", 0) < 35:
        raise RuntimeError("Trop peu de reptiles/amphibiens parsés !")

    print("2/5 Enrichissement batch Wikipédia FR (descriptions brèves & vignettes 500px)...")
    wiki_data = fetch_wiki_summaries_and_thumbs([s["wikiTitle"] for s in raw_species])

    print("3/5 Récupération des observations iNaturalist (France + 6 départements alpins, 4 classes)...")
    inat_by_sci: dict[str, dict[str, Any]] = {}
    inat_by_fr: dict[str, dict[str, Any]] = {}

    for iconic in ("Aves", "Mammalia", "Reptilia", "Amphibia"):
        fr_items = fetch_inat_species_counts(iconic, FRANCE_PLACE_ID, "France")
        alps_items = fetch_inat_species_counts(iconic, ALPS_PLACE_IDS, "Alpes FR")
        for item in fr_items:
            taxon = item.get("taxon", {})
            sci = norm_key(taxon.get("name", ""))
            fr = norm_key(taxon.get("preferred_common_name", ""))
            info = {
                "id": taxon.get("id"),
                "obsFrance": item.get("count", 0),
                "obsAlps": 0,
                "photoUrl": taxon.get("default_photo", {}).get("medium_url") if taxon.get("default_photo") else None,
                "photoAttribution": taxon.get("default_photo", {}).get("attribution") if taxon.get("default_photo") else None,
            }
            if sci:
                inat_by_sci[sci] = info
            if fr and fr not in inat_by_fr:
                inat_by_fr[fr] = info
        for item in alps_items:
            taxon = item.get("taxon", {})
            sci = norm_key(taxon.get("name", ""))
            fr = norm_key(taxon.get("preferred_common_name", ""))
            cnt = item.get("count", 0)
            target = inat_by_sci.get(sci) or inat_by_fr.get(fr)
            if target:
                target["obsAlps"] = max(target["obsAlps"], cnt)
            else:
                info = {
                    "id": taxon.get("id"),
                    "obsFrance": cnt,
                    "obsAlps": cnt,
                    "photoUrl": taxon.get("default_photo", {}).get("medium_url") if taxon.get("default_photo") else None,
                    "photoAttribution": taxon.get("default_photo", {}).get("attribution") if taxon.get("default_photo") else None,
                }
                if sci:
                    inat_by_sci[sci] = info
                if fr:
                    inat_by_fr[fr] = info

    print("4/5 Fusion avec curated_data.py + curated_fauna.py et inférence pédagogique...")
    curated_by_sci = {norm_key(k): v for k, v in ALL_CURATED.items()}
    curated_by_fr = {norm_key(v["frenchHint"]): v for v in ALL_CURATED.values() if v.get("frenchHint")}

    final_species: list[dict[str, Any]] = []
    sci_to_id: dict[str, str] = {}
    fr_to_id: dict[str, str] = {}
    existing_ids: set[str] = set()
    curated_matched = 0

    for idx, s in enumerate(raw_species):
        sci = s["scientificName"]
        fr = s["frenchName"]
        a_class = s["animalClass"]
        bird_id = slugify(fr) or slugify(sci)
        if bird_id in existing_ids:
            bird_id = f"{bird_id}-{slugify(sci.split()[-1])}"
        if bird_id in existing_ids:
            bird_id = f"{bird_id}-{idx}"
        existing_ids.add(bird_id)

        sci_to_id[norm_key(sci)] = bird_id
        fr_to_id[norm_key(fr)] = bird_id

        fam_meta = ALL_FAMILIES_META.get(
            s["family"],
            {
                "fr": s["family"],
                "description": "",
                "silhouette": "passereau" if a_class == "oiseau" else "rongeur_lagomorphe",
                "defaultHabitats": ["plaines_bocages"],
                "defaultSizeClass": "moyen",
                "defaultDiet": "Régime varié selon l'espèce.",
                "defaultColors": ["brun", "gris"],
            },
        )
        ord_meta = ALL_ORDERS_FR.get(s["order"], {"fr": s["order"], "subtitle": "", "description": "", "animalClass": a_class})

        w_info = wiki_data.get(s["wikiTitle"], {})
        wiki_thumb = w_info.get("thumb") or commons_thumb_url(s["commonsFile"], 500)
        range_map_url = commons_thumb_url(s["rangeMapFile"], 500) if s["rangeMapFile"] else None
        canonical_wiki_title = w_info.get("canonicalTitle") or s["wikiTitle"]
        brief = w_info.get("extract") or (
            f"Espèce de la famille des {s['family']} ({fam_meta['fr']}), "
            f"classée « {s['biogeoLabel']} » en France métropolitaine."
        )

        i_info = inat_by_sci.get(norm_key(sci)) or inat_by_fr.get(norm_key(fr))
        obs_fr = i_info["obsFrance"] if i_info else 0
        obs_alps = i_info["obsAlps"] if i_info else 0
        inat_id = i_info["id"] if i_info else None
        inat_photo = i_info["photoUrl"] if i_info else None
        photo_attr = i_info["photoAttribution"] if i_info else ("Wikimedia Commons" if wiki_thumb else None)

        photo_url = inat_photo or wiki_thumb
        fallback_photo_url = wiki_thumb if (inat_photo and wiki_thumb and wiki_thumb != inat_photo) else inat_photo

        curated = curated_by_sci.get(norm_key(sci)) or curated_by_fr.get(norm_key(fr))
        if curated:
            curated_matched += 1
            alpine_tier = curated["alpineTier"]
            altitude_belts = curated["altitudeBelts"]
            altitude_min = curated["altitudeMin"]
            altitude_max = curated["altitudeMax"]
            size_cm = curated["sizeCm"]
            wingspan_cm = curated["wingspanCm"]
            weight_g = curated["weightG"]
            size_class = curated["sizeClass"]
            habitats = curated["habitats"]
            colors = curated["colors"]
            diet = curated["diet"]
            nesting = curated["nesting"]
            migration = curated["migration"]
            field_marks = curated["fieldMarks"]
            voice_desc = curated["voiceDesc"]
            field_tip = curated["fieldTip"]
            fun_fact = curated["funFact"]
            difficulty = curated["difficulty"]
            learning_paths = list(curated.get("learningPaths", []))
            raw_confusions = curated.get("confusionIds", [])
            is_curated = True
        else:
            low_b = norm_key(brief)
            if s["biogeoStatus"] == "erratique":
                alpine_tier = "erratique"
            elif s["biogeoStatus"] == "disparu":
                alpine_tier = "plaines"
            elif any(k in low_b for k in ["haute montagne", "etage alpin", "etage nival", "sommets alpins"]) and obs_alps >= 3:
                alpine_tier = "montagnard"
            elif obs_alps >= 15 and obs_fr > 0 and (obs_alps / max(obs_fr, 1)) >= 0.25:
                alpine_tier = "montagnard"
            elif obs_alps >= 3:
                alpine_tier = "present"
            elif obs_alps >= 1 and s["biogeoStatus"] in ("autochtone", "introduit"):
                alpine_tier = "present"
            else:
                alpine_tier = "plaines"

            habitats = infer_habitats(fam_meta, brief, alpine_tier)
            altitude_belts, altitude_min, altitude_max = infer_altitude_belts(alpine_tier, habitats, brief)
            size_cm = extract_size_cm_from_brief(brief)
            wingspan_cm = None
            weight_g = None
            size_class = fam_meta.get("defaultSizeClass", "moyen")
            colors = fam_meta.get("defaultColors", ["brun", "gris"])
            diet = fam_meta.get("defaultDiet", "Selon la famille")
            nesting = None
            migration = None
            field_marks = []
            voice_desc = None
            field_tip = None
            fun_fact = None
            learning_paths = []
            raw_confusions = []
            is_curated = False

            if s["biogeoStatus"] == "erratique" or obs_fr < 15:
                difficulty = "expert"
            elif obs_fr < 150:
                difficulty = "avance"
            elif obs_fr < 1000:
                difficulty = "intermediaire"
            else:
                difficulty = "debutant"

        is_regular = s["biogeoStatus"] in ("autochtone", "introduit", "endemique")
        in_alps = bool(alpine_tier in ("specialiste", "montagnard", "present") or obs_alps >= 3)
        iucn_fr_primary = primary_iucn_france(s["iucnFrance"], s["biogeoStatus"])

        final_species.append(
            {
                "id": bird_id,
                "taxonomicOrderIndex": idx,
                "animalClass": a_class,
                "classFr": s["classFr"],
                "frenchName": fr,
                "scientificName": sci,
                "authority": s["authority"],
                "wikiTitle": canonical_wiki_title,
                "order": s["order"],
                "orderFr": ord_meta["fr"],
                "family": s["family"],
                "familyFr": fam_meta["fr"],
                "inpnId": s["inpnId"],
                "inatId": inat_id,
                "biogeoStatus": s["biogeoStatus"],
                "biogeoLabel": s["biogeoLabel"],
                "isRegular": is_regular,
                "presence": s["presence"],
                "iucnGlobal": s["iucnGlobal"],
                "iucnFrancePrimary": iucn_fr_primary,
                "iucnFrance": s["iucnFrance"],
                "obsFrance": obs_fr,
                "obsAlps": obs_alps,
                "inAlps": in_alps,
                "alpineTier": alpine_tier,
                "altitudeBelts": altitude_belts,
                "altitudeMin": altitude_min,
                "altitudeMax": altitude_max,
                "silhouette": fam_meta.get("silhouette", "passereau"),
                "sizeClass": size_class,
                "sizeCm": size_cm,
                "wingspanCm": wingspan_cm,
                "weightG": weight_g,
                "habitats": habitats,
                "colors": colors,
                "diet": diet,
                "nesting": nesting,
                "migration": migration,
                "briefDescription": brief,
                "fieldMarks": field_marks,
                "voiceDesc": voice_desc,
                "fieldTip": field_tip,
                "funFact": fun_fact,
                "difficulty": difficulty,
                "photoUrl": photo_url,
                "fallbackPhotoUrl": fallback_photo_url,
                "photoAttribution": photo_attr,
                "rangeMapUrl": range_map_url,
                "learningPaths": learning_paths,
                "rawConfusions": raw_confusions,
                "isCurated": is_curated,
            }
        )

    # Résoudre confusions
    for b in final_species:
        resolved_conf = []
        for c in b.pop("rawConfusions", []):
            cid = sci_to_id.get(norm_key(c["scientificName"]))
            if not cid:
                fc = curated_by_sci.get(norm_key(c["scientificName"]), {}).get("frenchHint")
                if fc:
                    cid = fr_to_id.get(norm_key(fc))
            if cid and cid != b["id"]:
                resolved_conf.append({"id": cid, "diff": c["diff"]})
        b["confusions"] = resolved_conf

    # Résoudre étages alpins (oiseaux + mammifères + reptiles + amphibiens)
    resolved_belts = []
    for belt in ALPINE_BELTS:
        ids = []
        combined_scis = list(belt["emblematicScientificNames"]) + FAUNA_BELT_EMBLEMATICS.get(belt["id"], [])
        for sci_name in combined_scis:
            bid = sci_to_id.get(norm_key(sci_name))
            if not bid:
                fc = curated_by_sci.get(norm_key(sci_name), {}).get("frenchHint")
                if fc:
                    bid = fr_to_id.get(norm_key(fc))
            if bid and bid not in ids:
                ids.append(bid)
        resolved_belts.append({**belt, "emblematicIds": ids})

    # Enrichir les massifs alpins avec les mammifères/reptiles/amphibiens
    resolved_massifs = []
    for m in ALPINE_MASSIFS:
        extra = FAUNA_MASSIF_HIGHLIGHTS.get(m["id"], [])
        resolved_massifs.append({**m, "highlights": list(dict.fromkeys(m["highlights"] + extra))})

    # Résoudre duels de confusions
    resolved_duels = []
    for duel in ALL_CONFUSION_DUELS:
        ids = []
        for sci_name in duel["scientificNames"]:
            bid = sci_to_id.get(norm_key(sci_name))
            if not bid:
                fc = curated_by_sci.get(norm_key(sci_name), {}).get("frenchHint")
                if fc:
                    bid = fr_to_id.get(norm_key(fc))
            if bid and bid not in ids:
                ids.append(bid)
        if len(ids) >= 2:
            resolved_duels.append({**duel, "birdIds": ids})

    # Résoudre parcours d'apprentissage
    resolved_paths = []
    for lp in ALL_LEARNING_PATHS:
        lp_ids = [b["id"] for b in final_species if lp["id"] in b["learningPaths"]]
        resolved_paths.append({**lp, "birdIds": lp_ids})

    # Arbre taxonomique groupé par ordre avec animalClass
    order_stats: dict[str, dict[str, Any]] = {}
    for b in final_species:
        o = b["order"]
        f = b["family"]
        if o not in order_stats:
            om = ALL_ORDERS_FR.get(o, {"fr": o, "subtitle": "", "description": "", "animalClass": b["animalClass"]})
            order_stats[o] = {
                "name": o,
                "fr": om["fr"],
                "subtitle": om["subtitle"],
                "description": om["description"],
                "animalClass": b["animalClass"],
                "count": 0,
                "regularCount": 0,
                "alpsCount": 0,
                "familiesMap": {},
            }
        os_item = order_stats[o]
        os_item["count"] += 1
        if b["isRegular"]:
            os_item["regularCount"] += 1
        if b["inAlps"]:
            os_item["alpsCount"] += 1
        if f not in os_item["familiesMap"]:
            fm = ALL_FAMILIES_META.get(f, {"fr": f, "description": "", "silhouette": b["silhouette"]})
            os_item["familiesMap"][f] = {
                "name": f,
                "fr": fm["fr"],
                "description": fm["description"],
                "silhouette": fm["silhouette"],
                "count": 0,
                "regularCount": 0,
                "alpsCount": 0,
            }
        fam_item = os_item["familiesMap"][f]
        fam_item["count"] += 1
        if b["isRegular"]:
            fam_item["regularCount"] += 1
        if b["inAlps"]:
            fam_item["alpsCount"] += 1

    orders_list = []
    for o in order_stats.values():
        fams = list(o.pop("familiesMap").values())
        o["families"] = fams
        orders_list.append(o)

    with_photo = sum(1 for b in final_species if b["photoUrl"])
    with_brief = sum(1 for b in final_species if b["briefDescription"] and len(b["briefDescription"]) > 40)
    with_inat = sum(1 for b in final_species if b["inatId"])
    regular_count = sum(1 for b in final_species if b["isRegular"])
    alps_count = sum(1 for b in final_species if b["inAlps"])
    alps_spec_count = sum(1 for b in final_species if b["alpineTier"] in ("specialiste", "montagnard"))
    by_class = {
        c: sum(1 for b in final_species if b["animalClass"] == c)
        for c in ("oiseau", "mammifere", "reptile", "amphibien")
    }

    taxonomy_payload = {
        "generatedAt": time.strftime("%Y-%m-%d"),
        "sources": [
            "Wikipédia FR (Oiseaux, Mammifères, Reptiles & Amphibiens en France métropolitaine — UICN France / INPN)",
            "iNaturalist API (observations research-grade France & 6 départements alpins)",
            "Wikimedia Commons (médias & aires de répartition)",
        ],
        "stats": {
            "total": len(final_species),
            "byClass": by_class,
            "regular": regular_count,
            "inAlps": alps_count,
            "alpineSpecialists": alps_spec_count,
            "orders": len(orders_list),
            "families": sum(len(o["families"]) for o in orders_list),
            "curated": curated_matched,
            "withPhoto": with_photo,
            "withInat": with_inat,
        },
        "orders": orders_list,
        "alpineBelts": resolved_belts,
        "alpineMassifs": resolved_massifs,
        "learningPaths": resolved_paths,
        "confusionDuels": resolved_duels,
    }

    print("5/5 Export public/data/species.json et public/data/taxonomy.json...")
    (OUT_DIR / "species.json").write_text(json.dumps(final_species, ensure_ascii=False), encoding="utf-8")
    (OUT_DIR / "taxonomy.json").write_text(json.dumps(taxonomy_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    old_birds = OUT_DIR / "birds.json"
    if old_birds.exists():
        old_birds.unlink()
        print("  Ancien public/data/birds.json supprimé.")

    mb = (OUT_DIR / "species.json").stat().st_size / (1024 * 1024)
    print("\n=== RAPPORT DATASET FAUNE FRANCE & ALPES ===")
    print(f"Total espèces             : {len(final_species)}")
    print(f"  - Oiseaux               : {by_class['oiseau']}")
    print(f"  - Mammifères            : {by_class['mammifere']}")
    print(f"  - Reptiles              : {by_class['reptile']}")
    print(f"  - Amphibiens            : {by_class['amphibien']}")
    print(f"Espèces régulières FR     : {regular_count}")
    print(f"Espèces présentes Alpes   : {alps_count}")
    print(f"Spécialistes/Montagnards  : {alps_spec_count}")
    print(f"Ordres / Familles         : {len(orders_list)} / {taxonomy_payload['stats']['families']}")
    print(f"Fiches expertes matchées  : {curated_matched} / {len(ALL_CURATED)}")
    print(f"Avec photo                : {with_photo} ({with_photo*100/len(final_species):.1f}%)")
    print(f"Avec description complète : {with_brief} ({with_brief*100/len(final_species):.1f}%)")
    print(f"Avec ID iNaturalist       : {with_inat} ({with_inat*100/len(final_species):.1f}%)")
    print(f"Parcours pédagogiques     : {len(resolved_paths)}")
    print(f"Duels de confusions       : {len(resolved_duels)}")
    print(f"Taille species.json       : {mb:.2f} Mo")


if __name__ == "__main__":
    main()
