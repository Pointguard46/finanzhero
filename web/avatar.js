"use strict";
/* Avatar als 3D-Figur im Anime-Stil. Eigenes kleines WebGL-Programm ohne Bibliothek:
   1. Formen (Gitter, Schläuche, Kugeln)  2. Figur  3. Gesicht und Stoff als Textur  4. Darstellung
   Maße: Füße bei y = 0, Kopfmitte bei y = KOPF, Blickrichtung +z. */
const HAUT = ["#f6dcc6", "#eac3a0", "#cf9a72", "#a9734d", "#7d4f32", "#563626"];
const HAAR = ["#26242b", "#553729", "#9c4f2e", "#dda94a", "#4a6ba8", "#dfe0e6", "#d98a9f", "#a8313a", "#3d7a58", "#6a5296", "#d8763a", "#8cc4ae", "#242f5a", "#a3c25c"];
const SPITZEN = [null, "#f2c53d", "#d8263a", "#f4f5fb", "#2f8f5b", "#8a4fd0", "#17141c", "#f07a24", "#3f6fd0"]; // Farbe der Haarspitzen, null = keine
const AUGEN = ["#7a4a22", "#2f7fd6", "#2f9e63", "#d8263a", "#8a4fd0", "#e0a21b", "#ff2fb4", "#7fe6ff"];
const STOFF = ["#34508c", "#a93c30", "#3c7053", "#594681", "#2c2f38", "#c78a9c"];
const SCHMAL = .87; // Breite der weiblichen Figur gegenüber der männlichen
const KOPF = 9.5, KINN = 8.5, GROSS = .93; // der Kopf wird nach dem Bauen ab dem Kinn mit GROSS skaliert, damit die Figur erwachsene Proportionen hat

/* ---------- 1. Formen ---------- */
const v3 = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], kreuz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const rgb = (f) => [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
const mischfarbe = (a, b, t) => "#" + rgb(a).map((x, i) => Math.round((x + (rgb(b)[i] - x) * t) * 255).toString(16).padStart(2, "0")).join("");
const wuerfel = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
// Glatte Kurve durch Stützwerte (Catmull-Rom), t von 0 bis 1
function kurve(p, t) {
  const x = Math.min(.99999, Math.max(0, t)) * (p.length - 1), i = Math.floor(x), f = x - i, g = (k) => p[Math.min(p.length - 1, Math.max(0, k))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
}
class Netz {
  constructor() { this.v = []; this.i = []; }
  // Geschlossenes Gitter: nu Punkte im Kreis, nv Ringe. Arten: 0 schlicht, 1 Gesicht, 2 Oberkörper, 3 Haar
  gitter(nu, nv, fn, farbe, art = 0, { normale, schwung = 0, beule, deckel = true } = {}) {
    const P = [], I = [], c = rgb(farbe);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) P.push(fn(i / nu, j / (nv - 1)));
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu, d = a + nu, e = b + nu; I.push(a, b, d, b, e, d); }
    // Deckel an beiden Enden
    if (deckel) for (const j of [0, nv - 1]) { const m = [0, 0, 0]; for (let i = 0; i < nu; i++) P[j * nu + i].forEach((x, k) => { m[k] += x / nu; }); const z = P.push(m) - 1; for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; j ? I.push(a, b, z) : I.push(b, a, z); } }
    let vol = 0; const mitte = P[0];
    for (let k = 0; k < I.length; k += 3) vol += v3.dot(v3.sub(P[I[k]], mitte), v3.kreuz(v3.sub(P[I[k + 1]], mitte), v3.sub(P[I[k + 2]], mitte)));
    if (vol < 0) for (let k = 0; k < I.length; k += 3) [I[k], I[k + 1]] = [I[k + 1], I[k]];
    const N = P.map(() => [0, 0, 0]);
    for (let k = 0; k < I.length; k += 3) { const [a, b, d] = [I[k], I[k + 1], I[k + 2]], n = v3.kreuz(v3.sub(P[b], P[a]), v3.sub(P[d], P[a])); for (const q of [a, b, d]) N[q] = v3.add(N[q], n); }
    const start = this.v.length / 11;
    P.forEach((p, k) => {
      let n = v3.norm(N[k]); if (normale) n = v3.norm(normale(p, n)); if (beule) p = beule(p);
      const s = typeof schwung === "function" ? schwung(p) : schwung;
      this.v.push(...p, ...n, ...c, art, s);
    });
    for (const k of I) this.i.push(start + k);
  }
  // Schlauch entlang einer Kurve. radien: [[rx, rz], …], oben = Richtung, in die rz zeigt
  schlauch(punkte, radien, farbe, { art = 0, nu = 14, nv = 18, oben, ...rest } = {}) {
    const ringe = [];
    for (let j = 0; j < nv; j++) {
      const t = j / (nv - 1), p = kurve(punkte, t), T = v3.norm(v3.sub(kurve(punkte, Math.min(1, t + .01)), kurve(punkte, Math.max(0, t - .01))));
      const o = oben ? (typeof oben === "function" ? oben(p) : oben) : Math.abs(T[2]) > .8 ? [0, 1, 0] : [0, 0, 1], B = v3.norm(v3.kreuz(T, o));
      ringe.push([p, B, v3.norm(v3.kreuz(B, T)), kurve(radien, t)]);
    }
    this.gitter(nu, nv, (u, t) => { const [p, B, N, r] = ringe[Math.round(t * (nv - 1))], w = u * Math.PI * 2; return v3.add(v3.add(p, B, Math.cos(w) * Math.max(0, r[0])), N, Math.sin(w) * Math.max(0, r[1])); }, farbe, art, rest);
  }
  kugel([x, y, z], [a, b, c], farbe, art = 0, n = 18, rest) { this.gitter(n, n, (u, t) => { const w = u * Math.PI * 2, q = (.002 + t * .996) * Math.PI; return [x + Math.cos(w) * Math.sin(q) * a, y + Math.cos(q) * b, z + Math.sin(w) * Math.sin(q) * c]; }, farbe, art, rest); }
  // Geschlossener Reif, z. B. Brillenrand
  reif(fn, r, farbe, n = 40) { this.gitter(8, n + 1, (u, t) => { const p = fn(t), q = fn(t + .01), T = v3.norm(v3.sub(q, p)), B = v3.norm(v3.kreuz(T, [0, .2, 1])), N = v3.kreuz(B, T), w = u * Math.PI * 2; return v3.add(v3.add(p, B, Math.cos(w) * r), N, Math.sin(w) * r); }, farbe); }
}

/* ---------- 2. Figur ---------- */
// Kopfprofil: Höhe, halbe Breite, Tiefe vorn, Tiefe hinten
const PROFIL = [[-.985, .03, .62, -.5], [-.95, .17, .7, -.3], [-.86, .33, .75, .0], [-.72, .485, .785, .34], [-.54, .615, .81, .62], [-.32, .71, .835, .82], [-.08, .765, .86, .91], [.2, .79, .88, .94], [.45, .77, .86, .9], [.68, .68, .76, .78], [.86, .49, .56, .57], [.97, .24, .27, .28], [1, .01, .01, .01]];
function kopfpunkt(grad, y, ab = 0) {
  let k = 0; while (k < PROFIL.length - 2 && PROFIL[k + 1][0] < y) k++;
  const f = Math.min(1, Math.max(0, (y - PROFIL[k][0]) / (PROFIL[k + 1][0] - PROFIL[k][0]))), q = kurve(PROFIL, (k + f) / (PROFIL.length - 1)), w = grad * Math.PI / 180, c = Math.cos(w), p = [Math.sin(w) * q[1], y, c * (c > 0 ? q[2] : q[3])];
  return ab ? v3.add(p, v3.norm([p[0], p[1] * .9, p[2]]), ab) : p;
}
const amKopf = (p) => [p[0], p[1] + KOPF, p[2]];
const vomKopf = (p) => v3.norm([p[0], p[1] - KOPF + .1, p[2] + .05]);

