"""Notificações push dos jogos do Sporting (início, golos, golo anulado e final).

Corre no "Relógio de jogo" logo a seguir a cada atualização em direto.
Compara o resultado atual com o último já notificado (data/push-state.json)
e pede o envio ao Worker da Cloudflare, autenticado com o token OIDC do
GitHub Actions. Fora do GitHub (sem token) só mostra o que enviaria.
"""
import json
import os
import time
import urllib.parse
import urllib.request
from pathlib import Path

DATA = Path(os.environ.get("LD_DATA_DIR") or Path(__file__).resolve().parent.parent / "data")
STATE = DATA / "push-state.json"
PUSH_API = "https://lions-den-zerozero-proxy.lionsdenscp.workers.dev/push/send"
SITE = "https://lionsdenscp.web.app"
SPORTING_ID = 9768


def load(name):
    try:
        return json.loads((DATA / name).read_text(encoding="utf-8"))
    except Exception:
        return {}


def oidc_token():
    url, tok = os.environ.get("ACTIONS_ID_TOKEN_REQUEST_URL"), os.environ.get("ACTIONS_ID_TOKEN_REQUEST_TOKEN")
    if not url or not tok:
        return None
    req = urllib.request.Request(url + "&audience=" + urllib.parse.quote("lionsden-push"), headers={"Authorization": "Bearer " + tok})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read())["value"]


def send(msg):
    token = oidc_token()
    if not token:
        print("[simulação]", json.dumps(msg, ensure_ascii=False))
        return True
    req = urllib.request.Request(PUSH_API, data=json.dumps(msg).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            print("push:", msg["title"], "→", r.read().decode()[:200])
            return True
    except Exception as e:
        print("push falhou:", msg["title"], e)
        return False


def is_sporting(team):
    return int((team or {}).get("id") or 0) == SPORTING_ID or "sporting" in str((team or {}).get("name", "")).lower()


def main():
    now = time.time()
    state = {}
    try:
        state = json.loads(STATE.read_text(encoding="utf-8"))
    except Exception:
        pass
    matches = state.setdefault("matches", {})
    fixtures = load("fixtures.json").get("fixtures") or []
    extra = load("match-extra.json").get("matches") or {}
    details = {str(d.get("match_id")): d for d in (load("match-details.json").get("fixtures") or [])}
    changed = False

    for f in fixtures:
        ts = float(f.get("date") or 0)
        if not ts or not (-10 * 60 <= now - ts < 4 * 3600):
            continue
        mid = str(f.get("id"))
        home, away = f.get("home") or {}, f.get("away") or {}
        if not (is_sporting(home) or is_sporting(away)):
            continue
        hn, an = home.get("name") or "Casa", away.get("name") or "Fora"
        we_home = is_sporting(home)
        opp = an if we_home else hn
        live = (extra.get(mid) or {}).get("live") or {}
        fstat = str((f.get("status") or {}).get("short", "")).lower()
        started = bool(live.get("started")) or fstat in ("live", "finished")
        finished = bool(live.get("finished")) or fstat == "finished"
        g = f.get("goals") or {}
        h, a = g.get("home"), g.get("away")
        by_team = {int(t.get("id") or 0): t.get("score") for t in (live.get("teams") or [])}
        if by_team.get(int(home.get("id") or 0)) is not None:
            h, a = by_team.get(int(home.get("id") or 0)), by_team.get(int(away.get("id") or 0))
        try:
            h, a = int(h or 0), int(a or 0)
        except (TypeError, ValueError):
            continue
        minute = live.get("liveTime") or ""
        url = f"{SITE}/#/jogo/{mid}"
        tag = f"jogo-{mid}"
        st = matches.get(mid)

        if st is None:
            # primeiro contacto com este jogo: se já vai a meio (relógio arrancou tarde) não repete golos antigos
            st = matches[mid] = {"score": [h, a] if started and now - ts > 10 * 60 else [0, 0],
                                 "start": started and now - ts > 20 * 60, "final": finished}
            changed = True
            if finished:
                continue

        if started and not st.get("start"):
            if send({"kind": "match", "tag": tag, "url": url, "title": f"Começou! {hn} – {an}",
                     "body": "Acompanha o jogo em direto no Lion's Den."}):
                st["start"] = True
                changed = True

        lh, la = st.get("score") or [0, 0]
        if (h, a) != (lh, la) and started:
            score_txt = f"{hn} {h}–{a} {an}"
            if h + a > lh + la:
                sporting_scored = (h > lh) if we_home else (a > la)
                scorer = ""
                goals = [i for i in ((details.get(mid) or {}).get("incidents") or {}).get("incidents") or [] if i.get("incidentType") == "goal"]
                side_home = (h > lh)
                side_goals = sorted([i for i in goals if bool(i.get("isHome")) == side_home], key=lambda i: float(i.get("time") or 0))
                n_side = h if side_home else a
                if len(side_goals) >= n_side >= 1:
                    last = side_goals[n_side - 1]
                    name = ((last.get("player") or {}).get("name") or last.get("description") or "").strip()
                    if name:
                        scorer = f" · {last.get('time')}' {name}" + (" (AG)" if last.get("ownGoal") else "")
                elif minute:
                    scorer = f" · {minute}"
                title = "GOLO DO SPORTING! ⚽" if sporting_scored else f"Golo do {opp}"
                ok = send({"kind": "goal", "tag": tag, "url": url, "title": title, "body": score_txt + scorer})
            else:
                ok = send({"kind": "goal", "tag": tag, "url": url, "title": "Golo anulado", "body": score_txt + (f" · {minute}" if minute else "")})
            if ok:
                st["score"] = [h, a]
                changed = True

        if finished and not st.get("final"):
            us, them = (h, a) if we_home else (a, h)
            verdict = "Vitória do Sporting! 🦁" if us > them else ("Empate." if us == them else "Derrota do Sporting.")
            if send({"kind": "match", "tag": tag, "url": url, "title": f"Final: {hn} {h}–{a} {an}",
                     "body": verdict + " Vê o resumo, as notas e as estatísticas."}):
                st["final"] = True
                st["score"] = [h, a]
                changed = True

    # limpa jogos antigos
    for k in list(matches):
        f = next((x for x in fixtures if str(x.get("id")) == k), None)
        if not f or now - float(f.get("date") or 0) > 3 * 86400:
            matches.pop(k, None)
            changed = True
    if changed:
        STATE.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
