"""Erzeugt alle Kampfklänge und die Filmmusik von Finanzhero, komplett berechnet, ohne fremde Aufnahmen.
Aufruf: python3 ton/klaenge-erzeugen.py [Name ...]   schreibt web/ton/*.m4a (braucht numpy und das Mac-Programm afconvert)"""
import os, subprocess, sys, tempfile, wave, zlib
import numpy as np
SR = 44100; TAU = 2 * np.pi; ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "ton")
R = np.random.default_rng(7)

# ---------- Werkzeug ----------
def zeit(d): return np.arange(int(d * SR)) / SR
def rausch(d): return R.standard_normal(int(d * SR))
def huelle(t, an, ab): return np.clip(t / max(an, 1e-4), 0, 1) * np.exp(-np.maximum(0, t - an) / ab)
def filt(x, lo=0, hi=0, steil=2.0):  # weicher Bandpass über das Spektrum
    n = len(x) + 4096; f = np.fft.rfftfreq(n, 1 / SR) + 1e-6; g = np.ones_like(f)
    if lo: g /= np.sqrt(1 + (lo / f) ** (2 * steil))
    if hi: g /= np.sqrt(1 + (f / hi) ** (2 * steil))
    return np.fft.irfft(np.fft.rfft(x, n) * g, n)[:len(x)]
def wander(x, mitte, breite):  # Bandpass, dessen Mitte mitwandert: mitte(q) in Hz, q von 0 bis 1
    N, H = 2048, 512; w = np.hanning(N); p = np.concatenate([np.zeros(N), x, np.zeros(N)]); aus = np.zeros(len(p)); f = np.fft.rfftfreq(N, 1 / SR) + 1
    for i in range(0, len(p) - N, H):
        q = np.clip((i - N / 2) / max(1, len(x)), 0, 1); b = breite(q) if callable(breite) else breite
        aus[i:i + N] += np.fft.irfft(np.fft.rfft(p[i:i + N] * w) * np.exp(-(np.log2(f / mitte(q)) / b) ** 2)) * w
    return aus[N:N + len(x)] / 1.5
def ton(freq, t):  # Sinus mit beliebigem Tonhöhenverlauf
    return np.sin(TAU * np.cumsum(np.broadcast_to(freq, t.shape)) / SR)
def saege(f, t, stimmen=5, breit=.006):
    x = np.zeros_like(t)
    for s in np.linspace(-1, 1, stimmen): x += 2 * ((t * f * (1 + s * breit) + R.random()) % 1) - 1
    return x / stimmen
def zerr(x, k): return np.tanh(x * k) / np.tanh(k)
def norm(x, p=1.0): return x * p / (np.max(np.abs(x)) + 1e-9)
def lege(ziel, x, wann, laut=1.0, pan=0.0):  # mischt Mono oder Stereo in eine Stereospur
    i = int(wann * SR)
    if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)]) * 1.2
    if i < 0: x = x[:, -i:]; i = 0
    n = min(x.shape[1], ziel.shape[1] - i)
    if n > 0: ziel[:, i:i + n] += x[:, :n] * laut
def hall(x, dauer=1.6, anteil=.3, hell=5000, vor=.012):  # großer Raum: Faltung mit abklingendem Rauschen
    if x.ndim == 1: x = np.stack([x, x])
    t = zeit(dauer); aus = np.zeros((2, x.shape[1] + len(t) + int(vor * SR)))
    for k in (0, 1):
        ir = filt(R.standard_normal(len(t)), 120, hell, 1) * np.exp(-t * 6.5 / dauer); ir /= np.sqrt(np.sum(ir ** 2)); n = x.shape[1] + len(ir)
        nass = np.fft.irfft(np.fft.rfft(x[k], n) * np.fft.rfft(ir, n), n); v = int(vor * SR); aus[k, v:v + n] += nass[:aus.shape[1] - v] * anteil; aus[k, :x.shape[1]] += x[k]
    return aus
def leer(d): return np.zeros((2, int(d * SR)))
def ende(x, d, aus=.08):  # auf Länge bringen und sauber ausblenden
    n = int(d * SR); x = x[:, :n] if x.shape[1] >= n else np.pad(x, ((0, 0), (0, n - x.shape[1]))); m = int(aus * SR); x[:, -m:] *= np.linspace(1, 0, m) ** 2; return x

