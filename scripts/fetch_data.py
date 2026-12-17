"""
Lion's Den — zero-cost data pipeline.

Sources:
- Football Soccer API (free key): current/upcoming fixtures, venue coordinates/capacity,
  referee and match detail. We deliberately stay within the free plan's recent-data window.
- FBref: current-season Sporting player/team statistics, squad and Primeira Liga table.
- Sporting.pt + Google News RSS: news.
- OpenStreetMap/Nominatim: fallback venue geocoding.

Important:
The football API key is only used inside GitHub Actions. It is never shipped to the browser.
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
import unicodedata
from difflib import SequenceMatcher
from datetime import datetime, timezone, date, timedelta
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed
from urllib.parse import quote_plus

import pandas as pd
import requests
from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
DATA.mkdir(exist_ok=True)

FSAPI_KEY = os.environ.get("FSAPI_KEY")
FSAPI_BASE = "https://api.footballsoccerapi.com/v1"
FBREF_TEAM = "https://fbref.com/en/squads/13dc44fd/2026-2027/all_comps/Sporting-CP-Stats-All-Competitions"
FBREF_TEAM_ROSTER = "https://fbref.com/en/squads/13dc44fd/2026-2027/roster/Sporting-CP-Roster-Details"
FBREF_LEAGUE = "https://fbref.com/en/comps/32/2026-2027/2026-2027-Primeira-Liga-Stats"
FBREF_SCHEDULE = "https://fbref.com/en/squads/13dc44fd/2026-2027/matchlogs/all_comps/schedule/Sporting-CP-Scores-and-Fixtures-All-Competitions"
SPORTING_NEWS = "https://www.sporting.pt/pt/noticias/futebol"
USER_AGENT = "Mozilla/5.0 (compatible; LionsDen/3.0; +https://github.com/cpscp/lionsden)"

session = requests.Session()
session.headers.update({"User-Agent": USER_AGENT, "Accept-Language": "pt-PT,pt;q=0.9,en;q=0.8"})


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def write_json(name, payload):
    out = {"_updated_at": now_iso(), **payload}
    (DATA / name).write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")


def safe_existing(name):
    p = DATA / name
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return None


def fsapi(path, params=None):
    if not FSAPI_KEY:
        raise RuntimeError("Missing FSAPI_KEY GitHub secret.")
    r = session.get(
        FSAPI_BASE + path,
        headers={"X-API-Key": FSAPI_KEY, "Accept": "application/json"},
        params=params or {},
        timeout=25,
    )
    r.raise_for_status()
    payload = r.json()
    if payload.get("errors"):
        raise RuntimeError(str(payload["errors"]))
    return payload


def fnum(v):
    if v is None or (isinstance(v, float) and pd.isna(v)):
        return None
    s = str(v).strip().replace(",", ".")
    if s in {"", "—", "-", "nan", "None"}:
        return None
    try:
        return float(s)
    except Exception:
        return None


def clean(v):
    if v is None:
        return ""
    s = str(v).strip()
    if s in {"nan", "None"}:
        return ""
    return re.sub(r"\s+", " ", s)



ZEROZERO_TEAM = "https://www.zerozero.pt/equipa/sporting"
SPORTING_FOTMOB_ID = 9768
# Manual first-team/extended-squad inclusions that the automatic Sporting roster
# feed can omit. These are intentionally kept here so scheduled refreshes do not
# remove them again.
MANUAL_SQUAD_ADDITIONS = {
    "Eduardo Felicíssimo": {
        "sofascore_id": 1586645,
        "name": "Eduardo Felicíssimo",
        "position": "DF",
        "nationality": "Portugal",
        "dateOfBirth": "2007-01-08T00:00:00.000Z",
        "shirtNumber": 73,
        "photo": "https://images.fotmob.com/image_resources/playerimages/1648470.png",
        "zerozero_url": "https://www.zerozero.pt/jogador/eduardo-felicissimo/847874",
    },
    "Francisco Silva": {
        "sofascore_id": 1184327,
        "name": "Francisco Silva",
        "position": "GK",
        "nationality": "Portugal",
        "dateOfBirth": "2005-11-20T00:00:00.000Z",
        "shirtNumber": 99,
        "photo": "https://images.fotmob.com/image_resources/playerimages/1463490.png",
        "zerozero_url": "https://www.zerozero.pt/jogador/francisco-silva/664598?epoca_id=156",
    },
}

EXCLUDED_SQUAD_PLAYERS = {"Sotiris Alexandropoulos"}
COACH = "Paulo Fonseca"
COACH_NAMES = {COACH, "Rui Borges"}  # never list coaches as players

POSITION_FALLBACKS = {
    "Rui Silva": "GK", "Kaique Pereira": "GK", "Diego Callai": "GK",
    "Moncef Zekri": "DF", "Zeno Debast": "DF", "Georgios Vagiannidis": "DF",
    "Maxi Araújo": "DF", "Iván Fresneda": "DF", "Gonçalo Inácio": "DF",
    "Rodrigo Dias": "DF", "Ibrahima Ba": "DF", "Eduardo Quaresma": "DF",
    "Sotiris Alexandropoulos": "MF", "Silas Andersen": "MF", "Sergi Altimira": "MF",
    "João Simões": "MF", "Nestory Irankunda": "FW", "Pedro Lima": "MF",
    "Salvador Blopa": "FW", "Issa Doumbia": "MF", "Délcio Aurélio": "FW",
    "Rodrigo Rodrigues": "MF", "Fotis Ioannidis": "FW", "Rafael Nel": "FW",
    "Geny Catamo": "MF", "Nuno Santos": "MF", "Rodrigo Zalazar": "MF",
    "Jesse Derry": "FW", "Luís Guilherme": "FW", "Flávio Gonçalves": "MF",
    "Luis Suárez": "FW",
}
ZEROZERO_URLS = {
    "Rui Silva": "https://www.zerozero.pt/jogador/rui-silva/275322",
    "Kaique Pereira": "https://www.zerozero.pt/jogador/kaique-pereira/721159",
    "Diego Callai": "https://www.zerozero.pt/jogador/diego-callai/508061",
    "Moncef Zekri": "https://www.zerozero.pt/jogador/moncef-zekri/2522483",
    "Zeno Debast": "https://www.zerozero.pt/jogador/zeno-debast/741625",
    "Georgios Vagiannidis": "https://www.zerozero.pt/jogador/georgios-vagiannidis/768651",
    "Maxi Araújo": "https://www.zerozero.pt/jogador/maxi-araujo/631995",
    "Iván Fresneda": "https://www.zerozero.pt/jogador/ivan-fresneda/911570",
    "Gonçalo Inácio": "https://www.zerozero.pt/jogador/goncalo-inacio/384159",
    "Rodrigo Dias": "https://www.zerozero.pt/jogador/rodrigo-dias/509010",
    "Ibrahima Ba": "https://www.zerozero.pt/jogador/ibrahima-ba/1271517",
    "Eduardo Quaresma": "https://www.zerozero.pt/jogador/eduardo-quaresma/160517",
    "Sotiris Alexandropoulos": "https://www.zerozero.pt/jogador/sotiris-alexandropoulos/730898",
    "Silas Andersen": "https://www.zerozero.pt/jogador/silas-andersen/770896",
    "Sergi Altimira": "https://www.zerozero.pt/jogador/sergi-altimira/900472",
    "João Simões": "https://www.zerozero.pt/jogador/joao-simoes/643111",
    "Nestory Irankunda": "https://www.zerozero.pt/jogador/nestory-irankunda/926559",
    "Pedro Lima": "https://www.zerozero.pt/jogador/pedro-lima/717259",
    "Salvador Blopa": "https://zerozero.football/jogador/salvador-blopa/664615",
    "Issa Doumbia": "https://www.zerozero.pt/jogador/issa-doumbia/889152",
    "Délcio Aurélio": "https://www.zerozero.pt/jogador/delcio-aurelio/1848005",
    "Rodrigo Rodrigues": "https://www.zerozero.pt/jogador/rodrigo-rodrigues/669551",
    "Fotis Ioannidis": "https://www.zerozero.pt/jogador/fotis-ioannidis/612628",
    "Rafael Nel": "https://www.zerozero.pt/jogador/rafael-nel/677872",
    "Geny Catamo": "https://www.zerozero.pt/jogador/geny-catamo/639363",
    "Nuno Santos": "https://www.zerozero.pt/jogador/nuno-santos/160873",
    "Rodrigo Zalazar": "https://www.zerozero.pt/jogador/rodrigo-zalazar/689707",
    "Jesse Derry": "https://www.zerozero.pt/jogador/jesse-derry/1189058",
    "Luís Guilherme": "https://www.zerozero.pt/jogador/luis-guilherme/829332",
    "Flávio Gonçalves": "https://www.zerozero.pt/jogador/flavio-goncalves/641690",
    "Luis Suárez": "https://www.zerozero.pt/jogador/luis-suarez/504173",
}


def zz_norm(v):
    s = clean(v).lower()
    s = unicodedata.normalize("NFKD", s)
    return "".join(ch for ch in s if not unicodedata.combining(ch))


def zz_number(v):
    s = clean(v).replace(".", "").replace(",", ".")
    if s in {"", "-", "—"}:
        return None
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    if not m:
        return None
    try:
        return int(float(m.group(0)))
    except Exception:
        return None


def zerozero_player_index():
    """Return {normalised player name: zerozero player URL} from Sporting's current squad."""
    try:
        html = session.get(ZEROZERO_TEAM, timeout=30).text
        soup = BeautifulSoup(html, "html.parser")
        index = {}
        for a in soup.select('a[href*="/jogador/"]'):
            href = a.get("href") or ""
            if not re.search(r"/jogador/[^/]+/\d+", href):
                continue
            name = clean(a.get_text(" ", strip=True))
            if not name:
                continue
            if href.startswith("/"):
                href = "https://zerozero.dk" + href
            index.setdefault(zz_norm(name), href)
        return index
    except Exception as e:
        print("ZeroZero squad warning:", e)
        return {}


def zerozero_player_history(url):
    """Parse ZeroZero career history from the player's zoomstats/history view."""
    result = []
    html = ""
    text_content = ""
    candidates = [
        url.rstrip("/") + "/epocas",
        url + ("&" if "?" in url else "?") + "op=zoomstats&redirm=1",
        url + ("&" if "?" in url else "?") + "op=zoomstats&redirm=1&tpstats=club",
        url,
    ]
    # Direct ZeroZero first. Only accept HTML that actually contains the
    # historical table; otherwise try the indexed text proxy.
    for candidate in candidates:
        try:
            rr = session.get(candidate, timeout=30, headers={"User-Agent": USER_AGENT})
            if rr.ok and len(rr.text) > 5000:
                html = rr.text
                if "Histórico" in rr.text or "HISTÓRICO" in rr.text:
                    break
        except Exception:
            continue

    if html:
        soup = BeautifulSoup(html, "html.parser")
        for table in soup.find_all("table"):
            rows = table.find_all("tr")
            if not rows:
                continue
            headers = [zz_norm(x.get_text(" ", strip=True)) for x in rows[0].find_all(["th","td"])]
            season_key = "epoca" if "epoca" in headers else ("época" if "época" in headers else None)
            club_key = "equipa" if "equipa" in headers else ("clube" if "clube" in headers else None)
            games_key = "j" if "j" in headers else None
            goals_key = "g" if "g" in headers else ("gm" if "gm" in headers else None)
            assists_key = "ast" if "ast" in headers else None
            if not all((season_key, club_key, games_key, goals_key, assists_key)):
                continue
            idx = {h:i for i,h in enumerate(headers)}
            season = ""
            for tr in rows[1:]:
                cells = [clean(x.get_text(" ", strip=True)) for x in tr.find_all(["th","td"])]
                if not cells:
                    continue
                def cell(k):
                    i = idx.get(k)
                    return cells[i] if i is not None and i < len(cells) else ""
                if cell(season_key):
                    season = cell(season_key)
                if season and cell(club_key):
                    result.append({
                        "season": season.replace("-","/"),
                        "club": cell(club_key),
                        "matches": zz_number(cell(games_key)),
                        "goals": zz_number(cell(goals_key)),
                        "assists": zz_number(cell(assists_key))
                    })
            if result:
                return result

    # Jina fallback is useful when ZeroZero serves a challenge page to Actions.
    for scheme in ("https://", "http://"):
        try:
            target = url.split("://", 1)[-1]
            proxy = "https://r.jina.ai/" + scheme + target + "?op=zoomstats&redirm=1"
            pr = session.get(proxy, timeout=45, headers={"User-Agent": USER_AGENT})
            pr.raise_for_status()
            text_content = pr.text
            break
        except Exception:
            continue

    if not text_content:
        return []
    if html:
        soup = BeautifulSoup(html, "html.parser")
        for table in soup.find_all("table"):
            rows = table.find_all("tr")
            if not rows: continue
            headers = [zz_norm(x.get_text(" ", strip=True)) for x in rows[0].find_all(["th","td"])]
            if not {"epoca","equipa","j","g","ast"}.issubset(set(headers)): continue
            idx = {h:i for i,h in enumerate(headers)}
            season = ""
            for tr in rows[1:]:
                cells = [clean(x.get_text(" ", strip=True)) for x in tr.find_all(["th","td"])]
                if not cells: continue
                def cell(k):
                    i = idx.get(k)
                    return cells[i] if i is not None and i < len(cells) else ""
                if cell("epoca"): season = cell("epoca")
                if season and cell("equipa"):
                    result.append({"season":season.replace("-","/"),"club":cell("equipa"),"matches":zz_number(cell("j")),"goals":zz_number(cell("g")),"assists":zz_number(cell("ast"))})
            if result: break
        return result

    lines = text_content.splitlines()
    in_history = False
    season = ""
    for line in lines:
        t = line.strip()
        n = zz_norm(t)
        if "epoca" in n and ("equipa" in n or "clube" in n) and "| j |" in n:
            in_history = True
            continue
        if not in_history: continue
        if not t or t.startswith("EDIÇÕES") or t.startswith("Transferências") or t.startswith("Futsal"):
            if result: break
            continue
        if "|" not in t:
            if result: break
            continue
        cells = [clean(x) for x in t.strip("|").split("|")]
        if len(cells) < 5: continue
        if cells[0]: season = cells[0]
        club = cells[1]
        if season and club and zz_norm(cells[0]) != "epoca":
            result.append({"season":season.replace("-","/"),"club":club,"matches":zz_number(cells[2]),"goals":zz_number(cells[3]),"assists":zz_number(cells[4])})
    return result
def enrich_with_zerozero(players):
    """
    Enrich the Sporting squad with ZeroZero's historical J/G/AST data.
    The current team page supplies the canonical player links, avoiding
    ambiguous name searches such as the many different Rui Silva profiles.
    """
    index = zerozero_player_index()
    if not index:
        return players

    for player in players:
        name = clean(player.get("name"))
        if not name:
            continue

        key = zz_norm(name)
        url = ZEROZERO_URLS.get(name) or index.get(key)

        # Handle minor naming differences between FotMob and ZeroZero.
        if not url:
            candidates = sorted(
                ((SequenceMatcher(None, key, k).ratio(), v) for k, v in index.items()),
                reverse=True
            )
            if candidates and candidates[0][0] >= 0.84:
                url = candidates[0][1]

        if not url:
            continue

        try:
            history = zerozero_player_history(url)
            if history:
                player["zerozero_url"] = url
                player["careerStats"] = history
                # Keep the current-season career row synchronized with the
                # same current-season/all-competitions stats shown on the card.
                for current in player.get("careerStats", []):
                    season_key = str(current.get("season") or "").replace("-", "/")
                    if season_key in {"2026/2027", "2026/27"}:
                        current["season"] = "2026/27"
                        current["matches"] = player.get("stats", {}).get("matches", current.get("matches", 0))
                        current["goals"] = player.get("stats", {}).get("goals", current.get("goals", 0))
                        current["assists"] = player.get("stats", {}).get("assists", current.get("assists", 0))
                # ZeroZero's team page is also authoritative for the
                # Portuguese display name of the player's nationality/position.
                page = session.get(url, timeout=30).text
                text_content = clean(BeautifulSoup(page, "html.parser").get_text(" ", strip=True))
                if "Nacionalidade" in text_content:
                    after = text_content.split("Nacionalidade", 1)[1][:180]
                    nat = re.split(r"País de Nascimento|Posição", after, maxsplit=1)[0].strip()
                    nat = clean(re.sub(r"Dupla Nacionalidade", "", nat))
                    if nat:
                        player["nationality"] = nat.split("Portugal Portugal")[0].strip()
        except Exception as e:
            print("ZeroZero player warning:", name, e)
        time.sleep(0.5)

    return players


def fbref_html(url):
    r = session.get(url, timeout=30)
    r.raise_for_status()
    return r.text


def read_fbref_tables(url):
    html = fbref_html(url)
    chunks = [html]
    soup = BeautifulSoup(html, "html.parser")
    for c in soup.find_all(string=lambda x: isinstance(x, Comment)):
        if "<table" in c:
            chunks.append(str(c))
    tables = []
    for chunk in chunks:
        try:
            tables.extend(pd.read_html(chunk))
        except Exception:
            pass
    # de-duplicate by shape + columns + first row
    out, seen = [], set()
    for df in tables:
        key = (tuple(map(str, df.columns)), len(df), tuple(map(str, df.iloc[0].tolist())) if len(df) else ())
        if key not in seen:
            seen.add(key)
            out.append(df)
    return out, html


def pick_table(tables, required_columns):
    req = {str(x) for x in required_columns}
    for df in tables:
        cols = {str(c) for c in df.columns}
        if req.issubset(cols):
            return df.copy()
    return None


def multi_index_flatten(df):
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = [
            " ".join(str(x) for x in col if str(x) != "nan").strip()
            for col in df.columns
        ]
    else:
        df.columns = [str(c) for c in df.columns]
    return df


def normalize_player_name(v):
    s = clean(v)
    s = re.sub(r"^[^A-Za-zÀ-ÿ0-9]+", "", s)
    return s


def fetch_fbref_stats():
    tables, team_html = read_fbref_tables(FBREF_TEAM)
    normalized_tables = []
    for df in tables:
        normalized_tables.append(multi_index_flatten(df.copy()))
    tables = normalized_tables

    standard = pick_table(tables, ["Player", "MP", "Starts", "Min", "Gls", "Ast"])
    shooting = pick_table(tables, ["Player", "Sh", "SoT"])
    playing = pick_table(tables, ["Player", "Min", "Starts", "Subs"])
    keepers = pick_table(tables, ["Player", "GA", "Saves", "CS"])
    misc = pick_table(tables, ["Player", "CrdY", "CrdR"])
    fixtures = pick_table(tables, ["Date", "Comp", "Venue", "Result", "GF", "GA", "Opponent", "Referee"])

    if standard is None:
        raise RuntimeError("FBref standard player table not found.")

    def rows_for(df):
        if df is None:
            return {}
        out = {}
        for _, r in df.iterrows():
            name = normalize_player_name(r.get("Player"))
            if not name or name == "Squad Total":
                continue
            out[name] = {clean(k): (None if pd.isna(v) else v) for k, v in r.to_dict().items()}
        return out

    sh = rows_for(shooting)
    pt = rows_for(playing)
    kg = rows_for(keepers)
    mi = rows_for(misc)

    # Parse roster photos/profile links. This page is small and usually more stable than individual requests.
    photo_map = {}
    profile_map = {}
    try:
        roster_tables, roster_html = read_fbref_tables(FBREF_TEAM_ROSTER)
        soup = BeautifulSoup(roster_html, "html.parser")
        for a in soup.select('a[href*="/en/players/"]'):
            name = normalize_player_name(a.get_text(" ", strip=True))
            if not name:
                continue
            href = a.get("href")
            if href and href.startswith("/"):
                href = "https://fbref.com" + href
            img = a.find_previous("img")
            if img and img.get("src"):
                photo_map[name] = img.get("src")
            profile_map[name] = href
    except Exception as e:
        print("Roster enrichment warning:", e)

    players = []
    for _, r in standard.iterrows():
        name = normalize_player_name(r.get("Player"))
        if not name or name == "Squad Total":
            continue
        s = {clean(k): (None if pd.isna(v) else v) for k, v in r.to_dict().items()}
        s2 = sh.get(name, {})
        s3 = pt.get(name, {})
        s4 = kg.get(name, {})
        s5 = mi.get(name, {})
        players.append({
            "name": name,
            "nation": clean(s.get("Nation")),
            "position": clean(s.get("Pos")),
            "age": clean(s.get("Age")),
            "matches": int(fnum(s.get("MP")) or 0),
            "starts": int(fnum(s.get("Starts")) or 0),
            "minutes": int(fnum(s.get("Min")) or 0),
            "goals": int(fnum(s.get("Gls")) or 0),
            "assists": int(fnum(s.get("Ast")) or 0),
            "yellow": int(fnum(s.get("CrdY")) or fnum(s5.get("CrdY")) or 0),
            "red": int(fnum(s.get("CrdR")) or fnum(s5.get("CrdR")) or 0),
            "shots": int(fnum(s2.get("Sh")) or 0),
            "shots_on_target": int(fnum(s2.get("SoT")) or 0),
            "saves": int(fnum(s4.get("Saves")) or 0),
            "goals_against": int(fnum(s4.get("GA")) or 0),
            "clean_sheets": int(fnum(s4.get("CS")) or 0),
            "photo": photo_map.get(name),
            "profile": profile_map.get(name),
        })

    # Team-level values from the player tables + schedule.
    official_rows = []
    if fixtures is not None:
        for _, r in fixtures.iterrows():
            comp = zz_norm(r.get("Comp"))
            result = clean(r.get("Result"))
            if not result or "friendly" in comp or "amig" in comp:
                continue
            gf = fnum(r.get("GF")); ga = fnum(r.get("GA"))
            if gf is None or ga is None:
                continue
            official_rows.append(r)

    team = {
        "matches": len(official_rows),
        "wins": sum(clean(r.get("Result")) == "W" for r in official_rows),
        "draws": sum(clean(r.get("Result")) == "D" for r in official_rows),
        "losses": sum(clean(r.get("Result")) == "L" for r in official_rows),
        "goals": sum(int(fnum(r.get("GF")) or 0) for r in official_rows),
        "goals_against": sum(int(fnum(r.get("GA")) or 0) for r in official_rows),
        "clean_sheets": sum(int(int(fnum(r.get("GA")) or 0) == 0) for r in official_rows),
    }
    team["points"] = team["wins"] * 3 + team["draws"]
    team["win_rate"] = round(team["wins"] / team["matches"] * 100, 1) if team["matches"] else 0
    team["goals_per_match"] = round(team["goals"] / team["matches"], 2) if team["matches"] else 0
    team["goals_against_per_match"] = round(team["goals_against"] / team["matches"], 2) if team["matches"] else 0

    # Possession is available on the match-log table; average only numeric values.
    poss = []
    if fixtures is not None and "Poss" in fixtures.columns:
        for v in fixtures["Poss"].tolist():
            n = fnum(v)
            if n is not None:
                poss.append(n)
    team["possession_avg"] = round(sum(poss) / len(poss), 1) if poss else None

    # Form from the most recent completed matches.
    form = []
    recent_results = []
    if fixtures is not None:
        for _, r in fixtures.iterrows():
            result = clean(r.get("Result"))
            if result in {"W", "D", "L"}:
                form.append(result)
                recent_results.append({
                    "date": clean(r.get("Date")),
                    "competition": clean(r.get("Comp")),
                    "venue": clean(r.get("Venue")),
                    "result": result,
                    "gf": int(fnum(r.get("GF")) or 0),
                    "ga": int(fnum(r.get("GA")) or 0),
                    "opponent": clean(r.get("Opponent")),
                    "referee": clean(r.get("Referee")),
                })
    team["form"] = form[-6:]
    team["recent_matches"] = recent_results[-6:]

    # Full schedule from FBref is useful as a fallback for dates beyond the free API's window.
    schedule_rows = []
    if fixtures is not None:
        for _, r in fixtures.iterrows():
            d = clean(r.get("Date"))
            if not d:
                continue
            schedule_rows.append({
                "date": d,
                "time": clean(r.get("Time")),
                "competition": clean(r.get("Comp")),
                "round": clean(r.get("Round")),
                "venue_side": clean(r.get("Venue")),
                "result": clean(r.get("Result")),
                "gf": int(fnum(r.get("GF")) or 0) if clean(r.get("Result")) else None,
                "ga": int(fnum(r.get("GA")) or 0) if clean(r.get("Result")) else None,
                "opponent": clean(r.get("Opponent")).replace("tr ", "").replace("fr ", "").replace("eng ", "").replace("it ", "").replace("ua ", "").replace("es ", ""),
                "possession": fnum(r.get("Poss")),
                "attendance": int(fnum(r.get("Attendance")) or 0) if fnum(r.get("Attendance")) is not None else None,
                "referee": clean(r.get("Referee")),
                "match_report": clean(r.get("Match Report")),
            })

    write_json("squad.json", {
        "season": "2026/27",
        "competition_scope": "All competitions",
        "players": players,
        "source": "FBref",
    })
    write_json("team-stats.json", {
        "season": "2026/27",
        "team": team,
        "source": "FBref",
    })
    write_json("fbref-schedule.json", {
        "season": "2026/27",
        "fixtures": schedule_rows,
        "source": "FBref",
    })


SOFA_PROXY_URL = os.environ.get("SOFA_PROXY_URL", "https://lions-den-zerozero-proxy.lionsdenscp.workers.dev/sofa")
_SOFA_DIRECT_BLOCKED = False


def sofa_get(path, params=None):
    """SofaScore API. GitHub Actions IPs often get 403, so try the API host,
    then the website's /api/v1 path, then the Cloudflare Worker passthrough."""
    global _SOFA_DIRECT_BLOCKED
    if not _SOFA_DIRECT_BLOCKED:
        for base in ("https://api.sofascore.com/api/v1", "https://www.sofascore.com/api/v1"):
            try:
                r = session.get(base + path, params=params or {}, timeout=10,
                                headers={"User-Agent": USER_AGENT, "Referer": "https://www.sofascore.com/",
                                         "Accept": "application/json,text/plain,*/*"})
                if r.status_code not in (401, 403, 429):
                    r.raise_for_status()
                    return r.json()
                print(f"SofaScore direct blocked at {base} ({r.status_code}).")
            except requests.exceptions.ConnectionError:
                pass
        _SOFA_DIRECT_BLOCKED = True
        print("SofaScore direct blocked; using Worker proxy.")
    if not SOFA_PROXY_URL:
        raise RuntimeError("SofaScore blocked and no proxy configured")
    r = session.get(SOFA_PROXY_URL, params={"path": path, **(params or {})}, timeout=25,
                    headers={"User-Agent": USER_AGENT})
    r.raise_for_status()
    return r.json()


def fotmob_get(path, params=None):
    url = "https://www.fotmob.com" + path
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "application/json,text/plain,*/*",
        "Referer": "https://www.fotmob.com/"
    }
    r = session.get(url, params=params or {}, headers=headers, timeout=25)
    if r.status_code in (401, 403, 429):
        # Desde dez/2026 a API da FotMob exige o cabeçalho assinado x-mas (401)
        # e por vezes bloqueia os IPs do GitHub (403).
        # As páginas públicas trazem o mesmo JSON em __NEXT_DATA__.
        page = _fotmob_page_data(path, params or {})
        if page is not None:
            return page
    r.raise_for_status()
    return r.json()

_FOTMOB_PAGE_CACHE = {}
def _fotmob_page_data(path, params):
    p = dict(params)
    if path == "/api/data/matchDetails" and p.get("matchId"):
        page, key = f"/match/{p['matchId']}", None
    elif path == "/api/data/teams" and p.get("id"):
        page, key = f"/teams/{p['id']}/overview/x", f"team-{p['id']}"
    elif path == "/api/data/playerData" and p.get("id"):
        page, key = f"/players/{p['id']}/x", f"player:{p['id']}"
    elif path == "/api/data/leagues" and p.get("id"):
        page, key = f"/leagues/{p['id']}/overview/x", None
        if p.get("season"):
            page += "?season=" + str(p["season"])
    else:
        return None
    if page in _FOTMOB_PAGE_CACHE:
        return _FOTMOB_PAGE_CACHE[page]
    try:
        r = session.get("https://www.fotmob.com" + page, timeout=30,
                        headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml"})
        r.raise_for_status()
        m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', r.text, re.S)
        if not m:
            return None
        pp = (json.loads(m.group(1)).get("props") or {}).get("pageProps") or {}
        if key:
            data = (pp.get("fallback") or {}).get(key)
        else:
            data = pp if ("general" in pp or "details" in pp) else None
        if isinstance(data, dict) and data:
            _FOTMOB_PAGE_CACHE[page] = data
            return data
    except Exception as e:
        print("FotMob page fallback failed:", page, e)
    return None

def _first_dict(obj, *keys):
    if not isinstance(obj, dict):
        return {}
    for k in keys:
        v = obj.get(k)
        if isinstance(v, dict):
            return v
    return {}

def _first_list(obj, *keys):
    if not isinstance(obj, dict):
        return []
    for k in keys:
        v = obj.get(k)
        if isinstance(v, list):
            return v
    return []

def _obj(v):
    return v if isinstance(v, dict) else {}

def _fixture_competition(x, stamp):
    raw = x.get("competition") or x.get("league") or x.get("tournament")
    if isinstance(raw, dict):
        name = clean(raw.get("name") or raw.get("leagueName") or raw.get("tournamentName"))
        if name: return name
    elif isinstance(raw, str) and raw.strip():
        return raw.strip()
    d = datetime.fromtimestamp(stamp, timezone.utc).date().isoformat()
    if d in {"2026-07-14","2026-07-20","2026-07-25","2026-07-31"}: return "Amigável"
    if d in {"2026-09-09","2026-10-13","2026-10-21","2026-11-03","2026-11-25"}: return "Liga dos Campeões"
    if d == "2026-10-27": return "Taça da Liga"
    return "Liga Portugal"

def fetch_fotmob_core():
    """Primary zero-cost source: FotMob public web data."""
    team_id = 9768
    payload = fotmob_get("/api/data/teams", {"id": team_id, "ccode3": "PRT"})

    # ---- Fixtures ----
    fxroot = _first_dict(payload, "fixtures")
    allfx = _first_dict(fxroot, "allFixtures")
    raw_fixtures = _first_list(allfx, "fixtures")
    if not raw_fixtures:
        raw_fixtures = _first_list(fxroot, "fixtures")

    fixtures = []
    for x in raw_fixtures:
        home = x.get("home") or x.get("homeTeam") or {}
        away = x.get("away") or x.get("awayTeam") or {}
        st = x.get("status") or {}
        utc = st.get("utcTime") or x.get("utcTime") or x.get("matchTimeUTCDate")
        if not utc:
            continue
        try:
            stamp = int(datetime.fromisoformat(str(utc).replace("Z", "+00:00")).timestamp())
        except Exception:
            continue
        finished = bool(st.get("finished")) or str(st.get("reason", "")).lower() in {"ft", "full time"}
        score = x.get("score") or {}
        hs = score.get("home") if isinstance(score, dict) else None
        aas = score.get("away") if isinstance(score, dict) else None
        if hs is None:
            hs = home.get("score")
        if aas is None:
            aas = away.get("score")
        comp = x.get("competition") or x.get("league") or {}
        venue = _obj(x.get("venue"))
        fixtures.append({
            "id": x.get("id") or x.get("matchId"),
            "date": stamp,
            "kickoff_date": datetime.fromtimestamp(stamp, timezone.utc).date().isoformat(),
            "kickoff_local_time": datetime.fromtimestamp(stamp, timezone.utc).strftime("%H:%M"),
            "status": {
                "short": "finished" if finished else ("live" if st.get("started") and not finished else "scheduled"),
                "long": "Terminado" if finished else ("Em direto" if st.get("started") else "Agendado")
            },
            "referee": None,
            "venue": {
                "name": clean(venue.get("name")),
                "city": clean(venue.get("city")),
                "lat": venue.get("latitude"),
                "lon": venue.get("longitude"),
                "capacity": venue.get("capacity")
            },
            "competition": {
                "name": _fixture_competition(x, stamp),
                "round": clean(x.get("round") or x.get("matchday")),
                "season": "2026/27"
            },
            "home": {"id": home.get("id"), "name": clean(home.get("name"))},
            "away": {"id": away.get("id"), "name": clean(away.get("name"))},
            "goals": {"home": hs if finished else None, "away": aas if finished else None},
            "half_time": {"home": None, "away": None},
            "source": "FotMob"
        })

    fixtures = {str(x["id"]): x for x in fixtures if x.get("id")}.values()
    fixtures = sorted(fixtures, key=lambda x: x.get("date") or 0)
    if not fixtures:
        raise RuntimeError("FotMob returned no Sporting fixtures.")

    # Only these completed Sporting CP first-team fixtures are allowed to feed
    # player statistics. This prevents pre-season/friendly matches from being
    # counted and also prevents matches belonging to Sporting CP B/U23.
    official_fixture_ids = {
        str(f.get("id"))
        for f in fixtures
        if f.get("id")
        and f.get("status", {}).get("short") == "finished"
        and is_official_sporting_competition((f.get("competition") or {}).get("name"))
        and (
            int(f.get("home", {}).get("id") or 0) == SPORTING_FOTMOB_ID
            or int(f.get("away", {}).get("id") or 0) == SPORTING_FOTMOB_ID
        )
    }

    # Match details for next 8 and last 4 provide referee/venue/map data.
    for f in list(fixtures)[-4:] + [x for x in fixtures if x["date"] > int(time.time())][:8]:
        try:
            md = fotmob_get("/api/data/matchDetails", {"matchId": f["id"]})
            content = _first_dict(md, "content")
            facts = _first_dict(content, "matchFacts")
            info = _first_dict(facts, "infoBox")
            referee = info.get("Referee") or info.get("referee")
            if isinstance(referee, dict):  # páginas públicas da FotMob: {"text": nome, ...}
                referee = referee.get("text") or referee.get("name") or ""
            if referee and str(referee).strip():
                f["referee"] = clean(referee)
            venue = f.get("venue") or {}
            for key, value in {
                "name": venue.get("name") or info.get("Stadium"),
                "city": venue.get("city") or info.get("Location")
            }.items():
                if value:
                    venue[key] = clean(value)
            f["venue"] = venue
        except Exception as e:
            print("FotMob match detail warning:", f.get("id"), e)

    write_json("fixtures.json", {
        "team_id": team_id,
        "fixtures": list(fixtures),
        "source": "FotMob",
        "season": "2026/27"
    })

    # ---- Squad + player season stats ----
    squad_root = _first_dict(payload, "squad")
    groups = []
    def collect_squad_nodes(obj):
        if isinstance(obj, dict):
            pid = obj.get("id") or obj.get("playerId")
            name = obj.get("name")
            if pid and name and not isinstance(name, dict) and not obj.get("isCoach") and name not in COACH_NAMES: groups.append(obj)
            for value in obj.values(): collect_squad_nodes(value)
        elif isinstance(obj, list):
            for value in obj: collect_squad_nodes(value)
    collect_squad_nodes(squad_root)
    dedup = {}
    for m in groups: dedup[str(m.get("id") or m.get("playerId"))] = m
    groups = list(dedup.values())

    players = []
    for m in groups:
        pid = m.get("id") or m.get("playerId")
        if not pid:
            continue
        player = {
            "fotmob_id": pid,
            "name": clean(m.get("name")),
            "position": clean(m.get("rolePosition") or m.get("position") or POSITION_FALLBACKS.get(clean(m.get("name")))),
            "nationality": clean(m.get("cname") or m.get("country")),
            "photo": f"https://images.fotmob.com/image_resources/playerimages/{pid}.png",
            "stats": {}
        }
        try:
            pd = fotmob_get("/api/data/playerData", {"id": pid, "includeMarketValues": "true"})

            def deep_find(obj, keys):
                if isinstance(obj, dict):
                    for key in keys:
                        value = obj.get(key)
                        if value not in (None, "", []):
                            return value
                    for value in obj.values():
                        found = deep_find(value, keys)
                        if found not in (None, "", []):
                            return found
                elif isinstance(obj, list):
                    for value in obj:
                        found = deep_find(value, keys)
                        if found not in (None, "", []):
                            return found
                return None

            shirt = (
                m.get("shirtNumber")
                or m.get("shirt_number")
                or m.get("jerseyNumber")
                or m.get("jersey_number")
                or deep_find(pd, {"shirtNumber","shirt_number","jerseyNumber","jersey_number"})
            )
            if shirt not in (None, ""):
                try: player["shirtNumber"] = int(shirt)
                except Exception: player["shirtNumber"] = shirt

            caps = deep_find(pd, {"internationalCaps","internationalAppearances","nationalTeamAppearances","caps"})
            if caps not in (None, ""):
                try: player["internationalCaps"] = int(float(caps))
                except Exception: pass

            history = deep_find(pd, {"careerHistory","careerItems","previousTeams","teamHistory","career"})
            career=[]
            if isinstance(history, dict):
                history = history.get("careerItems") or history.get("items") or history.get("teams") or history

            # FotMob careerHistory.careerItems is grouped into senior/youth/national-team.
            if isinstance(history, dict):
                groups = []
                for group_name in ("senior","youth","national team","nationalTeam"):
                    group = history.get(group_name)
                    if isinstance(group, dict):
                        groups.append(group)
                for group in groups:
                    for item in (group.get("teamEntries") or []):
                        if not isinstance(item, dict): continue
                        club=item.get("team") or item.get("teamName") or item.get("clubName")
                        start=item.get("startDate")
                        end=item.get("endDate")
                        period=clean(start)
                        if end: period=(period+" → "+clean(end)).strip()
                        if club: career.append({"period":period,"club":clean(club)})
                    for item in (group.get("seasonEntries") or []):
                        if not isinstance(item, dict): continue
                        club=item.get("team") or item.get("teamName") or item.get("clubName")
                        period=item.get("seasonName") or item.get("season")
                        if club: career.append({"period":clean(period),"club":clean(club)})

            if isinstance(history, list):
                for item in history:
                    if not isinstance(item, dict): continue
                    team=item.get("team") if isinstance(item.get("team"),dict) else {}
                    club=item.get("teamName") or item.get("clubName") or team.get("name") or item.get("name")
                    period=item.get("seasonName") or item.get("season") or item.get("period") or item.get("year")
                    if club: career.append({"period":clean(period),"club":clean(club)})
            if career:
                seen=set(); player["career"]=[]
                for item in career:
                    key=(item["period"],item["club"])
                    if key not in seen:
                        seen.add(key); player["career"].append(item)

            seasons = pd.get("statSeasons") or []

            # Keep a season-by-season career dataset for the player card.
            # FotMob has changed the exact nesting of statSeasons over time,
            # so read the common fields defensively.
            career_stats = []
            def walk_season_stats(obj, season_name=None, club_name=None):
                if isinstance(obj, dict):
                    sn = obj.get("seasonName") or obj.get("season") or season_name
                    club = obj.get("teamName") or obj.get("clubName") or club_name
                    team = obj.get("team")
                    if isinstance(team, dict):
                        club = club or team.get("name")
                    stats_obj = obj.get("stats") if isinstance(obj.get("stats"), dict) else obj
                    games = stats_obj.get("appearances", stats_obj.get("matches", stats_obj.get("games", stats_obj.get("played"))))
                    goals = stats_obj.get("goals")
                    assists = stats_obj.get("assists")
                    if sn and club and any(v is not None for v in (games, goals, assists)):
                        career_stats.append({
                            "season": str(sn).replace("-", "/"),
                            "club": str(club),
                            "matches": int(fnum(games) or 0),
                            "goals": int(fnum(goals) or 0),
                            "assists": int(fnum(assists) or 0)
                        })
                    for k,v in obj.items():
                        if k not in {"stats"}:
                            walk_season_stats(v, sn, club)
                elif isinstance(obj, list):
                    for v in obj:
                        walk_season_stats(v, season_name, club_name)
            walk_season_stats(seasons)
            seen_cs=set()
            player["careerStats"]=[]
            for row in career_stats:
                key=(row["season"],row["club"])
                if key not in seen_cs:
                    seen_cs.add(key)
                    player["careerStats"].append(row)

            season = next((z for z in seasons if str(z.get("seasonName", "")).replace("-", "/") in {"2026/2027", "2026/27"}), None)
            if not season and seasons:
                season = seasons[0]
            stats = {}
            recent = pd.get("recentMatches") or []
            current_matches = []
            for rm in recent:
                md = ((rm.get("matchDate") or {}).get("utcTime") if isinstance(rm.get("matchDate"), dict) else None)
                try:
                    rts = datetime.fromisoformat(str(md).replace("Z", "+00:00")).timestamp() if md else 0
                except Exception:
                    rts = 0
                if rts >= datetime(2026, 7, 1, tzinfo=timezone.utc).timestamp():
                    current_matches.append(rm)
            # IMPORTANT: recentMatches also contains national-team matches.
            # The app's player stats are strictly Sporting CP stats.
            # Use the normalised fixture feed as the authoritative match-id map
            # before filtering, so friendlies can never leak into official stats.
            fixture_by_id = {
                str(f.get("id")): f
                for f in fixtures
                if f.get("id")
            }
            played = []
            for rm in current_matches:
                match_id = rm.get("matchId") or rm.get("id") or rm.get("eventId")
                team_id = int(fnum(rm.get("teamId")) or 0)
                team_name = zz_norm(rm.get("teamName"))
                is_first_team = team_id == SPORTING_FOTMOB_ID or team_name in {"sporting cp", "sporting"}
                # Explicitly reject B/U23/U19/other Sporting sides.
                is_reserve = any(x in team_name for x in ("sporting cp b", "sporting b", "sporting u23", "sporting u19", "sporting sub23"))
                # Reject friendlies/exhibition matches explicitly before relying
                # on match IDs. FotMob recentMatches can expose a friendly with
                # a matchId that is present in the broader feed, so the ID alone
                # must never override the competition filter.
                comp = rm.get("competition") or rm.get("league") or rm.get("tournament") or {}
                comp_name = comp.get("name") if isinstance(comp, dict) else comp
                # The normalised Sporting fixture feed is authoritative whenever
                # we have a match ID. FotMob recentMatches can omit the
                # competition or label a friendly differently; never allow that
                # to make a non-official match enter the official player stats.
                fixture = fixture_by_id.get(str(match_id)) if match_id is not None else None
                fixture_comp_name = ""
                if fixture:
                    fixture_comp_name = clean((fixture.get("competition") or {}).get("name"))
                    if fixture_comp_name:
                        comp_name = fixture_comp_name
                if not is_official_sporting_competition(comp_name):
                    continue
                if match_id is not None and official_fixture_ids:
                    is_official = str(match_id) in official_fixture_ids
                else:
                    is_official = is_official_sporting_competition(comp_name)
                if is_first_team and not is_reserve and is_official and (fnum(rm.get("minutesPlayed")) or 0) > 0:
                    played.append(rm)
            stats["matches"] = len(played)
            # Keep a competition-level breakdown for the current season so the
            # app can show player leaders consistently with the team competition
            # filter. This uses the same official/first-team match set as the
            # global player stats above.
            # recentMatches frequently omits the competition name. Use the
            # already-normalised Sporting fixture feed as the authoritative
            # match-id -> competition mapping so player leaders use exactly
            # the same competition scope as team statistics.
            by_comp = {}
            for rm in played:
                match_id = rm.get("matchId") or rm.get("id") or rm.get("eventId")
                comp = rm.get("competition") or rm.get("league") or rm.get("tournament") or {}
                comp_name = comp.get("name") if isinstance(comp, dict) else comp
                fixture = fixture_by_id.get(str(match_id)) if match_id is not None else None
                if fixture:
                    fixture_comp = (fixture.get("competition") or {}).get("name")
                    if fixture_comp:
                        comp_name = fixture_comp
                comp_name = clean(comp_name) or "Outra competição"
                bucket = by_comp.setdefault(comp_name, {"matches":0,"minutes":0,"goals":0,"assists":0,"yellow":0,"red":0})
                bucket["matches"] += 1
                bucket["minutes"] += int(fnum(rm.get("minutesPlayed")) or 0)
                bucket["goals"] += int(fnum(rm.get("goals")) or 0)
                bucket["assists"] += int(fnum(rm.get("assists")) or 0)
                bucket["yellow"] += int(fnum(rm.get("yellowCards")) or 0)
                bucket["red"] += int(fnum(rm.get("redCards")) or 0)
            stats["byCompetition"] = by_comp
            # "Titular" is deliberately not exposed: provider bench/start flags
            # are not considered reliable enough for the app's core statistics.
            stats["minutes"] = int(sum(fnum(rm.get("minutesPlayed")) or 0 for rm in played))
            stats["goals"] = int(sum(fnum(rm.get("goals")) or 0 for rm in played))
            stats["assists"] = int(sum(fnum(rm.get("assists")) or 0 for rm in played))
            stats["yellow"] = int(sum(fnum(rm.get("yellowCards")) or 0 for rm in played))
            stats["red"] = int(sum(fnum(rm.get("redCards")) or 0 for rm in played))

            # Clean sheets are calculated only from Sporting matches in which
            # the goalkeeper actually played: Sporting conceded 0 = 1 CS.
            if "goalkeeper" in zz_norm(player.get("position")) or player.get("position") == "GK" or "goalkeeper" in zz_norm(m.get("rolePosition")):
                cs = 0
                for rm in played:
                    hs = fnum(rm.get("homeScore"))
                    aw = fnum(rm.get("awayScore"))
                    if hs is None or aw is None:
                        score_text = str(rm.get("score") or rm.get("scoreStr") or "")
                        sm = re.search(r"(\\d+)\\s*[-:]\\s*(\\d+)", score_text)
                        if sm:
                            hs, aw = int(sm.group(1)), int(sm.group(2))
                    if hs is None or aw is None:
                        continue
                    is_home = rm.get("isHome", rm.get("isHomeTeam"))
                    if is_home is True or str(is_home).lower() in {"true", "1"}:
                        conceded = aw
                    elif is_home is False or str(is_home).lower() in {"false", "0"}:
                        conceded = hs
                    else:
                        team_side = str(rm.get("teamSide") or rm.get("side") or "").lower()
                        conceded = aw if team_side in {"home","h"} else hs if team_side in {"away","a"} else None
                    if conceded == 0:
                        cs += 1
                stats["cleanSheets"] = cs

            ratings = []
            for rm in played:
                rp = rm.get("ratingProps") or {}
                fb = (rp.get("num") or {}).get("fallback") if isinstance(rp.get("num"), dict) else None
                value = (fb or {}).get("number") if isinstance(fb, dict) else None
                if value is not None:
                    ratings.append(float(value))
            if ratings:
                stats["rating"] = round(sum(ratings) / len(ratings), 2)
            player["stats"] = stats
            dob = _first_dict(pd, "birthDate")
            player["dateOfBirth"] = dob.get("iso") or dob.get("date") if dob else None
        except Exception as e:
            print("FotMob player warning:", pid, e)
        players.append(player)

    if players:
        # ZeroZero is used specifically for career history (season / club / J / G / AST).
        players = enrich_with_zerozero(players)

        old_squad = safe_existing("squad.json") or {}
        old_players = old_squad.get("squad") or old_squad.get("players") or []
        old_by_name = {normalize_player_name(p.get("name")).lower(): p for p in old_players if p.get("name")}
        for p in players:
            old = old_by_name.get(normalize_player_name(p.get("name")).lower(), {})
            p["position"] = p.get("position") or old.get("position") or POSITION_FALLBACKS.get(p.get("name"), "")
            p["nationality"] = p.get("nationality") or old.get("nationality")
            p["dateOfBirth"] = p.get("dateOfBirth") or old.get("dateOfBirth")
            for field in ("shirtNumber","internationalCaps","career","careerStats","sofascore_id"):
                if not p.get(field) and old.get(field) not in (None,"",[]): p[field] = old[field]
            # Keep the career table's current-season row synchronized with
            # the exact all-competitions stats shown in the player card.
            current_stats = p.get("stats") or {}
            for row in p.get("careerStats") or []:
                season_key = str(row.get("season") or "").replace("-", "/")
                if season_key in {"2026/2027", "2026/27"}:
                    row["season"] = "2026/27"
                    row["matches"] = current_stats.get("matches", row.get("matches", 0))
                    row["goals"] = current_stats.get("goals", row.get("goals", 0))
                    row["assists"] = current_stats.get("assists", row.get("assists", 0))
        write_json("squad.json", {
            "team": "Sporting Clube de Portugal",
            "crest": "https://images.fotmob.com/image_resources/logo/teamlogo/9768.png",
            "coach": COACH,
            "season": "2026/27",
            "squad": players,
            "source": "FotMob"
        })

    # ---- Primeira Liga standings ----
    league = fotmob_get("/api/data/leagues", {"id": 61, "season": "2026/2027", "ccode3": "PRT"})
    rows = []
    for block in _first_list(league, "table"):
        data = _first_dict(block, "data")
        table = _first_dict(data, "table")
        for r in _first_list(table, "all"):
            scores = str(r.get("scoresStr") or "0-0").split("-")
            rows.append({
                "position": r.get("idx"),
                "team": {
                    "id": r.get("id"),
                    "name": r.get("name"),
                    "shortName": r.get("shortName") or r.get("name"),
                    "tla": None,
                    "crest": f"https://images.fotmob.com/image_resources/logo/teamlogo/{r.get('id')}.png" if r.get("id") else None
                },
                "playedGames": r.get("played", 0),
                "won": r.get("wins", 0),
                "draw": r.get("draws", 0),
                "lost": r.get("losses", 0),
                "points": r.get("pts", 0),
                "goalsFor": int(scores[0]) if scores and scores[0].isdigit() else 0,
                "goalsAgainst": int(scores[1]) if len(scores) > 1 and scores[1].isdigit() else 0,
                "goalDifference": r.get("goalConDiff", 0)
            })
    if rows:
        rows.sort(key=lambda r: r.get("position") or 999)
        write_json("standings.json", {
            "competition": "Primeira Liga",
            "season": "2026/27",
            "table": rows,
            "source": "FotMob"
        })

    # ---- Team stats derived from current fixtures + player totals ----
    now = int(time.time())
    played = [
        f for f in fixtures
        if f["date"] <= now
        and f["goals"]["home"] is not None
        and "friendli" not in zz_norm(f.get("competition",{}).get("name"))
        and "amig" not in zz_norm(f.get("competition",{}).get("name"))
    ]
    team = {"matches":0,"wins":0,"draws":0,"losses":0,"goals":0,"goals_against":0,
            "assists":0,"shots":0,"shots_on_target":0,"clean_sheets":0,"form":[],"recent_matches":[]}
    for f in played:
        h, a = int(f["goals"]["home"]), int(f["goals"]["away"])
        home = f["home"].get("id") == team_id
        gf, ga = (h,a) if home else (a,h)
        res = "W" if gf > ga else "D" if gf == ga else "L"
        team["matches"] += 1; team["goals"] += gf; team["goals_against"] += ga
        team[{"W":"wins","D":"draws","L":"losses"}[res]] += 1
        team["clean_sheets"] += int(ga == 0); team["form"].append(res)
        team["recent_matches"].append({
            "date": f["kickoff_date"], "competition": f["competition"]["name"],
            "venue": "Casa" if home else "Fora", "result": res, "gf": gf, "ga": ga,
            "opponent": (f["away"] if home else f["home"])["name"]
        })
    for p in players:
        st = p.get("stats") or {}
        for k in ("assists","shots","shots_on_target"):
            team[k] += int(fnum(st.get(k)) or 0)
    team["form"] = team["form"][-6:]
    team["recent_matches"] = team["recent_matches"][-6:]
    write_json("team-stats.json", {"season":"2026/27","team":team,"source":"FotMob"})

def fetch_sofascore_fixtures():
    """Use SofaScore's public team feed as the primary current-season fixture source."""
    team_id = 3001
    events = []
    for direction in ("last", "next"):
        for page in range(0, 3):
            try:
                payload = sofa_get(f"/team/{team_id}/events/{direction}/{page}")
                batch = payload.get("events", [])
                if not batch:
                    break
                events.extend(batch)
                if not payload.get("hasNextPage"):
                    break
            except Exception as e:
                print("Sofascore fixtures warning:", direction, page, e)
                break

    unique = {str(e.get("id")): e for e in events if e.get("id")}
    normalized = []

    for e in unique.values():
        home = e.get("homeTeam") or {}
        away = e.get("awayTeam") or {}
        if home.get("id") != team_id and away.get("id") != team_id:
            continue

        ts = e.get("startTimestamp")
        if not ts:
            continue

        status = e.get("status") or {}
        stype = clean(status.get("type")).lower()
        finished = stype in {"finished", "afterpenalties", "afterextra"}
        home_score = e.get("homeScore") or {}
        away_score = e.get("awayScore") or {}

        venue = e.get("venue") or {}
        normalized.append({
            "id": e.get("id"),
            "custom_id": clean(e.get("customId")),
            "date": int(ts),
            "kickoff_date": datetime.fromtimestamp(int(ts), timezone.utc).date().isoformat(),
            "kickoff_local_time": datetime.fromtimestamp(int(ts), timezone.utc).strftime("%H:%M"),
            "status": {
                "short": "finished" if finished else ("live" if stype == "inprogress" else "scheduled"),
                "long": clean(status.get("description")) or ("Terminado" if finished else "Agendado")
            },
            "referee": None,
            "venue": {
                "name": clean(venue.get("name")),
                "city": clean(venue.get("city")),
                "lat": venue.get("latitude"),
                "lon": venue.get("longitude"),
                "capacity": venue.get("capacity"),
            },
            "competition": {
                "name": clean((e.get("tournament") or {}).get("name")),
                "round": clean((e.get("roundInfo") or {}).get("name")),
                "season": "2026/27"
            },
            "home": {"id": home.get("id"), "name": clean(home.get("name"))},
            "away": {"id": away.get("id"), "name": clean(away.get("name"))},
            "goals": {
                "home": home_score.get("current") if finished else None,
                "away": away_score.get("current") if finished else None
            },
            "half_time": {
                "home": home_score.get("period1") if finished else None,
                "away": away_score.get("period1") if finished else None
            },
            "source": "Sofascore"
        })

    normalized.sort(key=lambda x: x.get("date") or 0)

    # Enrich only the small set the UI actually needs.
    for f in normalized[:12]:
        try:
            detail = sofa_get(f"/event/{f['id']}").get("event") or {}
            ref = detail.get("referee") or {}
            f["referee"] = clean(ref.get("name")) or None
            v = detail.get("venue") or {}
            for key, value in {
                "name": clean(v.get("name")),
                "city": clean(v.get("city")),
                "lat": v.get("latitude"),
                "lon": v.get("longitude"),
                "capacity": v.get("capacity"),
            }.items():
                if value not in (None, ""):
                    f["venue"][key] = value
        except Exception as e:
            print("Sofascore match detail warning:", f.get("id"), e)

    if not normalized:
        raise RuntimeError("Sofascore returned no Sporting fixtures.")

    write_json("fixtures.json", {
        "team_id": team_id,
        "fixtures": normalized,
        "source": "Sofascore",
        "season": "2026/27"
    })
    print(f"Sofascore: {len(normalized)} Sporting fixtures written.")

def fotmob_match_detail(f, raw=None):
    """matchDetails da FotMob no formato de match-details.json (onzes, eventos, estatísticas)."""
    raw = raw if raw is not None else fotmob_get("/api/data/matchDetails", {"matchId": f.get("id")})
    content = raw.get("content") or {}
    facts = content.get("matchFacts") or {}
    info = facts.get("infoBox") or {}
    lineup_raw = content.get("lineup") or {}
    teams = lineup_raw.get("lineups") or lineup_raw.get("lineup") or []
    if not teams:
        for key in ("homeTeam", "awayTeam"):
            if isinstance(lineup_raw.get(key), dict):
                teams.append(lineup_raw[key])

    home_id = int((f.get("home") or {}).get("id") or 0)
    def flatten_players(value):
        out = []
        if isinstance(value, list):
            for item in value:
                if isinstance(item, list):
                    out.extend(flatten_players(item))
                elif isinstance(item, dict):
                    out.append(item)
        return out

    def norm_player(p, substitute=False):
        performance = p.get("performance") if isinstance(p.get("performance"), dict) else {}
        rating = performance.get("rating")
        if rating is None:
            rating = p.get("rating")
        return {
            "player": {
                "name": clean(p.get("name")),
                "shortName": clean(p.get("shortName") or p.get("name")),
                "id": p.get("id")
            },
            "shirtNumber": p.get("shirtNumber") or p.get("shirt") or p.get("jerseyNumber"),
            "position": clean(p.get("positionStringShort") or p.get("position") or p.get("role") or ""),
            "substitute": substitute,
            "horizontalLayout": p.get("horizontalLayout"),
            "statistics": {"rating": rating}
        }

    def norm_team(t):
        starters = flatten_players(t.get("starters") or t.get("players") or [])
        bench = flatten_players(t.get("subs") or t.get("bench") or [])
        coach = t.get("coach") or []
        coach_name = ""
        if isinstance(coach, list) and coach and isinstance(coach[0], dict):
            coach_name = clean(coach[0].get("name"))
        elif isinstance(coach, dict):
            coach_name = clean(coach.get("name"))
        return {
            "id": t.get("teamId") or t.get("id"),
            "name": clean(t.get("teamName") or t.get("name")),
            "formation": clean(t.get("formation") or t.get("lineup")),
            "coach": coach_name,
            "players": [norm_player(p, False) for p in starters if clean(p.get("name"))] + [norm_player(p, True) for p in bench if clean(p.get("name"))]
        }

    home_lu = None
    away_lu = None
    for t in teams:
        nt = norm_team(t)
        tid = int(nt.get("id") or 0)
        if tid == home_id:
            home_lu = nt
        elif not away_lu:
            away_lu = nt
    if home_lu is None and teams:
        home_lu = norm_team(teams[0])
    if away_lu is None and len(teams) > 1:
        away_lu = norm_team(teams[1])

    raw_events = ((facts.get("events") or {}).get("events") or [])
    incidents_norm = []
    def extract_card_type(e):
        candidates = [
            e.get("cardType"), e.get("card"), e.get("cardTypeName"),
            e.get("cardDescription"), e.get("bookingType")
        ]
        for c in candidates:
            if isinstance(c, dict):
                c = c.get("type") or c.get("name") or c.get("text") or c.get("description")
            c = clean(c)
            if c:
                n = zz_norm(c)
                if "second" in n and "yellow" in n: return "second_yellow"
                if "red" in n: return "red"
                if "yellow" in n: return "yellow"
        return ""
    for e in raw_events:
        et = clean(e.get("type")).lower()
        if et in {"goal", "card", "substitution"}:
            incidents_norm.append({
                "incidentType": et,
                "time": e.get("time"),
                "player": e.get("player") or {},
                "isHome": e.get("isHome"),
                "description": clean(e.get("nameStr") or e.get("type")),
                "swap": e.get("swap") or [],
                "cardType": extract_card_type(e) if et == "card" else "",
                "ownGoal": bool(e.get("ownGoal") or e.get("isOwnGoal")) if et == "goal" else False,
                "penalty": "pen" in str(e.get("goalDescription") or e.get("suffix") or "").lower() if et == "goal" else False
            })

    stats_all = (((content.get("stats") or {}).get("Periods") or {}).get("All") or {})
    stats_items = []
    for group in stats_all.get("stats") or []:
        for item in group.get("stats") or []:
            if isinstance(item, dict):
                vals = item.get("stats") or [None, None]
                stats_items.append({
                    "name": clean(item.get("title")),
                    "home": vals[0] if len(vals) > 0 else None,
                    "away": vals[1] if len(vals) > 1 else None
                })

    referee = info.get("Referee")
    if isinstance(referee, dict):
        referee = referee.get("text") or referee.get("name")
    stadium = info.get("Stadium")
    if isinstance(stadium, dict):
        stadium_name = stadium.get("name")
        stadium_city = stadium.get("city")
    else:
        stadium_name, stadium_city = stadium, ""

    event_header = raw.get("header") or {}
    score_parts = clean((event_header.get("status") or {}).get("scoreStr")).split("-")
    event_obj = {
        "referee": {"name": clean(referee)} if referee else None,
        "attendance": info.get("Attendance"),
        "venue": {"name": clean(stadium_name), "city": clean(stadium_city)}
    }
    if len(score_parts) == 2:
        event_obj["homeScore"] = {"current": score_parts[0].strip()}
        event_obj["awayScore"] = {"current": score_parts[1].strip()}

    return {
        "match_id": f.get("id"),
        "source_match_id": f.get("id"),
        "source": "FotMob",
        "event": event_obj,
        "lineups": {"home": home_lu or {"players": []}, "away": away_lu or {"players": []}},
        "incidents": {"incidents": incidents_norm},
        "statistics": {"statistics": [{"period": "ALL", "groups": [{"groupName": "FotMob", "statisticsItems": stats_items}]}]},
        "managers": {
            "homeManager": {"name": clean((home_lu or {}).get("coach") or "")},
            "awayManager": {"name": clean((away_lu or {}).get("coach") or "")}
        }
    }


def fetch_sofascore_match_details():
    """Fetch detailed data for every finished Sporting first-team match in the current feed."""
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures", [])
    finished = [
        f for f in fixtures
        if f.get("status", {}).get("short") == "finished"
        and f.get("id")
        and (
            int((f.get("home") or {}).get("id") or 0) == SPORTING_FOTMOB_ID
            or int((f.get("away") or {}).get("id") or 0) == SPORTING_FOTMOB_ID
            or "sporting" in zz_norm((f.get("home") or {}).get("name"))
            or "sporting" in zz_norm((f.get("away") or {}).get("name"))
        )
    ]

    # Build a SofaScore event index. Fixture IDs may come from FotMob, so
    # matching by teams + kickoff is safer than assuming the IDs are identical.
    events = []
    for page in range(0, 8):
        try:
            payload = sofa_get(f"/team/3001/events/last/{page}")
            batch = payload.get("events", []) or []
            if not batch:
                break
            events.extend(batch)
            if not payload.get("hasNextPage"):
                break
        except Exception as e:
            print("SofaScore detail event index warning:", page, e)
            break

    event_by_id = {str(e.get("id")): e for e in events if e.get("id")}

    def norm_name(value):
        return re.sub(r"[^a-z0-9]+", "", zz_norm(value))

    def find_event(fixture):
        direct = event_by_id.get(str(fixture.get("id")))
        if direct:
            return direct
        target_date = int(fixture.get("date") or 0)
        home = norm_name((fixture.get("home") or {}).get("name"))
        away = norm_name((fixture.get("away") or {}).get("name"))
        best = None
        best_delta = None
        for e in events:
            ts = int(e.get("startTimestamp") or 0)
            if not ts or abs(ts - target_date) > 48 * 3600:
                continue
            eh = norm_name((e.get("homeTeam") or {}).get("name"))
            ea = norm_name((e.get("awayTeam") or {}).get("name"))
            if not ((eh == home and ea == away) or (eh == away and ea == home)):
                continue
            delta = abs(ts - target_date)
            if best is None or delta < best_delta:
                best, best_delta = e, delta
        return best

    details = []
    for f in sorted(finished, key=lambda x: x.get("date") or 0):
        event = find_event(f)
        if not event:
            print("SofaScore detail match not found:", f.get("id"), f.get("home"), f.get("away"))
            continue
        sid = event.get("id")
        try:
            event_detail = sofa_get(f"/event/{sid}").get("event") or event
            lineups = sofa_get(f"/event/{sid}/lineups")
            incidents = sofa_get(f"/event/{sid}/incidents")
            statistics = sofa_get(f"/event/{sid}/statistics")
            average_positions = sofa_get(f"/event/{sid}/average-positions")
            managers = {}
            try:
                managers = sofa_get(f"/event/{sid}/managers")
            except Exception as e:
                print("SofaScore managers warning:", sid, e)

            # Prefer the authoritative SofaScore referee/venue in the detailed event.
            referee = ((event_detail.get("referee") or {}).get("name")
                       if isinstance(event_detail.get("referee"), dict)
                       else event_detail.get("referee"))
            venue = event_detail.get("venue") or {}
            if referee and not f.get("referee"):
                f["referee"] = clean(referee)
            if venue.get("name"):
                f.setdefault("venue", {})["name"] = clean(venue.get("name"))
            if venue.get("city", {}).get("name") if isinstance(venue.get("city"), dict) else venue.get("city"):
                f.setdefault("venue", {})["city"] = clean(
                    venue.get("city", {}).get("name") if isinstance(venue.get("city"), dict) else venue.get("city")
                )

            details.append({
                "match_id": f.get("id"),
                "sofascore_id": sid,
                "event": event_detail,
                "lineups": lineups,
                "incidents": incidents,
                "statistics": statistics,
                "average_positions": average_positions,
                "managers": managers
            })
        except Exception as e:
            print("SofaScore match detail warning:", f.get("id"), sid, e)

    # GitHub Actions may receive 403 from SofaScore. The fixture feed itself
    # comes from FotMob, whose matchDetails endpoint exposes the same high-value
    # data (lineups, ratings, events and stats), so use it as a transparent fallback.
    if not details:
        print("SofaScore unavailable; falling back to FotMob matchDetails.")
        for f in sorted(finished, key=lambda x: x.get("date") or 0):
            try:
                details.append(fotmob_match_detail(f))
            except Exception as e:
                print("FotMob match detail fallback warning:", f.get("id"), e)

    # Backup for matches where SofaScore/FotMob have low coverage (e.g. early
    # Taça de Portugal rounds): fill formation, positions, cards, substitutions
    # and referee from ESPN's public API, and never leave starters without a
    # usable pitch layout when their positions are known.
    try:
        enrich_details_with_espn(details, finished)
    except Exception as e:
        print("ESPN match detail backup warning:", e)
    try:
        enrich_details_with_365scores(details, finished)
    except Exception as e:
        print("365scores backup warning:", e)
    try:
        fill_missing_pitch_layouts(details)
    except Exception as e:
        print("Pitch layout inference warning:", e)

    write_json("match-details.json", {
        "fixtures": details,
        "source": "SofaScore",
        "scope": "Sporting CP first team, finished matches, 2026/27"
    })
    print(f"SofaScore: {len(details)} detailed matches written.")


# ---------------------------------------------------------------------------
# Match detail backup: ESPN public API + pitch layout inference
# ---------------------------------------------------------------------------

ESPN_SOCCER_API = "https://site.api.espn.com/apis/site/v2/sports/soccer"
ESPN_LEAGUES = [
    "por.1", "por.taca.portugal", "por.league_cup", "por.super_cup",
    "uefa.champions", "uefa.europa", "uefa.europa.conf",
    "uefa.champions_qual", "uefa.europa_qual", "club.friendly",
]


def espn_get(path, params=None):
    r = session.get(ESPN_SOCCER_API + path, params=params or {}, timeout=20,
                    headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    r.raise_for_status()
    return r.json()


def _lineup_players(lineup):
    return [p for p in ((lineup or {}).get("players") or []) if isinstance(p, dict)]


def _starters(lineup):
    return [p for p in _lineup_players(lineup) if not p.get("substitute")][:11]


def _has_layout(lineup):
    st = _starters(lineup)
    if len(st) < 11:
        return False
    pts = set()
    for p in st:
        h = p.get("horizontalLayout") or {}
        if not isinstance(h, dict) or h.get("x") is None or h.get("y") is None:
            return False
        pts.add((round(float(h["x"]), 2), round(float(h["y"]), 2)))
    return len(pts) >= 9  # not everybody stacked on the same spot


def _detail_needs_backup(d):
    lu = d.get("lineups") or {}
    home, away = lu.get("home") or {}, lu.get("away") or {}
    incidents = (d.get("incidents") or {}).get("incidents") or []
    kinds = {str(i.get("incidentType")) for i in incidents if isinstance(i, dict)}
    referee = ((d.get("event") or {}).get("referee") or {})
    referee = referee.get("name") if isinstance(referee, dict) else referee
    stats_items = []
    for per in ((d.get("statistics") or {}).get("statistics") or []):
        for g in per.get("groups") or []:
            stats_items.extend(g.get("statisticsItems") or [])
    return (
        not stats_items
        or not _has_layout(home) or not _has_layout(away)
        or not clean(home.get("formation")) or not clean(away.get("formation"))
        or "substitution" not in kinds
        or not clean(referee)
    )


def _team_tokens(name):
    stop = {"fc", "cf", "cd", "sc", "ud", "ad", "gd", "sad", "clube", "club", "de", "da", "do", "dos", "das", "futebol", "uniao", "sporting", "cp"}
    toks = [t for t in re.split(r"[^a-z0-9]+", zz_norm(name)) if len(t) > 2]
    core = [t for t in toks if t not in stop]
    return set(core or toks)


def _espn_find_event(fixture):
    ts = int(fixture.get("date") or 0)
    if not ts:
        return None, None
    home = (fixture.get("home") or {}).get("name") or ""
    away = (fixture.get("away") or {}).get("name") or ""
    sporting_home = "sporting" in zz_norm(home)
    rival_tokens = _team_tokens(away if sporting_home else home)
    days = sorted({time.strftime("%Y%m%d", time.gmtime(ts + off)) for off in (-6 * 3600, 0, 6 * 3600)})
    for league in ESPN_LEAGUES:
        for day in days:
            try:
                sb = espn_get(f"/{league}/scoreboard", {"dates": day})
            except Exception:
                continue
            for ev in sb.get("events") or []:
                comp = (ev.get("competitions") or [{}])[0]
                teams = comp.get("competitors") or []
                names = {c.get("homeAway"): ((c.get("team") or {}).get("displayName") or (c.get("team") or {}).get("name") or "") for c in teams}
                hn, an = names.get("home", ""), names.get("away", "")
                sp_side = "home" if "sporting" in zz_norm(hn) else ("away" if "sporting" in zz_norm(an) else None)
                if sp_side is None:
                    continue
                if (sp_side == "home") != sporting_home:
                    continue
                rival = an if sp_side == "home" else hn
                if rival_tokens and not (rival_tokens & _team_tokens(rival)):
                    continue
                return league, ev.get("id")
    return None, None


def _pos_depth(abbr):
    """Return (depth, side) for an ESPN/FotMob/SofaScore-like position label.
    depth: 0 GK, 1 defence, 2 defensive midfield, 3 midfield, 4 attacking mid, 5 attack.
    side: -2 wide left, -1 left-centre, 0 centre, 1 right-centre, 2 wide right."""
    a = str(abbr or "").upper().replace(" ", "")
    base = a.split("-")[0]
    if a.endswith("-L"):
        side = -1
    elif a.endswith("-R"):
        side = 1
    elif base[:1] == "L" and len(base) > 1:
        side = -2  # LB, LWB, LM, LW: outside left
    elif base[:1] == "R" and len(base) > 1:
        side = 2
    else:
        side = 0
    full = zz_norm(abbr)
    if base in {"G", "GK"} or "goalkeeper" in full or "guarda" in full:
        return 0, 0
    if base in {"D", "DF", "CD", "CB", "LB", "RB", "LWB", "RWB", "SW", "WB"} or "defen" in full or "back" in full:
        return 1, side
    if base in {"DM", "CDM"} or "defensive mid" in full:
        return 2, side
    if base in {"AM", "CAM", "LAM", "RAM"} or "attacking mid" in full:
        return 4, side
    if base in {"M", "MF", "CM", "LM", "RM"} or "midfield" in full or "medio" in full:
        return 3, side
    if base in {"F", "FW", "CF", "ST", "LW", "RW", "SS"} or "forward" in full or "striker" in full or "wing" in full or "avancado" in full:
        return 5, side
    return None, side


def _layout_from_lines(lines):
    """lines: list of rows (GK row first), each a list of players already ordered
    left→right. Writes SofaScore/FotMob-style horizontalLayout (x=depth, y=lateral)."""
    n = len(lines)
    for i, row in enumerate(lines):
        x = 0.1 if i == 0 else 0.3 + (i - 1) * (0.58 / max(1, n - 2))
        k = len(row)
        for j, p in enumerate(row):
            width = min(0.76, 0.25 * (k - 1))
            y = 0.5 if k == 1 else 0.5 - width / 2 + j * (width / (k - 1))
            p["horizontalLayout"] = {"x": round(x, 3), "y": round(y, 3), "inferred": True}


def _plausible_shape(starters):
    """Generic squad positions (DF/MF/FW) are only trusted when they form a
    realistic shape; otherwise we show a list instead of inventing a tactic."""
    groups = {}
    for p in starters:
        d, _ = _pos_depth(p.get("position"))
        band = 0 if d == 0 else 1 if d == 1 else 5 if d == 5 else 3
        groups[band] = groups.get(band, 0) + 1
    return groups.get(0) == 1 and 3 <= groups.get(1, 0) <= 5 and 2 <= groups.get(3, 0) <= 6 and 1 <= groups.get(5, 0) <= 3


def infer_pitch_layout(starters, formation=""):
    """Place 11 starters on the pitch from their positions (+ formation when known).
    Returns True when a layout was written; never guesses positions it does not know."""
    if len(starters) != 11:
        return False
    info = []
    for idx, p in enumerate(starters):
        depth, side = _pos_depth(p.get("position"))
        info.append((p, depth, side, idx))
    if any(d is None for _, d, _, _ in info):
        return False
    gks = [x for x in info if x[1] == 0]
    if len(gks) != 1:
        return False
    outfield = sorted([x for x in info if x[1] != 0], key=lambda x: (x[1], x[3]))
    counts = [int(c) for c in re.findall(r"\d", str(formation or ""))]
    if not counts or sum(counts) != 10:
        # Build the rows from the position groups themselves.
        rows, cur, cur_depth = [], [], None
        for x in outfield:
            if cur and x[1] != cur_depth:
                rows.append(cur); cur = []
            cur.append(x); cur_depth = x[1]
        if cur:
            rows.append(cur)
    else:
        rows, i = [], 0
        for c in counts:
            rows.append(outfield[i:i + c]); i += c
    ordered = [[gks[0][0]]]
    for row in rows:
        ordered.append([x[0] for x in sorted(row, key=lambda x: (x[2], x[3]))])
    _layout_from_lines(ordered)
    return True


def _squad_positions():
    sq = (safe_existing("squad.json") or {}).get("squad") or []
    out = {}
    for p in sq:
        pos = p.get("position")
        if not pos:
            continue
        for key in (p.get("fotmob_id"), p.get("sofascore_id"), p.get("id")):
            if key:
                out[str(key)] = pos
        out[zz_norm(p.get("name"))] = pos
    return out


def fill_missing_pitch_layouts(details):
    """For lineups without coordinates, infer them from known positions
    (lineup data first, Sporting squad positions as fallback)."""
    squad_pos = _squad_positions()
    for d in details:
        for side in ("home", "away"):
            lu = (d.get("lineups") or {}).get(side) or {}
            if not lu or _has_layout(lu):
                continue
            st = _starters(lu)
            from_squad = False
            for p in st:
                if not clean(p.get("position")):
                    pl = p.get("player") or {}
                    pos = squad_pos.get(str(pl.get("id"))) or squad_pos.get(zz_norm(pl.get("name")))
                    if pos:
                        p["position"] = pos
                        from_squad = True
            if from_squad and not clean(lu.get("formation")) and not _plausible_shape(st):
                print("Pitch layout skipped (posições do plantel não formam uma tática plausível):", d.get("match_id"), side)
                continue
            if infer_pitch_layout(st, lu.get("formation")):
                lu["layoutInferred"] = True
                print("Pitch layout inferred:", d.get("match_id"), side, lu.get("formation") or "(sem tática)")


def _espn_minute(clock):
    txt = str((clock or {}).get("displayValue") or "")
    m = re.match(r"\s*(\d+)(?:'\s*\+\s*(\d+))?", txt.replace("'+", "'+"))
    if m:
        return int(m.group(1)) + (int(m.group(2)) if m.group(2) else 0)
    try:
        return int(float((clock or {}).get("value") or 0) // 60) or None
    except Exception:
        return None


def espn_match_detail(league, event_id):
    s = espn_get(f"/{league}/summary", {"event": event_id})
    rosters = s.get("rosters") or []
    print("ESPN summary:", event_id, "rosters=", [(r.get("homeAway"), r.get("formation"), len(r.get("roster") or []),
          sum(1 for e in (r.get("roster") or []) if e.get("starter")),
          sorted({str((e.get("position") or {}).get("abbreviation")) for e in (r.get("roster") or [])})[:12]) for r in rosters],
          "keyEvents=", len(s.get("keyEvents") or []), "commentary=", len(s.get("commentary") or []),
          "officials=", [o.get("displayName") for o in ((s.get("gameInfo") or {}).get("officials") or [])], "keys=", sorted(s.keys()))
    home_espn_id = None
    lineups = {}
    for r in rosters:
        side = r.get("homeAway")
        if side not in ("home", "away"):
            continue
        team = r.get("team") or {}
        if side == "home":
            home_espn_id = str(team.get("id"))
        players = []
        for e in r.get("roster") or []:
            a = e.get("athlete") or {}
            pos = e.get("position") or {}
            players.append({
                "player": {"name": clean(a.get("displayName") or a.get("fullName")),
                           "shortName": clean(a.get("shortName") or a.get("displayName")),
                           "id": a.get("id")},
                "shirtNumber": e.get("jersey"),
                "position": clean(pos.get("abbreviation") or pos.get("name")),
                "substitute": not bool(e.get("starter")),
                "horizontalLayout": None,
                "formationPlace": e.get("formationPlace"),
                "statistics": {"rating": None},
            })
        starters = [p for p in players if not p["substitute"]]
        try:
            starters.sort(key=lambda p: int(p.get("formationPlace") or 99))
        except Exception:
            pass
        players = starters + [p for p in players if p["substitute"]]
        lineups[side] = {
            "id": team.get("id"),
            "name": clean(team.get("displayName") or team.get("name")),
            "formation": clean(r.get("formation")),
            "coach": "",
            "players": players,
        }
        infer_pitch_layout(starters, r.get("formation"))

    incidents = []
    for k in s.get("keyEvents") or []:
        t = zz_norm(((k.get("type") or {}).get("type") or "") + " " + ((k.get("type") or {}).get("text") or ""))
        parts = [clean(((p or {}).get("athlete") or {}).get("displayName")) for p in (k.get("participants") or [])]
        parts = [p for p in parts if p]
        is_home = str((k.get("team") or {}).get("id")) == home_espn_id if home_espn_id else None
        minute = _espn_minute(k.get("clock"))
        if "goal" in t and "disallow" not in t and "miss" not in t:
            name = parts[0] if parts else ""
            incidents.append({"incidentType": "goal", "time": minute, "player": {"name": name},
                              "isHome": is_home, "description": name, "swap": [], "cardType": "",
                              "ownGoal": "own" in t, "penalty": "penalty" in t})
        elif "card" in t:
            ctype = "second_yellow" if ("second" in t or "2nd" in t) else ("red" if "red" in t else "yellow")
            name = parts[0] if parts else ""
            incidents.append({"incidentType": "card", "time": minute, "player": {"name": name},
                              "isHome": is_home, "description": name, "swap": [], "cardType": ctype})
        elif "substitution" in t:
            text = clean(k.get("text"))
            m = re.search(r"\.\s*(.+?)\s+replaces\s+(.+?)(?:\s+because.*)?\.?$", text or "")
            p_in, p_out = (m.group(1), m.group(2)) if m else ((parts + ["", ""])[0], (parts + ["", ""])[1])
            incidents.append({"incidentType": "substitution", "time": minute, "player": {"name": p_in},
                              "isHome": is_home, "description": "Substitution",
                              "playerIn": {"name": clean(p_in)}, "playerOut": {"name": clean(p_out)},
                              "swap": [{"name": clean(p_in)}, {"name": clean(p_out)}], "cardType": ""})

    gi = s.get("gameInfo") or {}
    referee = ""
    for o in gi.get("officials") or []:
        role = zz_norm(((o.get("position") or {}).get("name")) or "")
        if not referee or role == "referee":
            referee = clean(o.get("displayName") or o.get("fullName"))
            if role == "referee":
                break
    return {"lineups": lineups, "incidents": incidents, "referee": referee,
            "attendance": gi.get("attendance"), "espn_league": league, "espn_id": event_id}


_SOFA_READER_BUDGET = int(os.environ.get("SOFA_READER_BUDGET", "24"))
_SOFA_READER_CACHE = {}


def sofa_get_via_reader(path):
    """SofaScore through the public r.jina.ai reader (different IPs from GitHub
    Actions/Cloudflare). Rate-limited and budgeted: only used for matches whose
    details are still incomplete after FotMob and ESPN."""
    global _SOFA_READER_BUDGET
    if path in _SOFA_READER_CACHE:
        return _SOFA_READER_CACHE[path]
    last = None
    for base in ("https://api.sofascore.com/api/v1", "https://www.sofascore.com/api/v1"):
        if _SOFA_READER_BUDGET <= 0:
            raise RuntimeError("SofaScore reader budget exhausted")
        _SOFA_READER_BUDGET -= 1
        try:
            r = session.get("https://r.jina.ai/" + base + path, timeout=45, headers={
                "User-Agent": USER_AGENT, "Accept": "application/json",
                "X-Return-Format": "text", "X-No-Cache": "true"})
            time.sleep(3.2)  # free tier: ~20 requests/minute
            r.raise_for_status()
            try:
                payload = r.json()
                content = (payload.get("data") or {}).get("content") or (payload.get("data") or {}).get("text") or ""
            except ValueError:
                content = r.text
            start = content.find("{")
            if start < 0:
                raise ValueError("no JSON in reader response: " + content[:120].replace("\n", " "))
            data = json.loads(content[start:content.rfind("}") + 1])
            if isinstance(data, dict) and data.get("error"):
                raise ValueError(f"SofaScore error {data.get('error')}")
            _SOFA_READER_CACHE[path] = data
            return data
        except Exception as e:
            last = e
            print("SofaScore reader warning:", base + path, str(e)[:160])
    raise RuntimeError(f"SofaScore reader failed: {last}")


def enrich_details_with_sofa_reader(details, fixtures):
    pending = [d for d in details if _detail_needs_backup(d)]
    if not pending:
        return
    by_id = {str(f.get("id")): f for f in fixtures}
    try:
        events = []
        for page in (0, 1):
            events.extend((sofa_get_via_reader(f"/team/3001/events/last/{page}") or {}).get("events") or [])
    except Exception as e:
        print("SofaScore reader backup unavailable:", e)
        return
    print("SofaScore reader: events indexed:", len(events))

    def find(f):
        ts = int(f.get("date") or 0)
        home = (f.get("home") or {}).get("name") or ""
        away = (f.get("away") or {}).get("name") or ""
        rival = _team_tokens(away if "sporting" in zz_norm(home) else home)
        best = None
        for e in events:
            st = int(e.get("startTimestamp") or 0)
            if not ts or abs(st - ts) > 36 * 3600:
                continue
            names = [(e.get("homeTeam") or {}).get("name") or "", (e.get("awayTeam") or {}).get("name") or ""]
            if not any("sporting" in zz_norm(n) for n in names):
                continue
            other = names[1] if "sporting" in zz_norm(names[0]) else names[0]
            if rival and not (rival & _team_tokens(other)):
                continue
            if best is None or abs(st - ts) < abs(int(best.get("startTimestamp") or 0) - ts):
                best = e
        return best

    # Most recent matches first: they are the ones people open.
    for d in sorted(pending, key=lambda x: -int((by_id.get(str(x.get("match_id"))) or {}).get("date") or 0)):
        f = by_id.get(str(d.get("match_id")))
        ev = find(f) if f else None
        if not ev:
            print("SofaScore reader: match not found:", d.get("match_id"))
            continue
        sid = ev.get("id")
        filled = []
        try:
            lineups = sofa_get_via_reader(f"/event/{sid}/lineups")
            lu = d.setdefault("lineups", {})
            for side in ("home", "away"):
                new = lineups.get(side) or {}
                starters = [p for p in (new.get("players") or []) if not p.get("substitute")]
                if len(starters) < 11 or _has_layout(lu.get(side) or {}):
                    continue
                for p in new.get("players") or []:
                    p["position"] = clean(p.get("position") or (p.get("player") or {}).get("position"))
                    p.setdefault("shirtNumber", p.get("jerseyNumber") or (p.get("player") or {}).get("jerseyNumber"))
                new.setdefault("name", ((lu.get(side) or {}).get("name")))
                new.setdefault("coach", (lu.get(side) or {}).get("coach") or "")
                lu[side] = new
                filled.append(f"{side}-onze")
        except Exception as e:
            print("SofaScore reader lineups warning:", d.get("match_id"), e)
        try:
            inc = (sofa_get_via_reader(f"/event/{sid}/incidents") or {}).get("incidents") or []
            kinds = {i.get("incidentType") for i in inc}
            have = {i.get("incidentType") for i in ((d.get("incidents") or {}).get("incidents") or [])}
            if ({"card", "substitution"} & kinds) and not ({"card", "substitution"} <= have):
                d["incidents"] = {"incidents": sorted([i for i in inc if i.get("incidentType") in {"goal", "card", "substitution"}],
                                                      key=lambda i: (i.get("time") or 0))}
                filled.append("eventos")
        except Exception as e:
            print("SofaScore reader incidents warning:", d.get("match_id"), e)
        try:
            evd = (sofa_get_via_reader(f"/event/{sid}") or {}).get("event") or {}
            ref = (evd.get("referee") or {}).get("name") if isinstance(evd.get("referee"), dict) else None
            cur = (d.get("event") or {}).get("referee")
            cur = cur.get("name") if isinstance(cur, dict) else cur
            if ref and not clean(cur):
                d.setdefault("event", {})["referee"] = {"name": clean(ref)}
                filled.append("árbitro")
        except Exception as e:
            print("SofaScore reader event warning:", d.get("match_id"), e)
        if filled:
            d.setdefault("backup_sources", [])
            if "SofaScore" not in d["backup_sources"]:
                d["backup_sources"].append("SofaScore")
            d["sofascore_id"] = sid
        print("SofaScore reader:", d.get("match_id"), sid, "→", ", ".join(filled) or "nada novo")


# ---------------------------------------------------------------------------
# 365scores public web API: reachable from GitHub Actions and covers early
# Taça de Portugal rounds (referee, lineups with roles, events, statistics).
# ---------------------------------------------------------------------------
S365_API = "https://webws.365scores.com/web"
S365_Q = {"appTypeId": 5, "langId": 1, "timezoneName": "Europe/Lisbon", "userCountryId": 131}
S365_SPORTING_ID = 890


def s365_get(path, params=None):
    r = session.get(S365_API + path, params={**S365_Q, **(params or {})}, timeout=25,
                    headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    r.raise_for_status()
    return r.json()


def _s365_role_abbr(member):
    role = zz_norm(((member.get("formation") or {}).get("shortName")) or ((member.get("formation") or {}).get("name")) or "")
    pos = zz_norm(((member.get("position") or {}).get("shortName")) or ((member.get("position") or {}).get("name")) or "")
    table = [
        ("goalkeeper", "G"), ("right wing back", "RWB"), ("left wing back", "LWB"),
        ("right back", "RB"), ("left back", "LB"), ("centre back", "CD"), ("center back", "CD"),
        ("defensive mid", "DM"), ("attacking mid", "AM"), ("right mid", "RM"), ("left mid", "LM"),
        ("central mid", "CM"), ("centre mid", "CM"), ("right wing", "RW"), ("left wing", "LW"),
        ("second striker", "F"), ("striker", "F"), ("forward", "F"), ("midfield", "M"), ("defender", "D"),
    ]
    for key, abbr in table:
        if key in role:
            return abbr
    for key, abbr in (("goalkeeper", "G"), ("defender", "D"), ("midfield", "M"), ("forward", "F"), ("attack", "F")):
        if key in pos:
            return abbr
    return ""


def _s365_find_game(fixture):
    ts = int(fixture.get("date") or 0)
    home = (fixture.get("home") or {}).get("name") or ""
    away = (fixture.get("away") or {}).get("name") or ""
    rival = _team_tokens(away if "sporting" in zz_norm(home) else home)
    games = (s365_get("/games/results/", {"competitors": S365_SPORTING_ID}) or {}).get("games") or []
    best = None
    for g in games:
        try:
            st = int(datetime.fromisoformat(str(g.get("startTime"))).timestamp())
        except Exception:
            continue
        if not ts or abs(st - ts) > 36 * 3600:
            continue
        names = [(g.get("homeCompetitor") or {}).get("name") or "", (g.get("awayCompetitor") or {}).get("name") or ""]
        other = names[1] if (g.get("homeCompetitor") or {}).get("id") == S365_SPORTING_ID else names[0]
        if rival and not (rival & _team_tokens(other)):
            continue
        if best is None or abs(st - ts) < best[0]:
            best = (abs(st - ts), g)
    return best[1] if best else None


def s365_match_detail(game_id):
    g = (s365_get("/game/", {"gameId": game_id}) or {}).get("game") or {}
    people = {m.get("id"): m for m in (g.get("members") or [])}
    home_c, away_c = g.get("homeCompetitor") or {}, g.get("awayCompetitor") or {}
    home_cid = home_c.get("id")

    def name_of(mid):
        return clean((people.get(mid) or {}).get("name"))

    lineups = {}
    for side, comp in (("home", home_c), ("away", away_c)):
        lu = comp.get("lineups") or {}
        players = []
        for m in lu.get("members") or []:
            p = people.get(m.get("id")) or {}
            if not clean(p.get("name")):
                continue
            starter = str(m.get("statusText") or "").lower().startswith("start") or m.get("status") == 1
            players.append({
                "player": {"name": clean(p.get("name")), "shortName": clean(p.get("shortName") or p.get("name")), "id": p.get("athleteId")},
                "shirtNumber": p.get("jerseyNumber"),
                "position": _s365_role_abbr(m),
                "substitute": not starter,
                "horizontalLayout": None,
                "statistics": {"rating": (m.get("ranking") if isinstance(m.get("ranking"), (int, float)) else None)},
            })
        starters = [p for p in players if not p["substitute"]]
        formation = clean(lu.get("formation"))
        # Without an official formation, only trust the roles when they form a
        # realistic shape (e.g. never draw a "2-5-3").
        if len(starters) == 11 and (formation or _plausible_shape(starters)):
            infer_pitch_layout(starters, formation)
        lineups[side] = {"id": comp.get("id"), "name": clean(comp.get("name")), "formation": formation,
                         "coach": "", "players": starters + [p for p in players if p["substitute"]]}

    incidents = []
    for e in g.get("events") or []:
        t = zz_norm(((e.get("eventType") or {}).get("name")) or "")
        minute = e.get("gameTime")
        minute = int(minute) if isinstance(minute, (int, float)) else None
        is_home = e.get("competitorId") == home_cid
        who = name_of(e.get("playerId"))
        if "substitution" in t:
            out = name_of((e.get("extraPlayers") or [None])[0])
            incidents.append({"incidentType": "substitution", "time": minute, "player": {"name": who}, "isHome": is_home,
                              "description": "Substitution", "playerIn": {"name": who}, "playerOut": {"name": out},
                              "swap": [{"name": who}, {"name": out}], "cardType": ""})
        elif "card" in t:
            ctype = "second_yellow" if "second" in t else ("red" if "red" in t else "yellow")
            incidents.append({"incidentType": "card", "time": minute, "player": {"name": who}, "isHome": is_home,
                              "description": who, "swap": [], "cardType": ctype})
        elif "goal" in t and "disallow" not in t and "miss" not in t:
            incidents.append({"incidentType": "goal", "time": minute, "player": {"name": who}, "isHome": is_home,
                              "description": who, "swap": [], "cardType": "", "ownGoal": "own" in t, "penalty": "penalty" in t})

    stats_items = []
    try:
        raw = (s365_get("/game/stats/", {"games": game_id}) or {}).get("statistics") or []
        order, vals = [], {}
        for st in raw:
            nm = clean(st.get("name"))
            if not nm:
                continue
            if nm not in vals:
                order.append(nm); vals[nm] = {}
            vals[nm]["home" if st.get("competitorId") == home_cid else "away"] = st.get("value")
        canon = {"ball possession": "Ball possession", "possession": "Ball possession",
                 "total shots": "Total shots", "shots": "Total shots",
                 "shots on target": "Shots on target", "shots on goal": "Shots on target",
                 "corners": "Corner kicks", "corner kicks": "Corner kicks",
                 "fouls": "Fouls", "fouls committed": "Fouls", "yellow cards": "Yellow cards",
                 "red cards": "Red cards", "offsides": "Offsides", "saves": "Saves",
                 "goalkeeper saves": "Saves", "expected goals": "Expected goals (xG)", "xg": "Expected goals (xG)"}
        stats_items = [{"name": canon.get(zz_norm(nm), nm), "home": vals[nm].get("home"), "away": vals[nm].get("away")} for nm in order]
        print("365scores stats:", game_id, [x["name"] for x in stats_items])
    except Exception as e:
        print("365scores stats warning:", game_id, e)

    referee = ""
    for o in g.get("officials") or []:
        if clean(o.get("name")):
            referee = clean(o.get("name")); break
    return {"lineups": lineups, "incidents": incidents, "stats": stats_items, "referee": referee,
            "attendance": g.get("attendance"), "id": game_id}


def enrich_details_with_365scores(details, fixtures):
    by_id = {str(f.get("id")): f for f in fixtures}
    for d in details:
        if not _detail_needs_backup(d):
            continue
        f = by_id.get(str(d.get("match_id")))
        if not f:
            continue
        try:
            g = _s365_find_game(f)
            if not g:
                print("365scores backup: match not found:", d.get("match_id"))
                continue
            e = s365_match_detail(g.get("id"))
        except Exception as ex:
            print("365scores backup warning:", d.get("match_id"), ex)
            continue
        filled = []
        lu = d.setdefault("lineups", {})
        for side in ("home", "away"):
            cur, new = lu.get(side) or {}, (e["lineups"] or {}).get(side)
            if not new or len(_starters(new)) < 11 or _has_layout(cur):
                continue
            if _has_layout(new) or len(_starters(cur)) < 11:
                ratings = {zz_norm((p.get("player") or {}).get("name")): (p.get("statistics") or {}).get("rating") for p in _lineup_players(cur)}
                for p in new["players"]:
                    r = ratings.get(zz_norm(p["player"]["name"]))
                    if r is not None and p["statistics"].get("rating") is None:
                        p["statistics"]["rating"] = r
                new["coach"] = cur.get("coach") or ""
                new["name"] = cur.get("name") or new.get("name")
                lu[side] = new
                filled.append(f"{side}-onze")
        incs = d.setdefault("incidents", {}).setdefault("incidents", [])
        have = {str(i.get("incidentType")) for i in incs if isinstance(i, dict)}
        for kind in ("card", "substitution", "goal"):
            if kind not in have:
                add = [i for i in e["incidents"] if i["incidentType"] == kind]
                if add:
                    incs.extend(add); filled.append(kind)
        incs.sort(key=lambda i: (i.get("time") is None, i.get("time") or 0))
        cur_items = [it for per in ((d.get("statistics") or {}).get("statistics") or []) for g2 in per.get("groups") or [] for it in (g2.get("statisticsItems") or [])]
        if not cur_items and e["stats"]:
            d["statistics"] = {"statistics": [{"period": "ALL", "groups": [{"groupName": "365scores", "statisticsItems": e["stats"]}]}]}
            filled.append("estatísticas")
        ev = d.setdefault("event", {})
        ref = ev.get("referee")
        ref = ref.get("name") if isinstance(ref, dict) else ref
        if not clean(ref) and e["referee"]:
            ev["referee"] = {"name": e["referee"]}; filled.append("árbitro")
        if not ev.get("attendance") and e.get("attendance"):
            ev["attendance"] = e["attendance"]
        if filled:
            d.setdefault("backup_sources", [])
            if "365scores" not in d["backup_sources"]:
                d["backup_sources"].append("365scores")
            d["s365_id"] = e["id"]
        print("365scores backup:", d.get("match_id"), e["id"], "→", ", ".join(filled) or "nada novo")



# ---------------------------------------------------------------------------
# Modalidades (tudo exceto futebol): calendário oficial do Sporting.pt,
# resultados/classificações do 365scores e notícias (Sporting.pt + imprensa).
# ---------------------------------------------------------------------------
MOD_SPORTS = [
    # key, label, palavras-chave (normalizadas)
    ("futsal", "Futsal", ("futsal",)),
    ("andebol", "Andebol", ("andebol",)),
    ("hoquei-em-patins", "Hóquei em Patins", ("hoquei em patins", "hoquei patins", "hoquei")),
    ("basquetebol", "Basquetebol", ("basquetebol", "basquete")),
    ("voleibol", "Voleibol", ("voleibol",)),
    ("futebol-de-praia", "Futebol de Praia", ("futebol de praia",)),
    ("atletismo", "Atletismo", ("atletismo", "corta-mato", "corta mato", "meia-maratona")),
    ("natacao", "Natação", ("natacao",)),
    ("judo", "Judo", ("judo",)),
    ("ginastica", "Ginástica", ("ginastica", "trampolins")),
    ("tenis-de-mesa", "Ténis de Mesa", ("tenis de mesa",)),
    ("ciclismo", "Ciclismo", ("ciclismo",)),
    ("triatlo", "Triatlo", ("triatlo",)),
    ("karate", "Karaté", ("karate",)),
    ("taekwondo", "Taekwondo", ("taekwondo",)),
    ("boxe", "Boxe", ("boxe",)),
    ("rugby", "Râguebi", ("rugby", "raguebi")),
    ("goalball", "Goalball", ("goalball",)),
    ("desporto-adaptado", "Desporto Adaptado", ("desporto adaptado", "paralimpic")),
    ("xadrez", "Xadrez", ("xadrez",)),
    ("badminton", "Badminton", ("badminton",)),
    ("tiro", "Tiro", ("tiro com arco", "tiro desportivo")),
    ("patinagem", "Patinagem", ("patinagem",)),
    ("esports", "eSports", ("esports", "e-sports")),
]
MOD_365_TEAMS = [("andebol", 17697), ("basquetebol", 57261), ("voleibol", 50477), ("voleibol-feminino", 77805)]
MOD_SEASON_START = "2026-08-01"
PT_MONTHS = {"jan": 1, "fev": 2, "mar": 3, "abr": 4, "mai": 5, "jun": 6, "jul": 7, "ago": 8, "set": 9, "out": 10, "nov": 11, "dez": 12}


def mod_classify(text):
    """Return (key, label) of the modality named in text, or None. Football is excluded
    unless it is beach soccer."""
    n = zz_norm(text)
    if not n:
        return None
    female = "feminin" in n or "leoas" in n
    for key, label, words in MOD_SPORTS:
        if any(w in n for w in words):
            if female and key in ("futsal", "andebol", "hoquei-em-patins", "basquetebol", "voleibol"):
                return key + "-feminino", label + " Feminino"
            return key, label
    return None


def _js_obj(text):
    """Parse a flat JavaScript object literal from TanStack's dehydrated state."""
    out = {}
    for m in re.finditer(r'(\w+):(?:\$R\[\d+\]=)?("(?:[^"\\]|\\.)*"|null|!0|!1|-?\d+(?:\.\d+)?|\[[^\[\]]*\])', text):
        k, v = m.group(1), m.group(2)
        if v == "null":
            out[k] = None
        elif v in ("!0", "!1"):
            out[k] = v == "!0"
        elif v.startswith('"') or v.startswith("["):
            try:
                out[k] = json.loads(v)
            except Exception:
                out[k] = v.strip('"')
        else:
            out[k] = float(v) if "." in v else int(v)
    return out


def _pt_date(value):
    m = re.match(r"\s*(\d{1,2})\s+([A-Za-zçÇ]{3})[A-Za-z]*\.?\s+(\d{4})", str(value or ""))
    if not m:
        return None
    month = PT_MONTHS.get(zz_norm(m.group(2))[:3])
    if not month:
        return None
    return f"{int(m.group(3)):04d}-{month:02d}-{int(m.group(1)):02d}T12:00:00Z"


def _iso_date(value):
    if not value:
        return None
    v = str(value)
    try:
        return datetime.fromisoformat(v.replace("Z", "+00:00")).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        pass
    try:
        from email.utils import parsedate_to_datetime
        return parsedate_to_datetime(v).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        return _pt_date(v)


def _mod_comp(name):
    n = re.sub(r"\s*\((W|F)\)", "", clean(name))
    for a, b in ((" - Regular Season", " · Fase regular"), ("Champions League", "Liga dos Campeões"),
                 ("Semi Finals", "Meias-finais"), ("Quarter Finals", "Quartos-de-final"), ("Round of 64", "1/32 de final"),
                 ("Round of 32", "1/16 de final"), ("Round of 16", "Oitavos-de-final"), ("2nd Round", "2.ª ronda"),
                 ("1st Round", "1.ª ronda"), ("3rd Round", "3.ª ronda"), ("Group ", "Grupo "), ("Main Round", "Fase principal"),
                 ("Play Offs", "Play-off"), ("Playoffs", "Play-off"), ("Finals", "Final"), (" - ", " · ")):
        n = n.replace(a, b)
    return n


def _mod_team(name):
    n = clean(re.sub(r"\s*\((W|F)\)\s*$", "", str(name or "")))
    return "Sporting CP" if zz_norm(n) in ("sporting", "sporting cp") else n



def _sporting_article_text(html_text, slug=None):
    import html as _h
    # O novo site guarda o corpo do artigo no estado embutido: {slug:"...",...,html:"<p>..."}
    if slug:
        m = re.search(r'slug:"' + re.escape(slug) + r'"[^{}]*?html:"((?:[^"\\]|\\.)*)"', html_text)
        if m:
            raw = re.sub(r"\\x([0-9A-Fa-f]{2})", lambda x: "\\u00" + x.group(1), m.group(1))
            try:
                frag = json.loads('"' + raw + '"')
            except Exception:
                frag = raw.replace("\\n", "\n")
            paras = [clean(_h.unescape(re.sub(r"<[^>]+>", " ", x))) for x in re.split(r"</p>|<br\s*/?>\s*<br\s*/?>", frag)]
            paras = [x for x in paras if len(x) > 1]
            if paras:
                return "\n\n".join(paras)
    body = ""
    m = re.search(r"<article\b.*?</article>", html_text, re.S) or re.search(r"<main\b.*?</main>", html_text, re.S)
    chunk = m.group(0) if m else html_text
    paras = []
    for p in re.findall(r"<p\b[^>]*>(.*?)</p>", chunk, re.S):
        t = clean(_h.unescape(re.sub(r"<[^>]+>", " ", p)))
        if len(t) >= 40 and not re.search(r"cookies|newsletter|todos os direitos|sócio num minuto|loja verde online", t, re.I):
            paras.append(t)
    seen, out = set(), []
    for t in paras:
        if t not in seen:
            seen.add(t); out.append(t)
    body = "\n\n".join(out)
    return body if len(body) > 200 else ""


def fetch_sporting_site_news(previous_items=None, fetch_bodies=25):
    """Notícias oficiais do novo sporting.pt (estado embutido na página inicial)."""
    _, raw = fetch_sporting_site_state()
    prev = {str(x.get("url")): x for x in (previous_items or []) if x.get("source") == "Sporting.pt"}
    items = []
    for n in raw:
        slug, title = n.get("slug"), clean(n.get("title"))
        if not slug or not title:
            continue
        url = "https://sporting.pt/noticias/" + slug
        pub = _pt_date(n.get("date"))
        tm = re.match(r"\s*(\d{1,2})[:h](\d{2})", str(n.get("time") or ""))
        if pub and tm:
            pub = pub[:11] + f"{int(tm.group(1)):02d}:{tm.group(2)}:00Z"
        item = {"title": title, "url": url, "source": "Sporting.pt", "image": n.get("cover"),
                "image_source": "Sporting.pt", "description": clean(n.get("summary")), "published": pub,
                "category": clean(n.get("tag"))}
        old = prev.get(url) or {}
        if old.get("article_text"):
            item["article_text"] = old["article_text"]
        items.append(item)
    items.sort(key=lambda x: str(x.get("published") or ""), reverse=True)
    for item in [x for x in items if not x.get("article_text")][:fetch_bodies]:
        try:
            r = session.get(item["url"], timeout=20, headers={"User-Agent": USER_AGENT, "Accept-Language": "pt-PT,pt;q=0.9"})
            if r.ok:
                txt = _sporting_article_text(r.text, item["url"].rsplit("/", 1)[-1])
                if txt:
                    item["article_text"] = txt
        except Exception as e:
            print("Sporting.pt article warning:", item["url"], e)
    print("Sporting.pt: textos completos:", sum(1 for x in items if x.get("article_text")), "de", len(items))
    return items

def fetch_sporting_site_state():
    r = session.get("https://sporting.pt/", timeout=30, headers={"User-Agent": USER_AGENT, "Accept-Language": "pt-PT,pt;q=0.9"})
    r.raise_for_status()
    html = r.text
    events = [_js_obj(x) for x in re.findall(r'\{id:"ecal-[^{}]*\}', html)]
    news = [_js_obj(x) for x in re.findall(r'\{id:"[^"]+",slug:"[^"]+",title:[^{}]*\}', html)]
    return events, news


def _s365_games(path, cid):
    data = s365_get(path, {"competitors": cid}) or {}
    comps = {c.get("id"): c for c in (data.get("competitions") or [])}
    return data.get("games") or [], comps


def _mod_result_row(g, key, label, cid):
    hc, ac = g.get("homeCompetitor") or {}, g.get("awayCompetitor") or {}
    hs, as_ = hc.get("score"), ac.get("score")
    if hs is None or as_ is None or hs < 0 or as_ < 0:
        return None
    sp_home = hc.get("id") == cid
    mine, theirs = (hs, as_) if sp_home else (as_, hs)
    return {
        "sport": key, "sport_label": label, "date": g.get("startTime"),
        "competition": _mod_comp(g.get("competitionDisplayName")),
        "home": _mod_team(hc.get("name")), "away": _mod_team(ac.get("name")),
        "home_score": int(hs), "away_score": int(as_), "sporting_home": sp_home,
        "outcome": "V" if mine > theirs else ("D" if mine < theirs else "E"), "date_iso": _iso_date(g.get("startTime")),
        "source": "365scores", "id": g.get("id"), "competition_id": g.get("competitionId"),
    }


EURO_COMPS = [(r"fiba europe cup", "FIBA Europe Cup"), (r"champions league basketball|basketball champions", "Basketball Champions League"),
              (r"challenge", "Taça Challenge"), (r"cev cup|taca cev", "CEV Cup"), (r"european league|liga europeia", "Liga Europeia"),
              (r"european cup|taca europeia", "Taça Europeia"), (r"world skate|wse cup|taca wse", "Taça WSE"),
              (r"uefa futsal|futsal champions", "UEFA Futsal Champions League"), (r"liga dos campeoes|champions", "Liga dos Campeões")]


def _euro_comp(name):
    """Nome canónico de uma competição europeia, ou None (provas nacionais, supertaças, particulares)."""
    n = zz_norm(name or "")
    if not n or re.search(r"super ?(cup|copa|taca)|friendl|amigav|particular", n):
        return None
    for pat, label in EURO_COMPS:
        if re.search(pat, n):
            return label
    return None


def _euro_stage(name):
    """Fase/jornada a partir do nome da competição (ex.: 'Grupo II - Fase Principal · Jornada 3')."""
    n = clean(name or "")
    parts = [x.strip() for x in re.split(r"\s+·\s+|\s+-\s+|,\s+", n)[1:] if x.strip()]
    return " · ".join(parts)


def _build_europe(sp, now):
    """Agrupa os jogos europeus (resultados + calendário) por competição, com a classificação
    da fase atual quando a fonte a fornece. Nada é calculado além do que as fontes dão."""
    comps = {}
    for r in sp.get("results") or []:
        cn = _euro_comp(r.get("competition"))
        if not cn:
            continue
        comps.setdefault(cn, []).append({"date": r.get("date"), "stage": _euro_stage(r.get("competition")),
                                         "home": r.get("home"), "away": r.get("away"), "home_score": r.get("home_score"),
                                         "away_score": r.get("away_score"), "sporting_home": r.get("sporting_home"),
                                         "outcome": r.get("outcome"), "played": True})
    for f in sp.get("fixtures") or []:
        cn = _euro_comp(f.get("competition"))
        if not cn:
            continue
        home = f.get("home_away") == "casa"
        comps.setdefault(cn, []).append({"date": f.get("date"), "stage": _euro_stage(f.get("competition")),
                                         "home": "Sporting CP" if home else f.get("opponent"),
                                         "away": f.get("opponent") if home else "Sporting CP",
                                         "sporting_home": home, "venue": f.get("venue") or "", "played": False})
    tables = sp.pop("_euro_tables", {}) or {}
    out = []
    for cn, games in comps.items():
        games.sort(key=lambda g: str(g.get("date")))
        stage = next((g["stage"] for g in reversed(games) if g["played"] and g["stage"]), "") or \
            next((g["stage"] for g in games if g["stage"]), "")
        stage = re.sub(r"\s*(·\s*)?Jornada\s+\d+", "", stage).strip(" ·")
        note = "Pontos só desta fase, sem os transitados da fase de grupos." if tables.get(cn) and re.search(r"fase principal|main round", stage, re.I) else ""
        out.append({"competition": cn, "stage": stage, "note": note, "table": tables.get(cn), "games": games,
                    "last": max((str(g.get("date")) for g in games), default="")})
    out.sort(key=lambda c: c["last"], reverse=True)
    if out:
        sp["europe"] = out


def _mod_standings(comp_id, cid, latest=False):
    data = s365_get("/standings/", {"competitions": comp_id}) or {}
    stages = data.get("standings") or [{}]
    mine = [x for x in stages if any((r.get("competitor") or {}).get("id") == cid for r in (x.get("rows") or []))]
    st = (mine or stages)[-1] if latest else stages[0]
    rows = []
    raw_rows = st.get("rows") or []
    my_group = next((r.get("groupNum") for r in raw_rows if (r.get("competitor") or {}).get("id") == cid), None)
    if my_group is not None:
        raw_rows = [r for r in raw_rows if r.get("groupNum") == my_group]
    for r in raw_rows:
        c = r.get("competitor") or {}
        rows.append({
            "pos": r.get("position"), "team": _mod_team(c.get("name")), "sporting": c.get("id") == cid,
            "played": r.get("gamePlayed"), "won": r.get("gamesWon"), "drawn": r.get("gamesEven"),
            "lost": r.get("gamesLost"), "points": r.get("points"),
        })
    name = _mod_comp(((data.get("competitions") or [{}])[0]).get("name")) if data.get("competitions") else ""
    return {"competition": name, "rows": rows} if rows else None



# ---- Fontes adicionais das modalidades (sem bloqueios a servidores) ----
FS_LEAGUES = [
    # chave da modalidade, caminho Flashscore, nome a mostrar, pontos (V, E, D)
    ("futsal", "futsal/portugal/liga-placard", "Liga Placard", (3, 1, 0)),
    ("andebol", "andebol/portugal/andebol-1", "Campeonato Betclic", (3, 2, 1)),
]
FPP_HP_COMPS = [(493, "Campeonato Placard")]


def flashscore_league_events(path):
    r = session.get(f"https://www.flashscore.pt/{path}/resultados/", timeout=30,
                    headers={"User-Agent": USER_AGENT, "Accept-Language": "pt-PT,pt;q=0.9"})
    r.raise_for_status()
    events = []
    for name, data in re.findall(r"cjs\.initialFeeds\['([^']+)'\]\s*=\s*\{\s*data:\s*`(.*?)`", r.text, re.S):
        for rec in data.split("~"):
            if not rec.startswith("AA÷"):
                continue
            f = dict(x.split("÷", 1) for x in rec.split("¬") if "÷" in x)
            try:
                ts = int(f.get("AD") or 0)
            except ValueError:
                continue
            ev = {"id": f.get("AA"), "ts": ts, "status": f.get("AB"), "round": clean(f.get("ER")),
                  "home": clean(f.get("AE") or f.get("CX")), "away": clean(f.get("AF")),
                  "hs": f.get("AG"), "as": f.get("AH")}
            if ev["home"] and ev["away"]:
                events.append(ev)
    uniq = {e["id"]: e for e in events}
    return sorted(uniq.values(), key=lambda e: e["ts"])


def _is_scp(name):
    return zz_norm(name) in ("sporting cp", "sporting", "sporting clube de portugal")


def _round_pt(r):
    m = re.search(r"(\d+)", r or "")
    return f"Jornada {m.group(1)}" if m and "ronda" in zz_norm(r) else (r or "")


def computed_standings(events, points, label):
    pv, pe, pd = points
    tab = {}
    for e in events:
        if e["status"] != "3" or e["hs"] in (None, "") or e["as"] in (None, ""):
            continue
        try:
            hs, as_ = int(e["hs"]), int(e["as"])
        except ValueError:
            continue
        for team, gf, ga in ((e["home"], hs, as_), (e["away"], as_, hs)):
            t = tab.setdefault(team, {"team": team, "played": 0, "won": 0, "drawn": 0, "lost": 0, "gf": 0, "ga": 0, "points": 0})
            t["played"] += 1; t["gf"] += gf; t["ga"] += ga
            if gf > ga:
                t["won"] += 1; t["points"] += pv
            elif gf == ga:
                t["drawn"] += 1; t["points"] += pe
            else:
                t["lost"] += 1; t["points"] += pd
    rows = sorted(tab.values(), key=lambda t: (-t["points"], -(t["gf"] - t["ga"]), -t["gf"], t["team"]))
    for i, t in enumerate(rows, 1):
        t["pos"] = i; t["sporting"] = _is_scp(t["team"]); t["gd"] = t["gf"] - t["ga"]
    return {"competition": label, "rows": rows, "computed": True} if rows else None


def fpp_hockey_competition(comp_id):
    import html as _html_mod
    from zoneinfo import ZoneInfo
    lis = ZoneInfo("Europe/Lisbon")
    hdr = {"User-Agent": USER_AGENT, "Accept-Language": "pt-PT,pt;q=0.9"}
    html_c = session.get(f"https://hp.fpp.pt/Competicao/{comp_id}", timeout=30, headers=hdr).text
    games, jornada = [], ""
    html_c = html_c.replace("&ordf;", "ª").replace("&#170;", "ª").replace("&#xAA;", "ª")
    for m in re.finditer(r"(\d+)\s*(?:<[^>]*>\s*)*[ªº]\s*(?:<[^>]*>\s*)*Jornada|<tr>(.*?)</tr>", html_c, re.S):
        if m.group(1):
            jornada = f"Jornada {m.group(1)}"
            continue
        row = m.group(2) or ""
        if "coluna-resultado" not in row:
            jm = re.search(r"(\d+)\s*(?:<[^>]*>\s*)*[ªº]\s*(?:<[^>]*>\s*)*Jornada", row)
            if jm:
                jornada = f"Jornada {jm.group(1)}"
            continue
        dm = re.search(r"(\d{4}-\d{2}-\d{2})\s*<br>\s*(\d{1,2}:\d{2})", row)
        teams = [clean(_html_mod.unescape(re.sub(r"<[^>]+>", "", x))) for x in re.findall(r'<p class="(?:visitada|visitante)[^"]*">(.*?)</p>', row, re.S)]
        res = re.search(r'class="resultado"[^>]*>\s*([^<]*?)\s*<', row)
        jid = re.search(r'href="/jogo/(\d+)"', row)
        tv = re.search(r'href="(https://tv\.fpp\.pt/[^"]+)"', row)
        if not dm or len(teams) != 2:
            continue
        dt = datetime.fromisoformat(f"{dm.group(1)}T{int(dm.group(2).split(':')[0]):02d}:{dm.group(2).split(':')[1]}").replace(tzinfo=lis)
        sc = re.match(r"(\d+)\s*-\s*(\d+)", (res.group(1) if res else "").strip())
        games.append({"date": dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "jornada": jornada,
                      "home": teams[0], "away": teams[1], "hs": int(sc.group(1)) if sc else None,
                      "as": int(sc.group(2)) if sc else None, "id": jid.group(1) if jid else None,
                      "tv": tv.group(1).replace("&amp;", "&") if tv else None})
    html_k = session.get(f"https://hp.fpp.pt/Classificacao/{comp_id}", timeout=30, headers=hdr).text
    rows = []
    tbl = re.search(r"<table.*?</table>", html_k, re.S)
    for tr in re.findall(r"<tr>(.*?)</tr>", tbl.group(0) if tbl else "", re.S):
        cells = [clean(_html_mod.unescape(re.sub(r"<[^>]+>", " ", c))) for c in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
        if len(cells) < 10:
            continue
        try:
            n = [int(x) for x in cells[2:10]]
        except ValueError:
            continue
        rows.append({"pos": int(cells[0]), "team": cells[1], "sporting": _is_scp(cells[1]), "points": n[0], "played": n[1],
                     "won": n[2], "drawn": n[3], "lost": n[4], "gf": n[5], "ga": n[6], "gd": n[7]})
    return games, rows


def _add_fixture_unique(sp, fx):
    try:
        ts = datetime.fromisoformat(str(fx["date"]).replace("Z", "+00:00")).timestamp()
    except Exception:
        return
    opp = _team_tokens(fx.get("opponent"))
    for f in sp["fixtures"]:
        try:
            ft = datetime.fromisoformat(str(f["date"]).replace("Z", "+00:00")).timestamp()
        except Exception:
            continue
        same_opp = bool(opp and opp & _team_tokens(f.get("opponent")))
        # O mesmo adversário em datas próximas é o mesmo jogo: mantém a data do calendário oficial.
        if (same_opp and abs(ft - ts) < 4 * 86400) or (not opp and abs(ft - ts) < 14 * 3600):
            if not f.get("venue") and fx.get("venue"):
                f["venue"] = fx["venue"]
            if fx.get("tv") and not f.get("tv"):
                f["tv"] = fx["tv"]
            return
    sp["fixtures"].append(fx)


def enrich_modalidades_extra(sport, now):
    """Futsal e andebol (Flashscore) e hóquei em patins (plataforma oficial da FPP)."""
    used = {}
    for key, path, label, points in FS_LEAGUES:
        lbl = dict((k, l) for k, l, _ in MOD_SPORTS)[key]
        sp = sport(key, lbl)
        try:
            evs = flashscore_league_events(path)
        except Exception as e:
            print("Modalidades: Flashscore indisponível:", key, e)
            continue
        mine = [e for e in evs if _is_scp(e["home"]) or _is_scp(e["away"])]
        res = []
        for e in mine:
            if e["status"] == "3" and e["hs"] not in (None, "") and e["as"] not in (None, ""):
                hs, as_ = int(e["hs"]), int(e["as"])
                home = _is_scp(e["home"])
                mine_s, theirs = (hs, as_) if home else (as_, hs)
                res.append({"sport": key, "sport_label": lbl, "date": datetime.fromtimestamp(e["ts"], timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                            "competition": label + (" · " + _round_pt(e["round"]) if e["round"] else ""),
                            "home": "Sporting CP" if home else e["home"], "away": e["away"] if home else "Sporting CP",
                            "home_score": hs, "away_score": as_, "sporting_home": home,
                            "outcome": "V" if mine_s > theirs else ("D" if mine_s < theirs else "E"), "source": "Flashscore"})
            elif e["status"] == "1" and e["ts"] >= now - 3 * 3600:
                home = _is_scp(e["home"])
                _add_fixture_unique(sp, {"sport": key, "sport_label": lbl, "date": datetime.fromtimestamp(e["ts"], timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                                         "competition": label + (" · " + _round_pt(e["round"]) if e["round"] else ""),
                                         "opponent": e["away"] if home else e["home"], "home_away": "casa" if home else "fora",
                                         "venue": "", "labels": [], "tickets": None, "source": "Flashscore"})
        if res:
            keep = [r for r in sp["results"] if not any(abs(datetime.fromisoformat(r["date"].replace("Z", "+00:00")).timestamp() - datetime.fromisoformat(x["date"].replace("Z", "+00:00")).timestamp()) < 14 * 3600 for x in res)]
            sp["results"] = sorted(res + keep, key=lambda r: r["date"], reverse=True)[:25]
        st = computed_standings(evs, points, label)
        if st:
            sp["standings"] = st
        used[key] = "Flashscore"
        print(f"Modalidades: {key} Flashscore → {len(res)} resultados, {len(evs)} jogos da liga")

    lbl = dict((k, l) for k, l, _ in MOD_SPORTS)["hoquei-em-patins"]
    sp = sport("hoquei-em-patins", lbl)
    for comp_id, comp_label in FPP_HP_COMPS:
        try:
            games, table = fpp_hockey_competition(comp_id)
        except Exception as e:
            print("Modalidades: FPP indisponível:", comp_id, e)
            continue
        res = []
        for g in games:
            if not (_is_scp(g["home"]) or _is_scp(g["away"])):
                continue
            home = _is_scp(g["home"])
            comp = comp_label + (" · " + g["jornada"] if g["jornada"] else "")
            if g["hs"] is not None:
                mine_s, theirs = (g["hs"], g["as"]) if home else (g["as"], g["hs"])
                res.append({"sport": "hoquei-em-patins", "sport_label": lbl, "date": g["date"], "competition": comp,
                            "home": g["home"], "away": g["away"], "home_score": g["hs"], "away_score": g["as"],
                            "sporting_home": home, "outcome": "V" if mine_s > theirs else ("D" if mine_s < theirs else "E"),
                            "source": "FPP", "tv": g["tv"]})
            elif datetime.fromisoformat(g["date"].replace("Z", "+00:00")).timestamp() >= now - 3 * 3600:
                _add_fixture_unique(sp, {"sport": "hoquei-em-patins", "sport_label": lbl, "date": g["date"], "competition": comp,
                                         "opponent": g["away"] if home else g["home"], "home_away": "casa" if home else "fora",
                                         "venue": "", "labels": [], "tickets": None, "source": "FPP", "tv": g["tv"]})
        sp["results"] = sorted(res + sp["results"], key=lambda r: r["date"], reverse=True)[:25]
        if table:
            sp["standings"] = {"competition": comp_label, "rows": table}
        used["hoquei-em-patins"] = "FPP"
        print(f"Modalidades: hóquei FPP {comp_id} → {len(res)} resultados, {len(table)} equipas na classificação")
    return used

def fetch_modalidades():
    now = time.time()
    sports = {}

    def sport(key, label):
        return sports.setdefault(key, {"key": key, "label": label, "fixtures": [], "results": [], "standings": None})

    sources = {}
    # 1) Calendário oficial (Sporting.pt)
    site_events, site_news = [], []
    try:
        site_events, site_news = fetch_sporting_site_state()
        sources["calendario"] = "Sporting.pt"
    except Exception as e:
        print("Modalidades: Sporting.pt indisponível:", e)
    for ev in site_events:
        if ev.get("group") != "modalidades":
            continue
        cls = mod_classify(" ".join(str(ev.get(k) or "") for k in ("teamLabel", "team"))) or (clean(ev.get("team")), clean(ev.get("teamLabel") or ev.get("team")))
        key, label = cls
        try:
            ts = datetime.fromisoformat(str(ev.get("date")).replace("Z", "+00:00")).timestamp()
        except Exception:
            continue
        if ts < now - 3 * 3600:
            continue
        sport(key, label)["fixtures"].append({
            "sport": key, "sport_label": label, "date": ev.get("date"),
            "competition": clean(ev.get("competition")), "opponent": clean(ev.get("opponent")),
            "home_away": "casa" if str(ev.get("homeAway")).lower() == "casa" else "fora",
            "venue": clean(ev.get("venue")), "labels": [clean(x) for x in (ev.get("labels") or []) if clean(x)],
            "tickets": ev.get("ticketsUrl") if not ev.get("ticketsBlocked") else None, "source": "Sporting.pt",
        })

    # 1b) Jogos acrescentados à mão (data/manual.json) que faltem no calendário oficial
    labels = {k: l for k, l, _ in MOD_SPORTS}
    for mf in ((safe_existing("manual.json") or {}).get("modalidades_fixtures") or []):
        try:
            ts = datetime.fromisoformat(str(mf.get("date")).replace("Z", "+00:00")).timestamp()
        except Exception:
            continue
        if ts < now - 3 * 3600:
            continue
        key = mf.get("sport")
        label = labels.get(key.replace("-feminino", ""), key) + (" Feminino" if key.endswith("-feminino") else "")
        sp = sport(key, label)
        if any(abs(datetime.fromisoformat(str(f["date"]).replace("Z", "+00:00")).timestamp() - ts) < 6 * 3600 and zz_norm(f["opponent"])[:6] in zz_norm(mf.get("opponent")) for f in sp["fixtures"]):
            continue
        sp["fixtures"].append({"sport": key, "sport_label": label, "date": mf.get("date"), "competition": mf.get("competition"),
                               "opponent": mf.get("opponent"), "home_away": mf.get("home_away", "casa"), "venue": mf.get("venue", ""),
                               "labels": mf.get("labels") or [], "tickets": mf.get("tickets"), "source": "manual"})

    # 2) Resultados, jogos e classificações (365scores)
    for key, cid in MOD_365_TEAMS:
        label = dict((k, l) for k, l, _ in MOD_SPORTS).get(key.replace("-feminino", ""), key)
        if key.endswith("-feminino"):
            label += " Feminino"
        sp = sport(key, label)
        try:
            games, _ = _s365_games("/games/results/", cid)
            rows = [r for r in (_mod_result_row(g, key, label, cid) for g in games) if r and str(r["date"]) >= MOD_SEASON_START]
            rows.sort(key=lambda r: r["date"], reverse=True)
            sp["results"] = rows[:20]
            # Junta sempre os jogos da 365scores (inclui competições europeias que o
            # calendário do Sporting.pt às vezes omite), sem duplicar jogos já listados.
            fx, _ = _s365_games("/games/fixtures/", cid)
            for g in fx[:20]:
                hc, ac = g.get("homeCompetitor") or {}, g.get("awayCompetitor") or {}
                home = hc.get("id") == cid
                try:
                    gts = datetime.fromisoformat(str(g.get("startTime")).replace("Z", "+00:00")).timestamp()
                except Exception:
                    continue
                if any(abs(datetime.fromisoformat(str(f["date"]).replace("Z", "+00:00")).timestamp() - gts) < 20 * 3600 for f in sp["fixtures"] if f.get("date")):
                    continue
                if True:
                    sp["fixtures"].append({
                        "sport": key, "sport_label": label, "date": g.get("startTime"),
                        "competition": _mod_comp(g.get("competitionDisplayName")),
                        "opponent": _mod_team((ac if home else hc).get("name")), "home_away": "casa" if home else "fora",
                        "venue": "", "labels": [], "tickets": None, "source": "365scores",
                    })
            euro_ids = {}
            for r in rows:
                cn = _euro_comp(r.get("competition"))
                if cn and r.get("competition_id") and cn not in euro_ids:
                    euro_ids[cn] = r["competition_id"]
            for cn, comp_id in euro_ids.items():
                try:
                    tb = _mod_standings(comp_id, cid, latest=True)
                    me = next((x for x in (tb or {}).get("rows") or [] if x.get("sporting")), None)
                    # Só tabelas de grupo verdadeiras (eliminatórias da 365scores vêm como listas gigantes a zeros)
                    if tb and me and (me.get("played") or 0) > 0 and 2 < len(tb["rows"]) <= 16:
                        sp.setdefault("_euro_tables", {})[cn] = tb
                except Exception as e:
                    print("Modalidades: classificação europeia indisponível:", key, cn, e)
            domestic = [r for r in rows if not re.search(r"champions|campe|cup|ta[cç]a|ehf|fiba|cev|europe|euro|challenge", r["competition"] or "", re.I)]
            if domestic:
                try:
                    sp["standings"] = _mod_standings(domestic[0]["competition_id"], cid)
                    if sp["standings"] and not sp["standings"]["competition"]:
                        sp["standings"]["competition"] = re.sub(r"\s*·\s*(Fase regular|.*ronda.*)$", "", domestic[0]["competition"])
                except Exception as e:
                    print("Modalidades: classificação indisponível:", key, e)
            sources["resultados"] = "365scores"
        except Exception as e:
            print("Modalidades: 365scores indisponível:", key, e)

    # 2b) Futsal e andebol (Flashscore) e hóquei em patins (FPP)
    try:
        extra = enrich_modalidades_extra(sport, now)
    except Exception as e:
        extra = {}
        print("Modalidades: fontes adicionais indisponíveis:", e)

    # 3) Notícias: oficiais (Sporting.pt) + imprensa já recolhida (news.json)
    news, seen = [], set()
    for n in site_news:
        cls = mod_classify(n.get("tag") or "") or mod_classify((n.get("title") or "") + " " + (n.get("summary") or ""))
        tag = zz_norm(n.get("tag"))
        if not cls or tag.startswith("futebol") and "praia" not in tag:
            continue
        url = "https://sporting.pt/noticias/" + str(n.get("slug"))
        if url in seen:
            continue
        seen.add(url)
        news.append({"title": clean(n.get("title")), "summary": clean(n.get("summary")), "url": url,
                     "image": n.get("cover"), "published": _pt_date(n.get("date")), "sport": cls[0],
                     "sport_label": cls[1], "source": "Sporting.pt"})
    for n in ((safe_existing("news.json") or {}).get("items") or []):
        # Na imprensa, a modalidade tem de estar no título (a descrição traz
        # muitas vezes referências laterais a outras modalidades).
        cls = mod_classify(n.get("title") or "")
        if not cls:
            continue
        t = zz_norm(n.get("title"))
        if re.search(r"\b(liga betclic|rui borges|paulo fonseca|alvalade)\b", t):
            continue
        if n.get("url") in seen:
            continue
        seen.add(n.get("url"))
        news.append({"title": clean(n.get("title")), "summary": clean(n.get("description")), "url": n.get("url"),
                     "image": n.get("image"), "published": _iso_date(n.get("published")), "sport": cls[0],
                     "sport_label": cls[1], "source": n.get("source")})
    news.sort(key=lambda x: str(x.get("published") or ""), reverse=True)
    for n in news:
        sport(n["sport"], n["sport_label"])

    for sp in sports.values():
        _build_europe(sp, now)

    ordered = []
    order = [k for k, _, _ in MOD_SPORTS]
    for sp in sorted(sports.values(), key=lambda s: (order.index(s["key"].replace("-feminino", "")) if s["key"].replace("-feminino", "") in order else 99, s["key"])):
        sp["fixtures"].sort(key=lambda f: str(f.get("date")))
        sp["news_count"] = sum(1 for n in news if n["sport"] == sp["key"])
        ordered.append(sp)

    if not any(s["fixtures"] or s["results"] for s in ordered) and not news:
        raise RuntimeError("Modalidades: nenhuma fonte devolveu dados; mantém o ficheiro anterior.")
    write_json("modalidades.json", {
        "season": "2026/27",
        "sports": ordered,
        "news": news[:120],
        "sources": {"calendario": "Sporting.pt, FPP, Flashscore", "resultados": "FPP (hóquei), Flashscore (futsal, andebol), 365scores (basquetebol, voleibol)",
                    "noticias": "Sporting.pt, Record, O Jogo"},
    })
    print("Modalidades:", {s["key"]: (len(s["fixtures"]), len(s["results"]), bool(s["standings"]), s["news_count"]) for s in ordered}, "notícias:", len(news))

def enrich_details_with_espn(details, fixtures):
    by_id = {str(f.get("id")): f for f in fixtures}
    for d in details:
        if not _detail_needs_backup(d):
            continue
        f = by_id.get(str(d.get("match_id")))
        if not f:
            continue
        try:
            league, eid = _espn_find_event(f)
            if not eid:
                print("ESPN backup: match not found:", d.get("match_id"), (f.get("home") or {}).get("name"), (f.get("away") or {}).get("name"))
                continue
            e = espn_match_detail(league, eid)
        except Exception as ex:
            print("ESPN backup warning:", d.get("match_id"), ex)
            continue

        filled = []
        lu = d.setdefault("lineups", {})
        for side in ("home", "away"):
            cur = lu.get(side) or {}
            new = (e["lineups"] or {}).get(side)
            if not new or len(_starters(new)) < 11:
                continue
            if not _has_layout(cur) and _has_layout(new):
                # Keep ratings we already had (matched by name).
                ratings = {zz_norm((p.get("player") or {}).get("name")): (p.get("statistics") or {}).get("rating") for p in _lineup_players(cur)}
                for p in new["players"]:
                    r = ratings.get(zz_norm(p["player"]["name"]))
                    if r is not None:
                        p["statistics"]["rating"] = r
                new["coach"] = cur.get("coach") or new.get("coach") or ""
                lu[side] = new
                filled.append(f"{side}-onze")
            elif not clean(cur.get("formation")) and new.get("formation"):
                cur["formation"] = new["formation"]
                filled.append(f"{side}-tática")

        incs = d.setdefault("incidents", {}).setdefault("incidents", [])
        have = {str(i.get("incidentType")) for i in incs if isinstance(i, dict)}
        for kind in ("card", "substitution"):
            if kind not in have:
                add = [i for i in e["incidents"] if i["incidentType"] == kind]
                if add:
                    incs.extend(add); filled.append(kind)
        if "goal" not in have:
            add = [i for i in e["incidents"] if i["incidentType"] == "goal"]
            if add:
                incs.extend(add); filled.append("goal")
        incs.sort(key=lambda i: (i.get("time") is None, i.get("time") or 0))

        ev = d.setdefault("event", {})
        ref = ev.get("referee")
        ref_name = ref.get("name") if isinstance(ref, dict) else ref
        if not clean(ref_name) and e.get("referee"):
            ev["referee"] = {"name": e["referee"]}
            filled.append("árbitro")
        if not ev.get("attendance") and e.get("attendance"):
            ev["attendance"] = e["attendance"]
        if filled:
            d.setdefault("backup_sources", [])
            if "ESPN" not in d["backup_sources"]:
                d["backup_sources"].append("ESPN")
            d["espn_id"] = e["espn_id"]
        print("ESPN backup:", d.get("match_id"), league, eid, "→", ", ".join(filled) or "nada novo")

def enrich_player_profiles():
    """Enrich player cards from SofaScore: birth date, shirt number, nationality and career."""
    squad = safe_existing("squad.json") or {}
    players = squad.get("players") or []

    for p in players:
        sid = p.get("sofascore_id") or p.get("id")
        if not sid:
            continue
        try:
            sp = sofa_get(f"/player/{sid}").get("player") or {}
            dob = sp.get("dateOfBirth")
            if dob and not p.get("dateOfBirth"): p["dateOfBirth"] = dob
            shirt = sp.get("shirtNumber")
            if shirt is not None and p.get("shirtNumber") in (None, ""): p["shirtNumber"] = shirt
            nat = sp.get("nationality")
            if nat and not p.get("nation"): p["nation"] = nat.get("name") if isinstance(nat,dict) else nat
            if nat and not p.get("nationality"): p["nationality"] = nat.get("name") if isinstance(nat,dict) else nat
            career=[]
            history=sp.get("teamHistory") or sp.get("previousTeams") or sp.get("career") or sp.get("careerHistory") or []
            if isinstance(history,dict): history=history.get("items") or history.get("teams") or history.get("careerItems") or []
            if isinstance(history,list):
                for item in history:
                    if not isinstance(item,dict): continue
                    team=item.get("team") if isinstance(item.get("team"),dict) else {}
                    club=item.get("teamName") or item.get("clubName") or team.get("name") or item.get("name")
                    period=item.get("seasonName") or item.get("season") or item.get("period") or item.get("year")
                    if club: career.append({"period":clean(period),"club":clean(club)})
            if career:
                seen=set(); p["career"]=[]
                for x in career:
                    key=(x["club"],x["period"])
                    if key not in seen: seen.add(key); p["career"].append(x)
        except Exception as e:
            print("Player profile warning:", p.get("name"), e)
    write_json("squad.json", squad)


def fetch_fotmob_competition_standings():
    """Fetch league tables and knockout brackets from FotMob."""
    result = safe_existing("standings-competitions.json") or {}
    competitions = {
        "primeira-liga": (61, "Primeira Liga"),
        "champions": (42, "Champions League"),
        "taca-portugal": (186, "Taça de Portugal"),
        "taca-liga": (187, "Taça da Liga"),
    }

    def collect_tables(obj, out):
        if isinstance(obj, dict):
            table = obj.get("table")
            if isinstance(table, dict):
                rows = table.get("all") or table.get("overall") or table.get("rows")
                if isinstance(rows, list):
                    for r in rows:
                        if isinstance(r, dict) and (r.get("name") or r.get("id")):
                            scores = str(r.get("scoresStr") or "0-0").split("-")
                            out.append({
                                "position": r.get("idx") or r.get("rank"),
                                "team": {
                                    "id": r.get("id"),
                                    "name": r.get("name"),
                                    "shortName": r.get("shortName") or r.get("name"),
                                    "tla": r.get("nameCode"),
                                    "crest": f"https://images.fotmob.com/image_resources/logo/teamlogo/{r.get('id')}.png" if r.get("id") else None,
                                },
                                "playedGames": r.get("played", 0),
                                "won": r.get("wins", 0),
                                "draw": r.get("draws", 0),
                                "lost": r.get("losses", 0),
                                "points": r.get("pts", 0),
                                "goalsFor": int(scores[0]) if scores and scores[0].isdigit() else 0,
                                "goalsAgainst": int(scores[1]) if len(scores) > 1 and scores[1].isdigit() else 0,
                                "goalDifference": r.get("goalConDiff", 0),
                            })
            for v in obj.values():
                collect_tables(v, out)
        elif isinstance(obj, list):
            for v in obj:
                collect_tables(v, out)

    def find_rounds(obj):
        """Find FotMob playoff/knockout rounds anywhere in the league payload."""
        found = []

        def walk(v):
            if isinstance(v, dict):
                rounds = v.get("rounds")
                if isinstance(rounds, list):
                    valid = [r for r in rounds if isinstance(r, dict) and isinstance(r.get("matchups"), list)]
                    if valid:
                        found.extend(valid)
                for key in ("playoff", "knockout", "playoffs"):
                    nested = v.get(key)
                    if nested is not None:
                        walk(nested)
                for k, child in v.items():
                    if k not in {"playoff", "knockout", "playoffs", "rounds"}:
                        if isinstance(child, (dict, list)):
                            walk(child)
            elif isinstance(v, list):
                for child in v:
                    walk(child)

        walk(obj)
        return found

    def normalize_rounds(rounds):
        output = []
        seen = set()
        for r in rounds:
            stage = clean(r.get("stage") or r.get("round") or r.get("roundName") or "")
            label = clean(r.get("name") or r.get("roundName") or stage)
            matchups = []
            for m in r.get("matchups") or []:
                if not isinstance(m, dict):
                    continue
                home_id = m.get("homeTeamId")
                away_id = m.get("awayTeamId")
                home_name = clean(m.get("homeTeam") or m.get("homeTeamName"))
                away_name = clean(m.get("awayTeam") or m.get("awayTeamName"))
                if not home_name and not away_name and not m.get("matches"):
                    continue
                key = (stage, str(m.get("drawOrder") or ""), str(home_id or home_name), str(away_id or away_name))
                if key in seen:
                    continue
                seen.add(key)
                legs = []
                for leg in m.get("matches") or []:
                    if not isinstance(leg, dict):
                        continue
                    lh = leg.get("home") or {}
                    la = leg.get("away") or {}
                    legs.append({
                        "match_id": leg.get("matchId") or leg.get("id"),
                        "date": leg.get("utcTime") or leg.get("matchDate"),
                        "home": {
                            "id": lh.get("id"),
                            "name": clean(lh.get("name")),
                            "shortName": clean(lh.get("shortName") or lh.get("name")),
                            "score": lh.get("score"),
                        },
                        "away": {
                            "id": la.get("id"),
                            "name": clean(la.get("name")),
                            "shortName": clean(la.get("shortName") or la.get("name")),
                            "score": la.get("score"),
                        },
                        "page_url": leg.get("pageUrl"),
                    })
                matchups.append({
                    "drawOrder": m.get("drawOrder"),
                    "stage": clean(m.get("stage") or stage),
                    "bestOf": m.get("bestOf"),
                    "home": {
                        "id": home_id,
                        "name": home_name,
                        "shortName": clean(m.get("homeTeamShortName") or home_name),
                        "crest": f"https://images.fotmob.com/image_resources/logo/teamlogo/{home_id}.png" if home_id else None,
                    },
                    "away": {
                        "id": away_id,
                        "name": away_name,
                        "shortName": clean(m.get("awayTeamShortName") or away_name),
                        "crest": f"https://images.fotmob.com/image_resources/logo/teamlogo/{away_id}.png" if away_id else None,
                    },
                    "homeScore": m.get("homeScore"),
                    "awayScore": m.get("awayScore"),
                    "winner": m.get("winner"),
                    "aggregatedWinner": m.get("aggregatedWinner"),
                    "aggregatedLoser": m.get("aggregatedLoser"),
                    "matches": legs,
                })
            if matchups:
                output.append({
                    "stage": stage,
                    "label": label or stage or "Eliminatória",
                    "participantCount": r.get("participantCount"),
                    "matchups": matchups,
                })
        return output

    for key, (lid, name) in competitions.items():
        try:
            payload = fotmob_get("/api/data/leagues", {
                "id": lid,
                "season": "2026/2027",
                "ccode3": "PRT",
            })

            rows = []
            collect_tables(payload, rows)
            dedup = {}
            for row in rows:
                tid = (row.get("team") or {}).get("id")
                if tid is not None:
                    dedup[str(tid)] = row
            rows = list(dedup.values())
            rows.sort(key=lambda x: x.get("position") or 999)

            knockout = normalize_rounds(find_rounds(payload))

            entry = result.get(key) or {}
            entry.update({
                "competition": name,
                "season": "2026/27",
                "source": "FotMob",
                "tournament_id": lid,
            })
            if rows:
                entry["table"] = rows
            elif key in {"taca-portugal", "taca-liga"}:
                entry["table"] = []

            if knockout:
                entry["type"] = "knockout"
                entry["rounds"] = knockout
                entry.pop("note", None)
            elif key in {"taca-portugal", "taca-liga"}:
                entry["type"] = "knockout"
                entry["rounds"] = entry.get("rounds") or []
                entry["note"] = "Competição a eliminar; as eliminatórias serão mostradas assim que o calendário oficial da fase estiver disponível."

            result[key] = entry
            print(f"FotMob {name}: table={len(rows)}, knockout_rounds={len(knockout)}")
        except Exception as ex:
            print("FotMob competition warning:", name, ex)

    # Always guarantee the default Primeira Liga entry.
    primary = safe_existing("standings.json") or {}
    if primary.get("table") and not (result.get("primeira-liga") or {}).get("table"):
        result["primeira-liga"] = {
            "competition": "Primeira Liga",
            "season": "2026/27",
            "table": primary["table"],
            "source": primary.get("source", "FotMob"),
            "tournament_id": 61,
        }

    write_json("standings-competitions.json", result)
    print("FotMob competition data:", {
        k: {"table": len(v.get("table", [])), "rounds": len(v.get("rounds", []))}
        for k, v in result.items()
    })

def fetch_competition_standings():
    """Optional SofaScore enrichment that NEVER overwrites working FotMob tables."""
    result = safe_existing("standings-competitions.json") or {}
    competitions = {
        "champions": (7, "Champions League"),
        "taca-portugal": (329, "Taça de Portugal"),
        "taca-liga": (327, "Taça da Liga"),
    }
    for key, (tid, name) in competitions.items():
        # If FotMob already supplied a table or an explicit competition state,
        # keep it. SofaScore is only an enrichment/fallback.
        existing = result.get(key) or {}
        if existing.get("table") or existing.get("note"):
            continue
        try:
            sid = _sofa_season(tid)
            if not sid:
                continue
            payload = sofa_get(f"/unique-tournament/{tid}/season/{sid}/standings/total")
            rows = []
            for block in payload.get("standings") or []:
                for r in block.get("rows", []):
                    team = r.get("team") or {}
                    rows.append({
                        "position": r.get("position"),
                        "team": {
                            "id": team.get("id"), "name": team.get("name"),
                            "shortName": team.get("shortName") or team.get("name"),
                            "tla": team.get("nameCode"),
                            "crest": f"https://img.sofascore.com/api/v1/team/{team.get('id')}/image" if team.get("id") else None
                        },
                        "playedGames": r.get("matches", 0), "won": r.get("wins", 0),
                        "draw": r.get("draws", 0), "lost": r.get("losses", 0),
                        "points": r.get("points", 0), "goalsFor": r.get("scoresFor", 0),
                        "goalsAgainst": r.get("scoresAgainst", 0), "goalDifference": r.get("scoreDiff", 0),
                        "groupName": block.get("name") or block.get("groupName")
                    })
            if rows:
                result[key] = {
                    "competition": name, "season": "2026/27", "table": rows,
                    "source": "SofaScore", "tournament_id": tid, "season_id": sid
                }
        except Exception as ex:
            print("Competition standings fallback warning:", name, ex)

    # Always guarantee the default Primeira Liga entry.
    primary = safe_existing("standings.json") or {}
    if primary.get("table") and not (result.get("primeira-liga") or {}).get("table"):
        result["primeira-liga"] = {
            "competition": "Primeira Liga", "season": "2026/27",
            "table": primary["table"], "source": primary.get("source", "FotMob"),
            "tournament_id": 61
        }
    write_json("standings-competitions.json", result)
    print("Merged competition standings:", {k:len(v.get("table",[])) for k,v in result.items()})

def fetch_sofascore_standings():
    """Fetch the current Primeira Liga table from SofaScore."""
    sid = _sofa_season(238)
    if not sid:
        raise RuntimeError("Sofascore Primeira Liga season not found.")

    payload = sofa_get(f"/unique-tournament/238/season/{sid}/standings/total")
    blocks = payload.get("standings") or []
    rows = []
    for block in blocks:
        for r in block.get("rows", []):
            team = r.get("team") or {}
            rows.append({
                "position": r.get("position"),
                "team": {
                    "id": team.get("id"),
                    "name": team.get("name"),
                    "shortName": team.get("shortName") or team.get("name"),
                    "tla": team.get("nameCode"),
                    "crest": f"https://img.sofascore.com/api/v1/team/{team.get('id')}/image" if team.get("id") else None
                },
                "playedGames": r.get("matches", 0),
                "won": r.get("wins", 0),
                "draw": r.get("draws", 0),
                "lost": r.get("losses", 0),
                "points": r.get("points", 0),
                "goalsFor": r.get("scoresFor", 0),
                "goalsAgainst": r.get("scoresAgainst", 0),
                "goalDifference": r.get("scoreDiff", 0)
            })

    if not rows:
        raise RuntimeError("Sofascore returned an empty Primeira Liga table.")

    rows.sort(key=lambda x: x.get("position") or 999)
    write_json("standings.json", {
        "competition": "Primeira Liga",
        "season": "2026/27",
        "table": rows,
        "source": "Sofascore"
    })
    print(f"Sofascore: {len(rows)} standings rows written.")

def is_official_sporting_competition(name):
    """Return True only for official first-team competitions.
    Pre-season, friendlies and exhibition trophies are excluded.
    """
    n = zz_norm(name)
    excluded = (
        "friendly", "amig", "pre epoca", "pre-epoca",
        "trofeu cinco violinos", "trofeio cinco violinos",
        "trophy cinco violinos", "cinco violinos"
    )
    return not any(x in n for x in excluded)


def build_team_stats_from_sofa():
    """Build Sporting CP first-team stats from official completed matches only."""
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures", [])
    finished = [
        f for f in fixtures
        if f.get("status", {}).get("short") == "finished"
        and is_official_sporting_competition((f.get("competition") or {}).get("name"))
    ]
    team_names = {"sporting cp", "sporting", "sporting clube de portugal"}
    team_ids = {3001, SPORTING_FOTMOB_ID, 9768}

    def is_sporting(side):
        if not isinstance(side, dict):
            return False
        sid = side.get("id")
        name = zz_norm(side.get("name"))
        return sid in team_ids or name in team_names

    team = {"matches": 0, "wins": 0, "draws": 0, "losses": 0, "goals": 0,
            "goals_against": 0, "clean_sheets": 0, "form": [], "recent_matches": []}

    for f in sorted(finished, key=lambda x: x.get("date") or 0):
        home = f.get("home") or {}
        away = f.get("away") or {}
        if not is_sporting(home) and not is_sporting(away):
            continue
        h = f.get("goals", {}).get("home")
        a = f.get("goals", {}).get("away")
        if h is None or a is None:
            continue
        sporting_home = is_sporting(home)
        gf, ga = (int(h), int(a)) if sporting_home else (int(a), int(h))
        team["matches"] += 1
        team["goals"] += gf
        team["goals_against"] += ga
        team["clean_sheets"] += int(ga == 0)
        result = "W" if gf > ga else "D" if gf == ga else "L"
        team[{"W":"wins","D":"draws","L":"losses"}[result]] += 1
        team["form"].append(result)
        team["recent_matches"].append({
            "date": f.get("kickoff_date"),
            "competition": (f.get("competition") or {}).get("name"),
            "venue": "Casa" if sporting_home else "Fora",
            "result": result,
            "gf": gf, "ga": ga,
            "opponent": (away if sporting_home else home).get("name")
        })

    team["form"] = team["form"][-6:]
    team["recent_matches"] = team["recent_matches"][-6:]
    team["points"] = team["wins"] * 3 + team["draws"]
    team["win_rate"] = round((team["wins"] / team["matches"]) * 100, 1) if team["matches"] else 0
    team["goals_per_match"] = round(team["goals"] / team["matches"], 2) if team["matches"] else 0
    team["goals_against_per_match"] = round(team["goals_against"] / team["matches"], 2) if team["matches"] else 0

    write_json("team-stats.json", {
        "season": "2026/27",
        "team": team,
        "source": "Sporting CP fixture feed"
    })


def fetch_fbref_historical_team_stats():
    """Write official Sporting CP season aggregates.
    ZeroZero's team-season summary explicitly separates official competitions
    from pre-season/friendly matches, which is the intended scope here.
    """
    history = {
        "2025/26": {
            "matches": 56, "wins": 37, "draws": 10, "losses": 9,
            "goals": 131, "goals_against": 51, "clean_sheets": None
        },
        "2024/25": {
            "matches": 55, "wins": 37, "draws": 11, "losses": 7,
            "goals": 127, "goals_against": 52, "clean_sheets": None
        },
        "2023/24": {
            "matches": 54, "wins": 40, "draws": 8, "losses": 6,
            "goals": 141, "goals_against": 50, "clean_sheets": None
        },
    }
    for st in history.values():
        st["points"] = st["wins"] * 3 + st["draws"]
        st["win_rate"] = round(st["wins"] / st["matches"] * 100, 1)
        st["goals_per_match"] = round(st["goals"] / st["matches"], 2)
        st["goals_against_per_match"] = round(st["goals_against"] / st["matches"], 2)

    # Rebuild the current season from the same official fixture scope before
    # copying it into the historical comparison file.
    build_team_stats_from_sofa()
    current = safe_existing("team-stats.json") or {}
    if current.get("team"):
        history["2026/27"] = current["team"]

    ordered = {k: history[k] for k in sorted(history.keys(), reverse=True)}
    write_json("team-stats-history.json", {
        "seasons": ordered,
        "source": "ZeroZero (histórico oficial) + Sporting CP fixture feed",
        "scope": "Sporting CP principal, primeira equipa, competições oficiais; sem seleções, pré-época ou amigáveis"
    })
    print(f"Historical team stats: {len(ordered)} seasons written.")

def _sofa_season(tournament_id):
    """Return the current 2026/27 SofaScore season id, tolerating tournament-specific names."""
    try:
        payload = sofa_get(f"/unique-tournament/{tournament_id}/seasons")
        seasons = payload.get("seasons", []) or []
        # SofaScore commonly names current seasons as e.g. "Liga Portugal Betclic 26/27".
        for season in seasons:
            name = clean(season.get("name"))
            year = clean(season.get("year"))
            if year in {"26/27", "2026/27", "2026/2027"} or re.search(r"26/27|2026/27|2026-2027", name):
                return season.get("id")
        for season in seasons:
            if season.get("isCurrent") is True:
                return season.get("id")
        # The endpoint returns seasons newest-first; if no explicit current marker exists,
        # the first season is the safest current-season fallback.
        if seasons:
            return seasons[0].get("id")
    except Exception as e:
        print("Sofascore season warning:", tournament_id, e)
    return None

def fetch_sofascore_player_stats():
    """Fetch Sporting player profiles and 2026/27 season stats from public Sofascore endpoints."""
    team_id = 3001
    roster = sofa_get(f"/team/{team_id}/players").get("players", [])
    if not roster:
        raise RuntimeError("Sofascore returned an empty Sporting roster.")

    tournaments = [
        (238, "Liga Portugal"),
        (7, "UEFA Champions League"),
        (21, "Taça da Liga"),
        (329, "Taça de Portugal"),
    ]
    season_map = {tid: _sofa_season(tid) for tid, _ in tournaments}
    players = []

    for item in roster:
        p = item.get("player") or {}
        pid = p.get("id")
        if not pid:
            continue
        row = {
            "sofascore_id": pid,
            "name": clean(p.get("name")),
            "position": clean(p.get("position")),
            "nationality": clean((p.get("country") or {}).get("name")),
            "dateOfBirth": p.get("dateOfBirth"),
            "height": p.get("height"),
            "preferredFoot": clean(p.get("preferredFoot")),
            "shirtNumber": p.get("shirtNumber") or p.get("jerseyNumber"),
            "photo": f"https://img.sofascore.com/api/v1/player/{pid}/image",
            "competitions": {},
        }
        # International appearances/caps, when Sofascore exposes them.
        try:
            nt = sofa_get(f"/player/{pid}/national-team-statistics")
            nstats = nt.get("statistics", nt) if isinstance(nt, dict) else {}
            if isinstance(nstats, dict):
                caps = nstats.get("appearances")
                if caps is None:
                    caps = nstats.get("matches")
                if caps is None:
                    caps = nstats.get("caps")
                if fnum(caps) is not None:
                    row["internationalCaps"] = int(fnum(caps))
        except Exception as e:
            print("Sofascore national-team warning:", row["name"], e)

        for tid, tname in tournaments:
            sid = season_map.get(tid)
            if not sid:
                continue
            try:
                payload = sofa_get(f"/player/{pid}/unique-tournament/{tid}/season/{sid}/statistics/overall")
                stats = payload.get("statistics", payload)
                if not isinstance(stats, dict) or not stats:
                    continue
                row["competitions"][tname] = {
                    "tournament_id": tid,
                    "season_id": sid,
                    "appearances": stats.get("appearances"),
                    "starts": stats.get("startingAppearances"),
                    "minutes": stats.get("minutesPlayed"),
                    "goals": stats.get("goals"),
                    "assists": stats.get("assists"),
                    "rating": stats.get("rating"),
                    "yellow": stats.get("yellowCards"),
                    "red": stats.get("redCards"),
                    "shots": stats.get("shots"),
                    "shots_on_target": stats.get("onTargetScoringAttempts"),
                    "key_passes": stats.get("keyPasses"),
                    "big_chances_created": stats.get("bigChancesCreated"),
                    "big_chances_missed": stats.get("bigChancesMissed"),
                    "accurate_passes": stats.get("accuratePasses"),
                    "total_passes": stats.get("totalPasses"),
                    "tackles": stats.get("totalTackles"),
                    "interceptions": stats.get("interceptions"),
                    "clearances": stats.get("clearances"),
                    "saves": stats.get("saves"),
                    "clean_sheets": stats.get("cleanSheet"),
                }
            except Exception as e:
                print("Sofascore stats warning:", row["name"], tname, e)

        comps = list(row["competitions"].values())
        def isum(key):
            vals = [fnum(x.get(key)) for x in comps if fnum(x.get(key)) is not None]
            return int(sum(vals)) if vals else 0
        row["stats"] = {
            "matches": isum("appearances"),
            "starts": isum("starts"),
            "minutes": isum("minutes"),
            "goals": isum("goals"),
            "assists": isum("assists"),
            "yellow": isum("yellow"),
            "red": isum("red"),
            "shots": isum("shots"),
            "shots_on_target": isum("shots_on_target"),
            "key_passes": isum("key_passes"),
            "big_chances_created": isum("big_chances_created"),
            "saves": isum("saves"),
            "clean_sheets": isum("clean_sheets"),
        }
        ratings = [(fnum(x.get("rating")), fnum(x.get("minutes")) or 0) for x in comps]
        ratings = [(r, m) for r, m in ratings if r is not None]
        row["stats"]["rating"] = round(sum(r * max(m, 1) for r, m in ratings) / sum(max(m, 1) for _, m in ratings), 2) if ratings else None
        players.append(row)

    # Keep the two Sporting squad members below even when Sofascore's
    # first-team roster endpoint omits them. Their card metadata is fixed
    # explicitly; Eduardo is shown as a defender in Lion's Den by design.
    existing_names = {zz_norm(p.get("name")) for p in players if p.get("name")}
    for name, manual in MANUAL_SQUAD_ADDITIONS.items():
        if zz_norm(name) in existing_names:
            for p in players:
                if zz_norm(p.get("name")) == zz_norm(name):
                    p.update({k: v for k, v in manual.items() if v not in (None, "", [])})
                    p["position"] = manual["position"]
                    break
        else:
            p = dict(manual)
            p["stats"] = {
                "matches": 0,
                "minutes": 0,
                "goals": 0,
                "assists": 0,
                "yellow": 0,
                "red": 0,
            }
            p["competitions"] = {}
            p["careerStats"] = []
            p["career"] = []
            players.append(p)

    # Remove players explicitly excluded from the Lion's Den first-team plantel.
    players = [p for p in players if clean(p.get("name")) not in EXCLUDED_SQUAD_PLAYERS]

    if not players:
        raise RuntimeError("Sofascore returned no usable Sporting players.")

    # Preserve profile/history enrichment already collected earlier in the
    # pipeline. SofaScore refreshes current-season stats, but must not erase
    # ZeroZero career history, shirt number, birth date or profile metadata.
    existing_squad = safe_existing("squad.json") or {}
    existing_by_name = {
        zz_norm(p.get("name")): p
        for p in (existing_squad.get("squad") or existing_squad.get("players") or [])
        if p.get("name")
    }
    for p in players:
        old = existing_by_name.get(zz_norm(p.get("name")))
        if not old:
            continue
        for field in ("careerStats", "zerozero_url", "career", "dateOfBirth",
                      "shirtNumber", "internationalCaps", "nationality",
                      "position", "photo"):
            if old.get(field) not in (None, "", []):
                p[field] = old[field]

    write_json("squad-stats.json", {
        "season": "2026/27",
        "team": "Sporting CP",
        "team_id": team_id,
        "players": players,
        "source": "Sofascore public data",
    })

    # Final plantel guard: enforce manual inclusions/exclusions immediately
    # before publishing squad.json, so no upstream refresh can overwrite them.
    final_by_name = {zz_norm(p.get("name")): p for p in players if p.get("name")}
    for manual_name, manual in MANUAL_SQUAD_ADDITIONS.items():
        key = zz_norm(manual_name)
        if key in final_by_name:
            p = final_by_name[key]
            p.update({k: v for k, v in manual.items() if v not in (None, "", [])})
            p["position"] = manual["position"]
        else:
            p = dict(manual)
            p["stats"] = {"matches": 0, "minutes": 0, "goals": 0, "assists": 0, "yellow": 0, "red": 0}
            p["competitions"] = {}
            p["careerStats"] = []
            p["career"] = []
            players.append(p)
            final_by_name[key] = p
    players[:] = [p for p in players if clean(p.get("name")) not in EXCLUDED_SQUAD_PLAYERS | COACH_NAMES]

    write_json("squad.json", {
        "team": "Sporting Clube de Portugal",
        "crest": "https://img.sofascore.com/api/v1/team/3001/image",
        "coach": COACH,
        "season": "2026/27",
        "squad": players,
        "source": "Sofascore public data"
    })
    print(f"Sofascore: {len(players)} players enriched; {sum(bool(p.get('stats')) for p in players)} have season stats.")

def fetch_standings():
    tables, html = read_fbref_tables(FBREF_LEAGUE)
    for df in tables:
        multi_index_flatten(df)
    table = pick_table(tables, ["Rk", "Squad", "MP", "W", "D", "L", "GF", "GA", "Pts"])
    if table is None:
        raise RuntimeError("FBref Primeira Liga standings table not found.")

    rows = []
    for _, r in table.iterrows():
        squad = clean(r.get("Squad"))
        if not squad or squad in {"Squad", "Opponent"}:
            continue
        rows.append({
            "rank": int(fnum(r.get("Rk")) or len(rows) + 1),
            "team": squad,
            "played": int(fnum(r.get("MP")) or 0),
            "wins": int(fnum(r.get("W")) or 0),
            "draws": int(fnum(r.get("D")) or 0),
            "losses": int(fnum(r.get("L")) or 0),
            "gf": int(fnum(r.get("GF")) or 0),
            "ga": int(fnum(r.get("GA")) or 0),
            "gd": int(fnum(r.get("GD")) or 0),
            "points": int(fnum(r.get("Pts")) or 0),
            "last5": clean(r.get("Last 5")),
        })
    write_json("standings.json", {"competition": "Primeira Liga", "season": "2026/27", "table": rows, "source": "FBref"})


def fetch_fsa_fixtures():
    if not FSAPI_KEY:
        raise RuntimeError("Missing FSAPI_KEY.")
    teams = fsapi("/teams", {"country": "Portugal", "limit": 100}).get("data", [])
    sporting = next((x for x in teams if clean(x.get("team_name")).lower() in {"sporting cp", "sporting lisboa", "sporting"}), None)
    if not sporting:
        # relaxed fallback
        sporting = next((x for x in teams if "sporting" in clean(x.get("team_name")).lower()), None)
    if not sporting:
        raise RuntimeError("Sporting CP was not found in Football Soccer API.")
    team_id = sporting["team_id"]

    today = date.today()
    end = today + timedelta(days=30)
    payload = fsapi("/matches", {
        "team_id": team_id,
        "date_from": today.isoformat(),
        "date_to": end.isoformat(),
        "limit": 100,
        "sort": "kickoff_utc",
    })
    rows = payload.get("data", [])

    fixtures = {}
    for x in rows:
        mid = str(x.get("match_id"))
        if not mid:
            continue
        fixtures[mid] = x

    normalized = []
    for x in fixtures.values():
        status = x.get("match_status")
        normalized.append({
            "id": x.get("match_id"),
            "date": x.get("kickoff_utc"),
            "kickoff_date": x.get("kickoff_date"),
            "kickoff_local_time": x.get("kickoff_local_time"),
            "status": {"short": status, "long": status.replace("_", " ").title() if status else ""},
            "referee": x.get("referee_name"),
            "venue": {
                "name": x.get("venue_name"),
                "city": x.get("city_name"),
                "lat": x.get("latitude"),
                "lon": x.get("longitude"),
                "capacity": x.get("venue_capacity"),
            },
            "competition": {"name": x.get("league_name"), "season": x.get("season_start_year")},
            "home": {"id": x.get("home_team_id"), "name": x.get("home_team_name")},
            "away": {"id": x.get("away_team_id"), "name": x.get("away_team_name")},
            "goals": {"home": x.get("home_goals"), "away": x.get("away_goals")},
            "half_time": {"home": x.get("half_time_home_goals"), "away": x.get("half_time_away_goals")},
            "travel_km": x.get("away_travel_km"),
            "source": "Football Soccer API",
        })
    normalized.sort(key=lambda x: x.get("date") or 0)
    write_json("fixtures-api.json", {"team_id": team_id, "fixtures": normalized, "source": "Football Soccer API"})


def enrich_match_details():
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures", [])
    upcoming = [f for f in fixtures if f.get("status", {}).get("short") == "scheduled"]
    recent = [f for f in fixtures if f.get("status", {}).get("short") == "finished"]
    chosen = recent[-1:] + upcoming[:3]
    details = []
    for f in chosen:
        try:
            p = fsapi(f"/matches/{f['id']}").get("data")
            details.append(p)
        except Exception as e:
            print("Match detail warning:", f.get("id"), e)
    write_json("match-details.json", {"fixtures": details, "source": "Football Soccer API"})


def fetch_youtube():
    """Fetch a large, paginated feed of official Sporting CP YouTube videos."""
    channel_id = "UCHpcLaddGlZUVdtX302fpHA"
    items = []
    seen = set()

    def _yt_meta(r):
        """AO VIVO / agendado / data aproximada a partir do texto relativo ("há 13 horas")."""
        blob = json.dumps(r, ensure_ascii=False)
        live = ('"style": "LIVE"' in blob) or ("BADGE_STYLE_TYPE_LIVE_NOW" in blob)
        up = ((r.get("upcomingEventData") or {}).get("startTime"))
        return live, (int(up) if str(up or "").isdigit() else None)

    def _rel_ts(text):
        m = re.search(r"(\d+)\s*(segundo|minuto|hora|dia|semana|m[eê]s|meses|ano)", str(text or ""), re.I)
        if not m:
            return None
        n, u = int(m.group(1)), m.group(2).lower()
        mult = {"segundo": 1, "minuto": 60, "hora": 3600, "dia": 86400, "semana": 604800, "ano": 31536000}.get(u, 2592000)
        return int(time.time()) - n * mult

    META = {}

    def add_video(vid, title="", published="", thumb=""):
        vid = clean(vid)
        if not vid or vid in seen:
            return
        seen.add(vid)
        live, upcoming = META.get(vid, (False, None))
        items.append({
            "live": live,
            "upcoming": upcoming,
            "published_ts": _rel_ts(published),
            "id": vid,
            "title": clean(title) or "Sporting CP — YouTube",
            "url": f"https://www.youtube.com/watch?v={vid}",
            "published": clean(published),
            "thumbnail": thumb or f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
            "published_text": clean(published),
        })

    def collect(obj, official_only=True):
        if isinstance(obj, dict):
            vr = obj.get("videoRenderer")
            if isinstance(vr, dict):
                owner = vr.get("ownerText") or {}
                owner_text = clean(
                    "".join(x.get("text", "") for x in owner.get("runs", []))
                ) if isinstance(owner, dict) else clean(owner)
                if not official_only or not owner_text or "sporting" in owner_text.lower():
                    vid = clean(vr.get("videoId"))
                    META[vid] = _yt_meta(vr)
                    runs = (vr.get("title") or {}).get("runs") or []
                    title = clean("".join(x.get("text", "") for x in runs))
                    thumbs = (vr.get("thumbnail") or {}).get("thumbnails") or []
                    thumb = thumbs[-1].get("url") if thumbs else ""
                    pub = clean((vr.get("publishedTimeText") or {}).get("simpleText"))
                    add_video(vid, title, pub, thumb)

            pvr = obj.get("playlistVideoRenderer")
            if isinstance(pvr, dict):
                vid = clean(pvr.get("videoId"))
                META[vid] = _yt_meta(pvr)
                runs = (pvr.get("title") or {}).get("runs") or []
                title = clean("".join(x.get("text", "") for x in runs))
                thumbs = (pvr.get("thumbnail") or {}).get("thumbnails") or []
                thumb = thumbs[-1].get("url") if thumbs else ""
                info = "".join(x.get("text", "") for x in ((pvr.get("videoInfo") or {}).get("runs") or []))
                pub = next((t.strip() for t in re.split(r"[•·]", info) if re.search(r"\bh[áa]\b|transmitido|ao vivo", t, re.I)), "")
                add_video(vid, title, pub, thumb)

            for v in obj.values():
                collect(v, official_only)
        elif isinstance(obj, list):
            for v in obj:
                collect(v, official_only)

    def continuation_token(obj):
        found = None
        def walk(v):
            nonlocal found
            if found:
                return
            if isinstance(v, dict):
                cc = v.get("continuationCommand")
                if isinstance(cc, dict) and cc.get("token"):
                    found = cc["token"]
                    return
                ep = v.get("continuationEndpoint")
                if isinstance(ep, dict):
                    cc = ep.get("continuationCommand")
                    if isinstance(cc, dict) and cc.get("token"):
                        found = cc["token"]
                        return
                for child in v.values():
                    if isinstance(child, (dict, list)):
                        walk(child)
                        if found:
                            return
            elif isinstance(v, list):
                for child in v:
                    walk(child)
                    if found:
                        return
        walk(obj)
        return found

    # B) Uploads playlist paginator. A channel's uploads playlist is the
    # channel id with UC -> UU, exposed through the VL browse id.
    upload_playlist = "VL" + channel_id.replace("UC", "UU", 1)
    try:
        context = {
            "client": {
                "clientName": "WEB",
                "clientVersion": "2.20260924.01.00",
                "hl": "pt-PT",
                "gl": "PT",
            }
        }
        token = None
        for page in range(10):
            body = {"context": context, "browseId": upload_playlist}
            if token:
                body = {"context": context, "continuation": token}
            r = session.post(
                "https://www.youtube.com/youtubei/v1/browse?prettyPrint=false",
                json=body,
                timeout=30,
            )
            r.raise_for_status()
            data = r.json()
            before = len(items)
            collect(data, False)
            print(f"YouTube uploads page {page + 1}: +{len(items) - before} videos, total={len(items)}")
            new_token = continuation_token(data)
            if not new_token or new_token == token:
                break
            token = new_token
        if items:
            print(f"YouTube uploads playlist succeeded: {len(items)} videos.")
    except Exception as e:
        print("YouTube uploads playlist warning:", e)

    # C) InnerTube search paginator. This is used when the uploads playlist
    # is unavailable to Actions. The owner is checked so unrelated Sporting
    # channels are not mixed into the feed.
    if len(items) < 40:
        try:
            context = {
                "client": {
                    "clientName": "WEB",
                    "clientVersion": "2.20260924.01.00",
                    "hl": "pt-PT",
                    "gl": "PT",
                }
            }
            token = None
            for page in range(10):
                if token:
                    body = {"context": context, "continuation": token}
                else:
                    body = {
                        "context": context,
                        "query": "Sporting Clube de Portugal",
                        "params": "EgIQAQ==",
                    }
                r = session.post(
                    "https://www.youtube.com/youtubei/v1/search?prettyPrint=false",
                    json=body,
                    timeout=30,
                )
                r.raise_for_status()
                data = r.json()
                before = len(items)
                collect(data, True)
                print(f"YouTube search page {page + 1}: +{len(items) - before} videos, total={len(items)}")
                new_token = continuation_token(data)
                if not new_token or new_token == token:
                    break
                token = new_token
            if items:
                print(f"YouTube search paginator succeeded: {len(items)} videos.")
        except Exception as e:
            print("YouTube search paginator warning:", e)

    contexts = [
        ("WEB", "2.20260924.01.00"),
        ("WEB_EMBEDDED_PLAYER", "1.20260924.01.00"),
    ]

    # InnerTube's channel Videos tab supports continuation tokens. This is the
    # reliable no-key way to walk multiple pages instead of only the first HTML page.
    for client_name, client_version in contexts:
        try:
            context = {
                "client": {
                    "clientName": client_name,
                    "clientVersion": client_version,
                    "hl": "pt-PT",
                    "gl": "PT",
                }
            }
            payload = {
                "context": context,
                "browseId": channel_id,
                "params": "EgZ2aWRlb3PyBgQKAjoA",
            }
            token = None
            for page in range(10):
                body = dict(payload)
                if token:
                    body = {"context": context, "continuation": token}
                r = session.post(
                    "https://www.youtube.com/youtubei/v1/browse?prettyPrint=false",
                    json=body,
                    timeout=30,
                )
                r.raise_for_status()
                data = r.json()
                before = len(items)
                collect(data, True)
                print(f"YouTube page {page + 1}: +{len(items) - before} videos, total={len(items)}")
                new_token = continuation_token(data)
                if not new_token or new_token == token:
                    break
                token = new_token
            if items:
                break
        except Exception as e:
            print("YouTube paginated browse warning:", e)

    # HTML fallback if InnerTube is temporarily blocked.
    if not items:
        urls = [
            f"https://www.youtube.com/@SportingCP/videos?hl=pt-PT&gl=PT",
            f"https://www.youtube.com/channel/{channel_id}/videos?hl=pt-PT&gl=PT",
        ]
        for url in urls:
            try:
                r = session.get(url, timeout=30, headers={
                    **session.headers,
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                    "Accept-Encoding": "gzip, deflate",
                })
                r.raise_for_status()
                soup = BeautifulSoup(r.text, "html.parser")
                script = soup.find("script", id="ytInitialData")
                if script and script.string:
                    collect(json.loads(script.string), True)
                if items:
                    break
            except Exception as e:
                print("YouTube HTML fallback warning:", e)

    # Last-resort known official videos. This is only used if YouTube is unreachable.
    if not items:
        fallback = [
            ("mIsTFfn5Xz8", "🎶 Música para os nossos ouvidos 🏀"),
            ("Gm_CrQhHOfU", "Na História 🫶 Uma centena de vezes com a 🟢⚪️ #SCPFCA"),
            ("q6iKmAL4YFQ", "Sporting CP — vídeo oficial"),
            ("LFMfqhXv8NU", "Sporting CP — vídeo oficial"),
            ("szLeXd-xHBI", "Our POTM: Rodrigo Zalazar 🌟 #SCPGS #UCL"),
            ("1qER3zdGmvM", "Do not disturb 💆🏻‍♂️ Hoje foi dia de sessão fotográfica"),
            ("aY7rcRrVftY", "⚽ Golo 🔄 Assistência ✅ #PlayerOfTheMatchSCP"),
            ("3eMcplcXgG8", "Dentro de campo 🔗 fora de campo 🤝 #UCL"),
        ]
        for vid, title in fallback:
            add_video(vid, title)

    prev_list = (safe_existing("youtube.json") or {}).get("items") or []
    prev = {v.get("id"): v for v in prev_list}
    now_ts = int(time.time())
    # a pesquisa do YouTube às vezes devolve menos vídeos: nunca encolher a galeria
    if items:
        got = {it["id"] for it in items}
        for v in prev_list:
            if v.get("id") and v["id"] not in got:
                v = dict(v)
                v["live"] = False
                items.append(v)
    for it in items:
        old_it = prev.get(it["id"]) or {}
        it["first_seen"] = old_it.get("first_seen") or now_ts
        if old_it.get("published_ts") and it.get("published_ts") and abs(old_it["published_ts"] - it["published_ts"]) < 3 * 86400:
            it["published_ts"] = min(old_it["published_ts"], it["published_ts"])
        if not it.get("published_ts"):
            it["published_ts"] = old_it.get("published_ts") or (now_ts if it.get("live") else None)
    # Keep a generous local feed for the app. The UI can show it as a gallery.
    write_json("youtube.json", {
        "channel": "Sporting CP",
        "channel_id": channel_id,
        "pages_fetched": 10,
        "items": items[:200],
        "source": "YouTube official channel",
    })
    print(f"YouTube: {len(items[:200])} videos written.")

def _not_first_team_video(title):
    """Vídeos de formação, equipa B ou feminino nunca são o resumo da equipa principal."""
    t = zz_norm(title or "")
    return bool(re.search(r"youth league|uyl|sub[- ]?(1[5-9]|2[0-3])|u(1[5-9]|2[0-3])\b|juniores|juvenis|iniciados|equipa b|sporting b\b|feminino|women|futebol de formacao|formacao|liga revelacao", t))


def fetch_match_summary_videos():
    """Find official YouTube match summaries; prefer Sporting CP for home games."""
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures", [])
    details = (safe_existing("match-details.json") or {}).get("fixtures", [])
    detail_by_id = {str(x.get("match_id")): x for x in details if x.get("match_id")}
    finished = [f for f in fixtures if f.get("status", {}).get("short") == "finished" and f.get("goals", {}).get("home") is not None]

    context = {
        "client": {
            "clientName": "WEB",
            "clientVersion": "2.20260924.01.00",
            "hl": "pt-PT",
            "gl": "PT",
        }
    }

    def norm(v):
        return re.sub(r"[^a-z0-9]+", "", zz_norm(v))

    def search_videos(query):
        try:
            r = session.post(
                "https://www.youtube.com/youtubei/v1/search?prettyPrint=false",
                json={"context": context, "query": query, "params": "EgIQAQ=="},
                timeout=30,
            )
            r.raise_for_status()
            data = r.json()
        except Exception as e:
            print("YouTube match summary warning:", query, e)
            return []

        found = []
        def walk(obj):
            if isinstance(obj, dict):
                vr = obj.get("videoRenderer")
                if isinstance(vr, dict):
                    vid = clean(vr.get("videoId"))
                    runs = (vr.get("title") or {}).get("runs") or []
                    title = clean("".join(x.get("text", "") for x in runs))
                    owner = vr.get("ownerText") or {}
                    owner_text = clean("".join(x.get("text", "") for x in owner.get("runs", []))) if isinstance(owner, dict) else clean(owner)
                    thumbs = (vr.get("thumbnail") or {}).get("thumbnails") or []
                    thumb = thumbs[-1].get("url") if thumbs else ""
                    if vid and title:
                        found.append({"id": vid, "title": title, "owner": owner_text, "thumbnail": thumb, "published_text": clean((vr.get("publishedTimeText") or {}).get("simpleText"))})
                for v in obj.values():
                    if isinstance(v, (dict, list)): walk(v)
            elif isinstance(obj, list):
                for v in obj: walk(v)
        walk(data)
        return found

    from datetime import datetime, timezone, timedelta
    def published_date(text):
        t=zz_norm(text or "")
        now=datetime.now(timezone.utc)
        m=re.search(r"(\d+)\s+(second|seconds|minute|minutes|hour|hours|day|days|week|weeks|month|months|year|years|segundo|segundos|minuto|minutos|hora|horas|dia|dias|semana|semanas|mes|meses|ano|anos)",t)
        if m:
            n=int(m.group(1)); unit=m.group(2)
            days=n/24 if ("hour" in unit or "hora" in unit) else n/1440 if ("minute" in unit or "minuto" in unit) else n/86400 if ("second" in unit or "segundo" in unit) else n if ("day" in unit or "dia" in unit) else n*7 if ("week" in unit or "semana" in unit) else n*30 if ("month" in unit or "mes" in unit) else n*365
            return now-timedelta(days=days)
        for fmt in ("%b %d, %Y","%d %b %Y","%b %d %Y"):
            try:return datetime.strptime(text.strip(),fmt).replace(tzinfo=timezone.utc)
            except Exception:pass
        return None

    previous = safe_existing("match-videos.json") or {}
    previous_by_match = {str(x.get("match_id")): x for x in previous.get("videos", []) if x.get("match_id") and x.get("video_id")}
    videos = []
    for f in finished:
        home = clean((f.get("home") or {}).get("name"))
        away = clean((f.get("away") or {}).get("name"))
        hg, ag = f.get("goals", {}).get("home"), f.get("goals", {}).get("away")
        if not home or not away or hg is None or ag is None:
            continue

        is_sporting_home = norm(home) == norm("Sporting CP")
        queries = []
        if is_sporting_home:
            queries = [
                f"Sporting CP {hg}-{ag} {away} resumo Sporting",
                f"Sporting {hg}-{ag} {away} resumo",
                f"VSPORTS Sporting CP {hg}-{ag} {away} resumo",
            ]
        else:
            queries = [
                f"VSPORTS {home} {hg}-{ag} Sporting CP resumo",
                f"{home} {hg}-{ag} Sporting CP resumo",
                f"Sporting CP {hg}-{ag} {away} resumo",
            ]

        # Preserve an explicitly configured official VSPORTS player. YouTube may
        # be searchable, but rights holders can block YouTube embeds; a direct
        # VSPORTS player is therefore authoritative when already configured.
        previous_match = previous_by_match.get(str(f.get("id")))
        if previous_match and previous_match.get("provider") == "vsports" and previous_match.get("embed"):
            previous_match = dict(previous_match)
            previous_match["embed_allowed"] = False
            videos.append(previous_match)
            continue

        candidates = []
        for q in queries:
            candidates.extend(search_videos(q))
        # The official Sporting channel uploads (data/youtube.json) are also
        # eligible candidates, so a summary is found even if search misses it.
        for item in (safe_existing("youtube.json") or {}).get("items", []) or []:
            if item.get("id") and item.get("title"):
                candidates.append({"id": item["id"], "title": item["title"], "owner": "Sporting Clube de Portugal",
                                   "thumbnail": item.get("thumbnail", ""), "published_text": item.get("published_text") or item.get("published", "")})

        home_n, away_n = norm(home), norm(away)
        def score_candidate(v):
            title_n = norm(v.get("title"))
            owner_n = norm(v.get("owner"))
            # Only official sources are eligible for match summaries.
            # Home matches: Sporting CP is the preferred source.
            # Away matches: VSPORTS - Liga Portugal is preferred, with Sporting CP
            # as an official fallback when VSPORTS has no suitable summary.
            is_sporting_source = "sportingclubedeportugal" in owner_n or owner_n == "sportingcp"
            is_vsports_source = "vsports" in owner_n
            if is_sporting_home:
                if not is_sporting_source:
                    return (-1, -1, -1, -1, -1, -1)
            else:
                if not (is_vsports_source or is_sporting_source):
                    return (-1, -1, -1, -1, -1, -1)
            opp_n = away_n if is_sporting_home else home_n
            opp_tokens = [norm(w) for w in re.split(r"\s+", zz_norm(away if is_sporting_home else home)) if len(norm(w)) >= 4 and norm(w) not in {"sporting", "clube", "club", "futebol"}]
            opp_hit = int(opp_n in title_n or any(t in title_n for t in opp_tokens))
            team_hits = int(home_n in title_n) + int(away_n in title_n) + opp_hit
            score_hit = int(f"{hg}{ag}" in title_n or f"{hg} - {ag}" in title_n)
            sporting = int(is_sporting_source)
            vsports = int(is_vsports_source)
            summary = int("resumo" in title_n or "highlights" in title_n)
            # Never accept gaming/simulation content even if the title contains the
            # exact teams and score.
            forbidden = any(x in title_n for x in ("simulacao", "simulação", "efootball", "pes 21", "pes2021", "gaming")) or _not_first_team_video(v.get("title"))
            if forbidden:
                return (-1, -1, -1, -1, -1, -1)
            match_dt=None
            try: match_dt=datetime.fromtimestamp(float(f.get("date") or 0),tz=timezone.utc)
            except Exception: pass
            pub_dt=published_date(v.get("published_text"))
            if match_dt and pub_dt:
                delta=abs((pub_dt-match_dt).total_seconds())/86400
                pt=zz_norm(v.get("published_text") or "")
                tol=31 if re.search(r"month|mes|meses",pt) else 7 if re.search(r"week|semana",pt) else 1
                freshness=int(delta<=21+tol)
                proximity=max(0,21-delta)
            else:
                freshness=0; proximity=0
            source_priority = sporting * 3 if is_sporting_home else vsports * 3
            # The opponent must be named in the title; the score alone is not
            # enough (e.g. two different 0-2 wins in the same week).
            if not opp_hit:
                return (-1, -1, -1, -1, -1, -1)
            return (freshness, source_priority, opp_hit + score_hit, score_hit, summary, proximity)

        best = None
        for v in candidates:
            if score_candidate(v)[0] and score_candidate(v)[2] >= 1 and score_candidate(v)[4]:
                if best is None or score_candidate(v) > score_candidate(best):
                    best = v

        if best:
            videos.append({
                "match_id": f.get("id"),
                "sofascore_id": detail_by_id.get(str(f.get("id")), {}).get("sofascore_id"),
                "video_id": best["id"],
                "title": best["title"],
                "channel": best["owner"],
                "url": f"https://www.youtube.com/watch?v={best['id']}",
                "embed": f"https://www.youtube.com/embed/{best['id']}",
                "thumbnail": best.get("thumbnail") or f"https://i.ytimg.com/vi/{best['id']}/hqdefault.jpg",
                "embed_allowed": True,  # the app falls back to YouTube if the embed is blocked
                "preferred_for_home": bool(is_sporting_home and "sporting" in norm(best.get("owner"))),
                "published_text": best.get("published_text","")
            })
        elif str(f.get("id")) in previous_by_match and not _not_first_team_video(previous_by_match[str(f.get("id"))].get("title")):
            # Never erase a previously valid official summary just because YouTube search
            # temporarily returned no candidates or changed its published-time label.
            kept = dict(previous_by_match[str(f.get("id"))])
            if kept.get("provider") != "vsports" and kept.get("video_id"):
                kept["embed_allowed"] = True
            videos.append(kept)

    write_json("match-videos.json", {
        "videos": videos,
        "source": "YouTube · Sporting CP / VSPORTS Liga Portugal",
        "scope": "Finished Sporting CP matches",
        "policy": "Sporting CP channel preferred for home matches; VSPORTS preferred for away matches; only summaries published within 21 days of the match are eligible."
    })
    print(f"YouTube match summaries: {len(videos)} videos written.")


def _repair_placeholder_news(items, limit=20):
    """Algumas notícias (sobretudo O Jogo) chegam só com o marcador do leitor
    ("URL Source: …"), sem imagem e com " - O Jogo" no título. Limpa esses campos
    e tenta recuperar imagem/descrição/texto pela cópia do Google Translate (em PT)."""
    import requests as _rq
    from urllib.parse import urlparse
    try:
        from bs4 import BeautifulSoup as _BS
    except Exception:
        _BS = None
    ph = re.compile(r"^\s*(URL Source:|Title:|Markdown Content:)", re.I)
    done = 0
    for item in items:
        for k in ("description", "article_text"):
            if ph.match(str(item.get(k) or "")):
                item.pop(k, None)
        t = str(item.get("title") or "")
        t2 = re.sub(r"\s+[-–—|]\s*(O Jogo|Record|A Bola|ABola|Sporting CP|sporting\.pt)\s*$", "", t).strip()
        if t2:
            item["title"] = t2
        url = str(item.get("url") or "")
        if done >= limit or _BS is None or "ojogo.pt" not in url or (item.get("image") and item.get("description")):
            continue
        done += 1
        try:
            pu = urlparse(url)
            host = pu.netloc
            if not host.endswith("translate.goog"):
                host = host.replace("-", "--").replace(".", "-") + ".translate.goog"
            tu = "https://" + host + pu.path + "?_x_tr_sl=auto&_x_tr_tl=pt&_x_tr_hl=pt"
            r = _rq.get(tu, timeout=25, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36", "Accept-Language": "pt-PT,pt;q=0.9"})
            if r.status_code != 200:
                continue
            soup = _BS(r.text, "html.parser")
            def meta(*names):
                for n in names:
                    m = soup.find("meta", attrs={"property": n}) or soup.find("meta", attrs={"name": n})
                    if m and m.get("content"):
                        return m["content"].strip()
                return ""
            img = meta("og:image", "twitter:image")
            if img and not item.get("image"):
                item["image"] = img
                item["image_source"] = "O Jogo (og:image)"
            desc = meta("og:description", "description")
            if desc and not ph.match(desc) and not item.get("description"):
                item["description"] = desc
            if not item.get("article_text"):
                art = soup.find("article") or soup
                paras = [p.get_text(" ", strip=True) for p in art.find_all("p")]
                paras = [x for x in paras if len(x) > 60 and not re.search(r"(cookies|subscrev|newsletter|publicidade)", x, re.I)]
                body = "\n\n".join(paras[:20])
                if len(body) >= 200:
                    item["article_text"] = body
                elif desc:
                    item["article_text"] = desc
        except Exception as e:
            print("[news] reparação O Jogo falhou:", url[:90], e)

def fetch_news():
    """Fetch the three requested Sporting news sources and build one
    chronological feed. No source is prioritised; publication time is the
    only ordering criterion.
    """
    import re
    from concurrent.futures import ThreadPoolExecutor, as_completed
    from urllib.parse import urljoin

    SOURCES = [
        # Record — futebol masculino, feminino e modalidades
        ("Record", "https://www.record.pt/futebol/futebol-nacional/liga-betclic/sporting"),
        ("Record", "https://www.record.pt/futebol/futebol-feminino"),
        ("Record", "https://www.record.pt/modalidades"),
        ("Record", "https://www.record.pt/"),
        # A Bola — Sporting masculino, feminino e futebol feminino geral
        ("A Bola", "https://www.abola.pt/futebol/sporting-448"),
        ("A Bola", "https://www.abola.pt/futebol/sporting-fem-26460"),
        ("A Bola", "https://www.abola.pt/futebol-feminino"),
        # O Jogo — futebol e modalidades
        ("O Jogo", "https://www.ojogo.pt/futebol"),
        ("O Jogo", "https://www.ojogo.pt/modalidades"),
        # Sporting.pt — fonte oficial: o novo site (2026) é lido à parte, a partir
        # do estado embutido na página (ver fetch_sporting_site_news).
    ]

    # Each listing gets its own allowance; the final feed is a single
    # chronological stream, so a busy football section cannot starve
    # women's football or the other sports.
    ARTICLE_LIMIT_PER_SOURCE = 40
    items = []
    seen = set()

    def source_for(url):
        u = str(url or "").lower()
        if "record.pt" in u:
            return "Record"
        if "abola.pt" in u:
            return "A Bola"
        if "sporting.pt" in u:
            return "Sporting.pt"
        if "ojogo.pt" in u:
            return "O Jogo"
        return ""

    # Strict Sporting-universe gate. Publisher sections are intentionally broad
    # (especially Record/O Jogo modalities), so source alone is never enough.
    sporting_names = set()
    try:
        squad_payload = safe_existing("squad.json") or {}
        for p in (squad_payload.get("squad") or squad_payload.get("players") or []):
            n = clean(p.get("name"))
            if n:
                sporting_names.add(zz_norm(n))
    except Exception:
        pass

    # Current 2026/27 women's first-team names, kept here because squad.json
    # is the men's-data feed.
    sporting_names.update(zz_norm(x) for x in [
        "Carol Alves","Julia Wozniak","Cassie Coster","Érica Cancelinha",
        "Georgia Eaton-Collins","Ágata Filipa","Ágata Pimenta","Emma Ramírez",
        "Mackenzie Cherry","Madalena Marau","Madalena Ferreira","Ashley Barron",
        "Tânia Rodrigues","Jeneva Gray","Jeneva Hernández-Gray","Joana Martins",
        "Ruby Grant","Neuza Besugo","Brenda Pérez","Beatriz Cameirão",
        "Cláudia Neto","Carla Armengol","Andreia Bravo","Miri O'Donnell",
        "Telma Encarnação","Carolina Santiago","Flor Bonsegundo",
        "Florencia Bonsegundo","Maísa Correia","Ana Dias","Micael Sequeira",
        "Hugo Xavier","Tiago Mateus","Miguel Aleixo","João Reis","Sérgio Silvestre"
    ])

    sporting_direct_terms = (
        "sporting", "sporting cp", "sporting clube de portugal",
        "sporting clube portugal", "alvalade", "academia cristiano ronaldo",
        "academia de alcochete", "alcochete", "leão", "leoes", "leões",
        "leoas", "leonino", "verde e branco", "verde-e-branco",
        "verde branco", "leões de alvalade",
        "rui borges", "frederico varandas", "hugo viana"
    )

    def sporting_relevance(item):
        source = str(item.get("source") or "")
        title = clean(item.get("title") or "")
        description = clean(item.get("description") or "")
        # Relevance must come from the headline/preview itself.
        # Do NOT use article_text here: publisher pages often append related
        # stories from Porto, Benfica, Seleção, etc., which can falsely make
        # an unrelated article look like a Sporting article.
        url = str(item.get("url") or "").lower()
        # Relevance is decided from the article's own editorial metadata.
        # NEVER use the canonical URL as positive evidence: publishers often
        # place a Sporting section path in every URL, which would admit
        # unrelated Porto/Benfica/Seleção stories.
        blob = zz_norm(" ".join((title, description)))

        if source == "Sporting.pt":
            corporate = (
                "institucional", "governacao", "governança", "assembleia geral",
                "relatorio e contas", "sporting clube de portugal - sad",
                "sporting sad", "comunicado empresarial"
            )
            return not any(x in blob for x in corporate)

        title_blob = zz_norm(title)

        # A rival-led headline that merely compares itself with Sporting is not
        # a Sporting story. This check MUST happen before the generic Sporting
        # keyword check, otherwise "FC Porto ... iguala Sporting" is admitted.
        rival_terms = (
            "fc porto", "porto", "benfica", "sc braga", "braga", "boavista",
            "vitoria sc", "vitoria de guimaraes", "vitoria guimaraes", "gil vicente", "moreirense",
            "famalicao", "rio ave", "torrense", "torreense"
        )
        rival_led = any(title_blob.startswith(x + " ") or title_blob.startswith(x + ":") for x in rival_terms)
        if rival_led and "sporting" in title_blob:
            return False

        # Palavras inteiras: "alcochete" não pode apanhar "Alcochetense",
        # nem "leao" apanhar "Leonardo".
        def has_term(text):
            return any(re.search(r"(?<![a-z0-9])" + re.escape(zz_norm(term)) + r"(?![a-z0-9])", text) for term in sporting_direct_terms)

        # 1) O Sporting no título é prova suficiente.
        if has_term(title_blob):
            return True

        # 2) Sem o Sporting no título, uma menção no lead só conta se o Sporting for
        #    o assunto: título sem outro clube, menção logo na 1.ª frase e não uma
        #    referência de passagem ("rival Sporting", "passou pelas escolas do Sporting").
        if not any(re.search(r"(?<![a-z0-9])" + re.escape(x) + r"(?![a-z0-9])", title_blob) for x in rival_terms):
            desc = zz_norm(description)
            first = re.split(r"(?<=[.!?])\s+", desc, maxsplit=1)[0] if desc else ""
            passing = re.search(r"rival sporting|escolas d[eo]s? sporting|escolas de sporting|formad[oa] n[oa] sporting|"
                                r"passou pel[oa]s?.{0,30}sporting|ex-sporting|antigo (jogador|atleta|treinador) do sporting|"
                                r"sporting e (o )?benfica|benfica e (o )?sporting|porto e (o )?sporting|sporting e (o )?porto", desc)
            if first and has_term(first) and not passing:
                return True

        # Player/staff names in the headline are strong Sporting evidence.
        if any(name and re.search(r"(?<![a-z0-9])" + re.escape(name) + r"(?![a-z0-9])", title_blob) for name in sporting_names if len(name) >= 6):
            return True

        sporting_section = bool(item.get("_sporting_context"))
        if sporting_section:
            # A publisher's Sporting section is useful discovery context, but it
            # is not proof that every card belongs to Sporting. Some publishers
            # inject rival/selection/general-sport articles into those listings.
            return False

        return False

    def is_article(source, href, title):
        h = str(href or "").lower()
        t = str(title or "").lower()
        if source == "Record":
            # Record uses different sections for men's football, women's football
            # and modalities. Accept article URLs from all of them; relevance is
            # constrained by the Sporting-specific listings and RSS queries below.
            return (
                "/detalhe/" in h
                and (
                    "/futebol/" in h
                    or "/modalidades/" in h
                    or "/sporting/" in h
                )
            )
        if source == "A Bola":
            return "/noticias/" in h
        if source == "Sporting.pt":
            return "/noticias/" in h and h.rstrip("/") != "https://www.sporting.pt/pt/noticias"
        if source == "O Jogo":
            return "/artigo/" in h or "/noticias/" in h
        if source == "Zerozero":
            return "/noticias/" in h
        return False

    def add(item):
        url = str(item.get("url") or "").strip()
        title = clean(item.get("title") or "")
        source = source_for(url) or item.get("source") or ""
        if not url or not title or len(title) < 18 or source not in {"Record","A Bola","O Jogo","Zerozero","Sporting.pt"}:
            return
        key = re.sub(r"[?#].*$", "", url.rstrip("/")).lower()
        if key in seen:
            for old in items:
                oldkey = re.sub(r"[?#].*$", "", str(old.get("url") or "").rstrip("/")).lower()
                if oldkey == key:
                    for field in ("image","image_source","description","published"):
                        if item.get(field) and not old.get(field):
                            old[field] = item[field]
                    # Prefer a precise timestamp over a date-only value.
                    if item.get("published") and old.get("published"):
                        old_value = str(old["published"])
                        new_value = str(item["published"])
                        if ("T" in new_value or ":" in new_value) and "T" not in old_value:
                            old["published"] = item["published"]
                    break
            return
        seen.add(key)
        item["url"] = url
        item["title"] = re.sub(r"\s*[-–—]\s*(?:record|a bola|abola\.pt|sporting\.pt)\s*$", "", title, flags=re.I).strip()[:180]
        item["source"] = source
        item["_sporting_context"] = bool(item.get("_sporting_context"))
        if item.get("description"):
            item["description"] = clean(BeautifulSoup(str(item["description"]), "html.parser").get_text(" ", strip=True))[:300]
        items.append(item)

    def extract_card_image(a, base_url):
        parent = a
        for _ in range(8):
            if parent is None:
                break
            # Prefer lazy-loaded/full-size attributes, then srcset.
            for img in parent.find_all("img"):
                candidates = [
                    img.get("data-src"),
                    img.get("data-lazy-src"),
                    img.get("data-original"),
                    img.get("data-image"),
                    img.get("data-fallback-src"),
                    img.get("data-bg"),
                    img.get("data-background-image"),
                    img.get("src"),
                ]
                # Zerozero may keep the lead photo in CSS/background attributes
                # instead of a normal <img>, especially on the news listing.
                style = str(img.get("style") or "")
                m_bg = re.search(r"background-image\s*:\s*url\(['\"]?([^'\")]+)", style, re.I)
                if m_bg:
                    candidates.insert(0, m_bg.group(1))
                srcset = img.get("data-srcset") or img.get("srcset")
                if srcset:
                    # Use the last candidate, normally the largest rendition.
                    parts = [p.strip().split(" ")[0] for p in str(srcset).split(",") if p.strip()]
                    candidates = parts[::-1] + candidates
                for src in candidates:
                    if src and not str(src).startswith("data:"):
                        s = str(src).strip()
                        if not re.search(r"(favicon|logo|sprite|avatar|placeholder|1x1)", s, re.I):
                            return urljoin(base_url, s)
            # Some cards put the image on <source>.
            for source_node in parent.find_all("source"):
                srcset = source_node.get("data-srcset") or source_node.get("srcset")
                if srcset:
                    parts = [p.strip().split(" ")[0] for p in str(srcset).split(",") if p.strip()]
                    if parts:
                        s = parts[-1]
                        if not re.search(r"(logo|sprite|avatar|placeholder|1x1)", s, re.I):
                            return urljoin(base_url, s)
            parent = parent.parent
        return None

    def extract_card_preview(a):
        for attr in ("data-description","data-summary","data-excerpt","aria-label","title"):
            value = clean(a.get(attr) or "")
            if len(value) > 30:
                return value[:300]
        parent = a
        for _ in range(5):
            if parent is None:
                break
            text = clean(parent.get_text(" ", strip=True))
            if len(text) > 60:
                # Remove the title from the card text where possible.
                return text[:300]
            parent = parent.parent
        return ""

    def scrape_listing(source, url):
        results = []
        sporting_listing = (
            (source == "A Bola" and "/futebol/sporting-" in url)
            or (source == "Record" and "/sporting" in url)
            or (source == "Zerozero" and ("/equipa/sporting/noticias" in url or "agrupamento=91" in url))
            or (source == "Sporting.pt" and "/pt/noticias" in url)
        )
        # Try the publisher directly, Jina, then Google Translate's cached/proxied HTML.
        candidates = [url, "https://r.jina.ai/" + url]
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            host = parsed.netloc.replace(".", "-")
            translate_url = "https://" + host + ".translate.goog" + parsed.path
            if parsed.query:
                translate_url += "?" + parsed.query + "&_x_tr_sl=auto&_x_tr_tl=en&_x_tr_hl=en"
            else:
                translate_url += "?_x_tr_sl=auto&_x_tr_tl=en&_x_tr_hl=en"
            candidates.append(translate_url)
        except Exception:
            pass
        for candidate in candidates:
            try:
                rr = session.get(candidate, timeout=25, headers={"User-Agent": USER_AGENT})
                rr.raise_for_status()
                candidate_html = rr.text
                soup = BeautifulSoup(candidate_html, "html.parser")
                local_seen = set()
                for a in soup.select("a[href]"):
                    href = urljoin(url, a.get("href") or "")
                    title = clean(a.get_text(" ", strip=True))
                    parent = a
                    heading_title = ""
                    for _ in range(6):
                        if parent is None:
                            break
                        hnode = parent.find(["h1","h2","h3","h4","h5"])
                        if hnode:
                            candidate_title = clean(hnode.get_text(" ", strip=True))
                            if len(candidate_title) >= 18:
                                heading_title = candidate_title
                                break
                        parent = parent.parent
                    if heading_title:
                        title = heading_title
                    title = re.sub(r"\s+(?:há|ontem|hoje|\d+\s*(?:minutos?|horas?|dias?))\s*$", "", title, flags=re.I).strip()
                    if href in local_seen or not is_article(source, href, title):
                        continue
                    local_seen.add(href)
                    image = extract_card_image(a, url)
                    preview = extract_card_preview(a)

                    # Zerozero cards can render the lead photo on a wrapper
                    # rather than inside the <a>. Inspect the closest article/card
                    # container as a second pass.
                    if source == "Zerozero" and not image:
                        card = a
                        for _ in range(5):
                            if card is None:
                                break
                            image = extract_card_image(card, url)
                            if image:
                                break
                            card = card.parent

                    # Zerozero's listing snippet is the most reliable description
                    # when the article endpoint itself returns 403.
                    if source == "Zerozero" and len(preview) < 40:
                        card = a
                        for _ in range(5):
                            if card is None:
                                break
                            for selector in ("p","div[class*='description']","div[class*='summary']","div[class*='excerpt']"):
                                node = card.select_one(selector) if hasattr(card, "select_one") else None
                                txt = clean(node.get_text(" ", strip=True)) if node else ""
                                if len(txt) >= 40 and txt.lower() != title.lower():
                                    preview = txt[:300]
                                    break
                            if len(preview) >= 40:
                                break
                            card = card.parent

                    add({
                        "title": title,
                        "url": href,
                        "source": source,
                        "_sporting_context": sporting_listing,
                        **({"image": image, "image_source": source + " listing"} if image else {}),
                        **({"description": preview} if preview else {}),
                    })
                    if len(results) < ARTICLE_LIMIT_PER_SOURCE:
                        results.append(href)
                    if len(results) >= ARTICLE_LIMIT_PER_SOURCE:
                        break
                if results:
                    return results
            except Exception as ex:
                print("News listing warning:", source, candidate, ex)
        return results

    # One mirror index per refresh run. Do NOT hit the same Zerozero mirror
    # homepage once per article: that would turn 40 articles into hundreds of
    # requests and make the scheduled job unnecessarily slow.
    zerozero_mirror_index = None

    def build_zerozero_mirror_index():
        nonlocal zerozero_mirror_index
        if zerozero_mirror_index is not None:
            return zerozero_mirror_index
        index = {}
        pages = [
            "https://zerozero.dk/",
            "https://zerozero.africa/",
            "https://zerozero.football/",
            "https://zerozero.gr/",
            "https://zerozero.dk/noticias",
            "https://zerozero.africa/noticias",
        ]
        for page in pages:
            try:
                mr = session.get(page, timeout=15, headers={"User-Agent": USER_AGENT})
                if not mr.ok:
                    continue
                ms = BeautifulSoup(mr.text, "html.parser")
                for a in ms.find_all("a", href=True):
                    txt = clean(a.get_text(" ", strip=True))
                    href = urljoin(page, a.get("href"))
                    if not txt or "/noticias/" not in href.lower():
                        continue
                    key = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", txt.lower()).strip()
                    if len(key) >= 20:
                        index.setdefault(key, href)
            except Exception as ex:
                print("Zerozero mirror index warning:", page, ex)
        zerozero_mirror_index = index
        print(f"Zerozero mirror index: {len(index)} article links.")
        return index

    def article_metadata(item):
        url = item.get("url")
        if not url:
            return item

        # Recompute article availability on every run. Do not carry a previous
        # Premium classification or article body into a fresh scrape: Record has
        # both Premium and free articles under the same listing/feed.
        item.pop("premium", None)
        candidates = [url]

        # Zerozero's regional mirrors expose the same publisher content but can
        # use a different canonical article path than zerozero.pt. Resolve the
        # real mirror URL by matching the article title instead of guessing the
        # path. This is the primary Zerozero extraction route.
        if item.get("source") == "Zerozero":
            try:
                title_key = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", clean(item.get("title") or "").lower()).strip()
                mirror_index = build_zerozero_mirror_index()
                mirror_href = mirror_index.get(title_key)
                if mirror_href and mirror_href not in candidates:
                    candidates.insert(0, mirror_href)
                    print("Zerozero mirror article resolved:", mirror_href)
            except Exception as ex:
                print("Zerozero mirror resolution warning:", url, ex)
        # Dedicated server-side Zerozero proxy. The public site blocks GitHub
        # Actions directly; the proxy fetches the same HTML from a separate
        # egress and returns it to this existing parser.
        zerozero_proxy = os.getenv("ZEROZERO_PROXY_URL", "").strip().rstrip("/") or "https://lions-den-zerozero-proxy.lionsdenscp.workers.dev"
        if item.get("source") == "Zerozero" and zerozero_proxy:
            try:
                from urllib.parse import quote
                candidates.insert(0, zerozero_proxy + "/?url=" + quote(url, safe=""))
            except Exception:
                pass
        # Zerozero blocks GitHub Actions on the primary .pt host. The same
        # publisher content is served through regional Zerozero domains; try
        # those canonical mirrors directly before any proxy. This avoids
        # dependence on rate-limited third-party proxies.
        if item.get("source") == "Zerozero":
            try:
                from urllib.parse import urlparse
                parsed_zz = urlparse(url)
                for mirror_host in (
                    "www.zerozero.dk",
                    "www.zerozero.football",
                    "www.zerozero.africa",
                    "www.zerozero.gr",
                ):
                    mirror = parsed_zz._replace(netloc=mirror_host).geturl()
                    if mirror not in candidates:
                        candidates.append(mirror)
            except Exception:
                pass

        # Record exposes an AMP version with the article body rendered directly
        # in the HTML. Prefer it for extraction, while keeping the canonical URL
        # as the source shown to users.
        if item.get("source") == "Record":
            try:
                from urllib.parse import urlparse
                parsed_record = urlparse(url)
                marker = "/detalhe/"
                if marker in parsed_record.path:
                    slug = parsed_record.path.split(marker, 1)[1].strip("/")
                    amp_path = "/".join(parsed_record.path.split(marker, 1)[0].rstrip("/").split("/") + ["amp", slug])
                    candidates.append(parsed_record._replace(path=amp_path, query="", fragment="").geturl())
            except Exception:
                pass
        # Jina fallback against Zerozero regional mirrors as well. The main
        # .pt host is frequently challenged from CI, while the mirrors can
        # expose the same article to Jina.
        if item.get("source") == "Zerozero":
            try:
                from urllib.parse import urlparse
                parsed_jina = urlparse(url)
                for mirror_host in (
                    "www.zerozero.dk",
                    "www.zerozero.football",
                    "www.zerozero.africa",
                    "www.zerozero.gr",
                ):
                    mirror = parsed_jina._replace(netloc=mirror_host).geturl()
                    candidates.append("https://r.jina.ai/" + mirror)
                    candidates.append("https://r.jina.ai/" + mirror.replace("https://", "http://", 1))
            except Exception:
                pass
        candidates.append("https://r.jina.ai/" + url)
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            host = parsed.netloc.replace(".", "-")
            translate_url = "https://" + host + ".translate.goog" + parsed.path
            if parsed.query:
                translate_url += "?" + parsed.query + "&_x_tr_sl=auto&_x_tr_tl=en&_x_tr_hl=en"
            else:
                translate_url += "?_x_tr_sl=auto&_x_tr_tl=en&_x_tr_hl=en"
            candidates.append(translate_url)
        except Exception:
            pass

        # Zerozero frequently exposes the article to search engines but blocks
        # GitHub Actions with 403. For Sporting stories, the official club site
        # often publishes the same press-conference/interview text. Discover that
        # canonical page through Google News and use it only as a text fallback;
        # the item's displayed source and URL remain Zerozero.
        if item.get("source") == "Zerozero" and not item.get("article_text"):
            try:
                from urllib.parse import quote
                import asyncio
                from googlenewsdecoder import gnews_decoder_async
                zz_title = clean(re.sub(r"\s*[-–—]\s*zerozero\.pt\s*$", "", str(item.get("title") or ""), flags=re.I))
                if zz_title:
                    rss_url = (
                        "https://news.google.com/rss/search?q="
                        + quote(f'site:sporting.pt/pt/noticias "{zz_title[:180]}"')
                        + "&hl=pt-PT&gl=PT&ceid=PT:pt"
                    )
                    rr_sporting = session.get(rss_url, timeout=15, headers={"User-Agent": USER_AGENT})
                    rr_sporting.raise_for_status()
                    xml_sporting = BeautifulSoup(rr_sporting.text, "xml")
                    google_links = [
                        n.find("link").get_text(" ", strip=True)
                        for n in xml_sporting.find_all("item")[:10]
                        if n.find("link")
                    ]
                    if google_links:
                        decoded = asyncio.run(gnews_decoder_async(
                            google_links, interval=0.12, timeout=10.0, concurrency=5
                        ))
                        if isinstance(decoded, dict):
                            decoded = [decoded]
                        for result in decoded:
                            if isinstance(result, dict) and result.get("success") and result.get("decoded_url"):
                                official_url = result["decoded_url"]
                                if "sporting.pt" in official_url.lower() and "/noticias/" in official_url:
                                    candidates.append(official_url)
                                    break
            except Exception as ex:
                print("Zerozero official text fallback warning:", url, ex)

        record_premium = False
        for candidate in candidates:
            try:
                rr = session.get(candidate, timeout=18, headers={"User-Agent": USER_AGENT})
                rr.raise_for_status()
                candidate_html = rr.text
                if item.get("source") == "Zerozero" and candidate.startswith(zerozero_proxy + "/?"):
                    try:
                        payload = rr.json()
                    except Exception as ex:
                        raise RuntimeError("Zerozero proxy returned non-JSON response") from ex
                    if not payload.get("ok"):
                        raise RuntimeError("Zerozero proxy returned no usable article")
                    # The proxy now extracts the readable body itself. Prefer that
                    # directly instead of trying to parse the proxy's JSON wrapper
                    # as if it were the original Zerozero page.
                    proxy_text = clean(payload.get("article_text") or "")
                    if len(proxy_text) >= 300:
                        item["article_text"] = proxy_text[:30000]
                    proxy_html = payload.get("html") or ""
                    if not proxy_html and not item.get("article_text"):
                        raise RuntimeError("Zerozero proxy returned no article body")
                    candidate_html = proxy_html
                soup = BeautifulSoup(candidate_html, "html.parser")

                # Record Premium: the public page exposes the lead but not the
                # subscriber-only body. Keep this flag so the PWA never presents
                # a lead as if it were the full article.
                # Only inspect the article/main content for Premium markers.
                # The Record site has a global "Premium" navigation item on every
                # page, so scanning the whole document creates false positives.
                article_scope = soup.find("article") or soup.find("main") or soup
                article_text_for_flags = clean(article_scope.get_text(" ", strip=True))

                # Record's generic "Funcionalidade exclusiva..." heading is
                # present in templates even when an article is not Premium.
                # The reliable article-level marker is the Premium logo/label
                # ("Logo Record premium" / "Este conteúdo é exclusivo...").
                premium_marker = None
                if item.get("source") == "Record":
                    premium_marker = (
                        soup.find(
                            "img",
                            alt=re.compile(r"Logo Record premium|Este conteúdo é exclusivo para assinantes Record Premium", re.I),
                        )
                        or soup.find(
                            string=re.compile(
                                r"Logo Record premium\\s+Este conteúdo é exclusivo para assinantes Record Premium",
                                re.I,
                            ),
                        )
                    )

                candidate_premium = bool(premium_marker) and item.get("source") == "Record"
                record_premium = record_premium or candidate_premium
                if record_premium:
                    item["premium"] = True

                def meta(*pairs):
                    for attrs in pairs:
                        n = soup.find("meta", attrs=attrs)
                        if n and n.get("content"):
                            return clean(n.get("content"))
                    return ""

                # Extract the readable article body for the in-app reader.
                # Prefer structured articleBody, then publisher-specific containers,
                # then a conservative generic <article> fallback.
                def extract_article_text(soup_obj):
                    def normalize_nodes(container):
                        if not container:
                            return ""
                        for bad in container.select("script,style,noscript,nav,header,footer,aside,form,figure,figcaption,.share,.social,.related,.comments,.comment,.advert,.ads,.ad,.newsletter"):
                            bad.decompose()
                        chunks = []
                        for node in container.find_all(["p","h2","h3","blockquote","li"]):
                            txt = clean(node.get_text(" ", strip=True))
                            if len(txt) >= 25:
                                chunks.append(txt)
                        if not chunks:
                            txt = clean(container.get_text(" ", strip=True))
                            return txt if len(txt) >= 180 else ""
                        out = []
                        seen_chunks = set()
                        for txt in chunks:
                            key = re.sub(r"\\s+"," ",txt).strip().lower()
                            if key not in seen_chunks:
                                seen_chunks.add(key)
                                out.append(txt)
                        return "\n\n".join(out)

                    # Record AMP has a very clean, linear article structure.
                    # Use the paragraphs following the H1 before falling back to
                    # generic publisher selectors.
                    if item.get("source") == "Record":
                        h1 = soup_obj.find("h1")
                        if h1:
                            parts = []
                            for node in h1.find_all_next(["p","h2","h3"]):
                                txt = clean(node.get_text(" ", strip=True))
                                low = txt.lower()
                                if low in {"relacionadas","publicidade","partilhar"} or low.startswith("por "):
                                    break
                                if len(txt) >= 25:
                                    parts.append(txt)
                                if len(parts) >= 20:
                                    break
                            candidate_body = "\n\n".join(parts)
                            if len(candidate_body) >= 300:
                                return candidate_body

                    # Some publishers (including Record) serialize the article body
                    # inside application state instead of exposing it as normal HTML.
                    for script in soup_obj.find_all("script"):
                        raw_text = script.string or script.get_text() or ""
                        if len(raw_text) < 300 or "articleBody" not in raw_text:
                            continue
                        for match in re.finditer(r'"articleBody"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"', raw_text):
                            try:
                                candidate = json.loads('"'+match.group(1)+'"')
                            except Exception:
                                continue
                            candidate = clean(candidate).replace("\r","").strip()
                            if len(candidate) >= 300:
                                return candidate

                    # JSON-LD articleBody is the cleanest source when publishers expose it.
                    for script in soup_obj.find_all("script", attrs={"type":"application/ld+json"}):
                        try:
                            raw = json.loads(script.string or script.get_text())
                            objs = raw if isinstance(raw,list) else [raw]
                            stack = list(objs)
                            while stack:
                                obj = stack.pop(0)
                                if isinstance(obj, list):
                                    stack.extend(obj)
                                elif isinstance(obj, dict):
                                    if isinstance(obj.get("articleBody"), str) and len(obj["articleBody"].strip()) >= 180:
                                        return clean(obj["articleBody"]).replace("\r","")
                                    for value in obj.values():
                                        if isinstance(value,(dict,list)):
                                            stack.append(value)
                        except Exception:
                            pass

                    selectors = [
                        # Record
                        '[data-testid*="article"]','[class*="articleBody"]','[class*="article-body"]',
                        '[class*="article-content"]','[class*="article__body"]',
                        '[class*="story-body"]','[class*="story-content"]',
                        '[class*="articleBody"] p','[class*="article-body"] p',
                        '[class*="article-content"] p','[class*="article__body"] p',
                        '[class*="story-body"] p','[class*="story-content"] p',
                        '[data-testid*="article"] p','[data-testid*="article-body"] p',
                        # A Bola
                        '[class*="articleDetail"]','[class*="article-detail"]',
                        '[class*="news-body"]','[class*="news-content"]',
                        '[class*="content-body"]','[class*="articleText"]',
                        # Common CMS conventions
                        '[itemprop="articleBody"]',
                        'article .article-body','article .article-content','article .article__body',
                        '.article-body','.article-content','.article__body',
                        '.article-detail-body','.news-detail-body',
                        '.field--name-body',
                        'main article','article'
                    ]
                    for selector in selectors:
                        node = soup_obj.select_one(selector)
                        text_body = normalize_nodes(node)
                        if len(text_body) >= 300:
                            return text_body

                    # Last structured fallback: collect paragraphs from main while
                    # rejecting navigation/UI fragments and very short snippets.
                    main = soup_obj.find("main")
                    if main:
                        text_body = normalize_nodes(main)
                        if len(text_body) >= 500:
                            return text_body
                    return ""

                article_text = extract_article_text(soup)

                # Record appends a "related stories" module directly after the
                # editorial body on some article templates. Because those links
                # are rendered as normal headings/paragraphs, the generic
                # extractor above can mistake them for article content.
                # The related block starts with the current article title itself,
                # which gives us a stable article-specific boundary. Cut there
                # rather than maintaining a brittle list of related headlines.
                if item.get("source") == "Record" and article_text:
                    record_title = clean(item.get("title") or "")
                    if record_title:
                        # The Record related-story block repeats the current
                        # headline verbatim. Prefer a literal boundary over a
                        # structural selector because Record changes its markup
                        # between article templates.
                        marker = "\n" + record_title + "\n"
                        lower_text = article_text.lower()
                        lower_marker = marker.lower()
                        marker_pos = lower_text.find(lower_marker, 180)
                        if marker_pos >= 0:
                            article_text = article_text[:marker_pos].strip()
                        else:
                            # Also handle CRLF/extra whitespace around the repeated
                            # headline without touching legitimate earlier text.
                            match = re.search(
                                rf"\n[ \\t]*{re.escape(record_title)}[ \\t]*(?=\n|$)",
                                article_text[180:],
                                flags=re.I,
                            )
                            if match:
                                cut_at = 180 + match.start()
                                article_text = article_text[:cut_at].strip()

                # A BOLA: the generic article container also includes the
                # publisher's app-promo block and a trailing "related stories"
                # list. Keep only the editorial body.
                if source == "A Bola" and article_text:
                    # A BOLA may arrive with literal escaped newlines. Normalize them before filtering.
                    article_text = article_text.replace("\n", "\n").replace("\r", "\r")
                    article_text = re.sub(
                        r"(?is)^\s*VIVES\s+O\s+DESPORTO\s+COMO\s+NÓS\?\s*"
                        r"(?:Notícias,\s*golos\s+e\s+análises\s*-\s*apenas\s+na\s+aplicação\s+oficial\s+A\s+BOLA\.\s*)?",
                        "",
                        article_text,
                    ).strip()

                    # Related stories in A BOLA are rendered as lines such as
                    # "// Seleção // 01.10.2026 ..." after the real article.
                    # Stop at the first such dated related-story marker.
                    article_text = re.split(
                        r"\n\s*//[^\n]*\b\d{2}\.\d{2}\.\d{4}\b",
                        article_text,
                        maxsplit=1,
                    )[0].strip()

                if len(article_text) >= 300 and not record_premium:
                    item["article_text"] = article_text[:30000]

                image = meta(
                    {"property":"og:image"},
                    {"property":"og:image:url"},
                    {"name":"twitter:image"},
                    {"name":"twitter:image:src"},
                )
                if not image:
                    # Publishers such as O Jogo/Zerozero may expose the lead
                    # image through image_src or preload instead of og:image.
                    link_image = soup.find("link", attrs={"rel": re.compile(r"image_src", re.I)})
                    if link_image and link_image.get("href"):
                        image = link_image.get("href")
                if not image:
                    preload = soup.find("link", attrs={"rel": "preload", "as": "image"})
                    if preload and preload.get("href"):
                        image = preload.get("href")
                if image and not re.search(r"(favicon|logo|sprite|avatar|placeholder|1x1)", image, re.I):
                    item["image"] = urljoin(url, image)
                    item["image_source"] = item.get("image_source") or (item["source"] + " article")

                desc = meta({"property":"og:description"}, {"name":"description"})
                if desc and len(desc) > 20:
                    item["description"] = desc[:300]

                published = meta(
                    {"property":"article:published_time"},
                    {"property":"og:published_time"},
                    {"name":"publishdate"},
                    {"name":"date"},
                )
                time_node = soup.find("time", attrs={"datetime": True})
                if time_node and time_node.get("datetime"):
                    published = time_node.get("datetime")
                if published:
                    item["published"] = published

                # JSON-LD is more reliable on both Record and A Bola.
                for script in soup.find_all("script", attrs={"type":"application/ld+json"}):
                    try:
                        raw = json.loads(script.string or script.get_text())
                        objs = raw if isinstance(raw, list) else [raw]
                        for obj in objs:
                            if not isinstance(obj, dict):
                                continue
                            if obj.get("datePublished") or obj.get("dateCreated"):
                                item["published"] = obj.get("datePublished") or obj.get("dateCreated")
                            if not item.get("image"):
                                val = obj.get("image")
                                if isinstance(val, str):
                                    item["image"] = urljoin(url, val)
                                    item["image_source"] = item["source"] + " JSON-LD"
                                elif isinstance(val, dict) and val.get("url"):
                                    item["image"] = urljoin(url, val["url"])
                                    item["image_source"] = item["source"] + " JSON-LD"
                                elif isinstance(val, list) and val:
                                    item["image"] = urljoin(url, str(val[0]))
                                    item["image_source"] = item["source"] + " JSON-LD"
                    except Exception:
                        pass

                # Record's JSON-LD usually gives only YYYY-MM-DD while the
                # visible page places the exact publication time immediately
                # before the H1 (for example 18:20). Recover it AFTER JSON-LD
                # processing so the date-only value cannot overwrite it.
                if item.get("source") == "Record" and item.get("published"):
                    current_published = str(item.get("published") or "").strip()
                    if re.match(r"^\\d{4}-\\d{2}-\\d{2}$", current_published):
                        h1_for_time = soup.find("h1")
                        publication_time = ""
                        if h1_for_time:
                            # The time may be wrapped in arbitrary markup. First
                            # inspect nearby elements, then use the rendered text
                            # immediately before the H1. The LAST HH:MM before the
                            # title is the article publication time (e.g. 18:20),
                            # while match times such as 20:15 occur further away.
                            time_pattern = re.compile(r"^\\s*\\d{1,2}:\\d{2}\\s*$")
                            for previous_node in h1_for_time.find_all_previous(limit=80):
                                node_text = clean(previous_node.get_text(" ", strip=True))
                                if time_pattern.fullmatch(node_text):
                                    publication_time = node_text
                                    break
                            if not publication_time:
                                try:
                                    visible_text = soup.get_text("\\n", strip=True)
                                    article_title = clean(item.get("title") or "")
                                    title_pos = visible_text.lower().find(article_title.lower())
                                    if title_pos > 0:
                                        prefix = visible_text[max(0, title_pos - 600):title_pos]
                                        clock_times = re.findall(r"(?<!\\d)(\\d{1,2}:\\d{2})(?!\\d)", prefix)
                                        if clock_times:
                                            publication_time = clock_times[-1]
                                except Exception:
                                    pass
                            if not publication_time:
                                previous_time = h1_for_time.find_previous(
                                    string=time_pattern
                                )
                                if previous_time:
                                    publication_time = clean(str(previous_time))
                        if publication_time:
                            item["published"] = f"{current_published}T{publication_time}:00+01:00"

                if candidate.startswith("https://r.jina.ai/") and not item.get("article_text") and not record_premium:
                    # Jina Markdown fallback: retain readable paragraphs while
                    # removing navigation and image-only lines.
                    md_lines=[]
                    for line in rr.text.splitlines():
                        line=clean(re.sub(r"^#{1,6}\\s*","",line))
                        line=re.sub(r"^!\\[[^\\]]*\\]\\([^)]*\\)$","",line)
                        if len(line)>=40 and not re.match(r"^(menu|pesquisar|publicidade|partilhar|comentários?)$",line,re.I):
                            md_lines.append(line)
                    if len(md_lines)>=4:
                        item["article_text"]="\n\n".join(md_lines)[:30000]

                if candidate.startswith("https://r.jina.ai/"):
                    # Jina Markdown can expose the lead image even when the
                    # publisher blocks the Actions runner.
                    for m in re.finditer(r"!\[[^\]]*\]\((https?://[^)\s]+)", rr.text):
                        src = m.group(1)
                        if not re.search(r"(logo|favicon|sprite|avatar)", src, re.I):
                            item["image"] = src
                            item["image_source"] = item["source"] + " Jina"
                            break
                    if not item.get("description"):
                        lines = [clean(x) for x in rr.text.splitlines() if clean(x)]
                        for line in lines:
                            if len(line) > 50 and line.lower() != item.get("title","").lower():
                                item["description"] = line[:300]
                                break

                # An image alone is NOT enough: keep trying the remaining
                # candidates until we also obtain the readable article body.
                # This matters especially for Zerozero, where the lead image can
                # be recovered cross-source even when the publisher HTML does
                # not expose the article text.
                if item.get("article_text") or (record_premium and item.get("source") == "Record"):
                    return item
                if candidate.startswith("https://r.jina.ai/"):
                    # Last-resort image extraction from Jina markdown.
                    for m in re.finditer(r"!?\[[^\]]*\]\((https?://[^)\s]+)", rr.text):
                        src = m.group(1)
                        if not re.search(r"(logo|favicon|sprite|avatar|placeholder|1x1)", src, re.I):
                            item["image"] = src
                            item["image_source"] = item["source"] + " Jina"
                            break
                    # An image recovered from Jina is only metadata.
                    # Never stop a Zerozero scrape here: the next candidate may
                    # expose the article body through Translate or the official
                    # Sporting.pt fallback.
                    if item.get("image") and item.get("source") != "Zerozero":
                        return item
                # Keep useful metadata even if the publisher has blocked every
                # image endpoint; the listing/RSS image may still be available.
                if item.get("published") or item.get("description"):
                    continue
            except Exception as ex:
                print("News article warning:", item.get("source"), url, candidate, ex)
        return item

    # Discover from all three sources concurrently.
    with ThreadPoolExecutor(max_workers=3) as pool:
        futures = [pool.submit(scrape_listing, source, url) for source, url in SOURCES]
        for future in as_completed(futures):
            try:
                future.result()
            except Exception as ex:
                print("News discovery warning:", ex)

    # Zerozero official RSS feed.
    #
    # The website blocks GitHub Actions with 403, while the public RSS endpoint
    # remains available and is the authoritative discovery channel for new
    # Zerozero articles. Use it as the primary Zerozero transport and keep the
    # Google News queries below only as a secondary fallback.
    try:
        zz_rss_url = "https://www.zerozero.pt/rss.php"
        zz_raw = session.get(
            zz_rss_url,
            timeout=20,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "application/rss+xml,application/xml,text/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "pt-PT,pt;q=0.9",
            },
        )
        zz_raw.raise_for_status()
        zz_xml = BeautifulSoup(zz_raw.text, "xml")
        zz_pending = []
        for node in zz_xml.find_all("item")[:100]:
            title = clean(node.find("title").get_text(" ", strip=True) if node.find("title") else "")
            href = clean(node.find("link").get_text(" ", strip=True) if node.find("link") else "")
            if not href or not title or "zerozero.pt" not in href.lower():
                continue

            desc_node = node.find("description")
            raw_desc = desc_node.decode_contents() if desc_node else ""
            desc_soup = BeautifulSoup(raw_desc, "html.parser")
            desc = clean(desc_soup.get_text(" ", strip=True))
            desc = re.sub(r"\s*[-–—]\s*zerozero\.pt\s*$", "", desc, flags=re.I).strip()[:300]

            image = None
            for tag_name in ("media:content", "media:thumbnail", "enclosure"):
                media = node.find(tag_name)
                if media and (media.get("url") or media.get("href")):
                    image = media.get("url") or media.get("href")
                    break
            if not image:
                img = desc_soup.find("img")
                if img:
                    image = img.get("src") or img.get("data-src")

            pub_node = node.find("pubDate")
            published = clean(pub_node.get_text(" ", strip=True)) if pub_node else None

            zz_pending.append({
                "title": title,
                "url": href,
                "source": "Zerozero",
                "_sporting_context": False,
                "published": published,
                **({"description": desc} if desc else {}),
                **({"image": image, "image_source": "Zerozero RSS"} if image else {}),
            })

        for row in zz_pending:
            add(row)

        print(f"Zerozero official RSS: {len(zz_pending)} items discovered.")
    except Exception as ex:
        print("Zerozero official RSS warning:", ex)

    # RSS transport fallback for the two press sources. The final stored
    # URL/source remains Record or A Bola; Google News is only transport.
    try:
        from urllib.parse import quote
        rss_sources = [
            # Press: multiple Sporting contexts so female football and sports
            # are not lost behind the men's football feed.
            # Record — separate queries prevent men's football from starving the
            # women's game and the other Sporting modalities.
            ("site:record.pt/futebol/futebol-nacional/liga-betclic/sporting Sporting", "Record"),
            ("site:record.pt/futebol/futebol-feminino Sporting", "Record"),
            ("site:record.pt/modalidades Sporting", "Record"),
            ("site:record.pt/modalidades Sporting futsal", "Record"),
            ("site:record.pt/modalidades Sporting andebol", "Record"),
            ("site:record.pt/modalidades Sporting basquetebol", "Record"),
            ("site:record.pt/modalidades Sporting voleibol", "Record"),
            ("site:record.pt/modalidades Sporting atletismo", "Record"),
            # A Bola — dedicated Sporting pages plus the general news section.
            ("site:abola.pt/noticias/ Sporting", "A Bola"),
            ("site:abola.pt/futebol/sporting-fem-26460 Sporting", "A Bola"),
            ("site:abola.pt/futebol-feminino Sporting", "A Bola"),
            ("site:abola.pt/modalidades Sporting", "A Bola"),
            # O Jogo and Zerozero.
            ("site:ojogo.pt/futebol Sporting", "O Jogo"),
            ("site:ojogo.pt/modalidades Sporting", "O Jogo"),
            ("site:ojogo.pt/futebol/futebol-feminino Sporting", "O Jogo"),
            # Zerozero: use several short/fresh queries because the
            # broad Google News result can otherwise be dominated by Portugal
            # national-team stories and omit new Sporting items.
            ("site:zerozero.pt/noticias/ Sporting when:2d", "Zerozero"),
            ("site:zerozero.pt/noticias/ \"Sporting\" when:2d", "Zerozero"),
            ("site:zerozero.pt/noticias/ \"Sporting CP\" when:2d", "Zerozero"),
            ("site:zerozero.pt/noticias/ Sporting feminino when:2d", "Zerozero"),
            ("site:zerozero.pt/noticias/ Sporting futsal when:2d", "Zerozero"),
            ("site:zerozero.pt/noticias/ Sporting andebol when:2d", "Zerozero"),
            ("site:zerozero.pt/noticias/ Sporting basquetebol when:2d", "Zerozero"),
            # Official club.
            ("site:sporting.pt/pt/noticias Sporting", "Sporting.pt"),
            ("site:sporting.pt/pt/noticias/futebol/futebol-feminino Sporting", "Sporting.pt"),
            ("site:sporting.pt/pt/noticias/modalidades Sporting", "Sporting.pt"),
        ]
        rss_published_by_title = {}

        for query, source in rss_sources:
            rss_url = "https://news.google.com/rss/search?q=" + quote(query) + "&hl=pt-PT&gl=PT&ceid=PT:pt"
            raw = session.get(rss_url, timeout=18, headers={"User-Agent": USER_AGENT})
            raw.raise_for_status()
            xml = BeautifulSoup(raw.text, "xml")
            pending = []
            for node in xml.find_all("item")[:40]:
                title = clean(node.find("title").get_text(" ", strip=True) if node.find("title") else "")
                link = (node.find("link").get_text(" ", strip=True) if node.find("link") else "").strip()
                if not link or len(title) < 18:
                    continue
                desc_node = node.find("description")
                raw_desc = desc_node.decode_contents() if desc_node else ""
                ds = BeautifulSoup(raw_desc, "html.parser")
                desc = clean(ds.get_text(" ", strip=True))[:300]
                blob = (title + " " + desc).lower()
                # Google News is only transport. Keep articles that
                # are genuinely about Sporting CP / its teams / athletes.
                if not any(term in blob for term in (
                    "sporting", "alvalade", "rui borges", "leão", "leoes", "leões",
                    "leoas", "leonino", "verde e branco", "verde-e-branco",
                    "sporting cp"
                )):
                    continue
                image = None
                for tag_name in ("media:content","media:thumbnail","enclosure"):
                    mn = node.find(tag_name)
                    if mn and (mn.get("url") or mn.get("href")):
                        image = mn.get("url") or mn.get("href")
                        break
                if not image:
                    im = ds.find("img")
                    if im:
                        image = im.get("src") or im.get("data-src")
                pub = node.find("pubDate")
                published = pub.get_text(" ", strip=True) if pub else None
                if source == "Record" and published:
                    rss_title_key = re.sub(
                        r"[^a-z0-9áàâãéêíóôõúç]+",
                        " ",
                        re.sub(
                            r"\s*(?:[-–—|]\s*)(?:jornal\s+record|record|a\s+bola|abola\.pt|o\s+jogo|sporting\.pt)\s*$",
                            "",
                            title,
                            flags=re.I,
                        ).lower(),
                    ).strip()
                    if rss_title_key:
                        rss_published_by_title["Record|" + rss_title_key] = published

                pending.append({
                    "title": title,
                    "_google_url": link,
                    "source": source,
                    "_sporting_context": source == "Sporting.pt",
                    "published": published,
                    "description": desc,
                    **({"image": image, "image_source": source + " Google News RSS"} if image else {}),
                })
            if pending:
                try:
                    import asyncio
                    from googlenewsdecoder import gnews_decoder_async
                    decoded = asyncio.run(gnews_decoder_async(
                        [x["_google_url"] for x in pending],
                        interval=0.12, timeout=10.0, concurrency=8
                    ))
                    if isinstance(decoded, dict):
                        decoded = [decoded]
                    for row, result in zip(pending, decoded):
                        # Google News RSS carries a precise pubDate even when
                        # its article URL cannot be decoded. Transfer that
                        # timestamp to an already-discovered publisher article
                        # by normalized source + headline, so Record does not
                        # fall back to date-only ordering.
                        row_title_key = re.sub(
                            r"[^a-z0-9áàâãéêíóôõúç]+",
                            " ",
                            re.sub(
                                r"\s*(?:[-–—|]\s*)(?:jornal\s+record|record|a\s+bola|abola\.pt|o\s+jogo|sporting\.pt)\s*$",
                                "",
                                str(row.get("title") or ""),
                                flags=re.I,
                            ).lower(),
                        ).strip()
                        if row.get("published") and row_title_key:
                            for existing in items:
                                existing_title_key = re.sub(
                                    r"[^a-z0-9áàâãéêíóôõúç]+",
                                    " ",
                                    re.sub(
                                        r"\s*(?:[-–—|]\s*)(?:jornal\s+record|record|a\s+bola|abola\.pt|o\s+jogo|sporting\.pt)\s*$",
                                        "",
                                        str(existing.get("title") or ""),
                                        flags=re.I,
                                    ).lower(),
                                ).strip()
                                if existing.get("source") == source and existing_title_key == row_title_key:
                                    existing["published"] = row["published"]
                                    existing["_rss_published"] = row["published"]
                                    break

                        if isinstance(result, dict) and result.get("success") and result.get("decoded_url"):
                            final_url = result["decoded_url"]
                            if source_for(final_url) == source:
                                row["url"] = final_url
                                row.pop("_google_url", None)
                                if row.get("published"):
                                    row["_rss_published"] = row["published"]
                                add(row)
                except Exception as ex:
                    print("News RSS decode warning:", source, ex)
    except Exception as ex:
        print("News RSS transport warning:", ex)

    # Merge copies discovered through the listing and RSS transports.
    # The same article can have slightly different canonical URLs or source
    # suffixes in its title.
    title_dedup = {}
    for item in items:
        norm_title = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", item.get("title","").lower()).strip()
        norm_title = re.sub(r"\b(?:record|a bola|abola pt|sporting pt|o jogo|zerozero\.pt)\b", "", norm_title).strip()
        key = (item.get("source",""), norm_title)
        old = title_dedup.get(key)
        if old is None:
            title_dedup[key] = item
        else:
            for field in ("image","image_source","description","published"):
                if item.get(field) and not old.get(field):
                    old[field] = item[field]
            old_pub = str(old.get("published") or "")
            new_pub = str(item.get("published") or "")
            if ("T" in new_pub or ":" in new_pub) and "T" not in old_pub:
                old["published"] = item["published"]
    items = list(title_dedup.values())

    # Enrich the discovered articles concurrently. This is intentionally
    # source-neutral: every source gets the same metadata treatment.
    #
    # IMPORTANT: also re-enrich older entries from the previous feed that do not
    # have an image. Previously we only enriched newly discovered items, so an
    # article that entered news.json without an image could remain broken forever.
    previous = safe_existing("news.json") or {}
    previous_items = previous.get("items", []) if isinstance(previous, dict) else []
    # Zerozero has been retired as a news source. Remove its historical items from the feed.
    previous_items = [x for x in previous_items if str(x.get("source") or "") != "Zerozero"]
    discovered_keys = set()
    for item in items:
        u = re.sub(r"[?#].*$", "", str(item.get("url") or "").rstrip("/")).lower()
        t = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", str(item.get("title") or "").lower()).strip()
        if u:
            discovered_keys.add("url|" + u)
        elif t:
            discovered_keys.add("title|" + str(item.get("source") or "") + "|" + t)

    def _bad_news_payload_text(value):
        s = clean(value or "")
        if not s:
            return False
        low = s.lower()
        return any(token in low for token in (
            "news.google.com/rss/articles/",
            "<a href=",
            "href=\"https://news.google.com/",
            "oc=5",
            "the request could not be satisfied",
            "request blocked",
            "cloudfront",
            "warning: target url returned error 403",
            "requiring captcha",
            "captcha",
            "verify you are not a bot",
            "security service to protect against malicious bots",
            "this website uses a security service",
            "page is displayed while the website verifies",
        ))

    # Sanitize the retained feed before using it as a safety net. Previously a
    # malformed Google News anchor could survive forever because historical
    # entries were only backfilled when their image was missing.
    for previous_item in previous_items:
        if _bad_news_payload_text(previous_item.get("description")):
            previous_item.pop("description", None)
        if _bad_news_payload_text(previous_item.get("article_text")):
            previous_item.pop("article_text", None)

    backfill = []
    for previous_item in previous_items:
        # Re-enrich historical stories whenever the in-app article body is
        # missing, even if image + description are already present. This is
        # especially important for Zerozero: its image/preview may be recovered
        # cross-source while the full article body still needs a fresh scrape.
        previous_body = clean(previous_item.get("article_text") or "")
        has_article_body = len(previous_body) >= 300 and not _bad_news_payload_text(previous_body)
        if previous_item.get("image") and previous_item.get("description") and has_article_body:
            continue
        u = re.sub(r"[?#].*$", "", str(previous_item.get("url") or "").rstrip("/")).lower()
        t = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", str(previous_item.get("title") or "").lower()).strip()
        key = ("url|" + u) if u else ("title|" + str(previous_item.get("source") or "") + "|" + t)
        if key and key not in discovered_keys:
            backfill.append(dict(previous_item))
            discovered_keys.add(key)

    # The public feed itself is capped at 120 items, so the backfill can safely
    # process every missing image in the retained window. This prevents older
    # O Jogo/Zerozero stories from remaining permanently without a thumbnail.
    backfill.sort(key=lambda x: str(x.get("published") or ""), reverse=True)
    backfill = backfill[:120]
    enrichment_items = items + backfill
    print(f"News image backfill candidates: {len(backfill)}")

    with ThreadPoolExecutor(max_workers=12) as pool:
        futures = [pool.submit(article_metadata, item) for item in enrichment_items]
        enriched = []
        for future in as_completed(futures):
            try:
                enriched.append(future.result())
            except Exception as ex:
                print("News enrichment warning:", ex)

    # Preserve authoritative Google News RSS publication timestamps.
    # Record article pages often expose only the calendar date. Google News RSS
    # has the precise publication timestamp, so apply it by normalized headline
    # after ALL article enrichment has completed.
    for item in enriched:
        if item.get("source") != "Record":
            continue
        item_title_key = re.sub(
            r"[^a-z0-9áàâãéêíóôõúç]+",
            " ",
            re.sub(
                r"\s*(?:[-–—|]\s*)(?:jornal\s+record|record|a\s+bola|abola\.pt|o\s+jogo|sporting\.pt)\s*$",
                "",
                str(item.get("title") or ""),
                flags=re.I,
            ).lower(),
        ).strip()
        rss_value = rss_published_by_title.get("Record|" + item_title_key)
        if rss_value:
            item["published"] = rss_value

    # Final image/metadata cleanup. Some publishers (notably O Jogo and
    # Zerozero) return a CloudFront/403 page to GitHub Actions even when Google
    # News has already indexed the article and its lead metadata. Use Google
    # News as a fallback for missing images/descriptions and never store proxy
    # error pages as article content.
    def _bad_proxy_text(value):
        return _bad_news_payload_text(value)

    def _google_news_image_fallback(item):
        # Continue when either image OR description is missing. A malformed
        # Google News anchor in description must not block recovery of both.
        if item.get("image") and item.get("description"):
            return
        source = str(item.get("source") or "")
        domain = {
            "O Jogo": "ojogo.pt",
            "Zerozero": "zerozero.pt",
            "Record": "record.pt",
            "A Bola": "abola.pt",
            "Sporting.pt": "sporting.pt",
        }.get(source)
        title = clean(item.get("title") or "")
        if not domain or not title:
            return
        try:
            from urllib.parse import quote
            clean_title = re.sub(r"\s*[-–—]\s*(?:zerozero\.pt|o jogo|record|a bola|abola\.pt)\s*$", "", title, flags=re.I).strip()
            # Google News can omit the source suffix from its result title.
            # Try the clean headline first, then the exact stored headline.
            queries = [
                f'site:{domain} "{clean_title[:180]}"',
                f'site:{domain} {clean_title[:180]}',
            ]
            candidates = []
            for query in queries:
                rss_url = "https://news.google.com/rss/search?q=" + quote(query) + "&hl=pt-PT&gl=PT&ceid=PT:pt"
                rr = session.get(rss_url, timeout=15, headers={"User-Agent": USER_AGENT})
                rr.raise_for_status()
                xml = BeautifulSoup(rr.text, "xml")
                candidates.extend(xml.find_all("item")[:10])
                if candidates:
                    break
            title_norm = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", title.lower()).strip()
            best = None
            best_score = 0
            for node in candidates:
                nt = clean(node.find("title").get_text(" ", strip=True) if node.find("title") else "")
                nt_norm = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", nt.lower()).strip()
                if not nt_norm:
                    continue
                score = SequenceMatcher(None, title_norm, nt_norm).ratio()
                if title_norm and (title_norm in nt_norm or nt_norm in title_norm):
                    score += 0.25
                if score > best_score:
                    best, best_score = node, score
            if best is None or best_score < 0.45:
                return
            desc_node = best.find("description")
            raw_desc = desc_node.decode_contents() if desc_node else ""
            content_node = best.find("content:encoded")
            raw_content = content_node.decode_contents() if content_node else ""
            ds = BeautifulSoup(raw_desc, "html.parser")
            cs = BeautifulSoup(raw_content, "html.parser") if raw_content else None

            # Google News often carries the publisher excerpt even when
            # Zerozero blocks the article page from GitHub Actions. Keep it as
            # the in-app preview/summary instead of leaving the card empty.
            if not item.get("description"):
                google_desc = clean(ds.get_text(" ", strip=True))
                if len(google_desc) < 25 and cs:
                    google_desc = clean(cs.get_text(" ", strip=True))
                # Strip the common Google News source suffix.
                google_desc = re.sub(r"\s+", " ", google_desc).strip()
                google_desc = re.sub(r"\s*[-–—]\s*(zerozero\.pt|o jogo|record|a bola)\s*$", "", google_desc, flags=re.I)
                if len(google_desc) > 20:
                    item["description"] = google_desc[:300]

            image = None
            for tag_name in ("media:content", "media:thumbnail", "enclosure"):
                mn = best.find(tag_name)
                if mn and (mn.get("url") or mn.get("href")):
                    image = mn.get("url") or mn.get("href")
                    break
            if not image:
                im = ds.find("img")
                if im:
                    image = im.get("src") or im.get("data-src")
            if image and not re.search(r"(favicon|logo|sprite|avatar|placeholder|1x1)", image, re.I):
                item["image"] = image
                item["image_source"] = source + " Google News image fallback"
        except Exception as ex:
            print("News Google image fallback warning:", source, title[:80], ex)

        # Zerozero direct-page metadata fallback. The RSS item can contain
        # the article URL but no image/description. Try the article itself first,
        # keeping only OG/Twitter preview metadata and a short description.
        if source == "Zerozero" and (not item.get("image") or not item.get("description")):
            try:
                page_url = str(item.get("url") or "").strip()
                if page_url:
                    page_candidates = [
                        page_url,
                        page_url.replace("https://www.zerozero.pt", "https://zerozero.dk"),
                        page_url.replace("https://www.zerozero.pt", "https://zerozero.football"),
                        "https://r.jina.ai/" + page_url,
                    ]
                    for page_url_try in page_candidates:
                        try:
                            ar = session.get(
                                page_url_try, timeout=12,
                                headers={"User-Agent": USER_AGENT, "Accept-Language": "pt-PT,pt;q=0.9"}
                            )
                            if ar.status_code >= 400:
                                continue
                            body = ar.text or ""
                            if len(body) < 500:
                                continue
                            ss = BeautifulSoup(body, "html.parser")

                            def zz_meta(*attrs):
                                for at in attrs:
                                    m = ss.find("meta", attrs=at)
                                    if m and m.get("content"):
                                        return clean(m.get("content"))
                                return ""

                            if not item.get("image"):
                                ii = zz_meta(
                                    {"property":"og:image"},
                                    {"property":"og:image:url"},
                                    {"name":"twitter:image"}
                                )
                                if ii and not re.search(r"(favicon|logo|sprite|avatar|placeholder|1x1)", ii, re.I):
                                    item["image"] = ii
                                    item["image_source"] = "Zerozero article metadata"

                            if not item.get("description"):
                                dd = zz_meta({"property":"og:description"},{"name":"description"})
                                if dd and len(dd) > 20:
                                    item["description"] = dd[:300]

                            # Jina may return the article as Markdown instead of HTML.
                            # Recover the lead image and first paragraph without storing
                            # the full copyrighted article.
                            if not item.get("image"):
                                for im in ss.find_all("img"):
                                    ii = im.get("src") or im.get("data-src") or im.get("data-image")
                                    if ii and not re.search(r"(favicon|logo|sprite|avatar|placeholder|1x1)", ii, re.I):
                                        item["image"] = ii
                                        item["image_source"] = "Zerozero article image fallback"
                                        break

                            if not item.get("description"):
                                paras = []
                                for p in ss.find_all(["p"]):
                                    txt = clean(p.get_text(" ", strip=True))
                                    if len(txt) >= 60 and not re.search(r"^(publicado em|image:|autor|tags?)", txt, re.I):
                                        paras.append(txt)
                                if paras:
                                    item["description"] = paras[0][:300]

                            if item.get("image") and item.get("description"):
                                break
                        except Exception as ex:
                            print("Zerozero article metadata attempt warning:", page_url_try, ex)
            except Exception as ex:
                print("Zerozero direct metadata fallback warning:", title[:80], ex)

        # Zerozero frequently blocks automated requests. If its own Google
        # result has no metadata, look for the same headline on a first-party
        # Sporting/press source and borrow only the preview metadata/image.
        # The stored article URL/source remain Zerozero.
        if source == "Zerozero" and (not item.get("image") or not item.get("description")):
            try:
                from urllib.parse import quote
                title_norm = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", title.lower()).strip()
                for alt_domain in ("sporting.pt", "ojogo.pt", "record.pt", "abola.pt"):
                    q = f'site:{alt_domain} "{title[:180]}"'
                    ru = "https://news.google.com/rss/search?q=" + quote(q) + "&hl=pt-PT&gl=PT&ceid=PT:pt"
                    rr = session.get(ru, timeout=15, headers={"User-Agent": USER_AGENT})
                    rr.raise_for_status()
                    xx = BeautifulSoup(rr.text, "xml")
                    best = None
                    best_score = 0
                    for node in xx.find_all("item")[:10]:
                        nt = clean(node.find("title").get_text(" ", strip=True) if node.find("title") else "")
                        nn = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", nt.lower()).strip()
                        if not nn:
                            continue
                        score = SequenceMatcher(None, title_norm, nn).ratio()
                        if title_norm and (title_norm in nn or nn in title_norm):
                            score += 0.25
                        if score > best_score:
                            best, best_score = node, score
                    if best is None or best_score < 0.55:
                        continue
                    desc_node = best.find("description")
                    ds = BeautifulSoup(desc_node.decode_contents() if desc_node else "", "html.parser")
                    if not item.get("description"):
                        txt = clean(ds.get_text(" ", strip=True))
                        txt = re.sub(r"\s+", " ", txt).strip()
                        txt = re.sub(r"\s*[-–—]\s*(zerozero\.pt|o jogo|record|a bola)\s*$", "", txt, flags=re.I)
                        if len(txt) > 20:
                            item["description"] = txt[:300]
                    if not item.get("image"):
                        for tag_name in ("media:content", "media:thumbnail", "enclosure"):
                            mn = best.find(tag_name)
                            if mn and (mn.get("url") or mn.get("href")):
                                src = mn.get("url") or mn.get("href")
                                if not re.search(r"(favicon|logo|sprite|avatar|placeholder|1x1)", src, re.I):
                                    item["image"] = src
                                    item["image_source"] = "Cross-source Google News fallback"
                                    break
                    # If RSS only returned a Google News link, decode it and
                    # fetch the publisher page so og:image/description can be copied.
                    if (not item.get("image") or not item.get("description")) and best:
                        try:
                            glink = best.find("link").get_text(" ", strip=True) if best.find("link") else ""
                            if glink:
                                import asyncio
                                from googlenewsdecoder import gnews_decoder_async
                                decoded = asyncio.run(gnews_decoder_async([glink], interval=0.1, timeout=10, concurrency=1))
                                final_url = decoded[0].get("decoded_url") if isinstance(decoded, list) and decoded and isinstance(decoded[0], dict) else None
                                if final_url and source_for(final_url) in {"Sporting.pt","O Jogo","Record","A Bola"}:
                                    ar = session.get(final_url, timeout=18, headers={"User-Agent": USER_AGENT})
                                    ar.raise_for_status()
                                    ss = BeautifulSoup(ar.text, "html.parser")
                                    def mcontent(*attrs):
                                        for at in attrs:
                                            m = ss.find("meta", attrs=at)
                                            if m and m.get("content"):
                                                return clean(m.get("content"))
                                        return ""
                                    if not item.get("description"):
                                        dd = mcontent({"property":"og:description"},{"name":"description"})
                                        if dd:
                                            item["description"] = dd[:300]
                                    if not item.get("image"):
                                        ii = mcontent({"property":"og:image"},{"property":"og:image:url"},{"name":"twitter:image"})
                                        if ii and not re.search(r"(favicon|logo|sprite|avatar|placeholder|1x1)", ii, re.I):
                                            item["image"] = ii
                                            item["image_source"] = "Cross-source article fallback"
                        except Exception as ex:
                            print("News cross-source article fetch warning:", title[:80], ex)
                    if item.get("image") and item.get("description"):
                        break
            except Exception as ex:
                print("News cross-source fallback warning:", title[:80], ex)

    for item in enriched:
        if _bad_proxy_text(item.get("article_text")):
            item.pop("article_text", None)
        if _bad_proxy_text(item.get("description")):
            # Drop broken/proxy/Google-News HTML and let the external fallback
            # rebuild a clean preview instead of displaying raw markup.
            item.pop("description", None)
        if not item.get("image") or not item.get("description"):
            _google_news_image_fallback(item)

    # Zerozero can be blocked from GitHub Actions while the same story is
    # publicly available on Sporting.pt/another press source. When the headline
    # is clearly the same, borrow only the preview metadata/image; keep the
    # original Zerozero URL and source label. This avoids depending on a direct
    # Zerozero scrape for every article.
    def _title_similarity(a, b):
        aa = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", zz_norm(a or "")).strip()
        bb = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", zz_norm(b or "")).strip()
        if not aa or not bb:
            return 0.0
        score = SequenceMatcher(None, aa, bb).ratio()
        if aa in bb or bb in aa:
            score += 0.25
        return score

    metadata_pool = [
        x for x in enriched + previous_items
        if x.get("source") != "Zerozero"
        and (x.get("image") or x.get("description"))
    ]
    for item in enriched:
        if item.get("source") != "Zerozero":
            continue
        # A Zerozero item can already have image + preview from RSS while still
        # lacking the article body. Never skip the content fallback in that case.
        if item.get("article_text") and len(clean(item.get("article_text"))) >= 300:
            continue
        best = None
        best_score = 0.0
        for candidate in metadata_pool:
            score = _title_similarity(item.get("title"), candidate.get("title"))
            if score > best_score:
                best, best_score = candidate, score
        if best is not None and best_score >= 0.78:
            if not item.get("description") and best.get("description"):
                item["description"] = clean(best["description"])[:300]
                item["description_source"] = "cross-source same story"
            if not item.get("image") and best.get("image"):
                item["image"] = best["image"]
                item["image_source"] = "cross-source same story"
            # When Zerozero blocks the article page, use the complete body from
            # the same story published by an accessible source (typically
            # Sporting.pt). Keep the Zerozero source label and canonical URL;
            # this is a content fallback, not a source replacement.
            if (
                not item.get("article_text")
                and best.get("article_text")
                and len(clean(best.get("article_text"))) >= 300
            ):
                item["article_text"] = clean(best["article_text"])[:30000]
                item["article_text_source"] = "cross-source same story"
            print(
                "Zerozero cross-source metadata:",
                item.get("title","")[:90],
                "score=", round(best_score, 3),
                "from=", best.get("source")
            )

    from email.utils import parsedate_to_datetime

    def pub_ts(item):
        value = item.get("published")
        if not value:
            return 0
        try:
            return parsedate_to_datetime(str(value)).timestamp()
        except Exception:
            try:
                return datetime.fromisoformat(str(value).replace("Z","+00:00")).timestamp()
            except Exception:
                # Some publishers use ISO strings without timezone.
                try:
                    return datetime.fromisoformat(str(value)).replace(tzinfo=timezone.utc).timestamp()
                except Exception:
                    return 0

    # Sporting.pt (novo site): notícias oficiais de todo o universo Sporting.
    try:
        official = fetch_sporting_site_news(previous_items)
        known = {re.sub(r"[?#].*$", "", str(x.get("url") or "").rstrip("/")).lower() for x in enriched}
        enriched.extend(x for x in official if x["url"].lower() not in known)
        print(f"Sporting.pt: {len(official)} notícias oficiais.")
    except Exception as e:
        print("Sporting.pt news warning:", e)

    # Hard relevance gate AFTER article enrichment. This removes unrelated
    # football/modalities stories and also cleans the historical rolling window.
    before_filter = len(enriched)
    enriched = [item for item in enriched if sporting_relevance(item)]
    previous_before = len(previous_items)
    previous_items = [item for item in previous_items if sporting_relevance(item)]
    print(
        f"News Sporting filter: {before_filter} -> {len(enriched)} new; "
        f"{previous_before} -> {len(previous_items)} retained historical."
    )

    # No source priority: the feed is a single chronological stream.
    enriched.sort(key=pub_ts, reverse=True)

    # Keep a healthy rolling window, but merge the previous feed as a safety
    # net. A temporary block/rate-limit on one publisher must never make recent
    # Sporting stories disappear from the app.
    merged = []
    merged_seen = set()
    for item in enriched + previous_items:
        url_key = re.sub(r"[?#].*$", "", str(item.get("url") or "").rstrip("/")).lower()
        title_key = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", str(item.get("title") or "").lower()).strip()
        key = url_key or (str(item.get("source") or "") + "|" + title_key)
        if not key or key in merged_seen:
            continue
        merged_seen.add(key)
        merged.append(item)
    merged.sort(key=pub_ts, reverse=True)

    # Final same-source deduplication. Some publishers expose the same story
    # once through a translated/enriched URL and once through the canonical URL
    # (e.g. O Jogo). Prefer the copy with real article content/image and discard
    # the empty "URL Source" placeholder.
    def news_title_key(item):
        title = re.sub(r"[^a-z0-9áàâãéêíóôõúç]+", " ", str(item.get("title") or "").lower()).strip()
        title = re.sub(r"\s+(?:[-–—]\s*)?(?:o jogo|record|a bola|abola|sporting pt|sporting\.pt)$", "", title).strip()
        title = re.sub(r"\s+", " ", title)
        return str(item.get("source") or "") + "|" + title

    def news_quality(item):
        body = clean(item.get("article_text") or "")
        return (
            (1 if len(body) >= 300 else 0),
            (1 if item.get("image") else 0),
            (1 if item.get("description") else 0),
            len(body),
            pub_ts(item),
        )

    deduped = {}
    for item in merged:
        key = news_title_key(item)
        old = deduped.get(key)
        if old is None or news_quality(item) > news_quality(old):
            deduped[key] = item
    merged = list(deduped.values())
    merged.sort(key=pub_ts, reverse=True)

    final = merged[:120]
    _repair_placeholder_news(final)
    for item in final:
        item["published_ts"] = pub_ts(item)
        item.pop("published_ts", None)
        item.pop("_priority", None)
        item.pop("_football", None)
        item.pop("_sporting", None)
        item.pop("_sporting_context", None)
        item.pop("_google_url", None)
        item.pop("_rss_published", None)
        item.pop("media_thumbnail", None)
        item.pop("media_content", None)
        # Keep the extracted article body so the PWA can render it natively in the news popup.

    # Final safety pass: remove publisher navigation/related-story content
    # after every enrichment/fallback has completed.
    source_headlines = {}
    for x in final:
        src = str(x.get("source") or "")
        title = re.sub(r"\s+", " ", clean(x.get("title") or "")).strip().casefold()
        if src and title:
            source_headlines.setdefault(src, set()).add(title)

    for item in final:
        source = str(item.get("source") or "")
        body = str(item.get("article_text") or "")

        if body and source == "A Bola":
            # App-promo injected before the editorial body.
            body = re.sub(
                r"(?is)^\s*VIVES\s+O\s+DESPORTO\s+COMO\s+NÓS\?\s*"
                r"(?:Notícias,\s*golos\s+e\s+análises\s*-\s*"
                r"apenas\s+na\s+aplicação\s+oficial\s+A\s+BOLA\.?\s*)?",
                "",
                body,
            ).strip()
            # Dated A BOLA related modules.
            body = re.split(
                r"\n\s*//[^\n]*\b\d{2}\.\d{2}\.\d{4}\b",
                body,
                maxsplit=1,
            )[0].strip()

        elif body and source in {"O Jogo", "Record"}:
            headlines = source_headlines.get(source, set())
            # Remove any standalone line that is another article headline.
            # This is intentionally line-based: publisher templates can place
            # recommendation cards with or without blank lines.
            lines = body.splitlines()
            kept = []
            for idx, line in enumerate(lines):
                normalized = re.sub(r"\s+", " ", clean(line)).strip().casefold()
                if idx > 0 and normalized in headlines:
                    continue
                kept.append(line)
            body = "\n".join(kept)
            # Record's related module begins with a repeated headline; once a
            # headline is encountered after the first two body paragraphs, the
            # remaining recommendation rail is discarded.
            if source == "Record":
                parts = re.split(r"\n\s*\n", body)
                cut_at = None
                for idx, part in enumerate(parts):
                    normalized = re.sub(r"\s+", " ", clean(part)).strip().casefold()
                    if idx >= 2 and normalized in headlines:
                        cut_at = idx
                        break
                if cut_at is not None:
                    body = "\n\n".join(parts[:cut_at])

        if body:
            item["article_text"] = body.strip()

        if _bad_news_payload_text(item.get("description")):
            item.pop("description", None)
        if _bad_news_payload_text(item.get("article_text")):
            item.pop("article_text", None)
        if item.get("source") == "Zerozero" and not item.get("description"):
            item["description"] = "Consulte a notícia completa no Zerozero através da fonte original."

    for it in final:
        try:
            if it.get("article_text"):
                txt, img = clean_reader_text(it["article_text"], it.get("title") or "")
                it["article_text"] = txt
                if img and (not it.get("image") or _BAD_IMG.search(str(it.get("image")))):
                    it["image"] = img
            if it.get("image") and _BAD_IMG.search(str(it["image"])):
                it["image"] = None
        except Exception as e:
            print("Limpeza de artigo:", e)
    write_json("news.json", {"items": final})
    try:
        update_player_action_photos(final)
    except Exception as e:
        print("Fotos em ação: aviso:", e)
    print("News feed:", len(final), "items;",
          {source: sum(1 for x in final if x.get("source") == source) for source, _ in SOURCES})

def update_player_action_photos(items):
    """Foto em ação mais recente de cada jogador do plantel, tirada das notícias da
    imprensa/Sporting.pt cujo título COMEÇA pelo nome do jogador e não refere outro
    jogador do plantel. Guarda o histórico (data/player-action.json) para a foto não
    desaparecer quando a notícia sai do feed. manual.json → player_action_photos
    ({fotmob_id: url}) tem prioridade, para corrigir algum caso."""
    squad = (safe_existing("squad.json") or {})
    players = [p for p in (squad.get("squad") or squad.get("players") or []) if p.get("name") and p.get("fotmob_id")]
    prev = (safe_existing("player-action.json") or {}).get("players") or {}
    manual = (safe_existing("manual.json") or {}).get("player_action_photos") or {}
    ok_sources = {"Record", "A Bola", "O Jogo", "Sporting.pt", "Sporting CP"}

    def keys(name):
        n = zz_norm(name)
        parts = n.split()
        out = {n}
        if len(parts) >= 2:
            out.add(parts[-1])
            out.add(parts[0] + " " + parts[-1])
        return {k for k in out if len(k) >= 4}

    pkeys = {str(p["fotmob_id"]): keys(p["name"]) for p in players}
    # foto noutro clube não serve: exclui títulos que falam de outros clubes
    other_clubs = set()
    for r in ((safe_existing("standings.json") or {}).get("table") or []):
        nm = zz_norm(((r.get("team") or {}).get("name")) or "")
        if nm and "sporting" not in nm:
            other_clubs.add(nm.replace("fc ", "").replace(" sc", "").strip())
    other_clubs |= {"benfica", "porto", "braga", "toluca", "seleção", "selecao"}
    other_clubs = {c for c in other_clubs if len(c) >= 4}

    def ts(it):
        v = str(it.get("published") or "")
        try:
            return datetime.fromisoformat(v.replace("Z", "+00:00")).timestamp()
        except Exception:
            try:
                from email.utils import parsedate_to_datetime
                return parsedate_to_datetime(v).timestamp()
            except Exception:
                return 0

    out = dict(prev)
    for it in sorted(items, key=ts):  # mais antigas primeiro → a mais recente fica
        img = it.get("image") or ""
        if not img or it.get("source") not in ok_sources or _BAD_IMG.search(img):
            continue
        t = zz_norm(it.get("title") or "")
        t = re.sub(r"^(sporting|leoes|exclusivo|video|veja|oficial)\s*[:|-]\s*", "", t)
        mentioned = [fid for fid, ks in pkeys.items() if any(re.search(r"(?<![a-z0-9])" + re.escape(k) + r"(?![a-z0-9])", t) for k in ks)]
        if len(mentioned) != 1 or re.search(r"instagram|tempos d[oa]|selecao|mundial|ex-|antigo clube|quando jogava", t):
            continue
        if any(re.search(r"(?<![a-z0-9])" + re.escape(c) + r"(?![a-z0-9])", t) for c in other_clubs):
            continue
        fid = mentioned[0]
        if not any(t.startswith(k + " ") or t.startswith(k + ":") or t.startswith(k + ",") for k in pkeys[fid]):
            continue
        out[fid] = {"image": img, "source": it.get("source"), "url": it.get("url"), "title": clean(it.get("title")), "published": it.get("published")}
    for fid, url in manual.items():
        if url:
            out[str(fid)] = {"image": url, "source": "manual", "url": "", "title": "", "published": ""}
    current = {str(p["fotmob_id"]) for p in players}
    out = {k: v for k, v in out.items() if k in current}
    write_json("player-action.json", {"_updated_at": now_iso(), "players": out})
    print("Fotos em ação:", len(out), "jogadores")


def build_fixtures_from_fbref():
    """Build the main fixtures.json from the current FBref schedule."""

    schedule_data = safe_existing("fbref-schedule.json") or {}
    schedule = schedule_data.get("fixtures", [])

    if not schedule:
        raise RuntimeError(
            "No FBref schedule available. fixtures.json was not overwritten."
        )

    out = []

    for i, x in enumerate(schedule):
        d = clean(x.get("date"))
        if not d:
            continue

        time_s = clean(x.get("time"))
        if not time_s or time_s in {"—", "-", "None"}:
            time_s = "12:00"

        try:
            stamp = int(
                datetime.fromisoformat(f"{d}T{time_s}")
                .replace(tzinfo=timezone.utc)
                .timestamp()
            )
        except Exception:
            try:
                stamp = int(
                    datetime.fromisoformat(d)
                    .replace(tzinfo=timezone.utc)
                    .timestamp()
                )
            except Exception:
                continue

        opponent = clean(x.get("opponent"))
        venue_side = clean(x.get("venue_side")).lower()
        result = clean(x.get("result"))

        if not opponent:
            continue

        if venue_side == "home":
            home_name = "Sporting CP"
            away_name = opponent
            home_goals = x.get("gf") if result else None
            away_goals = x.get("ga") if result else None
        else:
            home_name = opponent
            away_name = "Sporting CP"
            home_goals = x.get("ga") if result else None
            away_goals = x.get("gf") if result else None

        out.append({
            "id": f"fbref-{d}-{i}",
            "date": stamp,
            "kickoff_date": d,
            "kickoff_local_time": time_s,
            "status": {
                "short": "finished" if result else "scheduled",
                "long": "Terminado" if result else "Agendado"
            },
            "referee": clean(x.get("referee")),
            "venue": {
                "name": clean(x.get("venue")),
                "city": None,
                "lat": None,
                "lon": None,
                "capacity": None
            },
            "competition": {
                "name": clean(x.get("competition")),
                "round": clean(x.get("round")),
                "season": "2026/27"
            },
            "home": {"name": home_name},
            "away": {"name": away_name},
            "goals": {"home": home_goals, "away": away_goals},
            "half_time": {"home": None, "away": None},
            "source": "FBref"
        })

    if not out:
        raise RuntimeError(
            "FBref schedule was found but contained no usable fixtures. "
            "fixtures.json was not overwritten."
        )

    out.sort(key=lambda x: x.get("date") or 0)

    write_json("fixtures.json", {
        "team_id": None,
        "fixtures": out,
        "source": "FBref",
        "season": "2026/27"
    })

    print(f"FBref: {len(out)} fixtures written to fixtures.json.")
    return out

VENUE_FALLBACKS = {
    "sporting cp": ("Estádio José Alvalade", "Lisboa", 38.761207, -9.160876),
    "braga": ("Estádio Municipal de Braga", "Braga", 41.562554, -8.429904),
    "lens": ("Stade Bollaert-Delelis", "Lens", 50.432867, 2.814941),
    "lask": ("Raiffeisen Arena", "Linz", 48.290900, 14.275900),
    "academico viseu": ("Estádio do Fontelo", "Viseu", 40.657200, -7.906500),
    "maritimo": ("Estádio do Marítimo", "Funchal", 32.649500, -16.921900),
    "casa pia ac": ("Estádio Municipal de Rio Maior", "Rio Maior", 39.344541, -8.935162),
    "shakhtar donetsk": ("Stamford Bridge", "London", 51.481711, -0.190975),
    "fc porto": ("Estádio do Dragão", "Porto", 41.161778, -8.584028),
    "porto": ("Estádio do Dragão", "Porto", 41.161778, -8.584028),
    "roma": ("Stadio Olimpico", "Roma", 41.933886, 12.454786),
    "as roma": ("Stadio Olimpico", "Roma", 41.933886, 12.454786),
    "gil vicente": ("Estádio Cidade de Barcelos", "Barcelos", 41.551230, -8.623110),
    "benfica": ("Estádio da Luz", "Lisboa", 38.752778, -9.184722),
    "estoril": ("Estádio António Coimbra da Mota", "Estoril", 38.705278, -9.393889),
    "moreirense": ("Parque Desportivo Comendador Joaquim de Almeida Freitas", "Moreira de Cónegos", 41.388889, -8.343611),
    "man united": ("Old Trafford", "Manchester", 53.463056, -2.291389),
    "manchester united": ("Old Trafford", "Manchester", 53.463056, -2.291389),
    "barcelona": ("Spotify Camp Nou", "Barcelona", 41.380900, 2.122800),
    "manchester city": ("Etihad Stadium", "Manchester", 53.483056, -2.200278)
}

def parse_python_venue(value):
    text = clean(value)
    if not text.startswith("{"):
        return None
    def pick(key):
        m = re.search(r"['\"]"+re.escape(key)+r"['\"]\s*:\s*['\"]([^'\"]*)['\"]", text)
        return m.group(1) if m else ""
    def num(key):
        m = re.search(r"['\"]"+re.escape(key)+r"['\"]\s*:\s*(-?\d+(?:\.\d+)?)", text)
        return float(m.group(1)) if m else None
    lon = num("lon")
    return {"name":pick("name"),"city":pick("city"),"country":pick("country"),
            "lat":num("lat"),"lon":lon if lon is not None else num("long"),"capacity":num("capacity")}

def geocode_missing_venues():
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures", [])
    cache = safe_existing("venues.json") or {"venues": {}}
    venues = cache.get("venues", {})
    changed = False
    for f in fixtures:
        v = f.get("venue") or {}
        if isinstance(v.get("name"), str) and v.get("name").lstrip().startswith("{"):
            parsed = parse_python_venue(v["name"])
            if parsed:
                v = {**v, **parsed}
        home_key = zz_norm((f.get("home") or {}).get("name"))
        fallback = VENUE_FALLBACKS.get(home_key)
        if fallback:
            fb_name, fb_city, fb_lat, fb_lon = fallback
            if not v.get("name"): v["name"] = fb_name
            if not v.get("city"): v["city"] = fb_city
            if v.get("lat") is None: v["lat"] = fb_lat
            if v.get("lon") is None: v["lon"] = fb_lon
        f["venue"] = v
        name, city = v.get("name"), v.get("city")
        if not name or v.get("lat") is not None:
            continue
        key = f"{name}|{city or ''}"
        if key in venues:
            v["lat"], v["lon"] = venues[key].get("lat"), venues[key].get("lon")
            continue
        try:
            time.sleep(1.1)
            rr = session.get("https://nominatim.openstreetmap.org/search",
                             params={"q":quote_plus(f"{name}, {city or ''}"),"format":"jsonv2","limit":1},
                             timeout=20)
            rr.raise_for_status()
            rows = rr.json()
            if rows:
                venues[key]={"lat":float(rows[0]["lat"]),"lon":float(rows[0]["lon"]),"display":rows[0].get("display_name")}
                v["lat"],v["lon"]=venues[key]["lat"],venues[key]["lon"]
                changed=True
        except Exception as e:
            print("Nominatim warning:", e)
    try:
        existing=safe_existing("fixtures.json") or {}
        existing["fixtures"]=fixtures
        existing["_updated_at"]=now_iso()
        (DATA/"fixtures.json").write_text(json.dumps(existing,ensure_ascii=False,indent=2),encoding="utf-8")
    except Exception as e:
        print("Fixture venue persist warning:",e)
    if changed or not (DATA/"venues.json").exists():
        write_json("venues.json",{"venues":venues,"source":"OpenStreetMap Nominatim"})




def _context_team_form(team_payload, limit=5):
    """Normalize FotMob's recent team form to compact, app-friendly rows."""
    overview = _first_dict(team_payload, "overview")
    raw = overview.get("teamForm") or []
    rows = []
    for x in raw:
        if not isinstance(x, dict):
            continue
        result = clean(x.get("resultString") or "")
        if result not in {"W", "D", "L"}:
            continue
        comp = clean(x.get("tournamentName") or x.get("competitionName") or x.get("leagueName") or "")
        if comp and not is_official_sporting_competition(comp):
            continue
        home = x.get("home") or {}
        away = x.get("away") or {}
        opponent = away if home.get("isOurTeam") else home
        dt = ((x.get("date") or {}).get("utcTime") if isinstance(x.get("date"), dict) else x.get("utcTime"))
        rows.append({
            "result": result,
            "score": clean(x.get("score") or ""),
            "date": clean(dt),
            "competition": comp,
            "opponent": clean(opponent.get("name") or ""),
            "match_id": x.get("id") or x.get("matchId"),
        })
    return rows[-limit:]


def _standings_context(competition_name=""):
    all_data = safe_existing("standings-competitions.json") or {}
    wanted = zz_norm(competition_name)
    key_alias = "primeira-liga" if "liga portugal" in wanted or "primeira liga" in wanted else ("champions" if "champions" in wanted or "liga dos campeoes" in wanted else "")
    data = all_data.get(key_alias) if key_alias else None
    if not isinstance(data, dict):
        data = safe_existing("standings.json") or {}
    rows = data.get("table") or []
    out = {}
    for row in rows:
        team = row.get("team") if isinstance(row.get("team"), dict) else {}
        name = clean(team.get("name") or row.get("teamName") or row.get("name"))
        tid = team.get("id") or row.get("teamId")
        entry = {
            "position": row.get("position") or row.get("rank"),
            "played": row.get("playedGames") or row.get("played"),
            "points": row.get("points"),
            "name": name,
        }
        if tid is not None:
            out["id:"+str(tid)] = entry
        if name:
            out["name:"+zz_norm(name)] = entry
    return out



def _h2h_rows(value, home_id, away_id, home_name, away_name):
    """Parse FotMob content.h2h.matches across competitions."""
    found = []
    if not isinstance(value, dict):
        return found
    target_ids = {str(home_id), str(away_id)}
    target_names = {zz_norm(home_name), zz_norm(away_name)}

    def add_match(obj):
        if not isinstance(obj, dict):
            return
        h = obj.get("home") or obj.get("homeTeam") or {}
        a = obj.get("away") or obj.get("awayTeam") or {}
        if not isinstance(h, dict) or not isinstance(a, dict):
            return
        hid, aid = h.get("id"), a.get("id")
        hn, an = zz_norm(h.get("name")), zz_norm(a.get("name"))
        same = ((hid is not None and aid is not None and
                 {str(hid), str(aid)} == target_ids)
                or ({hn, an} == target_names))
        if not same:
            return

        status = obj.get("status") or {}
        score_str = status.get("scoreStr") or obj.get("scoreStr") or ""
        hs = aas = None
        if isinstance(score_str, str) and "-" in score_str:
            parts = [p.strip() for p in score_str.split("-", 1)]
            try:
                hs, aas = int(parts[0]), int(parts[1])
            except Exception:
                pass
        score = obj.get("score") if isinstance(obj.get("score"), dict) else {}
        hs = h.get("score", score.get("home", hs))
        aas = a.get("score", score.get("away", aas))
        if hs is None or aas is None:
            return

        tm = obj.get("time") or obj.get("date") or {}
        utc = tm.get("utcTime") if isinstance(tm, dict) else tm
        league = obj.get("league") or obj.get("tournament") or {}
        comp = league.get("name") if isinstance(league, dict) else league
        found.append({
            "id": obj.get("id") or obj.get("matchId"),
            "date": clean(utc or obj.get("matchDate")),
            "home": clean(h.get("name") or home_name),
            "away": clean(a.get("name") or away_name),
            "home_score": hs,
            "away_score": aas,
            "competition": clean(comp or obj.get("tournamentName") or obj.get("competitionName") or ""),
        })

    matches = value.get("matches")
    if isinstance(matches, list):
        for m in matches:
            add_match(m)

    def walk(obj):
        if isinstance(obj, dict):
            if obj is not value:
                add_match(obj)
            for v in obj.values():
                if isinstance(v, (dict, list)):
                    walk(v)
        elif isinstance(obj, list):
            for v in obj:
                walk(v)

    walk(matches if isinstance(matches, (dict, list)) else value)
    dedup = {}
    for row in found:
        key = str(row.get("id") or (row.get("date"), row.get("home"), row.get("away"),
                                    row.get("home_score"), row.get("away_score")))
        dedup[key] = row
    return list(dedup.values())


ZEROZERO_AGENDA = "https://www.zerozero.pt/equipa/sporting/agenda"

ZEROZERO_TEAM_ALIASES = {
    "sporting cp": "sporting", "sporting": "sporting",
    "man united": "manchester-united", "manchester united": "manchester-united",
    "fc porto": "fc-porto", "porto": "fc-porto",
    "gil vicente": "gil-vicente", "braga": "braga", "sc braga": "braga",
    "lens": "lens", "lask": "lask", "shakhtar donetsk": "shakhtar-donetsk",
    "as roma": "roma", "roma": "roma", "benfica": "benfica",
    "maritimo": "maritimo", "marítimo": "maritimo", "moreirense": "moreirense",
    "estoril": "estoril",
    "academico viseu": "academico-viseu", "académico viseu": "academico-viseu",
    "casa pia ac": "casa-pia", "casa pia": "casa-pia",
    "estrela da amadora": "estrela-amadora", "vitoria de guimaraes": "vitoria-guimaraes",
    "vitória de guimarães": "vitoria-guimaraes", "alverca": "alverca",
    "rio ave": "rio-ave", "nacional": "nacional",
    "famalicao": "famalicao", "famalicão": "famalicao",
    "arouca": "arouca", "santa clara": "santa-clara",
    "man city": "manchester-city", "manchester city": "manchester-city",
    "barcelona": "barcelona", "shakhtar": "shakhtar-donetsk"
}
_zerozero_team_cache = {}

def zerozero_get(url):
    """Fetch ZeroZero with content validation and multiple fallbacks.

    GitHub/proxy endpoints can return HTTP 200 challenge pages. We must not
    treat those as successful ZeroZero responses because doing so silently
    produces empty H2H data.
    """
    encoded = quote_plus(url)
    mirror_url = url.replace("https://www.zerozero.pt", "https://zerozero.dk").replace("https://zerozero.pt", "https://zerozero.dk")
    football_url = url.replace("https://www.zerozero.pt", "https://zerozero.football").replace("https://zerozero.pt", "https://zerozero.football")
    mirror_encoded = quote_plus(mirror_url)
    football_encoded = quote_plus(football_url)
    # Prefer Jina first: it has been the most reliable low-request path
    # from GitHub Actions. Keep direct ZeroZero as a fallback and avoid
    # multiplying 403/429-triggering proxy calls.
    candidates = [
        "https://r.jina.ai/" + football_url,
        "https://r.jina.ai/" + mirror_url,
        football_url,
        mirror_url,
        url,
    ]
    is_stats = "/estatisticas/" in url
    last = None

    for candidate in candidates:
        try:
            rr = session.get(
                candidate,
                timeout=8,
                headers={
                    "User-Agent": USER_AGENT,
                    "Accept-Language": "pt-PT,pt;q=0.9,en;q=0.7",
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                },
            )
            rr.raise_for_status()
            body = rr.text or ""
            if len(body) < 500:
                continue

            # Do not accept a generic 200 challenge/error page.
            if is_stats:
                # A stats page is only useful if it contains actual H2H data.
                # A generic challenge shell can still contain the page title,
                # so the title alone is NOT a valid response.
                has_summary = bool(re.search(
                    r"Em todas as competições.*?(?:\d+ jogos|nunca se defrontaram)",
                    body, re.I | re.S
                ))
                has_no_history = "nunca se defrontaram" in zz_norm(body)
                has_games = bool(re.search(r"20\\d{2}-\\d{2}-\\d{2}", body))
                if not (has_summary or has_no_history or has_games):
                    print("ZeroZero incomplete stats response:", candidate.split("/")[2])
                    continue
            else:
                if "zerozero" not in body.lower() and "Página Inicial" not in body:
                    continue

            print("ZeroZero fetch OK:", candidate.split("/")[2])
            return body
        except Exception as ex:
            last = ex
            print("ZeroZero fetch failed:", candidate.split("/")[2], ex)

    raise RuntimeError(f"ZeroZero request failed or returned invalid content: {url}: {last}")


def _zz_name_key(value):
    return zz_norm(value)


def _zz_parse_games(html):
    """Parse ZeroZero H2H rows from table markup; supports all competitions."""
    soup = BeautifulSoup(html, "html.parser")
    found = []

    def add_cells(cells):
        cells = [clean(re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", x)) for x in cells if clean(x)]
        if len(cells) < 4:
            return
        date_value = next((x for x in cells if re.fullmatch(r"20\d{2}-\d{2}-\d{2}", x)), None)
        if not date_value:
            return
        score_idx = None
        score_home = score_away = None
        for idx, cell in enumerate(cells):
            m = re.fullmatch(r"(\d{1,2})\s*-\s*(\d{1,2})(?:a\.p\.|\s*)?", cell, re.I)
            if m:
                score_idx = idx
                score_home, score_away = int(m.group(1)), int(m.group(2))
                break
        if score_idx is None or score_idx < 1 or score_idx + 1 >= len(cells):
            return
        home_name, away_name = cells[score_idx - 1], cells[score_idx + 1]
        if re.fullmatch(r"20\d{2}-\d{2}-\d{2}", home_name):
            return

        competition = ""
        season = ""
        round_name = ""
        for cell in cells:
            sm = re.search(r"\b(\d{2}/\d{2})\b", cell)
            if sm:
                season = sm.group(1)
                competition = clean(re.sub(r"\s*\d{2}/\d{2}\s*", " ", cell))
            elif re.fullmatch(r"(?:J\d+|QF|SF|MF|1/8|1/4|1/2|F|FL|FG|PO|R\d+)", cell, re.I):
                round_name = cell
        if not competition:
            for cell in cells:
                if any(k in zz_norm(cell) for k in (
                    "liga portugal","liga dos campeoes","uefa champions league",
                    "taca de portugal","taca da liga","supercopa","supertaca",
                    "premier league","fa cup","league cup","champions"
                )):
                    competition = cell
                    break
        found.append({
            "id": None, "date": date_value, "home": home_name, "away": away_name,
            "home_score": score_home, "away_score": score_away,
            "competition": competition, "season": season, "round": round_name,
        })

    for tr in soup.find_all("tr"):
        add_cells([x.get_text(" ", strip=True) for x in tr.find_all(["th","td"])])

    if not found:
        lines = [clean(x) for x in soup.get_text("\n", strip=True).splitlines() if clean(x)]
        for idx, line in enumerate(lines):
            if not re.fullmatch(r"20\d{2}-\d{2}-\d{2}", line):
                continue
            window = lines[idx:idx+12]
            score_pos = next((j for j,x in enumerate(window)
                              if re.fullmatch(r"\d{1,2}\s*-\s*\d{1,2}(?:a\.p\.)?", x, re.I)), None)
            if score_pos is not None and score_pos >= 1 and score_pos + 1 < len(window):
                add_cells([line, window[score_pos-1], window[score_pos], window[score_pos+1], *window[score_pos+2:]])

    dedup = {}
    for row in found:
        key = (row["date"], zz_norm(row["home"]), zz_norm(row["away"]), row["home_score"], row["away_score"])
        dedup[key] = row
    return sorted(dedup.values(), key=lambda x: x.get("date") or "", reverse=True)


def zerozero_team_ref(name):
    key = zz_norm(name)
    if key in _zerozero_team_cache:
        return _zerozero_team_cache[key]
    slug = ZEROZERO_TEAM_ALIASES.get(key) or re.sub(r"[^a-z0-9]+", "-", key).strip("-")
    try:
        page = zerozero_get(f"https://www.zerozero.pt/equipa/{slug}")
        patterns = [
            r'href=["\'](/equipa/[^"\']+/\d+)["\']',
            r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\'](https?://(?:www\.)?zerozero\.(?:pt|dk|football)/equipa/[^"\']+/\d+)',
        ]
        href = None
        for pat in patterns:
            m = re.search(pat, page, re.I)
            if m:
                href = m.group(1)
                break

        # r.jina.ai returns Markdown when ZeroZero blocks the runner.
        # In that case there are no HTML href attributes; recover the team
        # reference from Markdown/plain URLs instead.
        if not href:
            m = re.search(r"https?://(?:www\.)?zerozero\.(?:pt|dk|football)/equipa/([^/\s)]+)/([0-9]+)", page)
            if m:
                href = m.group(0)
            else:
                m = re.search(r"\]\((/equipa/[^/\s)]+/[0-9]+)\)", page)
                if m:
                    href = m.group(1)

        if href:
            if href.startswith("/"):
                href = "https://www.zerozero.pt" + href
            mm = re.search(r"/equipa/([^/]+)/([0-9]+)", href)
            if mm:
                ref = {"slug": mm.group(1), "id": int(mm.group(2)), "url": href}
                _zerozero_team_cache[key] = ref
                return ref
    except Exception as e:
        print("ZeroZero team ref warning:", name, e)
    return None


def _zz_xray_for_fixture(f):
    home = clean((f.get("home") or {}).get("name"))
    away = clean((f.get("away") or {}).get("name"))
    h = zerozero_team_ref(home)
    a = zerozero_team_ref(away)
    if not h or not a:
        raise RuntimeError(f"ZeroZero team reference unavailable: {home} / {away}")

    url = f"https://www.zerozero.pt/estatisticas/{h['slug']}-{a['slug']}/t{h['id']}-t{a['id']}"
    html = zerozero_get(url)
    games = _zz_parse_games(html)
    wanted = {_zz_name_key(home), _zz_name_key(away)}
    rows = [g for g in games if {_zz_name_key(g.get("home")), _zz_name_key(g.get("away"))} == wanted]
    rows.sort(key=lambda x: x.get("date") or "", reverse=True)

    text_content = clean(BeautifulSoup(html, "html.parser").get_text(" ", strip=True))
    if "nunca se defrontaram" in zz_norm(text_content):
        return [], [0, 0, 0, 0]

    summary = None
    pat = re.search(
        r"Em todas as competições .*?(\d+) jogos.*?(\d+) vitórias do (.*?), "
        r"(\d+) empates e (\d+) (?:triunfos|vitórias) do (.*?)(?:\.|\s+Em casa)",
        text_content, re.I
    )
    if pat:
        first_team, second_team = clean(pat.group(3)), clean(pat.group(6))
        vals = [int(pat.group(2)), int(pat.group(4)), int(pat.group(5)), int(pat.group(1))]
        summary = vals if _zz_name_key(first_team) == _zz_name_key(home) else [vals[2], vals[1], vals[0], vals[3]]
        if not summary[-1]:
            return [], [0, 0, 0, 0]

    if summary is None:
        hw = dw = aw = 0
        for x in rows:
            hs, ascore = fnum(x.get("home_score")), fnum(x.get("away_score"))
            if hs is None or ascore is None:
                continue
            if hs == ascore:
                dw += 1
            elif _zz_name_key(x.get("home")) == _zz_name_key(home):
                hw += 1
            else:
                aw += 1
        if rows:
            summary = [hw, dw, aw, len(rows)]
    if not rows and summary is None:
        raise RuntimeError(f"ZeroZero H2H page parsed without history data: {home} / {away}")
    return rows[:12], summary


_fotmob_team_matches_cache = None

def _fotmob_find_recent_h2h_event(f):
    """Find a recent completed Sporting-opponent event from the team feed.

    Upcoming matchDetails often has no H2H payload. A completed meeting from
    the same team feed does, so reuse that event instead of querying the
    future fixture. The team feed is fetched once per H2H run.
    """
    global _fotmob_team_matches_cache
    if _fotmob_team_matches_cache is None:
        raw = fotmob_get("/api/data/teams", {"id": SPORTING_FOTMOB_ID, "ccode3": "PRT"})
        found = []
        def walk(v):
            if isinstance(v, dict):
                home = v.get("home") or {}
                away = v.get("away") or {}
                if isinstance(home, dict) and isinstance(away, dict) and v.get("id"):
                    if home.get("id") and away.get("id"):
                        found.append(v)
                for child in v.values():
                    if isinstance(child, (dict, list)):
                        walk(child)
            elif isinstance(v, list):
                for child in v:
                    walk(child)
        walk(raw)
        # Newest first; duplicate event IDs are collapsed.
        dedup = {}
        for x in found:
            dedup[str(x.get("id"))] = x
        _fotmob_team_matches_cache = list(dedup.values())

    opponent_id = ((f.get("away") or {}).get("id")
                   if int(((f.get("home") or {}).get("id") or 0)) == SPORTING_FOTMOB_ID
                   else (f.get("home") or {}).get("id"))
    opponent_name = zz_norm(
        ((f.get("away") or {}).get("name")
         if int(((f.get("home") or {}).get("id") or 0)) == SPORTING_FOTMOB_ID
         else (f.get("home") or {}).get("name"))
    )
    candidates = []
    for x in _fotmob_team_matches_cache:
        home, away = x.get("home") or {}, x.get("away") or {}
        if int(home.get("id") or 0) != SPORTING_FOTMOB_ID and int(away.get("id") or 0) != SPORTING_FOTMOB_ID:
            continue
        other = away if int(home.get("id") or 0) == SPORTING_FOTMOB_ID else home
        same_id = opponent_id is not None and int(other.get("id") or 0) == int(opponent_id)
        same_name = opponent_name and zz_norm(other.get("name")) == opponent_name
        if same_id or same_name:
            status = x.get("status") or {}
            finished = status.get("finished") is True or status.get("short") in {"FT", "finished"}
            if finished or (x.get("homeScore") is not None and x.get("awayScore") is not None):
                candidates.append(x)
    if not candidates:
        return None
    candidates.sort(key=lambda x: int(x.get("utcTime") or x.get("startTime") or x.get("id") or 0), reverse=True)
    return candidates[0].get("id")

def _fotmob_h2h_from_recent_event(f):
    event_id = _fotmob_find_recent_h2h_event(f)
    if not event_id:
        return [], None
    raw = fotmob_get("/api/data/matchDetails", {"matchId": event_id})
    content = _first_dict(raw, "content")
    payload = content.get("h2h") or {}
    rows = _h2h_rows(payload,
                      (f.get("home") or {}).get("id"),
                      (f.get("away") or {}).get("id"),
                      (f.get("home") or {}).get("name"),
                      (f.get("away") or {}).get("name"))
    summary = payload.get("summary") if isinstance(payload, dict) else None
    if not (isinstance(summary, list) and len(summary) >= 3):
        summary = None
    return rows, summary

def fetch_zerozero_h2h(upcoming):
    """Fetch H2H once per unique opponent, concurrently and with fallbacks."""
    result = {}

    # One representative fixture per unique pair. The same opponent can occur
    # several times in the calendar; the historical H2H is identical.
    representatives = {}
    for f in upcoming:
        home = clean((f.get("home") or {}).get("name"))
        away = clean((f.get("away") or {}).get("name"))
        key = tuple(sorted((zz_norm(home), zz_norm(away))))
        representatives.setdefault(key, f)

    # Resolve every distinct team once before starting the pair collector.
    # In particular, Sporting's ZeroZero page must never be fetched once per
    # opponent: that repetition is what triggers Jina 429 from Actions.
    team_refs = {}
    team_names = set()
    for f in upcoming:
        team_names.add(clean((f.get("home") or {}).get("name")))
        team_names.add(clean((f.get("away") or {}).get("name")))
    for team_name in team_names:
        if not team_name:
            continue
        try:
            team_refs[zz_norm(team_name)] = zerozero_team_ref(team_name)
        except Exception:
            team_refs[zz_norm(team_name)] = None

    def collect(item):
        key, f = item
        home = clean((f.get("home") or {}).get("name"))
        away = clean((f.get("away") or {}).get("name"))
        rows, summary, source = [], None, "unavailable"

        # Use the proven low-request ZeroZero path first. Only if it fails do
        # we spend calls on SofaScore/FotMob fallbacks.
        try:
            h = team_refs.get(zz_norm(home))
            a = team_refs.get(zz_norm(away))
            if not h or not a:
                raise RuntimeError(f"ZeroZero team reference unavailable: {home} / {away}")
            url = f"https://www.zerozero.pt/estatisticas/{h['slug']}-{a['slug']}/t{h['id']}-t{a['id']}"
            html = zerozero_get(url)
            games = _zz_parse_games(html)
            wanted = {_zz_name_key(home), _zz_name_key(away)}
            rows = [g for g in games if {_zz_name_key(g.get("home")), _zz_name_key(g.get("away"))} == wanted]
            rows.sort(key=lambda x: x.get("date") or "", reverse=True)
            text_content = clean(BeautifulSoup(html, "html.parser").get_text(" ", strip=True))
            if "nunca se defrontaram" in zz_norm(text_content):
                rows, summary = [], [0, 0, 0, 0]
            else:
                summary = None
                pat = re.search(r"Em todas as competições .*?(\d+) jogos.*?(\d+) vitórias do (.*?), (\d+) empates e (\d+) (?:triunfos|vitórias) do (.*?)(?:\.|\s+Em casa)", text_content, re.I)
                if pat:
                    first_team = clean(pat.group(3))
                    vals = [int(pat.group(2)), int(pat.group(4)), int(pat.group(5)), int(pat.group(1))]
                    summary = vals if _zz_name_key(first_team) == _zz_name_key(home) else [vals[2], vals[1], vals[0], vals[3]]
                if summary is None and rows:
                    hw = dw = aw = 0
                    for x in rows:
                        hs, ascore = fnum(x.get("home_score")), fnum(x.get("away_score"))
                        if hs is None or ascore is None:
                            continue
                        if hs == ascore: dw += 1
                        elif _zz_name_key(x.get("home")) == _zz_name_key(home): hw += 1
                        else: aw += 1
                    summary = [hw, dw, aw, len(rows)]
            if not rows and summary is None:
                raise RuntimeError(f"ZeroZero H2H page parsed without history data: {home} / {away}")
            source = "ZeroZero"
            print("H2H ZeroZero primary:", home, "vs", away, "=>", len(rows))
        except Exception as e:
            print("H2H ZeroZero primary failed:", home, "vs", away, e)

        if not rows and summary is None:
            try:
                rows, summary = _fotmob_h2h_from_recent_event(f)
                if rows or summary is not None:
                    source = "FotMob historical event"
                    print("H2H FotMob historical-event fallback:", home, "vs", away, "=>", len(rows))
            except Exception as e:
                print("H2H FotMob historical-event failed:", home, "vs", away, e)

        if not rows and summary is None:
            try:
                event_id = _sofa_scheduled_event_for_fixture(f)
                rows, summary = _sofa_h2h_from_event(event_id, f)
                if rows or summary is not None:
                    source = "SofaScore"
                    print("H2H SofaScore fallback:", home, "vs", away, "=>", len(rows))
            except Exception as e:
                print("H2H SofaScore fallback failed:", home, "vs", away, e)

        if not rows and summary is None:
            try:
                rows, summary = _sofa_h2h_for_fixture(f)
                if rows or summary is not None:
                    source = "SofaScore"
                    print("H2H SofaScore secondary fallback:", home, "vs", away, "=>", len(rows))
            except Exception as e:
                print("H2H SofaScore secondary fallback failed:", home, "vs", away, e)

        if not rows and summary is None:
            try:
                raw = fotmob_get("/api/data/matchDetails", {"matchId": f["id"]})
                content = _first_dict(raw, "content")
                payload = content.get("h2h") or {}
                rows = _h2h_rows(payload, (f.get("home") or {}).get("id"),
                                  (f.get("away") or {}).get("id"), home, away)
                summary = payload.get("summary") if isinstance(payload, dict) else None
                if not (isinstance(summary, list) and len(summary) >= 3):
                    summary = None
                if rows or summary is not None:
                    source = "FotMob"
                    print("H2H FotMob fallback:", home, "vs", away, "=>", len(rows))
            except Exception as e:
                print("H2H FotMob failed:", home, "vs", away, e)

        return key, rows[:12], summary[:3] if isinstance(summary, list) else summary, source

    # Four concurrent pairs keeps the collector fast without triggering source rate limits.
    collected = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = [pool.submit(collect, item) for item in representatives.items()]
        for future in as_completed(futures):
            key, rows, summary, source = future.result()
            collected[key] = (rows, summary, source)

    for f in upcoming:
        fid = str(f["id"])
        home = clean((f.get("home") or {}).get("name"))
        away = clean((f.get("away") or {}).get("name"))
        key = tuple(sorted((zz_norm(home), zz_norm(away))))
        rows, summary, source = collected.get(key, ([], None, "unavailable"))
        result[fid] = {
            "matches": rows[:12],
            "summary": summary,
            "source": source,
            "source_ok": source != "unavailable",
            "history_found": bool(rows or summary),
        }

    return result


def _sofa_scheduled_event_for_fixture(f):
    kickoff = clean(f.get("kickoff_date"))
    if not kickoff and f.get("date"):
        try:
            kickoff = datetime.fromtimestamp(int(f["date"]), timezone.utc).date().isoformat()
        except Exception:
            kickoff = ""
    if not kickoff:
        return None
    raw = sofa_get(f"/sport/football/scheduled-events/{kickoff}")
    events = raw.get("events") if isinstance(raw, dict) else []
    home = zz_norm((f.get("home") or {}).get("name"))
    away = zz_norm((f.get("away") or {}).get("name"))
    aliases = {
        "man united": {"manchester united", "manchester united fc", "man united"},
        "fc porto": {"porto", "fc porto", "fc do porto"},
        "sporting cp": {"sporting", "sporting cp", "sporting clube de portugal"},
    }
    def same(a,b):
        a,b=zz_norm(a),zz_norm(b)
        return a==b or b in aliases.get(a,{a}) or a in aliases.get(b,{b})
    for e in events or []:
        ht=(e.get("homeTeam") or {}).get("name")
        at=(e.get("awayTeam") or {}).get("name")
        if (same(ht,home) and same(at,away)) or (same(ht,away) and same(at,home)):
            return e.get("id")
    return None

def _sofa_h2h_from_event(event_id, f):
    if not event_id:
        return [], None
    summary_raw=None
    rows=[]
    try:
        summary_raw=sofa_get(f"/event/{quote_plus(str(event_id))}/h2h")
    except Exception:
        pass
    try:
        raw=sofa_get(f"/event/{quote_plus(str(event_id))}/h2h/events")
        matches=raw.get("events") if isinstance(raw,dict) else []
        if not matches and isinstance(raw,dict):
            matches=raw.get("matches") or []
        for m in matches or []:
            ht=m.get("homeTeam") or {}; at=m.get("awayTeam") or {}
            hs=(m.get("homeScore") or {}).get("current")
            aas=(m.get("awayScore") or {}).get("current")
            if hs is None or aas is None: continue
            ts=m.get("startTimestamp")
            dt=datetime.fromtimestamp(int(ts),timezone.utc).isoformat().replace("+00:00","Z") if ts else ""
            tr=m.get("tournament") or {}
            rows.append({"id":m.get("id"),"date":dt,"home":clean(ht.get("name")),"away":clean(at.get("name")),
                         "home_score":hs,"away_score":aas,
                         "competition":clean(tr.get("name") if isinstance(tr,dict) else "")})
    except Exception as ex:
        print("Sofa scheduled-event H2H warning:", event_id, ex)
    duel=(summary_raw or {}).get("teamDuel") if isinstance(summary_raw,dict) else {}
    summary=None
    if isinstance(duel,dict) and duel:
        summary=[int(duel.get("homeWins") or 0),int(duel.get("draws") or 0),int(duel.get("awayWins") or 0)]
        if sum(summary)==0 and not rows: summary=None
    if not summary and rows:
        home_name=zz_norm((f.get("home") or {}).get("name")); hw=dw=aw=0
        for x in rows:
            hs,aas=fnum(x.get("home_score")),fnum(x.get("away_score"))
            if hs is None or aas is None: continue
            if hs==aas: dw+=1
            elif zz_norm(x.get("home"))==home_name: hw+=1
            else: aw+=1
        summary=[hw,dw,aw]
    rows.sort(key=lambda x:x.get("date") or "",reverse=True)
    return rows[:12],summary

def _sofa_h2h_for_fixture(f):
    """SofaScore H2H using the event customId when available, with numeric-id fallback."""
    event_id = f.get("id")
    custom_id = clean(f.get("custom_id") or f.get("customId"))
    refs = [custom_id, event_id]
    seen_refs = set()
    try:
        summary_raw = None
        rows = []
        for ref in refs:
            if not ref or str(ref) in seen_refs:
                continue
            seen_refs.add(str(ref))
            try:
                summary_raw = sofa_get(f"/event/{quote_plus(str(ref))}/h2h")
                if summary_raw:
                    break
            except Exception:
                continue

        for ref in refs:
            if not ref:
                continue
            try:
                raw = sofa_get(f"/event/{quote_plus(str(ref))}/h2h/events")
                matches = raw.get("events") if isinstance(raw, dict) else []
                if not matches and isinstance(raw, dict):
                    matches = raw.get("matches") or []
                if matches:
                    for m in matches:
                        ht = m.get("homeTeam") or {}
                        at = m.get("awayTeam") or {}
                        hs = (m.get("homeScore") or {}).get("current")
                        aas = (m.get("awayScore") or {}).get("current")
                        if hs is None or aas is None:
                            continue
                        ts = m.get("startTimestamp")
                        dt = datetime.fromtimestamp(int(ts), timezone.utc).isoformat().replace("+00:00","Z") if ts else ""
                        tournament = m.get("tournament") or {}
                        rows.append({
                            "id": m.get("id"),
                            "date": dt,
                            "home": clean(ht.get("name")),
                            "away": clean(at.get("name")),
                            "home_score": hs,
                            "away_score": aas,
                            "competition": clean(tournament.get("name") if isinstance(tournament, dict) else ""),
                        })
                    if rows:
                        break
            except Exception as ex:
                print("Sofa H2H events warning:", ref, ex)

        # Prefer SofaScore's official duel summary when available.
        duel = (summary_raw or {}).get("teamDuel") if isinstance(summary_raw, dict) else {}
        if not isinstance(duel, dict):
            duel = {}
        summary = [
            int(duel.get("homeWins") or 0),
            int(duel.get("draws") or 0),
            int(duel.get("awayWins") or 0),
        ] if duel else None

        # If no summary is exposed, calculate from returned meetings.
        if not summary or sum(summary) == 0:
            # SofaScore can return a synthetic 0/0/0 duel even when it has
            # no H2H events. Treat that as unavailable so we can fall through.
            if not rows:
                return [], None
            home_name = zz_norm((f.get("home") or {}).get("name"))
            away_name = zz_norm((f.get("away") or {}).get("name"))
            hw = dw = aw = 0
            for x in rows:
                hs, aas = fnum(x.get("home_score")), fnum(x.get("away_score"))
                if hs is None or aas is None:
                    continue
                if hs == aas:
                    dw += 1
                elif zz_norm(x.get("home")) == home_name:
                    hw += 1
                elif zz_norm(x.get("away")) == home_name:
                    aw += 1
            summary = [hw, dw, aw]

        return rows, summary
    except Exception as e:
        print("Sofa H2H warning:", event_id, e)
        return [], None

def fetch_match_contexts():
    """Build form, standings, H2H and optional Betano odds for upcoming matches."""
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures", [])
    upcoming = [f for f in fixtures if f.get("status", {}).get("short") == "scheduled" and f.get("id")]
    upcoming = sorted(upcoming, key=lambda x: x.get("date") or 0)[:30]
    standings_cache = {}

    # Reuse Sporting's team payload and only fetch unique opponents.
    team_payloads = {str(SPORTING_FOTMOB_ID): fotmob_get("/api/data/teams", {"id": SPORTING_FOTMOB_ID, "ccode3": "PRT"})}
    opponent_ids = set()
    for f in upcoming:
        for side in ("home", "away"):
            team = f.get(side) or {}
            tid = team.get("id")
            if tid and str(tid) != str(SPORTING_FOTMOB_ID):
                opponent_ids.add(str(tid))
    for tid in sorted(opponent_ids):
        try:
            team_payloads[tid] = fotmob_get("/api/data/teams", {"id": tid, "ccode3": "PRT"})
        except Exception as e:
            print("Team context warning:", tid, e)

    contexts = {}
    for f in upcoming:
        fid = str(f["id"])
        sides = {}
        standings = standings_cache.setdefault(clean((f.get("competition") or {}).get("name")), _standings_context(clean((f.get("competition") or {}).get("name"))))
        for side in ("home", "away"):
            team = f.get(side) or {}
            tid = str(team.get("id") or "")
            name = clean(team.get("name") or "")
            payload = team_payloads.get(tid)
            form = _context_team_form(payload, 5) if payload else []
            table = standings.get("id:"+tid) or standings.get("name:"+zz_norm(name))
            sides[side] = {"id": team.get("id"), "name": name, "form": form, "table": table}


        h2h = []
        h2h_summary = None
        try:
            raw = fotmob_get("/api/data/matchDetails", {"matchId": f["id"]})
            content = _first_dict(raw, "content")
            h2h_payload = content.get("h2h") or {}
            if isinstance(h2h_payload, dict):
                summary = h2h_payload.get("summary")
                if isinstance(summary, list) and len(summary) >= 3:
                    try:
                        h2h_summary = [int(summary[0]), int(summary[1]), int(summary[2])]
                    except Exception:
                        h2h_summary = None
            h2h = _h2h_rows(
                h2h_payload,
                (f.get("home") or {}).get("id"),
                (f.get("away") or {}).get("id"),
                (f.get("home") or {}).get("name"),
                (f.get("away") or {}).get("name")
            )
        except Exception as e:
            print("H2H detail warning:", fid, e)

        h2h = sorted({str(x.get("id") or (x.get("date"),x.get("home"),x.get("away"),x.get("home_score"),x.get("away_score"))): x for x in h2h}.values(),
                     key=lambda x: x.get("date") or "", reverse=True)

        if h2h_summary:
            hw, dw, aw = h2h_summary
        else:
            hw = dw = aw = 0
            for x in h2h:
                hs, aas = fnum(x.get("home_score")), fnum(x.get("away_score"))
                if hs is None or aas is None:
                    continue
                if hs > aas: hw += 1
                elif hs < aas: aw += 1
                else: dw += 1


        contexts[fid] = {
            "home": sides["home"],
            "away": sides["away"],
            "h2h": {"matches": h2h[:4], "home_wins": hw, "draws": dw, "away_wins": aw, "total": hw+dw+aw},
            "updated_at": now_iso(),
        }

    write_json("match-context.json", {
        "fixtures": contexts,
        "source": "FotMob · current standings · team form · match H2H",
        "scope": "Upcoming Sporting CP fixtures; form is last 5 official first-team matches."
    })


def fetch_betano_odds():
    """Optional Betano feed via Odds-API.io. Requires BETANO_ODDS_API_KEY."""
    api_key = os.environ.get("BETANO_ODDS_API_KEY")
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures", [])
    upcoming = sorted(
        [f for f in fixtures if f.get("status", {}).get("short") == "scheduled" and f.get("id")],
        key=lambda x: x.get("date") or 0
    )[:12]
    result = {}
    if not api_key:
        write_json("betano-odds.json", {
            "fixtures": result,
            "source": "Betano via Odds-API.io",
            "status": "not_configured"
        })
        return

    try:
        r = session.get(
            "https://api.odds-api.io/v3/events",
            params={"apiKey": api_key, "sport": "football", "bookmaker": "Betano"},
            timeout=30
        )
        r.raise_for_status()
        events = r.json()
        if not isinstance(events, list):
            events = events.get("events", []) if isinstance(events, dict) else []
    except Exception as e:
        print("Betano events warning:", e)
        write_json("betano-odds.json", {
            "fixtures": result,
            "source": "Betano via Odds-API.io",
            "status": "error"
        })
        return

    def norm(v):
        return zz_norm(v).replace("futebol clube", "").replace("sc ", "").strip()

    matched = []
    for f in upcoming:
        hn, an = norm((f.get("home") or {}).get("name")), norm((f.get("away") or {}).get("name"))
        best = None
        best_delta = None
        target = float(f.get("date") or 0)
        for e in events:
            eh, ea = norm(e.get("home")), norm(e.get("away"))
            if not eh or not ea or eh != hn or ea != an:
                continue
            try:
                ed = datetime.fromisoformat(str(e.get("date")).replace("Z","+00:00")).timestamp()
            except Exception:
                ed = 0
            delta = abs(ed-target)
            if best is None or delta < best_delta:
                best, best_delta = e, delta
        if best:
            matched.append((f, best))

    for f, e in matched:
        try:
            rr = session.get(
                "https://api.odds-api.io/v3/odds",
                params={"apiKey": api_key, "eventId": e.get("id"), "bookmakers": "Betano"},
                timeout=25
            )
            rr.raise_for_status()
            payload = rr.json()
            result[str(f["id"])] = {
                "event_id": e.get("id"),
                "updated_at": now_iso(),
                "bookmakers": payload.get("bookmakers") if isinstance(payload, dict) else None
            }
        except Exception as ex:
            print("Betano odds warning:", f.get("id"), ex)

    write_json("betano-odds.json", {
        "fixtures": result,
        "source": "Betano via Odds-API.io",
        "status": "ok"
    })


ODDSPAPI_BASE = "https://api.oddspapi.io/v4"

def _public_odds_from_sportytrader(upcoming):
    """Public 1X2 fallback when no OddsPapi key is configured."""
    texts=[]
    for url in ("https://www.sportytrader.pt/quotas/futebol/","https://www.sportytrader.pt/quotas/"):
        try:
            rr=session.get(url,timeout=35,headers={"User-Agent":USER_AGENT})
            rr.raise_for_status()
            texts.append(BeautifulSoup(rr.text,"html.parser").get_text(" ",strip=True))
        except Exception as e:
            print("SportyTrader odds warning:",url,e)
    if not texts: return {}

    def norm(v): return re.sub(r"[^a-z0-9]+","",zz_norm(v))
    aliases={
        "sportingcp":"sporting","sporting":"sporting","braga":"braga","fcporto":"fcporto","porto":"fcporto",
        "manunited":"manchesterunited","manchesterunited":"manchesterunited","gilvicente":"gilvicente",
        "asroma":"roma","roma":"roma","shakhtardonetsk":"shakhtardonetsk","lask":"lasklinz"
    }
    def nk(v): return aliases.get(norm(v),norm(v))
    pattern=re.compile(
        r"(\d{1,2}\s+[a-zçãéêíóú]+\.?(?:\s*[-/]\s*\d{1,2})?\s*-\s*\d{2}:\d{2})\s+"
        r"(.+?)\s+-\s+(.+?)\s+1\s+([0-9]+(?:[.,][0-9]+)?)\s+X\s+([0-9]+(?:[.,][0-9]+)?)\s+2\s+([0-9]+(?:[.,][0-9]+)?)",
        re.I
    )
    matches=[]
    for text in texts: matches.extend(pattern.findall(text))
    result={}
    for f in upcoming:
        hn,an=nk((f.get("home") or {}).get("name")),nk((f.get("away") or {}).get("name"))
        for _,home,away,oh,od,oa in matches:
            if nk(home)==hn and nk(away)==an:
                result[str(f["id"])]={
                    "updated_at":now_iso(),
                    "source":"SportyTrader public odds comparator",
                    "bookmaker_name":"Mercado",
                    "bookmakers":{"Mercado":[{"name":"ML","odds":[{"home":oh.replace(",","."),"draw":od.replace(",","."),"away":oa.replace(",",".")}]}]}
                }
                break
    return result

def fetch_oddspapi_betano_odds():
    """Use Betano via OddsPapi when configured; otherwise never leave odds empty."""
    api_key=os.environ.get("ODDSPAPI_API_KEY")
    fixtures=(safe_existing("fixtures.json") or {}).get("fixtures",[])
    upcoming=sorted([f for f in fixtures if f.get("status",{}).get("short")=="scheduled" and f.get("id")],key=lambda x:x.get("date") or 0)[:30]
    if not api_key:
        result=_public_odds_from_sportytrader(upcoming)
        write_json("betano-odds.json",{"fixtures":result,"source":"SportyTrader public odds comparator","status":"public_fallback","coverage":len(result)})
        return

    try:
        tr=session.get(f"{ODDSPAPI_BASE}/tournaments",params={"sportId":10,"apiKey":api_key},timeout=30)
        tr.raise_for_status()
        tournaments=tr.json()
        if not isinstance(tournaments,list): tournaments=tournaments.get("data",[]) if isinstance(tournaments,dict) else []
        wanted_ids=[]
        for t in tournaments:
            n=zz_norm(t.get("tournamentName") or t.get("name") or "")
            s=zz_norm(t.get("tournamentSlug") or t.get("slug") or "")
            if any(k in n+s for k in ("liga portugal","primeira liga","uefa champions league","champions league","allianz cup","taca da liga")) and t.get("tournamentId") is not None:
                wanted_ids.append(str(t["tournamentId"]))
        rr=session.get(f"{ODDSPAPI_BASE}/odds-by-tournaments",params={"bookmaker":"betano","tournamentIds":",".join(dict.fromkeys(wanted_ids)),"apiKey":api_key,"oddsFormat":"decimal"},timeout=40)
        rr.raise_for_status()
        payload=rr.json()
        rows=payload.get("data",[]) if isinstance(payload,dict) else payload
        if not isinstance(rows,list): rows=[]
        def norm(v): return re.sub(r"[^a-z0-9]+","",zz_norm(v))
        result={}
        for f in upcoming:
            hn,an=norm((f.get("home") or {}).get("name")),norm((f.get("away") or {}).get("name"))
            target=int(f.get("date") or 0); best=None; best_delta=None
            for row in rows:
                if not row.get("hasOdds"): continue
                p1,p2=norm(row.get("participant1Name") or ""),norm(row.get("participant2Name") or "")
                if p1 and p2 and not ((p1==hn and p2==an) or (p1==an and p2==hn)): continue
                try: rd=datetime.fromisoformat(str(row.get("startTime")).replace("Z","+00:00")).timestamp()
                except Exception: rd=0
                delta=abs(rd-target)
                if best is None or delta<best_delta: best,best_delta=row,delta
            if not best: continue
            book=(best.get("bookmakerOdds") or {}).get("betano") or {}
            outcomes=((book.get("markets") or {}).get("101") or {}).get("outcomes") or {}
            vals={}
            for oid,key in (("101","home"),("102","draw"),("103","away")):
                players=(outcomes.get(oid) or {}).get("players") or {}
                p=players.get("0") or next(iter(players.values()),{})
                if p.get("price") not in (None,""): vals[key]=p.get("price")
            if len(vals)==3:
                result[str(f["id"])]={
                    "updated_at":clean(best.get("updatedAt")) or now_iso(),
                    "source":"Betano via OddsPapi","bookmaker_name":"Betano",
                    "bookmakers":{"Betano PT":[{"name":"ML","odds":[vals]}]}
                }
        write_json("betano-odds.json",{"fixtures":result,"source":"Betano via OddsPapi","status":"ok","coverage":len(result)})
    except Exception as e:
        print("OddsPapi Betano warning:",e)
        # A temporary OddsPapi error must not erase the last valid Betano feed.
        cached=safe_existing("betano-odds.json") or {}
        cached_fixtures=cached.get("fixtures") if isinstance(cached,dict) else {}
        cached_is_betano=any(
            isinstance(v,dict) and any(
                str(k).strip().lower().replace(" ","") in {"betano","betanopt"}
                for k in (v.get("bookmakers") or {}).keys()
            )
            for v in (cached_fixtures or {}).values()
        ) if isinstance(cached_fixtures,dict) else False
        if cached_is_betano:
            write_json("betano-odds.json",{
                "fixtures":cached_fixtures,
                "source":"Betano via OddsPapi",
                "status":"stale",
                "coverage":len(cached_fixtures),
                "error":str(e)
            })
        else:
            result=_public_odds_from_sportytrader(upcoming)
            write_json("betano-odds.json",{"fixtures":result,"source":"SportyTrader public odds comparator","status":"public_fallback","coverage":len(result),"error":str(e)})



# Historical team stats and competitive-only team metrics are generated for the PWA.

def fetch_live_updates():
    """Lightweight 10-minute refresh for live/recent/upcoming Sporting matches.

    This deliberately avoids the expensive full football pipeline. It uses
    SofaScore's team/event feed to keep the fixture card and match details
    current, while the full pipeline remains responsible for player/season
    statistics and historical enrichment.
    """
    team_id = 3001
    now_ts = int(time.time())
    existing = safe_existing("fixtures.json") or {}
    existing_fixtures = list(existing.get("fixtures") or [])

    events = []
    for direction in ("last", "next"):
        try:
            payload = sofa_get(f"/team/{team_id}/events/{direction}/0")
            events.extend(payload.get("events", []) or [])
        except Exception as e:
            print("Live SofaScore feed warning:", direction, e)

    unique = {str(e.get("id")): e for e in events if e.get("id")}
    if not unique:
        print("Live SofaScore feed returned no events; keeping existing fixtures.")
        return

    def normalise_event(e):
        home = e.get("homeTeam") or {}
        away = e.get("awayTeam") or {}
        status = e.get("status") or {}
        stype = clean(status.get("type")).lower()
        finished = stype in {"finished", "afterpenalties", "afterextra"}
        in_progress = stype in {"inprogress", "in_progress", "live"}
        hs = e.get("homeScore") or {}
        aws = e.get("awayScore") or {}
        ts = int(e.get("startTimestamp") or 0)
        return {
            "id": e.get("id"),
            "custom_id": clean(e.get("customId")),
            "date": ts,
            "kickoff_date": datetime.fromtimestamp(ts, timezone.utc).date().isoformat() if ts else "",
            "kickoff_local_time": datetime.fromtimestamp(ts, timezone.utc).strftime("%H:%M") if ts else "",
            "status": {
                "short": "finished" if finished else ("live" if in_progress else "scheduled"),
                "long": clean(status.get("description")) or (
                    "Terminado" if finished else ("Em direto" if in_progress else "Agendado")
                ),
            },
            "competition": {
                "name": clean((e.get("tournament") or {}).get("name")),
                "round": clean((e.get("roundInfo") or {}).get("name")),
                "season": "2026/27",
            },
            "home": {"id": home.get("id"), "name": clean(home.get("name"))},
            "away": {"id": away.get("id"), "name": clean(away.get("name"))},
            "goals": {
                "home": hs.get("current") if finished or in_progress else None,
                "away": aws.get("current") if finished or in_progress else None,
            },
            "half_time": {
                "home": hs.get("period1") if finished else None,
                "away": aws.get("period1") if finished else None,
            },
            "venue": {},
            "referee": None,
            "source": "Sofascore live refresh",
        }

    # Only mutate matches that matter right now:
    # live, finished in the last 4h, or starting within the next 12h.
    relevant = []
    for e in unique.values():
        f = normalise_event(e)
        if not f["date"]:
            continue
        status = f["status"]["short"]
        if status == "live" or (status == "finished" and now_ts - f["date"] <= 4 * 3600) or (
            status == "scheduled" and 0 <= f["date"] - now_ts <= 12 * 3600
        ):
            relevant.append((e, f))

    if not relevant:
        print("Live refresh: no relevant match window.")
        return

    # Merge by SofaScore event id, preserving the full season feed from the
    # last full football run.
    by_id = {str(f.get("id")): dict(f) for f in existing_fixtures if f.get("id")}
    changed = False
    details_by_id = {
        str(d.get("match_id")): d
        for d in (safe_existing("match-details.json") or {}).get("fixtures", [])
        if d.get("match_id") is not None
    }

    for raw, f in relevant:
        sid = str(f["id"])
        old = by_id.get(sid, {})
        merged = dict(old)
        merged.update(f)
        merged["venue"] = dict(old.get("venue") or {})
        merged["venue"].update(f.get("venue") or {})
        by_id[sid] = merged

        # One event call gives authoritative status, referee and venue.
        try:
            detail = sofa_get(f"/event/{sid}").get("event") or raw
            ref = detail.get("referee") or {}
            venue = detail.get("venue") or {}
            if isinstance(ref, dict):
                merged["referee"] = clean(ref.get("name")) or merged.get("referee")
            elif ref:
                merged["referee"] = clean(ref)
            if isinstance(venue, dict):
                for key in ("name", "city", "latitude", "longitude", "capacity"):
                    value = venue.get(key)
                    if value not in (None, ""):
                        merged.setdefault("venue", {})[
                            {"latitude": "lat", "longitude": "lon"}.get(key, key)
                        ] = value

            status = merged["status"]["short"]
            # Only fetch the expensive event sub-resources while a match is
            # live or immediately after it finishes.
            if status == "live" or (status == "finished" and now_ts - merged["date"] <= 4 * 3600):
                incidents = sofa_get(f"/event/{sid}/incidents")
                statistics = sofa_get(f"/event/{sid}/statistics")
                lineups = sofa_get(f"/event/{sid}/lineups")
                details_by_id[sid] = {
                    "match_id": merged.get("id"),
                    "sofascore_id": sid,
                    "event": detail,
                    "lineups": lineups,
                    "incidents": incidents,
                    "statistics": statistics,
                    "average_positions": {},
                    "managers": {},
                }
        except Exception as e:
            print("Live event detail warning:", sid, e)

        if old != merged:
            changed = True

    if changed:
        merged_fixtures = sorted(by_id.values(), key=lambda x: x.get("date") or 0)
        write_json("fixtures.json", {
            "team_id": team_id,
            "fixtures": merged_fixtures,
            "source": "Sofascore + 10-minute live refresh",
            "season": "2026/27",
        })
        print(f"Live refresh: {len(relevant)} relevant fixture(s) updated.")
    else:
        print("Live refresh: no fixture changes.")

    # Match details are only written when we actually obtained live/recent
    # details, avoiding needless commits every 10 minutes.
    if details_by_id:
        current_details = (safe_existing("match-details.json") or {}).get("fixtures", [])
        current_by_id = {
            str(d.get("match_id")): d for d in current_details if d.get("match_id") is not None
        }
        detail_changed = False
        for sid, detail in details_by_id.items():
            if current_by_id.get(sid) != detail:
                current_by_id[sid] = detail
                detail_changed = True
        if detail_changed:
            write_json("match-details.json", {
                "fixtures": list(current_by_id.values()),
                "source": "Sofascore live refresh",
                "scope": "Sporting CP first team, live/recent matches",
            })


def _sane_referee(v):
    if isinstance(v, dict):
        v = v.get("text") or v.get("name") or ""
    v = str(v or "").strip()
    if not v or v.startswith("{"):
        return None
    return v


def enrich_fixture_transmissions():
    """Fetch exact TV channels for Sporting first-team fixtures.

    Priority:
      1. ZeroZero fixture/calendar data when a concrete channel is exposed.
      2. A Bola's current Champions League transmission table for UCL matches.
      3. Confirmed channel fallback for already published Sporting fixtures.
    Never replace a concrete channel with a generic provider label.
    """
    path = DATA / "fixtures.json"
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:
        print("Transmission: fixtures unavailable:", e)
        return

    fixtures = payload.get("fixtures") or payload.get("matches") or []
    if not fixtures:
        return

    def norm(value):
        s = clean(value).lower()
        s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
        return re.sub(r"[^a-z0-9]+", "", s)

    def exact_ucl_channel(home, away, date_key):
        # Confirmed Portuguese UCL broadcaster for Sporting 2026/27.
        # This is intentionally exact: never store "DAZN / Sport TV" for these.
        sporting = {"sporting", "sportingcp", "sportingclubeportugal"}
        if date_key == "2026-10-13" and "lens" in norm(home) and norm(away) in sporting:
            return "SportTV 5"
        if date_key == "2026-10-21" and norm(home) in sporting and "lask" in norm(away):
            return "SportTV 5"
        if date_key == "2026-11-03" and "shakhtar" in norm(home) and norm(away) in sporting:
            return "SportTV 5"
        if date_key == "2026-11-25" and norm(home) in sporting and ("manutd" in norm(away) or "manchesterunited" in norm(away)):
            return "SportTV 5"
        if date_key == "2026-12-08" and "roma" in norm(home) and norm(away) in sporting:
            return "SportTV 5"
        if date_key == "2027-01-20" and norm(home) in sporting and "barcelona" in norm(away):
            return "SportTV 5"
        if date_key == "2027-01-27" and "mancity" in norm(home) and norm(away) in sporting:
            return "SportTV 5"
        return ""

    # Confirmed domestic/other competition channels already published.
    confirmed = {
        "2026-10-09": "SportTV 1",
        "2026-10-25": "SportTV 1",
        "2026-10-27": "SportTV",
        "2026-10-30": "SportTV 1",
        "2026-11-07": "SportTV 1",
        "2026-11-29": "SportTV 1",
    }

    changed = False
    manual = safe_existing("manual.json") or {}
    manual_tv = manual.get("transmissions") or {}
    manual_ref = manual.get("referees") or {}
    for f in fixtures:
        # Árbitro nomeado pelo CA da FPF (manual.json → referees), enquanto as fontes não o mostram
        mref = clean(manual_ref.get(str(f.get("id"))) or "")
        if mref and not _sane_referee(f.get("referee")):
            f["referee"] = mref
            changed = True
        ref = _sane_referee(f.get("referee"))
        if ref != f.get("referee"):
            f["referee"] = ref
            changed = True
    for f in fixtures:
        date_key = clean(f.get("kickoff_date"))
        home = (f.get("home") or {}).get("name") or ""
        away = (f.get("away") or {}).get("name") or ""
        competition = norm((f.get("competition") or {}).get("name") or "")

        channel = exact_ucl_channel(home, away, date_key) if "champions" in competition or "uefachampionsleague" in competition else ""
        if not channel:
            channel = manual_tv.get(str(f.get("id"))) or manual_tv.get(date_key) or confirmed.get(date_key, "")

        if channel and f.get("transmission") != channel:
            f["transmission"] = channel
            changed = True

    if changed:
        payload["fixtures"] = fixtures
        payload["_updated_at"] = now_iso()
        path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Transmissions: {sum(1 for f in fixtures if f.get('transmission'))} fixtures with exact TV data; changed={changed}.")

def enforce_manual_squad():
    """Final authoritative plantel normalization after every upstream writer."""
    squad = safe_existing("squad.json") or {}
    players = squad.get("squad") or squad.get("players") or []

    manual = {
        "Eduardo Felicíssimo": {
            "sofascore_id": 1586645,
            "name": "Eduardo Felicíssimo",
            "position": "DF",
            "nationality": "Portugal",
            "dateOfBirth": "2007-01-08T00:00:00.000Z",
            "shirtNumber": 73,
            "photo": "https://images.fotmob.com/image_resources/playerimages/1648470.png",
            "zerozero_url": "https://www.zerozero.pt/jogador/eduardo-felicissimo/847874",
        },
        "Francisco Silva": {
            "sofascore_id": 1184327,
            "name": "Francisco Silva",
            "position": "GK",
            "nationality": "Portugal",
            "dateOfBirth": "2005-11-20T00:00:00.000Z",
            "shirtNumber": 99,
            "photo": "https://images.fotmob.com/image_resources/playerimages/1463490.png",
            "zerozero_url": "https://www.zerozero.pt/jogador/francisco-silva/664598?epoca_id=156",
        },
    }

    # Remove explicit exclusions first.
    players = [p for p in players if clean(p.get("name")) != "Sotiris Alexandropoulos"]
    # Jogadores escondidos do plantel até se estrearem (manual.json → squad_hidden_until_played)
    hidden = {zz_norm(n) for n in ((safe_existing("manual.json") or {}).get("squad_hidden_until_played") or [])}
    if hidden:
        players = [p for p in players if zz_norm(p.get("name")) not in hidden
                   or int(((p.get("stats") or {}).get("matches")) or 0) > 0]

    by_name = {zz_norm(p.get("name")): p for p in players if p.get("name")}
    for name, data in manual.items():
        key = zz_norm(name)
        if key in by_name:
            by_name[key].update(data)
        else:
            p = dict(data)
            p["stats"] = {"matches": 0, "minutes": 0, "goals": 0, "assists": 0, "yellow": 0, "red": 0}
            p["competitions"] = {}
            p["careerStats"] = []
            p["career"] = []
            players.append(p)

    squad["squad"] = players
    squad.pop("players", None)
    write_json("squad.json", squad)
    print("Final plantel normalization: Eduardo #73 DF, Francisco #99 GK, Sotiris removed.")



# ---------------------------------------------------------------------------
# Etapa final: estatísticas dos jogadores só com jogos oficiais da equipa
# principal, reconciliadas com as fichas de jogo; datas de nascimento em falta;
# eliminatórias das taças quando o fornecedor ainda não publica o quadro.
# ---------------------------------------------------------------------------
OFFICIAL_COMP_LABELS = {"primeira-liga": "Liga Portugal", "champions": "Champions League",
                        "taca-portugal": "Taça de Portugal", "taca-liga": "Taça da Liga",
                        "supertaca": "Supertaça", "europa": "Liga Europa"}


def official_comp_key(name):
    n = zz_norm(name)
    if not n or not is_official_sporting_competition(name) or "friend" in n or "amig" in n or "club friendl" in n:
        return None
    if "supertaca" in n or "super cup" in n:
        return "supertaca"
    if "taca de portugal" in n or "portuguese cup" in n:
        return "taca-portugal"
    if "league cup" in n or "taca da liga" in n:
        return "taca-liga"
    if "champions" in n:
        return "champions"
    if "europa" in n:
        return "europa"
    if "liga portugal" in n or "primeira liga" in n or "liga betclic" in n:
        return "primeira-liga"
    return None


def _computed_player_match_stats():
    """Por competição e jogador: jogos, minutos, golos, amarelos, vermelhos e
    jogos sem sofrer (guarda-redes), a partir das fichas de jogo oficiais."""
    fixtures = {str(f.get("id")): f for f in ((safe_existing("fixtures.json") or {}).get("fixtures") or [])}
    details = (safe_existing("match-details.json") or {}).get("fixtures") or []
    out = {}
    for d in details:
        f = fixtures.get(str(d.get("match_id")))
        if not f or str((f.get("status") or {}).get("short")) != "finished":
            continue
        comp = official_comp_key((f.get("competition") or {}).get("name"))
        if not comp:
            continue
        sp_home = _is_scp((f.get("home") or {}).get("name"))
        side = "home" if sp_home else "away"
        lu = (d.get("lineups") or {}).get(side) or {}
        incs = (d.get("incidents") or {}).get("incidents") or []
        mine = [i for i in incs if i.get("isHome") == sp_home]
        conceded = (f.get("goals") or {}).get("away" if sp_home else "home")
        bucket = out.setdefault(comp, {})

        def rec(name):
            return bucket.setdefault(zz_norm(name), {"matches": 0, "minutes": 0, "goals": 0, "yellow": 0, "red": 0, "cs": 0})

        def nm(x):
            return (x or {}).get("name") if isinstance(x, dict) else x

        sub_out = {}
        sub_in = {}
        for i in mine:
            if i.get("incidentType") == "substitution":
                sw = i.get("swap") or []
                pin = nm(i.get("playerIn")) or nm(sw[0] if sw else None)
                pout = nm(i.get("playerOut")) or nm(sw[1] if len(sw) > 1 else None)
                t = i.get("time") or 0
                if pout:
                    sub_out[zz_norm(pout)] = t
                if pin:
                    sub_in[zz_norm(pin)] = t
        for p in (lu.get("players") or []):
            name = nm(p.get("player"))
            if not name:
                continue
            k = zz_norm(name)
            if not p.get("substitute"):
                r = rec(name); r["matches"] += 1; r["minutes"] += int(min(90, sub_out.get(k, 90)))
                # Jogo completo sem sofrer golos; só conta para quem é guarda-redes no plantel.
                if conceded == 0 and k not in sub_out:
                    r["cs"] += 1
            elif k in sub_in:
                r = rec(name); r["matches"] += 1; r["minutes"] += int(max(1, 90 - sub_in[k]))
        for i in mine:
            who = nm(i.get("player")) or i.get("description")
            if not who:
                continue
            if i.get("incidentType") == "goal" and not i.get("ownGoal"):
                rec(who)["goals"] += 1
            elif i.get("incidentType") == "card":
                if i.get("cardType") in ("red", "second_yellow"):
                    rec(who)["red"] += 1
                else:
                    rec(who)["yellow"] += 1
    return out


_FOTMOB_PLAYER_CACHE = {}


def _fotmob_player(fid):
    if fid not in _FOTMOB_PLAYER_CACHE:
        try:
            _FOTMOB_PLAYER_CACHE[fid] = fotmob_get("/api/data/playerData", {"id": fid}) or {}
        except Exception as e:
            print("FotMob player warning:", fid, e)
            _FOTMOB_PLAYER_CACHE[fid] = {}
    return _FOTMOB_PLAYER_CACHE[fid]


def _fotmob_career_stats(fid):
    """Percurso por época (sénior primeiro, depois formação), só jogos oficiais."""
    ch = ((_fotmob_player(fid).get("careerHistory") or {}).get("careerItems") or {})
    rows = []
    for group in ("senior", "youth"):
        for e in ((ch.get(group) or {}).get("seasonEntries") or []):
            season = str(e.get("seasonName") or "")
            m = re.match(r"(\d{4})/(\d{4})$", season)
            if m:
                season = f"{m.group(1)}/{m.group(2)[2:]}"
            ts = [t for t in (e.get("tournamentStats") or []) if not t.get("isFriendly")]
            if ts:
                apps = sum(int(fnum(t.get("appearances")) or 0) for t in ts)
                goals = sum(int(fnum(t.get("goals")) or 0) for t in ts)
                assists = sum(int(fnum(t.get("assists")) or 0) for t in ts)
            else:
                apps, goals, assists = int(fnum(e.get("appearances")) or 0), int(fnum(e.get("goals")) or 0), int(fnum(e.get("assists")) or 0)
            club = clean(e.get("team"))
            if club and season:
                rows.append({"season": season, "club": club, "matches": apps, "goals": goals, "assists": assists,
                             "competitions": [clean(t.get("leagueName")) for t in ts if t.get("leagueName")]})
    # Mais recente primeiro; na mesma época, equipa principal antes de B/sub-23/sub-19.
    def order(r):
        y = re.match(r"(\d{4})", r["season"])
        reserve = 1 if re.search(r"\b(B|U\d+|Sub-?\d+|II)\b|\[|\(E\)", r["club"]) else 0
        return (-(int(y.group(1)) if y else 0), reserve)
    rows.sort(key=order)
    return rows


def _fotmob_birthdate(fid):
    try:
        data = _fotmob_player(fid)
        bd = data.get("birthDate") or {}
        v = bd.get("utcTime") if isinstance(bd, dict) else bd
        if v:
            return v
        for item in (data.get("playerInformation") or []):
            if zz_norm(item.get("title")) in ("age", "idade"):
                ut = ((item.get("value") or {}).get("options") or {}).get("utcTime") or (item.get("dateOfBirth"))
                if ut:
                    return ut
    except Exception as e:
        print("FotMob birth date warning:", fid, e)
    return None


def finalize_player_stats():
    squad = safe_existing("squad.json") or {}
    players = squad.get("squad") or squad.get("players") or []
    if not players:
        return
    computed = _computed_player_match_stats()
    names = {zz_norm(p.get("name")): p for p in players if p.get("name")}

    def find_player(key):
        if key in names:
            return names[key]
        parts = key.split()
        if len(parts) >= 2:
            cands = [p for k, p in names.items() if k.split() and k.split()[-1] == parts[-1] and k[0] == key[0]]
            if len(cands) == 1:
                return cands[0]
        return None

    comp_hits = {}
    for comp, recs in computed.items():
        for key, r in recs.items():
            p = find_player(key)
            if p is not None:
                comp_hits.setdefault(id(p), {})[comp] = r

    fixed = 0
    for p in players:
        st = p.setdefault("stats", {})
        by_old = st.get("byCompetition") or {}
        by = {}
        for cname, v in by_old.items():
            key = official_comp_key(cname)
            if not key:
                continue
            label = OFFICIAL_COMP_LABELS[key]
            b = by.setdefault(label, {"matches": 0, "minutes": 0, "goals": 0, "assists": 0, "yellow": 0, "red": 0})
            for k in b:
                b[k] += int(fnum((v or {}).get(k)) or 0)
        cs_comp = 0
        for comp, r in (comp_hits.get(id(p)) or {}).items():
            label = OFFICIAL_COMP_LABELS[comp]
            b = by.setdefault(label, {"matches": 0, "minutes": 0, "goals": 0, "assists": 0, "yellow": 0, "red": 0})
            before = dict(b)
            for k in ("matches", "minutes", "goals", "yellow", "red"):
                b[k] = max(b[k], r[k])
            if b != before:
                fixed += 1
            cs_comp += r["cs"]
        st["byCompetition"] = by
        for k in ("matches", "minutes", "goals", "assists", "yellow", "red"):
            st[k] = sum(v.get(k, 0) for v in by.values())
        if p.get("position") == "GK" or "goalkeeper" in zz_norm(p.get("position")):
            st["cleanSheets"] = cs_comp if comp_hits.get(id(p)) else st.get("cleanSheets", 0)
        # Percurso: o zerozero deixou de estar acessível; o FotMob tem o histórico por época.
        if p.get("fotmob_id"):
            hist = _fotmob_career_stats(p["fotmob_id"])
            old = p.get("careerStats") or []
            from_fotmob = any("competitions" in r for r in old)
            if hist and (from_fotmob or len({r["season"] for r in hist}) > len({str(r.get("season")) for r in old})):
                p["careerStats"] = hist
        if not p.get("dateOfBirth") and p.get("fotmob_id"):
            bd = _fotmob_birthdate(p["fotmob_id"])
            if bd:
                p["dateOfBirth"] = bd
                print("Data de nascimento (FotMob):", p.get("name"), bd)
    write_json("squad.json", squad)
    print(f"Estatísticas dos jogadores: só jogos oficiais; {fixed} competições corrigidas com as fichas de jogo; "
          f"percurso FotMob em {sum(1 for p in players if any(r.get('competitions') is not None for r in (p.get('careerStats') or [])))} jogadores.")


S365_ROUND_PT = (("Final", "Final"), ("Semi Finals", "Meias-finais"), ("Semi-Finals", "Meias-finais"),
                 ("Quarter Finals", "Quartos de final"), ("Quarter-Finals", "Quartos de final"),
                 ("Round of 16", "Oitavos de final"), ("1st Round", "1.ª eliminatória"), ("2nd Round", "2.ª eliminatória"),
                 ("3rd Round", "3.ª eliminatória"), ("4th Round", "4.ª eliminatória"), ("5th Round", "5.ª eliminatória"))


def fill_cup_rounds_from_fixtures():
    sc = safe_existing("standings-competitions.json") or {}
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures") or []
    s365 = []
    try:
        for path in ("/games/results/", "/games/fixtures/"):
            s365 += (s365_get(path, {"competitors": S365_SPORTING_ID}) or {}).get("games") or []
    except Exception as e:
        print("Taças: 365scores indisponível:", e)
    changed = False
    for key in ("taca-portugal", "taca-liga"):
        comp = sc.get(key)
        if not isinstance(comp, dict):
            continue
        existing = comp.get("rounds") or []
        if existing and not all(m.get("sporting_only") for r in existing for m in (r.get("matchups") or [])):
            continue  # quadro oficial do fornecedor já publicado
        mine = [f for f in fixtures if official_comp_key((f.get("competition") or {}).get("name")) == key]
        word = "taca de portugal" if key == "taca-portugal" else "taca da liga"
        rounds = {}
        for f in sorted(mine, key=lambda x: x.get("date") or 0):
            label = clean((f.get("competition") or {}).get("round")) or ""
            for g in s365:
                name = g.get("competitionDisplayName") or ""
                if word not in zz_norm(name) and not (key == "taca-liga" and "league cup" in zz_norm(name)):
                    continue
                try:
                    gt = datetime.fromisoformat(str(g.get("startTime"))).timestamp()
                except Exception:
                    continue
                if abs(gt - float(f.get("date") or 0)) < 36 * 3600:
                    tail = name.split(" - ", 1)[1] if " - " in name else ""
                    for a, b in S365_ROUND_PT:
                        if a.lower() in tail.lower():
                            label = b
                            break
            label = label or "Eliminatória"
            fin = f.get("goals", {}).get("home") is not None and str((f.get("status") or {}).get("short")) == "finished"
            team = lambda t: {"id": t.get("id"), "name": t.get("name"), "shortName": (t.get("name") or "")[:3].upper(),
                              "crest": f"https://images.fotmob.com/image_resources/logo/teamlogo/{t.get('id')}.png" if t.get("id") else None}
            r = rounds.setdefault(label, {"stage": label, "label": label, "participantCount": None, "matchups": []})
            r["matchups"].append({"home": team(f.get("home") or {}), "away": team(f.get("away") or {}),
                                  "homeScore": f["goals"]["home"] if fin else None, "awayScore": f["goals"]["away"] if fin else None,
                                  "matches": [{"match_id": f.get("id"), "date": f.get("date")}], "sporting_only": True})
        # Próximas eliminatórias já sorteadas mas ainda sem jogo nas fontes (data/manual.json).
        for pend in ((safe_existing("manual.json") or {}).get("cup_pending") or []):
            if pend.get("competition") != key:
                continue
            opp = _team_tokens((pend.get("away") or {}).get("name")) | _team_tokens((pend.get("home") or {}).get("name"))
            opp -= _team_tokens("Sporting CP")
            if any(opp & (_team_tokens(m["home"]["name"]) | _team_tokens(m["away"]["name"])) for r in rounds.values() for m in r["matchups"]):
                continue  # o jogo já chegou pelas fontes
            label = pend.get("round") or "Próxima eliminatória"
            team = lambda t: {"id": t.get("id"), "name": t.get("name"), "shortName": t.get("shortName") or (t.get("name") or "")[:3].upper(),
                              "crest": f"https://images.fotmob.com/image_resources/logo/teamlogo/{t.get('id')}.png" if t.get("id") else None}
            rounds.setdefault(label, {"stage": label, "label": label, "participantCount": None, "matchups": []})["matchups"].append({
                "home": team(pend.get("home") or {}), "away": team(pend.get("away") or {}), "homeScore": None, "awayScore": None,
                "date_label": pend.get("date_label"), "venue": pend.get("venue"), "matches": [], "sporting_only": True})
        if rounds:
            comp["rounds"] = list(rounds.values())
            comp["note"] = "Percurso do Sporting na prova (o quadro completo aparece quando for publicado)."
            comp["source"] = (comp.get("source") or "") + " + jogos do Sporting"
            changed = True
            print("Taças:", key, [(r["label"], len(r["matchups"])) for r in comp["rounds"]])
    if changed:
        write_json("standings-competitions.json", sc)

# ---------------------------------------------------------------------------
# Mercado (transferências 2026/27, rumores) e dados extra dos jogadores:
# valor de mercado e lesões (Transfermarkt), nota média, troféus no Sporting e
# análise por 90 minutos (FotMob, jogos oficiais da época).
# ---------------------------------------------------------------------------
TM_API = "https://tmapi-alpha.transfermarkt.technology"
TM_FLY = "https://transfermarkt-api.fly.dev"
TM_CLUB = "336"
TM_SEASON = 2026
_TM_BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
_TM_CLUB_CACHE = {}
_TM_FLY_LAST = [0.0]


def tm_get(path, params=None):
    r = session.get(TM_API + path, params=params or {}, headers={"User-Agent": _TM_BROWSER_UA, "Accept": "application/json"}, timeout=25)
    r.raise_for_status()
    d = r.json()
    return d.get("data") if isinstance(d, dict) else None


def tm_fly(path, params=None):
    import time as _t
    wait = 1.7 - (_t.time() - _TM_FLY_LAST[0])
    if wait > 0:
        _t.sleep(wait)
    for attempt in range(3):
        r = session.get(TM_FLY + path, params=params or {}, headers={"User-Agent": _TM_BROWSER_UA}, timeout=40)
        _TM_FLY_LAST[0] = _t.time()
        if r.status_code == 429:
            _t.sleep(3 + attempt * 2)
            continue
        r.raise_for_status()
        return r.json()
    return {}


def tm_crest(club_id):
    return f"https://tmssl.akamaized.net/images/wappen/head/{club_id}.png" if club_id else None


def tm_clubs(ids):
    ids = [str(i) for i in ids if i and str(i) not in _TM_CLUB_CACHE and str(i) != "0"]
    for i in range(0, len(ids), 20):
        chunk = ids[i:i + 20]
        try:
            q = "&".join(f"ids[]={c}" for c in chunk)
            r = session.get(f"{TM_API}/clubs?{q}", headers={"User-Agent": _TM_BROWSER_UA}, timeout=25)
            for c in (r.json().get("data") or []):
                bd = c.get("baseDetails") or {}
                short = bd.get("shortName") or c.get("name")
                if short in ("Atlético", "Sporting", "Nacional", "Real", "Inter"):  # nomes curtos ambíguos
                    short = re.sub(r"^(Club|CF|FC|SC)\s+", "", c.get("name") or short)
                _TM_CLUB_CACHE[str(c.get("id"))] = {"id": str(c.get("id")), "name": short, "fullName": c.get("name"), "crest": tm_crest(c.get("id"))}
        except Exception as e:
            print("TM clubs warning:", e)
    return _TM_CLUB_CACHE


def _money(v):
    try:
        return int((v or {}).get("value")) if isinstance(v, dict) and (v or {}).get("value") is not None else None
    except Exception:
        return None


TM_TYPE_PT = {
    "STANDARD": "Transferência", "ACTIVE_LOAN_TRANSFER": "Empréstimo", "RETURNED_FROM_PREVIOUS_LOAN": "Fim de empréstimo",
    "FREE_TRANSFER": "Custo zero", "PROMOTION": "Promovido", "END_OF_CAREER": "Fim de carreira",
    "WITHOUT_CLUB": "Sem clube", "UNKNOWN": "Transferência",
}


def _tm_transfer_rows(tm_id):
    try:
        h = (tm_get(f"/transfer/history/player/{tm_id}") or {}).get("history") or {}
    except Exception as e:
        print("TM transfers warning:", tm_id, e)
        return []
    rows = []
    for key in ("terminated", "pending", "upcoming"):
        for t in (h.get(key) or []):
            d = t.get("details") or {}
            typ = (t.get("typeDetails") or {})
            rows.append({
                "id": t.get("id"), "from": str((t.get("transferSource") or {}).get("clubId") or ""), "to": str((t.get("transferDestination") or {}).get("clubId") or ""),
                "date": (d.get("date") or "")[:10], "season": d.get("seasonId"), "fee": _money(d.get("fee")), "marketValue": _money(d.get("marketValue")),
                "contractUntil": (d.get("contractUntilDate") or "")[:10] or None, "type": typ.get("type") or "", "typeName": typ.get("feeDescription") or typ.get("name") or "",
                "pending": bool(d.get("isPending")), "url": "https://www.transfermarkt.pt" + (t.get("relativeUrl") or "") if t.get("relativeUrl") else None,
            })
    return rows


def _name_key(n):
    return zz_norm(n or "").replace("-", " ")


def _match_tm_player(p, tm_players):
    """Liga um jogador do plantel (FotMob) ao Transfermarkt por data de nascimento e nome."""
    dob = str(p.get("dateOfBirth") or "")[:10]
    toks = set(_name_key(p.get("name")).split())
    best = None
    for t in tm_players:
        ttoks = set(_name_key(t.get("name")).split())
        common = len(toks & ttoks)
        same_dob = dob and str(t.get("dateOfBirth") or "")[:10] == dob
        score = (2 if same_dob else 0) + common
        if (same_dob and common) or common >= 2 or (same_dob and len(tm_players) and score >= 2):
            if best is None or score > best[0]:
                best = (score, t)
    return best[1] if best else None


RUMOR_RE = re.compile(r"interess|corrida (por|a)|na mira|\bsonda|cobi[çc]|seduz|negócio|propost|oferta|negoci|transfer[êe]ncia|contrata|sondag|cl[áa]usula|empr[ée]st|pr[ée]-acordo|acordo (para|com)|"
                      r"rumo ao?\b|quer (contratar|levar|o |a )|vend[ae]|venda\b|mercado de (inverno|janeiro|ver[ãa]o)|reabertura do mercado|"
                      r"\bjaneiro\b.*(sair|chegar|refor)|refor[çc]o para|na agenda d|alvo d[aeo] (?!homenagem)[A-Z]", re.I)
NOT_RUMOR = ("bilhete", "lugar anual", "modalidade", "futsal", "andebol", "hóquei", "voleibol", "basquetebol", "feminino", "sub-", "homenagem",
             "boletim clínico", "na bagagem", "treinador", "técnico")


RUMOR_CLUBS = [
 "Benfica","FC Porto","Porto","Braga","SC Braga","Vitória SC","Vitória de Guimarães","Famalicão","Gil Vicente","Rio Ave","Estoril","Casa Pia","Moreirense","Santa Clara","Arouca","Estrela da Amadora","Nacional","Tondela","Alverca","AVS","Boavista","Marítimo","Farense","Torreense",
 "Real Madrid","Barcelona","Atlético de Madrid","Atlético Madrid","Sevilha","Sevilla","Betis","Valencia","Villarreal","Real Sociedad","Athletic","Athletic Bilbao","Celta","Girona","Getafe","Osasuna","Mallorca","Espanyol","Rayo Vallecano","Levante","Elche","Almería",
 "Manchester United","Manchester City","Man United","Man City","Liverpool","Arsenal","Chelsea","Tottenham","Newcastle","Aston Villa","West Ham","Brighton","Wolves","Wolverhampton","Everton","Fulham","Brentford","Crystal Palace","Nottingham Forest","Bournemouth","Leeds","Burnley","Sunderland","Leicester","Southampton","Watford","Hull City","Coventry",
 "Juventus","Inter","Inter de Milão","Milan","AC Milan","Napoli","Nápoles","Roma","Lazio","Atalanta","Fiorentina","Torino","Bolonha","Bologna","Genoa","Udinese","Como","Sassuolo","Cagliari","Parma","Lecce","Verona","Monza","Venezia","Veneza",
 "Bayern","Bayern Munique","Borussia Dortmund","Dortmund","Leipzig","RB Leipzig","Leverkusen","Bayer Leverkusen","Estugarda","Stuttgart","Eintracht Frankfurt","Wolfsburg","Hoffenheim","Mönchengladbach","Werder Bremen","Friburgo","Freiburg","Mainz","Augsburg","Union Berlin",
 "PSG","Paris Saint-Germain","Marselha","Marseille","Lyon","Lille","Monaco","Mónaco","Nice","Rennes","Lens","Estrasburgo","Strasbourg","Nantes","Lorient","Toulouse","Brest","Paris FC",
 "Ajax","PSV","Feyenoord","AZ Alkmaar","Twente","Club Brugge","Anderlecht","Genk","Gent","Celtic","Rangers","Galatasaray","Fenerbahçe","Besiktas","Trabzonspor","Olympiacos","Panathinaikos","AEK","PAOK","Shakhtar","Dínamo Zagreb","Estrela Vermelha","Salzburgo","Salzburg","Basileia","Young Boys","Copenhaga","Midtjylland","Nordsjaelland","Malmö","Häcken","Bodø/Glimt","Slavia Praga","Sparta Praga",
 "Al Hilal","Al-Hilal","Al Nassr","Al-Nassr","Al Ahli","Al-Ahli","Al Ittihad","Al-Ittihad","Al Qadsiah","Al Shabab","Palmeiras","Flamengo","Corinthians","São Paulo","Santos","Fluminense","Botafogo","Grémio","Internacional","Atlético Mineiro","Cruzeiro","Vasco","River Plate","Boca Juniors","Peñarol","Nacional de Montevideu","Club América","América","Tigres","Monterrey","Toluca","Inter Miami","LA Galaxy"]
_RUMOR_CLUB_RE = re.compile(r"(?<![\wÀ-ÿ])(" + "|".join(sorted((re.escape(c) for c in RUMOR_CLUBS), key=len, reverse=True)) + r")(?![\wÀ-ÿ])")
_NAME_STOP = set("""Sporting Benfica Porto Em Na No Da Do De O A Os As Um Uma Mercado Oficial Exclusivo Itália Espanha Inglaterra França Alemanha Brasil Portugal Argentina Uruguai
 Bélgica Holanda Turquia Grécia Arábia Saudita Janeiro Fevereiro Junho Julho Agosto Leões Leão Alvalade Liga Champions Premier League Serie Bundesliga Ligue LaLiga Taça Varandas
 Frederico Hugo Viana Paulo Fonseca Rui Borges SAD CMVM Record Bola Jogo Maisfutebol Zerozero Sporting.pt Imprensa Mundial Europa Conference Também Ainda Afinal Depois Antes Sem Com Para
 Agora Hoje Ontem Amanhã Já Não Sim Quem Quanto Como Porquê Treinador Presidente Diretor Médio Avançado Defesa Lateral Extremo Central Guarda-redes Jogador Internacional Seleção""".split())


_COMMON_WORDS = set("""prepara oferta milionária milionario milionária pérola perola negócio negocio fechado aviso empresário empresario revela revelam admite
 interesse interessado proposta reforço reforco mercado inverno verão janeiro exclusivo oficial última ultima hora bomba craque jovem promessa joia jóia
 meio concorrência concorrencia corrida grande grandes nega leva levou quer querem dá passos contratar contratação espreita mira olho alvo
 clube equipa jogador avançado médio defesa lateral extremo central guarda-redes treinador agente pai irmão""".split())
RUMOR_PEOPLE_CLUB = {"Amorim": "Manchester United", "Deco": "Barcelona", "Flick": "Barcelona", "Mourinho": "Benfica", "Farioli": "FC Porto",
                     "Arteta": "Arsenal", "Ancelotti": "Real Madrid", "Simeone": "Atlético de Madrid", "Allegri": "Milan", "Gasperini": "Roma"}
_RUMOR_COUNTRY_RE = re.compile(r"(?:clube|emblema|equipa|tubarão|gigante)s?\s+(italian[oa]s?|ingl[eê]s(?:es|a)?|espanh[oó]is|espanhol|franc[eê]s|alem[ãa]o|alem[ãa]es|turco|saudita|árabe|brasileiro|mexicano|americano)", re.I)


def _rumor_player(text, squad):
    """Nome do jogador: primeiro um do plantel; senão a primeira sequência de nomes próprios que não é clube/palavra comum."""
    tn = zz_norm(text)
    aliases = {"pote": "Pedro Gonçalves", "geny": "Geny Catamo", "quaresma": "Eduardo Quaresma", "debast": "Zeno Debast", "hjulmand": "Morten Hjulmand"}
    for al, full in aliases.items():
        if full in squad and re.search(r"(?<![a-z0-9])" + al + r"(?![a-z0-9])", tn):
            return full, True
    for nm in squad:
        parts = zz_norm(nm or "").split()
        if not parts:
            continue
        first, last = parts[0], parts[-1]
        if re.search(r"(?<![a-z0-9])" + re.escape(" ".join(parts)) + r"(?![a-z0-9])", tn):
            return nm, True
        if len(last) > 3:
            for m in re.finditer(r"(?<![a-z0-9])" + re.escape(last) + r"(?![a-z0-9])", tn):
                # "Ronald Araújo" não é "Maxi Araújo": outro nome próprio antes do apelido invalida
                before = text[:m.start()] if len(text) == len(tn) else None
                if before is not None:
                    pm = re.search(r"([A-ZÀ-Ý][\wà-ÿ]+)\s+$", before)
                    if pm and zz_norm(pm.group(1)) != first and pm.group(1) not in _NAME_STOP and zz_norm(pm.group(1)) not in _COMMON_WORDS:
                        continue
                return nm, True
    clubs = {c.lower() for c in RUMOR_CLUBS}
    text = _RUMOR_CLUB_RE.sub(" | ", text)
    for m in re.finditer(r"(?<![\wÀ-ÿ'])([A-ZÀ-Ý][a-zà-ÿ'’\-]+(?:\s+(?:de\s+|da\s+|van\s+|der\s+)?[A-ZÀ-Ý][a-zà-ÿ'’\-]+){0,2})", text):
        cand = m.group(1).strip()
        words = cand.split()
        if any(w in _NAME_STOP or w.lower() in _COMMON_WORDS or w in RUMOR_PEOPLE_CLUB for w in words) or cand.lower() in clubs or any(cand.lower() in c or c in cand.lower() for c in clubs if len(c) > 4):
            continue
        if m.start() == 0 and len(words) == 1:
            continue
        if m.start() > 0 and text[m.start() - 1] in "\"«“'‘:":
            continue  # início de citação ou de frase após dois pontos
        if len(cand) < 4:
            continue
        return cand, False
    return None, False


def _rumor_feed():
    """Notícias de mercado do Sporting via Google News (Record, A Bola, O Jogo, Maisfutebol, Zerozero)."""
    from urllib.parse import quote
    out = []
    queries = ["Sporting mercado transferência when:21d", "Sporting interesse contratação when:21d", "Sporting proposta jogador when:21d",
               "Sporting reforço janeiro when:21d", "Sporting saída Alvalade mercado when:21d", "leões mercado de inverno when:21d"]
    for q in queries:
        try:
            raw = session.get("https://news.google.com/rss/search?q=" + quote(q) + "&hl=pt-PT&gl=PT&ceid=PT:pt", timeout=18, headers={"User-Agent": USER_AGENT})
            xml = BeautifulSoup(raw.text, "xml")
        except Exception as e:
            print("Rumores feed warning:", q, e); continue
        for node in xml.find_all("item")[:40]:
            title = clean(node.find("title").get_text(" ", strip=True) if node.find("title") else "")
            src = clean(node.find("source").get_text(" ", strip=True)) if node.find("source") else ""
            title = re.sub(r"\s+-\s+[^-]{2,40}$", "", title).strip()
            link = (node.find("link").get_text(" ", strip=True) if node.find("link") else "").strip()
            pub = node.find("pubDate").get_text(" ", strip=True) if node.find("pubDate") else ""
            ts = None
            try:
                from email.utils import parsedate_to_datetime
                ts = int(parsedate_to_datetime(pub).timestamp()) if pub else None
            except Exception:
                pass
            if title and link:
                out.append({"title": title, "url": link, "source": src, "published": ts, "description": ""})
    return out


def _rumors_from_news(squad_names, previous):
    import time as _t
    from datetime import datetime as _dt
    now = int(_t.time())
    items = []
    for n in (safe_existing("news.json") or {}).get("items") or []:
        ts = None
        try:
            ts = int(_dt.fromisoformat(str(n.get("published")).replace("Z", "+00:00")).timestamp()) if n.get("published") else None
        except Exception:
            pass
        items.append({"title": clean(n.get("title")), "url": n.get("url"), "source": n.get("source"), "published": ts, "description": clean(n.get("description") or "")})
    try:
        items += _rumor_feed()
    except Exception as e:
        print("Rumores feed skipped:", e)
    # artigos anteriores continuam (até 45 dias)
    for r in previous or []:
        for a in r.get("articles") or []:
            items.append(dict(a, description="", _kept=True))
    seen, groups = set(), {}
    for n in items:
        title = n.get("title") or ""
        tn = title.lower()
        key = re.sub(r"[^a-z0-9]+", "", zz_norm(title))[:80]
        if not title or key in seen:
            continue
        if True:
            if not RUMOR_RE.search(title) or any(w in tn for w in NOT_RUMOR) or re.search(r"acabou n[oa]|ex-jogador|antigo jogador|modalidades|meses antes|antes de o contratar|fez \d+ golos no sporting|que já jogou", tn):
                continue
            if re.search(r"refor[çc]o (de \w+ )?d[oa] (benfica|fc porto|porto|braga)", tn) and "do sporting" not in tn:
                continue
            if not re.search(r"sporting|leões|leão|alvalade|leonin", tn + " " + (n.get("description") or "").lower()) and not _rumor_player(title, squad_names)[1]:
                continue
        if n.get("published") and now - int(n["published"]) > 45 * 86400:
            continue
        seen.add(key)
        text = title + ". " + (n.get("description") or "")
        player, in_squad = _rumor_player(title, squad_names)
        if not player:
            player, in_squad = _rumor_player(text, squad_names)
        if not player:
            continue
        clubs = []
        for m in _RUMOR_CLUB_RE.finditer(text):
            c = m.group(1)
            if c.lower() not in ("sporting",) and c not in clubs:
                clubs.append(c)
        for person, pc in RUMOR_PEOPLE_CLUB.items():
            if re.search(r"(?<![\wÀ-ÿ])" + person + r"(?![\wÀ-ÿ])", text) and pc not in clubs and in_squad:
                clubs.append(pc)
        mc = _RUMOR_COUNTRY_RE.search(text)
        if mc and not clubs:
            clubs.append("Clube " + mc.group(1).lower())
        direction = "saida" if in_squad else "entrada"
        if direction == "entrada":
            # procedência: clube referido como "do/da/ao/junto do X" (não rivais na corrida)
            clubs = [c for c in clubs if re.search(r"(?:\b(?:do|da|ao|à|no|na)\s+(?:o\s+)?)" + re.escape(c) + r"(?![\wÀ-ÿ])", text)]
        g = groups.setdefault(zz_norm(player), {"player": player, "direction": direction, "clubs": [], "articles": [], "updated": 0})
        for c in clubs:
            if c not in g["clubs"]:
                g["clubs"].append(c)
        g["articles"].append({"title": title, "url": n.get("url"), "source": n.get("source"), "published": n.get("published") or now})
        g["updated"] = max(g["updated"], n.get("published") or now)
    rows = []
    for g in groups.values():
        g["articles"].sort(key=lambda a: -(a.get("published") or 0))
        g["articles"] = g["articles"][:5]
        g["clubs"] = g["clubs"][:3]
        rows.append(g)
    rows.sort(key=lambda r: -r["updated"])
    return rows[:40]


def fetch_mercado_and_player_extras():
    manual = safe_existing("manual.json") or {}
    squad_doc = safe_existing("squad.json") or {}
    players = squad_doc.get("squad") or squad_doc.get("players") or []
    previous = safe_existing("mercado.json") or {}

    # --- plantel no Transfermarkt (atual e época anterior) ---
    try:
        tm_now = (tm_fly(f"/clubs/{TM_CLUB}/players") or {}).get("players") or []
    except Exception as e:
        print("TM squad warning:", e); tm_now = []
    try:
        tm_prev = (tm_fly(f"/clubs/{TM_CLUB}/players", {"season_id": TM_SEASON - 1}) or {}).get("players") or []
    except Exception as e:
        print("TM previous squad warning:", e); tm_prev = []
    if not tm_now:
        print("Mercado: Transfermarkt indisponível; mantém dados anteriores.")
        return

    rights = {(_name_key(k)): v for k, v in (manual.get("transfer_rights") or {}).items()}
    prev_players = {str(x.get("tm_id")): x for x in (previous.get("players") or [])}

    # --- dados por jogador do plantel ---
    tm_by_fid = {}
    player_rows = []
    import time as _t
    today = _t.strftime("%Y-%m-%d")
    for p in players:
        t = _match_tm_player(p, tm_now)
        if not t:
            # jogadores da equipa B/formação: procura por nome e confirma pela data de nascimento
            try:
                res = (tm_fly(f"/players/search/{p.get('name')}") or {}).get("results") or []
                t = _match_tm_player(p, [dict(r, dateOfBirth=r.get("dateOfBirth") or r.get("birthDate")) for r in res if str(r.get("dateOfBirth") or r.get("birthDate") or "")[:10] == str(p.get("dateOfBirth") or "")[:10]])
            except Exception as e:
                print("TM search warning:", p.get("name"), e)
        if not t:
            continue
        tid = str(t.get("id"))
        tm_by_fid[str(p.get("fotmob_id"))] = tid
        row = {"tm_id": tid, "fotmob_id": p.get("fotmob_id"), "name": p.get("name")}
        try:
            info = tm_get(f"/player/{tid}") or {}
            mv = info.get("marketValueDetails") or {}
            row.update({
                "marketValue": _money(mv.get("current")), "marketValueDate": ((mv.get("current") or {}).get("determined") or "")[:10] or None,
                "marketValuePrevious": _money(mv.get("previous")), "marketValueHighest": _money(mv.get("highest")),
                "contractUntil": ((info.get("attributes") or {}).get("contractUntil") or "")[:10] or None,
                "joined": next((a.get("start") for a in (info.get("clubAssignments") or []) if str(a.get("clubId")) == TM_CLUB), None),
                "tm_url": "https://www.transfermarkt.pt" + info["relativeUrl"] if info.get("relativeUrl") else None,
                "portrait": info.get("portraitUrl"),
            })
        except Exception as e:
            print("TM player warning:", tid, e)
        # Lesões: uma vez por dia (API comunitária com limite de pedidos).
        old = prev_players.get(tid) or {}
        if old.get("injuriesChecked") == today:
            row["injuries"] = old.get("injuries") or []
            row["injuriesChecked"] = today
        else:
            try:
                inj = (tm_fly(f"/players/{tid}/injuries") or {}).get("injuries")
                row["injuries"] = [{"season": i.get("season"), "injury": i.get("injury"), "from": i.get("fromDate"), "until": i.get("untilDate"),
                                    "days": i.get("days"), "gamesMissed": i.get("gamesMissed")} for i in (inj or [])][:12]
                row["injuriesChecked"] = today
            except Exception as e:
                print("TM injuries warning:", tid, e)
                row["injuries"] = old.get("injuries") or []
        player_rows.append(row)

    # --- entradas e saídas da época ---
    now_ids = {str(t.get("id")) for t in tm_now}
    ins, outs, club_ids = [], [], set()
    candidates_in = [t for t in tm_now]
    candidates_out = [t for t in tm_prev if str(t.get("id")) not in now_ids]
    def season_moves(t, direction):
        moves = []
        for r in _tm_transfer_rows(t.get("id")):
            if r["season"] != TM_SEASON:
                continue
            if direction == "in" and r["to"] == TM_CLUB:
                moves.append(r)
            if direction == "out" and r["from"] == TM_CLUB:
                moves.append(r)
        return moves
    for t in candidates_in:
        for r in season_moves(t, "in"):
            ins.append((t, r)); club_ids.add(r["from"])
    for t in candidates_out:
        for r in season_moves(t, "out"):
            outs.append((t, r)); club_ids.add(r["to"])
    # empréstimos de jogadores que continuam ligados ao clube mas jogam fora
    for t in tm_now:
        if (t.get("currentClub") or "Sporting CP") not in ("Sporting CP",) and not str(t.get("currentClub") or "").startswith("Sporting CP"):
            for r in season_moves(t, "out"):
                if r not in [x[1] for x in outs]:
                    outs.append((t, r)); club_ids.add(r["to"])
    clubs = tm_clubs(club_ids)

    def club(cid):
        c = clubs.get(str(cid)) or {}
        return {"id": cid, "name": c.get("name") or ("Sem clube" if str(cid) in ("", "0", "515") else None), "crest": c.get("crest") or tm_crest(cid)}

    def move_row(t, r, direction):
        other = r["from"] if direction == "in" else r["to"]
        nm = t.get("name")
        rr = rights.get(_name_key(nm)) or {}
        typ = r["type"]
        label = TM_TYPE_PT.get(typ) or "Transferência"
        if typ == "STANDARD" and not r["fee"] and re.search(r"free", r["typeName"] or "", re.I):
            label = "Custo zero"
        oc = club(other)
        if direction == "in" and re.match(r"sporting( cp)?( b| u\d+)", zz_norm(oc.get("name") or "")):
            label = "Promovido"
        return {
            "tm_id": str(t.get("id")), "name": nm, "photo": t.get("imageUrl"), "position": t.get("position"), "dateOfBirth": t.get("dateOfBirth"),
            "nationality": t.get("nationality"), "club": oc, "date": r["date"], "fee": rr.get("fee", r["fee"]), "feeNote": rr.get("fee_note"),
            "marketValueAtTransfer": r["marketValue"], "percent": rr.get("percent"), "percentNote": rr.get("percent_note"),
            "rightsSource": rr.get("source"), "type": label, "contractUntil": r["contractUntil"], "pending": r["pending"], "url": r["url"],
        }
    in_rows = sorted([x for x in (move_row(t, r, "in") for t, r in ins) if x["type"] != "Promovido"], key=lambda x: (x["date"] or ""), reverse=True)
    out_rows = sorted([move_row(t, r, "out") for t, r in outs], key=lambda x: (x["date"] or ""), reverse=True)
    for x in manual.get("transfers_extra") or []:
        (in_rows if x.get("direction") == "in" else out_rows).append({k: v for k, v in x.items() if k != "direction"})

    def total(rows, key):
        return sum(int(x.get(key) or 0) for x in rows if x.get("type") not in ("Fim de empréstimo", "Promovido"))
    summary = {"spent": total(in_rows, "fee"), "received": total(out_rows, "fee")}
    summary["balance"] = summary["received"] - summary["spent"]

    # Recordes históricos (manual.json), atualizados se esta época os bater.
    records = dict(manual.get("transfer_records") or {})
    for key, rows in (("in", in_rows), ("out", out_rows)):
        perm = [x for x in rows if x.get("fee") and x.get("type") not in ("Empréstimo", "Fim de empréstimo")]
        top = max(perm, key=lambda x: x["fee"], default=None)
        if top and top["fee"] > int((records.get(key) or {}).get("fee") or 0):
            records[key] = {"name": top["name"], "club": (top.get("club") or {}).get("name"), "year": int((top.get("date") or "2026")[:4]),
                            "fee": top["fee"], "note": top.get("feeNote"), "source": "Transfermarkt"}
    squad_names = [p.get("name") for p in players] + [x.get("name") for x in out_rows if x.get("type") == "Empréstimo"]
    rumors = []  # secção Rumores removida da app (dez. 2026); _rumors_from_news fica disponível
    loan_club = {x.get("name"): (x.get("club") or {}).get("name") for x in out_rows if x.get("type") == "Empréstimo"}
    for r in rumors:
        if not r.get("clubs") and loan_club.get(r.get("player")):
            r["clubs"] = [loan_club[r["player"]]]  # emprestado: o rumor é sobre a compra pelo clube atual
    write_json("mercado.json", {
        "season": "2026/27", "summary": summary, "records": records, "ins": in_rows, "outs": out_rows, "players": player_rows,
        "source": "Transfermarkt (transferências, valores de mercado, lesões); percentagens de passe: comunicados e imprensa",
    })
    print(f"Mercado: {len(in_rows)} entradas, {len(out_rows)} saídas, {len(player_rows)} jogadores com valor.")


def fetch_player_analysis():
    """Estatísticas por jogo (FotMob playerStats) de todos os jogos oficiais da época,
    agregadas por jogador: nota média, totais e valores por 90 minutos."""
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures") or []
    prev = safe_existing("player-analysis.json") or {}
    per_match = prev.get("matches") or {}
    official = []
    for f in fixtures:
        if (f.get("status") or {}).get("short") != "finished":
            continue
        comp = ((f.get("competition") or {}).get("name") if isinstance(f.get("competition"), dict) else f.get("competition")) or (f.get("league") or {}).get("name") or ""
        if not official_comp_key(comp):
            continue
        official.append((f, official_comp_key(comp)))
    fetched = 0
    for f, ck in official:
        mid = str(f.get("id"))
        if mid in per_match and per_match[mid].get("players"):
            continue
        try:
            raw = fotmob_get("/api/data/matchDetails", {"matchId": mid})
        except Exception as e:
            print("Analysis matchDetails warning:", mid, e); continue
        ps = ((raw or {}).get("content") or {}).get("playerStats") or {}
        rows = {}
        for pid, v in ps.items():
            if str(v.get("teamId")) != "9768" or not v.get("stats"):
                continue
            stats = {}
            for g in v["stats"]:
                for title, s in (g.get("stats") or {}).items():
                    key = s.get("key") or title
                    st = s.get("stat") or {}
                    if st.get("type") in ("boolean",) or st.get("value") is None:
                        continue
                    if key not in stats:
                        stats[key] = [st.get("value"), st.get("total")] if st.get("total") is not None else [st.get("value")]
            if stats:
                rows[str(v.get("id") or pid)] = {"gk": bool(v.get("isGoalkeeper")), "s": stats}
        per_match[mid] = {"comp": ck, "date": f.get("date"), "players": rows}
        fetched += 1
    valid = {str(f.get("id")) for f, _ in official}
    per_match = {k: v for k, v in per_match.items() if k in valid}

    agg = {}
    for mid, m in per_match.items():
        for pid, r in (m.get("players") or {}).items():
            s = r["s"]
            mins = float((s.get("minutes_played") or [0])[0] or 0)
            if mins <= 0:
                continue
            a = agg.setdefault(pid, {"matches": 0, "minutes": 0, "ratings": [], "gk": r.get("gk"), "t": {}})
            a["matches"] += 1; a["minutes"] += mins
            rt = (s.get("rating_title") or [None])[0]
            if rt:
                a["ratings"].append(float(rt))
            for k, val in s.items():
                if k in ("rating_title", "minutes_played"):
                    continue
                try:
                    cur = a["t"].setdefault(k, [0.0, 0.0])
                    cur[0] += float(val[0] or 0)
                    if len(val) > 1 and val[1] is not None:
                        cur[1] += float(val[1] or 0)
                except Exception:
                    pass
    out = {}
    for pid, a in agg.items():
        out[pid] = {"matches": a["matches"], "minutes": int(a["minutes"]), "gk": a["gk"],
                    "rating": round(sum(a["ratings"]) / len(a["ratings"]), 2) if a["ratings"] else None, "ratedMatches": len(a["ratings"]),
                    "totals": {k: [round(v[0], 2), round(v[1], 2)] if v[1] else [round(v[0], 2)] for k, v in a["t"].items()}}
    write_json("player-analysis.json", {"season": "2026/27", "scope": "Jogos oficiais da equipa principal (Liga, Champions, Taça de Portugal, Taça da Liga)",
                                         "source": "FotMob (estatísticas por jogo)", "players": out, "matches": per_match})
    print(f"Análise de jogadores: {len(out)} jogadores, {len(per_match)} jogos ({fetched} novos).")


def fill_player_trophies():
    """Troféus conquistados no Sporting (FotMob)."""
    squad_doc = safe_existing("squad.json") or {}
    players = squad_doc.get("squad") or squad_doc.get("players") or []
    changed = 0
    for p in players:
        fid = p.get("fotmob_id")
        if not fid:
            continue
        data = _fotmob_player(fid) or {}
        tro = (data.get("trophies") or {}).get("playerTrophies") or []
        won = []
        for team in tro:
            if str(team.get("teamId")) != "9768":
                continue
            for t in team.get("tournaments") or []:
                if t.get("seasonsWon"):
                    won.append({"name": t.get("leagueName"), "seasons": t.get("seasonsWon")})
        info = {x.get("title"): x.get("value") for x in (data.get("playerInformation") or [])}
        p["sportingTrophies"] = won
        hv = info.get("Height")
        if isinstance(hv, dict) and hv.get("numberValue"):
            p["height"] = int(hv["numberValue"])
        # Pé dominante (FotMob: "Preferred foot" -> right/left/both)
        fv = info.get("Preferred foot") or info.get("Preferred Foot")
        if isinstance(fv, dict):
            fv = fv.get("key") or fv.get("fallback")
        if isinstance(fv, str) and fv.strip():
            f = zz_norm(fv)
            p["foot"] = "both" if ("both" in f or "ambos" in f) else "left" if ("left" in f or "esq" in f) else "right" if ("right" in f or "dir" in f) else p.get("foot")
        mv = (info.get("Market value") or {}).get("numberValue") if isinstance(info.get("Market value"), dict) else None
        if mv and not p.get("marketValueFotmob"):
            p["marketValueFotmob"] = mv
        changed += 1
    # Peso (e altura em falta) do plantel publicado pela ESPN (lbs/polegadas -> kg/cm)
    try:
        r = session.get("https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/teams/2250/roster", timeout=30)
        athletes = r.json().get("athletes") or []
        def _tk(n):
            return {w for w in zz_norm(n).split() if len(w) > 2}
        for p in players:
            pt = _tk(p.get("name") or "")
            best = None
            for a in athletes:
                at = _tk(a.get("displayName") or a.get("fullName") or "")
                inter = len(pt & at)
                if inter and (best is None or inter > best[0]):
                    best = (inter, a)
            if not best:
                continue
            a = best[1]
            if best[0] == 1 and len(pt) > 1 and len(_tk(a.get("displayName") or "")) > 1 and zz_norm(p.get("name")).split()[-1] not in zz_norm(a.get("displayName") or ""):
                continue
            if a.get("weight"):
                p["weight"] = int(round(float(a["weight"]) * 0.45359237))
            if not p.get("height") and a.get("height"):
                p["height"] = int(round(float(a["height"]) * 2.54))
    except Exception as e:
        print("ESPN peso/altura:", e)
    if changed:
        write_json("squad.json", squad_doc)
    print(f"Troféus: {changed} jogadores verificados.")


def fetch_match_extras():
    """Momentum, mapa de remates e estado ao vivo (FotMob) para o Match Center do /next.
    Jogos terminados ficam guardados; o jogo do dia é sempre atualizado."""
    import time as _t
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures") or []
    prev = safe_existing("match-extra.json") or {}
    store = prev.get("matches") or {}
    now = int(_t.time())
    live_raw = []
    todo = []
    for f in fixtures:
        st = (f.get("status") or {}).get("short")
        ts = int(f.get("date") or 0)
        mid = str(f.get("id"))
        live_window = abs(now - ts) < 4 * 3600 and st != "finished" or (st == "finished" and now - ts < 3 * 3600)
        if st == "finished" and mid in store and store[mid].get("final") and not live_window:
            continue
        if st == "finished" or live_window or st in ("live", "inprogress"):
            if ts <= now + 900:
                todo.append(f)
    for f in todo[-40:]:
        mid = str(f.get("id"))
        try:
            raw = fotmob_get("/api/data/matchDetails", {"matchId": mid}) or {}
        except Exception as e:
            print("Match extra warning:", mid, e); continue
        content = raw.get("content") or {}
        header = raw.get("header") or {}
        general = raw.get("general") or {}
        mom = (((content.get("matchFacts") or {}).get("momentum") or {}).get("main") or {}).get("data") or []
        shots = []
        for sh in ((content.get("shotmap") or {}).get("shots") or []):
            shots.append({k: sh.get(k) for k in ("eventType", "teamId", "playerId", "playerName", "x", "y", "min", "minAdded", "isOnTarget",
                                                  "isBlocked", "expectedGoals", "shotType", "situation", "isOwnGoal", "period")})
        status = header.get("status") or {}
        teams = header.get("teams") or []
        store[mid] = {
            "momentum": [{"m": x.get("minute"), "v": x.get("value")} for x in mom if isinstance(x, dict)],
            "shots": shots,
            "homeTeamId": (general.get("homeTeam") or {}).get("id"), "awayTeamId": (general.get("awayTeam") or {}).get("id"),
            "live": {"started": status.get("started"), "finished": status.get("finished"), "liveTime": (status.get("liveTime") or {}).get("short"),
                     "liveLong": (status.get("liveTime") or {}).get("long"), "halfs": _fotmob_halfs(status, f),
                     "score": status.get("scoreStr"), "teams": [{"id": t.get("id"), "score": t.get("score")} for t in teams]},
            "final": bool(status.get("finished")), "updated": now,
        }
        if status.get("started") and now - int(f.get("date") or 0) < 4 * 3600:
            live_raw.append((f, raw, status, teams))
    write_json("match-extra.json", {"source": "FotMob", "matches": store})
    print(f"Match extra: {len(todo)} jogos atualizados, {len(store)} guardados.")
    if os.environ.get("LIONS_DEN_MODE") == "live" and live_raw:
        _live_details_from_fotmob(live_raw)



def _fotmob_halfs(status, f):
    """Início de cada parte (epoch UTC) para a app calcular o minuto em tempo real."""
    from datetime import datetime, timezone
    out = {}
    try:
        h = status.get("halfs") or {}
        ko = int(f.get("date") or 0)
        for k, n in (("firstHalfStarted", "s1"), ("secondHalfStarted", "s2"), ("firstExtraHalfStarted", "e1"), ("secondExtraHalfStarted", "e2")):
            v = h.get(k)
            if not v:
                continue
            try:
                ts = int(datetime.strptime(v, "%d.%m.%Y %H:%M:%S").replace(tzinfo=timezone.utc).timestamp())
            except Exception:
                continue
            if ko and abs(ts - ko) > 5 * 3600:
                continue
            out[n] = ts
    except Exception:
        pass
    return out

def _live_details_from_fotmob(live_raw):
    """Durante o jogo (e até 4h depois): resultado, estado, marcadores, cartões,
    substituições, onzes e estatísticas a partir da FotMob. A SofaScore bloqueia
    os IPs do GitHub (403), por isso o modo live não pode depender dela."""
    fx_doc = safe_existing("fixtures.json") or {}
    fixtures = fx_doc.get("fixtures") or []
    by_id = {str(x.get("id")): x for x in fixtures}
    det_doc = safe_existing("match-details.json") or {}
    details = {str(d.get("match_id")): d for d in (det_doc.get("fixtures") or []) if d.get("match_id") is not None}
    fx_changed = det_changed = False
    for f, raw, status, teams in live_raw:
        mid = str(f.get("id"))
        fx = by_id.get(mid)
        if fx is not None:
            sc = {}
            for t in teams:
                try:
                    sc[int(t.get("id") or 0)] = int(t.get("score"))
                except (TypeError, ValueError):
                    pass
            hid, aid = int((fx.get("home") or {}).get("id") or 0), int((fx.get("away") or {}).get("id") or 0)
            goals = {"home": sc.get(hid), "away": sc.get(aid)}
            if goals["home"] is None and len(teams) == 2:
                try:
                    goals = {"home": int(teams[0].get("score")), "away": int(teams[1].get("score"))}
                except (TypeError, ValueError):
                    goals = fx.get("goals") or {}
            short = "finished" if status.get("finished") else "live"
            new_status = {"short": short, "long": "Terminado" if short == "finished" else "Em direto"}
            if short == "live" and (status.get("liveTime") or {}).get("short"):
                new_status["elapsed"] = (status.get("liveTime") or {}).get("short")
            if fx.get("goals") != goals or (fx.get("status") or {}) != new_status:
                fx["goals"], fx["status"] = goals, new_status
                fx_changed = True
        try:
            d = fotmob_match_detail(f, raw)
        except Exception as e:
            print("Live FotMob detail warning:", mid, e)
            continue
        old = details.get(mid) or {}
        # nunca trocar dados mais ricos por vazios (p.ex. onzes ainda não publicados)
        if not ((d.get("lineups") or {}).get("home") or {}).get("players") and old.get("lineups"):
            d["lineups"] = old["lineups"]
        if not ((d.get("statistics") or {}).get("statistics") or [{}])[0].get("groups", [{}])[0].get("statisticsItems") and old.get("statistics"):
            d["statistics"] = old["statistics"]
        for k in ("average_positions", "sofascore_id"):
            if old.get(k) and k not in d:
                d[k] = old[k]
        if d != old:
            details[mid] = d
            det_changed = True
    if fx_changed:
        fx_doc["fixtures"] = fixtures
        write_json("fixtures.json", fx_doc)
    if det_changed:
        det_doc["fixtures"] = list(details.values())
        write_json("match-details.json", det_doc)
    print(f"Live FotMob: {len(live_raw)} jogo(s); resultado {'atualizado' if fx_changed else 'igual'}, detalhes {'atualizados' if det_changed else 'iguais'}.")


def _rel_to_ts(text, now):
    """'há 3 dias' / 'Transmitido há 2 semanas' -> timestamp aproximado."""
    t = zz_norm(text or "")
    m = re.search(r"(\d+)\s+(segundo|minuto|hora|dia|semana|mes|ano)", t)
    if not m:
        return None
    n, u = int(m.group(1)), m.group(2)
    sec = {"segundo": 1, "minuto": 60, "hora": 3600, "dia": 86400, "semana": 604800, "mes": 2592000, "ano": 31536000}[u]
    return int(now - n * sec)


_READER_JUNK = re.compile(r"^(se já é assinante|estatuto editorial|the search is unavailable|your feedback|to protect your safety|assine|adicione como|receba gratuitamente|para poder usar|caso não esteja registado|iniciar sessão|leia também|ler mais|veja também|partilhar|comentários|newsletter|publicidade|copyright|©|todos os direitos|siga-nos|subscrever|saltar para)", re.I)
_BAD_IMG = re.compile(r"\.svg(\?|$)|/icons?/|logo|pubmatic|doubleclick|/capas?|img_80x100|avatar|placeholder|pixel|1x1", re.I)


def clean_reader_text(raw, title=""):
    """Converte o markdown do leitor (r.jina.ai) no texto do artigo e na imagem principal.
    Devolve (texto, imagem). Remove cabeçalhos técnicos, menus, links, publicidade e notícias relacionadas."""
    raw = str(raw or "")
    if "URL Source:" not in raw[:1500] and "Markdown Content:" not in raw[:3000] and not re.search(r"\]\(https?://", raw[:3000]):
        return raw, None
    if "Google Translate" in raw or "translate.goog" in raw[:3000]:
        return "", None
    h1 = None
    if title:
        m_h1 = re.search(r"(?m)^#\s+" + re.escape(title[:40]), raw)
        h1 = m_h1.start() if m_h1 else None
    imgs = []
    for m_i in re.finditer(r"!\[[^\]]*\]\((https?://[^)\s]+)", raw):
        u = m_i.group(1)
        if _BAD_IMG.search(u) or not re.search(r"\.(jpe?g|png|webp)(\?|$)|/images?/", u, re.I):
            continue
        if re.search(r"(?:_|%5F)(\d{2,3})x\d{2,3}uu", u, re.I) and int(re.search(r"(?:_|%5F)(\d{2,3})x", u, re.I).group(1)) < 600:
            continue  # miniaturas de notícias relacionadas
        imgs.append(u)
    t = raw
    for _ in range(3):
        t = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", t)
    t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t)
    lines = [l.strip() for l in t.split("\n")]
    tn = zz_norm(title)[:60]
    start = 0
    for i, l in enumerate(lines):
        if l.startswith("#") and tn and zz_norm(l.lstrip("# "))[:60] == tn:
            start = i + 1
            break
    else:
        for i, l in enumerate(lines):
            if l.startswith(("Markdown Content:", "Published Time:")):
                start = i + 1
    out, began = [], False
    for l in lines[start:]:
        if not l:
            continue
        if l.startswith("#"):
            if began and len(" ".join(out)) > 300:
                break
            continue
        if l.startswith(("Title:", "URL Source:", "Published Time:", "Markdown Content:", "*", "-", "|", ">", "[", "!")):
            continue
        l = re.sub(r"\*\*|__", "", l).strip()
        if _READER_JUNK.search(l) or len(l) < 35 or l.count(" ") < 5:
            continue
        if tn and zz_norm(l)[:60] == tn:
            continue
        if not re.search(r"[.!?…»”\"')]$", l) and len(l) < 140:
            continue  # legendas de fotos e subtítulos soltos
        if l in out:
            continue
        out.append(l)
        began = True
    text = "\n\n".join(out)
    return text, (imgs[0] if imgs else None)

_YT_MEDIA_BAD = re.compile(r"record|a bola|o jogo|cmtv|tvi|sic |rtp|now canal|noticias|news|fans|adeptos|portistas|benfiquistas|sportinguistas|rapaziada|apogee|vlog|livemode|daizer|pressnet|super |dragao nove|bein|espn|dazn|eleven", re.I)


def _official_match_videos(home, away, opp, ko, now):
    """Vídeos pós-jogo publicados por canais oficiais (sem API paga: pesquisa InnerTube do YouTube)."""
    ctx = {"client": {"clientName": "WEB", "clientVersion": "2.20260924.01.00", "hl": "pt-PT", "gl": "PT"}}
    def short(n):
        n = re.sub(r"\b(SAD|Futebol|Clube|Club|CF|SC|FC|AC|CD|GD|FK|SK)\b", "", n or "").strip()
        return n or (n or "")
    h, a = (home or "").replace("Sporting CP", "Sporting"), (away or "").replace("Sporting CP", "Sporting")
    opp_tok = [w for w in zz_norm(short(opp)).split() if len(w) > 2]
    queries = [f"{h} {a} flash interview", f"{h} {a} conferência de imprensa pós-jogo", f"{h} {a} resumo"]
    out = {}
    def walk(o):
        if isinstance(o, dict):
            vr = o.get("videoRenderer")
            if isinstance(vr, dict):
                yield vr
            for v in o.values():
                yield from walk(v)
        elif isinstance(o, list):
            for v in o:
                yield from walk(v)
    for q in queries:
        try:
            r = session.post("https://www.youtube.com/youtubei/v1/search?prettyPrint=false",
                             json={"context": ctx, "query": q, "params": "EgIQAQ=="}, timeout=30)
            data = r.json()
        except Exception as e:
            print("YouTube pesquisa media:", e)
            continue
        for vr in walk(data):
            vid = vr.get("videoId")
            title = "".join(x.get("text", "") for x in (vr.get("title") or {}).get("runs") or [])
            own = clean("".join(x.get("text", "") for x in (vr.get("ownerText") or {}).get("runs") or []))
            on = zz_norm(own)
            verified = any("VERIFIED" in str((b.get("metadataBadgeRenderer") or {}).get("style")) for b in vr.get("ownerBadges") or [])
            if not vid or vid in out:
                continue
            if "vsports" in on and "liga" in on:
                ch = "Liga Portugal"
            elif "vsports" in on and "taca" in on:
                ch = "Taça de Portugal"
            elif "allianz cup" in on or "taca da liga" in on:
                ch = "Taça da Liga"
            elif on.startswith("uefa") or "champions league" in on:
                ch = "UEFA"
            elif on in ("sporting clube de portugal", "sporting cp", "sporting tv"):
                ch = "Sporting CP"
            elif on == "sport tv":
                ch = "Sport TV"
            elif opp_tok and all(re.search(rf"\b{re.escape(t)}\b", on) for t in opp_tok[:2]) and len(on.split()) <= 4 and not _YT_MEDIA_BAD.search(on):
                ch = own
            else:
                continue
            tt = zz_norm(title)
            if not (any(t in tt for t in opp_tok) and ("sporting" in tt or "scp" in tt or ch == "Sporting CP")):
                continue
            if re.search(r"antevis|antes do|youth|sub-\d|feminin|sporting b\b|unlocked", tt):
                continue
            pt = _rel_to_ts((vr.get("publishedTimeText") or {}).get("simpleText"), now)
            if not pt or pt < ko - 2 * 3600 or pt > ko + 6 * 86400:
                continue
            if not re.search(r"flash|entrevista|conferencia|pos-jogo|pos jogo|apos|resumo|highlights|golos|goals|melhores momentos|\d\s*-\s*\d", tt):
                continue
            thumbs = (vr.get("thumbnail") or {}).get("thumbnails") or []
            kind = ("Flash interview" if "flash" in tt or "entrevista rapida" in tt else "Conferência" if "conferencia" in tt else
                    "Resumo" if re.search(r"resumo|highlights|golos|goals|melhores momentos", tt) else "Pós-jogo")
            out[vid] = {"id": vid, "title": clean(title), "url": f"https://www.youtube.com/watch?v={vid}",
                        "thumbnail": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg", "kind": kind, "published": max(pt, ko),
                        "channel": ch, "verified": verified, "duration": (vr.get("lengthText") or {}).get("simpleText")}
    print(f"Media center: {len(out)} vídeos oficiais para {h} x {a}.")
    return list(out.values())


def fetch_match_media():
    """Media center por jogo: declarações (conferências/flash) extraídas das notícias e vídeos oficiais."""
    import time as _t
    from datetime import datetime as _dt
    now = int(_t.time())
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures") or []
    details = {str(d.get("match_id")): d for d in (safe_existing("match-details.json") or {}).get("fixtures") or []}
    squad = (safe_existing("squad.json") or {})
    players = [p for p in (squad.get("squad") or squad.get("players") or []) if p.get("name")]
    coach = squad.get("coach") or "Paulo Fonseca"
    prev = safe_existing("match-media.json") or {}
    store = prev.get("matches") or {}
    yt_seen = prev.get("yt_seen") or {}

    news = []
    for n in (safe_existing("news.json") or {}).get("items") or []:
        try:
            ts = int(_dt.fromisoformat(str(n.get("published")).replace("Z", "+00:00")).timestamp())
        except Exception:
            continue
        news.append((ts, n))
    yt = []
    for v in (safe_existing("youtube.json") or {}).get("items") or []:
        vid = v.get("id")
        if not vid:
            continue
        if vid not in yt_seen:
            yt_seen[vid] = _rel_to_ts(v.get("published_text") or v.get("published"), now) or now
        yt.append((yt_seen[vid], v))

    def toks(name):
        return [w for w in zz_norm(name).split() if len(w) > 3 and w not in ("sporting", "clube", "futebol", "club")]

    # cada notícia pertence a um só jogo: o adversário citado decide; senão o jogo mais próximo no tempo
    win = []
    for f in fixtures:
        ko = int(f.get("date") or 0)
        if ko:
            o = (f.get("away") if "sporting" in zz_norm((f.get("home") or {}).get("name")) else f.get("home")) or {}
            win.append((str(f.get("id")), ko, toks(o.get("name") or "")))
    owner = {}
    for ts, n in news:
        blob = zz_norm((n.get("title") or "") + " " + (n.get("article_text") or "")[:1500])
        cand = [(mid, ko, ot) for mid, ko, ot in win if ko - 2 * 86400 <= ts <= ko + 3 * 86400]
        hit = [c for c in cand if c[2] and any(t in blob for t in c[2])]
        pool = hit or cand
        if pool:
            owner[id(n)] = min(pool, key=lambda c: (ts - c[1]) if ts >= c[1] else (c[1] - ts) * 1.5)[0]
    QUOTE = re.compile(r"[«“\"]([^«»“”\"]{25,320})[»”\"]")
    for f in fixtures:
        st = (f.get("status") or {}).get("short")
        ko = int(f.get("date") or 0)
        if not ko or ko > now + 3 * 86400 or now - ko > 120 * 86400:
            continue
        mid = str(f.get("id"))
        home = (f.get("home") or {}).get("name") or ""
        away = (f.get("away") or {}).get("name") or ""
        s_home = "sporting" in zz_norm(home)
        opp = away if s_home else home
        opp_t = toks(opp)
        det = details.get(mid) or {}
        lu = det.get("lineups") or {}
        opp_side = lu.get("away" if s_home else "home") or {}
        speakers = []  # (nome, tokens, equipa, papel, fid)
        speakers.append((coach, toks(coach)[-1:], "sporting", "Treinador", None))
        for p in players:
            t = toks(p.get("name"))
            if t:
                speakers.append((p["name"], t[-1:], "sporting", "Jogador", p.get("fotmob_id")))
        opp_coach = (det.get("managers") or {}).get("away" if s_home else "home") if isinstance(det.get("managers"), dict) else None
        if isinstance(opp_coach, dict):
            opp_coach = opp_coach.get("name")
        if not opp_coach:
            opp_coach = opp_side.get("coach")
        if opp_coach:
            speakers.append((opp_coach, toks(opp_coach)[-1:], "adversario", "Treinador", None))
        for pl in opp_side.get("players") or []:
            nm = (pl.get("player") or {}).get("name")
            t = toks(nm)
            if t:
                speakers.append((nm, t[-1:], "adversario", "Jogador", None))

        # primeiro nome também identifica o orador quando é único (ex.: "Samu", "Maxi")
        _first = {}
        for sp in speakers:
            ft = [w for w in zz_norm(sp[0]).split() if len(w) > 3]
            if len(ft) > 1:
                _first.setdefault(ft[0], []).append(sp)
        NICK = {"samuel": "samu", "maximiliano": "maxi", "gabriel": "gabri", "alexandre": "alex", "francisco": "chico", "goncalo": "goncalo", "nestory": "nestory"}
        speakers = [(sp[0], sp[1] + ([NICK[zz_norm(sp[0]).split()[0]]] if zz_norm(sp[0]).split() and zz_norm(sp[0]).split()[0] in NICK and len(_first.get(zz_norm(sp[0]).split()[0], [])) == 1 else []) + ([zz_norm(sp[0]).split()[0]] if len(_first.get(zz_norm(sp[0]).split()[0], [])) == 1 and zz_norm(sp[0]).split()[0] not in ("paulo", "pedro", "joao", "jose", "rodrigo", "diogo", "luis", "francisco", "ricardo") else []), sp[2], sp[3], sp[4]) for sp in speakers]

        def who(text, last=False):
            tn = zz_norm(text)
            best = None
            for sp in speakers:
                for tk in sp[1]:
                    i = tn.rfind(tk) if last else tn.find(tk)
                    if i >= 0 and (best is None or (i > best[0] if last else i < best[0])):
                        best = (i, sp)
            return best[1] if best else None

        NARR = re.compile(r"\b(disse|declara|afirmou|apontou|referiu|explicou|questionad|pergunt|garantiu|acrescentou|sublinhou|atirou|confessou|rematou)\b", re.I)
        def good(q):
            q = q.strip()
            return (len(q) >= 20 and not q.endswith("?") and (q[0].isupper() or q[0] in "….") and not NARR.search(q)
                    and q.count(" ") >= 3)
        MATCHY = re.compile(r"reac|reag|flash|conferencia|apos|antevis|vitoria|derrota|empate|classico|derbi|triunfo|jogo|resultado|golo", re.I)

        rec = store.get(mid) or {"quotes": [], "videos": []}
        # só declarações pós-jogo (flash interview / conferência depois do apito final)
        post_from = ko + 95 * 60
        rec["quotes"] = [q for q in rec.get("quotes") or [] if q.get("phase") == "Reação" and (q.get("published") or 0) >= post_from]
        PRE = re.compile(r"antevis|antes do|antes de |lanca o|lancou o|na vespera|amanha|projeta|projetou", re.I)
        def nk(t):
            return re.sub(r"[^a-z0-9 ]", "", zz_norm(t))
        def add_quote(sp, text, n, ts, title, ctx=""):
            text = re.sub(r"\s+", " ", clean(text)).strip(" ,;")
            if len(text) < 30:
                return
            k = nk(text)
            for q in rec["quotes"]:
                qk = nk(q["text"])
                if qk[:60] == k[:60] or qk in k or k in qk:
                    if len(k) > len(qk) and q["speaker"] == sp[0]:
                        q.update({"text": text, "title": title, "url": n.get("url"), "source": n.get("source"), "context": ctx or q.get("context", "")})
                    return
            rec["quotes"].append({"speaker": sp[0], "team": sp[2], "role": sp[3], "fid": sp[4], "text": text, "title": title,
                                  "url": n.get("url"), "source": n.get("source"), "published": ts, "phase": "Reação", "context": ctx})
        for ts, n in news:
            if owner.get(id(n)) != mid or ts < post_from:
                continue
            title = n.get("title") or ""
            body = n.get("article_text") or ""
            if "URL Source:" in body[:400]:
                body = body.split("Published Time:", 1)[-1]
            for _ in range(3):
                body = re.sub(r"!?\[[^\[\]]*\]\([^)]*\)", " ", body)
            blob = zz_norm(title + " " + body[:1500])
            if opp_t and not any(t in blob for t in opp_t) and "sporting" not in zz_norm(title):
                continue
            tnorm = zz_norm(title)
            if PRE.search(tnorm):
                continue
            about = any(t in tnorm for t in opp_t) or MATCHY.search(tnorm)
            m = re.match(r"^(.{2,90}?)[:,]\s*[«“\"](.{15,260})[»”\"]", title)
            title_sp = None
            title_q = None
            if m and (about or ts - ko <= 86400):
                title_sp = who(m.group(1))
                if title_sp and good(m.group(2)):
                    title_q = m.group(2)
            # artigo de declarações de uma só pessoa ("Paulo Fonseca: ...", "Declarações de Farioli após ...")
            # "tudo o que disse X", "as palavras de X", "a conferência de X": o artigo inteiro é dessa pessoa
            _whole = re.search(r"(?:tudo o que (?:disse|diz|falou)|as palavras de|a conferencia de(?: imprensa de)?|o que disse)\s+(.{3,60})$", tnorm)
            whole_sp = who(_whole.group(1)) if _whole else None
            art_sp = whole_sp or (who(title[:70]) if re.match(r"^[^:«\"“]{2,70}:", title) or re.search(r"declara|conferencia|flash|entrevista|reac", tnorm) else None)
            if not art_sp:
                lead = body.strip()[:220]
                if re.search(r"declara|conferencia|flash", zz_norm(lead)):
                    art_sp = who(lead)
            blocks = []  # [orador, [fragmentos], fim, contexto]
            cur = art_sp
            if about or title_sp or art_sp:
                for mm in re.finditer(r"[«“\"]([^«»“”\"\n]{20,1600})[»”\"]", body):
                    q = mm.group(1).strip()
                    if not good(q):
                        continue
                    para_start = body.rfind("\n", 0, mm.start()) + 1
                    pre = body[para_start:mm.start()].strip()
                    if not pre:
                        prev_par = [x.strip() for x in body[:para_start].split("\n") if x.strip()]
                        pre = prev_par[-1] if prev_par and prev_par[-1].endswith("?") else ""
                    gap = body[blocks[-1][2]:mm.start()] if blocks else ""
                    _before = body[max(0, mm.start() - 150):mm.start()]
                    # nome que vem numa pergunta ("E o Maxi?") é o assunto, não quem responde
                    near = None if "?" in _before[-120:] else who(_before, last=True)
                    if blocks and len(gap) < 140 and "?" not in gap and (near is None or near[0] == blocks[-1][0][0]):
                        blocks[-1][1].append(q); blocks[-1][2] = mm.end()
                        continue
                    line = body[para_start:body.find("\n", mm.end()) if body.find("\n", mm.end()) > 0 else len(body)].strip()
                    if re.match(r"^[*#|>-]", line) or (pre and not (pre.endswith("?") or pre.endswith(":") or len(pre) < 140)):
                        continue
                    # cabeçalho "Nome:" ou "Declarações de Nome" entre respostas muda o orador
                    seg = body[(blocks[-1][2] if blocks else 0):mm.start()]
                    for hl in re.findall(r"(?m)^\s*(?:Declara\w+ de |)([A-ZÀ-Ý][\w'À-ÿ. -]{1,40}?)(?::| após| depois)", seg):
                        hs = who(hl)
                        if hs:
                            cur = hs
                    if whole_sp:
                        sp = whole_sp
                    elif cur and len(q) >= 60:
                        sp = cur
                    else:
                        sp = near or cur or title_sp
                    # um jogador não fala de si próprio na 3.ª pessoa ("O Maxi fez uma grande partida"):
                    # nesse caso quem fala é o orador do artigo ou, por omissão, o treinador
                    if sp and sp[3] == "Jogador":
                        _qn = " " + zz_norm(q) + " "
                        if any(re.search(rf"\b{re.escape(t)}\b", _qn) for t in sp[1]) or (pre and any(re.search(rf"\b{re.escape(t)}\b", zz_norm(pre)) for t in sp[1])):
                            alt = cur if cur and cur[0] != sp[0] else (title_sp if title_sp and title_sp[0] != sp[0] else None)
                            if not alt:
                                alt = next((x for x in speakers if x[2] == "sporting" and x[3] == "Treinador"), None)
                            sp = alt
                    if sp:
                        ctx = pre if (pre.endswith("?") or pre.endswith(":")) and 10 < len(pre) < 260 else ""
                        blocks.append([sp, [q], mm.end(), ctx])
                    if len(blocks) >= 10:
                        break
            used_title = False
            for sp, frags, _, ctx in blocks:
                txt = " ".join(f if f[-1:] in ".!?…" else f + "." for f in frags).rstrip(".") if len(frags) > 1 else frags[0]
                if title_q and nk(title_q)[:40] in nk(txt):
                    used_title = True
                add_quote(sp, txt[:1600], n, ts, title, ctx)
            if title_q and not used_title:
                add_quote(title_sp, title_q, n, ts, title, "")
        # artigos "tudo o que disse X": todas as declarações são de X
        for q in rec["quotes"]:
            _m = re.search(r"(?:tudo o que (?:disse|diz|falou)|as palavras de|a conferencia de(?: imprensa de)?|o que disse)\s+(.{3,60})$", zz_norm(q.get("title") or ""))
            _w = who(_m.group(1)) if _m else None
            if _w and _w[0] != q["speaker"]:
                q.update({"speaker": _w[0], "team": _w[2], "role": _w[3], "fid": _w[4]})
        # correção de oradores já guardados: jogador citado na 3.ª pessoa ou na pergunta → é o treinador a falar
        _coach = next((x for x in speakers if x[2] == "sporting" and x[3] == "Treinador"), None)
        for q in rec["quotes"]:
            if q.get("role") != "Jogador" or q.get("team") != "sporting" or not _coach:
                continue
            _sp = next((x for x in speakers if x[0] == q["speaker"]), None)
            if not _sp:
                continue
            _t = " " + zz_norm(q["text"]) + " "
            _c = zz_norm(q.get("context") or "")
            if re.search(r"descreveu|disse|afirmou|referiu|explicou|garantiu|considerou|admitiu|sublinhou|destacou|acrescentou|confessou|frisou", _c):
                _c = ""
            if any(re.search(rf"\b{re.escape(t)}\b", _t) or re.search(rf"\b{re.escape(t)}\b", _c) for t in _sp[1]):
                q.update({"speaker": _coach[0], "role": "Treinador", "fid": None})
        rec["quotes"].sort(key=lambda q: (q["team"] != "sporting", q["role"] != "Treinador", -len(q["text"])))
        # quando há respostas completas, os excertos curtos que já estão contidos nelas saem
        rec["quotes"] = [q for q in rec["quotes"] if not any(o is not q and len(o["text"]) > len(q["text"]) and nk(q["text"])[:50] in nk(o["text"]) for o in rec["quotes"])]
        # a mesma declaração reescrita por jornais diferentes (palavras quase iguais): fica só a mais completa
        def _ws(t):
            return set(w for w in re.split(r"[^a-z0-9]+", zz_norm(t)) if len(w) > 3)
        _kept = []
        for q in sorted(rec["quotes"], key=lambda q: -len(q["text"])):
            wq = _ws(q["text"])
            if any(len(wq & _ws(o["text"])) / max(1, min(len(wq), len(_ws(o["text"])))) >= (0.33 if o["speaker"] == q["speaker"] else 0.55) for o in _kept):
                continue
            _kept.append(q)
        rec["quotes"] = sorted(_kept, key=lambda q: (q["team"] != "sporting", q["role"] != "Treinador", -len(q["text"])))
        if sum(1 for q in rec["quotes"] if len(q["text"]) >= 120) >= 4:
            rec["quotes"] = [q for q in rec["quotes"] if len(q["text"]) >= 50]
        per = {}
        keep = []
        for q in rec["quotes"]:
            per[q["speaker"]] = per.get(q["speaker"], 0) + 1
            if per[q["speaker"]] <= 6:
                keep.append(q)
        rec["quotes"] = keep[:30]
        # vídeos: só pós-jogo, canais oficiais (Sporting, adversário, Liga/Taça/UEFA e detentor dos direitos)
        vids = {v["id"]: v for v in rec.get("videos") or [] if v.get("kind") != "Antevisão" and (v.get("published") or 0) >= ko - 3600}
        POSTK = re.compile(r"flash|entrevista|conferencia|pos-jogo|pos jogo|apos|reac|resumo|highlights|golos|goals|melhores momentos|\d\s*-\s*\d|\d\s*x\s*\d", re.I)
        def vkind(tt):
            return ("Flash interview" if "flash" in tt or "entrevista rapida" in tt else
                    "Conferência" if "conferencia" in tt else
                    "Resumo" if re.search(r"resumo|highlights|melhores momentos|golos|goals", tt) else
                    "Bastidores" if "backstage" in tt or "bastidores" in tt else "Pós-jogo")
        for ts, v in yt:
            tt = zz_norm(v.get("title"))
            if not opp_t or not any(t in tt for t in opp_t):
                continue
            if ts < ko - 3600 or ts > ko + 6 * 86400 or PRE.search(tt):
                continue
            if any(x in tt for x in ("youth league", "sub-", "sporting b ", "feminino", "unlocked")):
                continue
            vids[v["id"]] = {"id": v["id"], "title": v.get("title"), "url": v.get("url"), "thumbnail": v.get("thumbnail") or f"https://i.ytimg.com/vi/{v['id']}/hqdefault.jpg",
                             "kind": vkind(tt), "published": ts, "channel": "Sporting CP"}
        if st == "finished" and ko <= now and (now - ko < 5 * 86400 or not rec.get("yt_searched")) and now - (rec.get("yt_searched") or 0) > 2 * 3600:
            for v in _official_match_videos(home, away, opp, ko, now):
                if v["id"] not in vids:
                    vids[v["id"]] = v
            rec["yt_searched"] = now
        # duplicados (mesma entrevista publicada por dois canais): fica o canal oficial
        seen_k = {}
        PRI = {"Sporting CP": 0, "Liga Portugal": 1, "Taça de Portugal": 1, "Taça da Liga": 1, "UEFA": 1}
        for v in vids.values():
            if re.search(r",\s*golo,", zz_norm(v.get("title") or "")):
                v["kind"] = "Golo"
        for v in sorted(vids.values(), key=lambda v: PRI.get(v.get("channel"), 2)):
            tl = zz_norm(v.get("title") or "")
            if v.get("kind") == "Flash interview":
                tail = tl.split(":", 1)[-1]
                tail = re.sub(r"flash interview( with)?|entrevista rapida( de)?|[^a-z ]", " ", tail)
                kk = ("flash", " ".join(sorted(w for w in tail.split() if len(w) > 2)))
            elif v.get("kind") in ("Resumo", "Conferência", "Pós-jogo") and v.get("channel") != "Sporting CP":
                kk = (v.get("kind"), v.get("channel") if v.get("kind") != "Resumo" else "")
            else:
                kk = (v.get("kind"), v.get("duration") or v["id"])
            seen_k.setdefault(kk, v)
        order = {"Flash interview": 0, "Conferência": 1, "Pós-jogo": 2, "Resumo": 3, "Golo": 4, "Bastidores": 5}
        # apenas conteúdo do Sporting: canal do clube + flash/conferências de treinador e jogadores do Sporting
        sp_names = []
        for sp in speakers:
            if sp[2] != "sporting":
                continue
            w = zz_norm(sp[0]).split()
            if len(w) >= 2:
                sp_names += [" ".join(w), f"{w[0][0]} {w[-1]}"] + ([f"{NICK[w[0]]} {w[-1]}"] if w[0] in NICK else [])
            elif w:
                sp_names.append(w[0])
        def is_scp(v):
            if v.get("channel") == "Sporting CP":
                return True
            tl = zz_norm(v.get("title") or "")
            if v.get("kind") in ("Flash interview", "Conferência", "Pós-jogo"):
                tail = tl.split(":", 1)[-1] if ":" in tl else tl
                tail = re.sub(r"[^a-z0-9 ]", " ", tail)
                tail = re.sub(r"\s+", " ", tail)
                return any(re.search(rf"\b{re.escape(t)}\b", tail) for t in sp_names)
            return False
        # o resumo já está no separador Resumo do jogo
        kept = [v for v in seen_k.values() if is_scp(v) and v.get("kind") != "Resumo"]
        for v in kept:
            if "embed" not in v:
                try:
                    h = session.get(f"https://www.youtube.com/embed/{v['id']}", timeout=20,
                                    headers={"Referer": "https://lionsdenscp.web.app/", "Accept-Language": "pt-PT"}).text
                    v["embed"] = not ('"UNPLAYABLE"' in h or "UNPLAYABLE" in h or "playabilityStatus\":{\"status\":\"ERROR" in h)
                except Exception:
                    pass
        rec["videos"] = sorted(kept, key=lambda v: (order.get(v["kind"], 9), v.get("channel") != "Sporting CP"))[:12]
        rec["quotes"] = [q for q in rec["quotes"] if q.get("team") == "sporting"]
        if rec["quotes"] or rec["videos"]:
            store[mid] = rec
    write_json("match-media.json", {"source": "Imprensa (Record, O Jogo, A Bola, Sporting.pt) e canais oficiais no YouTube (Sporting CP, clubes adversários, Liga Portugal/VSPORTS)", "matches": store,
                                     "yt_seen": {k: v for k, v in yt_seen.items() if now - v < 200 * 86400}})
    print(f"Media center: {len(store)} jogos com declarações/vídeos.")


def _fan_api_key():
    try:
        txt = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "next", "app.js"), encoding="utf-8").read()
        m = re.search(r"FB_CFG=\{apiKey:'([^']+)'", txt)
        return m.group(1) if m else None
    except Exception:
        return None


def cache_crests():
    """Guarda localmente os emblemas dos adversários (a FotMob não envia CORS, e o canvas precisa de imagens da mesma origem)."""
    fx = (safe_existing("fixtures.json") or {}).get("fixtures", [])
    out = ROOT / "assets" / "crests"
    out.mkdir(parents=True, exist_ok=True)
    ids = {str((f.get(s) or {}).get("id")) for f in fx for s in ("home", "away") if (f.get(s) or {}).get("id")}
    for tid in sorted(ids):
        dest = out / f"{tid}.png"
        if dest.exists() and dest.stat().st_size > 500:
            continue
        try:
            r = session.get(f"https://images.fotmob.com/image_resources/logo/teamlogo/{tid}.png", timeout=20,
                            headers={"User-Agent": USER_AGENT})
            if r.ok and r.content[:4] == b"\x89PNG":
                dest.write_bytes(r.content)
        except Exception as e:
            print("crest warning:", tid, e)


def update_ea_ratings():
    """Ratings EA SPORTS FC do plantel (fcratings.com). Só substitui data/ea-ratings.json se
    conseguir ler pelo menos 15 jogadores com OVR e os 6 atributos de cartão."""
    url = "https://www.fcratings.com/clubs/sporting-cp-237"
    try:
        h = session.get(url, timeout=30, headers={"User-Agent": USER_AGENT}).text
    except Exception as e:
        print("EA ratings: aviso", e); return
    m = re.search(r'"@type":"ItemList".*?"itemListElement":(\[.*?\])\}', h, re.S)
    if not m:
        print("EA ratings: lista não encontrada"); return
    try:
        items = json.loads(m.group(1))
    except Exception:
        print("EA ratings: lista ilegível"); return
    body = h[m.end():]
    game = (re.search(r'(FC \d\d) Player Ratings', h) or [None, "FC"])[1]
    out = []
    for it in items:
        href = it.get("url", "").replace("https://www.fcratings.com", "")
        i = body.rfind(href)  # a linha da tabela (os destaques no topo repetem os links)
        if i < 0:
            continue
        txt = re.sub(r"<[^>]+>", " ", body[i:i + 2500])
        nums = [int(x) for x in re.findall(r"(?<![\w.])(\d{2})(?![\w.])", txt)][:7]
        if len(nums) < 7 or not all(20 <= v <= 99 for v in nums):
            continue
        pos = (re.search(r"\b((?:GK|CB|LB|RB|LWB|RWB|CDM|CM|CAM|LM|RM|LW|RW|ST|CF)(?:/(?:GK|CB|LB|RB|LWB|RWB|CDM|CM|CAM|LM|RM|LW|RW|ST|CF))*)\b", txt) or [None, ""])[1]
        out.append({"name": clean(it.get("name")), "pos": pos, "ovr": nums[0], "stats": nums[1:7]})
    distinct = len({(x["ovr"], tuple(x["stats"])) for x in out})
    ovr_sorted = all(out[k]["ovr"] >= out[k + 1]["ovr"] for k in range(len(out) - 1))
    if len(out) >= 15 and distinct >= len(out) * 0.8 and ovr_sorted:
        # jogadores que a leitura falhou mantêm os valores anteriores (se ainda estiverem na lista do site)
        prev = {x["name"]: x for x in ((safe_existing("ea-ratings.json") or {}).get("players") or [])}
        names = {clean(it.get("name")) for it in items}
        got = {x["name"] for x in out}
        out += [prev[n] for n in names if n not in got and n in prev]
        out.sort(key=lambda x: -x["ovr"])
        write_json("ea-ratings.json", {"game": "EA SPORTS " + game, "source": "fcratings.com/clubs/sporting-cp-237",
                                        "updated": now_iso()[:10], "players": out})
        print("EA ratings:", len(out), "jogadores")
    else:
        print("EA ratings: leitura não fiável (", len(out), "lidos,", distinct, "distintos) — mantém os anteriores")


def cache_portraits():
    """Guarda localmente os retratos do Transfermarkt dos jogadores do plantel (assets/portraits/<fotmob_id>.jpg)
    para a Trading Card poder ser exportada em imagem (o canvas precisa de imagens da mesma origem).
    Tenta a versão 'header' (maior) e recorre à 'big'. Renova quando o URL do retrato muda."""
    mk = (safe_existing("mercado.json") or {}).get("players") or []
    out = ROOT / "assets" / "portraits"
    out.mkdir(parents=True, exist_ok=True)
    idx_path = out / "index.json"
    try:
        idx = json.loads(idx_path.read_text(encoding="utf-8"))
    except Exception:
        idx = {}
    changed = False
    for m in mk:
        fid, url = str(m.get("fotmob_id") or ""), m.get("portrait") or ""
        if not fid or not url or "default" in url:
            continue
        dest = out / f"{fid}.jpg"
        if idx.get(fid) == url and dest.exists():
            continue
        for u in (url.replace("/portrait/big/", "/portrait/header/"), url):
            try:
                r = session.get(u, timeout=20, headers={"User-Agent": USER_AGENT, "Referer": "https://www.transfermarkt.pt/"})
                if r.ok and r.content[:3] == b"\xff\xd8\xff" and len(r.content) > 3000:
                    dest.write_bytes(r.content)
                    idx[fid] = url
                    changed = True
                    break
            except Exception as e:
                print("portrait warning:", fid, e)
    if changed:
        idx_path.write_text(json.dumps(idx, indent=1), encoding="utf-8")
    print("Retratos guardados:", len(idx))


def compute_fan_leaderboard():
    """Classificação dos palpites da Fan Zone (/next).

    Lê do Firestore (REST, regras de leitura pública) só os palpites dos jogos terminados ainda não
    pontuados, aplica as regras (3 exato, 1 vencedor/empate, +1 primeiro marcador do Sporting, +1 marca no jogo,
    +1 intervalo, +2 minuto do 1.º golo, +1 golo nos últimos 15', +1 vermelho, +1 amarelos, +1 posse,
    +1 remates à baliza, +1 cantos; ⚡ Duplo ×2 uma vez por mês; medalhas ouro ≥8, prata ≥5, bronze ≥3),
    ignora palpites feitos depois do apito inicial e acumula em data/fan-leaderboard.json.
    Cada jogo é lido uma única vez, por isso o consumo do plano gratuito é mínimo."""
    key = _fan_api_key()
    if not key:
        print("Fan Zone: Firebase ainda não configurado.")
        return
    doc = safe_existing("fan-leaderboard.json") or {}
    doc.setdefault("scored", {}); doc.setdefault("users", {})
    fixtures = (safe_existing("fixtures.json") or {}).get("fixtures") or []
    det = {str(x.get("match_id")): x for x in (safe_existing("match-details.json") or {}).get("fixtures") or []}
    squad = {str(p.get("fotmob_id")): p for p in (safe_existing("squad.json") or {}).get("squad") or []}
    now = time.time()
    todo = [f for f in fixtures if (f.get("status") or {}).get("short") == "finished" and str(f["id"]) not in doc["scored"]
            and (f.get("goals") or {}).get("home") is not None and now - f["date"] > 2 * 3600 and now - f["date"] < 30 * 86400]
    if not todo:
        return
    url = f"https://firestore.googleapis.com/v1/projects/lionsdenscp/databases/(default)/documents:runQuery?key={key}"
    changed = False
    for f in todo:
        mid = str(f["id"])
        body = {"structuredQuery": {"from": [{"collectionId": "picks"}],
                                    "where": {"fieldFilter": {"field": {"fieldPath": "mid"}, "op": "EQUAL", "value": {"stringValue": mid}}}}}
        try:
            r = session.post(url, json=body, timeout=40)
            if r.status_code != 200:
                print("Fan Zone: leitura falhou", r.status_code, r.text[:200]); continue
            rows = [x["document"] for x in r.json() if "document" in x]
        except Exception as e:
            print("Fan Zone:", e); continue
        home = int(f["goals"]["home"]); away = int(f["goals"]["away"])
        sp_home = int((f.get("home") or {}).get("id") or 0) == 9768 or "sporting" in ((f.get("home") or {}).get("name") or "").lower()
        inc = ((det.get(mid) or {}).get("incidents") or {}).get("incidents") or []
        all_goals = sorted([i for i in inc if i.get("incidentType") == "goal"], key=lambda i: float(i.get("time") or 0))
        goals = [i for i in all_goals if bool(i.get("isHome")) == sp_home]
        first = zz_norm(((goals[0].get("player") or {}).get("name")) or "") if goals else ""
        month = datetime.fromtimestamp(f["date"], timezone.utc).strftime("%Y-%m")
        # mercados extra (iguais aos da app, 5-fan.js → predOutcome)
        oc = {}
        if len(all_goals) >= home + away:
            hs = sum(1 for i in goals if float(i.get("time") or 0) <= 45)
            ho = sum(1 for i in all_goals if bool(i.get("isHome")) != sp_home and float(i.get("time") or 0) <= 45)
            oc["ht"] = "W" if hs > ho else ("L" if hs < ho else "D")
            t = float(all_goals[0].get("time") or 0) if all_goals else None
            oc["fg"] = "0" if t is None else ("1" if t <= 15 else "2" if t <= 30 else "3" if t <= 45 else "4" if t <= 60 else "5" if t <= 75 else "6")
            oc["ours"] = [zz_norm((i.get("player") or {}).get("name") or "") for i in goals if not i.get("ownGoal")]
            oc["late"] = "S" if any(float(i.get("time") or 0) > 75 for i in all_goals) else "N"
        if inc:
            oc["rc"] = "S" if any(i.get("incidentType") == "card" and "red" in str(i.get("cardType") or "").lower() for i in inc) else "N"
        def _band(v, lo, hi):
            return "L" if v <= lo else ("M" if v <= hi else "H")
        for grp in ((((det.get(mid) or {}).get("statistics") or {}).get("statistics") or [{}])[0].get("groups") or []):
            for it in grp.get("statisticsItems") or []:
                name = str(it.get("name") or "").strip().lower()
                if it.get("home") is None:
                    continue
                try:
                    mine = float(it.get("home") if sp_home else it.get("away"))
                except (TypeError, ValueError):
                    mine = None
                if "possession" in name and mine is not None and "pos" not in oc:
                    oc["pos"] = "L" if mine < 45 else ("M" if mine <= 55 else "H")
                elif name == "shots on target" and mine is not None and "sot" not in oc:
                    oc["sot"] = _band(mine, 4, 7)
                elif name == "corners" and mine is not None and "cor" not in oc:
                    oc["cor"] = _band(mine, 4, 7)
                elif name == "yellow cards" and "yc" not in oc:
                    try:
                        tot = float(it.get("home") or 0) + float(it.get("away") or 0)
                        oc["yc"] = _band(tot, 3, 6)
                    except (TypeError, ValueError):
                        pass
        sp_goals, op_goals = (home, away) if sp_home else (away, home)
        res = (sp_goals > op_goals) - (sp_goals < op_goals)
        n = 0
        for d in rows:
            F = d.get("fields") or {}
            g = lambda k: list((F.get(k) or {}).values())[0] if F.get(k) else None
            uid, nick = g("uid"), g("nick")
            try:
                h, a = int(g("h")), int(g("a"))
                ts = datetime.fromisoformat(str(g("ts")).replace("Z", "+00:00")).timestamp()
            except Exception:
                continue
            if not uid or ts >= f["date"]:
                continue  # palpite feito depois do início do jogo
            pts = 3 if (h, a) == (home, away) else (1 if (h > a) - (h < a) == (home > away) - (home < away) else 0)
            sc = squad.get(str(g("scorer") or ""))
            if sc and first:
                last = zz_norm(sc.get("name") or "").split()
                if last and last[-1] in first:
                    pts += 1
            ex = dict(kv.split("=", 1) for kv in str(g("extra") or "").split(";") if "=" in kv)
            anyp = squad.get(str(ex.get("any") or ""))
            if anyp and oc.get("ours") is not None:
                last = zz_norm(anyp.get("name") or "").split()
                if last and any(last[-1] in n for n in oc["ours"]):
                    pts += 1
            for k, val in (("ht", 1), ("fg", 2), ("late", 1), ("rc", 1), ("yc", 1), ("pos", 1), ("sot", 1), ("cor", 1)):
                if ex.get(k) and oc.get(k) is not None and ex[k] == oc[k]:
                    pts += val
            base_pts = pts
            u = doc["users"].setdefault(uid, {"nick": nick, "pts": 0, "exact": 0, "played": 0, "months": {}, "monthsPlayed": {}})
            if ex.get("x2") == "1":
                # ⚡ Duplo: só o primeiro jogo do mês (por data) em que o utilizador o usou
                dbl = u.setdefault("doubles", {})
                if dbl.get(month) in (None, mid):
                    dbl[month] = mid
                    pts *= 2
            u["nick"] = nick or u.get("nick")
            u["pts"] += pts; u["played"] += 1; u["exact"] += 1 if (h, a) == (home, away) else 0
            u.setdefault("hist", {})[mid] = pts
            medal = "gold" if base_pts >= 8 else ("silver" if base_pts >= 5 else ("bronze" if base_pts >= 3 else None))
            if medal:
                md = u.setdefault("medals", {}); md[medal] = md.get(medal, 0) + 1
            u["streak"] = u.get("streak", 0) + 1 if pts > 0 else 0
            u["months"][month] = u["months"].get(month, 0) + pts
            u["monthsPlayed"][month] = u["monthsPlayed"].get(month, 0) + 1
            n += 1
        doc["scored"][mid] = {"picks": n, "at": int(now)}
        changed = True
        print(f"Fan Zone: {n} palpites pontuados em {mid}.")
    if changed:
        doc["updated"] = datetime.now(timezone.utc).isoformat()
        write_json("fan-leaderboard.json", doc)


def main():
    mode = os.environ.get("LIONS_DEN_MODE", "full")
    errors = []

    # The live mode is intentionally isolated from the heavy full pipeline.
    # It does not touch news, FBref, ZeroZero or per-player season endpoints.
    if mode == "live":
        try:
            fetch_live_updates()
        except Exception as e:
            errors.append(f"live: {e}")
        try:
            fetch_match_extras()
        except Exception as e:
            errors.append(f"match extras: {e}")
        write_json("status.json", {
            "mode": mode,
            "errors": errors,
            "sources": {"live": True, "news": False, "football_api": False, "fbref": False, "maps": False}
        })
        if errors:
            print("Live refresh completed with warnings:", *errors, sep="\n- ")
        else:
            print("Lion's Den live refresh completed successfully.")
        return

    # News is independent and should not stop football data.
    try:
        fetch_news()
    except Exception as e:
        errors.append(f"news: {e}")
    try:
        fetch_youtube()
    except Exception as e:
        errors.append(f"youtube: {e}")
    try:
        fetch_modalidades()
    except Exception as e:
        errors.append(f"modalidades: {e}")

    if mode in {"full", "football"}:
        try:
            fetch_fotmob_core()
        except Exception as e:
            errors.append(f"fotmob-core: {e}")

        # SofaScore is a free secondary calendar source. If available, use it to
        # refresh the public fixture feed; if it fails, keep the FotMob feed.
        try:
            fetch_sofascore_fixtures()
        except Exception as e:
            print(f"SofaScore fixtures skipped: {e}")
        try:
            fetch_sofascore_standings()
        except Exception as e:
            print(f"SofaScore standings skipped: {e}")
        try:
            fetch_match_contexts()
        except Exception as e:
            print(f"Match context enrichment skipped: {e}")
        try:
            fetch_oddspapi_betano_odds()
        except Exception as e:
            print(f"OddsPapi Betano odds skipped: {e}")
        try:
            fetch_fotmob_competition_standings()
        except Exception as e:
            print(f"FotMob competition standings skipped: {e}")
        try:
            fetch_competition_standings()
        except Exception as e:
            print(f"SofaScore competition standings skipped: {e}")
        try:
            build_team_stats_from_sofa()
        except Exception as e:
            print(f"SofaScore team stats skipped: {e}")
        try:
            fetch_fbref_historical_team_stats()
        except Exception as e:
            print(f"Historical team stats skipped: {e}")
        try:
            fetch_sofascore_match_details()
        except Exception as e:
            print(f"SofaScore match details skipped: {e}")
        try:
            fetch_match_summary_videos()
        except Exception as e:
            print(f"YouTube match summaries skipped: {e}")
        except Exception as e:
            print(f"SofaScore match details skipped: {e}")
        try:
            enrich_player_profiles()
        except Exception as e:
            print(f"Player profile enrichment skipped: {e}")

        try:
            geocode_missing_venues()
        except Exception as e:
            print(f"Map enrichment skipped: {e}")

        try:
            fetch_fbref_stats()
        except Exception as e:
            print(f"FBref enrichment skipped: {e}")
        # Refresh SofaScore player competition stats after FBref writes squad.json.
        # FBref is useful for general player/profile data, but the competition-level
        # stats required by the Stats page live in the SofaScore payload.
        try:
            fetch_sofascore_player_stats()
        except Exception as e:
            print(f"SofaScore player enrichment skipped: {e}")

        try:
            fetch_fsa_fixtures()
            enrich_match_details()
        except Exception as e:
            print(f"Football API enrichment skipped: {e}")

        try:
            enforce_manual_squad()
        except Exception as e:
            print(f"Final squad normalization skipped: {e}")

        try:
            fill_cup_rounds_from_fixtures()
        except Exception as e:
            print(f"Cup rounds fallback skipped: {e}")
        try:
            finalize_player_stats()
        except Exception as e:
            print(f"Final player stats skipped: {e}")
        for step in (fill_player_trophies, fetch_player_analysis, fetch_mercado_and_player_extras, fetch_match_extras, fetch_match_media, compute_fan_leaderboard, cache_crests, cache_portraits, update_ea_ratings):
            try:
                step()
            except Exception as e:
                print(f"{step.__name__} skipped: {e}")

        # TV/transmission is deliberately the LAST fixture enrichment step.
        # Several upstream sources rewrite fixtures.json during the pipeline;
        # applying this here prevents any later source from erasing TV data.
        try:
            enrich_fixture_transmissions()
        except Exception as e:
            print(f"Transmission enrichment skipped: {e}")

    # Always leave a status file so the app can explain which source failed.
    write_json("status.json", {
        "mode": mode,
        "errors": errors,
        "sources": {
            "football_api": bool(FSAPI_KEY),
            "fbref": True,
            "news": True,
            "maps": True,
        }
    })

    if errors:
        print("Completed with warnings:", *errors, sep="\n- ")
    else:
        print("Lion's Den data update completed successfully.")


if __name__ == "__main__":
    main()
