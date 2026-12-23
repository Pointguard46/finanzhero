"use strict";
/* Kampfbühne: Hintergrund, beide Figuren, Angriffe und Lebensbalken.
   Alles ist eine Funktion der Kampfzeit t (Millisekunden). Wer eine Disziplin gewinnt, greift an, der andere nimmt Schaden. */
const VORLAUF = 900, RUNDENZEIT = 1900, FINALZEIT = 2600, TREFFER = 800;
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

// Haltung einer Figur zur Zeit u innerhalb eines Schlages. x: Weg zum Gegner (0 bis 1), arm: 0 hängt, 1.57 zeigt nach vorn, 3.1 zeigt nach oben
function haltung(rolle, u, r, t) {
  const s = { x: 0, y: 0, arm: 0, arm2: 0, neig: 0, schritt: 0, dreh: 0, blitz: 0, kipp: 0, tief: 0 }, T = TREFFER;
  if (!r) return s;
  if (rolle === "angriff") {
    const wurf = ANGRIFF[r.id].wurf, zurueck = weich(u, 1180, 1620);
    s.arm = 2.75 * weich(u, 120, 480) - 1.45 * weich(u, T - 110, T + 20) - 1.3 * weich(u, 1120, 1480); s.arm2 = -.5 * weich(u, 120, 480) + .5 * weich(u, 1120, 1480); s.dreh = .6 * (weich(u, 100, 450) - zurueck);
    s.neig = -.22 * weich(u, 120, 480) + .55 * weich(u, T - 120, T) - .33 * weich(u, 1120, 1480); s.x = (wurf ? .14 : 1) * (weich(u, 430, T - 30) - zurueck);
    s.schritt = wurf ? .4 * (weich(u, 500, T) - zurueck) : Math.sin(u / 62) * .6 * (weich(u, 420, 520) - weich(u, T - 90, T - 20)) + .5 * (weich(u, T - 90, T) - weich(u, 1150, 1250)) + Math.sin(u / 70) * .4 * weich(u, 1180, 1260) * (1 - weich(u, 1540, 1620));
    s.y = wurf ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 480) / (T - 480)))) * .12;
    if (r.finale) { const j = weich(u, 1650, 1950); s.arm += 2.95 * j; s.neig -= .08 * j; s.y += Math.abs(Math.sin(u / 170)) * .035 * j * (1 - weich(u, 2300, 2600)); }
  } else if (rolle === "opfer" && u > T) {
    const v = u - T, stoss = Math.exp(-v / 300) * weich(v, 0, 60); s.x = -.2 * stoss; s.neig = -.5 * stoss; s.arm = .9 * stoss; s.arm2 = 1.1 * stoss; s.schritt = -.4 * stoss; s.blitz = v < 70 ? 1 : v < 130 ? .2 : v < 190 ? .7 : Math.max(0, .35 - v / 1100);
    if (r.finale) { const k = weich(v, 130, 620); s.kipp = k; s.arm = Math.max(s.arm, 1.2 * k); s.arm2 = Math.max(s.arm2, .7 * k); s.y = Math.sin(Math.PI * Math.min(1, v / 560)) * .1; }
  } else if (rolle === "gleich") { const k = weich(u, 420, T) - weich(u, 1000, 1500); s.x = .46 * k; s.arm = 1.5 * k; s.dreh = .5 * k; s.neig = .25 * k - .3 * Math.exp(-Math.max(0, u - T) / 150) * (u > T ? 1 : 0); s.schritt = .4 * k; }
  return s;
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
    if (!ANGRIFF[r.id].wurf) for (const [c, d] of [["#160c16", 30], [f, 22], ["#ffffff", 9]]) { g.strokeStyle = c; g.lineWidth = d * weg; g.lineCap = "round"; g.beginPath(); g.ellipse(-s * 40, 20, 150, 130, 0, s > 0 ? -1.5 : Math.PI + 1.5, s > 0 ? -1.5 + 2.5 * k : Math.PI + 1.5 - 2.5 * k, s < 0); g.stroke(); }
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
  g.drawImage(bild, bild.width / 2 - 3 * e, bild.height - 0.45 * e - 12.4 * e, 6 * e, 6 * e, -gr / 2, -gr / 2, gr, gr); g.restore();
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
  const figuren = { a: { p: a, bild: bild[0], x: W * (schmal ? .24 : .25), s: 1, k: 1 }, b: { p: b, bild: bild[1], x: W * (schmal ? .75 : .75), s: -1, k: boss ? 1.2 : 1.08 } }, weg = figuren.b.x - figuren.a.x - U * (schmal ? 4.6 : 5.6);
  const beide = (z) => !!z.p.avatar.wesen?.offen && !z.p.avatar.items?.hand;
  function maleFigur(z, s, t) {
    const c = z.bild; buehne3d.male(c, z.p.avatar, { ganz: true, rahmen: RAHMEN, dreh: z.s * (.6 + s.dreh), zeit: t / 1000, lid: s.kipp > .5 || s.blitz > .1 || t / 1000 % 4.3 > 4.16 ? 1 : 0, pose: [s.arm, beide(z) ? Math.max(s.arm2, s.arm * .9) : s.arm2, s.neig, s.schritt] });
    if (s.blitz > 0) { const q = c.getContext("2d"); q.save(); q.globalCompositeOperation = "source-atop"; q.fillStyle = `rgba(255,${s.blitz > .9 ? 255 : 90},${s.blitz > .9 ? 255 : 80},${s.blitz * .85})`; q.fillRect(0, 0, c.width, c.height); q.restore(); }
    const x = z.x + z.s * s.x * weg + z.s * s.kipp * (schmal ? 215 : 150) * z.k, y = boden - s.y * H, g0 = RAHMEN * U * z.k; g.save(); g.globalAlpha = .38; g.fillStyle = "#05040c"; g.beginPath(); g.ellipse(x - z.s * s.kipp * 130, boden + 3, (72 + s.kipp * 90) * z.k * (1 - s.y * 1.5), 15 * z.k, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.translate(x, y - s.kipp * 26); g.rotate(-z.s * s.kipp * 1.5); g.drawImage(c, -g0 / 2, -g0 * (1 - .45 / RAHMEN), g0, g0); g.restore(); return { x, y: y - 6.6 * U * z.k };
  }
  function male(t, uhr = t) {
    const lauf = Math.min(t, ende), r = plan.find((q) => lauf >= q.ab && lauf < q.ab + dauer(q) + (q.finale ? 1 : 0)) || (t >= ende && d.sieger ? plan[plan.length - 1] : null);
    const roh = r ? lauf - r.ab : 0, cut = r?.finale ? roh : -1, u = r ? Math.min(Math.max(0, roh - (r.finale ? CUTIN : 0)), FINALZEIT) : 0, v = r ? u - TREFFER : -1;
    const ziel = r?.sieger ? (r.sieger === "a" ? "b" : "a") : null, zx0 = ziel ? figuren[ziel].x : W / 2, zy0 = ziel ? boden - 6.6 * U * figuren[ziel].k : H / 2;
    const rolle = (k) => (!r ? "" : !r.sieger ? "gleich" : r.sieger === k ? "angriff" : "opfer"), sa = haltung(rolle("a"), u, r), sb = haltung(rolle("b"), u, r);
    g.setTransform(dichte, 0, 0, dichte, 0, 0); g.save();
    if (v > 0 && v < 380 && r.sieger) { const q = (r.finale ? 22 : 11) * (1 - v / 380); g.translate(Math.sin(v * .16) * q, Math.cos(v * .21) * q * .6); }
    if (ziel) { // Kamera rückt beim Angriff heran und gibt beim Treffer einen kurzen Stoß
      const z = 1 + (r.finale ? .07 : .025) * weich(u, 300, TREFFER) * (1 - weich(v, 250, 900)) + (v >= 0 && v < 300 ? (r.finale ? .06 : .035) * (1 - weich(v, 0, 300)) : 0);
      if (z > 1.0005) { g.translate(zx0, zy0); g.scale(z, z); g.translate(-zx0, -zy0); } }
    const zorn = boss && plan.filter((q) => q.sieger && t >= trifft(q)).reduce((x, q) => q.leben.b, 1) <= .5 && !(d.sieger === "a" && t >= trifft(plan[plan.length - 1]));
    g.drawImage(hinten, -8, -8, W + 16, H + 16); if (szene.blitz && uhr % 5200 < 130) { g.fillStyle = "rgba(210,245,255,.3)"; g.fillRect(0, 0, W, H); } maleTeilchen(g, W, H, szene.teilchen, uhr / 1000);
    if (r?.sieger && u > 430 && v < 260) { // Geschwindigkeitslinien hinter dem Angriff
      const s = r.sieger === "a" ? 1 : -1, k = weich(u, 430, 620) * (1 - weich(v, 60, 260)); g.fillStyle = `rgba(6,5,16,${(r.finale ? .55 : .3) * k})`; g.fillRect(-20, -20, W + 40, H + 40); g.strokeStyle = "#ffffff"; g.globalAlpha = .4 * k; for (let i = 0; i < 20; i++) { const y = H * ((i * .618) % 1), x = ((i * .37 + s * u / 260) % 1 + 1) % 1 * W * 1.3 - 120; g.lineWidth = 1 + i % 3 * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90 + i * 29 % 130, y); g.stroke(); } g.globalAlpha = 1; }
    if (zorn) maleZorn(g, figuren.b.x, boden, U * figuren.b.k, uhr);
    const vorn = r?.sieger === "a" ? "a" : "b", orte = {}; for (const k of vorn === "a" ? ["b", "a"] : ["a", "b"]) orte[k] = maleFigur(figuren[k], k === "a" ? sa : sb, uhr);
    if (r) { const f = ANGRIFF[r.id].f;
      if (r.sieger) { const z = r.sieger === "a" ? "b" : "a", von = orte[r.sieger], s = figuren[r.sieger].s, zx = figuren[z].x - s * 10, zy = boden - 6.6 * U * figuren[z].k, q = (u - 640) / (TREFFER - 640), hx = von.x + s * 3 * U;
        if (u > 150 && u < 760) { const k = weich(u, 150, 600); g.save(); g.globalCompositeOperation = "screen"; const hy = von.y - 3.6 * U, l = g.createRadialGradient(von.x - s * U, hy, 0, von.x - s * U, hy, 80 * k + 4); l.addColorStop(0, "#ffffff"); l.addColorStop(.3, f); l.addColorStop(1, f + "00"); g.fillStyle = l; g.globalAlpha = 1 - weich(u, 660, 760); g.fillRect(von.x - 160, hy - 120, 320, 240); g.restore(); }
        if (r.id === "markt" && q > 0 && v < 180) kursblitz(g, hx, von.y, hx + (zx - hx) * Math.min(1, q), von.y + (zy - von.y) * Math.min(1, q), f, 1 - weich(v, 40, 180)); else if (ANGRIFF[r.id].wurf && q > 0 && q < 1) wurfding(g, r.id, hx + (zx - hx) * q, von.y + (zy - von.y) * q - Math.sin(q * Math.PI) * 50, q, f, U / 34 * (r.finale ? 1.5 : 1.1));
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
  // Hit-Stop: Beim Treffer steht das Bild kurz fast still (normal gut 0,1 s, beim finalen Schlag fast 0,3 s)
  const tempo = (x) => plan.some((q) => q.sieger && x >= trifft(q) && x < trifft(q) + (q.finale ? 28 : 12)) ? .1 : 1;
  let t = 0, zuletzt = null, gesagt = 0, getroffen = 0, fertig = false, warten = 0, geklungen = 0;
  // Klänge: Anlauf, Treffer, Spezialangriff, Boss-Stempel. Übersprungene Momente bleiben still.
  const klaenge = [...(boss ? [{ t: VORLAUF + 250, n: "stempel" }] : []), ...plan.flatMap((q, i) => !q.sieger ? [] : [
    ...(q.finale ? [{ t: q.ab + 60, n: "klinge" }] : []),
    { t: trifft(q) - 380, n: "hieb", o: { tempo: q.sieger === "a" ? 1.05 : .9 } },
    { t: trifft(q), n: q.finale ? "wucht" : "treffer", o: { tempo: q.finale ? .92 : .92 + (i % 3) * .08 } }])].sort((x, y) => x.t - y.t);
  const klinge = () => { while (geklungen < klaenge.length && t >= klaenge[geklungen].t) { const k = klaenge[geklungen++]; if (t - k.t < 250 && typeof TON !== "undefined") TON.spiele(k.n, k.o); } };
  const melde = () => { klinge(); while (gesagt < plan.length && t >= plan[gesagt].ab + (plan[gesagt].finale ? CUTIN - 150 : 0)) beiRunde(plan[gesagt++]); while (getroffen < plan.length && t >= trifft(plan[getroffen])) beiTreffer(plan[getroffen++]); if (!fertig && t >= ende) { fertig = true; beiEnde(); } };
  const schritt = (ms) => { if (!el.isConnected) { if (warten++ < 120) requestAnimationFrame(schritt); return; } warten = 999; if (zuletzt !== null) t += Math.min(300, ms - zuletzt) * tempo(t); zuletzt = ms; male(t, ms); melde(); requestAnimationFrame(schritt); };
  const start = () => { if (ruhig) { t = ende; male(t); melde(); } else { male(0); requestAnimationFrame(schritt); } };
  return { el, start, plan, ende, zeige: (x) => { t = x; male(x); melde(); }, ueberspringe: () => { if (t < ende) t = plan.length ? Math.max(t, trifft(plan[plan.length - 1]) + 500) : ende; melde(); } };
}
