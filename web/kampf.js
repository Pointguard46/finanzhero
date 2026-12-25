"use strict";
/* Kampfbühne: Hintergrund, beide Figuren, Angriffe und Lebensbalken.
   Alles ist eine Funktion der Kampfzeit t (Millisekunden). Wer eine Disziplin gewinnt, greift an, der andere nimmt Schaden. */
const VORLAUF = 900, RUNDENZEIT = 2050, FINALZEIT = 2900, TREFFER = 1100;
const CUTIN = 1350, BOSSINTRO = 2000; // Einblendung vor dem finalen Schlag, Auftritt des Bosses
const dauer = (q) => (q.finale ? CUTIN + FINALZEIT : RUNDENZEIT), trifft = (q) => q.ab + TREFFER + (q.finale ? CUTIN : 0);
const ANGRIFF = { // Farbe, Nahkampf oder Wurf, Zeichen
  markt: { f: "#4fe08a", wurf: true, name: T("Kursblitz", "Price Bolt") }, bilanz: { f: "#7fc4ff", name: T("Bilanzschnitt", "Balance Slash") }, steuern: { f: "#ff6a7a", name: T("Paragrafenhieb", "Tax Code Strike") },
  bewertung: { f: "#ffd23b", name: T("Goldschlag", "Gold Strike") }, portfolio: { f: "#b98aff", wurf: true, name: T("Tortenwurf", "Pie Chart Throw") }, risiko: { f: "#ff8a2a", wurf: true, name: T("Risikowürfel", "Risk Dice") },
};
const weich = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

// Ablauf eines Kampfes: je Runde ein Schlag, am Ende der entscheidende. Wer verliert, steht erst nach dem letzten Schlag bei null.
function kampfplan(d, vorlauf = VORLAUF) {
  const nenner = Math.max(d.a, d.b, 1) * 1.15, leben = { a: 1, b: 1 }, plan = d.runden.map((r, k) => { const z = r.sieger && (r.sieger === "a" ? "b" : "a"), schaden = r.sieger ? r.wert / nenner : 0; if (z) leben[z] = Math.max(.04, leben[z] - schaden); return { ...r, ab: vorlauf + k * RUNDENZEIT, schaden: Math.round(schaden * 100), leben: { ...leben } }; });
  const ab = vorlauf + plan.length * RUNDENZEIT;
  if (d.sieger) { const z = d.sieger === "a" ? "b" : "a"; plan.push({ finale: true, id: [...d.runden].filter((r) => r.sieger === d.sieger).sort((x, y) => y.wert - x.wert)[0]?.id || "markt", sieger: d.sieger, ab, schaden: Math.round(leben[z] * 100), leben: { ...leben, [z]: 0 } }); }
  return { plan, ende: ab + (d.sieger ? CUTIN + FINALZEIT : 0) };
}

/* ---------- Bewegungen ----------
   Jede Bewegung ist eine Liste von Schlüsselhaltungen [Zeit, Haltung, Tempo]. Tempo "h": schnellt ins Ziel, "a": bremst weich ab.
   a1/a2 Schulter (1.57 zeigt nach vorn), e1/e2 Ellbogen, h1/h2 Hüfte, k1/k2 Knie (negativ beugt), neig Rumpf nach vorn, tw Drehung der Schultern,
   dreh Drehung des Körpers, x Weg zum Gegner (1 = Trefferabstand, negativ = zurück), y Sprunghöhe, salto Umdrehungen rückwärts */