function baueHaare(m, art, f, rnd) {
  const weich = { normale: (p, n) => v3.add(v3.norm(n), vomKopf(p), .9) };
  // Strähne: Punkte relativ zum Kopf, vorn spitz
  const straehne = (pkt, breit, dick, { schwung = .5, stumpf = 0, nv = 12 } = {}, nu = 8) => { const ab = m.v.length / 11; m.schlauch(pkt.map(amKopf), [[breit * .55, dick * .6], [breit, dick], [breit * .85, dick * .9], [breit * .45, dick * .55], [breit * stumpf, .003]], f, { art: 3, nu, nv, oben: vomKopf, schwung: (p) => schwung * Math.max(0, Math.hypot(p[0], p[1] - KOPF, p[2]) - 1), ...weich }); for (let k = ab; k < m.v.length / 11; k++) (m.laengs ||= {})[k] = Math.min(1, Math.floor((k - ab) / nu) / (nv - 1)); }; // merkt sich, wie weit ein Punkt an der Spitze liegt
  // Büschel: eine Hauptsträhne und zwei schmalere, die sich zur Spitze hin lösen
  const lock = (pkt, breit, dick = .12, opt) => {
    straehne(pkt, breit * .78, dick, opt); if (breit < .13) return;
    const n = pkt.length - 1; for (const s of [-1, 1]) {
      const kurz = .72 + rnd() * .3, ab = .4 + rnd() * .35;
      straehne(pkt.map((_, i) => { const x = i / n, q = kurve(pkt, x * kurz), T = v3.sub(kurve(pkt, Math.min(1, x * kurz + .05)), kurve(pkt, Math.max(0, x * kurz - .05))), B = v3.norm(v3.kreuz(T, v3.norm([q[0], q[1] + .1, q[2] + .05]))); return v3.add(v3.add(q, B, s * breit * (.42 + ab * x * x)), v3.norm(q), .015 * (1 + s)); }), breit * .46, dick * .8, opt, 6);
    }
  };
  // Haaransatz: eine Kappe, deren Rand je Richtung verschieden tief sitzt
  const kappe = (dicke, vorn = .56, hinten = -.5, farbe = f) => m.gitter(64, 22, (u, t) => {
    const g = u * 360, c = (Math.cos(u * Math.PI * 2) + 1) / 2, seite = Math.abs(Math.sin(u * Math.PI * 2)), rand = hinten + (vorn - hinten) * Math.pow(c, .75) - seite * .05, w = t * Math.PI / 2, y = 1 - (1 - rand) * (1 - Math.cos(w)) * 1;
    return amKopf(kopfpunkt(g, Math.min(.999, y), dicke * (t > .93 ? (1 - t) / .07 * 1.1 - .1 : 1)));
  }, farbe, 3, { normale: (p, n) => v3.add(n, vomKopf(p), 1) });
  const pony = (n, von, bis, tief, breit, kraus = .14, scheitel = 0) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5, g = von + (bis - von) * t, e = tief + (rnd() - .5) * kraus * 3 + Math.abs(t - .5) * -.25, z = (g - scheitel) * .16 + (rnd() - .5) * 9, h = (i % 2) * .07; lock([kopfpunkt(scheitel + (g - scheitel) * .5, .93, .02), kopfpunkt(g * .86, .72, .17 + h), kopfpunkt(g, .42, .2 + h), kopfpunkt(g + z, e, .1 + h)], breit * (.75 + rnd() * .5), .1); } };
  const TIEF = Math.PI / 180;
  // Gewellte Strähne: dieselbe Kurve, die zur Spitze hin immer stärker seitlich ausschlägt
  const welle = (pkt, breit, dick, hub, bogen, opt) => { const ph = rnd() * 6.28; lock(Array.from({ length: 11 }, (_, i) => { const t = i / 10, q = kurve(pkt, t), T = v3.sub(kurve(pkt, Math.min(1, t + .05)), kurve(pkt, Math.max(0, t - .05))), B = v3.norm(v3.kreuz(T, v3.norm([q[0], q[1] + .1, q[2] + .05]))); return v3.add(q, B, Math.sin(ph + t * bogen) * hub * (.25 + t)); }), breit, dick, { nv: 24, ...opt }); };
  // Strähnen im Kranz um den Kopf: n Stück von Grad bis Grad
  const kranz = (n, von, bis, fn) => { for (let i = 0; i < n; i++) fn(n > 1 ? von + (bis - von) * i / (n - 1) : von, i); };
  const ring = (g, x, y, z = x) => [Math.sin(g * TIEF) * x, y, Math.cos(g * TIEF) * z - .05];
  // Oberkopf: ohne Scheitel vom Wirbel aus rundum, mit Scheitel von der Mittellinie zu beiden Seiten
  const wirbel = (n, br, tief, hoch = 1.32) => kranz(n, 0, 360 - 360 / n, (g, i) => { const w = 16, e = tief + (i % 2) * .16, P = (a, x, y) => [Math.sin(a * TIEF) * x, y, Math.cos(a * TIEF) * x * 1.04 - .06]; lock([P(g - w, .06, hoch - .05), P(g - w * .5, .5, hoch), P(g, .94, hoch - .32), P(g + w * .5, 1.14 + (i % 3) * .04, e)], br, .11, { schwung: .15 }); });
  const scheitel = (br, tief, hoch = 1.26, hub = 0) => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = .62 - i * .24, k = 1 - Math.abs(z + .02) * .28, pkt = [[s * .02, hoch * k - .06, z], [s * .42, hoch * k + .02, z * 1.04], [s * .92, .86, z * 1.06 - .02], [s * 1.16, tief + (i % 2) * .16, z * 1.02 - .05]]; if (hub) welle(pkt, br, .11, hub, 8, { schwung: .2 }); else lock(pkt, br, .11, { schwung: .15 }); } };
  switch (art) {
    case 0: { // Stachelig: stufig, die Spitzen stehen locker ab
      kappe(.12, .56, -.55);
      const zipfel = (g, y, b, ab) => { ab *= .8 - .15 * Math.abs(Math.sin(g * Math.PI / 180)); const z = (rnd() - .5) * 26, l = .8 + rnd() * .45; lock([kopfpunkt(g * .97, Math.min(.96, y + .5), .05), kopfpunkt(g, Math.min(.92, y + .28), .2), kopfpunkt(g + z * .4, y + .04, .2 + ab * .3), kopfpunkt(g + z, y - .16 * l, .1 + ab)], b, .11, { schwung: .3 }); };
      for (let i = 0; i < 8; i++) zipfel(116 + i * 18.3, -.5 + (i % 2) * .07, .16, .04); // Nacken
      for (let i = 0; i < 10; i++) zipfel(92 + i * 19.5, -.2 + (i % 2) * .1, .2, .16);
      for (let i = 0; i < 11; i++) zipfel(72 + i * 21.6, .12 + (i % 2) * .12, .21, .26);
      for (let i = 0; i < 11; i++) zipfel(58 + i * 24.4, .42 + (i % 2) * .1, .22, .3);
      // Oberkopf: Strähnen laufen vom Wirbel über eine Kuppel nach unten, einzelne Spitzen heben sich ab
      const kuppel = (g, l, r) => { const w = g * Math.PI / 180, q = l * Math.PI / 180; return [Math.sin(w) * Math.cos(q) * 1.06 * r, Math.sin(q) * 1.3 * r, Math.cos(w) * Math.cos(q) * 1.1 * r - .04]; };
      for (const [n, l0, l1, br, ab] of [[13, 80, 22, .24, 1.05], [9, 86, 42, .22, 1.13], [5, 88, 58, .18, 1.2]]) for (let i = 0; i < n; i++) { const g = i * 360 / n + l0 * 1.7, z = 14 + rnd() * 14, e = l1 + (rnd() - .5) * 14; lock([kuppel(g - z, l0, .92), kuppel(g - z * .5, l0 + (e - l0) * .4, 1), kuppel(g, l0 + (e - l0) * .75, 1.03), kuppel(g + z * .4, e, ab + rnd() * .06)], br, .1, { schwung: .3 }); }
      for (const s of [-1, 1]) lock([kopfpunkt(s * 64, .55, .06), kopfpunkt(s * 76, .2, .15), kopfpunkt(s * 80, -.12, .11), kopfpunkt(s * 72, -.42, .05)], .125, .06);
      for (const [g, e, b, z] of [[-62, -.06, .17, 5], [-46, .12, .13, -7], [-33, -.08, .16, 8], [-14, .16, .13, 9], [-3, -.12, .17, -8], [17, .12, .14, -9], [30, -.02, .17, 7], [49, .13, .13, 8], [62, -.1, .16, -4]]) lock([kopfpunkt(g * .4 + 8, .95, .05), kopfpunkt(g * .78 + 4, .76, .24), kopfpunkt(g, .44, .24), kopfpunkt(g + z, e, .1)], b, .085, { schwung: .3 });
      break; }
    case 1: // Lang
      kappe(.12, .58, -.6); for (let i = 0; i < 15; i++) { const g = 78 + i * 14.6, s = Math.sin(g * Math.PI / 180), c = Math.cos(g * Math.PI / 180), e = -2.35 - rnd() * .45; lock([kopfpunkt(g, .75, .06), kopfpunkt(g, .1, .16), [s * .98, -.9, c * .95 - .08], [s * 1.02, -1.7, c * .72 - .42], [s * .95, e, c * .6 - .5]], .3, .13, { schwung: .5 }); }
      for (const a of [-1, 1]) { lock([kopfpunkt(a * 20, .92, .02), kopfpunkt(a * 52, .5, .16), kopfpunkt(a * 66, -.2, .14), [a * .86, -1.05, .42], [a * .78, -1.8, .5]], .2, .1); lock([kopfpunkt(a * 40, .9, .02), kopfpunkt(a * 74, .4, .14), kopfpunkt(a * 80, -.3, .14), [a * .98, -1.1, .18], [a * .95, -2, .25]], .24, .1); }
      pony(6, -48, 48, .16, .19, .1, 8); break;
    case 2: // Wellen: lockerer Mittelscheitel, kinnlang und gewellt
      kappe(.12, .6, -.55);
      kranz(13, 74, 286, (g, i) => welle([kopfpunkt(g, .86, .06), kopfpunkt(g, .4, .26), ring(g, 1.12, -.2, 1.1), ring(g, 1.08, -.72 - (i % 2) * .12, 1), ring(g, .98, -1.05 - rnd() * .2, .92)], .27, .13, .11, 9, { schwung: .3 }));
      kranz(9, 84, 276, (g) => welle([kopfpunkt(g, .97, .08), kopfpunkt(g, .75, .34), ring(g, 1.2, .2, 1.16), ring(g, 1.22, -.35, 1.12)], .24, .12, .1, 8, { schwung: .3 }));
      scheitel(.26, .25, 1.27, .07);
      for (const s of [-1, 1]) {
        welle([kopfpunkt(s * 3, .99, .04), kopfpunkt(s * 20, .84, .34), kopfpunkt(s * 44, .46, .36), kopfpunkt(s * 60, -.02, .26), kopfpunkt(s * 62, -.5, .24)], .23, .12, .07, 9, { schwung: .3 });
        welle([kopfpunkt(s * 5, .98, .05), kopfpunkt(s * 36, .82, .32), kopfpunkt(s * 62, .4, .34), kopfpunkt(s * 74, -.15, .26), ring(s * 70, 1.02, -.85, 1)], .24, .12, .09, 9, { schwung: .3 });
        welle([kopfpunkt(s * 2, .97, .08), kopfpunkt(s * 13, .78, .34), kopfpunkt(s * 30, .42, .28), kopfpunkt(s * 38, .08, .17)], .13, .08, .05, 8, { schwung: .3 });
      }
      lock([kopfpunkt(-3, .96, .08), kopfpunkt(-7, .72, .36), kopfpunkt(-16, .3, .27), kopfpunkt(-9, -.02, .14)], .07, .05, { schwung: .3 });
      break;
    case 3: { // Kurz und kantig: Seiten ausrasiert und dunkler, oben harte Zacken nach vorn und oben
      kappe(.05, .56, -.42, mischfarbe(f, "#120c10", .42));
      const zacke = (g, y, l, b, vor) => { const z = (rnd() - .5) * .3, p = kopfpunkt(g, y, .02), r = v3.norm([p[0] * .7 + z, .8 + y * .3, p[2] * .35 + vor + z * .5]); straehne([p, v3.add(p, r, l * .3), v3.add(v3.add(p, r, l * .7), [0, .02, vor * .05]), v3.add(v3.add(p, r, l), [0, 0, vor * .25])], b, b * .75, { schwung: .1 }); };
      kranz(9, -52, 52, (g, i) => zacke(g, .6, .62 + (i % 3) * .16, .17, .5));
      kranz(8, -58, 58, (g, i) => zacke(g, .77, .72 + (i % 2) * .22, .18, .28));
      kranz(10, 0, 324, (g, i) => zacke(g, .92, .66 + (i % 3) * .14, .19, .1));
      kranz(17, 74, 286, (g, i) => { const e = kopfpunkt(g, .93, .42 + (i % 2) * .2 + rnd() * .1); lock([kopfpunkt(g, .4 + (i % 2) * .08, .03), kopfpunkt(g, .66, .14), kopfpunkt(g, .86, .24), v3.add(e, [e[0] * .12, .12, e[2] * .12])], .16, .08, { schwung: .1 }); });
      for (const s of [-1, 1]) lock([kopfpunkt(s * 74, .3, .02), kopfpunkt(s * 80, 0, .06), kopfpunkt(s * 77, -.4, .03)], .1, .04, { schwung: 0 }); // Koteletten
      for (const [g, z, e] of [[-24, -30, .2], [-8, -2, .08], [10, 18, .22]]) lock([kopfpunkt(g, .66, .06), kopfpunkt(g, .62, .3), kopfpunkt(z, .42, .3), kopfpunkt(z, e, .17)], .1, .06, { schwung: .2 });
      break; }
    case 4: { // Hoher Zopf: straff zusammengebunden, langer Schweif, freie Strähnen
      kappe(.12, .6, -.5); const k = [0, 1.12, -.62];
      kranz(23, 0, 344, (g) => { const vorn = Math.cos(g * TIEF) > .2; lock([kopfpunkt(g, vorn ? .58 : -.3 + .7 * Math.max(0, Math.cos(g * TIEF)), .05), kopfpunkt(g, vorn ? .84 : .35, .2), [Math.sin(g * TIEF) * .34, vorn ? 1.2 : .9, vorn ? -.15 : -.95], k], .19, .09, { schwung: 0 }); });
      m.schlauch([[0, .98, -.5], [0, 1.3, -.82]].map(amKopf), [[.27, .27], [.27, .27]], "#c8202f", { nu: 16, nv: 6 });
      kranz(13, 0, 332, (g, i) => { const s = Math.sin(g * TIEF), c = Math.cos(g * TIEF), e = -2 - (i % 3) * .32 - rnd() * .2; lock([[s * .1, 1.2, -.72 + c * .1], [s * .3, 1.72 + c * .12, -1.02 + c * .2], [s * .46, 1.1, -1.5 + c * .22], [s * .5 + .05, -.35, -1.55 + c * .22], [s * .42 + .18, e, -1.3 + c * .2]], .24, .13, { schwung: .45 }); });
      for (const s of [-1, 1]) {
        lock([kopfpunkt(s * 16, .9, .04), kopfpunkt(s * 46, .62, .24), kopfpunkt(s * 64, .05, .18), kopfpunkt(s * 68, -.65, .17), ring(s * 62, .8, -1.3, .85)], .15, .08, { schwung: .4 });
        lock([kopfpunkt(s * 8, .94, .05), kopfpunkt(s * 26, .72, .28), kopfpunkt(s * 42, .3, .23), kopfpunkt(s * 48, -.14, .13)], .15, .08, { schwung: .3 });
      }
      for (const [g, e, b] of [[-18, .1, .13], [2, .02, .1], [17, .16, .12]]) lock([kopfpunkt(g * .3, .95, .04), kopfpunkt(g * .8, .74, .28), kopfpunkt(g, .42, .23), kopfpunkt(g * 1.2, e, .11)], b, .07, { schwung: .3 });
      break; }
    case 5: // Gerader Pony: glatt und sehr lang, Pony und Seiten wie mit dem Lineal geschnitten
      kappe(.12, .6, -.6);
      kranz(17, 80, 280, (g) => straehne([kopfpunkt(g, .88, .05), kopfpunkt(g, .3, .19), ring(g, 1, -.8, 1), ring(g, 1, -1.6, 1.4), ring(g, .96, -2.6, 1.5)], .24, .13, { schwung: .35, stumpf: .42 }));
      for (const s of [-1, 1]) for (const [g, b, e] of [[56, .15, -.78], [70, .17, -.8]]) straehne([kopfpunkt(s * g * .5, .92, .04), kopfpunkt(s * g * .9, .55, .2), kopfpunkt(s * g, -.05, .2), ring(s * g, .9, e, .92)], b, .09, { schwung: .2, stumpf: .8 });
      kranz(9, -46, 46, (g) => straehne([kopfpunkt(g * .4, .95, .03), kopfpunkt(g * .8, .74, .22), kopfpunkt(g, .42, .23), kopfpunkt(g, .07, .15)], .125, .08, { schwung: .1, stumpf: .8 }));
      break;
    case 6: // Zurückgegelt: Volumen über der Stirn, glatt nach hinten, eine Strähne fällt heraus
      kappe(.12, .6, -.52);
      kranz(11, -58, 58, (g, i) => { const s = Math.sin(g * TIEF), q = Math.abs(s), j = (i % 2) * .05; lock([kopfpunkt(g, .56, .03), [s * .84, .98 - q * .1, .84 - q * .34 + j], [s * .88, 1.42 - q * .3 + j, .3], [s * .92, 1.26 - q * .26, -.62], [s * .8, .62, -1.14], [s * .62, .12 - rnd() * .15, -1.2]], .2, .12, { schwung: .05, nv: 18 }); });
      for (const s of [-1, 1]) for (const [y, e] of [[.5, .42], [.36, .2], [.2, -.04], [.04, -.26], [-.12, -.46]]) lock([kopfpunkt(s * 68, y, .03), kopfpunkt(s * 92, y + .06, .14), kopfpunkt(s * 124, y - .04, .17), kopfpunkt(s * 156, e, .17), kopfpunkt(s * 174, e - .16, .15)], .13, .07, { schwung: .05, nv: 16 });
      kranz(8, 130, 230, (g) => lock([kopfpunkt(g, .1, .12), kopfpunkt(g, -.3, .2), kopfpunkt(g, -.72, .12)], .17, .08, { schwung: .1 }));
      lock([kopfpunkt(12, .62, .08), [.34, .92, 1.02], [.42, .42, 1.12], [.3, -.02, 1.02]], .06, .045, { schwung: .3 });
      lock([kopfpunkt(18, .6, .08), [.44, .82, .98], [.55, .36, 1], [.5, .1, .93]], .045, .04, { schwung: .3 });
      break;
    case 7: // Fransenschnitt: runder, dichter Schnitt mit ausgefranstem Pony, eine Strähne quer darüber
      kappe(.13, .6, -.6); wirbel(13, .27, .42, 1.34);
      kranz(17, 62, 298, (g, i) => lock([kopfpunkt(g, .92, .08), kopfpunkt(g, .5, .32), ring(g, 1.13, -.05, 1.14), ring(g, 1.02, -.55 - (i % 2) * .1, 1.02), ring(g + 6 * Math.sign(180 - g), .8, -.98 - rnd() * .16, .8)], .23, .13, { schwung: .2 }));
      kranz(11, 64, 296, (g) => lock([kopfpunkt(g, .98, .1), kopfpunkt(g, .78, .38), ring(g, 1.19, .3, 1.2), ring(g, 1.17, -.12 - rnd() * .15, 1.16)], .24, .12, { schwung: .15 }));
      for (const [g, e, b, z] of [[-54, -.36, .17, 4], [-40, -.12, .15, 6], [-27, -.02, .15, 5], [-13, -.14, .15, 6], [1, .0, .13, 5], [14, -.16, .15, -6], [28, -.02, .14, -4], [41, -.14, .15, -5], [54, -.38, .17, -4]]) lock([kopfpunkt(g * .3, .97, .06), kopfpunkt(g * .75, .78, .32), kopfpunkt(g, .4, .28), kopfpunkt(g + z, e, .11)], b, .08, { schwung: .2 });
      lock([kopfpunkt(-10, .98, .14), kopfpunkt(10, .88, .44), kopfpunkt(24, .5, .42), kopfpunkt(18, .12, .27), kopfpunkt(6, -.1, .17)], .07, .05, { schwung: .3 });
      break;
    case 8: // Löwenmähne: Stirn frei, in großen Wellen nach hinten und zu den Seiten geworfen
      kappe(.12, .6, -.55);
      kranz(11, -62, 62, (g, i) => { const s = Math.sin(g * TIEF), q = Math.abs(s); lock([kopfpunkt(g, .57, .03), [s * .9, 1.1 - q * .16, .74 - q * .22], [s * 1.06, 1.5 - q * .34, .05], [s * 1.34, 1.16 - q * .3 - (i % 2) * .16, -.86], [s * 1.5, .72 + (i % 3) * .3 - q * .4, -1.5 - rnd() * .25]], .25, .14, { schwung: .3, nv: 16 }); });
      for (const s of [-1, 1]) for (const [y, x, e, z] of [[.44, 1.86, .86, -.55], [.24, 2.02, .42, -.42], [.02, 1.98, -.02, -.5], [-.2, 1.9, -.46, -.42], [-.36, 1.7, -.94, -.55]]) lock([kopfpunkt(s * 78, y + .1, .04), kopfpunkt(s * 92, y, .27), [s * (x * .78), (y + e) / 2 - .16, z * .75], [s * x, e + .04, z], [s * (x + .16), e + .3, z - .12]], .23, .13, { schwung: .35, nv: 18 });
      kranz(13, 102, 258, (g, i) => lock([kopfpunkt(g, .45, .06), kopfpunkt(g, .0, .3), ring(g, 1.26, -.62, 1.3), ring(g, 1.42, -1.2 - (i % 2) * .26, 1.42), ring(g, 1.85, -1.3 - (i % 2) * .3 - rnd() * .15, 1.75)], .27, .14, { schwung: .4, nv: 18 }));
      kranz(9, 104, 256, (g, i) => lock([kopfpunkt(g, .85, .08), kopfpunkt(g, .55, .42), ring(g, 1.42, -.05 - (i % 2) * .3, 1.42), ring(g, 1.8, -.25 - (i % 3) * .26, 1.75)], .25, .14, { schwung: .35 }));
      lock([kopfpunkt(-9, .6, .06), [-.2, .88, 1.1], [-.38, .42, 1.14], [-.26, -.04, .99]], .065, .05, { schwung: .3 });
      break;
    case 9: // Glatt, mit langen Strähnen im Gesicht
      kappe(.12, .6, -.6);
      for (let i = 0; i < 15; i++) { const g = 70 + i * 15.7, s = Math.sin(g * Math.PI / 180), c = Math.cos(g * Math.PI / 180), e = -1.05 - rnd() * .25; lock([kopfpunkt(g, .78, .06), kopfpunkt(g, .2, .2), [s * 1, -.45, c * .98 - .05], [s * .92, e, c * .85 - .15]], .3, .13, { stumpf: .05 }); }
      for (const a of [-1, 1]) lock([kopfpunkt(a * 30, .9, .03), kopfpunkt(a * 58, .45, .18), kopfpunkt(a * 68, -.2, .16), [a * .8, -.95, .55]], .2, .1);
      for (const [g, e, b] of [[-52, -.3, .2], [-36, .02, .18], [-14, -.2, .19], [2, -.38, .17], [16, -.16, .19], [36, .0, .18], [52, -.28, .2]]) lock([kopfpunkt(g * .3, .95, .02), kopfpunkt(g * .7, .75, .17), kopfpunkt(g, .4, .22), kopfpunkt(g * 1.05, .05, .2), kopfpunkt(g * 1.1, e, .12)], b, .09, { schwung: .3 });
      break;
    case 10: { // Windstoß: alles zu einer Seite geweht, mit spitzen Enden
      kappe(.12, .58, -.5);
      const boe = (g, y, l, b, hoch) => { const p = kopfpunkt(g, y, .03), q = kopfpunkt(g, Math.min(.97, y + .14), .22); lock([p, v3.add(q, [.12, .04, 0]), v3.add(q, [l * .52, .12 + hoch * .5, -.1]), v3.add(q, [l, .02 + hoch, -.24])], b, .12, { schwung: .3 }); };
      kranz(8, -75, 60, (g, i) => boe(g, .6, .72 + (i % 2) * .2, .22, .22));
      kranz(8, -100, 90, (g, i) => boe(g, .8, .85 + (i % 3) * .16, .24, .32));
      kranz(8, 0, 315, (g, i) => boe(g, .94, .9 + (i % 2) * .25, .24, .42));
      kranz(9, 100, 260, (g, i) => boe(g, .5 + (i % 2) * .12, .75 + rnd() * .3, .24, .12));
      for (const [y, e, l] of [[.42, .5, 1.72], [.22, .16, 1.85], [0, -.16, 1.7], [-.22, -.5, 1.5]]) lock([kopfpunkt(74, y, .05), kopfpunkt(90, y - .02, .24), [1.3, (y + e) / 2, -.2], [l, e, -.32]], .19, .1, { schwung: .3 });
      kranz(10, 96, 292, (g, i) => lock([kopfpunkt(g, .4, .06), kopfpunkt(g - 5, .0, .24), kopfpunkt(g - 12, -.42, .2), kopfpunkt(g - 18, -.72 - (i % 2) * .1, .22)], .21, .1, { schwung: .2 }));
      lock([kopfpunkt(-70, .55, .05), kopfpunkt(-78, .1, .17), kopfpunkt(-72, -.42, .1)], .14, .07, { schwung: .2 });
      for (const [g, z, e, b] of [[-44, -26, .06, .17], [-30, -8, -.06, .17], [-16, 12, .02, .17], [-2, 30, -.04, .17], [12, 46, .06, .16], [26, 62, -.08, .17]]) lock([kopfpunkt(g, .93, .06), kopfpunkt(g + (z - g) * .3, .74, .3), kopfpunkt(g + (z - g) * .65, .4, .28), kopfpunkt(z, e, .16)], b, .09, { schwung: .3 });
      break; }
    case 11: // Mittelscheitel: Vorhänge aus einzelnen Strähnen bis zu den Augen, Enden nach außen, kurzer Nacken
      kappe(.12, .6, -.5); scheitel(.25, .3, 1.28);
      for (const s of [-1, 1]) for (const [a, b, c, e, br] of [[10, 17, 22, .16, .09], [16, 28, 35, -.06, .14], [28, 43, 50, -.26, .16], [42, 58, 66, -.5, .17], [54, 71, 79, -.34, .16]]) lock([kopfpunkt(s * 2, .99, .1), kopfpunkt(s * a, .86, .38), kopfpunkt(s * b, .48, .36), kopfpunkt(s * c, e + .2, .19), kopfpunkt(s * (c + 13), e - .04, .36)], br, .09, { schwung: .2, nv: 16 });
      kranz(13, 84, 276, (g, i) => lock([kopfpunkt(g, .8, .1), kopfpunkt(g, .4, .33), kopfpunkt(g, -.04, .25), kopfpunkt(g + (i % 2 ? 6 : -6), -.3 - (i % 3) * .1, .36)], .21, .11, { schwung: .2 }));
      kranz(9, 120, 240, (g, i) => lock([kopfpunkt(g, .1, .12), kopfpunkt(g, -.4, .17), kopfpunkt(g + (i % 2 ? 5 : -5), -.76 - rnd() * .1, .2)], .17, .08, { schwung: .15 }));
      break;
    case 12: // Wolfsschnitt: gestufte, ausgefranste Lagen bis zur Schulter
      kappe(.12, .58, -.6); wirbel(12, .24, .55, 1.4);
      kranz(15, 76, 284, (g, i) => lock([kopfpunkt(g, .7, .06), kopfpunkt(g, .1, .2), ring(g, 1, -.7, 1), ring(g, 1, -1.3, 1.28), ring(g + (i % 2 ? 9 : -9), 1.12, -1.75 - rnd() * .45, 1.5)], .2, .1, { schwung: .4 }));
      kranz(13, 70, 290, (g, i) => lock([kopfpunkt(g, .88, .08), kopfpunkt(g, .45, .32), ring(g, 1.14, -.2, 1.12), ring(g + (i % 2 ? 10 : -8), 1.3, -.72 - rnd() * .25, 1.2)], .2, .11, { schwung: .35 }));
      kranz(13, 28, 332, (g, i) => lock([kopfpunkt(g, .99, .06), kopfpunkt(g, .86, .38), kopfpunkt(g, .48, .5), kopfpunkt(g + (i % 2 ? 11 : -9), .12, .6 + rnd() * .12)], .2, .11, { schwung: .3 }));
      for (const [g, e, b, z] of [[-60, -.75, .15, 3], [-45, -.36, .13, 5], [-31, -.08, .12, 6], [-18, -.3, .11, 5], [-5, .0, .1, 4], [6, -.34, .11, 2], [20, -.04, .12, -5], [33, -.3, .12, -5], [47, -.12, .13, -4], [61, -.8, .15, -3]]) lock([kopfpunkt(g * .3, .97, .05), kopfpunkt(g * .75, .77, .3), kopfpunkt(g, .4, .27), kopfpunkt(g + z * .5, (e + .4) / 2, .2), kopfpunkt(g + z, e, .11)], b, .075, { schwung: .3 });
      break;
    case 13: // Zwei Zöpfe: hoch angesetzt und lang, mit roten Bändern
      kappe(.12, .58, -.55); scheitel(.24, .62, 1.2);
      for (const s of [-1, 1]) {
        const k = [s * .86, .74, -.42];
        kranz(10, 40, 200, (g) => lock([kopfpunkt(s * 4 + (g > 150 ? 180 - s * 4 : 0), g > 150 ? .3 : .95, .05), kopfpunkt(s * Math.min(g, 172), g > 150 ? .1 : .82 - Math.abs(g - 90) * .003, .19), v3.add(kopfpunkt(s * (60 + g * .32), .62, .22), [0, (90 - Math.abs(g - 95)) * .001, 0]), k], .19, .09, { schwung: 0 }));
        kranz(6, 104, 184, (g) => lock([kopfpunkt(s * g, -.55, .06), kopfpunkt(s * g, -.1, .19), kopfpunkt(s * (g * .75 + 26), .38, .2), k], .19, .09, { schwung: 0 }));
        m.schlauch([[s * .86, .74, -.4], [s * 1.18, .94, -.52]].map(amKopf), [[.2, .2], [.2, .2]], "#c8202f", { nu: 14, nv: 6, oben: [0, 0, 1] });
        for (const [x, y] of [[.28, .3], [.36, -.02]]) m.schlauch([[s * 1.04, .92, -.36], [s * (1.04 + x * .5), .95 + y, -.2], [s * (1.04 + x), .82 + y * 1.5, -.16]].map(amKopf), [[.05, .03], [.13, .035], [.1, .03]], "#c8202f", { oben: [0, 0, 1] });
        kranz(9, 0, 320, (g, i) => { const x = Math.sin(g * TIEF), z = Math.cos(g * TIEF); lock([[s * 1.06 + x * .07, .88, -.5 + z * .07], [s * 1.5 + x * .16, 1.12, -.56 + z * .18], [s * 1.72 + x * .26, .2, -.55 + z * .26], [s * 1.62 + x * .28, -1.2, -.5 + z * .26], [s * 1.5 + x * .16, -2.3 - (i % 3) * .24, -.4 + z * .14]], .2, .12, { schwung: .45 }); });
        lock([kopfpunkt(s * 24, .92, .04), kopfpunkt(s * 54, .58, .22), kopfpunkt(s * 67, 0, .18), kopfpunkt(s * 69, -.62, .17), ring(s * 62, .8, -1.2, .84)], .14, .08, { schwung: .35 });
      }
      for (const [g, e, b, z] of [[-48, -.08, .15, 4], [-34, .06, .14, 5], [-20, -.06, .14, 5], [-6, .08, .13, 5], [8, -.1, .14, -3], [22, .07, .14, -5], [36, -.04, .14, -4], [49, -.1, .15, -4]]) lock([kopfpunkt(g * .35, .96, .04), kopfpunkt(g * .78, .76, .26), kopfpunkt(g, .4, .24), kopfpunkt(g + z, e, .11)], b, .08, { schwung: .2 });
      break;
    case 14: // Zerzaust: viel Volumen oben, schwerer Pony fällt schräg über ein Auge
      kappe(.12, .58, -.45); wirbel(11, .25, .62, 1.46);
      kranz(12, 78, 282, (g, i) => lock([kopfpunkt(g, .4, .06), kopfpunkt(g, .0, .22), kopfpunkt(g + (i % 2 ? 7 : -7), -.55 - rnd() * .16, .14)], .22, .1, { schwung: .15 }));
      kranz(13, 62, 298, (g, i) => lock([kopfpunkt(g, .9, .08), kopfpunkt(g, .66, .38), kopfpunkt(g + 5, .26, .42), kopfpunkt(g + (i % 2 ? 15 : -8), -.08 - rnd() * .12, .4)], .23, .13, { schwung: .2 }));
      kranz(11, 20, 340, (g, i) => lock([kopfpunkt(g - 20, .98, .1), kopfpunkt(g - 8, .93, .46), kopfpunkt(g + 6, .68, .56), kopfpunkt(g + 18, .42, .6 + (i % 3) * .08)], .23, .13, { schwung: .2 }));
      lock([kopfpunkt(180, .99, .1), [-.05, 1.52, -.2], [.18, 1.74, .02], [.42, 1.66, .2]], .06, .05, { schwung: .3 }); // eine Strähne steht ab
      for (const [g, z, e, b] of [[-56, -58, -.3, .17], [-42, -42, -.02, .16], [-30, -26, .1, .16], [-18, -8, -.02, .16], [-6, 9, -.14, .17], [6, 22, -.3, .18], [18, 34, -.4, .18], [32, 48, -.24, .17], [46, 61, -.42, .17]]) lock([kopfpunkt(g * .4 - 10, .97, .1), kopfpunkt(g * .85, .8, .42), kopfpunkt((g + z) / 2, .42, .36), kopfpunkt(z, e, .14)], b, .1, { schwung: .25 });
      break;
    // Frisuren der weiblichen Figur
    case 30: // Offen mit zwei Zöpfchen: lang und glatt, oben zwei kurze Zöpfe
      kappe(.12, .6, -.6); scheitel(.24, .5, 1.22);
      kranz(17, 80, 280, (g, i) => lock([kopfpunkt(g, .8, .06), kopfpunkt(g, .2, .19), ring(g, 1, -.8, 1.02), ring(g, 1, -1.8, 1.42), ring(g, .92, -3 - (i % 3) * .22, 1.5)], .25, .12, { schwung: .4, nv: 16 }));
      for (const s of [-1, 1]) {
        const k = [s * .74, .98, -.22];
        m.schlauch([k, [s * .92, 1.12, -.26]].map(amKopf), [[.17, .17], [.17, .17]], "#17141c", { nu: 14, nv: 6, oben: [0, 0, 1] });
        kranz(7, 0, 308, (g, i) => { const x = Math.sin(g * TIEF), z = Math.cos(g * TIEF); lock([[s * .84 + x * .05, 1.06, -.24 + z * .05], [s * 1.26 + x * .12, 1.34 + z * .05, -.26 + z * .15], [s * 1.55 + x * .17, .72, -.24 + z * .2], [s * 1.5 + x * .12, -.1 - (i % 3) * .2, -.18 + z * .14]], .16, .1, { schwung: .5 }); });
        lock([kopfpunkt(s * 20, .93, .04), kopfpunkt(s * 52, .58, .22), kopfpunkt(s * 66, -.05, .18), ring(s * 58, 1.02, -.9, 1.12), ring(s * 48, 1.1, -1.75, 1.22)], .17, .08, { schwung: .35 });
      }
      for (const [g, e, b, z] of [[-46, -.02, .15, 3], [-32, .08, .14, 4], [-19, .0, .14, 3], [-6, .1, .13, 3], [7, .01, .14, -2], [20, .09, .14, -3], [33, .0, .14, -4], [47, -.04, .15, -3]]) lock([kopfpunkt(g * .35, .96, .04), kopfpunkt(g * .78, .76, .25), kopfpunkt(g, .42, .24), kopfpunkt(g + z, e, .12)], b, .08, { schwung: .2 });
      break;
    case 31: { // Seitenzopf: schulterlang, auf einer Seite hochgebunden
      kappe(.12, .58, -.58); scheitel(.24, .45, 1.25);
      kranz(15, 78, 282, (g, i) => lock([kopfpunkt(g, .8, .07), kopfpunkt(g, .25, .22), ring(g, 1.03, -.55, 1.04), ring(g, 1, -1.15, 1.12), ring(g + (i % 2 ? 6 : -6), 1.05, -1.65 - rnd() * .22, 1.22)], .24, .12, { schwung: .35 }));
      const k = [-.8, .86, -.3];
      m.schlauch([k, [-1.02, 1, -.36]].map(amKopf), [[.2, .2], [.2, .2]], "#c8202f", { nu: 14, nv: 6, oben: [0, 0, 1] });
      for (const [x, y] of [[-.34, .34], [.1, .44]]) m.schlauch([[-.92, .98, -.2], [-.92 + x * .6, 1.02 + y * .7, -.08], [-.92 + x, .96 + y, -.04]].map(amKopf), [[.05, .03], [.13, .035], [.09, .03]], "#c8202f", { oben: [0, 0, 1] });
      kranz(9, 0, 320, (g, i) => { const x = Math.sin(g * TIEF), z = Math.cos(g * TIEF); lock([[-.94 + x * .06, .95, -.33 + z * .06], [-1.4 + x * .15, 1.24, -.4 + z * .16], [-1.68 + x * .2, .45, -.38 + z * .22], [-1.62 + x * .16 - (i % 2) * .12, -.55 - (i % 3) * .22, -.3 + z * .16]], .19, .11, { schwung: .5 }); });
      for (const s of [-1, 1]) lock([kopfpunkt(s * 18, .93, .04), kopfpunkt(s * 52, .6, .23), kopfpunkt(s * 67, .02, .18), kopfpunkt(s * 69, -.6, .17), ring(s * 58, 1, -1.2, 1.12)], .16, .08, { schwung: .35 });
      for (const [g, z, e, b] of [[-50, -56, -.12, .15], [-36, -44, .02, .14], [-22, -31, -.04, .14], [-9, -17, .1, .13], [12, 14, -.02, .13], [25, 32, .04, .14], [40, 48, -.1, .15]]) lock([kopfpunkt(8 + g * .3, .96, .05), kopfpunkt(8 + g * .7, .77, .29), kopfpunkt(g, .42, .26), kopfpunkt(z, e, .12)], b, .08, { schwung: .25 });
      break; }
    case 32: { // Kriegerzopf: sehr langer, voller Schweif, der Pony verdeckt ein Auge
      kappe(.12, .6, -.5); const k = [0, 1.12, -.62];
      kranz(23, 0, 344, (g) => { const vorn = Math.cos(g * TIEF) > .2; lock([kopfpunkt(g, vorn ? .58 : -.3 + .7 * Math.max(0, Math.cos(g * TIEF)), .05), kopfpunkt(g, vorn ? .84 : .35, .2), [Math.sin(g * TIEF) * .34, vorn ? 1.2 : .9, vorn ? -.15 : -.95], k], .19, .09, { schwung: 0 }); });
      m.schlauch([[0, .98, -.5], [0, 1.32, -.84]].map(amKopf), [[.28, .28], [.28, .28]], "#f5f6fa", { nu: 16, nv: 6 });
      kranz(15, 0, 336, (g, i) => { const s = Math.sin(g * TIEF), c = Math.cos(g * TIEF), e = -3.5 - (i % 3) * .4 - rnd() * .25; lock([[s * .1, 1.22, -.74 + c * .1], [s * .34, 1.82 + c * .12, -1.08 + c * .22], [s * .56, 1.1, -1.62 + c * .26], [s * .66, -1.1, -1.68 + c * .26], [s * .6 + .2, e, -1.4 + c * .24]], .27, .14, { schwung: .5, nv: 18 }); });
      for (const s of [-1, 1]) {
        lock([kopfpunkt(s * 16, .9, .04), kopfpunkt(s * 48, .62, .24), kopfpunkt(s * 66, .05, .18), kopfpunkt(s * 69, -.65, .17), ring(s * 50, 1.08, -1.7, 1.2)], .15, .08, { schwung: .4 });
      }
      for (const [g, z, e, b] of [[-12, -20, .06, .13], [0, 2, -.02, .13], [12, 16, -.32, .17], [24, 28, -.5, .18], [36, 41, -.44, .17], [48, 54, -.24, .15], [-34, -44, .0, .14]]) lock([kopfpunkt(-14 + g * .3, .96, .05), kopfpunkt(-6 + g * .75, .78, .31), kopfpunkt(g, .4, .28), kopfpunkt((g + z) / 2, (e + .4) / 2, .22), kopfpunkt(z, e, .13)], b, .08, { schwung: .25 });
      break; }
    case 33: // Wallende Mähne: hüftlang in großen Schwüngen, volle Seiten, eine Strähne steht ab
      kappe(.12, .6, -.6); wirbel(12, .26, .5, 1.36);
      kranz(17, 76, 284, (g, i) => welle([kopfpunkt(g, .8, .07), kopfpunkt(g, .15, .24), ring(g, 1.12, -.9, 1.12), ring(g, 1.24, -2.3, 1.5), ring(g, 1.42, -3.7 - (i % 3) * .3, 1.62)], .29, .14, .13, 7, { schwung: .5 }));
      kranz(13, 72, 288, (g, i) => lock([kopfpunkt(g, .9, .08), kopfpunkt(g, .5, .34), ring(g, 1.22, -.3, 1.2), ring(g, 1.38, -1.25, 1.36), ring(g + (i % 2 ? 7 : -7), 1.72, -1.8 - (i % 3) * .3, 1.66)], .24, .13, { schwung: .45, nv: 16 }));
      for (const s of [-1, 1]) {
        lock([kopfpunkt(s * 14, .95, .05), kopfpunkt(s * 48, .64, .29), kopfpunkt(s * 66, .02, .22), ring(s * 58, 1.1, -.95, 1.15), ring(s * 50, 1.2, -2.2, 1.25)], .19, .1, { schwung: .4, nv: 16 });
        lock([kopfpunkt(s * 10, .95, .05), kopfpunkt(s * 38, .72, .31), kopfpunkt(s * 57, .24, .25), kopfpunkt(s * 62, -.42, .16)], .16, .08, { schwung: .3 });
      }
      for (const [g, e, b, z] of [[-36, .04, .15, -4], [-22, -.08, .15, 4], [-8, .06, .13, 4], [5, -.12, .13, -5], [18, .04, .14, -4], [32, -.06, .15, 3]]) lock([kopfpunkt(g * .3, .97, .06), kopfpunkt(g * .75, .78, .32), kopfpunkt(g, .4, .28), kopfpunkt(g + z, e, .12)], b, .08, { schwung: .25 });
      lock([kopfpunkt(180, .99, .1), [.02, 1.55, -.1], [-.2, 1.82, .22], [-.42, 1.66, .5]], .055, .045, { schwung: .4 });
      break;
    case 34: // Frecher Bob: kinnlang, vorn länger, mit spitzen Enden
      kappe(.12, .6, -.55); wirbel(12, .24, .45, 1.34);
      kranz(15, 96, 264, (g, i) => lock([kopfpunkt(g, .8, .07), kopfpunkt(g, .3, .3), kopfpunkt(g, -.2, .24), kopfpunkt(g + (i % 2 ? 7 : -7), -.7 - rnd() * .12, .2)], .22, .11, { schwung: .2 }));
      for (const s of [-1, 1]) for (const [g, e, b, x] of [[56, -.86, .15, .72], [70, -1.12, .19, .84], [84, -.98, .2, .98], [98, -.84, .2, 1.06]]) lock([kopfpunkt(s * g * .5, .94, .06), kopfpunkt(s * g * .92, .5, .32), kopfpunkt(s * g, -.1, .27), ring(s * g, 1.04, -.6, 1.02), ring(s * (g - 8), x, e, x)], b, .1, { schwung: .25 });
      for (const [g, z, e, b] of [[-46, -52, -.14, .15], [-30, -37, .04, .14], [-15, -20, -.06, .14], [0, -4, .08, .13], [14, 15, -.1, .15], [29, 33, .02, .14], [45, 51, -.16, .15]]) lock([kopfpunkt(10 + g * .3, .97, .06), kopfpunkt(8 + g * .72, .78, .31), kopfpunkt(g, .4, .27), kopfpunkt(z, e, .12)], b, .08, { schwung: .2 });
      lock([kopfpunkt(12, .98, .12), kopfpunkt(26, .86, .42), kopfpunkt(44, .5, .4), kopfpunkt(50, .14, .3)], .08, .05, { schwung: .3 });
      break;
    // Frisuren der männlichen Figur
    case 40: { // Sturmspitzen: große Zacken fließen vom Wirbel weg, die Enden springen nach oben
      kappe(.12, .6, -.5);
      const kuppel = (g, l, r) => { const w = g * TIEF, q = l * TIEF; return [Math.sin(w) * Math.cos(q) * 1.05 * r, Math.sin(q) * 1.24 * r, Math.cos(w) * Math.cos(q) * 1.09 * r - .05]; };
      kranz(11, 104, 256, (g, i) => lock([kopfpunkt(g, .3, .06), kopfpunkt(g, 0, .22), ring(g, .98, -.5, 1), ring(g + (i % 2 ? 7 : -7), .92, -.92 - (i % 2) * .16, 1.02)], .21, .11, { schwung: .2 }));
      wirbel(12, .27, .34, 1.42);
      // Zacken wachsen aus dem Haarvolumen, sind dort am breitesten und laufen gerade spitz zu
      const zacke = (g, l, r, b, heck = 0) => { const P = (l1, x, z) => { const q = kuppel(g, l1, x); return [q[0], q[1], q[2] - z]; }; for (const [dg, dl, k, w] of [[0, 0, 1.02, .8], [13, -9, .9, .5], [-12, 8, .88, .5]]) { const h = g; g += dg; l += dl; straehne([P(l + 26, .55, 0), P(l + 18, 1, 0), P(l + 7, 1.36, heck * .35), P(l, r * k, heck)], b * w, b * w * .7, { schwung: .12, nv: 16 }, 10); g = h; l -= dl; } };
      for (const s of [-1, 1]) for (const [g, l, r, b, h] of [[82, -8, 1.62, .28, .3], [78, 18, 1.86, .33, .3], [70, 42, 1.86, .34, .22], [112, 4, 1.76, .32, .2], [118, 32, 1.92, .34, .2], [146, -10, 1.68, .3, .1], [150, 22, 1.88, .33, .15], [38, 60, 1.72, .32, .2], [104, 60, 1.8, .33, .2]]) zacke(s * g + (s > 0 ? 5 : -3), l + (s > 0 ? 4 : -3), r + (s > 0 ? .07 : -.04), b, h);
      for (const [g, l, r, b] of [[180, 6, 1.76, .33], [180, 40, 1.9, .35], [8, 76, 1.78, .33], [180, 74, 1.86, .34]]) zacke(g, l, r, b, .15);
      for (const s of [-1, 1]) lock([kopfpunkt(s * 58, .6, .1), kopfpunkt(s * 70, .28, .27), kopfpunkt(s * 76, -.05, .2), kopfpunkt(s * 78, -.36, .15)], .15, .09, { schwung: .2 });
      for (const [g, z, e, b] of [[-50, -60, -.04, .18], [-30, -40, .1, .18], [-11, -20, -.08, .19], [8, 2, .08, .17], [25, 31, -.1, .19], [44, 54, .04, .18]]) lock([kopfpunkt(g * .4, .97, .12), kopfpunkt(g * .8, .84, .42), kopfpunkt(g, .48, .35), kopfpunkt(z, e, .14)], b, .11, { schwung: .2 });
      break; }
    case 41: // Schattensträhnen: lässig gestuft bis zum Kiefer, schwere Strähnen fallen über ein Auge
      kappe(.12, .6, -.55); wirbel(12, .27, .5, 1.5);
      kranz(13, 92, 268, (g, i) => lock([kopfpunkt(g, .6, .06), kopfpunkt(g, .1, .27), kopfpunkt(g, -.45, .22), ring(g + (i % 2 ? 9 : -9), 1.06 + (i % 2) * .14, -1.02 - (i % 3) * .14, .98)], .23, .12, { schwung: .3 }));
      kranz(11, 80, 280, (g, i) => lock([kopfpunkt(g, .9, .08), kopfpunkt(g, .62, .36), kopfpunkt(g, .12, .4), kopfpunkt(g + (i % 2 ? 11 : -11), -.34, .42)], .24, .13, { schwung: .25 }));
      for (const s of [-1, 1]) for (const [g, e, b] of [[60, -.72, .16], [76, -.92, .19]]) lock([kopfpunkt(s * g * .5, .95, .06), kopfpunkt(s * g * .9, .56, .32), kopfpunkt(s * g, 0, .26), kopfpunkt(s * (g - 5), e, .16)], b, .1, { schwung: .25 });
      for (const [g, z, e, b] of [[-50, -56, -.2, .16], [-36, -45, -.02, .15], [-20, -30, .1, .15], [2, -6, .02, .15], [14, 14, -.26, .18], [28, 30, -.44, .19], [43, 48, -.3, .17]]) lock([kopfpunkt(-10 + g * .3, .97, .07), kopfpunkt(-5 + g * .8, .79, .35), kopfpunkt(g, .4, .3), kopfpunkt(z, e, .13)], b, .1, { schwung: .22 });
      break;
    case 42: { // Kriegerknoten: Oberkopf zurückgebunden, darunter offen, zwei lange Strähnen vorn
      kappe(.12, .74, -.55); const k = [0, 1.02, -.86];
      kranz(13, 88, 272, (g, i) => lock([kopfpunkt(g, .3, .06), kopfpunkt(g, -.1, .2), ring(g, .98, -.75, .98), ring(g + (i % 2 ? 6 : -6), 1.04, -1.4 - (i % 3) * .16, 1.16)], .22, .11, { schwung: .35 }));
      kranz(17, -92, 92, (g, i) => { const c = Math.cos(g * TIEF); lock([kopfpunkt(g, .2 + (.4 + (i % 2) * .07) * Math.max(0, c), .05), kopfpunkt(g, .5 + .32 * Math.max(0, c), .36), [Math.sin(g * TIEF) * .52, 1.04 + (.3 + (i % 2) * .08) * c, -.3], k], .2, .1, { schwung: 0 }); });
      kranz(7, 110, 250, (g) => lock([kopfpunkt(g, .1, .05), kopfpunkt(g, .4, .19), [Math.sin(g * TIEF) * .4, .8, -1.02], k], .2, .09, { schwung: 0 }));
      m.schlauch([[0, .92, -.76], [0, 1.16, -1]].map(amKopf), [[.23, .23], [.23, .23]], "#c8202f", { nu: 16, nv: 6 });
      kranz(11, 0, 327, (g, i) => { const s = Math.sin(g * TIEF), c = Math.cos(g * TIEF), l = 1 + (i % 3) * .16; lock([[s * .1, 1.06, -.92 + c * .08], [s * .34, 1.42 + c * .22, -1.16 + c * .14], [s * .6 * l, 1.5 + c * .36, -1.42 + c * .1], [s * .84 * l, 1.24 + c * .56 * l, -1.72]], .2, .12, { schwung: .3 }); });
      for (const s of [-1, 1]) {
        lock([kopfpunkt(s * 14, .92, .05), kopfpunkt(s * 42, .7, .33), kopfpunkt(s * 62, .12, .24), kopfpunkt(s * 66, -.55, .17), ring(s * 60, .88, -1.18, .95)], .16, .09, { schwung: .35 });
        lock([kopfpunkt(s * 8, .94, .06), kopfpunkt(s * 25, .76, .36), kopfpunkt(s * 40, .36, .3), kopfpunkt(s * 44, -.08, .14)], .11, .07, { schwung: .3 });
      }
      break; }
    case 43: // Lange Mähne: hinter die Schultern geworfen, Stirn halb frei, ein kräftiger Scheitel
      kappe(.12, .78, -.6); scheitel(.28, .4, 1.46);
      kranz(17, 82, 278, (g, i) => lock([kopfpunkt(g, .75, .07), kopfpunkt(g, .1, .24), ring(g, 1.06, -.9, 1.1), ring(g, 1.14, -1.95, 1.46), ring(g + (i % 2 ? 5 : -5), 1.16, -2.85 - (i % 3) * .3, 1.56)], .27, .13, { schwung: .45, nv: 16 }));
      kranz(11, 80, 280, (g, i) => lock([kopfpunkt(g, .92, .08), kopfpunkt(g, .55, .33), ring(g, 1.18, -.35, 1.16), ring(g + (i % 2 ? 8 : -8), 1.42, -1.15 - (i % 3) * .24, 1.42)], .24, .13, { schwung: .4 }));
      for (const s of [-1, 1]) {
        lock([kopfpunkt(s * 4, .99, .06), kopfpunkt(s * 30, .84, .4), kopfpunkt(s * 56, .4, .36), kopfpunkt(s * 68, -.2, .26), ring(s * 62, 1.06, -1.15, 1.1), ring(s * 54, 1.14, -1.95, 1.2)], .2, .11, { schwung: .4, nv: 16 });
        lock([kopfpunkt(s * 3, .98, .07), kopfpunkt(s * 20, .82, .42), kopfpunkt(s * 42, .42, .36), kopfpunkt(s * 53, -.08, .22), kopfpunkt(s * 52, -.5, .15)], .15, .09, { schwung: .3 });
      }
      for (const s of [-1, 1]) for (const [g, e] of [[30, .42], [44, .2]]) lock([kopfpunkt(s * 2, .97, .08), kopfpunkt(s * g * .5, .86, .32), kopfpunkt(s * g, .66, .28), kopfpunkt(s * (g + 14), e, .2)], .18, .09, { schwung: .2 });
      lock([kopfpunkt(4, .97, .08), kopfpunkt(9, .8, .38), kopfpunkt(19, .4, .3), kopfpunkt(13, -.02, .14)], .09, .06, { schwung: .3 });
      break;
    case 44: { // Undercut: Seiten kurz und dunkler, oben viel Volumen, zur Seite geworfen
      kappe(.045, .5, -.4, mischfarbe(f, "#120c10", .45));
      for (const s of [-1, 1]) lock([kopfpunkt(s * 74, .3, .02), kopfpunkt(s * 80, 0, .06), kopfpunkt(s * 77, -.42, .03)], .1, .04, { schwung: 0 });
      for (let i = 0; i < 8; i++) { const z = .86 - i * .23, q = 1 - .3 * z * z, u = (i % 2) * .12; // von links über den Scheitel nach rechts
        lock([[-.72 * q, .62 * q + .12, z * .96], [-.5 * q, 1.2 * q + .1, z * 1.06], [.14, 1.44 * q + .1 + u * .5, z * 1.12], [.8 * q, 1.12 * q + u, z * 1.12], [1.22 * q, .42 + u, z * 1.05]], .23, .15, { schwung: .2, nv: 16 });
        if (i < 7) lock([[-.4 * q, 1.12 * q + .06, z - .1], [.1, 1.5 * q + .1, z - .08], [.72 * q, 1.42 * q + .04, z - .08], [1.2 * q, .98 * q + u, z - .06]], .18, .12, { schwung: .2 }); }
      kranz(7, 130, 230, (g, i) => lock([[Math.sin(g * TIEF) * .3, 1.2, -.42], kopfpunkt(g, .84, .24), kopfpunkt(g, .52, .24), kopfpunkt(g + (i % 2 ? 6 : -6), .2, .14)], .22, .1, { schwung: .15 }));
      for (const [g, z, e, b] of [[-30, -14, .34, .15], [-16, 6, .2, .17], [-2, 24, .06, .18], [12, 40, -.1, .18], [27, 54, -.2, .17]]) lock([kopfpunkt(g - 18, .8, .06), kopfpunkt(g - 8, .86, .42), kopfpunkt((g + z) / 2, .56, .44), kopfpunkt(z, e, .15)], b, .11, { schwung: .22 });
      break; }
    // Ab hier nur für Monster und Kleiderpuppen
    case 22: { // Locken
      kappe(.12, .6, -.45); const ball = (g, y, r, ab) => m.kugel(amKopf(kopfpunkt(g, y, ab)), [r, r * .92, r], f, 3, 12, { normale: (p, n) => v3.add(n, vomKopf(p), .35), schwung: .05 });
      [[-.3, 12, 74, 286], [0, 13, 64, 296], [.3, 14, 50, 310], [.6, 15, 0, 336], [.82, 10, 0, 324], [.97, 4, 0, 270]].forEach(([y, n, von, bis]) => { for (let i = 0; i < n; i++) {
        const g = von + (bis - von) * i / (n - 1) + rnd() * 9, q = kopfpunkt(g, Math.min(.99, y + rnd() * .12), .17 + rnd() * .12), N = v3.norm(q), B = v3.norm(v3.kreuz([.2, 1, .1], N)), T = v3.kreuz(N, B), w0 = rnd() * 6.3, dr = rnd() > .5 ? 1 : -1; if (i % 2) ball(g + 8, y, .2, .1);
        m.schlauch(Array.from({ length: 9 }, (_, k) => { const w = w0 + dr * k * .85, R = .22 - k * .017; return amKopf(v3.add(v3.add(v3.add(q, B, Math.cos(w) * R), T, Math.sin(w) * R), N, k * .022)); }), [[.04, .04], [.11, .11], [.115, .115], [.09, .09], [.01, .01]], f, { art: 3, nu: 8, nv: 22, ...weich }); } });
      for (let i = 0; i < 7; i++) { const g = -54 + i * 18, p = kopfpunkt(g, .56, .2); m.schlauch(Array.from({ length: 9 }, (_, k) => { const w = k * .95 + i, r = .13 - k * .006; return amKopf([p[0] + Math.cos(w) * r, p[1] - k * .045 + .08, p[2] + Math.sin(w) * r * .8]); }), [[.05, .05], [.1, .1], [.1, .1], [.08, .08], [.01, .01]], f, { art: 3, nu: 8, nv: 26, ...weich }); } break; }
    case 23: return null; // Rasiert: wird vom Aufrufer als dünner Schatten ergänzt
    case 25: { // Kopftuch: Ring um das Gesicht, der sich nach hinten um den Kopf schließt
      const r = [[.9, .62, .79, -.06, .62], [.9, .74, .87, -.08, .76], [.62, .93, .99, -.06, .9], [.1, 1.03, 1.09, -.06, 1], [-.5, .97, 1.05, -.06, .95], [-.9, .68, .78, 0, .7], [-1.1, .03, .03, .05, .03]];
      m.gitter(56, 30, (u, t) => { const q = kurve(r, t), w = u * Math.PI * 2, s = Math.sin(w), c = Math.cos(w), x = c * q[1], y = q[3] + s * (s > 0 ? q[2] : q[2] * 1.08), n = Math.abs(s) * .34 * (t < .25 ? 1 - t * 2 : .5); return amKopf([x, y, q[0] * 1 - n + (t === 0 ? -.12 : 0)]); }, f, 0);
      for (const [y, a, b, h, v] of [[-1.02, .62, .58, .2, .12], [-1.2, .82, .72, .24, -.1], [-1.42, 1, .8, .24, .08]]) m.schlauch(Array.from({ length: 17 }, (_, i) => { const w = i / 16 * 6.283; return amKopf([Math.sin(w) * a, y + Math.cos(w) * v - .04, -Math.cos(w) * b + .02]); }), [[h, h], [h * 1.1, h]], f, { nu: 12, nv: 44, oben: [0, 1, 0] });
      m.schlauch([[.45, -1.2, .62], [.62, -1.7, .72], [.55, -2.5, .72]].map(amKopf), [[.2, .08], [.34, .09], [.4, .05]], f, { oben: [0, 0, 1] }); break; }
    case 26: // Zurückgekämmt
      kappe(.12, .6, -.5); for (const [n, b, h, l] of [[11, 82, .5, 1], [9, 64, .72, 1.1], [7, 44, .9, 1.15]]) for (let i = 0; i < n; i++) { const g = -b + 2 * b * i / (n - 1), s = Math.sin(g * Math.PI / 180), q = Math.abs(s), j = (i % 2) * .08; lock([kopfpunkt(g, h, .02), kopfpunkt(g * .95, Math.min(.97, h + .24), .26 + j), [s * .95, 1.38 + (h - .5) * .5 - q * .6, -.15], [s * 1.12, 1.62 + (h - .5) * .7 - q * .85 + j + rnd() * .16, -.85 * l - rnd() * .25]], .25, .15, { schwung: .2 }); }
      for (const [y, n, l] of [[.45, 9, .5], [.2, 9, .48], [-.04, 8, .46]]) for (let i = 0; i < n; i++) { const g = 106 + i * 148 / (n - 1), z = (180 - g) * .1; lock([kopfpunkt(g, y, .04), kopfpunkt(g + z, y - l * .3, .17), kopfpunkt(g + z * 2, y - l * .7, .17), kopfpunkt(g + z * 2.6, y - l - rnd() * .08, .1)], .2, .09, { schwung: .1 }); }
      lock([kopfpunkt(4, .62, .05), kopfpunkt(10, .72, .34), kopfpunkt(17, .42, .3), kopfpunkt(13, .08, .16)], .09, .06); break;
  }
}