# ---------- Bausteine ----------
def bums(d=.5, von=150, bis=42, fall=.045, ab=.16, k=2.0):  # Tiefton, der in die Tiefe stürzt
    t = zeit(d); return zerr(ton(bis + (von - bis) * np.exp(-t / fall), t) * huelle(t, .002, ab), k)
def knall(d=.09, lo=900, hi=9000, ab=.012): t = zeit(d); return filt(rausch(d), lo, hi) * huelle(t, .0006, ab)
def metall(grund, d, ab, n=16, saat=1):  # unharmonische Teiltöne wie bei einer Klinge
    r = np.random.default_rng(saat); t = zeit(d); x = np.zeros_like(t)
    for i in range(n): f = grund * (1 + i * 1.31 + r.random() * .9); x += (np.sin(TAU * f * t + r.random() * 6) * np.exp(-t / (ab * (1.25 - .9 * i / n) * (.6 + .8 * r.random()))) / (1 + i * .17)) if f < 15000 else 0
    return norm(x)
def truemmer(d, n, saat=3):  # herabfallende Steine
    r = np.random.default_rng(saat); aus = leer(d)
    for _ in range(n):
        q = .03 + .09 * r.random(); t = zeit(q); f = 250 + 1700 * r.random() ** 2; w = d * .92 * r.random() ** 1.3; lege(aus, filt(rausch(q), f * .6, f * 2.4) * huelle(t, .001, q * .2) + ton(f * .5, t) * huelle(t, .001, q * .12) * .5, w, (.2 + .8 * r.random()) * (1 - w / d) ** .8, r.random() * 1.6 - .8)
    return aus
def hieb(saat, d=.36, hoch=2600):  # Luft wird zerschnitten
    r = np.random.default_rng(saat); t = zeit(d); q = t / d; sp = .5 + .1 * r.random(); e = np.exp(-((q - sp) / np.where(q < sp, .2, .13)) ** 2)
    x = wander(rausch(d), lambda p: 350 + hoch * np.exp(-((p - sp) / .2) ** 2), .75) * e; x += .35 * wander(rausch(d), lambda p: 3200 + 5200 * np.exp(-((p - sp) / .16) ** 2), .4) * e ** 2; x += .35 * ton(90 + 90 * e, t) * e
    aus = leer(d); pan = np.linspace(-.7, .7, len(t)) * (1 if saat % 2 else -1); x = norm(x); aus[0] = x * np.cos((pan + 1) * np.pi / 4); aus[1] = x * np.sin((pan + 1) * np.pi / 4); return hall(aus, .5, .16)
def schlag(saat):  # Faust oder Tritt: Knall, Fleisch, Tiefton
    r = np.random.default_rng(saat); m = leer(.55); lege(m, bums(.5, 170 + 60 * r.random(), 48, .03, .1, 3), 0, .95); t = zeit(.16); lege(m, filt(rausch(.16), 180, 900 + 500 * r.random()) * huelle(t, .001, .035), 0, 1.5); lege(m, knall(.07, 1500, 7500, .008), 0, 1.3, .1); lege(m, knall(.06, 700, 3500, .01), .014 + .01 * r.random(), .7, -.3); return hall(zerr(norm(m), 2.2), .7, .16, 3500)
def klirr(saat):  # Klinge auf Klinge mit Funken
    r = np.random.default_rng(saat); m = leer(1.1); lege(m, metall(900 + 500 * r.random(), 1.1, .3, 18, saat), 0, .8, -.25); lege(m, metall(1700 + 700 * r.random(), .9, .2, 12, saat + 50), .006, .55, .35); lege(m, knall(.08, 2500, 14000, .01), 0, 1.3); lege(m, bums(.25, 260, 80, .02, .05, 2), 0, .7); t = zeit(.5); lege(m, filt(rausch(.5), 5000, 14000) * (R.random(len(t)) > .985) * huelle(t, .02, .15) * 4, .02, .5, .2); return hall(zerr(norm(m), 1.6), 1.1, .2, 8000)