const GARDE = { a1: .55, e1: 1.85, a2: .8, e2: 1.7, h1: -.32, k1: -.34, h2: .42, k2: -.46, neig: .1, tw: -.2, dreh: .35, x: 0, y: 0, salto: 0 };
const DUCK = { h1: .35, k1: -1.45, h2: 1.1, k2: -1.6, neig: .45 }, TIEF = { h1: .5, k1: -1.75, h2: 1.3, k2: -1.9, neig: .75, a1: .9, e1: 2, a2: 1, e2: 1.9 };
const SPRINT = { h1: -.75, k1: -.9, h2: 1, k2: -.7, neig: .55, a1: -.9, e1: 1.2, a2: .5, e2: 1.4, y: .015 }, BLOCK = { a1: 1.15, e1: 2.15, a2: 1.3, e2: 2.05, neig: .05, tw: 0, h1: -.45, k1: -.4, h2: .35, k2: -.6 };
const ZUG = { // nah: Abstand beim Treffer in Körpereinheiten, spur: [von, bis, Körperteil] für den Schweif, leicht: Treffer vor dem Haupttreffer
  bilanz: { nah: 4.6, spur: [[590, 720, "hand1"], [1020, 1180, "hand1"]], leicht: [], an: [[0, {}], [250, { ...DUCK, tw: -.7, a1: -.8, e1: .8 }], [560, { ...SPRINT, x: 1 }, "h"], [700, { x: 1, a1: 2.3, e1: .15, tw: .75, neig: .15, h1: -.6, h2: .65, k2: -.6 }, "a"], [930, { x: 1, a1: 3, e1: .75, tw: -.45, neig: -.2, h1: -.4, h2: .3, dreh: .1 }], [1010, { x: 1, a1: 3.1, e1: .8, tw: -.55, neig: -.25, h1: -.4, h2: .3, dreh: .1 }], [1100, { x: 1.03, a1: 1.35, e1: .05, tw: .8, neig: .35, h1: -.75, k1: -.3, h2: .85, k2: -.85, dreh: .6 }, "h"], [1190, { x: 1.05, a1: .1, e1: .1, tw: 1, neig: .55, h1: -.8, k1: -.3, h2: .95, k2: -.95, dreh: .6 }, "a"], [1380, { x: 1.05, a1: .05, e1: .15, tw: .95, neig: .5, h1: -.8, k1: -.3, h2: .95, k2: -.95, dreh: .6 }], [1640, { x: .35, y: .05, ...DUCK }], [1880, {}]] },
  bewertung: { nah: 4.3, spur: [[530, 600, "hand2"], [710, 800, "hand1"], [1010, 1190, "hand1"]], leicht: [790], an: [[0, {}], [230, { ...DUCK }], [490, { ...SPRINT, x: 1 }, "h"], [585, { x: 1, a2: 1.6, e2: .02, tw: -.75, neig: .2, h1: -.55, h2: .65 }, "a"], [690, { x: 1, a2: .7, e2: 1.8, a1: .1, e1: 1.9, tw: -.3 }], [790, { x: 1.02, a1: 1.58, e1: .02, a2: .5, e2: 2, tw: .8, neig: .25, h1: -.7, h2: .7, k2: -.7 }, "h"], [980, { ...DUCK, x: 1, a1: -.55, e1: 1.3, a2: .9, e2: 1.9, tw: -.6, neig: .6 }], [1100, { x: 1.06, a1: 2.15, e1: .75, a2: .2, e2: 1.7, tw: .7, neig: -.05, h1: -.35, k1: -.1, h2: .3, k2: -.15, y: .02, dreh: .6 }, "h"], [1230, { x: 1.06, a1: 2.95, e1: .3, a2: .1, e2: 1.5, tw: .8, neig: -.25, h1: -.3, k1: -.2, h2: 1, k2: -1.5, y: .1, dreh: .7 }, "a"], [1430, { ...DUCK, x: 1 }], [1660, { x: .3, y: .05, ...DUCK }], [1880, {}]] },
  steuern: { nah: 4.7, spur: [[620, 860, "fuss1"], [980, 1200, "fuss1"]], leicht: [], an: [[0, {}], [260, { ...DUCK, neig: .6, a1: -.8, e1: .5, a2: -.8, e2: .5 }], [560, { x: .62, y: .2, h1: 1.5, k1: -1.9, h2: .1, k2: -1.1, a1: 1.7, e1: .5, a2: 1.4, e2: .6, neig: .1 }, "a"], [850, { x: .95, y: .24, h1: 2.65, k1: -.08, h2: -.15, k2: -.9, a1: .4, e1: .9, a2: -.4, e2: .7, neig: -.3, dreh: .75 }], [980, { x: .98, y: .22, h1: 2.75, k1: -.05, h2: -.2, k2: -.9, a1: .5, e1: .9, a2: -.5, e2: .7, neig: -.35, dreh: .8 }], [1100, { x: 1, y: .07, h1: 1.65, k1: 0, h2: -.2, k2: -.5, a1: -.6, e1: .6, a2: -.7, e2: .5, neig: .1, dreh: .8 }, "h"], [1200, { x: 1, y: 0, h1: .8, k1: -.1, h2: -.45, k2: -.8, a1: -.8, e1: .5, a2: -.5, e2: .8, neig: .4, dreh: .7 }, "a"], [1400, { ...DUCK, x: 1 }], [1650, { x: .3, y: .06, ...DUCK }], [1880, {}]] },
  markt: { spur: [], leicht: [], ab: 1010, an: [[0, {}], [230, { ...DUCK, a1: -.4, a2: -.4 }], [430, { x: -.35, y: .19, salto: .42, h1: 1.3, k1: -1.8, h2: 1.5, k2: -1.9, a1: 1.2, e1: 1, a2: 1.2, e2: 1 }, "a"], [650, { x: -.7, y: 0, salto: 1, ...DUCK }], [760, { x: -.7, salto: 1, ...DUCK, a1: -.5, e1: 1.5, a2: -.3, e2: 1.7, tw: -.6 }], [960, { x: -.72, salto: 1, ...DUCK, a1: -.75, e1: 1.6, a2: -.45, e2: 1.8, tw: -.75, neig: .3 }], [1030, { x: -.55, salto: 1, a1: 1.6, e1: 0, a2: 1.6, e2: 0, tw: .1, neig: .3, h1: -.75, k1: -.2, h2: .85, k2: -.8, dreh: .6 }, "h"], [1420, { x: -.62, salto: 1, a1: 1.6, e1: .05, a2: 1.6, e2: .05, tw: .1, neig: .2, h1: -.75, k1: -.2, h2: .85, k2: -.8, dreh: .6 }], [1880, { salto: 1 }]] },
  portfolio: { spur: [[800, 990, "hand1"]], leicht: [], ab: 940, an: [[0, {}], [330, { x: -.1 }], [440, { x: -.3, neig: -.6, h1: -.1, k1: -.7, h2: .5, k2: -.3, a1: .3, a2: .3 }, "a"], [600, { x: -.35 }], [760, { x: -.35, ...DUCK, a1: -1, e1: .3, a2: .9, e2: 1, tw: -.9, dreh: -.5 }], [950, { x: -.1, a1: 1.5, e1: .05, a2: -.5, e2: .8, tw: .8, neig: .2, h1: -.6, h2: .7, k2: -.7, dreh: 6.9 }, "h"], [1080, { x: -.1, a1: 1.9, e1: .1, a2: -.7, e2: .6, tw: 1, neig: .35, h1: -.7, h2: .8, k2: -.8, dreh: 7.1 }, "a"], [1350, { x: -.1, a1: 1.7, e1: .3, a2: -.5, e2: .7, tw: .9, neig: .3, h1: -.65, h2: .75, k2: -.8, dreh: 7 }], [1880, { dreh: 6.633 }]] },
  risiko: { spur: [[860, 1000, "hand1"]], leicht: [], ab: 930, an: [[0, {}], [230, { ...DUCK, neig: .5, a1: -.8, e1: .4, a2: -.8, e2: .4 }], [470, { x: .12, y: .3, h1: .9, k1: -1.7, h2: 1.4, k2: -1.9, a1: 2.6, e1: .8, a2: 2.6, e2: .8, neig: -.2 }, "a"], [820, { x: .12, y: .32, h1: .3, k1: -1.5, h2: .9, k2: -1.8, a1: 3.1, e1: 1, a2: 3.1, e2: 1, neig: -.45 }], [940, { x: .12, y: .29, h1: -.4, k1: -.9, h2: .7, k2: -1.2, a1: 1.2, e1: 0, a2: 1.2, e2: 0, neig: .5 }, "h"], [1060, { x: .12, y: .22, h1: -.3, k1: -.8, h2: .6, k2: -1, a1: .7, e1: .1, a2: .7, e2: .1, neig: .5 }], [1240, { x: .12, ...TIEF }, "h"], [1450, { x: .1, ...DUCK }], [1880, {}]] },
};
// Gegenwehr vor dem Treffer: wegducken, zurückweichen, abblocken. Gegen Fernangriffe stürmt das Opfer selbst vor und schlägt ins Leere.
const VORSTOSS = (tritt) => [[0, {}], [170, { ...DUCK }], [420, { ...SPRINT, x: .62 }, "h"], [530, tritt ? { x: .7, h1: 1.75, k1: -.02, h2: -.25, k2: -.3, neig: -.35, a1: -.4, e1: .9, a2: .6, e2: 1.5, dreh: .8 } : { x: .7, a1: 1.6, e1: .02, a2: .4, e2: 1.9, tw: .8, neig: .35, h1: -.7, h2: .8, k2: -.8 }, "a"], [700, { x: .62, ...DUCK }], [900, { x: .5 }], [1040, { x: .45, ...BLOCK }]];
const ABWEHR = {
  bilanz: [[0, {}], [540, {}], [640, { ...TIEF, x: -.1 }, "a"], [760, { ...TIEF, x: -.1 }], [950, { x: -.1 }], [1060, { x: 0, ...BLOCK }]],
  bewertung: [[0, {}], [480, {}], [575, { x: -.12, neig: -.6, tw: .3, h1: -.1, k1: -.75, h2: .5, k2: -.3 }, "a"], [690, {}], [770, { ...BLOCK }], [860, { ...BLOCK, x: -.16, neig: -.15 }, "a"], [1050, { x: 0, a1: .4, e1: 1.3, a2: .5, e2: 1.2 }]],
  steuern: [[0, {}], [400, {}], [700, { x: -.05, neig: -.2 }], [980, { ...DUCK, a1: 2, e1: 1.7, a2: 2.1, e2: 1.6, neig: -.05 }]],
  markt: VORSTOSS(true), portfolio: VORSTOSS(false), risiko: VORSTOSS(true),
};
// Wirkung nach dem Treffer, Zeit ab dem Einschlag
const WIRKUNG = {
  bilanz: [[70, { neig: -.35, tw: 1.1, a1: 1.3, e1: .4, a2: -.9, e2: .4, h1: .3, k1: -.5, h2: -.5, k2: -.3, x: -.5, dreh: -.2 }, "a"], [320, { x: -1.1, neig: .4, tw: .5, a1: .3, e1: .9, a2: .2, e2: .7, ...{ h1: -.7, k1: -.5, h2: .8, k2: -1.1 } }, "a"], [560, { x: -1.1, ...DUCK }], [860, {}]],
  bewertung: [[60, { neig: -.75, a1: 1.5, e1: .3, a2: 1.7, e2: .3, y: .06, h1: .4, k1: -.3, h2: .7, k2: -.4, x: -.2 }, "a"], [260, { neig: -.85, a1: 2, e1: .3, a2: 2.1, e2: .3, y: .17, h1: .8, k1: -.5, h2: 1, k2: -.6, x: -.7 }, "a"], [500, { ...TIEF, x: -1.1 }, "h"], [640, { ...TIEF, x: -1.1 }], [900, {}]],
  steuern: [[70, { ...TIEF, neig: 1, a1: .6, e1: .5, a2: .7, e2: .5 }, "a"], [330, { ...TIEF, neig: .95, a1: .5, e1: .4, a2: .6, e2: .4, x: -.3 }], [620, { ...DUCK, x: -.7 }], [900, {}]],
};
WIRKUNG.markt = WIRKUNG.portfolio = WIRKUNG.risiko = [[60, { neig: -.6, a1: 1.6, e1: .2, a2: 1.8, e2: .2, h1: .5, k1: -.4, h2: .8, k2: -.3, x: .25, y: .02 }, "a"], [330, { x: -1.1, neig: .55, a1: .9, e1: 1.6, a2: 1, e2: 1.6, h1: -.8, k1: -.6, h2: 1, k2: -1.3, y: 0 }, "a"], [560, { x: -1.15, ...DUCK }], [900, {}]];
const PATT = [[0, {}], [260, { ...DUCK, tw: -.7, a1: -.6, e1: 1.4 }], [700, { ...SPRINT, x: .4 }, "h"], [980, { x: .4, a1: -.5, e1: 1.6, tw: -.7, h1: -.5, h2: .6 }], [1100, { x: .5, a1: 1.6, e1: .02, a2: .3, e2: 1.9, tw: .8, neig: .35, h1: -.8, h2: .85, k2: -.8, dreh: .6 }, "h"], [1260, { x: .5, a1: 1.55, e1: .1, a2: .3, e2: 1.9, tw: .75, neig: .3, h1: -.8, h2: .85, k2: -.85, dreh: .6 }], [1480, { x: .1, neig: -.3, a1: .9, e1: .8, a2: 1, e2: .8, h1: .1, k1: -.5, h2: .6, k2: -.3, y: .03 }, "a"], [1650, { x: -.1, ...DUCK }], [1900, {}]];
const JUBEL = { a1: 3, e1: .1, a2: .15, e2: 1.5, h1: -.18, k1: -.05, h2: .2, k2: -.08, neig: -.12, tw: .25, dreh: 0 };
const ueberblende = (p, q, f) => { const r = {}; for (const n in GARDE) r[n] = p[n] + (q[n] - p[n]) * f; return r; };
function bahn(liste, u) { // Haltung zur Zeit u; jede Schlüsselhaltung ergänzt die Garde
  const voll = (k) => ({ ...GARDE, ...k[1] }); if (u <= liste[0][0]) return voll(liste[0]);
  for (let i = 1; i < liste.length; i++) if (u < liste[i][0]) { const x = (u - liste[i - 1][0]) / (liste[i][0] - liste[i - 1][0]), t = liste[i][2]; return ueberblende(voll(liste[i - 1]), voll(liste[i]), t === "h" ? x * x * x : t === "a" ? 1 - (1 - x) ** 3 : x * x * (3 - 2 * x)); }
  return voll(liste[liste.length - 1]);
}
// Kutten und schwebende Wesen treten nicht, sie schlagen mit beiden Armen von oben
const OHNE_TRITT = [[620, 2.6], [850, 3.1], [980, 3.2], [1100, 1.45], [1200, .5], [1400, .4], [1650, .6]];
function haltung(rolle, u, r, uhr, kutte) {
  const T = TREFFER, wippe = Math.sin(uhr / 230) * .5 + .5; let s;
  if (!r) s = { ...GARDE };
  else if (rolle === "angriff") {
    s = bahn(ZUG[r.id].an, u); if (r.id === "markt") { const k = Math.min(1, Math.max(0, (u - 215) / 425)); s.salto = k; s.y = Math.sin(Math.PI * k) * .2; } // Rückwärtssalto in einem Schwung
    if (kutte && r.id === "steuern") { const l = [[260, -.8], ...OHNE_TRITT, [1880, .55]]; let w = l[0][1]; for (let i = 1; i < l.length; i++) if (u >= l[i - 1][0]) w = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * weich(u, l[i - 1][0], l[i][0]); s.a1 = s.a2 = w; s.e1 = s.e2 = .5 * weich(u, 400, 700) * (1 - weich(u, 1000, T)); s.h1 = GARDE.h1; s.k1 = GARDE.k1; s.neig = -.25 * weich(u, 500, 900) + .7 * weich(u, 1000, 1180) - .35 * weich(u, 1400, 1880); }
    if (r.finale && u > 1950) { const g = 2 * Math.PI * Math.round(s.dreh / 6.283); s = ueberblende(s, { ...s, ...JUBEL, dreh: g }, weich(u, 1950, 2250)); s.y += Math.abs(Math.sin((u - 2250) / 130)) * .04 * weich(u, 2250, 2300) * (1 - weich(u, 2660, 2850)); }
  } else if (rolle === "opfer") {
    if (u <= T) s = bahn(ABWEHR[r.id], u); else { const v = u - T; s = bahn([[0, bahn(ABWEHR[r.id], T)], ...WIRKUNG[r.id]], v); s.blitz = v < 60 ? 1 : Math.max(0, .5 - v / 500);
      if (r.finale) { const k = weich(v, 130, 620), x = s.x; s = ueberblende(s, { ...GARDE, x: -.15, a1: 1.6, e1: .4, a2: 2.2, e2: .5, h1: .25, k1: -.5, h2: .1, k2: -.2, neig: -.15, tw: .2, dreh: .2 }, k); s.x = x + (-.15 - x) * k; s.y = Math.sin(Math.PI * Math.min(1, v / 560)) * .12; s.kipp = k; s.blitz = v < 60 ? 1 : Math.max(0, .5 - v / 500); } }
  } else s = bahn(PATT, u);
  s.kipp ||= 0; s.blitz ||= 0;
  if (!s.kipp && (!r || u > 1880 && !r.finale || s.x === 0 && s.y === 0 && u < 120)) { s.k1 -= .12 * wippe; s.h1 += .05 * wippe; s.k2 -= .12 * wippe; s.h2 += .06 * wippe; s.a1 += .06 * wippe; s.a2 -= .05 * wippe; } // federt in der Garde
  return s;
}
/* Füße am Boden: Wie tief muss der Körper sinken, damit der untere Fuß aufsteht? Dazu die Stellung der Sohlen und die Lage von Hand und Fuß. */
const kippe = ([x, y, z], my, mz, w) => { const c = Math.cos(w), s = Math.sin(w), a = y - my, b = z - mz; return [x, my + a * c + b * s, mz + b * c - a * s]; };
const knoechel = (h, k) => kippe(kippe([0, .5, -.05], 2.75, .08, k), 4.9, 0, h)[1] - .5;
function stelle(s) { const l = knoechel(s.h1, s.k1), r = knoechel(s.h2, s.k2), tief = Math.min(l, r); s.sink = tief; s.f1 = -(s.h1 + s.k1) * (1 - weich(l - tief, .4, 1.4)); s.f2 = -(s.h2 + s.k2) * (1 - weich(r - tief, .4, 1.4)); return s; }
function glied(s, teil, dreh) { // Ort von Faust oder Fuß in Körpereinheiten, gesehen von der Kamera
  const li = teil.endsWith("1"), x = li ? -1 : 1; let p;
  if (teil.startsWith("fuss")) p = kippe(kippe([x * 1.05, .3, .5], 2.75, .08, li ? s.k1 : s.k2), 4.9, 0, li ? s.h1 : s.h2);
  else { p = kippe(kippe([x * 1.66, 4.3, .4], 6, -.16, li ? s.e1 : s.e2), 7.45, -.04, li ? s.a1 : s.a2); const c = Math.cos(s.tw), q = Math.sin(s.tw); p = [c * p[0] + q * p[2], p[1], c * p[2] - q * p[0]]; p = kippe(p, 4.7, 0, -s.neig); }
  return [Math.cos(dreh) * p[0] + Math.sin(dreh) * p[2], p[1] - s.sink];
}