// Haarspitzen: je weiter eine Stelle vom Kopf absteht, desto mehr nimmt sie die Spitzenfarbe an
function faerbeSpitzen(m, ab, farbe) {
  if (!farbe) return; const c = rgb(farbe), d = [];
  for (let i = ab; i < m.v.length; i += 11) d.push(m.v[i + 9] % 10 === 3 ? Math.hypot(m.v[i], m.v[i + 1] - KOPF, m.v[i + 2]) : 0);
  let max = 0; for (const x of d) max = Math.max(max, x); const unten = Math.max(1, max - .75), L = m.laengs || {};
  d.forEach((x, k) => { if (!x) return; const i = ab + k * 11, nr = i / 11, t = Math.min(1, Math.max(0, nr in L ? (L[nr] - .52) / .36 : m.laengs ? 0 : (x - unten) / (max - unten))), w = t * t * (3 - 2 * t); for (let j = 0; j < 3; j++) m.v[i + 6 + j] += (c[j] - m.v[i + 6 + j]) * w; });
}

function vergroessere(m, fn) { const ab = m.v.length; fn(); for (let i = ab; i < m.v.length; i += 11) { m.v[i] *= GROSS; m.v[i + 1] = KINN + (m.v[i + 1] - KINN) * GROSS; m.v[i + 2] *= GROSS; } }

