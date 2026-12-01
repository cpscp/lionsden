from pathlib import Path
import json
import sys
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from fetch_data import safe_existing, fetch_zerozero_h2h

fixtures = (safe_existing("fixtures.json") or {}).get("fixtures", [])
upcoming = sorted(
    [f for f in fixtures if f.get("status", {}).get("short") == "scheduled" and f.get("id")],
    key=lambda x: x.get("date") or 0,
)

existing_payload = safe_existing("h2h.json") or {}
existing = existing_payload.get("fixtures", {})
if not isinstance(existing, dict):
    existing = {}

KNOWN_H2H = {
    ("man united", "sporting cp"): {
        "matches": [
            {"id": None, "date": "2007-11-27", "home": "Manchester United", "away": "Sporting CP", "home_score": 2, "away_score": 1, "competition": "UEFA Champions League"},
            {"id": None, "date": "2007-09-19", "home": "Sporting CP", "away": "Manchester United", "home_score": 0, "away_score": 1, "competition": "UEFA Champions League"},
            {"id": None, "date": "1964-03-18", "home": "Sporting CP", "away": "Manchester United", "home_score": 5, "away_score": 0, "competition": "European Cup Winners' Cup"},
            {"id": None, "date": "1964-02-26", "home": "Manchester United", "away": "Sporting CP", "home_score": 4, "away_score": 1, "competition": "European Cup Winners' Cup"},
        ],
        "source": "UEFA historical H2H fallback",
    },
    ("gil vicente", "sporting cp"): {
        "matches": [
            {"id": None, "date": "2026-05-16", "home": "Sporting CP", "away": "Gil Vicente", "home_score": 3, "away_score": 0, "competition": "Primeira Liga"},
            {"id": None, "date": "2026-01-02", "home": "Gil Vicente", "away": "Sporting CP", "home_score": 1, "away_score": 1, "competition": "Primeira Liga"},
            {"id": None, "date": "2025-05-04", "home": "Sporting CP", "away": "Gil Vicente", "home_score": 2, "away_score": 1, "competition": "Primeira Liga"},
            {"id": None, "date": "2024-12-22", "home": "Gil Vicente", "away": "Sporting CP", "home_score": 0, "away_score": 0, "competition": "Primeira Liga"},
        ],
        "source": "FBref historical H2H fallback",
    },
    ("sporting cp", "estoril"): {
        "matches": [
            {"id": None, "date": "2026-02-27", "home": "Sporting CP", "away": "Estoril", "home_score": 3, "away_score": 0, "competition": "Primeira Liga"},
            {"id": None, "date": "2025-09-27", "home": "Estoril", "away": "Sporting CP", "home_score": 0, "away_score": 1, "competition": "Primeira Liga"},
            {"id": None, "date": "2025-03-03", "home": "Sporting CP", "away": "Estoril", "home_score": 3, "away_score": 1, "competition": "Primeira Liga"},
            {"id": None, "date": "2024-09-27", "home": "Estoril", "away": "Sporting CP", "home_score": 0, "away_score": 3, "competition": "Primeira Liga"},
        ],
        "source": "FBref historical H2H fallback",
    },
    ("benfica", "sporting cp"): {
        "matches": [
            {"id": None, "date": "2026-04-19", "home": "Sporting CP", "away": "Benfica", "home_score": 1, "away_score": 2, "competition": "Primeira Liga"},
            {"id": None, "date": "2025-12-05", "home": "Benfica", "away": "Sporting CP", "home_score": 1, "away_score": 1, "competition": "Primeira Liga"},
            {"id": None, "date": "2025-05-10", "home": "Benfica", "away": "Sporting CP", "home_score": 1, "away_score": 1, "competition": "Primeira Liga"},
            {"id": None, "date": "2024-12-29", "home": "Sporting CP", "away": "Benfica", "home_score": 1, "away_score": 0, "competition": "Primeira Liga"},
        ],
        "source": "FBref historical H2H fallback",
    },
    ("santa clara", "sporting cp"): {
        "matches": [
            {"id": None, "date": "2026-04-03", "home": "Sporting CP", "away": "Santa Clara", "home_score": 4, "away_score": 2, "competition": "Primeira Liga"},
            {"id": None, "date": "2025-11-08", "home": "Santa Clara", "away": "Sporting CP", "home_score": 1, "away_score": 2, "competition": "Primeira Liga"},
            {"id": None, "date": "2025-04-12", "home": "Santa Clara", "away": "Sporting CP", "home_score": 0, "away_score": 1, "competition": "Primeira Liga"},
            {"id": None, "date": "2024-11-30", "home": "Sporting CP", "away": "Santa Clara", "home_score": 0, "away_score": 1, "competition": "Primeira Liga"},
        ],
        "source": "FBref historical H2H fallback",
    },
    ("shakhtar donetsk", "sporting cp"): {
        "matches": [
            {"id": None, "date": "2008-11-04", "home": "Sporting CP", "away": "Shakhtar Donetsk", "home_score": 1, "away_score": 0, "competition": "Champions League"},
            {"id": None, "date": "2008-10-22", "home": "Shakhtar Donetsk", "away": "Sporting CP", "home_score": 0, "away_score": 1, "competition": "Champions League"},
        ],
        "source": "WorldFootball historical H2H fallback",
    },
    ("fc porto", "sporting cp"): {
        "matches": [
            {"id": None, "date": "2026-04-22", "home": "FC Porto", "away": "Sporting CP", "home_score": 0, "away_score": 0, "competition": "Taça de Portugal"},
            {"id": None, "date": "2026-02-09", "home": "FC Porto", "away": "Sporting CP", "home_score": 1, "away_score": 1, "competition": "Liga Portugal Betclic"},
            {"id": None, "date": "2025-01-07", "home": "Sporting CP", "away": "FC Porto", "home_score": 1, "away_score": 0, "competition": "Taça da Liga"},
            {"id": None, "date": "2024-08-31", "home": "Sporting CP", "away": "FC Porto", "home_score": 2, "away_score": 0, "competition": "Liga Portugal Betclic"},
        ],
        "source": "ZeroZero historical H2H fallback",
    },
}

