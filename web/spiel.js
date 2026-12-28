"use strict";
/* Spiel: Skills, Level, Avatar, Training, Arena.
   Alle Werte werden aus dem Lernfortschritt berechnet (gelernt, gemeistert, tests).
   Es gibt keine eigenen Punktezähler, die sich durch Wiederholen aufblähen ließen. */

/* ---------- Regeln (ohne Oberfläche, später auch auf einem Server nutzbar) ---------- */
// Jede Lektion zählt für genau einen Skill
const SKILLS = [
  { id: "markt", name: T("Marktgespür", "Market sense"), text: T("Zinsen, Konjunktur und Verhalten der Märkte", "Interest rates, the economy and market behaviour"), lektionen: ["anlageklassen", "zinseszins", "inflation", "leitzins", "konjunktur", "effizienz", "zinskurve", "wechselkurse", "behavioral"], vertiefung: ["geldmarkt", "spotforward", "carry"] },
  { id: "bilanz", name: T("Bilanzblick", "Statement sense"), text: T("Abschlüsse lesen und hinterfragen", "Read and challenge financial statements"), lektionen: ["abschluss", "buchung", "abgrenzung", "umsatzrealisierung", "vorraete", "anlagevermoegen", "leasing", "konzern", "kapitalfluss", "dupont", "kennzahlen", "bilanzqualitaet"] },
  { id: "steuern", name: T("Steuerwissen", "Tax know-how"), text: T("Steuern auf Einkommen, Kapital und Firmen", "Taxes on income, capital and companies"), lektionen: ["einkommensteuer", "kapitalertrag", "unternehmenssteuer", "latentesteuern"] },
  { id: "bewertung", name: T("Bewertung", "Valuation"), text: T("Firmen, Projekte und Übernahmen bewerten", "Value companies, projects and takeovers"), lektionen: ["kapitalwert", "wacc", "kapitalstruktur", "ausschuettung", "umlaufvermoegen", "kgv", "multiples", "ddm", "dcf", "dcfpraxis", "mna", "lbo"] },
  { id: "portfolio", name: "Portfolio", text: T("Vermögen aufbauen, mischen und messen", "Build, mix and measure wealth"), lektionen: ["diversifikation", "renditemasse", "effizienzlinie", "capm", "faktoren", "alternativen", "anlagepolitik", "performance", "ethik"] },
  { id: "risiko", name: T("Risiko", "Risk"), text: T("Anleihen, Derivate und Verluste im Griff", "Bonds, derivatives and losses under control"), lektionen: ["statistik", "anleihen", "duration", "kreditrisiko", "futures", "optionen", "optionsstrategien", "risikomass"], vertiefung: ["anleihemarkt", "renditearten", "verbriefung", "kreditanalyse", "zinsbaum", "kurvenrisiko", "immunisierung", "cds", "fallstudieldi"] },
];
// Vertiefungen kommen obendrauf: Neue Fächer senken dadurch nie einen erreichten Skill
const skillLektionen = (x) => [...x.lektionen, ...(x.vertiefung || [])];
const skillVon = (lektionsId) => SKILLS.find((x) => skillLektionen(x).includes(lektionsId));
const TITEL = [[1, T("Praktikum", "Intern")], [3, "Junior Analyst"], [5, "Senior Analyst"], [7, T("Portfoliomanagement", "Portfolio Manager")], [9, "Partner"], [11, T("Finanzgenie", "Finance Genius")]];
const DU = T("Du", "You");

// 60 Punkte für abgeschlossene Lektionen, 40 für Fragen, die im ersten Versuch richtig waren.
// Dazu bis zu 3 Punkte je Vertiefung: halb für den Abschluss, halb für richtige Fragen und Rechenaufgaben
const trainingGeloest = (skill, set) => TRAINING[skill.id].filter((_, i) => set.has(`training-${skill.id}:${i}`)).length;
function skillWert(skill, stand) {
  const fertig = skill.lektionen.filter((id) => stand.gelernt.has(id)).length;
  const fragen = skill.lektionen.flatMap((id) => lektion(id).quiz.map((_, i) => id + ":" + i));
  const extra = (skill.vertiefung || []).reduce((x, id) => { const k = schluesselVon(id); return x + (stand.gelernt.has(id) ? 1.5 : 0) + 1.5 * k.filter((f) => stand.gemeistert.has(f)).length / k.length; }, 0);
  const training = 10 * trainingGeloest(skill, stand.gemeistert) / TRAINING[skill.id].length; // bis zu 10 Punkte obendrauf
  return Math.min(100, Math.round(60 * fertig / skill.lektionen.length + 40 * fragen.filter((f) => stand.gemeistert.has(f)).length / fragen.length + extra + training));
}
const skillWerte = (stand) => Object.fromEntries(SKILLS.map((x) => [x.id, skillWert(x, stand)]));
const skillLevel = (wert) => Math.min(10, 1 + Math.floor(wert / 10));
function erfahrung(stand) {
  const lekt = LEKTIONEN.filter((l) => stand.gelernt.has(l.id)).reduce((x, l) => x + l.dauer * 10, 0);
  const fragen = LEKTIONEN.reduce((x, l) => x + l.quiz.filter((_, i) => stand.gemeistert.has(l.id + ":" + i)).length * 10, 0);
  const rechnen = Object.keys(AUFGABEN).reduce((x, id) => x + AUFGABEN[id].filter((_, j) => stand.gemeistert.has(id + "#" + j)).length * 15, 0);
  const training = SKILLS.reduce((x, s) => x + trainingGeloest(s, stand.gemeistert) * 15, 0);
  const pruefungen = PRUEFUNGEN.filter((p) => (stand.tests["pruefung-" + p.id] || 0) >= 70).length * 300;
  return lekt + fragen + rechnen + training + pruefungen + ORDNER.filter((o) => (stand.tests[o.id] || 0) >= 70).length * 200;
}
const xpFuer = (level) => 50 * level * (level - 1);
const spielerLevel = (xp) => { let l = 1; while (xpFuer(l + 1) <= xp) l++; return l; };
const titelFuer = (level) => TITEL.filter(([ab]) => ab <= level).pop()[1];

// Duell: In jeder der sechs Disziplinen gewinnt der höhere Skill. Die Spezialdisziplin zählt für beide Seiten doppelt.
// Bei Gleichstand entscheidet die Summe aller Skills. Zufall gibt es nicht.
function duell(a, b) {
  const runden = SKILLS.map(({ id }) => { const wert = 1 + (a.fokus === id) + (b.fokus === id), x = a.skills[id], y = b.skills[id]; return { id, wert, a: x, b: y, sieger: x > y ? "a" : y > x ? "b" : null }; });
  const punkte = (s) => runden.filter((r) => r.sieger === s).reduce((x, r) => x + r.wert, 0), summe = (p) => SKILLS.reduce((x, { id }) => x + p.skills[id], 0);
  const pa = punkte("a"), pb = punkte("b"), d = pa - pb || summe(a) - summe(b);
  return { runden, a: pa, b: pb, stichentscheid: pa === pb, sieger: d > 0 ? "a" : d < 0 ? "b" : null };
}

/* ---------- Spielstand ---------- */
let gemeistert = new Set(speicher("gemeistert", []));
const spielstand = () => ({ gelernt, gemeistert, tests: speicher("tests", {}) });
const etage = () => Math.min(ALLE_ETAGEN, Math.max(0, Number(speicher("etage", 0)) || 0)); // Anzahl geschaffter Etagen
function inventar() { const v = { ...speicher("inventar", {}) }; if (etage() >= ALLE_ETAGEN) v.krone ||= 1; else delete v.krone; return Object.fromEntries(Object.entries(v).filter(([id, s]) => gegenstand(id) && s >= 1).map(([id, s]) => [id, Math.min(MAX_STUFE, Math.floor(s))])); }
function getragen() { const v = speicher("getragen", {}) || {}, inv = inventar(); return Object.fromEntries(Object.entries(v).filter(([p, id]) => inv[id] && gegenstand(id).platz === p)); }
function trage(id, an = true) { const g = getragen(), p = gegenstand(id).platz; if (an) g[p] = id; else delete g[p]; sichere("getragen", g); }
function meistere(schluessel) { gemeistert.add(schluessel); sichere("gemeistert", [...gemeistert]); }
// Führt eine Änderung aus und beschreibt, was sie gebracht hat
function belohnung(aendere) {
  const vor = spielstand(), v = skillWerte(vor), x = erfahrung(vor);
  aendere();
  const nach = spielstand(), n = skillWerte(nach), y = erfahrung(nach), teile = [];
  if (y > x) teile.push(`+${y - x} XP`);
  for (const { id, name } of SKILLS) if (n[id] > v[id]) teile.push(`${name} ${v[id]} → ${n[id]}`);
  if (spielerLevel(y) > spielerLevel(x)) teile.push(T(`Level ${spielerLevel(y)} erreicht`, `Reached level ${spielerLevel(y)}`));
  return teile;
}
const belohnungsZeile = (teile) => teile.length ? h("p.belohnung", {}, teile.map((t) => h("span", {}, t))) : null;