// Outfit 5 gehört den Monstern: Spieler-Outfits ab der Auswahl 5 liegen eins dahinter
const outfitNr = (a) => !a.wesen && a.outfit >= 5 ? a.outfit + 1 : a.outfit;
// Gelenk eines Punktes steckt in den Zehnern der Art: 1 rechter Arm, 2 linker Arm, 3 rechtes Bein, 4 linkes Bein
function gelenk(m, ab, nr, wahl) { for (let i = ab; i < m.v.length; i += 11) if (!wahl || wahl(m.v[i], m.v[i + 1])) m.v[i + 9] = m.v[i + 9] % 10 + 10 * (nr || (m.v[i] < 0 ? 1 : 2)); }
// Accessoires, die als Gegenstände gefunden werden: 1 Brille, 2 Kopfhörer, 3 Krone, 4 Stirnband, 5 Augenklappe, 6 Schal
function ZUBEHOER(m, a, nr) {
  if (nr === 6) { // Schal mit wehenden Enden
    m.schlauch(Array.from({ length: 17 }, (_, i) => { const w = i / 16 * 6.283; return [Math.sin(w) * .5, 8.0 + Math.cos(w) * .05, Math.cos(w) * .46 - .02]; }), [[.15, .13], [.15, .13]], "#c8202f", { nu: 12, nv: 44, oben: [0, 1, 0] });
    for (const [x, e] of [[.18, 5.8], [-.08, 6.3]]) m.schlauch([[x, 7.92, -.42], [x + .2, 7.4, -.72], [x + .4, (7.4 + e) / 2, -1], [x + .5, e, -1.2]], [[.2, .05], [.21, .05], [.21, .05], [.17, .04]], "#c8202f", { oben: [0, 0, 1], schwung: (p) => Math.max(0, (8 - p[1]) * .25) });
  }
  if (nr === 4) { // Stirnband mit Metallplatte, darauf ein F
    const hoch = (g) => .34 + .1 * (1 - Math.cos(g * Math.PI / 180)) / 2; // hinten etwas höher
    const ab = a.frisur === 23 ? .04 : a.frisur === 25 ? .12 : .26; // auf Glatze und Kopftuch enger anliegend
    m.gitter(72, 4, (u, t) => amKopf(kopfpunkt(u * 360, hoch(u * 360) + t * .17, ab)), "#262b3d", 0, { deckel: false });
    schale(m, -28, 28, (q) => .3 + q * q * .03, (q) => .55 - q * q * .03, ab + .04, "#c9ccd6", { art: 4 });
    for (const p of [[[-7, .52], [-7, .33]], [[-7, .52], [8, .52]], [[-7, .43], [4, .43]]]) m.schlauch(p.map(([g, y]) => amKopf(kopfpunkt(g, y, ab + .09))), [[.022, .022], [.022, .022]], "#4a4f60", { nu: 6, nv: 4 });
    for (const s of [-1, 1]) m.schlauch([kopfpunkt(180 + s * 8, .5, ab), [s * .14, .36, -1.2], [s * .3, .02, -1.4], [s * .38, -.38, -1.5]].map(amKopf), [[.09, .02], [.08, .02], [.07, .02]], "#262b3d", { oben: [1, 0, 0], schwung: () => .6 });
  }
  if (nr === 5) { // Augenklappe mit schrägem Band
    schale(m, 10, 46, (q) => -.33 + q * q * .1, (q) => .02 - q * q * .1, .05, "#17141c");
    m.reif((t) => { t = Math.min(1, Math.max(0, t)); const g = 46 + t * 326, k = Math.max(0, Math.sin(t * Math.PI)); return amKopf(kopfpunkt(g, -.06 + .62 * Math.pow(k, .6), .06 + .1 * k)); }, .025, "#17141c");
  }
  if (nr === 1) {
    for (const s of [-1, 1]) { m.reif((t) => { const w = t * 6.283, c = Math.cos(w), q = Math.sin(w), x = s * .37 + Math.sign(c) * Math.abs(c) ** .6 * .27; return amKopf([x, -.17 + Math.sign(q) * Math.abs(q) ** .6 * .2, 1.0 - x * x * .3]); }, .013, "#1a1c26"); m.schlauch([[s * .64, -.1, .88], [s * .86, -.08, .5], [s * .93, -.06, 0]].map(amKopf), [[.011, .011], [.011, .011]], "#1a1c26", { nu: 8 }); }
    m.schlauch([[-.1, -.12, 1], [0, -.09, 1.03], [.1, -.12, 1]].map(amKopf), [[.011, .011], [.011, .011]], "#1a1c26", { nu: 8 });
  }
  if (nr === 2) {
    m.schlauch(Array.from({ length: 13 }, (_, i) => { const w = Math.PI * i / 12; return amKopf([Math.cos(w) * 1.14, -.05 + Math.sin(w) * 1.34, -.06]); }), [[.09, .06], [.12, .07], [.09, .06]], "#262b3d", { nu: 10, nv: 40, oben: (p) => [p[0], p[1] - KOPF, 0] });
    for (const s of [-1, 1]) for (const [x, b, r, f] of [[1.02, .13, .36, "#262b3d"], [1.15, .06, .25, "#d8452f"]]) m.gitter(28, 8, (u, t) => { const w = u * 6.283, q = r * [.75, .95, 1, 1, 1, 1, .95, .75][Math.round(t * 7)]; return amKopf([s * (x + (t - .5) * 2 * b), -.12 + Math.sin(w) * q, -.04 + Math.cos(w) * q]); }, f);
  }
  if (nr === 3) {
    const y0 = [0, 26].includes(a.frisur) ? 1.12 : .86, z0 = -.1;
    m.gitter(80, 8, (u, t) => { const innen = t > .5, k = innen ? (1 - t) * 2 : t * 2, w = u * 6.283, zack = .2 + .42 * Math.pow(Math.abs(Math.cos(w * 2.5)), 1.5), r = (innen ? .66 : .72) + k * .08; return amKopf([Math.sin(w) * r, y0 + k * zack, z0 + Math.cos(w) * r]); }, "#ffd23b");
    for (let i = 0; i < 5; i++) { const w = (i / 5 + 0) * 6.283, p = [Math.sin(w), Math.cos(w)]; m.kugel(amKopf([p[0] * .8, y0 + .68, z0 + p[1] * .8]), [.075, .075, .075], "#fff3b0", 0, 10); m.kugel(amKopf([p[0] * .76, y0 + .16, z0 + p[1] * .76]), [.07, .09, .07], i % 2 ? "#2f7fd6" : "#d8263a", 0, 10); }
  }
}
// Rock mit Falten. Gelenk 6: schwingt mit den Oberschenkeln mit, damit bei Tritten kein Bein hindurchsticht.
function baueRock(m, farbe, saum, unten, weit, falten = 15, form = .8) {
  const ab = m.v.length, r = (u, t, plus) => { const w = u * Math.PI * 2, q = Math.pow(t, form), f = 1 + Math.sin(w * falten) * .055 * t + plus; return [Math.sin(w) * (.86 + (weit - .86) * q) * f, 5.32 + (unten - 5.32) * t, Math.cos(w) * (.6 + (weit * .82 - .6) * q) * f - .04]; };
  m.gitter(150, 16, (u, t) => r(u, t, 0), farbe, 0, { deckel: false, schwung: (p) => Math.max(0, (4.8 - p[1]) * .12) });
  m.gitter(150, 4, (u, t) => r(u, .88 + t * .07, .012), saum, 0, { deckel: false, schwung: (p) => Math.max(0, (4.8 - p[1]) * .12) });
  gelenk(m, ab, 6);
}
function baueFigur(a) {
  const m = new Netz(), z = a.wesen || {}, rnd = wuerfel(911 + a.frisur % 20 * 31), W = !!a.frau && !a.wesen, haut = a.puppe ? UNSICHTBAR : z.haut || HAUT[a.haut], haar = z.haar || HAAR[a.haar], farbe = STOFF[a.farbe || 0], o = outfitNr(a), anzug = "#262b3d";
  // Die weibliche Figur trägt dieselben Gegenstände in eigenem Schnitt: [Rockfarbe, Saum, Länge, Weite]
  const rock = W && { 0: ["#23283a", farbe, 3.75, 1.38], 1: ["#7a1f33", "#f5f6fa", 3.7, 1.42], 2: ["#2c3040", farbe, 3.7, 1.36], 8: [mischfarbe(farbe, "#0a0612", .6), "#d9b23a", 3.3, 1.62] }[o], stiefel = W && o !== 3;
  let [oben, hose, schuh, sohle] = z.kleid || [[farbe, "#3a4256", "#f2f2f2", farbe], ["#f5f6fa", "#3a4256", "#6a4630", "#2a2322"], [farbe, "#2c3040", "#4a3225", "#221c1a"], [anzug, anzug, "#17181f", "#0e0e12"], ["#1d2130", "#1d2130", "#17181f", "#e3ad1d"], null,
    [farbe, "#1b1d27", "#17181f", "#0e0e12"], [farbe, "#2b2f3c", "#3a2a22", "#1a1412"], [mischfarbe(farbe, "#0a0612", .55), "#1d1830", "#17181f", "#d9b23a"]][o];
  if (rock) hose = "#1c1a26"; if (stiefel && o) [schuh, sohle] = [o === 1 || o === 2 ? "#4a2a20" : "#17181f", "#0e0e12"];
  const kopfteil = (fn) => vergroessere(m, fn), dabei = a.items || {};
  // Kopf, Ohren, Haare, Hals
  const nase = (p) => { const y = p[1] - KOPF; return p[2] > .3 ? [p[0], p[1], p[2] + (W ? .065 : .1) * Math.exp(-(p[0] ** 2) / .0045 - (y + .37) ** 2 / (y > -.37 ? .02 : .004))] : p; };
  // Weiblich: schmaleres Kinn
  const gesicht = (p) => { const q = nase(p); if (!W) return q; const t = Math.min(1, Math.max(0, (-.18 - (p[1] - KOPF)) / .62)); return [q[0] * (1 - .1 * t * t * (3 - 2 * t)), q[1], q[2]]; };
  kopfteil(() => {
  m.gitter(88, 60, (u, t) => amKopf(kopfpunkt(u * 360, -.985 + t * 1.985)), haut, 1, { beule: gesicht, normale: (p, n) => v3.add(v3.norm([p[0] * 1.15, (p[1] - KOPF) * .55 + .1, p[2] * 1.05]), n, .45) });
  if (z.ohren === "spitz") for (const s of [-1, 1]) m.schlauch([[s * .8, -.16, .02], [s * 1.02, -.04, -.08], [s * 1.42, .3, -.32]].map(amKopf), [[.2, .08], [.2, .07], [.004, .004]], haut, { nu: 12, oben: [0, 0, 1] });
  else if (a.frisur !== 25 && z.ohren !== "keine") for (const s of [-1, 1]) { m.kugel(amKopf([s * .81, -.16, -.06]), [.09, .22, .15], haut); m.kugel(amKopf([s * .865, -.14, -.02]), [.045, .14, .075], mischfarbe(haut, "#a03c28", .35), 0, 12); }
  if (a.frisur === 23) z.haut || m.gitter(64, 22, (u, t) => { const c = (Math.cos(u * Math.PI * 2) + 1) / 2, rand = -.35 + .93 * Math.pow(c, .7); return amKopf(kopfpunkt(u * 360, Math.min(.999, 1 - (1 - rand) * (1 - Math.cos(t * Math.PI / 2))), .018 - (t === 1 ? .04 : 0))); }, mischfarbe(haut, haar, .6), 0, { normale: (p) => vomKopf(p) });
  else { const abHaar = m.v.length; baueHaare(m, a.frisur, haar, rnd); faerbeSpitzen(m, abHaar, !a.wesen && a.frisur !== 25 && SPITZEN[a.spitzen || 0]); }
  if (z.haar2) { const c = rgb(z.haar2); for (let i = 0; i < m.v.length; i += 11) if (m.v[i + 9] === 3 && m.v[i] > .02) for (let k = 0; k < 3; k++) m.v[i + 6 + k] = c[k]; }
  if (z.kopf) baueTeile(m, z.kopf, z, KOPFTEILE, z.hell || mischfarbe(haut, "#ffffff", .3));
  });
  const abKoerper = m.v.length;
  m.schlauch([[0, 7.75, -.12], [0, 8.2, -.1], [0, 8.75, -.02], [0, 9.1, 0]], [[.5, .42], [.37, .34], [.335, .33], [.33, .32]], mischfarbe(haut, "#8a3b3b", .16), { nu: 20 });
  m.abRumpf = m.v.length;
  // Oberkörper
  const weit = o === 0 ? 1.07 : 1, duenn = z.duenn || (W ? .86 : 1), saum = z.saum || (W && rock && o ? 5.15 : o === 0 ? 4.95 : o === 1 ? 4.85 : o === 7 ? 4.75 : 4.35);
  const rumpf = W ? [[saum, .99, .68], [saum + .22, .97, .66], [5.62, .84, .57], [6.1, .75, .5], [6.75, .86, .54], [7.3, .95, .54], [7.66, .96, .5], [7.95, .8, .44], [8.12, .46, .39], [8.2, .36, .34]] : [[saum, 1.02, .7], [saum + .25, 1.03, .71], [5.5, .92, .62], [6.1, .84, .56], [6.8, .98, .61], [7.3, 1.1, .62], [7.66, 1.05, .54], [7.95, .86, .46], [8.12, .46, .4], [8.2, .36, .35]];
  m.gitter(48, 40, (u, t) => { const q = kurve(rumpf, t), w = u * Math.PI * 2; return [Math.sin(w) * q[1] * weit, q[0], Math.cos(w) * q[2] * weit - .04 + (W && Math.cos(w) > 0 ? .17 * Math.cos(w) ** 1.5 * Math.exp(-((q[0] - 6.95) ** 2) / .2) : 0)]; }, oben, 2);
  if (o === 0) m.gitter(40, 8, (u, t) => { const w = u * Math.PI * 2, r = [.9, 1.04, 1.06, 1.06, 1.06, 1.06, 1.04, .9][Math.round(t * 7)]; return [Math.sin(w) * (W ? 1 : 1.05) * r, 4.82 + t * .34, Math.cos(w) * .7 * r - .04]; }, mischfarbe(farbe, "#000000", .25));
  // Arme und Hände
  for (const s of [-1, 1]) {
    const abArm = m.v.length, tasche = s > 0 && o !== 4 && !z.offen && !a.kampf, faust = dabei.hand ? s < 0 || a.kampf : a.kampf && !z.krallen && !z.offen, k = o === 4 ? .88 : 1, dunkler = o === 0 ? mischfarbe(farbe, "#000000", .25) : o === 1 ? "#dfe3ee" : o === 5 ? z.aufschlag || z.hand || mischfarbe(oben, "#000000", .3) : o === 6 ? mischfarbe(oben, "#000000", .3) : o === 7 ? "#1b1d27" : o === 8 ? "#d9b23a" : "#ffffff", hautHand = z.hand || haut, drohend = z.offen && !dabei.hand;
    // Schulter, Ellbogen, Handgelenk: eine Hand in der Tasche, die andere locker
    const arm = tasche && W ? [[.8, 7.6, -.04], [1.14, 7.34, -.08], [1.52, 6.75, -.26], [1.84, 6.2, -.36], [1.55, 5.85, -.06], [1.22, 5.62, .18]] : tasche ? [[.8, 7.6, -.04], [1.14, 7.34, -.06], [1.46, 6.72, -.22], [1.68, 6.08, -.34], [1.46, 5.6, -.02], [1.14, 5.2, .24]] : drohend ? [[.8, 7.6, -.04], [1.16, 7.36, -.04], [1.56, 6.75, -.14], [1.86, 6.1, -.12], [1.98, 5.5, .2], [2.04, 5.02, .56]] : [[.8, 7.6, -.04], [1.14, 7.34, -.04], [1.4, 6.7, -.12], [1.56, 6.05, -.16], [1.64, 5.45, .04], [1.66, 4.95, .24]];
    const A = arm.map(([x, y, z]) => [s * x * k, y, z]), w = A[5], d = v3.norm(v3.sub(w, A[4]));
    m.schlauch(A, [[.28, .26], [.36, .36], [.32, .33], [.3, .31], [.28, .28], [.26, .26]].map((r) => r.map((x) => x * weit * duenn * (z.arm || 1))), z.aermel || (o === 7 ? "#1b1d27" : oben), { nu: 18, nv: 30 });
    m.schlauch([v3.add(w, d, -.14), v3.add(w, d, .1)], [[.29, .29], [.28, .28]].map((r) => r.map((x) => x * duenn * (z.arm || 1))), dunkler, { nu: 18, nv: 4 });
    if (tasche && W) { // Hand in die Hüfte gestemmt
      m.schlauch([w, [1.12, 5.55, .3], [.98, 5.48, .46]], [[.17, .19], [.15, .23], [.1, .2]], hautHand, { nu: 14, oben: [0, 1, 0] });
      for (let i = 0; i < 4; i++) { const y = 5.66 - i * .125; m.schlauch([[1.02, y, .42], [.86, y - .05, .6], [.66, y - .1, .71 + (i ? 0 : .02)], [.6, y - .11, .72]], [[.07, .07], [.068, .068], [.055, .055], [.01, .01]], hautHand, { nu: 8, nv: 10 }); }
      gelenk(m, abArm, 2); continue; }
    if (tasche) { gelenk(m, abArm, 2); m.schlauch([w, v3.add(w, d, .3), [.72, 4.75, .3]], [[.2, .2], [.2, .2], [.1, .1]], hautHand, { nu: 12 }); gelenk(m, abArm, 2); continue; }
    const p = (l, q, f = 0) => [w[0] + f, w[1] - l, w[2] + l * .12 - q];
    m.schlauch([p(-.05, 0), p(.3, 0), p(.62, .0), p(.72, 0)], [[.14, .16], [.14, .21], [.13, .24], [.09, .2]], hautHand, { nu: 14, oben: [0, 0, 1] });
    for (let i = 0; i < 4; i++) { const q = -.2 + i * .13, l = [.38, .46, .43, .34][i], b = -s * .1; m.schlauch((a.kampf ? faust : dabei.hand) ? [p(.58, q, s * .06), p(.82, q, s * .02), p(.84, q, -s * .2), p(.6, q, -s * .22)] : [p(.6, q), p(.62 + l * .5, q * .97, b * -.2), p(.62 + l, q * .9, b), p(.65 + l, q * .9, b * 1.2)], [[.07, .07], [.07, .07], [.055, .055], [.01, .01]], hautHand, { nu: 8, nv: 10 }); if (z.krallen && !dabei.hand) m.schlauch([p(.5 + l, q * .9, b * .9), p(.7 + l, q * .92, b * 1.1), p(.98 + l, q * 1.05, b * .3)], [[.07, .07], [.062, .062], [.003, .003]], z.krallen, { nu: 8, nv: 8 }); }
    m.schlauch([p(.2, -.14), p(.4, -.32), p(.62, -.36), p(.67, -.36)], [[.085, .085], [.08, .08], [.065, .065], [.01, .01]], hautHand, { nu: 8, nv: 10 });
    gelenk(m, abArm, s < 0 ? 1 : 2);
  }
  // Beine und Schuhe
  if (!z.schwebt) for (const s of [-1, 1]) {
    const abBein = m.v.length;
    m.schlauch([[s * .44, 5.2, -.04], [s * .52, 4.5, -.03], [s * .66, 3.5, .05], [s * .78, 2.75, .08], [s * .92, 1.6, -.04], [s * 1.02, .62, -.06], [s * 1.03, .42, -.05]].map(([x, y, z]) => [x * (W ? 1 - .24 * Math.min(1, Math.max(0, (5 - y) / 3)) : 1), y, z]), [[.42, .46], [.47, .54], [.43, .46], [.35, .38], [.35, .38], [.31, .35], [.32, .36]].map((r, i) => r.map((x) => x * (W ? [1.12, 1, .9, .82, .84, .74, .74][i] : duenn))), hose, { nu: 22, nv: 34 });
    if (stiefel) m.schlauch([o ? [s * .605, 2.5, .07] : [s * .74, 1.15, -.05], o ? [s * .69, 1.6, -.04] : [s * .76, .9, -.05], [s * .78, .62, -.06], [s * .79, .36, -.04]], [[.36, .38], [.35, .37], [.29, .32], [.31, .35]], schuh, { nu: 22, nv: 16 }); // Stiefelschaft
    const abSchuh = m.v.length;
    m.gitter(26, 12, (u, t) => { const w = u * Math.PI * 2, z = Math.cos(w), b = 1 - t * t * .75; return [s * (1.05 + (z > 0 ? z * .24 : 0)) + Math.sin(w) * .33 * (z > 0 ? 1 - z * .12 : 1) * Math.sqrt(b), .16 + t * .5, .16 + z * (z > 0 ? .78 * Math.pow(b, .8) : .48 * Math.sqrt(b)) - t * .12]; }, schuh);
    m.gitter(26, 4, (u, t) => { const w = u * Math.PI * 2, z = Math.cos(w); return [s * (1.05 + (z > 0 ? z * .24 : 0)) + Math.sin(w) * .36, t * .18, .16 + z * (z > 0 ? .83 : .52)]; }, sohle);
    if (W) for (let i = abSchuh; i < m.v.length; i += 11) { m.v[i] = s * .8 + (m.v[i] - s * 1.05) * .9; m.v[i + 2] = .1 + (m.v[i + 2] - .1) * .88; }
    gelenk(m, abBein, s < 0 ? 3 : 4);
  }
  if (rock) baueRock(m, ...rock);
  // Ausstattung je Outfit
  if (o === 0) { // Kapuze und Bänder
    m.schlauch([[-.1, 7.72, .56], [-.5, 7.98, .42], [-.74, 8.2, -.1], [-.5, 8.3, -.55], [0, 8.32, -.7], [.5, 8.3, -.55], [.74, 8.2, -.1], [.5, 7.98, .42], [.1, 7.72, .56]], [[.1, .1], [.2, .17], [.25, .22], [.27, .25], [.28, .26], [.27, .25], [.25, .22], [.2, .17], [.1, .1]], farbe, { nu: 14, nv: 44, oben: [0, 1, 0] });
    m.kugel([0, 7.75, -.68], [.68, .62, .3], farbe);
    for (const s of [-1, 1]) { m.schlauch([[s * .2, 7.72, .62], [s * .23, 7.3, .7], [s * .21, 6.95, .7]], [[.03, .03], [.03, .03]], "#ffffff", { nu: 8 }); m.kugel([s * .21, 6.9, .7], [.045, .08, .045], "#dfe3ee", 0, 10); }
  } else if (o < 5) { // Kragen
    const k = o === 1 || o === 2 ? "#ffffff" : "#f5f6fa";
    for (const s of [-1, 1]) m.schlauch([[0, 8.42, -.46], [s * .34, 8.38, -.3], [s * .44, 8.3, .05], [s * .3, 8.12, .38], [s * .16, 7.92, .52]], [[.15, .035], [.15, .035], [.15, .035], [.16, .035], [.02, .02]], k, { nu: 10, nv: 22, oben: (p) => [p[0], .5, p[2] + .05] });
  }
  if (o === 4) { // Umhang mit hohem Kragen
    if (!dabei.ruecken) stoffbahn(m, UMHANG, 60, 8, "#f2c53d", wehen);
    stoffbahn(m, [[7.95, .7, .58, 138], [8.4, .82, .72, 128], [8.85, 1.06, .98, 112], [9.05, 1.16, 1.08, 104]], 40, 0, "#f7d766", 0);
    for (const s of [-1, 1]) m.kugel([s * .62, 7.86, .5], [.14, .14, .08], "#d8452f");
    m.schlauch([[-.6, 7.84, .56], [0, 7.62, .72], [.6, 7.84, .56]], [[.035, .035], [.035, .035]], "#a87700", { nu: 8 });
  }
  if (o === 6 || o === 8) stoffbahn(m, [[7.95, .7, .58, 138], [8.4, .82, .72, 128], [8.85, 1, .9, 112], [9, 1.08, .98, 104]], 40, 0, o === 8 ? "#d9b23a" : mischfarbe(oben, "#000000", .15), 0); // hoher Stehkragen
  if (o === 6) stoffbahn(m, [[5.3, 1.05, .72, 165], [4.7, 1.16, .82, 163], [3.7, 1.34, .98, 160], [2.4, 1.5, 1.14, 156]], 44, 3, oben, (p) => Math.max(0, (5 - p[1]) * .1)); // Mantelschöße
  if (o === 7) for (const s of [-1, 1]) m.kugel([s * .95, 7.62, -.03], [.42, .2, .4], mischfarbe(oben, "#000000", .2)); // Schulterpolster
  if (o === 8) { m.kugel([0, 7.8, .48], [.17, .13, .1], "#f5f6fa"); m.kugel([0, 7.58, .53], [.13, .14, .08], "#f5f6fa"); for (const s of [-1, 1]) m.kugel([s * .98, 7.64, -.02], [.38, .12, .32], "#d9b23a"); } // Halstuch, goldene Schulterstücke
  if (a.wesen) {
    const teile = (z.koerper || []).filter(([n]) => !(dabei.ruecken && (n === "umhang" || n === "fluegel")));
    baueTeile(m, teile.filter(([n]) => n !== "fluegel" && !AM_ARM.includes(n)), z, KOERPERTEILE);
    const abTeil = m.v.length; baueTeile(m, teile.filter(([n]) => AM_ARM.includes(n)), z, KOERPERTEILE); gelenk(m, abTeil, 0, (x, y) => Math.abs(x) > 1.45 && y > 3.6 && y < 6.6);
    if (z.muskel) for (let i = abKoerper; i < m.v.length; i += 11) { const q = Math.min(1, Math.max(0, (m.v[i + 1] - 4.7) / 1.8)), f = 1 + (z.muskel - 1) * q * q * (3 - 2 * q); m.v[i] *= f; m.v[i + 2] *= 1 + (f - 1) * .7; }
    baueTeile(m, teile.filter(([n]) => n === "fluegel"), z, KOERPERTEILE);
  }
  if (W) for (let i = abKoerper; i < m.v.length; i += 11) m.v[i] *= SCHMAL; // schmalere Schultern, alles darunter passend dazu
  // Accessoires
  kopfteil(() => {
  if (a.stein != null && STEINE[a.stein]) baueStein(m, STEINE[a.stein].farbe, [5, 7, 12, 13, 14, 30, 31, 32, 33, 34, 40, 41].includes(a.frisur) ? .16 : [0, 9, 10].includes(a.frisur) ? .1 : 0);
  });
  for (const [platz, id] of Object.entries(dabei)) { const ab = m.v.length; baueGegenstand(m, id, a); if (platz === "hand") gelenk(m, ab, 5); }
  return m;
}