/* ---------- Effekte ---------- */
function wurfding(g, id, x, y, q, f, groesse) {
  g.save(); g.translate(x, y); g.scale(groesse, groesse); g.lineJoin = "round"; g.lineWidth = 4; g.strokeStyle = "#160c16";
  if (id === "portfolio") { g.rotate(q * 14); const teile = [["#b98aff", 0, 2.6], ["#ffd23b", 2.6, 4.4], ["#4fe08a", 4.4, 6.283]]; for (const [c, a, b] of teile) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 36, a, b); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); } }
  else if (id === "risiko") for (const [dx, dy, k, s] of [[0, 0, 1, 1], [-46, -22, .7, -1], [-34, 34, .6, 1]]) { g.save(); g.translate(dx, dy); g.rotate(q * 11 * s); g.scale(k, k); g.beginPath(); g.roundRect(-25, -25, 50, 50, 10); g.fillStyle = "#fff4e6"; g.fill(); g.stroke(); g.fillStyle = f; for (const [a, b] of [[-12, -12], [12, 12], [0, 0], [12, -12], [-12, 12]]) { g.beginPath(); g.arc(a, b, 5, 0, 7); g.fill(); } g.restore(); }
  g.restore();
}
function kursblitz(g, x0, y0, x1, y1, f, stark) { // gezackt wie ein Kursverlauf, mit Pfeilspitze
  const n = 9, p = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + (i && i < n ? (i % 2 ? -1 : 1) * (16 + i * 37 % 26) : 0)]; });
  g.save(); g.globalAlpha = stark; g.lineJoin = "round"; g.lineCap = "round"; for (const [c, d] of [["#0c2417", 22], [f, 14], ["#f0fff4", 5]]) { g.strokeStyle = c; g.lineWidth = d; g.beginPath(); p.forEach((q) => g.lineTo(...q)); g.stroke(); } const s = Math.sign(x1 - x0); g.beginPath(); g.moveTo(x1 + s * 34, y1); g.lineTo(x1 - s * 14, y1 - 30); g.lineTo(x1 - s * 14, y1 + 30); g.closePath(); g.fillStyle = f; g.strokeStyle = "#0c2417"; g.lineWidth = 5; g.stroke(); g.fill(); g.restore();
}
function maleTreffer(g, x, y, v, s, r, f, U) { // v: Zeit seit dem Treffer, s: Schlagrichtung
  if (v < 0 || v > 900) return; const gross = (r.finale ? 1.5 : 1) * U / 34, k = Math.min(1, v / 170), weg = 1 - weich(v, 130, 420);
  g.save(); g.translate(x, y); g.scale(gross, gross); g.lineJoin = "round";
  if (weg > 0) { // gezackter Stern und Druckwelle
    g.globalAlpha = weg; for (const [c, q] of [["#160c16", 1.1], [f, 1], ["#fffbe8", .58]]) { g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + .2, l = (i % 2 ? 42 : 92 + i * 53 % 38) * q * (.5 + k * .6); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.closePath(); g.fillStyle = c; g.fill(); }
    g.strokeStyle = "#fffbe8"; g.lineWidth = 7 * weg; g.beginPath(); g.ellipse(0, 0, 60 + v * .34, 60 + v * .34, 0, 0, 7); g.stroke();
    if (r.id === "bilanz") for (const [c, d] of [["#160c16", 30], [f, 22], ["#ffffff", 9]]) { g.strokeStyle = c; g.lineWidth = d * weg; g.lineCap = "round"; g.beginPath(); g.ellipse(-s * 40, 20, 150, 130, 0, s > 0 ? -1.5 : Math.PI + 1.5, s > 0 ? -1.5 + 2.5 * k : Math.PI + 1.5 - 2.5 * k, s < 0); g.stroke(); }
  }
  const t = v / 1000; for (let i = 0; i < 14; i++) { // Splitter passend zur Disziplin
    const a = i * 2.4, tempo = 170 + i * 61 % 190, px = Math.cos(a) * tempo * t * 1.5 + s * 160 * t, py = Math.sin(a) * tempo * t - 130 * t + 620 * t * t; g.save(); g.globalAlpha = 1 - weich(v, 500, 900); g.translate(px, py); g.rotate(a + t * 9 * (i % 2 ? 1 : -1)); g.strokeStyle = "#160c16"; g.lineWidth = 2.5;
    if (r.id === "bilanz") { g.fillStyle = "#fffdf2"; g.fillRect(-9, -13, 18, 26); g.strokeRect(-9, -13, 18, 26); g.fillStyle = f; for (const q of [-7, -1, 5]) g.fillRect(-5, q, 10, 2.5); }
    else if (r.id === "bewertung") { g.beginPath(); g.ellipse(0, 0, 12, 12 * Math.abs(Math.cos(t * 9 + i)) + 2, 0, 0, 7); g.fillStyle = f; g.fill(); g.stroke(); }
    else if (r.id === "steuern") { g.font = "800 34px Georgia,serif"; g.textAlign = "center"; g.lineWidth = 6; g.strokeText("§", 0, 10); g.fillStyle = f; g.fillText("§", 0, 10); }
    else { g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 0); g.lineTo(0, 11); g.lineTo(-8, 0); g.closePath(); g.fillStyle = i % 3 ? f : "#fffbe8"; g.fill(); g.stroke(); } g.restore(); }
  g.restore();
}