/* ---------- Avatar ---------- */
// Nur Merkmale der Figur selbst. Kleidung und Accessoires sind Gegenstände aus den Dungeons (gegenstaende.js).
// Testversion: Zwischen Mann und Frau lässt sich jederzeit wechseln. Im fertigen Spiel auf false stellen, dann gilt die Wahl vom Anfang für immer.
const TESTVERSION = true;
const GESCHLECHTER = [T("Mann", "Man"), T("Frau", "Woman")], FRISUR_AB = [40, 30]; // Frisuren liegen im Figurenbau beim Mann ab Nummer 40, bei der Frau ab 30
const FRISUR_ALT = [0, 3, 1, 4, 2, 1, 4, 1, 0, 1, 4, 3, 1, 2, 0]; // frühere 15 Männerfrisuren und ihre nächste neue
const figurFrisur = (p) => FRISUR_AB[p.frau ? 1 : 0] + (p.frau ? p.frisurF : p.frisurM);
const AUSSTATTUNG = {
  haut: { name: T("Hautton", "Skin tone"), farben: HAUT },
  frisurM: { name: T("Frisur", "Hairstyle"), werte: EN ? ["Storm spikes", "Shadow strands", "Warrior’s knot", "Long mane", "Undercut"] : ["Sturmspitzen", "Schattensträhnen", "Kriegerknoten", "Lange Mähne", "Undercut"] },
  frisurF: { name: T("Frisur", "Hairstyle"), werte: EN ? ["Loose with twin tails", "Side ponytail", "Warrior’s ponytail", "Flowing mane", "Edgy bob"] : ["Offen mit Zöpfchen", "Seitenzopf", "Kriegerzopf", "Wallende Mähne", "Frecher Bob"] },
  haar: { name: T("Haarfarbe", "Hair colour"), farben: HAAR },
  spitzen: { name: T("Haarspitzen", "Hair tips"), farben: SPITZEN.map((f) => f || "repeating-linear-gradient(45deg,#fffaf6 0 5px,#c9b3a8 5px 10px)") },
  augen: { name: T("Augenfarbe", "Eye colour"), farben: AUGEN },
  augenart: { name: T("Augen", "Eyes"), werte: EN ? ["Normal", "Glowing", "Rune", "Two colours"] : ["Normal", "Leuchtend", "Rune", "Zweifarbig"], ab: [1, 1, 3, 1] },
  blick: { name: T("Blick", "Look"), werte: EN ? ["Open", "Determined", "Cool"] : ["Offen", "Entschlossen", "Kühl"] },
  zeichen: { name: T("Gesichtszeichen", "Face marks"), werte: EN ? ["None", "Scar", "War paint", "Star", "Cracks", "Half mask"] : ["Keine", "Narbe", "Kriegsbemalung", "Stern", "Risse", "Halbmaske"], ab: [1, 1, 1, 1, 2, 4] },
};
const anzahlWerte = (k) => (AUSSTATTUNG[k].farben || AUSSTATTUNG[k].werte).length;
// Anprobe: hebt alle Sperren beim Aussehen vorübergehend auf. Ausgeschaltet gilt wieder, was freigespielt ist.
const anprobe = () => speicher("anprobe", false) === true;
function freigeschaltet(k, i) {
  const a = AUSSTATTUNG[k]; if (anprobe()) return true;
  return a.ab ? spielerLevel(erfahrung(spielstand())) >= a.ab[i] : true;
}
function profil() {
  const p = speicher("profil", {}) || {}, aus = {};
  for (const k in AUSSTATTUNG) { const i = k === "frisurM" && p[k] === undefined ? FRISUR_ALT[p.frisur] : p[k]; aus[k] = Number.isInteger(i) && i >= 0 && i < anzahlWerte(k) && freigeschaltet(k, i) ? i : 0; }
  return { name: typeof p.name === "string" && p.name.trim() ? p.name.trim().slice(0, 20) : "", fokus: SKILLS.some((x) => x.id === p.fokus) ? p.fokus : "markt", frau: p.frau === 1 ? 1 : 0, ...aus };
}
// Zum ersten Mal hier: noch keine Figur erstellt und noch kein Fortschritt
const istNeu = () => { const p = speicher("profil", null); return !(p && Object.keys(p).length) && !gelernt.size && !gemeistert.size && !etage(); };
const aendereProfil = (neuerWert) => sichere("profil", { ...speicher("profil", {}), ...neuerWert });
// Smaragde: so viele, wie Dungeons geschafft sind. Gespeichert wird nur, welcher getragen wird.
const steinZahl = () => Math.min(STEINE.length, Math.floor(etage() / ETAGEN));
function getragenerStein() { const i = speicher("stein", null); return Number.isInteger(i) && i >= 0 && i < steinZahl() ? i : null; }
function steinBild(i, { gross = false, fehlt = false } = {}) {
  const st = STEINE[i], m = (z, k) => mischfarbe(st.farbe, z, k), rand = fehlt ? "currentColor" : m("#000000", .6);
  const svg = s("svg", { viewBox: "0 0 76 100", class: "steinbild" + (gross ? " gross" : "") + (fehlt ? " fehlt" : ""), "aria-hidden": "true" });
  const p = (d, fill, w = 2.5) => svg.append(s("path", { d, fill, stroke: rand, "stroke-width": w, "stroke-linejoin": "round", "stroke-dasharray": fehlt ? "5 5" : "none" }));
  p("M38,3Q76,50 38,97Q0,50 38,3Z", fehlt ? "none" : st.farbe, 3);
  if (!fehlt) {
    p("M38,3Q2,50 38,97L23,50Z", m("#000000", .22)); p("M38,3L53,50 38,97Q74,50 38,3Z", m("#ffffff", .18));
    p("M38,24Q54,50 38,76Q22,50 38,24Z", m("#ffffff", .55)); p("M38,3V24M38,76V97M23,50H28M53,50H48", "none", 2);
    svg.append(s("path", { d: "M33,32Q29,41 31,49", stroke: "#fff", "stroke-width": 4, "stroke-linecap": "round", fill: "none" }));
  }
  return svg;
}
// basis = gelernt, boost = durch Gegenstände, skills = beides zusammen
const spieler = () => { const p = profil(), basis = skillWerte(spielstand()), items = getragen(), boost = boostSumme(items, inventar()); return { name: p.name || DU, fokus: p.fokus, basis, boost, skills: Object.fromEntries(SKILLS.map(({ id }) => [id, basis[id] + boost[id]])), avatar: { ...angezogen({ ...p, frisur: figurFrisur(p) }, items), stein: getragenerStein() ?? undefined } }; };