def wucht(d=2.2, gross=1.0, saat=5):  # der entscheidende Treffer
    m = leer(d); lege(m, bums(d * .95, 210, 34, .07, .5 * gross, 3.2), 0, 1.1); lege(m, bums(.6, 420, 60, .025, .12, 3), 0, .7); t = zeit(.9); lege(m, zerr(filt(rausch(.9), 90, 1300) * huelle(t, .002, .16 * gross), 2), 0, 1.0); lege(m, knall(.12, 1400, 12000, .018), 0, 1.6); lege(m, knall(.1, 900, 7000, .02), .032, .9, .5); lege(m, knall(.1, 900, 7000, .02), .055, .7, -.5); lege(m, truemmer(d * .8, int(26 * gross), saat), .12, .4); return hall(zerr(norm(m), 2.6), 2.0, .28, 4500)
def explosion(d=4.2):
    t = zeit(d); m = leer(d); lege(m, wucht(2.4, 1.5, 9), 0, .95); grollen = filt(rausch(d), 28, 170) * (.55 + .45 * filt(rausch(d), 0, 5) / .012).clip(0, 1.6); lege(m, zerr(norm(grollen * huelle(t, .05, 1.15)), 2.4), 0, .9); lege(m, wander(rausch(d), lambda q: 2400 * (1 - q) ** 2.2 + 170, 1.3) * huelle(t, .03, .75), 0, 1.6)
    for i, w in enumerate((.09, .2, .33, .52, .78)): lege(m, wucht(1.4, .7, 20 + i), w, .42 - .05 * i, (-1) ** i * .6)
    lege(m, truemmer(d, 90, 4), .4, .4); return hall(zerr(norm(m), 2.0), 2.6, .25, 3200)

# ---------- Kraft der sechs Disziplinen ----------
def blitz(d=1.0):
    t = zeit(d); r = np.random.default_rng(11); tor = np.zeros_like(t)
    for _ in range(46): i = int(r.random() * len(t)); n = int((.004 + .03 * r.random()) * SR); tor[i:i + n] = .4 + .6 * r.random()
    x = filt(rausch(d), 1500, 13000) * tor * 1.4 + zerr(saege(58, t, 3, .02), 4) * filt(tor + .25, 0, 60) * .8 + filt(rausch(d), 90, 500) * .5; m = leer(d); lege(m, x * np.clip(t / .06, 0, 1) * (1 - t / d) ** .5, 0, .8); lege(m, knall(.12, 1800, 15000, .02), .02, 2.2, -.3); lege(m, bums(.6, 190, 45, .05, .2, 3), .02, .9); return hall(m, 1.0, .2, 9000)
def welle(d=1.1):
    t = zeit(d); q = t / d; e = np.sin(np.pi * np.clip(q * 1.05, 0, 1)) ** 1.4; m = leer(d)
    for p in (-.6, .6): lege(m, wander(rausch(d), lambda x: 380 + 1900 * np.sin(np.pi * x) ** 2, .9) * e * (1 + .4 * np.sin(TAU * 7 * t + p * 4)), 0, 1.4, p)
    lege(m, filt(rausch(d), 4500, 12000) * e ** 3, 0, .45, .2); lege(m, ton(70 + 40 * q, t) * e, 0, .7); return hall(m, 1.3, .3, 7000)
def fluch(d=1.1):
    t = zeit(d); q = t / d; x = zerr(saege(46, t, 4, .015) * (1 + .7 * np.sin(TAU * 27 * t)), 5); x = wander(x, lambda p: 240 + 620 * p, 1.0); atem = wander(rausch(d), lambda p: 700 + 1500 * p, .5) * q ** 2; m = leer(d); e = np.clip(t / .15, 0, 1) * np.clip((1 - q) * 6, 0, 1); lege(m, norm(x) * e, 0, 1); lege(m, norm(atem) * e, 0, .7, -.4); lege(m, norm(wander(saege(69, t), lambda p: 1100 - 500 * p, .35)) * e, 0, .4, .5); lege(m, bums(.8, 130, 32, .08, .3, 3), .0, .9); return hall(m, 1.8, .35, 3500)
