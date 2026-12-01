#!/usr/bin/env python3
"""Lê os media kits oficiais da Liga Portugal (dados zerozero) e extrai o
histórico total Sporting vs adversário + últimos jogos. Uso pontual (Actions):
  python3 scripts/h2h_kits.py  -> escreve data/h2h-kits.json
"""
import json, re, subprocess, sys, urllib.request, os
BASE = "https://www.ligaportugal.pt/backoffice/assets/"
BLOB = "https://ligaportugalstorage.blob.core.windows.net/backoffice/assets/"
MESES = {m: i+1 for i, m in enumerate("janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split())}

def pdf_text(name):
    for b in (BASE, BLOB):
        try:
            req = urllib.request.Request(b + name, headers={"User-Agent": "Mozilla/5.0"})
            data = urllib.request.urlopen(req, timeout=60).read()
            if data[:4] == b"%PDF":
                open("/tmp/k.pdf", "wb").write(data)
                return subprocess.run(["pdftotext", "-layout", "/tmp/k.pdf", "-"], capture_output=True, text=True).stdout, b + name
        except Exception as e:
            print("  fail", b, e, file=sys.stderr)
    return None, None

def parse(name, txt):
    sp_home = name.startswith("Sporting_CP_")
    m = re.search(r"(\d{1,2}) de (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro) (\d{4})", txt)
    date = f"{m.group(3)}-{MESES[m.group(2)]:02d}-{int(m.group(1)):02d}" if m else None
    t = re.search(r"^\s*Total\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)", txt, re.M)
    if not t:
        return {"error": "no total", "date": date}
    j, hw, d, aw, hg, ag = map(int, t.groups())
    w, l, gf, ga = (hw, aw, hg, ag) if sp_home else (aw, hw, ag, hg)
    rows = []
    for mm in re.finditer(r"^\s*(\d{4}-\d{2}-\d{2})\s+(.+?)\s+(\d+)-(\d+)\s+(.+?)(?:\s{2,}(.*))?$", txt, re.M):
        dt, h, hs, as_, a, rest = mm.groups()
        if "Sporting" not in h and "Sporting" not in a:
            continue
        comp = re.split(r"\s{2,}", (rest or "").strip())[0] if rest else ""
        rows.append({"date": dt, "home": h.strip(), "away": a.strip(), "home_score": int(hs), "away_score": int(as_), "competition": comp})
    seen = set(); uniq = []
    for r in rows:
        k = (r["date"], r["home"], r["away"])
        if k not in seen:
            seen.add(k); uniq.append(r)
    uniq.sort(key=lambda r: r["date"], reverse=True)
    return {"as_of": date, "j": j, "w": w, "d": d, "l": l, "gf": gf, "ga": ga, "last": uniq[:10]}

def main():
    kits = json.load(open("data/manual.json")).get("h2h_kits", {})
    out = {}
    for key, name in kits.items():
        txt, url = pdf_text(name)
        print(key, name, "ok" if txt else "MISSING", file=sys.stderr)
        if not txt:
            continue
        r = parse(name, txt); r["source"] = url
        out[key] = r
        print(" ", {k: v for k, v in r.items() if k != "last"}, len(r.get("last", [])), file=sys.stderr)
    json.dump(out, open("data/h2h-kits.json", "w"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main()