/* ---------- Ansichten ---------- */
const fortschritt = (wert, von, label) => h("div.balken", { role: "progressbar", "aria-label": label, "aria-valuenow": wert, "aria-valuemin": 0, "aria-valuemax": von }, h("i", { style: `width:${Math.min(100, wert / von * 100)}%` }));
function levelInfo() {
  const xp = erfahrung(spielstand()), l = spielerLevel(xp), ab = xpFuer(l), bis = xpFuer(l + 1);
  return { xp, l, el: h("div", {}, fortschritt(xp - ab, bis - ab, T("Erfahrung bis zum nächsten Level", "Experience to the next level")), h("p.klein.leise", {}, T(`${xp - ab} von ${bis - ab} XP bis Level ${l + 1}`, `${xp - ab} of ${bis - ab} XP to level ${l + 1}`))) };
}
// Sechseck der Skills: blau gelernt, orange dazu durch Ausrüstung
function radar(p) {
  const svg = s("svg", { class: "radar", viewBox: "0 0 340 290", role: "img", "aria-label": "Skills: " + SKILLS.map((x) => `${x.name} ${p.skills[x.id]}`).join(", ") }), R = 92;
  const punkt = (i, w) => { const a = -Math.PI / 2 + i * Math.PI / 3, r = R * Math.min(1.12, w / 100); return [170 + Math.cos(a) * r, 146 + Math.sin(a) * r]; }, form = (fn) => "M" + SKILLS.map((x, i) => punkt(i, fn(x)).map((v) => v.toFixed(1)).join(",")).join("L") + "Z";
  for (const w of [25, 50, 75]) svg.append(s("path", { class: "netz", d: form(() => w) })); svg.append(s("path", { class: "netz", d: SKILLS.map((_, i) => `M170,146L${punkt(i, 100)}`).join("") }), s("path", { class: "rand", d: form(() => 100) }));
  svg.append(s("path", { class: "gesamt", d: form((x) => Math.max(5, p.skills[x.id])) }), s("path", { class: "basis", d: form((x) => Math.max(4, p.basis[x.id])) }));
  SKILLS.forEach((x, i) => { const [a, b] = punkt(i, 112), anker = [0, 3].includes(i) ? "middle" : i < 3 ? "start" : "end", y = i === 0 ? b - 20 : i === 3 ? b + 16 : b - 2; for (const [t, dy, k] of [[x.name, 0, ""], [p.skills[x.id], 19, "wertzahl"]]) { const e = s("text", { x: a, y: y + dy, "text-anchor": anker, class: k }); e.textContent = t; svg.append(e); } });
  return svg;
}
function profilKarte() {
  const p = spieler(), i = levelInfo();
  return h("section.spielkarte", {}, h("a", { href: "#avatar/avatar", "aria-label": T("Zum Avatar", "To avatar") }, avatarBild(p.avatar, p.name, { ganz: true, rahmen: 14.6, breite: 640, lebendig: true })),
    h("div", {}, h("h2", {}, p.name === DU ? T("Dein Avatar", "Your avatar") : p.name), h("p.leise", {}, `Level ${i.l}, ${[titelFuer(i.l), ...ehrentitel()].join(", ")}`), i.el,
      h("div.knopfreihe", {}, h("a.knopf", { href: "#avatar/avatar" }, "Avatar"), h("a.knopf.leise", { href: "#avatar/skills" }, "Skills"), h("a.knopf.leise", { href: "#avatar/inventar" }, T("Inventar", "Inventory")))),
    radar(p));
}

// Lernseite: wo es im Dungeon weitergeht
function dungeonKarte() {
  const e = etage(), alle = e >= ALLE_ETAGEN, nr = Math.min(DUNGEONS.length - 1, Math.floor(e / ETAGEN)), d = DUNGEONS[nr], g = alle ? null : etagenGegner(e), k = alle ? ETAGEN : e - nr * ETAGEN;
  return h("div.dungeonkarte", {}, szenenBild(nr, 960), g && avatarBild(g.avatar, g.name, { breite: 460 }),
    h("div", {}, h("p.klein", {}, T(`Dungeon ${nr + 1} von ${DUNGEONS.length}`, `Dungeon ${nr + 1} of ${DUNGEONS.length}`)), h("h3", {}, d.name),
      h("div.punkte", { role: "img", "aria-label": T(`${k} von ${ETAGEN} Etagen geschafft`, `${k} of ${ETAGEN} floors cleared`) }, Array.from({ length: ETAGEN }, (_, x) => h(x < k ? "i.an" : "i"))),
      h("p", {}, alle ? T("Alle zehn Dungeons sind geschafft.", "All ten dungeons are cleared.") : h("b", {}, g.boss ? T(`Boss: ${g.name}`, `Boss: ${g.name}`) : T(`Etage ${k + 1}: ${g.name}`, `Floor ${k + 1}: ${g.name}`)), g && h("br"), g && h("span.klein", {}, g.art + ", " + (g.boss ? g.rolle : T("stark in ", "strong in ") + skillName(g.fokus)))),
      h("div.knopfreihe", {}, h("a.knopf", { href: alle ? "#avatar/arena" : "#avatar/dungeon-" + (nr + 1) }, alle ? T("Zur Arena", "To the arena") : T("Zum Dungeon", "To the dungeon")), g && h("a.knopf.leise", { href: "#avatar/duell-" + (e + 1) }, T("Direkt antreten", "Fight now")))));
}

// Charakter: drei Tabs (Avatar, Inventar, Skills) unter einer gemeinsamen Kopfzeile
const CHARAKTER_TABS = () => [["avatar", "Avatar"], ["inventar", T("Inventar", "Inventory")], ["skills", "Skills"]];
function charakterSeite(tab) {
  const p = spieler(), i = levelInfo();
  const inhalt = tab === "inventar" ? inventarTab() : tab === "skills" ? skillsTab() : avatarTab();
  return [h("header.bereichskopf", {}, h("span.bereichsnr", { "aria-hidden": "true" }, "01"), h("div", {}, h("h1", {}, T("Charakter", "Character")), h("p.leise", {}, T("Dein Avatar wird stärker, je mehr du lernst.", "Your avatar grows stronger the more you learn.")))),
    h("div.charakterleiste", {}, h("div", {}, h("b", {}, p.name === DU ? T("Dein Avatar", "Your avatar") : p.name), h("span.leise", {}, ` · Level ${i.l}, ${[titelFuer(i.l), ...ehrentitel()].join(", ")}`)), i.el),
    h("nav.charaktertabs", { "aria-label": T("Charakter-Bereiche", "Character sections") }, CHARAKTER_TABS().map(([id, name]) => h("a", { href: "#avatar/" + id, "aria-current": id === tab ? "page" : null }, name))),
    ...inhalt];
}

const anprobeSchalter = () => h("label.anprobe", {}, h("input", { type: "checkbox", checked: anprobe(), onchange: (e) => { sichere("anprobe", e.target.checked); location.reload(); } }),
  h("span", {}, h("b", {}, T("Alles anprobieren", "Try everything on")), h("small", {}, T("Hebt die Level-Sperren beim Aussehen auf. Im Inventar kannst du damit auch Gegenstände ansehen, die du noch nicht gewonnen hast. Im Kampf trägst du nur, was dir gehört.", "Lifts the level locks on appearance. In the inventory it also lets you preview items you have not won yet. In fights you only wear what you own."))));

// Nur in der Testversion: jederzeit zwischen Mann und Frau wechseln
const geschlechtSchalter = (frau) => h("fieldset.geschlecht", {}, h("legend", {}, T("Figur", "Character")), h("div.auswahl", {}, GESCHLECHTER.map((name, n) => h("label.wahlknopf", {}, h("input", { type: "radio", name: "frau", checked: frau === n, onchange: () => { aendereProfil({ frau: n }); zeige(); } }), h("span", {}, name)))),
  h("p.klein.leise", {}, T("Nur in der Testversion wechselbar. Im fertigen Spiel gilt die Wahl vom Anfang. ", "Can only be switched in the test version. In the finished game your first choice is final. "), h("a", { href: "#avatar/neu" }, T("Startauswahl ansehen", "See the start screen"))));