// Spitzovaler, facettierter Stein mitten auf der Stirn, leicht in die Haut gesetzt
// vor: Abstand zur Haut, damit ein Pony den Stein nicht verdeckt
function baueStein(m, farbe, vor = 0) {
  const W = .1, H = .19, y0 = .27, zf = (x, y) => kopfpunkt(0, y0 + y)[2] - x * x * .55 + vor;
  const umriss = (w) => { const s = Math.sin(w); return [W * s * Math.abs(s) ** .8, H * Math.cos(w)]; };
  m.gitter(28, 3, (u, t) => { const [x, y] = umriss(u * 6.2832), k = 1.2 - t * .2; return amKopf([x * k, y0 + y * k, zf(x * k, y * k) + .004 + t * .022]); }, mischfarbe(farbe, "#1a0f14", .55));
  m.gitter(12, 4, (u, t) => { const r = Math.round(t * 3), [x, y] = umriss(u * 6.2832), k = [1, .74, .38, 0][r]; return amKopf([x * k, y0 + y * k, zf(x * k, y * k) + [.022, .075, .1, .106][r]]); }, farbe, 4);
  m.kugel(amKopf([-.028, y0 + .07, zf(0, .07) + .1]), [.014, .028, .008], "#ffffff", 4, 8);
}