def flamme(d=1.1):
    t = zeit(d); q = t / d; fl = .5 + .5 * norm(filt(rausch(d), 0, 14)); e = np.clip(t / .09, 0, 1) * (1 - q) ** .7; m = leer(d); lege(m, norm(filt(rausch(d), 45, 420)) * e * (.4 + fl), 0, 1.1); lege(m, norm(wander(rausch(d), lambda p: 500 + 1900 * np.exp(-((p - .15) / .2) ** 2), 1.1)) * e * (.5 + .6 * fl), 0, .9, .2); lege(m, filt(rausch(d), 2500, 9000) * (R.random(len(t)) > .996) * 9 * e, 0, .5, -.4); lege(m, bums(.7, 120, 38, .07, .25, 2.4), 0, .8); return hall(m, 1.0, .2, 4500)
def stern(d=1.2):
    t = zeit(d); q = t / d; m = leer(d + .1)
    for i, f in enumerate((587, 880, 1175, 1760, 2349, 2637, 3520)): s = zeit(d - i * .07); lege(m, np.sin(TAU * f * s + 1.8 * np.sin(TAU * f * 2.76 * s) * np.exp(-s / .12)) * huelle(s, .004, .28), i * .07, .4, (-1) ** i * .6)
    lege(m, norm(wander(rausch(d), lambda p: 700 + 5000 * p ** 2, .5)) * q ** 1.3 * (1 - q) * 3, 0, .8); lege(m, ton(65 + 60 * q, t) * np.sin(np.pi * q), 0, .7); return hall(m, 1.8, .4, 9000)

# ---------- Szenen ----------
def anstieg(d=1.35):  # Kraftausbruch vor dem Spezialangriff
    t = zeit(d); q = t / d; m = leer(d); lege(m, norm(wander(rausch(d), lambda p: 180 * 2 ** (p * 5), .8)) * q ** 1.6, 0, .9); lege(m, zerr(saege(1, t * 0 + np.cumsum(55 * 2 ** (q * 1.6)) / SR, 5, .012), 2) * q ** 1.2, 0, .45); lege(m, norm(filt(rausch(d), 25, 110)) * (.4 + .6 * q), 0, .9); lege(m, truemmer(d, 34, 8), 0, .5); lege(m, bums(.9, 190, 36, .08, .35, 3), .02, 1.0); return ende(hall(zerr(norm(m), 1.7), .9, .18), d + .5, .3)
def schnitt(d=1.8):  # ein einziger Schnitt aus Licht
    t = zeit(.5); q = t / .5; m = leer(d); lege(m, norm(wander(rausch(.5), lambda p: 900 * 2 ** (p * 3.6), .35)) * np.exp(-((q - .25) / .16) ** 2), 0, 1.0); lege(m, metall(2300, 1.7, .6, 14, 77), .08, .5, .3); lege(m, metall(1450, 1.6, .45, 12, 78), .08, .4, -.3); return hall(m, 2.4, .4, 11000)
def augen(d=1.5):
    m = leer(d); t = zeit(d); lege(m, metall(1900, d, .45, 9, 31), .02, .5, .2); lege(m, bums(1.1, 95, 36, .1, .4, 2), 0, 1.0); lege(m, norm(filt(rausch(.4), 3000, 12000)) * np.linspace(1, 0, int(.4 * SR)) ** 3, 0, .22); return hall(m, 2.2, .35, 9000)
def boss(d=2.6):  # Brüllen und Donnerschlag
    t = zeit(1.7); q = t / 1.7; f = (62 + 34 * np.sin(np.pi * q ** .6)) * (1 + .03 * filt(rausch(1.7), 0, 30) / .03); x = saege(1, np.cumsum(f) / SR, 5, .02) * (1 + .6 * np.sin(TAU * 31 * t)); st = norm(wander(x, lambda p: 330 + 420 * np.sin(np.pi * p), .5)) + .7 * norm(wander(x, lambda p: 950 + 500 * np.sin(np.pi * p), .35)) + .35 * norm(wander(rausch(1.7), lambda p: 1500, .6)); m = leer(d); lege(m, zerr(norm(st * np.sin(np.pi * q ** .7) ** .8), 2.6), .05, .8); lege(m, wucht(2.2, 1.2, 14), 0, .9); return hall(m, 2.4, .3, 3500)