/* ---------- Manga-Momente ---------- */
function konzentration(g, W, H, x, y, frei, farbe, n, saat) { // Konzentrationslinien wie im Manga, zur Mitte hin spitz
  g.save(); g.fillStyle = farbe; const R = Math.hypot(W, H);
  for (let i = 0; i < n; i++) { const a = (i + (i * 7919 + saat) % 97 / 97 * .8) / n * 6.283, w = .006 + (i * 31 % 17) / 17 * .016, r0 = frei * (.8 + (i * 53 % 29) / 29 * .7);
    g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a - w) * R, y + Math.sin(a - w) * R); g.lineTo(x + Math.cos(a + w) * R, y + Math.sin(a + w) * R); g.closePath(); g.fill(); }
  g.restore();
}
function aufprall(g, el, W, H, x, y, finale) { // Aufprallbild: Farben weg, Bild umgekehrt, schwarze Linien auf den Treffer
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "saturation"; g.fillStyle = "#808080"; g.fillRect(0, 0, el.width, el.height);
  g.globalCompositeOperation = "difference"; g.fillStyle = "#ffffff"; g.fillRect(0, 0, el.width, el.height); g.restore();
  g.save(); g.setTransform(el.width / W, 0, 0, el.height / H, 0, 0); konzentration(g, W, H, x, y, finale ? 120 : 150, "#0a0608", finale ? 70 : 48, 3); g.restore();
}
function einblendung(g, W, H, c, fig, angriff, schmal) { // Spezialangriff: schräges Band mit Nahaufnahme und Name
  const rein = weich(c, 0, 230), raus = weich(c, CUTIN - 230, CUTIN), s = fig.s, k = rein - raus;
  g.save(); g.fillStyle = `rgba(4,3,10,${.62 * k})`; g.fillRect(-30, -30, W + 60, H + 60);
  konzentration(g, W, H, W / 2, H * .46, H * .42, `rgba(255,255,255,${.22 * k})`, 46, 11);
  const mitte = H * .46, hoch = H * (schmal ? .3 : .34), schraeg = H * .09, dx = (1 - rein) * -s * W * 1.1 + raus * s * W * 1.1;
  g.translate(dx, 0);
  const band = () => { g.beginPath(); g.moveTo(-40, mitte - hoch / 2 + schraeg); g.lineTo(W + 40, mitte - hoch / 2 - schraeg); g.lineTo(W + 40, mitte + hoch / 2 - schraeg); g.lineTo(-40, mitte + hoch / 2 + schraeg); g.closePath(); };
  // Kontur, Füllung in der Farbe des Angriffs
  g.save(); band(); g.lineWidth = 16; g.strokeStyle = "#0a0608"; g.stroke(); const f = g.createLinearGradient(0, mitte - hoch / 2, 0, mitte + hoch / 2); f.addColorStop(0, angriff.f); f.addColorStop(1, "#140a12"); g.fillStyle = f; g.fill(); g.restore();
  g.save(); band(); g.clip();
  g.strokeStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 26; i++) { const y = mitte - hoch / 2 + ((i * .618) % 1) * hoch, l = 60 + i * 37 % 160, x = ((i * .29 - s * c / 300) % 1 + 1) % 1 * (W + 300) - 150; g.lineWidth = 1.5 + i % 3 * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - schraeg * 2 * l / W); g.stroke(); }
  // Nahaufnahme aus dem Bild der Figur: Kopf und Schultern
  const bild = fig.bild, e = bild.width / 19, gr = hoch * 1.55, fx = s > 0 ? W * (schmal ? .2 : .24) : W * (schmal ? .8 : .76), zoom = 1 + .06 * weich(c, 0, CUTIN);
  g.save(); g.translate(fx + s * 20 * weich(c, 0, CUTIN), mitte + hoch * .02); g.scale(zoom, zoom);
  g.drawImage(bild, bild.width / 2 - 2.5 * e, bild.height - 0.45 * e - 11.8 * e, 5 * e, 5 * e, -gr / 2, -gr / 2, gr, gr); g.restore();
  // Lichtblitz, der über das Band fährt
  const b = weich(c, 380, 700); if (b > 0 && b < 1) { const x = -100 + b * (W + 200); const l = g.createLinearGradient(x - 90, 0, x + 90, 0); l.addColorStop(0, "rgba(255,255,255,0)"); l.addColorStop(.5, "rgba(255,255,255,.75)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(x - 90, 0, 180, H); }
  g.restore();
  // Name des Angriffs
  const tx = s > 0 ? W * (schmal ? .66 : .64) : W * (schmal ? .34 : .36), zx = (1 - weich(c, 120, 380)) * -s * 260, sz = schmal ? 52 : 66, gross = 1 + .35 * (1 - weich(c, 120, 330));
  g.save(); g.translate(tx + zx, mitte - schraeg * (tx - W / 2) / (W / 2) * .9); g.rotate(-Math.atan2(schraeg * 2, W)); g.scale(gross, gross); g.textAlign = "center"; g.lineJoin = "round";
  g.font = `800 ${sz * .34}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`; g.lineWidth = 7; g.strokeStyle = "#0a0608"; g.fillStyle = "#ffffff"; const ueber = T("SPEZIALANGRIFF", "SPECIAL MOVE"); g.strokeText(ueber, 0, -sz * .86); g.fillText(ueber, 0, -sz * .86);
  g.font = `900 italic ${sz}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`; const name = angriff.name.toUpperCase(), max = W * (schmal ? .52 : .5), m = g.measureText(name).width; if (m > max) g.scale(max / m, max / m);
  g.lineWidth = 16; g.strokeStyle = "#0a0608"; g.strokeText(name, 0, sz * .3); g.fillStyle = angriff.f; g.fillText(name, 0, sz * .3); g.lineWidth = 2; g.strokeStyle = "#ffffff"; g.strokeText(name, 0, sz * .3);
  g.restore(); g.restore();
}
function bossauftritt(g, W, H, t, b, schmal) { // Stempel „BOSS“, dann Name und Rolle
  const a = t - 250; if (a < 0) return; const ende = VORLAUF + BOSSINTRO - 250, k = 1 - weich(a, ende - 420, ende);
  g.save(); g.fillStyle = `rgba(30,0,6,${.55 * k})`; g.fillRect(-30, -30, W + 60, H + 60);
  konzentration(g, W, H, W * .72, H * .55, H * .3, `rgba(0,0,0,${.5 * k})`, 40, 5);
  const st = weich(a, 0, 160), gr = 1 + 1.6 * (1 - st); g.globalAlpha = k * st;
  g.save(); g.translate(W / 2 + (a < 260 ? Math.sin(a * .3) * 8 * (1 - a / 260) : 0), H * .32); g.rotate(-.1); g.scale(gr, gr); g.textAlign = "center"; g.lineJoin = "round";
  const sz = schmal ? 110 : 140; g.font = `900 italic ${sz}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`;
  g.lineWidth = 22; g.strokeStyle = "#0a0608"; g.strokeText("BOSS", 0, 0); g.fillStyle = "#e0213f"; g.fillText("BOSS", 0, 0); g.lineWidth = 3; g.strokeStyle = "#ffe9e9"; g.strokeText("BOSS", 0, 0); g.restore();
  const n = weich(a, 380, 640); g.globalAlpha = k * n; g.textAlign = "center"; g.lineJoin = "round";
  g.save(); g.translate(W / 2 + (1 - n) * 220, H * .32 + (schmal ? 70 : 82)); g.font = `900 ${schmal ? 42 : 50}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`; const name = b.name.toUpperCase(), m = g.measureText(name).width, max = W * .86; if (m > max) g.scale(max / m, max / m);
  g.lineWidth = 12; g.strokeStyle = "#0a0608"; g.strokeText(name, 0, 0); g.fillStyle = "#ffffff"; g.fillText(name, 0, 0); g.restore();
  if (b.rolle || b.art) { const z = weich(a, 560, 820); g.globalAlpha = k * z; g.font = `italic 600 ${schmal ? 19 : 21}px system-ui, sans-serif`; const tx = [b.art, b.rolle].filter(Boolean).join(" · "); g.lineWidth = 6; g.strokeStyle = "#0a0608"; g.strokeText(tx, W / 2, H * .32 + (schmal ? 108 : 124)); g.fillStyle = "#ffd6d6"; g.fillText(tx, W / 2, H * .32 + (schmal ? 108 : 124)); }
  g.restore();
}
function maleZorn(g, x, boden, U, uhr) { // Wutphase: rote Aura und aufsteigende Funken hinter dem Boss
  const p = .5 + .5 * Math.sin(uhr / 180), y = boden - 3.6 * U;
  g.save(); g.globalCompositeOperation = "screen"; const l = g.createRadialGradient(x, y, U * .5, x, y, U * (7 + p * 1.2)); l.addColorStop(0, "rgba(255,50,40,.95)"); l.addColorStop(.45, "rgba(230,0,30,.55)"); l.addColorStop(.75, "rgba(150,0,20,.22)"); l.addColorStop(1, "rgba(120,0,20,0)"); g.fillStyle = l; g.fillRect(x - U * 8, y - U * 8, U * 16, U * 16);
  for (let i = 0; i < 16; i++) { const z = ((uhr / 1400 + i * .137) % 1), px = x + Math.sin(i * 2.3 + uhr / 500) * U * (1.5 + i % 4 * .7), py = boden - z * U * 9; g.globalAlpha = (1 - z) * .9; g.fillStyle = i % 3 ? "#ff4a3a" : "#ffd0b0"; g.beginPath(); g.moveTo(px, py - 7); g.lineTo(px + 3, py); g.lineTo(px, py + 7); g.lineTo(px - 3, py); g.closePath(); g.fill(); }
  g.restore();
}

function kampfbuehne(nr, a, b, d, { boss, ruhig, beiTreffer, beiRunde, beiEnde }) {
  const { plan, ende } = kampfplan(d, boss ? VORLAUF + BOSSINTRO : VORLAUF), schmal = innerWidth < 620, W = schmal ? 620 : 960, H = schmal ? 720 : 670, boden = H * .9, U = schmal ? 29 : 31, dichte = Math.min(2, devicePixelRatio || 1) * (schmal ? .8 : 1);
  const el = h("canvas.kampfbild", { width: Math.round(W * dichte), height: Math.round(H * dichte), role: "img", "aria-label": T(`${a.name} kämpft gegen ${b.name}. ${DUNGEONS[nr].name}.`, `${a.name} fights ${b.name}. ${DUNGEONS[nr].name}.`) }), g = el.getContext("2d"), szene = SZENEN[nr];
  const hinten = document.createElement("canvas"); hinten.width = el.width; hinten.height = el.height; { const q = hinten.getContext("2d"); q.scale(dichte, dichte); szene.male(malzeug(q, W, H, 4001 + nr * 97)); const v = q.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, W * .72); v.addColorStop(0, "rgba(8,8,20,.12)"); v.addColorStop(1, "rgba(8,8,20,.62)"); q.fillStyle = v; q.fillRect(0, 0, W, H); }
  // Jede Figur wird in ein eigenes quadratisches Bild gezeichnet, das 19 Einheiten hoch ist und viel Platz für Flügel und Waffen lässt
  const RAHMEN = 19, bild = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = c.height = Math.round(Math.min(960, RAHMEN * U * dichte)); return c; });
  const figuren = { a: { p: a, bild: bild[0], x: W * (schmal ? .24 : .25), s: 1, k: 1 }, b: { p: b, bild: bild[1], x: W * (schmal ? .75 : .75), s: -1, k: boss ? 1.2 : 1.08 } }, spanne = figuren.b.x - figuren.a.x; for (const z of [figuren.a, figuren.b]) { z.kleid = { ...z.p.avatar, kampf: true }; z.kutte = !!z.p.avatar.wesen && (!!z.p.avatar.wesen.schwebt || (z.p.avatar.wesen.koerper || []).some(([n]) => n === "robe" || n === "rock")); }
  const beide = (z) => !!z.p.avatar.wesen?.offen && !z.p.avatar.items?.hand;
  // Wo steht die Figur? x > 0: auf dem Weg zum Gegner, x < 0: zurückgewichen
  const stand = (z, s, nah) => z.x + z.s * (s.x > 0 ? s.x * (spanne - nah * U * (schmal ? .92 : 1)) : s.x * W * (schmal ? .07 : .1));
  const winkelVon = (z, s) => z.s * (.6 + s.dreh), pose = (z, k, u, r, uhr) => { const s = haltung(k, u, r, uhr, z.kutte); if (beide(z)) { s.e1 *= .6; s.e2 *= .6; } stelle(s); if (z.kutte) s.sink *= .35; return s; };
  function maleFigur(z, s, t, nah, geist) {
    const c = z.bild; buehne3d.male(c, z.kleid, { ganz: true, rahmen: RAHMEN, dreh: winkelVon(z, s), zeit: t / 1000, lid: s.kipp > .5 || s.blitz > .1 || t / 1000 % 4.3 > 4.16 ? 1 : 0, pose: s });
    if (s.blitz > 0) { const q = c.getContext("2d"); q.save(); q.globalCompositeOperation = "source-atop"; q.fillStyle = `rgba(255,${s.blitz > .9 ? 255 : 90},${s.blitz > .9 ? 255 : 80},${s.blitz * .85})`; q.fillRect(0, 0, c.width, c.height); q.restore(); }
    const e = U * z.k, x = stand(z, s, nah) + z.s * s.kipp * (schmal ? 215 : 150) * z.k, y = boden - s.y * H + s.sink * e * (1 - s.kipp), g0 = RAHMEN * e;
    g.save(); g.globalAlpha = .38; g.fillStyle = "#05040c"; g.beginPath(); g.ellipse(x - z.s * s.kipp * 130, boden + 3, (72 + s.kipp * 90) * z.k * (1 - s.y * 1.5), 15 * z.k * (1 - s.y), 0, 0, 7); g.fill(); g.restore();
    const setze = (px, a) => { g.save(); g.globalAlpha = a; g.translate(px, y - s.kipp * 26 - 5 * e); if (s.salto % 1) g.rotate(-z.s * s.salto * 2 * Math.PI); g.translate(0, 5 * e); g.rotate(-z.s * s.kipp * 1.5); g.drawImage(c, -g0 / 2, -g0 * (1 - .45 / RAHMEN), g0, g0); g.restore(); };
    for (const [px, a] of geist || []) setze(px, a); // Nachbilder bei schnellen Schritten
    setze(x, 1); return { x, y: y - 6.6 * e, boden: y, e };
  }
  function maleSpur(z, k, r, u, f, nah, uhr) { // Schweif hinter Faust oder Fuß, folgt der wirklichen Bewegung
    for (const [von, bis, teil0] of ZUG[r.id].spur) { if (u < von || u > bis + 110) continue; const teil = z.kutte ? "hand1" : teil0, P = [];
      for (let i = 0; i <= 12; i++) { const q = Math.min(bis, u) - i * 11; if (q < von) break; const s = pose(z, k, q, r, uhr), [gx, gy] = glied(s, teil, winkelVon(z, s)); P.push([stand(z, s, nah) + gx * U * z.k, boden - s.y * H - gy * U * z.k]); }
      if (P.length < 3) continue; const weg = 1 - weich(u, bis, bis + 110), n = P.length - 1; g.save(); g.lineJoin = "round";
      for (const [c, d] of [["#160c16", 30], [f, 22], ["#ffffff", 9]]) { const L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = d * U / 31 * (r.finale ? 1.5 : 1) * (1 - i / n) * .9; L.push([p[0] - (b[1] - a[1]) / l * w, p[1] + (b[0] - a[0]) / l * w]); R.unshift([p[0] + (b[1] - a[1]) / l * w, p[1] - (b[0] - a[0]) / l * w]); });
        g.globalAlpha = weg * .9; g.fillStyle = c; g.beginPath(); for (const p of [...L, ...R]) g.lineTo(...p); g.closePath(); g.fill(); }
      g.restore(); }
  }
  function maleStaub(x, v, s, stark = 1) { // Staub beim Abstoßen und Landen
    if (v < 0 || v > 420) return; const k = v / 420; g.save(); g.globalAlpha = .55 * (1 - k); g.fillStyle = "#e9dcc8"; g.strokeStyle = "#2a2028"; g.lineWidth = 2;
    for (let i = 0; i < 7; i++) { const r = (7 + i * 5 % 9) * stark * (.5 + k), px = x - s * (i * 9 + 60 * (1 - (1 - k) ** 2) * (.4 + i % 3 * .4)) + (i % 2 ? 14 : -8), py = boden - 2 - r * .5 - i % 3 * 8 * k; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.stroke(); } g.restore();
  }
  function male(t, uhr = t) {
    const lauf = Math.min(t, ende), r = plan.find((q) => lauf >= q.ab && lauf < q.ab + dauer(q) + (q.finale ? 1 : 0)) || (t >= ende && d.sieger ? plan[plan.length - 1] : null);
    const roh = r ? lauf - r.ab : 0, cut = r?.finale ? roh : -1, u = r ? Math.min(Math.max(0, roh - (r.finale ? CUTIN : 0)), FINALZEIT) : 0, v = r ? u - TREFFER : -1;
    const ziel = r?.sieger ? (r.sieger === "a" ? "b" : "a") : null, zx0 = ziel ? stand(figuren[ziel], haltung("opfer", Math.min(u, TREFFER), r, 0), 5) : W / 2, zy0 = ziel ? boden - 6.6 * U * figuren[ziel].k : H / 2;
    const rolle = (k) => (!r ? "" : !r.sieger ? "gleich" : r.sieger === k ? "angriff" : "opfer"), nah = r?.sieger ? ZUG[r.id].nah || 5 : 4.6, sa = pose(figuren.a, rolle("a"), u, r, uhr), sb = pose(figuren.b, rolle("b"), u, r, uhr);
    g.setTransform(dichte, 0, 0, dichte, 0, 0); g.save();
    if (v > 0 && v < 380 && r.sieger) { const q = (r.finale ? 22 : 11) * (1 - v / 380); g.translate(Math.sin(uhr * .11) * q, Math.cos(uhr * .083) * q * .6); }
    if (ziel) { // Kamera rückt beim Angriff heran und gibt beim Treffer einen kurzen Stoß
      const z = 1 + (r.finale ? .07 : .025) * weich(u, 600, TREFFER) * (1 - weich(v, 250, 900)) + (v >= 0 && v < 300 ? (r.finale ? .06 : .035) * (1 - weich(v, 0, 300)) : 0);
      if (z > 1.0005) { g.translate(zx0, zy0); g.scale(z, z); g.translate(-zx0, -zy0); } }
    const zorn = boss && plan.filter((q) => q.sieger && t >= trifft(q)).reduce((x, q) => q.leben.b, 1) <= .5 && !(d.sieger === "a" && t >= trifft(plan[plan.length - 1]));
    g.drawImage(hinten, -8, -8, W + 16, H + 16); if (szene.blitz && uhr % 5200 < 130) { g.fillStyle = "rgba(210,245,255,.3)"; g.fillRect(0, 0, W, H); } maleTeilchen(g, W, H, szene.teilchen, uhr / 1000);
    if (r?.sieger && u > 780 && v < 260) { // Geschwindigkeitslinien hinter dem Angriff
      const s = r.sieger === "a" ? 1 : -1, k = weich(u, 780, 960) * (1 - weich(v, 60, 260)); g.fillStyle = `rgba(6,5,16,${(r.finale ? .55 : .3) * k})`; g.fillRect(-20, -20, W + 40, H + 40); g.strokeStyle = "#ffffff"; g.globalAlpha = .4 * k; for (let i = 0; i < 20; i++) { const y = H * ((i * .618) % 1), x = ((i * .37 + s * u / 260) % 1 + 1) % 1 * W * 1.3 - 120; g.lineWidth = 1 + i % 3 * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90 + i * 29 % 130, y); g.stroke(); } g.globalAlpha = 1; }
    if (zorn) maleZorn(g, figuren.b.x, boden, U * figuren.b.k, uhr);
    const vorn = r?.sieger === "a" ? "a" : "b", orte = {}; for (const k of vorn === "a" ? ["b", "a"] : ["a", "b"]) {
      const z = figuren[k], s = k === "a" ? sa : sb, hier = stand(z, s, nah), da = (ms) => stand(z, haltung(rolle(k), Math.max(0, u - ms), r, 0, z.kutte), nah), tempo = r ? (hier - da(35)) * z.s / U : 0;
      s.zug = Math.max(-.9, Math.min(.9, tempo * .8)); // Haare und Stoff schwingen nach
      orte[k] = maleFigur(z, s, uhr, nah, r && !s.kipp && Math.abs(tempo) > .55 ? [[da(90), .16], [da(45), .3]] : null);
    }
    if (r) for (const k of ["a", "b"]) { const z = figuren[k], ro = rolle(k), wo = (q) => stand(z, haltung(ro, q, r, 0, z.kutte), nah); // Abstoßen, Landen, Rutschen
      for (const [q, s, n] of ro === "angriff" ? (ANGRIFF[r.id].wurf ? (r.id === "risiko" ? [[230, 1, 1.2], [1240, 0, 1.5]] : r.id === "markt" ? [[230, -1, 1], [650, -1, 1.2]] : [[760, 1, .8]]) : [[270, 1, 1.2], ...(r.id === "steuern" ? [[1190, 0, 1.4]] : [])]) : ro === "opfer" ? [...(ANGRIFF[r.id].wurf ? [[180, 1, 1]] : []), [TREFFER + 90, -1, 1.2], ...(r.finale ? [[TREFFER + 560, -1, 2]] : [])] : [[270, 1, 1], [1290, -1, 1.2]]) if (u >= q && u < q + 420) maleStaub(wo(q), u - q, z.s * s, n); }
    if (r) { const f = ANGRIFF[r.id].f;
      if (r.sieger) { const z = r.sieger === "a" ? "b" : "a", von = orte[r.sieger], s = figuren[r.sieger].s, ab = ZUG[r.id].ab || 0, zx = zx0 - s * 16, zy = zy0 + (r.id === "bewertung" ? -1.4 * U : r.id === "steuern" ? -.6 * U : 0), q = ab ? (u - ab) / (TREFFER - ab) : -1, sz = r.sieger === "a" ? sa : sb, [gx, gy] = glied(sz, "hand1", winkelVon(figuren[r.sieger], sz)), hx = von.x + gx * von.e, hy = von.boden - (gy + sz.sink) * von.e;
        maleSpur(figuren[r.sieger], "angriff", r, u, f, nah, uhr);
        const l0 = ab ? ab - 330 : 800, l1 = ab || TREFFER - 40;
        if (u > l0 && u < l1 + 60) { const k = weich(u, l0, l1), gr = (r.finale ? 120 : 82) * k + 4; g.save(); g.globalCompositeOperation = "screen"; const l = g.createRadialGradient(hx, hy, 0, hx, hy, gr); l.addColorStop(0, "#ffffff"); l.addColorStop(.3, f); l.addColorStop(1, f + "00"); g.fillStyle = l; g.globalAlpha = 1 - weich(u, l1, l1 + 60); if (z && !(r.id === "steuern" && !figuren[r.sieger].kutte)) g.fillRect(hx - gr, hy - gr, gr * 2, gr * 2);
          if (ab) { g.strokeStyle = f; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const p = (uhr / 260 + i * .37) % 1, a = i * 2.4, r1 = gr * 1.5 * (1 - p); g.beginPath(); g.moveTo(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1); g.lineTo(hx + Math.cos(a) * (r1 + 16), hy + Math.sin(a) * (r1 + 16)); g.stroke(); } } g.restore(); }
        for (const m of ZUG[r.id].leicht) if (u >= m && u < m + 170) { const k = (u - m) / 170, x = zx + s * 6, y = zy0 - .3 * U; g.save(); g.globalAlpha = 1 - k; g.strokeStyle = "#fffbe8"; g.lineWidth = 5; g.lineCap = "round"; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, l = 16 + 46 * k; g.beginPath(); g.moveTo(x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.restore(); } // abgeblockt: nur kleine Funken
        if (r.id === "markt" && q > 0 && v < 180) kursblitz(g, hx, hy, hx + (zx - hx) * Math.min(1, q), hy + (zy - hy) * Math.min(1, q), f, 1 - weich(v, 40, 180)); else if (ANGRIFF[r.id].wurf && q > 0 && q < 1) wurfding(g, r.id, hx + (zx - hx) * q, hy + (zy - hy) * q - (r.id === "risiko" ? 0 : Math.sin(q * Math.PI) * 30), q, f, U / 34 * (r.finale ? 1.5 : 1.1));
        maleTreffer(g, zx, zy, v, s, r, f, U);
        if (v > 40 && v < 1050) { const k = weich(v, 40, 200), gr = (r.finale ? 74 : 54) * (.5 + k * .5 + (v < 260 ? .18 * Math.sin(k * 3.14) : 0)); g.save(); g.globalAlpha = 1 - weich(v, 750, 1050); g.font = `900 ${gr}px system-ui,sans-serif`; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = "#160c16"; const y = zy - 4.4 * U - k * 34 - v * .02; g.strokeText("−" + r.schaden, zx, y); g.fillStyle = r.finale ? "#ffd23b" : "#ffffff"; g.fillText("−" + r.schaden, zx, y); g.restore(); }
      } else if (v > 0 && v < 500) { const x = (orte.a.x + orte.b.x) / 2, y = orte.a.y; g.save(); g.globalAlpha = 1 - weich(v, 200, 500); g.strokeStyle = "#fffbe8"; for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283; g.lineWidth = 6; g.beginPath(); g.moveTo(x + Math.cos(q) * (20 + v * .15), y + Math.sin(q) * (20 + v * .15)); g.lineTo(x + Math.cos(q) * (50 + v * .3), y + Math.sin(q) * (50 + v * .3)); g.stroke(); } g.restore(); } }
    g.restore(); if (v > 0 && v < 90 && r.finale) { g.fillStyle = `rgba(255,255,255,${.45 * (1 - v / 90)})`; g.fillRect(0, 0, W, H); }
    if (ziel && v >= 0 && v < (r.finale ? 75 : 34)) aufprall(g, el, W, H, zx0, zy0, r.finale);
    if (cut >= 0 && cut < CUTIN) einblendung(g, W, H, cut, figuren[r.sieger], ANGRIFF[r.id], schmal);
    if (boss && t < VORLAUF + BOSSINTRO) bossauftritt(g, W, H, t, b, schmal);
    if (zorn) { const p = .5 + .5 * Math.sin(uhr / 260), l = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .85); l.addColorStop(0, "rgba(160,0,20,0)"); l.addColorStop(1, `rgba(160,0,20,${.28 + .14 * p})`); g.fillStyle = l; g.fillRect(0, 0, W, H); }
  }
  // Uhr: meldet Rundenbeginn, Treffer und Ende genau einmal, auch wenn Bilder ausfallen oder übersprungen wird
  // Hit-Stop: Beim Treffer steht das Bild kurz fast still (normal knapp 0,1 s, beim finalen Schlag knapp 0,2 s)
  const tempo = (x) => plan.some((q) => q.sieger && x >= trifft(q) && x < trifft(q) + (q.finale ? 18 : 9)) ? .1 : 1;
  let t = 0, zuletzt = null, gesagt = 0, getroffen = 0, fertig = false, warten = 0, geklungen = 0;
  // Klänge: Anlauf, Treffer, Spezialangriff, Boss-Stempel. Übersprungene Momente bleiben still.
  const klaenge = [...(boss ? [{ t: VORLAUF + 250, n: "stempel" }] : []), ...plan.flatMap((q, i) => !q.sieger ? [] : [
    ...(q.finale ? [{ t: q.ab + 60, n: "klinge" }] : []),
    ...(ANGRIFF[q.id].wurf ? [470, ZUG[q.id].ab] : [ZUG[q.id].spur[0][0], ...(q.id === "bewertung" ? [710] : []), ZUG[q.id].spur.at(-1)[0]]).map((x, n) => ({ t: trifft(q) - TREFFER + x, n: "hieb", o: { tempo: (q.sieger === "a" ? 1.05 : .9) + n * .08 } })),
    ...ZUG[q.id].leicht.map((x) => ({ t: trifft(q) - TREFFER + x, n: "treffer", o: { tempo: 1.35 } })),
    { t: trifft(q), n: q.finale ? "wucht" : "treffer", o: { tempo: q.finale ? .92 : .92 + (i % 3) * .08 } }])].sort((x, y) => x.t - y.t);
  const klinge = () => { while (geklungen < klaenge.length && t >= klaenge[geklungen].t) { const k = klaenge[geklungen++]; if (t - k.t < 250 && typeof TON !== "undefined") TON.spiele(k.n, k.o); } };
  const melde = () => { klinge(); while (gesagt < plan.length && t >= plan[gesagt].ab + (plan[gesagt].finale ? CUTIN - 150 : 0)) beiRunde(plan[gesagt++]); while (getroffen < plan.length && t >= trifft(plan[getroffen])) beiTreffer(plan[getroffen++]); if (!fertig && t >= ende) { fertig = true; beiEnde(); } };
  const schritt = (ms) => { if (!el.isConnected) { if (warten++ < 120) requestAnimationFrame(schritt); return; } warten = 999; if (zuletzt !== null) t += Math.min(300, ms - zuletzt) * tempo(t); zuletzt = ms; male(t, ms); melde(); requestAnimationFrame(schritt); };
  const start = () => { if (ruhig) { t = ende; male(t); melde(); } else { male(0); requestAnimationFrame(schritt); } };
  return { el, start, plan, ende, zeige: (x) => { t = x; male(x); melde(); }, ueberspringe: () => { if (t < ende) t = plan.length ? Math.max(t, trifft(plan[plan.length - 1]) + 500) : ende; melde(); } };
}