// Erste Seite für neue Spieler: Figur, Name und Frisur wählen
function erstellenSeite() {
  const alt = profil(), wahl = { frau: istNeu() ? null : alt.frau, name: alt.name }, frisur = [alt.frisurM, alt.frisurF];
  const muster = (n) => ({ ...angezogen({ ...alt, frisur: FRISUR_AB[n] + frisur[n] }, getragen()), frau: n, stein: getragenerStein() ?? undefined });
  const buehnen = GESCHLECHTER.map(() => h("div")), male = (n) => buehnen[n].replaceChildren(avatarBild(muster(n), GESCHLECHTER[n], { ganz: true, breite: 560, lebendig: true, dreh: n ? .3 : -.3 })); male(0); male(1);
  const frisuren = h("div"), los = h("button.knopf", { type: "submit", disabled: wahl.frau === null }, T("Los geht’s", "Let’s go"));
  const zeigeFrisuren = () => { if (wahl.frau === null) return; const n = wahl.frau, k = n ? "frisurF" : "frisurM"; frisuren.replaceChildren(h("fieldset", {}, h("legend", {}, AUSSTATTUNG[k].name), h("div.auswahl", {}, AUSSTATTUNG[k].werte.map((w, i) => h("label.wahlknopf", {}, h("input", { type: "radio", name: "neufrisur", checked: frisur[n] === i, onchange: () => { frisur[n] = i; male(n); } }), h("span", {}, w)))))); };
  zeigeFrisuren();
  return [h("form.erstellen", { onsubmit: (e) => { e.preventDefault(); if (wahl.frau === null) return; aendereProfil({ frau: wahl.frau, name: wahl.name, frisurM: frisur[0], frisurF: frisur[1] }); if (/^#avatar\/neu/.test(location.hash) || !location.hash) location.hash = "#avatar/avatar"; else zeige(true); } },
    h("h1", {}, T("Erstelle deine Figur", "Create your character")), h("p.leise", {}, T("Wähle deine Figur. Haut, Haare und Gesicht kannst du später jederzeit ändern, Mann oder Frau nicht mehr.", "Choose your character. You can change skin, hair and face at any time later, but not man or woman.")),
    h("div.heldenwahl", { role: "radiogroup", "aria-label": T("Figur", "Character") }, GESCHLECHTER.map((name, n) => h("label.held", {}, h("input", { type: "radio", name: "held", checked: wahl.frau === n, onchange: () => { wahl.frau = n; los.disabled = false; zeigeFrisuren(); } }), h("span", {}, buehnen[n], h("b", {}, name))))),
    frisuren, h("label.feldname", {}, T("Wie soll deine Figur heißen?", "What is your character’s name?"), h("input", { type: "text", maxlength: 20, value: wahl.name, placeholder: T("Name", "Name"), oninput: (e) => { wahl.name = e.target.value; } })),
    h("div.knopfreihe", {}, los)),
    istNeu() && h("div.erstellen", {}, sicherungBlock())];
}

function avatarTab() {
  const p = spieler(), wahl = profil(), i = levelInfo();
  const bild = h("div", {}, avatarBild(p.avatar, p.name, { ganz: true, lebendig: true, drehbar: true })), titel = h("h2", {}, p.name === DU ? T("Dein Avatar", "Your avatar") : p.name);
  const neu = () => { const q = spieler(); bild.replaceChildren(avatarBild(q.avatar, q.name, { ganz: true, lebendig: true, drehbar: true })); titel.textContent = q.name === DU ? T("Dein Avatar", "Your avatar") : q.name; };
  const auswahl = Object.entries(AUSSTATTUNG).filter(([k]) => k !== (wahl.frau ? "frisurM" : "frisurF")).map(([k, a]) => h("fieldset", {}, h("legend", {}, a.name), h("div.auswahl", {}, (a.farben || a.werte).map((w, n) => {
    const frei = freigeschaltet(k, n), grund = a.ab ? T(`ab Level ${a.ab[n]}`, `from level ${a.ab[n]}`) : "";
    return h(a.farben ? "label.farbe" : "label.wahlknopf", {}, h("input", { type: "radio", name: k, checked: wahl[k] === n, disabled: !frei, "aria-label": a.farben ? `${a.name} ${n + 1}` : null, onchange: () => { aendereProfil({ [k]: n }); neu(); } }),
      a.farben ? h("span", { style: "background:" + w }) : h("span", {}, w, !frei && h("small", {}, grund)));
  }))));
  return [h("div.profil.anprobeflaeche", {}, h("div.buehne", {}, bild, h("p.klein.leise", {}, T("Zum Drehen ziehen", "Drag to rotate"))),
      h("div", {}, titel, h("p.leise", { style: "margin-top:6px" }, `Level ${i.l}, ${[titelFuer(i.l), ...ehrentitel()].join(", ")}`),
        h("label.feldname", {}, T("Name in der Arena", "Name in the arena"), h("input", { type: "text", maxlength: 20, value: p.name === DU ? "" : p.name, placeholder: T("Wie soll dein Avatar heißen?", "What should your avatar be called?"), oninput: (e) => { aendereProfil({ name: e.target.value }); neu(); } })),
        h("p.klein.leise", { style: "margin-top:14px" }, T("Kleidung, Accessoires und Smaragde gewinnst du im Dungeon und legst sie im Inventar an.", "You win clothing, accessories and emeralds in the dungeon and equip them in the inventory."), " ", h("a", { href: "#avatar/inventar" }, T("Zum Inventar", "To the inventory"))),
    h("section.block", {}, h("h2", {}, T("Aussehen", "Appearance")),
      TESTVERSION && geschlechtSchalter(wahl.frau),
      anprobeSchalter(),
      auswahl), sicherungBlock()))];
}

function skillsTab() {
  const p = spieler();
  const fokus = h("select", { onchange: (ev) => aendereProfil({ fokus: ev.target.value }) }, SKILLS.map((s) => h("option", { value: s.id, selected: p.fokus === s.id }, s.name)));
  return [h("div.skillkopf", {}, radar(p),
      h("div", {}, h("h2", {}, T("Kampfkraft ", "Power ") + kampfkraft(p)), h("p.leise", { style: "margin-top:6px;max-width:52ch" }, T("Ein Skill steigt, wenn du passende Lektionen abschließt (bis 60 Punkte) und Quizfragen im ersten Versuch richtig beantwortest (bis 40 Punkte). Gelöste Trainingsfragen bringen bis zu 10 Punkte extra. Ausrüstung aus dem Inventar gibt Bonuspunkte.", "A skill grows when you complete matching lessons (up to 60 points) and answer quiz questions correctly on the first try (up to 40 points). Solved training questions add up to 10 extra points. Gear from the inventory adds bonus points.")),
        h("label.feldname", {}, T("Spezialdisziplin", "Specialty"), fokus, h("small.leise", {}, T("Zählt in Dungeon- und Arena-Kämpfen doppelt.", "Counts double in dungeon and arena fights."))))),
    h("div.skills", {}, SKILLS.map((x) => { const w = p.basis[x.id], b = p.boost[x.id], offen = skillLektionen(x).find((id) => !gelernt.has(id));
      return h("div.skill", {}, h("div.reihe", {}, h("h3", {}, x.name), h("b.zahl", {}, `Level ${skillLevel(w)}`)), h("p.klein.leise", {}, x.text), fortschritt(w, 100, x.name),
        h("div.reihe.klein", {}, h("span.leise.zahl", {}, T(`${w} von 100`, `${w} of 100`), b > 0 && h("b.boost", {}, T(`+${b} Ausrüstung`, `+${b} gear`))), h("span.leise.zahl", {}, `Training ${trainingGeloest(x, gemeistert)}/${TRAINING[x.id].length}`), h("span", {}, offen && h("a", { href: "#lernen/" + offen }, T("Nächste Lektion", "Next lesson")), offen && " ", h("a", { href: "#avatar/training-" + x.id }, T("Trainieren", "Train"))))); }))];
}

/* ---------- Sicherung: Spielstand als Datei speichern und wieder laden ---------- */
const SPIELSTAND = { gelernt: Array.isArray, gemeistert: Array.isArray, tests: (v) => v && typeof v === "object" && !Array.isArray(v), ordner: (v) => typeof v === "string",
  profil: (v) => v && typeof v === "object" && !Array.isArray(v), etage: (v) => Number.isFinite(v), inventar: (v) => v && typeof v === "object" && !Array.isArray(v), getragen: (v) => v && typeof v === "object" && !Array.isArray(v), stein: (v) => v === null || Number.isInteger(v), lesen: (v) => v && typeof v === "object" && !Array.isArray(v),
  wiederholung: (v) => v && typeof v === "object" && !Array.isArray(v) && Object.values(v).every((x) => Array.isArray(x) && x.length === 2 && x.every(Number.isInteger)) };
const heuteIso = () => new Date().toLocaleDateString("sv-SE");
function speichereSpielstand() {
  const daten = { app: "Finanzhero", version: 1, gespeichert: new Date().toISOString(), stand: {} };
  for (const k in SPIELSTAND) { const v = speicher(k, null); if (v != null) daten.stand[k] = v; }
  const url = URL.createObjectURL(new Blob([JSON.stringify(daten, null, 1)], { type: "application/json" }));
  const a = h("a", { href: url, download: `finanzhero-spielstand-${heuteIso()}.json` }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Prüft eine Datei und liefert nur bekannte, passende Werte. Wirft einen Fehler mit verständlichem Text.
function leseSpielstand(text) {
  const fremd = T("Die Datei ist keine Finanzhero-Sicherung.", "This file is not a Finanzhero backup.");
  let d; try { d = JSON.parse(text); } catch { throw new Error(fremd); }
  if (!d || !["Finanzhero", "Yieldo", "Finanzgenie"].includes(d.app) || !d.stand || typeof d.stand !== "object") throw new Error(fremd);
  const stand = {};
  for (const [k, pruefe] of Object.entries(SPIELSTAND)) if (k in d.stand && pruefe(d.stand[k])) stand[k] = d.stand[k];
  if (stand.gelernt) stand.gelernt = stand.gelernt.filter((id) => typeof id === "string" && lektion(id));
  if (stand.gemeistert) stand.gemeistert = stand.gemeistert.filter((x) => typeof x === "string");
  if (!Object.keys(stand).length) throw new Error(T("In der Datei steht kein Spielstand.", "The file contains no progress."));
  return { stand, datum: Date.parse(d.gespeichert) ? new Date(d.gespeichert) : null };
}
function sicherungBlock() {
  const status = h("p.klein", { role: "status", style: "margin-top:12px" });
  const laden = h("input", { type: "file", accept: ".json,application/json", class: "unsichtbar", onchange: async (e) => {
    const datei = e.target.files[0]; e.target.value = ""; if (!datei) return;
    try {
      if (datei.size > 1e6) throw new Error(T("Die Datei ist zu groß für eine Sicherung.", "The file is too large for a backup."));
      const { stand, datum } = leseSpielstand(await datei.text()), n = (stand.gelernt || []).length, et = Math.max(0, Math.min(ALLE_ETAGEN, Number(stand.etage) || 0));
      const gz = Object.keys(stand.inventar || {}).length, frage = EN ? `Load progress${datum ? " from " + datum.toLocaleDateString(LOC) : ""}: ${n} lessons, ${et} floors, ${gz} items.\n\nYour current progress in this browser will be replaced.` : `Spielstand${datum ? " vom " + datum.toLocaleDateString(LOC) : ""} laden: ${n} Lektionen, ${et} Etagen, ${gz} Gegenstände.\n\nDein jetziger Spielstand in diesem Browser wird dabei ersetzt.`;
      if (!confirm(frage)) { status.textContent = T("Nichts geändert.", "Nothing changed."); return; }
      for (const k in SPIELSTAND) { try { localStorage.removeItem(k); } catch {} }
      for (const [k, v] of Object.entries(stand)) sichere(k, v);
      location.reload();
    } catch (err) { status.textContent = err.message; }
  } });
  return h("section.block", {}, h("h2", {}, T("Spielstand sichern", "Back up progress")),
    h("p.leise", { style: "margin-top:6px;max-width:62ch" }, T("Dein Fortschritt liegt nur in diesem Browser. Speichere ihn ab und zu als Datei. Mit der Datei holst du ihn zurück oder nimmst ihn auf ein anderes Gerät mit.", "Your progress lives only in this browser. Save it as a file now and then. With the file you can restore it or take it to another device.")),
    h("div.knopfreihe", {}, h("button.knopf", { type: "button", onclick: () => { speichereSpielstand(); status.textContent = T("Die Sicherung wurde als Datei heruntergeladen.", "The backup was downloaded as a file."); } }, T("Spielstand speichern", "Save progress")),
      h("label.knopf.leise.dateiknopf", {}, laden, T("Spielstand laden", "Load progress"))), status);
}

function steinSammlung(neu) {
  const n = steinZahl(), knoepfe = [];
  const markiere = () => { const an = getragenerStein(); knoepfe.forEach((b, i) => b.setAttribute("aria-pressed", an === i)); };
  const felder = STEINE.map((st, i) => {
    if (i >= n) return h("div.steinfach.fehlt", {}, steinBild(i, { fehlt: true }), h("b", {}, T("Noch verborgen", "Still hidden")), h("span.klein.leise", {}, T(`Boss von Dungeon ${i + 1}`, `Boss of dungeon ${i + 1}`)));
    const b = h("button.steinfach", { type: "button", style: "--aura:" + st.aura, onclick: () => { sichere("stein", getragenerStein() === i ? null : i); markiere(); neu(); } }, steinBild(i), h("b", {}, st.name), h("span.klein.leise", {}, DUNGEONS[i].name));
    knoepfe.push(b); return b;
  });
  markiere();
  return h("section.steinfaecher", {}, h("div.titelzeile", {}, h("h2", {}, T("Smaragde", "Emeralds")), h("span.leise", {}, T(`${n} von ${STEINE.length} gesammelt`, `${n} of ${STEINE.length} collected`))),
    h("p.leise", { style: "margin-top:6px;max-width:62ch" }, n ? T("Tippe einen Smaragd an, um ihn anzulegen. Er sitzt dann auf der Stirn deines Avatars und umgibt ihn mit einer Aura in seiner Farbe. Noch einmal tippen legt ihn ab.", "Tap an emerald to equip it. It then sits on your avatar’s forehead and surrounds it with an aura in its colour. Tap again to take it off.") : T("Jeder besiegte Dungeon-Boss lässt einen Smaragd fallen. Angelegt sitzt er auf der Stirn deines Avatars und umgibt ihn mit einer Aura.", "Every defeated dungeon boss drops an emerald. Equipped, it sits on your avatar’s forehead and surrounds it with an aura.")),
    h("div.steine", {}, felder));
}
// Beute nach einem Bosskampf
function steinKarte(i) {
  const st = STEINE[i], knopf = h("button.knopf", { type: "button", onclick: () => { sichere("stein", i); knopf.textContent = T("Angelegt", "Equipped"); knopf.disabled = true; } }, T("Anlegen", "Equip"));
  return h("div.beute.steinbeute", { style: "--aura:" + st.aura }, steinBild(i, { gross: true }), h("div", {}, h("span.selten", {}, T("Boss-Beute", "Boss loot")), h("h3", {}, st.name), h("p", {}, T("Angelegt sitzt er auf deiner Stirn und umgibt deinen Avatar mit einer Aura in seiner Farbe.", "Equipped, it sits on your forehead and surrounds your avatar with an aura in its colour.")), h("div.knopfreihe", {}, knopf, h("a.knopf.leise", { href: "#avatar/inventar" }, T("Zur Sammlung", "To the collection")))));
}

const trainingStand = () => [SKILLS.reduce((n, s) => n + trainingGeloest(s, gemeistert), 0), SKILLS.reduce((n, s) => n + TRAINING[s.id].length, 0)];
// Übersicht im Lernen-Tab: eine Karte je Skill. Dieselben Runden gibt es auch im Avatar-Tab unter Skills.
function trainingBereich() {
  const [a, b] = trainingStand();
  return [bereichsKopf("02", "Training", T("Praxisfälle und Rechenaufgaben, die es in den Lektionen nicht gibt. Was du löst, stärkt den passenden Skill deines Charakters.", "Real-life cases and calculations you won’t find in the lessons. What you solve strengthens the matching skill of your character.")),
    balken(a, b), h("p.klein.leise", {}, T(`${a} von ${b} Trainingsfragen gelöst`, `${a} of ${b} training questions solved`)),
    h("div.skills", {}, SKILLS.map((x) => { const n = trainingGeloest(x, gemeistert), alle = TRAINING[x.id].length;
      return h("div.skill", {}, h("h3", {}, x.name), h("p.klein.leise", {}, x.text), balken(n, alle), h("p.klein.zahl", {}, T(`${n} von ${alle} gelöst`, `${n} of ${alle} solved`)),
        h("a.knopf", { href: "#lernen/training-" + x.id, style: "margin-top:14px", "aria-label": "Training " + x.name }, n === alle ? T("Wiederholen", "Practise again") : n ? T("Weiter trainieren", "Keep training") : T("Training starten", "Start training"))); }))];
}
// "tab" ist der Tab, aus dem das Training geöffnet wurde. Dorthin führt auch der Rückweg.
function trainingSeite(x, tab = "avatar") {
  const eigene = TRAINING[x.id].map((q, i) => ({ ...(q.neu ? { ...q.neu(), typ: "zahl" } : q), l: lektion(q.l), key: `training-${x.id}:${i}`, eigen: true }));
  const quiz = skillLektionen(x).filter((id) => gelernt.has(id)).flatMap((id) => lektion(id).quiz.map((q, i) => ({ ...q, l: lektion(id), key: id + ":" + i }))).filter((q) => !gemeistert.has(q.key));
  // Zuerst offene Trainingsfragen (zu gelernten Lektionen vor den übrigen), dann offene Quizfragen aus gelernten Lektionen, dann gelöste Trainingsfragen
  const rang = (q) => (!q.eigen ? 2 : gemeistert.has(q.key) ? 3 : gelernt.has(q.l.id) ? 0 : 1);
  const fragen = mische(mische([...eigene, ...quiz]).sort((a, b) => rang(a) - rang(b)).slice(0, 5)), geloest = trainingGeloest(x, gemeistert), n = eigene.length;
  return fragenBlatt({ zurueck: tab === "lernen" ? ["#lernen/training", T("Alle Trainings", "All training")] : ["#avatar/skills", "Skills"], titel: "Training " + x.name, text: (fragen.some((q) => !q.eigen) ? T("Fünf Fragen: neue Praxisfälle und noch offene Quizfragen aus deinen Lektionen. ", "Five questions: new real-life cases and quiz questions still open from your lessons. ") : T("Fünf Fragen, die es in den Lektionen nicht gibt: Praxisfälle und Rechenaufgaben. ", "Five questions you won’t find in the lessons: real-life cases and calculations. ")) + T(`${geloest} von ${n} Trainingsfragen hast du schon gelöst. Jede zählt einmal für deinen Skill.`, `You have solved ${geloest} of ${n} training questions so far. Each one counts once towards your skill.`), fragen, neu: T("Nächstes Training", "Next training"),
    ergebnis: (gut) => EN ? `${gut} of ${fragen.length} correct. ${gut === fragen.length ? "Flawless." : "Open questions come back in the next training."}` : `${gut} von ${fragen.length} richtig. ${gut === fragen.length ? "Fehlerfrei." : "Offene Fragen kommen im nächsten Training wieder."}` });
}

const skillName = (id) => SKILLS.find((x) => x.id === id).name;
const boostText = (x, stufe) => boostVon(x, stufe).map(([id, p]) => `+${p} ${skillName(id)}`).join(", ");
const seltenheit = (x) => h(x.episch ? "span.selten.episch" : "span.selten", {}, x.episch ? T("Episch", "Epic") : "Normal");

function dungeonListe() {
  const e = etage(), inv = Object.keys(inventar()).length;
  return [h("h2.unterkopf", {}, T("Alle Dungeons", "All dungeons")),
    h("p.lage", {}, T("Zehn Dungeons mit je fünf Etagen, jeder schwerer als der vorige. Auf der letzten Etage wartet ein Boss.", "Ten dungeons with five floors each, every one harder than the last. A boss waits on the top floor.")),
    h("div.knopfreihe", {}, e < ALLE_ETAGEN && h("a.knopf", { href: "#avatar/dungeon-" + (Math.floor(e / ETAGEN) + 1) }, e ? T("Weiterkämpfen", "Keep fighting") : T("Ersten Dungeon betreten", "Enter the first dungeon")), h("a.knopf.leise", { href: "#avatar/inventar" }, T(`Inventar (${inv} von ${GEGENSTAENDE.length})`, `Inventory (${inv} of ${GEGENSTAENDE.length})`))),
    h("ol.dungeons", {}, DUNGEONS.map((d, i) => { const geschafft = Math.min(ETAGEN, Math.max(0, e - i * ETAGEN)), offen = e >= i * ETAGEN, fertig = geschafft === ETAGEN, boss = etagenGegner(i * ETAGEN + ETAGEN - 1), x = gegenstand(d.beute);
      return h(offen ? "li" : "li.zu", {}, szenenBild(i, 720), avatarBild(boss.avatar, boss.name, { breite: 460 }),
        h("div", {}, h("p.klein.leise", {}, `Dungeon ${i + 1}`), h("h2", {}, d.name), h("p.klein", {}, d.text), h("div.punkte", { role: "img", "aria-label": T(`${geschafft} von ${ETAGEN} Etagen geschafft`, `${geschafft} of ${ETAGEN} floors cleared`) }, Array.from({ length: ETAGEN }, (_, k) => h(k < geschafft ? "i.an" : "i"))),
          h("p.klein.leise", {}, T(`Boss: ${boss.name}. Beute: `, `Boss: ${boss.name}. Loot: `), h("b.epischtext", {}, x.name)),
          offen ? h(fertig ? "a.knopf.leise" : "a.knopf", { href: "#avatar/dungeon-" + (i + 1) }, fertig ? T("Geschafft, ansehen", "Cleared, view") : T("Betreten", "Enter")) : h("p.klein.leise", {}, T(`Schaffe zuerst Dungeon ${i}`, `Clear dungeon ${i} first`)))); }))];
}

function dungeonSeite(i) {
  const d = DUNGEONS[i], e = etage(); if (e < i * ETAGEN) return dungeonBereich();
  const p = spieler(), jetzt = e < (i + 1) * ETAGEN ? etagenGegner(e) : null, x = gegenstand(d.beute), vergleich = h("div");
  const zeigeVergleich = () => { if (!jetzt) return; const q = spieler(); vergleich.replaceChildren(h("table.vergleich", {}, h("caption", {}, T(`Du gegen ${jetzt.name}`, `You vs ${jetzt.name}`)), h("tbody", {}, SKILLS.map(({ id, name }) => { const a = q.skills[id], b = jetzt.skills[id]; return h("tr", {}, h("th", { scope: "row" }, name, (q.fokus === id) + (jetzt.fokus === id) > 0 && h("small", {}, T(` zählt ${1 + (q.fokus === id) + (jetzt.fokus === id)}-fach`, ` counts ${1 + (q.fokus === id) + (jetzt.fokus === id)}×`))), h("td.zahl" + (a > b ? ".sieg" : ""), {}, a), h("td.zahl" + (b > a ? ".sieg" : ""), {}, b)); })))); };
  const fokus = h("select", { onchange: (ev) => { aendereProfil({ fokus: ev.target.value }); zeigeVergleich(); } }, SKILLS.map((s) => h("option", { value: s.id, selected: p.fokus === s.id }, `${s.name} (${p.skills[s.id]})`)));
  zeigeVergleich();
  return [h("a.klein", { href: "#avatar/dungeon" }, T("Alle Dungeons", "All dungeons")),
    h("header.dungeonkopf", {}, szenenBild(i, 1280), h("p.klein", {}, T(`Dungeon ${i + 1} von ${DUNGEONS.length}`, `Dungeon ${i + 1} of ${DUNGEONS.length}`)), h("h1", {}, d.name), h("p", {}, d.text)),
    h("p.klein.leise.chancen", {}, T(`Jeder erste Sieg bringt einen Gegenstand. Etage 1 bis 4: zu ${CHANCE_EPISCH * 100} % episch, sonst normal. Etage ${KLEIDUNGSETAGE + 1} bringt Kleidung, solange dir noch welche fehlt. Etage 5: immer `, `Every first win brings an item. Floors 1 to 4: ${CHANCE_EPISCH * 100}% chance of epic, otherwise normal. Floor ${KLEIDUNGSETAGE + 1} drops clothing as long as you are missing any. Floor 5: always `), h("b.epischtext", {}, x.name), "."),
    h("ol.etagen", {}, Array.from({ length: ETAGEN }, (_, k) => { const n = i * ETAGEN + k, g = etagenGegner(n), sieg = n < e, dran = n === e;
      return h(dran ? "li.dran" : n > e ? "li.zu" : "li", {}, avatarBild(g.avatar, g.name, { breite: 260 }), h("div", {}, h("p.klein.leise", {}, g.boss ? T("Etage 5, Boss", "Floor 5, boss") : T(`Etage ${k + 1}`, `Floor ${k + 1}`)), h("h3", {}, g.name), h("p.klein.leise", {}, g.art + ", " + (g.boss ? g.rolle : T("stark in ", "strong in ") + skillName(g.fokus)))),
        h("div", {}, sieg && h("span.fertig", {}, T("Besiegt", "Defeated")), sieg ? h("a.knopf.leise", { href: "#avatar/duell-" + (n + 1) }, T("Noch einmal", "Again")) : dran ? h("a.knopf", { href: "#avatar/duell-" + (n + 1) }, T("Antreten", "Fight")) : null)); })),
    jetzt ? h("section.block.vorbereitung", {}, h("div", {}, h("h2", {}, T("Vorbereitung", "Preparation")), h("p.leise", { style: "margin-top:6px" }, T("In jeder Disziplin gewinnt der höhere Skill. Spezialdisziplinen zählen mehr, deine und die des Gegners.", "In each discipline the higher skill wins. Specialties count more, both yours and your opponent’s.")), h("label.feldname", {}, T("Deine Spezialdisziplin", "Your specialty"), fokus), h("div.knopfreihe", {}, h("a.knopf.leise", { href: "#avatar/inventar" }, T("Ausrüstung wechseln", "Change gear")))), vergleich)
      : h("div.knopfreihe", {}, i + 1 < DUNGEONS.length && h("a.knopf", { href: "#avatar/dungeon-" + (i + 2) }, T("Nächster Dungeon", "Next dungeon")), h("a.knopf.leise", { href: "#avatar/dungeon" }, T("Alle Dungeons", "All dungeons")))];
}

// Zeigt einen gerade gewonnenen Gegenstand
function beuteKarte({ id, stufe }) {
  const x = gegenstand(id), an = () => getragen()[x.platz] === id, knopf = h("button.knopf", { type: "button", onclick: () => { trage(id); knopf.textContent = T("Angelegt", "Equipped"); knopf.disabled = true; } }, T("Anlegen", "Equip"));
  if (an()) { knopf.textContent = T("Angelegt", "Equipped"); knopf.disabled = true; }
  return h(x.episch ? "div.beute.episch" : "div.beute", {}, gegenstandBild(id, { breite: 320, lebendig: true }), h("div", {}, seltenheit(x), h("h3", {}, x.name), h("p", {}, stufe > 1 ? T(`Verbessert auf Stufe ${stufe}. `, `Upgraded to tier ${stufe}. `) : "", boostText(x, stufe)), h("p.klein.leise", {}, T("Platz: ", "Slot: ") + PLAETZE[x.platz]), h("div.knopfreihe", {}, knopf, h("a.knopf.leise", { href: "#avatar/inventar" }, T("Inventar", "Inventory")))));
}

function duellSeite(n) {
  if (n > etage()) return dungeonSeite(Math.floor(etage() / ETAGEN));
  const nr = Math.floor(n / ETAGEN), dungeon = DUNGEONS[nr], g = etagenGegner(n), p = spieler(), d = duell(p, g), ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches, zurueck = "#avatar/dungeon-" + (nr + 1);
  let a = 0, b = 0;
  const stand = h("div.punktestand.zahl", {}, "0 : 0"), liste = h("ol.runden"), ende = h("div.duellende"), ergebnis = h("div.ergebnis", { role: "status" });
  const zeile = (r) => h("li", {}, h("b.zahl" + (r.sieger === "a" ? ".sieg" : ""), {}, r.a), h("span", {}, skillName(r.id), r.wert > 1 && h("small", {}, T(`zählt ${r.wert}-fach`, `counts ${r.wert}×`))), h("b.zahl" + (r.sieger === "b" ? ".sieg" : ""), {}, r.b));
  const schluss = () => {
    const sieg = d.sieger === "a", neu = sieg && etage() === n, schwach = d.runden.filter((r) => r.sieger !== "a").sort((x, y) => y.wert - x.wert || (x.b - x.a) - (y.b - y.a))[0], weiter = n + 1 < ALLE_ETAGEN;
    let fund = null;
    if (neu) { const inv = inventar(); fund = beute(n, inv); sichere("inventar", { ...inv, [fund.id]: fund.stufe }); sichere("etage", n + 1); }
    TON.spiele(sieg ? "sieg" : "niederlage", { spaeter: .15, tempo: sieg || d.sieger ? 1 : .85 }); if (fund) TON.spiele("muenzen", { spaeter: 1.1 }); if (neu && g.boss && STEINE[nr]) TON.spiele("stein", { spaeter: 1.7 });
    ergebnis.append(h("b", {}, sieg ? T("Sieg", "Victory") : d.sieger ? T("Niederlage", "Defeat") : T("Unentschieden", "Draw")), h("span", {}, sieg ? T(`${g.name} ist besiegt`, `${g.name} is defeated`) : d.sieger ? T(`${g.name} gewinnt`, `${g.name} wins`) : T("Niemand geht zu Boden", "Nobody goes down"))); ergebnis.classList.add("da", sieg ? "sieg" : d.sieger ? "niederlage" : "remis");
    ende.append(
      h("p", {}, (d.stichentscheid && d.sieger ? T("Punktgleich, die Summe aller Skills entscheidet. ", "Tied on points, the sum of all skills decides. ") : "") + (!sieg ? T(`Am schnellsten holst du in ${skillName(schwach.id)} auf.`, `You catch up fastest in ${skillName(schwach.id)}.`) : !neu ? T("Beute gibt es nur beim ersten Sieg.", "Loot only drops on the first win.") : !weiter ? T("Alle Dungeons geschafft. Die Krone liegt jetzt in deinem Inventar.", "All dungeons cleared. The crown is now in your inventory.") : g.boss ? T(`${dungeon.name} ist geschafft. Der nächste Dungeon ist offen.`, `${dungeon.name} is cleared. The next dungeon is open.`) : "")),
      fund ? beuteKarte(fund) : "", neu && g.boss && STEINE[nr] ? steinKarte(nr) : "",
      h("div.knopfreihe", {}, !sieg && h("a.knopf", { href: "#avatar/training-" + schwach.id }, T("Jetzt trainieren", "Train now")), sieg && weiter && h("a.knopf" + (fund ? ".leise" : ""), { href: "#avatar/dungeon-" + (Math.floor((n + 1) / ETAGEN) + 1) }, g.boss ? T("Zum nächsten Dungeon", "To the next dungeon") : T("Zur nächsten Etage", "To the next floor")), h("a.knopf.leise", { href: "#avatar/dungeon" }, T("Zur Dungeonübersicht", "Dungeon overview")), h("a.knopf.leise", { href: "#lernen" }, T("Zum Lernbereich", "To learning"))));
  };
  const tafel = (z, links) => { const balken = h("i"); return { el: h("div.leben" + (links ? "" : ".rechts"), {}, h("b", {}, z.name), h("div.lebensbalken", { "aria-hidden": "true" }, balken)), setze(x) { balken.style.width = x * 100 + "%"; balken.className = x <= .25 ? "knapp" : ""; } }; };
  const ta = tafel(p, true), tb = tafel(g, false), weiterKnopf = h("button.knopf.leise", { type: "button", onclick: () => kampf.ueberspringe() }, T("Kampf überspringen", "Skip fight"));
  const kampf = kampfbuehne(nr, p, g, d, { boss: g.boss, ruhig,
    beiTreffer(r) { ta.setze(r.leben.a); tb.setze(r.leben.b); if (r.finale) return; if (r.sieger === "a") a += r.wert; if (r.sieger === "b") b += r.wert; liste.append(zeile(r)); stand.textContent = `${a} : ${b}`; },
    beiEnde() { weiterKnopf.remove(); schluss(); } });
  const tonKnopf = h("button.knopf.leise.tonknopf", { type: "button", "aria-pressed": String(TON.an()), onclick: () => { const x = TON.schalte(); tonKnopf.setAttribute("aria-pressed", String(x)); tonKnopf.textContent = x ? T("Ton an", "Sound on") : T("Ton aus", "Sound off"); } }, TON.an() ? T("Ton an", "Sound on") : T("Ton aus", "Sound off"));
  TON.bereit(); ta.setze(1); tb.setze(1); setTimeout(kampf.start, 0);
  return [h("article.lektion", {}, h("a.klein", { href: zurueck }, dungeon.name), h("h1", {}, T(`${p.name} gegen ${g.name}`, `${p.name} vs ${g.name}`)),
    h("div.arena", {}, kampf.el, h("div.anzeige", {}, ta.el, stand, tb.el), ergebnis), h("div.kampfleiste", {}, tonKnopf, !ruhig && weiterKnopf), ende, liste)];
}

function inventarTab() {
  const buehne = h("div"), werte = h("ul.minis"), faecher = h("div"), probe = {}; // probe: nur angesehen, nicht im Besitz
  const male = () => {
    const p = spieler(), inv = inventar(), an = getragen(), items = { ...an, ...probe };
    buehne.replaceChildren(avatarBild({ ...angezogen(p.avatar, items), stein: p.avatar.stein }, p.name, { ganz: true, lebendig: true, drehbar: true }));
    werte.replaceChildren(...SKILLS.map((x) => h("li", {}, h("span", {}, x.name), h("b.zahl", {}, p.skills[x.id]), h("span.boost.zahl", {}, p.boost[x.id] ? `+${p.boost[x.id]}` : ""))));
    for (const b of faecher.querySelectorAll("button[data-id]")) b.setAttribute("aria-pressed", items[gegenstand(b.dataset.id).platz] === b.dataset.id);
  };
  const inv = inventar(), n = Object.keys(inv).length;
  faecher.append(...Object.entries(PLAETZE).map(([platz, name]) => h("section", {}, h("h2", {}, name), h("div.faecher", {}, GEGENSTAENDE.filter((x) => x.platz === platz).map((x) => { const stufe = inv[x.id], bild = gegenstandBild(x.id), klasse = x.episch ? ".episch" : "";
    return stufe ? h("button.fach" + klasse, { type: "button", "data-id": x.id, onclick: () => { const nurProbe = platz in probe; delete probe[platz]; trage(x.id, nurProbe || getragen()[platz] !== x.id); male(); } }, bild, h("b", {}, x.name), h("span.klein", {}, boostText(x, stufe)), h("span.klein.leise", {}, (x.episch ? T("Episch", "Epic") : "Normal") + (stufe > 1 ? T(`, Stufe ${stufe}`, `, tier ${stufe}`) : "")))
      : anprobe() ? h("button.fach.probe" + klasse, { type: "button", "data-id": x.id, onclick: () => { if (probe[platz] === x.id) delete probe[platz]; else probe[platz] = x.id; male(); } }, bild, h("b", {}, x.name), h("span.klein.leise", {}, T("Noch nicht gefunden, nur Anprobe", "Not found yet, preview only")))
      : h("div.fach.fehlt" + klasse, {}, bild, h("b", {}, T("Noch nicht gefunden", "Not found yet")), h("span.klein.leise", {}, x.episch ? T("Episch", "Epic") : "Normal")); })))));
  faecher.children[0].querySelector("h2").after(h("p.leise", { style: "margin-top:6px" }, T(`Etage ${KLEIDUNGSETAGE + 1} in jedem Dungeon bringt beim ersten Sieg ein Kleidungsstück. Ohne Fund trägst du den blauen Hoodie.`, `Floor ${KLEIDUNGSETAGE + 1} of every dungeon drops a piece of clothing on your first win. Until then you wear the blue hoodie.`)));
  faecher.prepend(steinSammlung(male)); faecher.append(anprobeSchalter());
  male();
  return [h("p.lage", {}, n ? T(`${n} von ${GEGENSTAENDE.length} Gegenständen gefunden. Tippe einen an, um ihn anzulegen oder abzulegen.`, `${n} of ${GEGENSTAENDE.length} items found. Tap one to equip or unequip it.`) : T("Noch leer. Gewinne Kämpfe im Dungeon, jeder erste Sieg bringt einen Gegenstand.", "Still empty. Win fights in the dungeon, every first win brings an item.")),
    h("div.inventar", {}, h("div.buehne", {}, buehne, h("p.klein.leise", {}, T("Zum Drehen ziehen", "Drag to rotate")), werte), faecher)];
}

/* ---------- Arena gegen echte Gegner und Rangliste (Vorschau, bis es eine Online-Version gibt) ---------- */
// Bilanz aus Kämpfen gegen andere Spieler. Bleibt leer, solange es keinen Server für Mitspieler gibt.
const arenaBilanz = () => { const b = speicher("arenabilanz", {}) || {}; return { siege: Math.max(0, b.siege | 0), niederlagen: Math.max(0, b.niederlagen | 0) }; };
const kampfkraft = (p) => SKILLS.reduce((x, { id }) => x + p.skills[id], 0);
const quote = (b) => b.siege + b.niederlagen ? Math.round(b.siege / (b.siege + b.niederlagen) * 100) + " %" : "–";

function arenaBereich() {
  const p = spieler(), b = arenaBilanz(), i = levelInfo();
  return [h("header.bereichskopf", {}, h("span.bereichsnr", { "aria-hidden": "true" }, "02"), h("div", {}, h("h1", {}, "Arena"), h("p.leise", {}, T("Hier trittst du später gegen echte Spieler an.", "This is where you will face real players later.")))),
    h("div.arenakarte", {},
      h("div.arenakaempfer", {}, avatarBild(p.avatar, p.name, { breite: 460 }), h("p.klein", {}, h("b", {}, p.name), ` · Level ${i.l}`)),
      h("div.arenavs", { "aria-hidden": "true" }, "VS"),
      h("div.arenagegner", {}, h("span", { "aria-hidden": "true" }, "?"), h("p.klein", {}, T("Gegner wird gesucht", "Opponent to be found")))),
    h("div.kennzahlen", {},
      [[T("Kampfkraft", "Power"), kampfkraft(p)], [T("Siege", "Wins"), b.siege], [T("Niederlagen", "Losses"), b.niederlagen], [T("Siegquote", "Win rate"), quote(b)]]
        .map(([k, v]) => h("div", {}, h("span.klein.leise", {}, k), h("b", {}, String(v))))),
    h("div.knopfreihe", {}, h("button.knopf", { type: "button", disabled: true }, T("Gegner suchen", "Find opponent")), h("a.knopf.leise", { href: "#avatar/skills" }, T("Spezialdisziplin wählen", "Choose specialty"))),
    h("p.hinweis.klein", {}, h("b", {}, T("Bald verfügbar. ", "Coming soon. ")), T("Für Kämpfe gegen andere Spieler braucht die App eine Online-Version, in der sich alle treffen. Bis dahin trainierst du in den Dungeons.", "Fights against other players need an online version of the app where everyone meets. Until then, train in the dungeons.")),
    h("h2.unterkopf", {}, T("So läuft ein Kampf", "How a fight works")),
    h("ul.regeln", {},
      h("li", {}, T("Ihr tretet in allen sechs Skills gegeneinander an. Wer im jeweiligen Skill höher ist, holt die Runde.", "You compete in all six skills. Whoever is higher in a skill wins that round.")),
      h("li", {}, T("Eure Spezialdisziplinen zählen doppelt. Bei Gleichstand entscheidet die Summe aller Skills.", "Your specialties count double. On a tie, the sum of all skills decides.")),
      h("li", {}, T("Jeder Sieg zählt für die Rangliste.", "Every win counts toward the leaderboard.")))];
}

function ranglisteBereich() {
  const p = spieler(), b = arenaBilanz();
  return [h("header.bereichskopf", {}, h("span.bereichsnr", { "aria-hidden": "true" }, "04"), h("div", {}, h("h1", {}, T("Rangliste", "Leaderboard")), h("p.leise", {}, T("Wer die meisten Arena-Kämpfe gewinnt, steht oben.", "Whoever wins the most arena fights is on top.")))),
    h("table.rangliste", {}, h("caption.klein.leise", {}, T("Sortiert nach Siegen in der Arena, bei Gleichstand nach Siegquote", "Sorted by arena wins, ties broken by win rate")),
      h("thead", {}, h("tr", {}, [T("Platz", "Rank"), T("Spieler", "Player"), T("Siege", "Wins"), T("Niederlagen", "Losses"), T("Quote", "Rate")].map((x) => h("th", { scope: "col" }, x)))),
      h("tbody", {}, h("tr.du", {}, h("td", {}, "1"), h("th", { scope: "row" }, h("span.rangname", {}, avatarBild(p.avatar, p.name, { breite: 96 }), p.name)), h("td", {}, String(b.siege)), h("td", {}, String(b.niederlagen)), h("td", {}, quote(b))))),
    h("p.hinweis.klein", {}, h("b", {}, T("Noch bist du allein hier. ", "It’s just you so far. ")), T("Sobald die Arena online ist, erscheinen hier alle Spieler mit ihren Siegen.", "Once the arena is online, every player will appear here with their wins."))];
}