def flug(d=.62):
    t = zeit(d); q = t / d; m = leer(d); lege(m, norm(wander(rausch(d), lambda p: 1900 * 2 ** (-p * 2.6), .8)) * np.sin(np.pi * q ** .5) ** 1.2, 0, 1); lege(m, ton(210 * 2 ** (-q * 1.8), t) * np.sin(np.pi * q ** .5), 0, .45); return hall(m, .6, .18)
def schlittern(d=.95):
    t = zeit(d); q = t / d; m = leer(d); lege(m, bums(.4, 130, 44, .04, .1, 2.5), 0, 1.0); lege(m, norm(filt(rausch(d), 220, 2600) * (.5 + .5 * np.abs(norm(filt(rausch(d), 0, 40)))) * huelle(t, .03, .28)), 0, .8); lege(m, truemmer(d, 20, 15), .05, .7); return hall(m, .7, .16, 4000)
def karte(d=.9):  # Name der Technik schlägt ein
    m = leer(d); lege(m, bums(.8, 150, 46, .05, .22, 3), 0, 1); lege(m, knall(.1, 500, 5000, .02), 0, 1.0); lege(m, metall(420, .8, .22, 10, 41), 0, .3); return hall(zerr(norm(m), 1.8), 1.2, .25, 5000)

# ---------- Filmmusik: d-Moll, rund 130 Schläge pro Minute. Ein Takt dauert 1,85 Sekunden, eine Kampfrunde (3,7 Sekunden) genau zwei Takte ----------
TAKT = 1.85; S16 = TAKT / 16
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def merk(f):
    lager = {}
    def g(*a):
        if a not in lager: lager[a] = f(*a)
        return lager[a]
    return g
@merk
def trommel(tief, hart):  # große Trommel
    d = .9; m = bums(d, 105 + 40 * hart, 46 if tief else 74, .04, .2 if tief else .11, 1.8); t = zeit(.12); m[:len(t)] += filt(rausch(.12), 250, 2600) * huelle(t, .001, .02) * (.35 + .6 * hart); return norm(m)
@merk
def streicher(m, d):  # kurze, scharfe Streichernote
    t = zeit(d + .1); return norm(filt(saege(hz(m), t, 6, .007), 90, 2300, 1.3) * huelle(t, .008, d * .55) + .15 * filt(rausch(d + .1), 1200, 5000) * huelle(t, .004, .02))
@merk
def flaeche(m, d, dunkel):  # liegende Streicher
    t = zeit(d); return norm(filt(saege(hz(m), t, 9, .008), 60, dunkel, 1.2) * np.clip(t / .3, 0, 1) * np.clip((d - t) / .35, 0, 1))
@merk
def blech(m, d):  # tiefes Blech, öffnet sich beim Anblasen
    t = zeit(d + .25); return norm(wander(zerr(saege(hz(m), t, 5, .005), 1.6), lambda q: hz(m) * (2.2 + 5 * np.exp(-q * 3)), 1.5) * np.clip(t / .03, 0, 1) * np.where(t < d, 1 - .3 * t / d, .7 * np.exp(-(t - d) / .06)))
@merk
def chor(m, d):  # Chor auf „ah“
    t = zeit(d); x = saege(hz(m), t + .0008 * np.sin(TAU * 5.2 * t), 9, .011); y = sum(filt(x, f * .86, f * 1.16, 4) * a for f, a in ((700, 1), (1150, .6), (2700, .22))); return norm(y * np.clip(t / .25, 0, 1) * np.clip((d - t) / .3, 0, 1))