// Gesichtszeichen auf der Textur: x nach rechts, y nach oben, Augen bei (±.375, -.16), Mund bei y = -.63
function maleZeichen(a, { g, strich, fuell }, haut) {
  const art = a.zeichen || 0, auge = AUGEN[a.augen || 0];
  if (art === 1) { const f = mischfarbe(haut, "#8a3040", .45); strich([[.18, .34], [.44, -.04], [.6, -.44]], .03, f); for (const t of [.2, .48, .76]) { const x = .18 + .42 * t, y = .34 - .78 * t; strich([[x - .07, y - .035], [x + .07, y + .035]], .013, f); } } // Narbe über dem Auge
  if (art === 2) for (const s of [-1, 1]) for (const k of [0, 1]) strich([[s * (.3 + k * .04), -.36 - k * .08], [s * (.62 + k * .04), -.29 - k * .08]], .032 - k * .006, "#c8202f"); // Kriegsbemalung
  if (art === 3) fuell(Array.from({ length: 10 }, (_, i) => { const w = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .04 : .1; return [-.47 + Math.cos(w) * r, -.42 + Math.sin(w) * r]; }), mischfarbe(auge, "#1a0f2a", .35)); // Stern auf der Wange
  if (art === 4) for (const s of [-1, 1]) { const f = mischfarbe(haut, "#2a1a14", .7); strich([[s * .12, .8], [s * .2, .6], [s * .15, .48], [s * .28, .34], [s * .23, .22]], .016, f); strich([[s * .2, .6], [s * .32, .64]], .011, f); strich([[s * .62, .04], [s * .67, -.1], [s * .6, -.24], [s * .67, -.38]], .016, f); strich([[s * .6, -.24], [s * .5, -.3]], .011, f); } // Risse wie Stein
  if (art === 5) { // dunkle Halbmaske mit roten Streifen und schwarzer Augenhöhle
    fuell([[.03, .82], [.45, .78], [.8, .46], [.87, -.1], [.74, -.42], [.32, -.5], [.11, -.43], [.04, -.3]], "#f1ece2");
    g.beginPath(); g.ellipse(.39, -.15, .25, .17, -.15, 0, 7); g.fillStyle = "#17141c"; g.fill();
    for (const [x0, y0, x1, y1] of [[.22, .76, .3, .14], [.5, .7, .62, .14], [.8, .3, .7, -.36]]) strich([[x0, y0], [x1, y1]], .05, "#b3122a");
    strich([[.03, .82], [.04, -.3], [.11, -.43], [.32, -.5], [.74, -.42]], .02, "#17141c");
  }
}

