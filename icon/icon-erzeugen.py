"""Vorläufiges App-Store-Icon für Finanzhero: 1024 x 1024, ohne Transparenz, ohne runde Ecken.
Motiv: Heldenwappen mit einem „F“, dessen oberer Balken als steigender Pfeil endet, und dem Smaragd."""
import math, sys
from PIL import Image, ImageDraw, ImageFilter

OUT = sys.argv[1]
S = 4                      # Überabtastung für glatte Kanten
N = 1024 * S
BLAU, BLAU2, TINTE, PAPIER, LACHS, ROT = "#2323ff", "#3434ff", "#17100e", "#fffaf6", "#ffd6c2", "#e8323c"
GRUEN, AURA, GRUEN_D, GRUEN_H = "#1fc16b", "#2bff8a", "#0b7a3f", "#b8ffd8"

def p(x, y): return (x * S, y * S)

img = Image.new("RGB", (N, N), BLAU)
d = ImageDraw.Draw(img)

# Tempolinien aus dem Zentrum
cx, cy = 512, 540
for i in range(40):
    a0 = i * 2 * math.pi / 40; a1 = a0 + 2 * math.pi / 40 * 0.45; r = 1100
    d.polygon([p(cx, cy), p(cx + r * math.cos(a0), cy + r * math.sin(a0)), p(cx + r * math.cos(a1), cy + r * math.sin(a1))], fill=BLAU2)

# Wappenschild: gerade Oberkante mit Spitzen an den Ecken, Seiten laufen unten zur Spitze zusammen
def bez(a, b, c, n=40):
    return [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]) for t in (i / n for i in range(n + 1))]
def schild(m):  # m: Abstand nach außen
    l, r, o, u = 180 - m, 844 + m, 150 - m, 930 + m * 1.4
    pts = bez((l, o + 40), (512, o - 30), (r, o + 40))           # leicht gewölbte Oberkante
    pts += bez((r, o + 40), (r + 10, 560), (r - 40, 700))         # rechte Seite
    pts += bez((r - 40, 700), (650, 860), (512, u))               # zur Spitze
    pts += bez((512, u), (374, 860), (l + 40, 700))
    pts += bez((l + 40, 700), (l - 10, 560), (l, o + 40))
    return [p(*q) for q in pts]

# Smaragdgrüne Aura um das Schild
aura = Image.new("L", (N, N), 0)
ImageDraw.Draw(aura).polygon(schild(10), fill=255)
aura = aura.filter(ImageFilter.GaussianBlur(40 * S)).point(lambda v: min(255, int(v * 1.15)))
img.paste(Image.new("RGB", (N, N), AURA), (0, 0), aura)
d = ImageDraw.Draw(img)

d.polygon([(x + 24 * S, y + 24 * S) for x, y in schild(0)], fill=TINTE)  # versetzter Tuschschatten
d.polygon(schild(12), fill=TINTE)
d.polygon(schild(0), fill=LACHS)
d.polygon(schild(-34), fill=ROT)        # rotes Innenfeld wie ein Heldenwappen
d.polygon(schild(-52), fill=LACHS)

# Das F als Blockbuchstabe: Stamm, Mittelbalken und ein oberer Balken, der als steigender Pfeil endet
X = -36  # alles etwas nach links, damit der Pfeil im Schild bleibt
K, VON, NACH = .76, (547, 430), (506, 512)   # F verkleinern und im Schild mittig setzen
def T(q): return (NACH[0] + (q[0] - VON[0]) * K, NACH[1] + (q[1] - VON[1]) * K)
def F_flaechen():
    ux, uy = 270, -66; l = math.hypot(ux, uy); ux, uy = ux / l, uy / l; nx, ny = -uy, ux
    bx, by = 640 + X, 252 - 66 * (640 - 330) / 270 + 33   # Mitte der Pfeilbasis
    halb = 60
    balken = [(330 + X, 262), (bx + nx * -halb, by + ny * -halb), (bx + nx * halb, by + ny * halb), (330 + X, 382)]
    spitze = [(bx + nx * -142, by + ny * -142), (bx + ux * 190, by + uy * 190), (bx + nx * 142, by + ny * 142)]
    return [[T(q) for q in f] for f in [[(330 + X, 300), (452 + X, 300), (452 + X, 790), (330 + X, 790)],   # Stamm
            [(330 + X, 520), (628 + X, 520), (628 + X, 632), (330 + X, 632)],   # Mittelbalken
            balken, spitze]]

def maske(dehnen):
    m = Image.new("L", (N, N), 0); md = ImageDraw.Draw(m)
    for f in F_flaechen(): md.polygon([p(*q) for q in f], fill=255)
    if dehnen:
        m = m.filter(ImageFilter.GaussianBlur(dehnen * S * .5)).point(lambda v: 255 if v > 8 else 0)
    return m

kontur = maske(26)
schatten = Image.new("L", (N, N), 0); schatten.paste(kontur, (20 * S, 20 * S))
img.paste(Image.new("RGB", (N, N), TINTE), (0, 0), schatten)
img.paste(Image.new("RGB", (N, N), TINTE), (0, 0), kontur)
img.paste(Image.new("RGB", (N, N), PAPIER), (0, 0), maske(0))
d = ImageDraw.Draw(img)

# Smaragd im Kreuzungspunkt von Stamm und Mittelbalken
(gx, gy), gw, gh = T((391 + X, 576)), 32, 60
def linse(w, h, n=40):
    pts = [(gx + w * (1 - t * t) ** 0.9, gy + h * t) for t in (-1 + 2 * i / n for i in range(n + 1))]
    pts += [(gx - w * (1 - t * t) ** 0.9, gy + h * t) for t in (1 - 2 * i / n for i in range(n + 1))]
    return [p(*q) for q in pts]
d.polygon(linse(gw + 15, gh + 21), fill=TINTE)
d.polygon(linse(gw, gh), fill=GRUEN)
d.polygon([p(gx, gy - gh), p(gx - gw * .95, gy), p(gx, gy + gh), p(gx, gy)], fill="#2fe07f")
d.polygon([p(gx, gy - gh * .55), p(gx + gw * .5, gy), p(gx, gy + gh * .55), p(gx - gw * .5, gy)], fill=GRUEN_D)
d.polygon([p(gx - gw * .12, gy - gh * .5), p(gx - gw * .42, gy - gh * .05), p(gx - gw * .22, gy - gh * .08)], fill=GRUEN_H)

# Funken
for x, y, r in ((150, 130, 9), (900, 470, 7), (830, 860, 10), (140, 720, 7), (600, 90, 6)):
    d.polygon([p(x, y - r * 3), p(x + r, y), p(x, y + r * 3), p(x - r, y)], fill=PAPIER)
    d.polygon([p(x - r * 3, y), p(x, y + r), p(x + r * 3, y), p(x, y - r)], fill=PAPIER)

img = img.resize((1024, 1024), Image.LANCZOS)
img.save(OUT, "PNG", optimize=True)
for g in (180, 60):
    img.resize((g, g), Image.LANCZOS).save(OUT.replace("1024", str(g)), "PNG")
print("ok", img.size, img.mode)
