"""Zeichnet das Icon für Finanzhero: ein weißes F mit rotem Umhang auf Blau.

Aufruf: python3 icon/icon-erzeugen.py   (braucht Pillow)
Schreibt die drei Größen in diesen Ordner und die Bilder für die App nach web/.
"""
from pathlib import Path
from PIL import Image, ImageDraw

N, S = 1024, 4  # Kantenlänge und Kantenglättung
BLAU, WEISS, ROT, DUNKEL = (35, 35, 255), (255, 255, 255), (255, 72, 72), (196, 30, 52)


def pfad(start, *stuecke):
    """Linienzug aus Bézierkurven (drei Punkte) und Geraden (ein Punkt)."""
    punkte = [start]
    for s in stuecke:
        if len(s) == 1:
            punkte.append(s[0])
            continue
        ecken = (punkte[-1], *s)
        for i in range(1, 61):
            t = i / 60
            g = ((1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3)
            punkte.append(tuple(sum(w * p[k] for w, p in zip(g, ecken)) for k in (0, 1)))
    return punkte


def icon():
    bild = Image.new("RGB", (N * S, N * S), BLAU)
    d = ImageDraw.Draw(bild)

    def flaeche(punkte, farbe, neigung=0.0):
        d.polygon([((x + neigung * (512 - y)) * S, y * S) for x, y in punkte], fill=farbe)

    # Umhang, weht von der Schulter nach hinten, mit dunkler Falte
    flaeche(pfad((470, 214), [(380, 214), (330, 250), (300, 330)], [(262, 440), (210, 560), (96, 640)],
                 [(170, 664), (214, 664), (262, 640)], [(250, 710), (226, 760), (176, 812)],
                 [(262, 826), (330, 800), (384, 744)], [(400, 776), (410, 790), (430, 806)], [(470, 806)]), ROT)
    flaeche(pfad((420, 300), [(370, 440), (330, 560), (262, 640)], [(250, 710), (226, 760), (176, 812)],
                 [(290, 740), (380, 600), (420, 300)]), DUNKEL)
    # Das F, nach vorn geneigt
    flaeche([(414, 214), (856, 214), (814, 350), (554, 350), (554, 452), (768, 452), (726, 582), (554, 582), (554, 810), (414, 810)], WEISS, 0.16)
    return bild.resize((N, N), Image.LANCZOS)


if __name__ == "__main__":
    hier = Path(__file__).resolve().parent
    bild = icon()
    for g in (1024, 180, 60):
        bild.resize((g, g), Image.LANCZOS).save(hier / f"finanzhero-icon-{g}.png", optimize=True)
    web = hier.parent / "web"
    for g, name in ((180, "icon.png"), (192, "icon-192.png"), (512, "icon-512.png")):
        bild.resize((g, g), Image.LANCZOS).save(web / name, optimize=True)
    # Android schneidet das Symbol rund oder eckig zu, deshalb hier mit mehr Rand
    rand = Image.new("RGB", (512, 512), BLAU)
    rand.paste(bild.resize((420, 420), Image.LANCZOS), (46, 46))
    rand.save(web / "icon-rand-512.png", optimize=True)