def tick(hell=1): t = zeit(.07); return norm(filt(rausch(.07), 5000 * hell, 15000) * huelle(t, .001, .016))
AKKORD = [(38, (50, 53, 57, 62)), (34, (50, 53, 58, 62)), (31, (50, 55, 58, 62)), (33, (49, 52, 57, 61)), (39, (51, 55, 58, 63)), (33, (49, 55, 57, 64))]  # Dm, B, Gm, A, Es, A7: je Runde ein Akkord
MUSTER = [0, 0, 1, 0, 2, 0, 1, 0, 0, 3, 0, 1, 2, 0, 3, 1]; TAIKO = {0: 1, 3: .5, 6: .75, 8: .9, 11: .55, 12: .6, 14: .8}
def kampfmusik():  # sechs Runden, von Runde zu Runde dichter
    m = leer(6 * 2 * TAKT + 1.5); b = leer(6 * 2 * TAKT + 1.5)
    for r, (bass, ak) in enumerate(AKKORD):
        T0 = r * 2 * TAKT; st = r / 5
        for i, n in enumerate(ak): lege(m, flaeche(n, 2 * TAKT + .3, 1100), T0 - (.05 if r else 0), .10 + .05 * st, (i - 1.5) * .4)
        for o in (0, 12): lege(m, flaeche(bass + o, 2 * TAKT + .2, 500), T0, .34 if not o else .2)
        for s in range(32):
            w = T0 + s * S16; akz = 1 if s % 4 == 0 else .6; n = ak[MUSTER[s % 16] % 4]; lege(m, streicher(n, S16 * .95), w, (.26 + .12 * st) * akz, -.35 if s % 2 else .3)
            if r >= 2 and s % 2 == 0: lege(m, streicher(n + 12, S16 * .95), w, .13 * akz * (.5 + st), .5)
            if s % 4 == 0 or s % 16 in (3, 6, 11, 14): lege(m, streicher(bass + 12, S16 * 1.6), w, .34)
            p = TAIKO.get(s % 16)
            if p and (r or s % 16 in (0, 8, 14)): lege(m, trommel(s % 16 in (0, 8, 14), p > .7), w, p * (.62 + .25 * st), .25 * (-1) ** s)
            if r >= 1 and s % 2 == 0: lege(m, tick(1 if s % 4 else .8), w, .05 + .04 * st, .6 if s % 4 else -.6)
            if r >= 4 and s >= 24: lege(m, trommel(False, True), w, .22 + .05 * (s - 24), 0)
        for w0, dd in ((0, .5), (6 * S16, .3), (TAKT + 12 * S16, .36)):
            if r >= 1: lege(m, blech(bass + 12, dd), T0 + w0, .3 + .12 * st, -.2); lege(m, blech(bass + 19, dd), T0 + w0, .18 + .1 * st, .25)
        for i, n in enumerate(ak[1:]): lege(b, chor(n + (12 if r >= 4 else 0), 2 * TAKT + .2), T0, .34 + .1 * st, (i - 1) * .6)
        for w0 in (0, TAKT): lege(b, blech(bass, 1.1), T0 + w0, .55); lege(b, trommel(True, True), T0 + w0, .7)
    return hall(m, 2.0, .2, 5000), hall(b, 2.8, .4, 4000)
def auftakt():  # 5,2 Sekunden Vorspann: tiefes Grollen, Herzschlag, Sog in die erste Runde
    d = 5.2; t = zeit(d); q = t / d; m = leer(d); lege(m, flaeche(26, d, 420), 0, .55); lege(m, flaeche(38, d, 700), 0, .35); lege(m, flaeche(50, d, 900) * q, 0, .22, .4); lege(m, flaeche(51, d, 1000) * q ** 2, 0, .2, -.4)
    for i, w in enumerate((0, .2, 2.5, 2.7, 3.4, 3.6, 4.3, 4.525, 4.75, 4.8625, 4.975, 5.0875)): lege(m, trommel(i < 8, i > 7), w, .45 + .045 * i)
    lege(m, norm(wander(rausch(1.5), lambda p: 500 * 2 ** (p * 4), .7)) * np.linspace(0, 1, int(1.5 * SR)) ** 2.5, d - 1.5, .4); return hall(m, 1.8, .22, 4500)
