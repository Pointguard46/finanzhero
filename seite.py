#!/usr/bin/env python3
"""Baut die Online-Version von Finanzhero als fertige Dateien, ohne eigenen Server (z. B. für GitHub Pages).

Start: python3 seite.py [Zielordner]   (Standard: _site)
"""
import json
import os
import re
import shutil
import sys

import server

ZIEL = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(server.BASE, "_site"))
TAGE = 60  # so viele Tage bleiben im Archiv


def ohne_anreisser(eintraege):
    # Öffentlich nur Schlagzeile und Link zeigen: die Anreißertexte gehören den Medien
    return [{**e, "text": ""} for e in eintraege]


def schreibe(name, daten):
    pfad = os.path.join(ZIEL, "daten", name)
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    with open(pfad, "w", encoding="utf-8") as f:
        json.dump(daten, f, ensure_ascii=False)


def main():
    server.refresh()
    st = server.state
    if not st["news"]:
        sys.exit("Keine Nachrichten geladen. Die bisherige Seite bleibt online.")
    os.makedirs(ZIEL, exist_ok=True)
    for name, _ in server.FILES.values():  # nur die freigegebenen Dateien, nie der ganze Ordner
        ziel = os.path.join(ZIEL, name)
        os.makedirs(os.path.dirname(ziel), exist_ok=True)
        shutil.copyfile(os.path.join(server.WEB, name), ziel)
    index = os.path.join(ZIEL, "index.html")
    with open(index, encoding="utf-8") as f:
        seite = f.read()
    seite, n = re.subn(r"<body>", "<body data-statisch>", seite)
    if n != 1:
        sys.exit("index.html hat kein eindeutiges <body>")
    with open(index, "w", encoding="utf-8") as f:
        f.write(seite)
    tage = server.days()[:TAGE]
    for tag in tage:
        with open(os.path.join(server.ARCHIVE, tag + ".json"), encoding="utf-8") as f:
            d = json.load(f)
        for k in ("top", "top_en"):
            if k in d:
                d[k] = ohne_anreisser(d[k])
        schreibe("tage/%s.json" % tag, d)
    schreibe("tage.json", tage)
    schreibe("news.json", {"news": ohne_anreisser(st["news"]), "updated": st["updated"], "errors": st["errors"], "loading": False})
    print("Fertig:", len(st["news"]), "Meldungen,", len(st["markets"]), "Kurse,", len(tage), "Tage. Nicht erreichbar:", st["errors"] or "nichts")


if __name__ == "__main__":
    main()