/* ---------- 3. Texturen: Gesicht (offen, geschlossen) und Oberkörper (vorn, hinten) ---------- */
function maleTextur(a) {
  const c = document.createElement("canvas"); c.width = c.height = 2048; const g = c.getContext("2d");
  const z = a.wesen || {}, haut = z.haut || HAUT[a.haut], haar = z.haar || HAAR[a.haar], dunkel = "#1c1620", blick = a.miene ? 1 : a.blick || 0, W = !!a.frau && !a.wesen, schatten = mischfarbe(haut, "#7a2f3a", .3);
  const weg = (pkt) => { g.beginPath(); pkt.forEach((p, i) => i ? (p.length === 2 ? g.lineTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p)) : g.moveTo(...p)); };
  const strich = (pkt, w, f) => { weg(pkt); g.lineWidth = w; g.strokeStyle = f; g.lineCap = g.lineJoin = "round"; g.stroke(); }, fuell = (pkt, f) => { weg(pkt); g.closePath(); g.fillStyle = f; g.fill(); }, werkzeug = { g, strich, fuell };
  // Augenform: innere Ecke links, äußere rechts (wird gespiegelt)
  const F = [{ o: [[-.2, -.045], [-.12, .09, .08, .115, .23, .02]], u: [.15, -.105, -.06, -.13, -.2, -.045], h: .115, braue: [[-.2, .155], [-.02, .23, .27, .2], [0, .275, -.215, .205]] },
    { o: [[-.2, -.06], [-.08, .02, .1, .125, .23, .055]], u: [.15, -.1, -.06, -.125, -.2, -.06], h: .11, braue: [[-.225, .07], [-.02, .19, .28, .235], [0, .25, -.225, .135]] },
    { o: [[-.2, -.035], [-.12, .05, .08, .072, .23, .005]], u: [.14, -.1, -.06, -.12, -.2, -.035], h: .11, braue: [[-.2, .17], [0, .215, .26, .17], [0, .255, -.21, .215]] }][blick];
  const hautschatten = mischfarbe(haut, "#7a2f22", .27);
  for (const zu of [0, 1]) {
    g.save(); g.beginPath(); g.rect(zu * 1024, 0, 1024, 1024); g.clip(); g.setTransform(512, 0, 0, -512, zu * 1024 + 512, 512);
    if (a.frisur !== 23) { const tief = [0, 1, 5, 7, 9, 10, 12, 13, 14, 30, 31, 32, 33, 34, 40, 41].includes(a.frisur) ? .2 : [3, 6, 8, 42, 43].includes(a.frisur) ? .68 : .46, z = []; for (let i = 0; i <= 14; i++) z.push([-1 + i / 7, tief + (i % 2 ? -.13 : .08) + Math.sin(i * 2.3) * .05]); fuell([[-1, 1], ...z, [1, 1]], hautschatten); } // Schatten der Haare, hart und gezackt
    if (a.wesen) maleWesenUnten(z, werkzeug); else maleZeichen(a, werkzeug, haut);
    const glut = !a.wesen && a.augenart === 1, rune = !a.wesen && a.augenart === 2;
    for (const s of [-1, 1]) {
      const aug = (s > 0 && (z.auge2 || (!a.wesen && a.augenart === 3 && AUGEN[((a.augen || 0) + 4) % AUGEN.length]))) || z.auge || AUGEN[a.augen || 0];
      if (z.augenlos) continue;
      g.save(); g.scale(s, 1); g.translate(.355, W ? -.16 : -.155); g.scale(W ? .98 : .9, W ? 1.14 : .92);
      if (zu || (a.miene === 2 && s < 0)) { strich([[-.19, -.06], [0, -.13, .22, -.045]], .026, dunkel); }
      else {
        if (glut || rune) { g.save(); g.scale(1.6, 1); const r = g.createRadialGradient(0, 0, .08, 0, 0, .16); r.addColorStop(0, aug + "55"); r.addColorStop(1, aug + "00"); g.fillStyle = r; g.fillRect(-.3, -.3, .6, .6); g.restore(); } // Leuchten um das Auge
        g.save(); weg([F.o[0], F.o[1], F.u]); g.closePath(); g.fillStyle = z.leer ? aug : z.augapfel || "#f7f1ea"; g.fill(); g.clip();
        if (!z.leer) {
        const iris = mischfarbe(aug, "#1a0c0a", glut ? 0 : .22); g.beginPath(); g.ellipse(0, -.008, .083, F.h * .86, 0, 0, 7); g.fillStyle = glut ? mischfarbe(aug, "#ffffff", .35) : iris; g.fill();
        if (!glut) { g.save(); g.clip(); g.fillStyle = mischfarbe(iris, "#0d0608", .45); g.fillRect(-.2, .012, .4, .3); g.restore(); } // obere Hälfte im Schatten des Lids
        g.beginPath(); g.ellipse(0, -.008, .083, F.h * .86, 0, 0, 7); g.lineWidth = .015; g.strokeStyle = mischfarbe(aug, "#0a0506", .82); g.stroke();
        if (rune) { const hell = mischfarbe(aug, "#ffffff", .65); g.beginPath(); g.ellipse(0, -.005, .075, F.h * .6, 0, 0, 7); g.lineWidth = .02; g.strokeStyle = hell; g.stroke(); g.beginPath(); g.ellipse(0, -.005, .045, F.h * .3, 0, 0, 7); g.fillStyle = "#0a0612"; g.fill(); fuell([[0, .1], [.02, .018], [.07, 0], [.02, -.018], [0, -.1], [-.02, -.018], [-.07, 0], [-.02, .018]], hell); } // Rune statt Pupille
        else { g.beginPath(); g.ellipse(0, -.005, z.schlitz ? .018 : glut ? .026 : .032, F.h * (z.schlitz ? .8 : .34), 0, 0, 7); g.fillStyle = "#0a0612"; g.fill(); }
        }
        g.translate(0, -.05); strich([F.o[0], F.o[1]], .05, "#5a302a55"); g.restore(); // Lidschatten auf dem Augapfel
        g.beginPath(); g.ellipse(-.034 * s, .03, .017, .02, 0, 0, 7); g.fillStyle = "#fff"; if (!z.leer) g.fill();
        if (glut) { strich([[.2, .06], [.36, .12, .6, .1]], .035, aug + "cc"); strich([[.2, .06], [.36, .12, .58, .1]], .012, "#ffffff"); } // Lichtspur aus dem Augenwinkel
        strich([F.o[0], F.o[1]], .024, dunkel); fuell([[-.02, F.o[1][3] * .86], [.12, F.o[1][3] + .015, .255, F.o[1][5] - .004], [.16, F.o[1][3] - .02, -.02, F.o[1][3] * .62]], dunkel); // Oberlid, nach außen kräftiger
        strich([[.17, -.05], [.11, -.112, -.02, -.12]], .008, mischfarbe(dunkel, haut, .25)); strich([[-.13, F.o[1][3] + .03], [.03, F.o[1][3] + .062, .2, F.o[1][3] + .012]], .008, mischfarbe(schatten, "#3a1420", .35)); // Unterlid und Lidfalte
        if (!W) strich([[-.12, -.155], [0, -.175, .1, -.158]], .006, schatten);
        if (W) { const x = F.o[1][4], y = F.o[1][5]; fuell([[x - .1, y + .045], [x + .02, y + .03, x + .1, y + .075], [x + .03, y - .005, x - .03, y - .012]], dunkel); fuell([[x - .16, y + .062], [x - .06, y + .08, x + .02, y + .125], [x - .04, y + .04, x - .09, y + .035]], dunkel); strich([[x - .05, y - .06], [x, y - .06, x + .045, y - .03]], .011, dunkel); } // Wimpern
      }
      if (W) { g.translate(0, .1); g.scale(.96, .62); } // Brauen schmaler
      fuell(F.braue, mischfarbe(haar, "#120c14", .5)); g.restore();
    }
    if (a.wesen && maleWesenOben(a.miene === 2 ? { ...z, schmerz: 1 } : z, werkzeug, zu)) { g.restore(); continue; }
    const zug = mischfarbe(haut, "#2a0f10", .72); fuell([[.0, -.2], [.035, -.3], [.1, -.4], [.055, -.435], [-.02, -.42], [.02, -.37]], hautschatten); strich([[.035, -.27], [.06, -.35, .085, -.392]], .007, zug); strich([[-.035, -.428], [.005, -.44, .035, -.426]], .009, zug); // Nase mit harter Schattenseite
    if (W) { g.translate(0, -.012); g.scale(.8, 1); }
    if (W && !a.miene) { const lippe = mischfarbe(haut, "#a8283c", .5); fuell([[-.13, -.637], [-.05, -.598, .005, -.614], [.06, -.596, .15, -.62], [0, -.655, -.13, -.637]], lippe); fuell([[-.11, -.645], [0, -.66, .13, -.632], [.08, -.7, .01, -.703], [-.07, -.7, -.11, -.645]], mischfarbe(lippe, "#ffffff", .1)); }
    if (a.miene) { // Kampfschrei mit offenem Mund oder zusammengebissene Zähne
      const auf = a.miene === 1, form = auf ? [[-.17, -.575], [0, -.55, .19, -.565], [.2, -.7, .08, -.79], [0, -.815, -.09, -.785], [-.2, -.69, -.17, -.575]] : [[-.18, -.63], [0, -.545, .2, -.615], [.22, -.67, .18, -.72], [0, -.67, -.16, -.735], [-.2, -.69, -.18, -.63]]; fuell(form, auf ? "#4a1016" : "#f6efe6");
      if (auf) { fuell([[-.145, -.583], [0, -.56, .165, -.573], [.15, -.615, .13, -.62], [0, -.605, -.12, -.625], [-.14, -.61, -.145, -.583]], "#f6efe6"); fuell([[-.07, -.765], [0, -.7, .075, -.765], [0, -.81, -.07, -.765]], "#b04a4a"); } else { strich([[-.17, -.685], [.01, -.61, .19, -.668]], .009, zug); for (const x of [-.09, -.02, .05, .12]) strich([[x, -.59], [x, -.695]], .006, zug); }
      strich(form, .013, zug); for (const s of [-1, 1]) strich([[s * .2 + .01, -.44], [s * .29, -.53, s * .27, -.64]], .009, hautschatten); g.restore(); continue; }
    strich([[[-.17, -.635], [.0, -.665, .19, -.6]], [[-.15, -.64], [0, -.626, .15, -.646]], [[-.16, -.632], [.02, -.655, .18, -.612]]][blick], .011, zug); if (blick !== 1) strich([[.19, blick ? -.612 : -.6], [.2, -.6, .198, -.583]], .008, zug); strich([[-.06, -.735], [0, -.745, .07, -.735]], .01, hautschatten); // Mund
    g.restore();
  }
  // Oberkörper: x von -1.5 bis 1.5, y von 4.2 bis 8.4
  const o = outfitNr(a), farbe = [STOFF[a.farbe || 0], "#f5f6fa", STOFF[a.farbe || 0], "#262b3d", "#1d2130", "#262b3d", STOFF[a.farbe || 0], STOFF[a.farbe || 0], mischfarbe(STOFF[a.farbe || 0], "#0a0612", .55)][o], naht = mischfarbe(farbe, "#0a0612", .45);
  for (const hinten of [0, 1]) {
    g.save(); g.beginPath(); g.rect(hinten * 1024, 1024, 1024, 1024); g.clip(); g.setTransform(1024 / 3, 0, 0, -1024 / 4.2, hinten * 1024 + 512, 1024 + 8.4 * 1024 / 4.2);
    if (o === 5) maleWesenStoff(z, werkzeug, hinten);
    else if (hinten) { if (o) strich([[0, 4.2], [0, o === 1 ? 4.2 : 5.2]], .025, naht); }
    else if (o === 0) { strich([[-.55, 5.25], [-.68, 5.7], [-.42, 6.1], [.42, 6.1], [.68, 5.7], [.55, 5.25]], .03, naht); }
    else if (o === 6) { // offener Mantel über dunklem Hemd, Gürtel
      fuell([[-.46, 8.4], [.46, 8.4], [.2, 4.2], [-.2, 4.2]], "#1b1d27"); for (const s of [-1, 1]) strich([[s * .46, 8.4], [s * .84, 7.9], [s * .66, 7.2], [s * .3, 6.3], [s * .2, 4.2]], .035, naht);
      fuell([[-1.5, 5.08], [1.5, 5.08], [1.5, 4.82], [-1.5, 4.82]], "#2a2027"); fuell([[-.13, 5.12], [.13, 5.12], [.13, 4.78], [-.13, 4.78]], "#d9b23a"); }
    else if (o === 7) { // Weste mit gekreuzten Riemen
      fuell([[-.34, 8.4], [.34, 8.4], [.06, 6.5], [-.06, 6.5]], "#1b1d27"); for (const s of [-1, 1]) strich([[s * .34, 8.4], [s * .06, 6.5], [s * .06, 4.2]], .03, naht);
      strich([[-.95, 7.9], [.85, 4.9]], .13, "#3a2a22"); strich([[.95, 7.9], [-.85, 4.9]], .13, "#3a2a22"); g.beginPath(); g.ellipse(0, 6.4, .13, .13, 0, 0, 7); g.fillStyle = "#d9b23a"; g.fill(); }
    else if (o === 8) { // dunkler Rock mit Goldborten, weißem Halstuch und rotem Stein
      const gold = "#d9b23a"; fuell([[-.2, 8.35], [.2, 8.35], [.1, 7.4], [0, 7.2], [-.1, 7.4]], "#f5f6fa");
      for (const s of [-1, 1]) { strich([[s * .22, 8.4], [s * .14, 7.3], [s * .14, 4.2]], .05, gold); strich([[s * .55, 7.75], [s * 1.1, 7.35]], .03, gold); }
      strich([[-1.5, 4.5], [1.5, 4.5]], .06, gold); g.beginPath(); g.ellipse(0, 7.05, .09, .11, 0, 0, 7); g.fillStyle = "#c8202f"; g.fill(); g.lineWidth = .02; g.strokeStyle = gold; g.stroke(); }
    else if (o === 1 && W) { // Bluse mit Schleife und Mieder
      strich([[0, 8.2], [0, 4.2]], .02, "#b9c0d4"); for (const s of [-1, 1]) for (const x of [.24, .42]) strich([[s * x, 7.5], [s * x * .8, 6]], .012, "#ccd2e0");
      fuell([[-1.5, 6.3], [-.3, 6.3], [0, 6.12], [.3, 6.3], [1.5, 6.3], [1.5, 4.2], [-1.5, 4.2]], "#23222d"); for (const s of [-1, 1]) strich([[s * .34, 6.28], [s * .28, 5.2]], .02, "#4a4a5c"); for (const y of [6, 5.75, 5.5]) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * .12, y, .03, .03, 0, 0, 7); g.fillStyle = "#d9b23a"; g.fill(); }
      for (const s of [-1, 1]) { fuell([[0, 7.72], [s * .2, 7.95, s * .4, 7.86], [s * .34, 7.7, s * .4, 7.52], [s * .2, 7.52, 0, 7.72]], "#17141c"); fuell([[s * .02, 7.7], [s * .2, 7.05], [s * .07, 7.12], [0, 7.6]], "#17141c"); } g.beginPath(); g.ellipse(0, 7.71, .07, .08, 0, 0, 7); g.fillStyle = "#3a3546"; g.fill(); }
    else if (o === 1) { strich([[0, 8.2], [0, 4.2]], .025, "#b9c0d4"); for (let y = 7.5; y > 5; y -= .55) { g.beginPath(); g.ellipse(.07, y, .035, .035, 0, 0, 7); g.fillStyle = "#8b93aa"; g.fill(); } strich([[.36, 7], [.36, 6.65], [.55, 6.55], [.74, 6.65], [.74, 7], [.36, 7]], .02, "#b9c0d4"); }
    else {
      fuell([[-.42, 8.4], [.42, 8.4], [.04, 6], [-.04, 6]], "#ffffff"); strich([[0, 8.2], [0, 6]], .018, "#c3c9da");
      if (o > 2) { const k = o === 3 ? "#c23b3b" : "#e3ad1d"; fuell([[-.12, 7.98], [.12, 7.98], [.07, 7.75], [-.07, 7.75]], k); fuell([[-.07, 7.75], [.07, 7.75], [.15, 6.35], [0, 6.05], [-.15, 6.35]], k); strich([[-.07, 7.75], [.07, 7.75]], .02, mischfarbe(k, "#000000", .4)); }
      for (const s of [-1, 1]) { fuell([[s * .42, 8.4], [s * .78, 7.95], [s * .72, 7.5], [s * .56, 7.46], [s * .6, 7.3], [s * .03, 6]], mischfarbe(farbe, "#ffffff", .1)); strich([[s * .42, 8.4], [s * .78, 7.95], [s * .72, 7.5], [s * .56, 7.46], [s * .6, 7.3], [s * .03, 6], [s * .42, 8.2]], .025, naht); strich([[s * .4, 5.3], [s * .8, 5.36]], .05, naht); }
      strich([[0, 6], [.05, 5.2], [.2, 4.2]], .03, naht); for (const y of [5.85, 5.4]) { g.beginPath(); g.ellipse(.1, y, .05, .05, 0, 0, 7); g.fillStyle = naht; g.fill(); }
      if (o === 3) fuell([[.55, 6.95], [.6, 7.12], [.7, 7], [.78, 7.1], [.84, 6.93]], "#ffffff");
    }
    g.restore();
  }
  return c;
}