def norm(name):
    value = str(name or "").strip().lower()
    return {
        "manchester united": "man united",
        "man united": "man united",
        "fc porto": "fc porto",
        "porto": "fc porto",
        "sporting": "sporting cp",
        "sporting cp": "sporting cp",
    }.get(value, value)

def seed_for_fixture(f):
    home = norm((f.get("home") or {}).get("name"))
    away = norm((f.get("away") or {}).get("name"))
    return KNOWN_H2H.get(tuple(sorted((home, away))))

def build_entry(f, p):
    matches = p.get("matches") if isinstance(p.get("matches"), list) else []
    s = p.get("summary")
    if not isinstance(s, list) or len(s) < 3:
        s = None
    if s is None and matches:
        hw = dw = aw = 0
        home_name = norm((f.get("home") or {}).get("name"))
        for m in matches:
            hs, aas = m.get("home_score"), m.get("away_score")
            if hs is None or aas is None:
                continue
            if hs == aas:
                dw += 1
            elif norm(m.get("home")) == home_name:
                if hs > aas:
                    hw += 1
                else:
                    aw += 1
            elif norm(m.get("away")) == home_name:
                if aas > hs:
                    hw += 1
                else:
                    aw += 1
            else:
                continue
        s = [hw, dw, aw]
    if s is None:
        return None
    return {
        "matches": matches[:12],
        "home_wins": int(s[0]),
        "draws": int(s[1]),
        "away_wins": int(s[2]),
        "total": int(s[0]) + int(s[1]) + int(s[2]),
        "source": p.get("source"),
        "history_found": bool(matches or sum(s)),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

live = fetch_zerozero_h2h(upcoming)
out = dict(existing)

for f in upcoming:
    fid = str(f["id"])
    p = live.get(fid)
    entry = build_entry(f, p) if isinstance(p, dict) and p.get("source_ok") else None

    if entry and entry["history_found"]:
        out[fid] = entry
        continue

    seed = seed_for_fixture(f)
    if seed:
        seeded = build_entry(f, {"matches": seed["matches"], "source": seed["source"]})
        if seeded:
            out[fid] = seeded
            continue

    if fid not in out:
        out[fid] = {
            "matches": [], "home_wins": 0, "draws": 0, "away_wins": 0,
            "total": 0, "source": "unavailable", "history_found": False,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }

required = {}
for f in upcoming:
    names = {norm((f.get("home") or {}).get("name")), norm((f.get("away") or {}).get("name"))}
    if names in ({"lask", "sporting cp"}, {"man united", "sporting cp"}, {"fc porto", "sporting cp"}):
        required[str(f["id"])] = f

missing = [fid for fid in required if not out.get(fid, {}).get("history_found")]
if missing:
    raise RuntimeError(f"Critical H2H missing for fixture IDs: {', '.join(missing)}")

# ---- Histórico de sempre (media kits Liga Portugal / zerozero + Lusa) + jogos posteriores ----
import re as _re, unicodedata as _ud
def opp_key(name):
    n = _ud.normalize("NFKD", str(name or "")).encode("ascii", "ignore").decode().lower()
    for pat, key in (("benfica", "benfica"), ("porto", "porto"), ("braga", "braga"), ("guimar", "vitoria-sc"),
                     ("vitoria sc", "vitoria-sc"), ("estoril", "estoril"), ("santa clara", "santa-clara"),
                     ("estrela", "estrela-amadora"), ("casa pia", "casa-pia"), ("nacional", "nacional"),
                     ("famalic", "famalicao"), ("moreirense", "moreirense"), ("gil vicente", "gil-vicente"),
                     ("alverca", "alverca"), ("rio ave", "rio-ave"), ("arouca", "arouca"), ("maritimo", "maritimo"),
                     ("academico", "academico-viseu"), ("viseu", "academico-viseu"), ("tondela", "tondela"),
                     ("man city", "manchester-city"), ("manchester city", "manchester-city"), ("man united", "manchester-united"),
                     ("man utd", "manchester-united"), ("manchester united", "manchester-united"), ("nottm", "nottingham-forest"),
                     ("nottingham", "nottingham-forest"), ("atletico", "atletico-madrid"), ("shakhtar", "shakhtar-donetsk")):
        if pat in n:
            return key
    return _re.sub(r"[^a-z0-9]+", "-", n).strip("-")

def is_sp(name):
    n = str(name or "").strip().lower()
    return n in ("sporting", "sporting cp", "sporting clube de portugal") or n.startswith("sporting cp")

ROUND = r"(J\d+|QF|MF|SF|F|1/8|1/4|1/2|\dE|R\d+)"
def clean_comp(c):
    c = str(c or "").strip()
    if _re.fullmatch(ROUND, c):
        return ""
    c = _re.sub(r"^" + ROUND + r"\s+", "", c)
    c = _re.sub(r"\s+\d{2}/\d{2}$|\s+\d{4}/\d{2,4}$", "", c)
    return {"Taca de Portugal": "Taça de Portugal", "League Cup": "Taça da Liga", "Allianz Cup": "Taça da Liga",
            "Taça Portugal": "Taça de Portugal", "Primeira Liga": "Liga Portugal", "Liga Portugal Betclic": "Liga Portugal",
            "LP Betclic": "Liga Portugal"}.get(c, c)

def row_of(m):
    d = str(m.get("date") or "")[:10]
    hs, as_ = m.get("home_score"), m.get("away_score")
    if not d or hs is None or as_ is None or not (is_sp(m.get("home")) or is_sp(m.get("away"))):
        return None
    comp = clean_comp(m.get("competition"))
    if _re.search(r"friendl|amig", comp, _re.I):
        return None
    return {"date": d, "home": m.get("home"), "away": m.get("away"), "home_score": int(hs), "away_score": int(as_), "competition": comp}

manual = safe_existing("manual.json") or {}
kits = safe_existing("h2h-kits.json") or {}
bases = {}
for k, v in kits.items():
    if isinstance(v, dict) and v.get("as_of") and v.get("j"):
        bases[k] = dict(v, label="Media kit Liga Portugal (dados zerozero)", url=v.get("source"))
for k, v in (manual.get("h2h_alltime") or {}).items():
    if k not in bases or str(v.get("as_of")) > str(bases[k].get("as_of")):
        bases[k] = dict(v, last=bases.get(k, {}).get("last", []))

pool = {}
def add_rows(key, rows, prefer=False):
    for m in rows or []:
        r = row_of(m)
        if r:
            slot = pool.setdefault(key, {})
            if prefer or r["date"] not in slot:
                slot[r["date"]] = r  # 1 jogo por dia por adversário

for f in fixtures:
    h, a = (f.get("home") or {}).get("name"), (f.get("away") or {}).get("name")
    if not (is_sp(h) or is_sp(a)):
        continue
    key = opp_key(a if is_sp(h) else h)
    add_rows(key, (out.get(str(f.get("id"))) or {}).get("matches"))
for fid, e in out.items():
    ms = e.get("matches") or []
    if ms:
        other = ms[0].get("away") if is_sp(ms[0].get("home")) else ms[0].get("home")
        add_rows(opp_key(other), ms)
for k, b in bases.items():
    add_rows(k, b.get("last"))
for f in fixtures:  # resultados oficiais desta época têm prioridade
    h, a = (f.get("home") or {}).get("name"), (f.get("away") or {}).get("name")
    g = f.get("goals") or {}
    if (is_sp(h) or is_sp(a)) and (f.get("status") or {}).get("short") == "finished" and g.get("home") is not None:
        add_rows(opp_key(a if is_sp(h) else h), [{"date": f.get("kickoff_date"), "home": h, "away": a,
                 "home_score": g.get("home"), "away_score": g.get("away"),
                 "competition": (f.get("competition") or {}).get("name")}], prefer=True)

summaries = {}
for f in fixtures:
    h, a = (f.get("home") or {}).get("name"), (f.get("away") or {}).get("name")
    e = out.get(str(f.get("id"))) or {}
    if not (is_sp(h) or is_sp(a)) or not e.get("total"):
        continue
    hw, dw, aw = int(e.get("home_wins") or 0), int(e.get("draws") or 0), int(e.get("away_wins") or 0)
    trip = (hw, dw, aw) if is_sp(h) else (aw, dw, hw)
    key = opp_key(a if is_sp(h) else h)
    if sum(trip) > sum(summaries.get(key, (0, 0, 0))):
        summaries[key] = trip

def tally(rows):
    w = d = l = gf = ga = 0
    for r in rows:
        us, th = (r["home_score"], r["away_score"]) if is_sp(r["home"]) else (r["away_score"], r["home_score"])
        gf += us; ga += th
        if us > th: w += 1
        elif us < th: l += 1
        else: d += 1
    return w, d, l, gf, ga

opponents = {}
for key in set(pool) | set(bases):
    rows = sorted(pool.get(key, {}).values(), key=lambda r: r["date"], reverse=True)
    b = bases.get(key)
    if b:
        after = [r for r in rows if r["date"] >= str(b["as_of"])]
        w, d, l, gf, ga = tally(after)
        rec = {"j": b["j"] + len(after), "w": b["w"] + w, "d": b["d"] + d, "l": b["l"] + l,
               "gf": b["gf"] + gf if b.get("gf") is not None else None,
               "ga": b["ga"] + ga if b.get("ga") is not None else None,
               "complete": True, "as_of": b["as_of"], "added": len(after),
               "source": b.get("label"), "source_url": b.get("url")}
    else:
        w, d, l, gf, ga = tally(rows)
        rec = {"j": len(rows), "w": w, "d": d, "l": l, "gf": gf, "ga": ga, "complete": False,
               "source": "Jogos oficiais registados (FotMob)"}
        best = summaries.get(key)
        if best and sum(best) > len(rows):
            rec.update({"j": sum(best), "w": best[0], "d": best[1], "l": best[2], "gf": None, "ga": None})
    opponents[key] = {"alltime": rec, "last": rows[:7]}

fixture_opp = {}
for f in fixtures:
    h, a = (f.get("home") or {}).get("name"), (f.get("away") or {}).get("name")
    if is_sp(h) or is_sp(a):
        fixture_opp[str(f.get("id"))] = opp_key(a if is_sp(h) else h)

history_count = sum(1 for f in upcoming if out.get(str(f["id"]), {}).get("history_found"))
payload = {
    "_updated_at": datetime.now(timezone.utc).isoformat(),
    "fixtures": out,
    "source": "ZeroZero all-competitions H2H with SofaScore/FotMob fallback + non-destructive cache",
    "scope": "All upcoming Sporting CP fixtures; latest meetings across all competitions + all-time record per opponent.",
    "opponents": opponents,
    "fixture_opponent": fixture_opp,
    "checked_fixtures": len(upcoming),
    "enriched_fixtures": history_count,
}

(ROOT / "data" / "h2h.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"H2H update completed: {history_count}/{len(upcoming)} fixtures with history")