def finalmusik():  # auf die Szenen des Finales geschnitten, 9,6 Sekunden: Stille, Augen, Kraft ab 1,8, Sturmlauf ab 3,25, Schnitt bei 5,3, Explosion bei 5,95
    m = leer(11.2)
    for w, l in ((.12, .5), (.34, .35), (.78, .6), (1.0, .4), (1.33, .7)): lege(m, trommel(True, False), w, l)
    lege(m, flaeche(74, 1.8, 5000), 0, .05, .3); lege(m, flaeche(75, 1.8, 5000), .4, .04, -.3); lege(m, flaeche(26, 1.85, 300), 0, .4)
    for i, n in enumerate((33, 45, 49, 52, 57, 61)): lege(m, flaeche(n, 1.55, 1600) * np.linspace(.3, 1, int(1.55 * SR)), 1.8, .3 if i < 2 else .18, (i - 2.5) * .3)
    for s in range(12): lege(m, trommel(s % 3 == 0, s > 7), 1.8 + s * 1.45 / 12, .3 + .05 * s, .3 * (-1) ** s)
    for n in (57, 61, 64): lege(m, chor(n, 1.5), 1.8, .28)
    for s in range(16):  # Sturmlauf bis zum Schnitt
        w = 3.25 + s * 2.05 / 16; lege(m, trommel(s % 2 == 0, True), w, .75); lege(m, streicher((57, 58, 57, 61, 58, 62, 61, 64, 62, 65, 67, 69, 70, 73, 74, 76)[s], S16), w, .4, .3 * (-1) ** s); lege(m, streicher(33, S16), w, .4)
        if s % 4 == 0: lege(m, blech(45, .25), w, .42); lege(m, blech(52, .25), w, .3)
    v = int(5.3 * SR); m[:, v:] = 0; m[:, v - 400:v] *= np.linspace(1, 0, 400); T1 = 5.95  # Stille für den Schnitt, dann der Einschlag
    for i, n in enumerate((26, 38, 50, 53, 57, 62, 65)): lege(m, flaeche(n, 3.1, 1500), T1, .34 if i < 2 else .2, (i - 3) * .25)
    for n in (38, 45, 50): lege(m, blech(n, 1.5), T1, .42)
    for n in (62, 65, 69): lege(m, chor(n, 2.9), T1, .34)
    for w, l in ((T1, 1), (T1 + .9, .55), (T1 + 1.8, .7)): lege(m, trommel(True, True), w, l)
    return hall(m, 2.6, .28, 5000)
def jingle(sieg):
    m = leer(3.4); folge = ((0, (50, 57, 62)), (.225, (50, 57, 62)), (.45, (53, 60, 65)), (.9, (50, 57, 62, 66, 69))) if sieg else ((0, (46, 50, 53)), (.6, (43, 50, 55)), (1.2, (38, 45, 50, 53)))
    for i, (w, ns) in enumerate(folge):
        letzter = i == len(folge) - 1; dd = 1.5 if letzter else (.18 if sieg and i < 2 else .42)
        for k, n in enumerate(ns): lege(m, blech(n, dd), w, .5, (k - 1.5) * .3); lege(m, flaeche(n + 12, dd + .5, 2200), w, .16, (1.5 - k) * .3)
        lege(m, trommel(True, sieg), w, .9)
        if letzter:
            for n in ns[1:4]: lege(m, chor(n + 12, 1.9), w, .35)
            if sieg: lege(m, norm(filt(rausch(1.6), 4000, 14000)) * np.exp(-zeit(1.6) / .45), w, .14)
    return hall(m, 2.4, .32, 6000)

