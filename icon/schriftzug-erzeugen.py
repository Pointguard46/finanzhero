"""Zeichnet den Schriftzug „Finanzhero“ für die Kopfzeile. Alle Buchstaben sind selbst konstruiert, es wird keine Schriftart gebraucht.

Aufruf: python3 icon/schriftzug-erzeugen.py
Schreibt icon/finanzhero-schriftzug.svg und tauscht das Logo in web/index.html aus.
"""
import re
from pathlib import Path

WEISS, ROT, DUNKEL = "#fff", "#ff4848", "#c41e34"
# Grundlinie y = 600, Kleinbuchstaben ab y = 180, Strichstärke 114. Je Buchstabe: (Breite, Linien, Flächen)
BOGEN = "M50 372C50 280 88 230 159 230S268 280 268 372V600"
OVAL = "M50 390C50 280 88 230 159 230S268 280 268 390S230 550 159 550S50 500 50 390Z"
BUCHSTABEN = {
    "n": (318, "M50 180V600" + BOGEN, ""),
    "h": (318, "M50 0V600" + BOGEN, ""),
    "a": (318, "M268 180V600" + OVAL, ""),
    "o": (318, OVAL, ""),
    "r": (222, "M50 180V600M50 372C50 280 96 230 170 230H222", ""),
    "e": (314, "M268 412V390C268 280 230 230 159 230S50 280 50 390S88 550 166 550H290", "M60 360H318V432H60Z"),
    "z": (290, "", "M-4 176H294V274L148 490H294V600H-4V502L142 286H-4Z"),
}
ABSTAND = 54


def schriftzug():
    linien, flaechen, x = [], [], 492
    for b in "nanzhero":
        breite, linie, flaeche = BUCHSTABEN[b]
        if linie:
            linien.append(f'<path transform="translate({x})" stroke="{WEISS}" d="{linie}"/>')
        if flaeche:
            flaechen.append(f'<path transform="translate({x})" fill="{WEISS}" d="{flaeche}"/>')
        x += breite + ABSTAND
    # F und i teilen sich den oberen Balken, er ist zugleich der i-Punkt
    f = f'<path fill="{WEISS}" d="M0 0H490L457 124H140V236H290L258 350H140V600H0ZM326 180H440V600H326Z"/>'
    umhang = (f'<path fill="{ROT}" d="M60 0C-40 0 -92 40 -124 124C-164 240 -226 356 -350 440C-268 470 -214 468 -160 438C-172 512 -200 566 -254 622C-160 636 -86 606 -30 546C-16 580 -6 592 10 600H40Z"/>'
              f'<path fill="{DUNKEL}" d="M8 84C-40 226 -84 350 -160 438C-172 512 -200 566 -254 622C-130 540 -36 390 8 84Z"/>')
    ende = x - ABSTAND
    return (f'<svg class="schriftzug" xmlns="http://www.w3.org/2000/svg" viewBox="-350 0 {ende + 350 + 40:.0f} 626" aria-hidden="true">{umhang}'
            f'<g transform="translate(48) skewX(-9.1)">{f}<g fill="none" stroke-width="114">{"".join(linien)}</g>{"".join(flaechen)}</g></svg>')


if __name__ == "__main__":
    hier = Path(__file__).resolve().parent
    svg = schriftzug()
    (hier / "finanzhero-schriftzug.svg").write_text(svg + "\n")
    seite = hier.parent / "web" / "index.html"
    html = seite.read_text()
    neu, n = re.subn(r'(<a class="marke"[^>]*>).*?</a>', lambda m: m[1] + svg + "</a>", html, count=1, flags=re.S)
    assert n == 1, "Logo in index.html nicht gefunden"
    seite.write_text(neu)