/* ---------- 4. Darstellung: eine gemeinsame WebGL-Fläche, deren Bild auf normale Zeichenflächen kopiert wird ---------- */
const buehne3d = (() => {
  let gl, P, flaeche3d, kaputt = false; const lager = new Map(), lebend = new Set(); let laeuft = false;
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec2 art;
  uniform vec4 cam; uniform vec2 dreh; uniform float seiten, linie, zeit; uniform vec4 arme, beine, rumpf; uniform vec2 fuss, tiefe; uniform float kipp; out vec3 vn, vr, vp, vc; flat out float va;
  void dreh_x(inout vec3 q, inout vec3 e, vec2 m, float w){ float c=cos(w), s=sin(w); vec2 v=q.yz-m; q.yz=m+vec2(v.x*c+v.y*s,v.y*c-v.x*s); e.yz=vec2(e.y*c+e.z*s,e.z*c-e.y*s); }
  void main(){ vec3 q=p, e=n; float s=art.y, bo=floor(art.x/10.+.01); if(s<-.5){ float k=zeit*.6; mat2 o=mat2(cos(k),-sin(k),sin(k),cos(k)); q.xz=o*q.xz; e.xz=o*e.xz; q.y+=sin(zeit*1.3+p.y*3.)*.08; s=0.; } q.y+=sin(zeit*1.9)*.035*smoothstep(4.5,7.8,p.y); q.xz+=vec2(sin(zeit*1.5+p.y*.9),cos(zeit*1.2+p.y))*s*.07; q.z-=s*rumpf.z; q+=e*linie;
    bool rock=bo>5.5, links=bo<1.5||bo>4.5, bein=bo>2.5&&bo<4.5; if(rock){ dreh_x(q,e,vec2(5.,-.05),mix(beine.x,beine.y,smoothstep(-.35,.35,p.x))*.86*smoothstep(5.25,4.5,p.y)); bo=0.; }
    if(bein){ bool li=bo<3.5; float h=li?beine.x:beine.y, k=li?beine.z:beine.w, y0=q.y; dreh_x(q,e,vec2(.5,-.05),(li?fuss.x:fuss.y)*smoothstep(.8,.45,y0)); dreh_x(q,e,vec2(2.75,.08),k*smoothstep(3.15,2.35,y0)); dreh_x(q,e,vec2(4.9,0.),h); }
    else if(bo>.5){ float w=links?arme.x:arme.y, k=links?arme.z:arme.w; dreh_x(q,e,vec2(6.,-.16),k*(bo>4.5?1.:smoothstep(6.35,5.65,q.y))); dreh_x(q,e,vec2(7.45,-.04),w); }
    if(!bein){ float g=bo>.5?1.:smoothstep(4.4,7.,p.y), c=cos(rumpf.y*g), s=sin(rumpf.y*g); mat2 d=mat2(c,-s,s,c); q.xz=d*q.xz; e.xz=d*e.xz; dreh_x(q,e,vec2(4.7,0.),-rumpf.x*g); }
    mat2 r=mat2(dreh.x,-dreh.y,dreh.y,dreh.x); q.xz=r*q.xz; vec3 m=e; m.xz=r*m.xz; vn=n; vr=m; vp=p; vc=c; va=art.x-floor(art.x/10.+.01)*10.;
    q.y-=cam.y; q.yz=vec2(q.y*cos(kipp)+q.z*sin(kipp),q.z*cos(kipp)-q.y*sin(kipp)); float w=cam.z-q.z; gl_Position=vec4((q.x-cam.x)*cam.w/seiten,q.y*cam.w,w*tiefe.x+tiefe.y,w); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vn, vr, vp, vc; flat in float va; uniform sampler2D tex; uniform float linie, lid, zeit; out vec4 f;
  void main(){ if(va>3.5){ if(linie>0.){ f=vec4(vc*.55,1.); return; } float k=dot(normalize(vr),normalize(vec3(-.4,.5,.8))); f=vec4(min(vc*(1.+.1*sin(zeit*3.+vp.y*2.))+smoothstep(.75,.8,k)*.3,1.)*mix(.86,1.,step(0.,k)),1.); return; } if(linie>0.){ f=vec4(vc*.17+vec3(.025,.012,.018),1.); return; }
    vec3 n=normalize(vr), l=normalize(vec3(-.5,.62,.75)), c=vc; float d=dot(n,l);
    if(va>.5&&va<1.5&&vp.z>.1){ vec4 t=texture(tex,vec2((vp.x/${GROSS}+1.)*.25+lid*.5,(1.-((vp.y-${KINN.toFixed(1)})/${GROSS}-${(KOPF - KINN).toFixed(1)}))*.25)); c=mix(c,t.rgb,t.a); }
    if(va>1.5&&va<2.5){ float h=vn.z<0.?1.:0.; vec4 t=texture(tex,vec2(clamp((vp.x+1.5)/3.,.002,.998)*.5+h*.5,.5+clamp((8.4-vp.y)/4.2,.002,.998)*.5)); c=mix(c,t.rgb,t.a); }
    float warm=smoothstep(.04,.2,c.r-c.b)*smoothstep(.28,.5,c.r), falte=0.;
    if((va<.5||(va>1.5&&va<2.5))&&vp.y<8.05&&warm<.5){ float q=vp.y*1.5+abs(vp.x)*.95+sin(vp.y*1.9+vp.x*3.7)*.42+sin(vp.y*5.3-vp.x*2.)*.1, k=abs(fract(q)-.5)*2.; falte=smoothstep(.62,1.,k); d-=falte*.34*smoothstep(.2,.7,abs(sin(vp.x*2.3+vp.y*1.1))); }
    float hell=smoothstep(.0,.028,d-(va>.5&&va<1.5?.08:.14)), tief=smoothstep(-.44,-.41,d);
    vec3 s=c*mix(vec3(.58,.54,.62),vec3(.80,.64,.58),warm); s=mix(s*mix(.74,.9,warm),s,tief); vec3 o=mix(s,c,hell);
    if(va>2.5) o=mix(o,min(vec3(1.),c*1.13+.025),smoothstep(.80,.815,d+.05*sin(atan(vp.x,vp.z)*31.)));
    float rand=smoothstep(.70,.74,1.-max(n.z,0.))*smoothstep(.35,.6,n.x); o+=rand*.13*(.3+c); o=mix(vec3(dot(o,vec3(.3,.59,.11))),o,.93)*vec3(1.025,1.,.96); f=vec4(min(o,1.),1.); }`;
  function start() {
    flaeche3d = document.createElement("canvas"); gl = flaeche3d.getContext("webgl2", { antialias: true, alpha: true, preserveDrawingBuffer: true }); if (!gl) { kaputt = true; return; }
    const bau = (art, q) => { const x = gl.createShader(art); gl.shaderSource(x, q); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    P = gl.createProgram(); gl.attachShader(P, bau(gl.VERTEX_SHADER, VS)); gl.attachShader(P, bau(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    P.u = Object.fromEntries(["cam", "dreh", "seiten", "linie", "zeit", "lid", "arme", "beine", "rumpf", "fuss", "tiefe", "kipp"].map((k) => [k, gl.getUniformLocation(P, k)])); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    flaeche3d.addEventListener("webglcontextlost", () => { lager.clear(); gl = null; });
  }
  const leer = document.createElement("canvas"); leer.width = leer.height = 2; const klein = document.createElement("canvas");
  function figur(a) {
    const key = JSON.stringify([a.haut, a.frisur, a.haar, a.augen || 0, a.blick || 0, a.outfit, a.farbe || 0, a.extra, a.items || 0, a.nur || 0, a.wesen || 0, a.stein ?? -1, a.spitzen || 0, a.augenart || 0, a.zeichen || 0, a.kampf || 0, a.miene || 0, a.frau || 0]); if (lager.has(key)) return lager.get(key);
    if (lager.size > 14) { const [k, x] = lager.entries().next().value; gl.deleteVertexArray(x.vao); x.puffer.forEach((b) => gl.deleteBuffer(b)); gl.deleteTexture(x.tex); lager.delete(k); }
    const m = a.nur ? baueEinzeln(a.nur, a.frau) : baueFigur(a), vao = gl.createVertexArray(), puffer = [gl.createBuffer(), gl.createBuffer()], tex = gl.createTexture(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, puffer[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, puffer[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.STATIC_DRAW);
    [[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([n, ab], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, ab); });
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a.nur ? (gegenstand(a.nur).kleid ? maleTextur(puppe(gegenstand(a.nur), a.frau)) : leer) : maleTextur(a)); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const x = { vao, puffer, tex, n: m.i.length, hoehe: m.hoehe, mitte: m.mitte || 0 }; lager.set(key, x); return x;
  }
  function male(ziel, a, { ganz, rahmen = 0, dreh = 0, zeit = 0, lid = 0, pose = [0, 0, 0, 0], kam, auraTeil = 1 }) {
    if (!gl && !kaputt) start(); const g = ziel.getContext("2d"), w = ziel.width, h = ziel.height;
    if (kaputt) { g.font = "28px sans-serif"; g.fillStyle = "#888"; g.textAlign = "center"; g.fillText(T("3D nicht verfügbar", "3D not available"), w / 2, h / 2); return; }
    const x = figur(a); if (flaeche3d.width !== w || flaeche3d.height !== h) { flaeche3d.width = w; flaeche3d.height = h; }
    gl.useProgram(P); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(x.vao); gl.bindTexture(gl.TEXTURE_2D, x.tex);
    const ab = 24, gross = a.wesen || (a.items && (a.items.kopf || (ganz && a.items.ruecken))), hoehe = x.hoehe || rahmen || (ganz ? (gross ? 13.6 : 12.1) : gross ? 6 : 4.7); gl.uniform4f(P.u.cam, 0, x.hoehe ? x.mitte : rahmen ? rahmen / 2 - .45 : ganz ? (gross ? 6.35 : 5.65) : gross ? 9.75 : 9.2, ab, 2 * ab / hoehe); gl.uniform2f(P.u.dreh, Math.cos(dreh), Math.sin(dreh)); gl.uniform1f(P.u.seiten, w / h); gl.uniform1f(P.u.zeit, zeit); gl.uniform1f(P.u.lid, lid); const q = Array.isArray(pose) ? { a1: pose[0], a2: pose[1], neig: pose[2], h1: pose[3], h2: -pose[3] } : pose; gl.uniform4f(P.u.arme, q.a1 || 0, q.a2 || 0, q.e1 || 0, q.e2 || 0); gl.uniform4f(P.u.beine, q.h1 || 0, q.h2 || 0, q.k1 || 0, q.k2 || 0); gl.uniform4f(P.u.rumpf, q.neig || 0, q.tw || 0, q.zug || 0, 0); gl.uniform2f(P.u.fuss, q.f1 || 0, q.f2 || 0);
    // kam: freie Kamera für den Kampffilm { x, y: Blickmitte, hoehe: sichtbare Höhe, ab: Abstand (klein = starke Perspektive), kipp: > 0 von unten }
    const nahe = kam ? .8 : 10, fern = kam ? kam.ab + 16 : 40; gl.uniform2f(P.u.tiefe, (fern + nahe) / (fern - nahe), -2 * fern * nahe / (fern - nahe)); gl.uniform1f(P.u.kipp, kam ? kam.kipp || 0 : 0); if (kam) gl.uniform4f(P.u.cam, kam.x, kam.y, kam.ab, 2 * kam.ab / kam.hoehe);
    gl.cullFace(gl.FRONT); gl.uniform1f(P.u.linie, kam ? .005 + Math.min(12, kam.hoehe) * .0017 : x.hoehe ? x.hoehe * .0032 : ganz ? .021 : .0145); gl.drawElements(gl.TRIANGLES, x.n, gl.UNSIGNED_INT, 0);
    gl.cullFace(gl.BACK); gl.uniform1f(P.u.linie, 0); gl.drawElements(gl.TRIANGLES, x.n, gl.UNSIGNED_INT, 0);
    g.clearRect(0, 0, w, h);
    // Aura des Smaragds: weicher Schein entlang der Umrisse, der langsam pulsiert
    const st = !a.nur && a.stein != null && STEINE[a.stein];
    if (st && auraTeil > 1) { // im Film kleiner gerechnet, sonst wären große Nahaufnahmen zu langsam
      const kw = Math.round(w / auraTeil), kh = Math.round(h / auraTeil); if (klein.width !== kw || klein.height !== kh) { klein.width = kw; klein.height = kh; } const q2 = klein.getContext("2d"); q2.clearRect(0, 0, kw, kh); maleAura(q2, flaeche3d, kw, kh, st, zeit); g.imageSmoothingQuality = "medium"; g.drawImage(klein, 0, 0, w, h);
    } else if (st) maleAura(g, flaeche3d, w, h, st, zeit);
    g.drawImage(flaeche3d, 0, 0);
    if (st) { g.save(); g.globalCompositeOperation = "source-atop"; g.globalAlpha = .12; g.fillStyle = st.aura; g.fillRect(0, 0, w, h); g.restore(); } // Licht der Aura auf der Figur
  }
  function schritt(ms) {
    for (const b of lebend) { if (b.el.isConnected) { b.da = true; b.bild(ms / 1000); } else if (b.da || ms - (b.seit ??= ms) > 3000) lebend.delete(b); }
    if (lebend.size) requestAnimationFrame(schritt); else laeuft = false;
  }
  // Zugang für die Lichtbühne des Kampffilms, die dieselben Figuren in einem eigenen Raum zeichnet
  const innen = () => { if (!gl && !kaputt) start(); return kaputt ? null : { gl, figur, flaeche: flaeche3d, VS, FS }; };
  return { male, innen, waerme(a) { if (!gl && !kaputt) start(); if (!kaputt) figur(a); }, belebe(b) { lebend.add(b); if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); } } };
})();

// Aura eines Smaragds: lodernde Hülle, spitze Flammenzungen entlang der Umrisse und aufsteigende Funken.
// Rechnet in verkleinerten Puffern, damit sie auch in jedem Bild einer Animation billig bleibt.
const auraPuffer = {}, auraIds = new WeakMap(); let auraNr = 0;
const ziel_id = (c) => { if (!auraIds.has(c)) auraIds.set(c, ++auraNr); return auraIds.get(c); };
function maleAura(g, quelle, w, h, st, zeit) {
  const P = auraPuffer, lw = Math.ceil(w / 4), lh = Math.ceil(h / 4), kw = Math.ceil(w / 8), kh = Math.ceil(h / 8);
  const puffer = (n, a, b, opt) => { let c = P[n]; if (!c) { c = P[n] = document.createElement("canvas"); c.ctx = c.getContext("2d", opt); } if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } else c.ctx.clearRect(0, 0, a, b); return c; };
  const M = puffer("m", lw, lh), F = puffer("f", lw, lh), K = puffer("k", kw, kh, { willReadFrequently: true }), m = M.ctx, f = F.ctx, k = K.ctx;
  const b = Math.min(w, h * .7), heiss = mischfarbe(st.aura, "#ffffff", .6), farbe = (c, a) => c + Math.round(a * 255).toString(16).padStart(2, "0");
  const faerbe = (c) => { m.globalCompositeOperation = "source-in"; m.fillStyle = c; m.fillRect(0, 0, lw, lh); m.globalCompositeOperation = "source-over"; };
  m.drawImage(quelle, 0, 0, lw, lh); faerbe(st.aura);
  // Lodernde Hülle: die Silhouette mehrfach, von den Füßen aus nach oben gezogen und in Streifen verweht
  const streifen = 16, bh = lh / streifen;
  for (let i = 0; i < 7; i++) {
    const sc = 1 + i * .07, hub = i * lh * .045; f.globalAlpha = .7 * (1 - i / 7);
    for (let j = 0; j < streifen; j++) { const y = j * bh, dx = Math.sin(zeit * 7 + j * 1.1 + i * 1.9) * lw * .011 * (i + 1); f.drawImage(M, 0, y, lw, bh + 1, lw / 2 - lw * sc / 2 + dx, (y - lh) * sc + lh - hub, lw * sc, (bh + 1) * sc); }
  }
  g.save();
  // Dunkler Rauch hinter allem, damit die Flammen bedrohlich wirken
  g.filter = `brightness(.3) saturate(1.6) blur(${(b * .035).toFixed(1)}px)`; g.globalAlpha = .75; g.drawImage(F, -w * .06, -h * .07, w * 1.12, h * 1.07);
  g.globalAlpha = 1; g.globalCompositeOperation = "lighter";
  g.filter = `blur(${(b * .016).toFixed(1)}px)`; g.drawImage(F, 0, 0, w, h); g.filter = "none";
  g.globalAlpha = .55; g.drawImage(F, 0, 0, w, h); // die vergrößerte Hülle ist schon weich genug
  faerbe(heiss); g.globalAlpha = .85; g.drawImage(M, -w * .012, -h * .012, w * 1.024, h * 1.012); // heißer Rand dicht am Körper
  g.globalAlpha = 1;
  // Umriss in grober Auflösung: linker und rechter Rand je Zeile
  // Auslesen kostet viel, deshalb nur etwa sechsmal pro Sekunde neu (der Umriss ändert sich kaum)
  const schluessel = kw + "x" + kh + ":" + ziel_id(g.canvas);
  if (P.schluessel !== schluessel || Math.abs(zeit - P.randZeit) > .16) {
    k.drawImage(quelle, 0, 0, kw, kh); const d = k.getImageData(0, 0, kw, kh).data; P.rand = [];
    for (let y = 0; y < kh; y += 2) { let l = -1, r = -1; for (let x = 0; x < kw; x++) if (d[(y * kw + x) * 4 + 3] > 60) { if (l < 0) l = x; r = x; } if (l >= 0) P.rand.push([l, y, -1], [r, y, 1]); }
    P.schluessel = schluessel; P.randZeit = zeit;
  }
  const rand = P.rand;
  if (rand.length) {
    const sx = w / kw, sy = h / kh;
    // Flammenzungen: zackig, nach oben und außen, jede lebt kurz und steigt dabei auf
    for (let i = 0; i < 44; i++) {
      const q = rand[Math.floor((i * .618034) % 1 * rand.length)], s = q[2], ph = (zeit * 1.5 + i * .377) % 1, oben = 1 - q[1] / kh, lang = b * (.1 + .16 * ((i * .73) % 1) + .14 * oben) * Math.sin(ph * Math.PI), breit = b * (.024 + .02 * ((i * .41) % 1));
      if (lang < 2) continue;
      const x = (q[0] + .5 + s * .5) * sx, y = (q[1] + .5) * sy - ph * lang * .6, dx = s * (.12 + .32 * ((i * .29) % 1) + .25 * (1 - oben)), n = Math.hypot(dx, 1), ux = dx / n, uy = -1 / n, px = -uy, py = ux, wedel = Math.sin(zeit * 9 + i) * breit * .8;
      const pkt = (t, seite) => [x + ux * lang * t + px * breit * seite * (1 - t) + wedel * t * t, y + uy * lang * t + py * breit * seite * (1 - t)];
      g.beginPath(); g.moveTo(...pkt(0, -1)); g.lineTo(...pkt(.35, -.2)); g.lineTo(...pkt(.5, -.9)); g.lineTo(...pkt(.72, -.1)); g.lineTo(...pkt(1, 0)); g.lineTo(...pkt(.6, .5)); g.lineTo(...pkt(.42, 1.1)); g.lineTo(...pkt(.2, .4)); g.lineTo(...pkt(0, 1)); g.closePath();
      const v = g.createLinearGradient(x, y, ...pkt(1, 0)); v.addColorStop(0, farbe(heiss, .95)); v.addColorStop(.35, farbe(st.aura, .85)); v.addColorStop(1, farbe(st.aura, 0)); g.fillStyle = v; g.fill();
    }
    // Funken, die vom Körper aufsteigen
    g.fillStyle = heiss;
    for (let i = 0; i < 26; i++) { const q = rand[Math.floor((i * .381966 + .1) % 1 * rand.length)], p = (zeit * .6 + i * .137) % 1; g.globalAlpha = (1 - p) * .95; g.beginPath(); g.arc((q[0] + .5) * sx + q[2] * b * .03 + Math.sin(i * 5 + zeit * 4) * b * .025, (q[1] + .5) * sy - p * h * .32, b * .0065 * (1 - p * .6) + .8, 0, 7); g.fill(); }
  }
  // Zu den Bildrändern weich ausblenden, damit nirgends eine gerade Kante entsteht
  g.globalAlpha = 1; g.globalCompositeOperation = "destination-in";
  for (const [x1, y1] of [[w, 0], [0, h]]) { const v = g.createLinearGradient(0, 0, x1, y1); v.addColorStop(0, "#0000"); v.addColorStop(.12, "#000f"); v.addColorStop(x1 ? .88 : 1, "#000f"); v.addColorStop(1, x1 ? "#0000" : "#000f"); g.fillStyle = v; g.fillRect(0, 0, w, h); }
  g.restore();
}

// ganz: ganze Figur statt Porträt, lebendig: atmet und blinzelt, drehbar: mit Maus, Finger oder Pfeiltasten
let profilDrehung = -.35;
function avatarBild(a, name, { ganz = false, rahmen = 0, pose, lebendig = false, drehbar = false, dreh = -.35, breite = ganz ? 720 : 400 } = {}) {
  const el = h("canvas.avatar", { width: breite, height: Math.round(breite * (ganz ? 13 / 9 : 1.1)), role: "img", "aria-label": T("3D-Avatar von ", "3D avatar of ") + name + (drehbar ? T(", mit den Pfeiltasten drehbar", ", rotate with the arrow keys") : ""), tabindex: drehbar ? 0 : null });
  const winkel = () => (drehbar ? profilDrehung : dreh), ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bild = (t) => buehne3d.male(el, a, { ganz, rahmen, pose, dreh: winkel(), zeit: t, lid: t % 4.3 > 4.16 ? 1 : 0 });
  bild(0);
  if (lebendig && !ruhig) buehne3d.belebe({ el, bild });
  if (drehbar) {
    let x = null; const drehe = (d) => { profilDrehung += d; if (ruhig) bild(0); };
    el.addEventListener("pointerdown", (e) => { x = e.clientX; el.setPointerCapture(e.pointerId); });
    el.addEventListener("pointermove", (e) => { if (x === null) return; drehe((e.clientX - x) * .012); x = e.clientX; });
    for (const k of ["pointerup", "pointercancel"]) el.addEventListener(k, () => { x = null; });
    el.addEventListener("keydown", (e) => { const d = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (d) { e.preventDefault(); drehe(d); } });
  }
  return el;
}

// Gegenstand allein, für Inventar und Beute
function gegenstandBild(id, { breite = 180, lebendig = false } = {}) {
  const el = h("canvas.gegenstandbild", { width: breite, height: breite, "aria-hidden": "true" }), ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches, a = { nur: id, frau: profil().frau };
  const bild = (t) => buehne3d.male(el, a, { dreh: lebendig && !ruhig ? t * .9 - .4 : -.45, zeit: t }); bild(0);
  if (lebendig && !ruhig) buehne3d.belebe({ el, bild }); return el;
}
