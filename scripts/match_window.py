"""Diz ao "Relógio de jogo" o que fazer agora.

Escreve uma linha:
  live          jogo do Sporting a decorrer (ou acabado há pouco) -> atualizar
  soon <seg>    próximo jogo começa dentro de <seg> segundos (até 5h30)
  done          jogo acabou há 20-50 min -> pedir o pós-jogo completo e parar
  none          nada a fazer
"""
import json
import time
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"


def load(name):
    try:
        return json.loads((DATA / name).read_text(encoding="utf-8"))
    except Exception:
        return {}


def main():
    now = time.time()
    fixtures = load("fixtures.json").get("fixtures") or []
    extra = load("match-extra.json").get("matches") or {}
    soon = None
    for f in sorted(fixtures, key=lambda x: x.get("date") or 0):
        ts = float(f.get("date") or 0)
        if not ts:
            continue
        live = (extra.get(str(f.get("id"))) or {}).get("live") or {}
        finished = str((f.get("status") or {}).get("short", "")).lower() == "finished" or bool(live.get("finished"))
        age = now - ts
        if -15 * 60 <= age < 3.5 * 3600 and not finished:
            print("live")
            return
        if finished and 0 <= age < 135 * 60:
            print("live")  # continua uns minutos para apanhar estatísticas e notas finais
            return
        if finished and 135 * 60 <= age < 165 * 60:
            print("done")
            return
        if 0 < ts - now <= 5.5 * 3600 and soon is None:
            soon = int(ts - now)
    print(f"soon {soon}" if soon is not None else "none")


if __name__ == "__main__":
    main()
