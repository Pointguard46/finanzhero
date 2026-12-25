"use strict";
/* Kampfregie: Ablauf, Haltungen und Bewegungen beider Figuren. Kamera, Schnitte und Effekte liegen in film.js.
   Alles ist eine Funktion der Kampfzeit t (Millisekunden). Wer eine Disziplin gewinnt, greift an, der andere nimmt Schaden. */
// Filmzeiten: Vorspann, eine Runde, das Finale und wann darin der Treffer sitzt. TREFFER ist die Trefferzeit innerhalb einer Bewegung.
const VORLAUF = 2700, BOSSINTRO = 2500, RUNDENZEIT = 3700, FINALZEIT = 9600, TREFFER = 1100, SCHLAG = 2600, SCHLAGFINALE = 5600;
// Ende der einzelnen Einstellungen. Die Musik ist darauf geschnitten: Wer hier etwas ändert, passt auch ton/klaenge-erzeugen.py an.
const PHASE = { laden: 700, sprint: 1000, wechsel: 2000, einschlag: 240, erholt: 700 }, FINALE = { stille: 950, augen: 1800, kraft: 3250, sprint: 3550, wechsel: 4700, hieb: 5300, einschlag: 350, explosion: 1500, sturz: 2700 };
const dauer = (q) => (q.finale ? FINALZEIT : RUNDENZEIT), trifft = (q) => q.ab + (q.finale ? SCHLAGFINALE : SCHLAG);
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
  return { plan, ende: ab + (d.sieger ? FINALZEIT : 0) };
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