ALLES = {**{f"hieb{i}": (lambda i=i: hieb(i, (.34, .3, .4)[i - 1], (2600, 3400, 1700)[i - 1])) for i in (1, 2, 3)}, **{f"schlag{i}": (lambda i=i: schlag(i)) for i in (1, 2, 3, 4)}, **{f"klirr{i}": (lambda i=i: klirr(i)) for i in (1, 2, 3)}, "wucht": wucht, "explosion": explosion, "blitz": blitz, "welle": welle, "fluch": fluch, "flamme": flamme, "stern": stern, "anstieg": anstieg, "schnitt": schnitt, "augen": augen, "boss": boss, "flug": flug, "schlittern": schlittern, "karte": karte, "sieg": lambda: jingle(True), "niederlage": lambda: jingle(False), "musik-auftakt": auftakt, "musik-finale": finalmusik}
LAENGE = {"wucht": 3, "explosion": 4.6, "schlag1": .8, "schlag2": .8, "schlag3": .8, "schlag4": .8, "musik-auftakt": 6.4, "musik-finale": 11.2, "sieg": 3.8, "niederlage": 4}
# Mastering: Zielverteilung über fünf Bereiche (Tiefbass bis Glanz), damit Wucht auch auf Handylautsprechern ankommt, dazu gleichmäßige Dichte
GRENZEN = ((20, 90), (90, 300), (300, 1200), (1200, 5000), (5000, 16000)); ZIELE = {"hieb": (1, 12, 32, 42, 13), "klirr": (4, 13, 22, 38, 23), "schnitt": (3, 6, 18, 45, 28), "augen": (28, 14, 16, 30, 12), "stern": (8, 20, 28, 34, 10), "blitz": (18, 22, 22, 24, 14), "welle": (10, 20, 30, 32, 8), "flug": (6, 26, 36, 28, 4), "musik": (16, 30, 34, 17, 3), "sieg": (10, 26, 40, 20, 4), "niederlage": (18, 32, 36, 12, 2)}
def anteile(x):
    s = (np.abs(np.fft.rfft(x, axis=1)) ** 2).sum(0); f = np.fft.rfftfreq(x.shape[1], 1 / SR); return np.array([s[(f >= a) & (f < e)].sum() for a, e in GRENZEN]) / s.sum()
def meistere(n, x):
    soll = np.array(next((v for k, v in ZIELE.items() if n.startswith(k)), (24, 28, 27, 17, 4))) / 100; f = np.fft.rfftfreq(x.shape[1], 1 / SR) + 1
    for _ in range(3): g = np.clip(np.sqrt(soll / (anteile(x) + 1e-6)), .3, 3.2); x = np.fft.irfft(np.fft.rfft(x, axis=1) * np.exp(np.interp(np.log(f), np.log([42, 165, 600, 2450, 9000]), np.log(g))), x.shape[1])
    x = x / np.max(np.abs(x)); dicht = -17 if n.startswith("musik") else -12  # sättigen, bis die lauteste Drittelsekunde dicht genug ist
    for k in np.linspace(1, 9, 33):
        y = np.tanh(x * k) / np.tanh(k); w = int(.33 * SR); e = np.convolve((y ** 2).mean(0), np.ones(w) / w, "valid") if y.shape[1] < 6 * SR else (y ** 2).mean(0)[: y.shape[1] // w * w].reshape(-1, w).mean(1)
        if 10 * np.log10(e.max()) > dicht: break
    return y
def schreibe(n, x, spitze=.89):
    x = meistere(n, x - np.mean(x, axis=1, keepdims=True)); x = x * spitze / np.max(np.abs(x)); d = LAENGE.get(n, x.shape[1] / SR); x = ende(x, d, min(.25, d * .2)); pfad = os.path.join(tempfile.gettempdir(), n + ".wav")
    with wave.open(pfad, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x.T * 32767).astype("<i2").tobytes())
    subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "96000" if n.startswith("musik") else "80000", pfad, os.path.join(ZIEL, n + ".m4a")], check=True); os.remove(pfad)
    s = np.abs(np.fft.rfft(x.mean(0))) ** 2; f = np.fft.rfftfreq(x.shape[1], 1 / SR); g = s.sum(); b = [round(100 * s[(f >= a) & (f < e)].sum() / g) for a, e in ((20, 90), (90, 300), (300, 1200), (1200, 5000), (5000, 16000))]
    print(f"{n:14} {d:5.2f}s  RMS {20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9):6.1f} dB  Anteile Tiefbass/Bass/Mitten/Höhen/Glanz {b}")
if __name__ == "__main__":
    wahl = sys.argv[1:]
    for n, f in ALLES.items():
        if not wahl or n in wahl: R = np.random.default_rng(zlib.crc32(n.encode())); schreibe(n, f())
    if not wahl or "musik-kampf" in wahl:
        R = np.random.default_rng(3); a, b = kampfmusik(); LAENGE["musik-kampf"] = LAENGE["musik-boss"] = 12 * TAKT + 1.2; schreibe("musik-kampf", a); schreibe("musik-boss", b)
