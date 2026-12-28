"use strict";
const main = document.getElementById("inhalt");
const stand = document.getElementById("stand");
const neu = document.getElementById("neu"), neuText = (x) => { neu.querySelector(".neutext").textContent = x; neu.setAttribute("aria-label", x); };
const lektion = (id) => LEKTIONEN.find((l) => l.id === id);

// Baut DOM-Elemente. Texte landen immer als Textknoten, Feed-Inhalte können also kein HTML einschleusen.
function h(tag, attrs, ...kids) {
  const [name, ...cls] = tag.split(".");
  const el = document.createElement(name);
  if (cls.length) el.className = cls.join(" ");
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat().filter((k) => k != null && k !== false));
  return el;
}
const s = (tag, attrs) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

/* ---------- Lernfortschritt (bleibt in diesem Browser gespeichert) ---------- */
let gelernt = new Set();
try { gelernt = new Set(JSON.parse(localStorage.getItem("gelernt") || "[]")); } catch {}
function merke(id) {
  gelernt.add(id);
  try { localStorage.setItem("gelernt", JSON.stringify([...gelernt])); } catch {}
}
const lektionenIn = (o) => o.kapitel.flatMap((k) => k[1]).map(lektion);
const ordnerVon = (id) => ORDNER.find((o) => o.kapitel.some((k) => k[1].includes(id)));
const fertigIn = (o) => lektionenIn(o).filter((l) => gelernt.has(l.id)).length;
const anzahlGelernt = () => LEKTIONEN.filter((l) => gelernt.has(l.id)).length;
// Nächste offene Lektion: zuerst im zuletzt genutzten Ordner, sonst nach Stufen
function naechste(o) {
  const offen = (ls) => ls.find((l) => !gelernt.has(l.id));
  if (o) return offen(lektionenIn(o));
  const zuletzt = ORDNER.find((x) => x.id === speicher("ordner", ""));
  return (zuletzt && offen(lektionenIn(zuletzt))) || offen(LERNSTUFEN.flatMap((x) => stufenLektionen(x.nr)));
}
const mische = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/* ---------- Zeit und Zahlen ---------- */
const uhr = (t) => new Date(t * 1000).toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" });
function wann(t) {
  const min = Math.round((Date.now() / 1000 - t) / 60);
  if (min < 2) return T("gerade eben", "just now");
  if (min < 60) return T(`vor ${min} Min.`, `${min} min ago`);
  const d = new Date(t * 1000), heute = new Date(), gestern = new Date();
  gestern.setDate(heute.getDate() - 1);
  if (d.toDateString() === heute.toDateString()) return T("heute", "today") + `, ${uhr(t)}`;
  if (d.toDateString() === gestern.toDateString()) return T("gestern", "yesterday") + `, ${uhr(t)}`;
  return d.toLocaleDateString(LOC, { weekday: "short", day: "numeric", month: "short" }) + `, ${uhr(t)}`;
}
const tagLang = (iso) => new Date(iso + "T12:00").toLocaleDateString(LOC, { weekday: "long", day: "numeric", month: "long" });
const mitVz = (n, d) => (n > 0 ? "+" : n < 0 ? "−" : "±") + zahl(Math.abs(n), d);
// Bei Renditen zählt der Abstand in Prozentpunkten, sonst die prozentuale Änderung
const quelleName = (q) => EN && q === "EZB" ? "ECB" : q;
const aenderung = (m) => m.prev == null ? null : m.unit === "%" ? { n: m.price - m.prev, text: mitVz(m.price - m.prev, 2) + T(" Pkt.", " pp") } : { n: m.change, text: mitVz(m.change, 1) + PZ };
const farbe = (n) => (n > 0 ? "plus" : n < 0 ? "minus" : "leise");

// Online-Version ohne eigenen Server: seite.py legt News und Kurse als fertige Dateien ab
const STATISCH = document.body.hasAttribute("data-statisch");
async function datei(pfad) {
  const r = await fetch("daten/" + pfad, { cache: "no-cache" });
  if (!r.ok) throw new Error(T("Datei fehlt: ", "Missing file: ") + pfad);
  return r.json();
}
async function api(pfad, opt) {
  if (STATISCH) {
    const url = new URL(pfad, "http://x");
    if (url.pathname === "/api/news") return datei("news.json");
    if (url.pathname !== "/api/tag") return {}; // Aktualisieren: die Dateien werden danach ohnehin neu gelesen
    const days = await datei("tage.json"), tag = url.searchParams.get("datum") || days[0];
    return { days, day: days.includes(tag) ? await datei(`tage/${tag}.json`) : null, loading: false };
  }
  const r = await fetch(pfad, opt);
  if (!r.ok) throw new Error(T("Serverfehler ", "Server error ") + r.status);
  return r.json();
}
const offline = () => STATISCH ? h("div.hinweis", {}, h("b", {}, T("Keine Verbindung.", "No connection.")), h("p", {}, T("Prüfe deine Internetverbindung und lade die Seite neu.", "Check your internet connection and reload the page."))) : h("div.hinweis", {}, h("b", {}, T("Keine Verbindung zum Finanzhero-Server.", "No connection to the Finanzhero server.")), h("p", {}, T("Starte die Datei „Finanzhero starten.command“ und lade die Seite neu. Die Lektionen funktionieren weiterhin.", "Run the file “Finanzhero starten.command” and reload the page. The lessons still work.")));

/* ---------- Heute ---------- */
// Anzeigenamen der Kurse; der Server liefert sie auf Deutsch
const KURSNAME = { "Euro in Dollar": "Euro in dollars", "Gold je Unze": "Gold per ounce", "Öl (Brent)": "Oil (Brent)", "US-Rendite 10 J.": "US 10-year yield", "VIX (Nervosität)": "VIX (fear gauge)" };
const kursName = (m) => EN && KURSNAME[m.name] || m.name;
function marktlage(markets) {
  const m = Object.fromEntries(markets.map((x) => [x.name, x]));
  const verb = (n) => EN ? (n >= 1.5 ? "rose sharply" : n > 0.15 ? "rose" : n >= -0.15 ? "barely moved" : n > -1.5 ? "slipped" : "fell sharply")
    : n >= 1.5 ? "legte kräftig zu" : n > 0.15 ? "legte zu" : n >= -0.15 ? "bewegte sich kaum" : n > -1.5 ? "gab nach" : "verlor deutlich";
  const teil = (x, name) => [`${name} ${verb(x.change)} (`, h("mark", {}, mitVz(x.change, 1) + PZ), ")"];
  const ok = (n) => m[n] && m[n].change != null;
  const out = [];
  if (ok("Dax")) out.push(...teil(m.Dax, T("Der Dax", "The Dax")), ok("S&P 500") ? ", " : ". ");
  if (ok("S&P 500")) out.push(...teil(m["S&P 500"], ok("Dax") ? T("der US-Index S&P 500", "the US S&P 500") : T("Der US-Index S&P 500", "The US S&P 500")), ". ");
  const rest = [[T("Öl", "Oil"), "Öl (Brent)"], ["Gold", "Gold je Unze"], ["Bitcoin", "Bitcoin"]].filter(([, k]) => ok(k)).map(([n, k]) => `${n} ${mitVz(m[k].change, 1)}${PZ}`);
  if (rest.length) out.push(T("Außerdem: ", "Also: ") + rest.join(", ") + ". ");
  if (m["Euro in Dollar"]) out.push(T(`Ein Euro kostet ${zahl(m["Euro in Dollar"].price, 2)} Dollar.`, `One euro buys ${zahl(m["Euro in Dollar"].price, 2)} dollars.`));
  return out;
}

// Linie und Fläche einer Kursreihe, gestreckt auf das Feld
function kursBild(m, W, H, klasse) {
  const ys = m.series.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), x = (i) => i / Math.max(1, ys.length - 1) * W, y = (v) => hi === lo ? H / 2 : H * .94 - (v - lo) / (hi - lo) * H * .86;
  const d = "M" + ys.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("L"), svg = s("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "none", role: "img", "aria-label": T(`${kursName(m)}, Verlauf ein Monat: tiefster Schluss ${zahl(lo, m.digits)}, höchster ${zahl(hi, m.digits)}`, `${kursName(m)}, one month: lowest close ${zahl(lo, m.digits)}, highest ${zahl(hi, m.digits)}`) });
  if (klasse) svg.setAttribute("class", klasse);
  svg.append(s("path", { class: "unter", d: `${d}L${W},${H}L0,${H}Z` }), s("path", { class: "linie", d, "vector-effect": "non-scaling-stroke", "stroke-linejoin": "bevel" }));
  return svg;
}

function kurs(m) {
  const a = aenderung(m), einheit = m.unit === "Punkte" ? "" : m.unit, standard = mitEinheit(zahl(m.price, m.digits), einheit);
  const wert = h("span.wert", {}, standard), name = h("span.name", {}, kursName(m)), svg = kursBild(m, 180, 52);
  svg.addEventListener("pointermove", (e) => {
    const b = svg.getBoundingClientRect(), i = Math.max(0, Math.min(m.series.length - 1, Math.round((e.clientX - b.left) / b.width * (m.series.length - 1))));
    name.textContent = `${kursName(m)}, ${new Date(m.series[i][0] * 1000).toLocaleDateString(LOC, { day: "numeric", month: "short" })}`;
    wert.textContent = mitEinheit(zahl(m.series[i][1], m.digits), einheit);
  });
  svg.addEventListener("pointerleave", () => { name.textContent = kursName(m); wert.textContent = standard; });
  return h(a && a.n < 0 ? "div.kurs.runter" : "div.kurs", {}, name, wert, a && h("span.delta.zahl", {}, a.text), svg);
}

// Aufmacher: Der eigene Avatar kommentiert die Börse. Gute Tage sind hell, schlechte schwarz.
function splash(day, kopf, letzte) {
  const dax = day.markets.find((m) => m.name === "Dax" && m.change != null) || day.markets.find((m) => m.change != null), p = spieler();
  if (!dax) return h("div", {}, kopf, h("p.lage", {}, marktlage(day.markets)));
  const n = dax.change, bild = kursBild(dax, 1000, 280, "gebirge"); bild.style.color = "#2323ff";
  return h(n < 0 ? "section.splash.runter" : "section.splash", { "aria-label": T("Marktlage", "Market overview") }, bild,
    h("div.splashtext", {}, kopf, h("p.riesig", {}, h("small", {}, dax.name), mitVz(n, 1) + PZ),
      h("p.blase", {}, marktlage(day.markets), letzte > 0 && h("span.klein", {}, T(`Gegenüber dem vorherigen Handelstag. Letzter Kurs: ${wann(letzte).replace(/\.$/, "")}.`, `Versus the previous trading day. Last price: ${wann(letzte)}.`)))),
    h("div.splashfigur", {}, avatarBild(p.avatar, p.name, { ganz: true, rahmen: 14.6, breite: 640, dreh: -.45, lebendig: true, pose: n > .15 ? [2.85, 0, -.06, .12] : n < -.15 ? [.15, .1, .42, 0] : [0, 0, 0, 0] })));
}

const zurLektion = (id) => lektion(id) && h("a.zurlektion", { href: "#lernen/" + id }, T("Dazu lernen: ", "Learn more: ") + lektion(id).titel);
const ausblick = (n) => { const o = EN ? n.outlook_en || null : n.outlook; return o && h("p.ausblick", {}, h("b", {}, T("Was das bedeuten könnte: ", "What this could mean: ")), o); };
const ausblickHinweis = () => h("p.klein.leise", {}, T("Der Ausblick beschreibt allgemeine wirtschaftliche Zusammenhänge und wird automatisch nach Stichworten zugeordnet. Er ist keine Prognose zum einzelnen Fall.", "The outlook describes general economic relationships and is assigned automatically by keywords. It is not a forecast for the individual case."));
const extern = (url, ...kids) => h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, ...kids);

async function heute(datum) {
  const { day, days, loading } = await api("/api/tag" + (datum ? "?datum=" + encodeURIComponent(datum) : ""));
  if (!day) return [h("h1", {}, T("Dein Tagesüberblick", "Your daily briefing")), h("div.hinweis", {}, loading ? T("Die neuesten Nachrichten werden gerade geladen. Das dauert ein paar Sekunden.", "Loading the latest news. This takes a few seconds.") : T("Es konnten keine Nachrichten geladen werden. Prüfe deine Internetverbindung und klicke auf „Aktualisieren“.", "No news could be loaded. Check your internet connection and click “Refresh”."))];
  const lern = naechste(), top = EN && day.top_en || day.top;
  const letzte = day.markets.length && Math.max(...day.markets.filter((m) => m.unit === "Punkte").map((m) => m.time));
  return [
    splash(day, h("h1", {}, tagLang(day.date)), letzte),
    h("section.kurse", { "aria-label": "Kurse" }, day.markets.map(kurs)),
    h("div.zwei", {},
      h("section", {}, h("div.titelzeile", {}, h("h2", {}, T("Das Wichtigste des Tages", "Today’s top stories")), days.length > 1 && h("label.klein", {}, T("Früherer Tag ", "Earlier day "), h("select", { onchange: (e) => { location.hash = "heute/" + e.target.value; } }, days.map((d) => h("option", { value: d, selected: d === day.date }, tagLang(d)))))),
        h("ol.themen", {}, top.map((t) => h("li", {},
          h("span.klein.leise", {}, themaName(t.topic)),
          h("h3", { lang: t.lang }, extern(t.url, t.title)),
          t.text && h("p", { lang: t.lang }, t.text),
          ausblick(t),
          h("div.fuss", {}, h("span", {}, `${quelleName(t.source)}, ${wann(t.time)}`),
            t.more.length > 0 && h("span", {}, T("Auch bei ", "Also at "), t.more.flatMap((m, i) => [i ? ", " : "", extern(m.url, quelleName(m.source))])),
            t.lesson && zurLektion(t.lesson))))), top.some((t) => t.outlook) && ausblickHinweis()),
      h("aside.seite", {},
        lern ? [h("h2", {}, T("Heute lernen", "Learn today")), h("h3", {}, lern.titel), h("p", {}, lern.kurz), h("span.klein.leise", {}, T(`${lern.dauer} Minuten`, `${lern.dauer} minutes`)), h("a.knopf", { href: "#lernen/" + lern.id }, T("Lektion starten", "Start lesson"))]
          : [h("h2", {}, T("Alles gelernt", "All done")), h("p", {}, T("Du hast alle Lektionen abgeschlossen. Prüfe dein Wissen jetzt an den Nachrichten.", "You have finished every lesson. Now test your knowledge against the news.")), h("a.knopf", { href: "#lernen" }, T("Lektionen wiederholen", "Review lessons"))])),
  ];
}

/* ---------- News ---------- */
const THEMA_EN = { "Zinsen & Notenbanken": "Rates & central banks", "Börse": "Markets", "Konjunktur": "Economy", "Rohstoffe & Währungen": "Commodities & currencies", "Krypto": "Crypto", "Unternehmen": "Companies", "Sonstiges": "Other" };
const themaName = (t) => EN && THEMA_EN[t] || t;
// Im englischen Modus zeigt die Liste zuerst nur englische Meldungen
const filter = { thema: "", quelle: "", suche: "", zahl: 30, sprache: EN ? "en" : "" };
async function news() {
  const d = await api("/api/news");
  const liste = h("div", { "aria-live": "off" });
  const zeichne = () => {
    const q = filter.suche.toLowerCase();
    const treffer = d.news.filter((n) => (filter.thema === "alle" || (filter.thema ? n.topic === filter.thema : n.topic !== "Sonstiges")) && (!filter.quelle || n.source === filter.quelle) && (!filter.sprache || n.lang === filter.sprache) && (!q || (n.title + " " + n.text).toLowerCase().includes(q)));
    liste.replaceChildren(
      h("p.klein.leise", {}, d.loading ? T("Nachrichten werden geladen …", "Loading news …") : EN ? `${treffer.length} ${treffer.length === 1 ? "story" : "stories"} from the last seven days` : `${treffer.length} ${treffer.length === 1 ? "Meldung" : "Meldungen"} aus den letzten sieben Tagen`),
      ...treffer.slice(0, filter.zahl).map((n) => h("article.meldung", {},
        h("div.klein.leise", {}, h("div", {}, h("b", {}, quelleName(n.source))), wann(n.time)),
        h("div", {}, h("h3", { lang: n.lang }, extern(n.url, n.title)), n.text && h("p", { lang: n.lang }, n.text), ausblick(n),
          h("div.fuss", {}, n.topic !== "Sonstiges" && h("span", {}, themaName(n.topic)), n.lesson && zurLektion(n.lesson))))),
      ...(treffer.length ? [] : [h("div.hinweis", {}, d.loading ? T("Einen Moment noch.", "Just a moment.") : T("Keine Meldung passt zu deiner Auswahl. Ändere Thema, Quelle oder Suchbegriff.", "No story matches your selection. Change the topic, source, language or search term."))]),
      ...(treffer.length > filter.zahl ? [h("button.knopf.leise.mehr", { type: "button", onclick: () => { filter.zahl += 30; zeichne(); } }, T("Mehr anzeigen", "Show more"))] : []));
  };
  const wahl = (key, label, alle, werte, name = (w) => w) => h("select", { "aria-label": label, onchange: (e) => { filter[key] = e.target.value; filter.zahl = 30; zeichne(); } },
    h("option", { value: "" }, alle), werte.map((w) => h("option", { value: w, selected: filter[key] === w }, w === "alle" ? T("Alle Meldungen", "All stories") : name(w))));
  const themen = [...new Set(d.news.map((n) => n.topic))].filter((t) => t !== "Sonstiges").sort((a, b) => themaName(a).localeCompare(themaName(b), SPRACHE)).concat("alle");
  const quellen = [...new Set(d.news.map((n) => n.source))].sort((a, b) => a.localeCompare(b, SPRACHE));
  zeichne();
  return [h("h1", {}, "News"),
    h("div.filter", {}, h("input", { type: "search", "aria-label": T("Nachrichten durchsuchen", "Search news"), placeholder: T("Suchen, z. B. EZB oder Nvidia", "Search, e.g. Fed or Nvidia"), value: filter.suche, oninput: (e) => { filter.suche = e.target.value.trim(); filter.zahl = 30; zeichne(); } }),
      wahl("thema", T("Thema", "Topic"), T("Finanzthemen", "Finance topics"), themen, themaName), wahl("quelle", T("Quelle", "Source"), T("Alle Quellen", "All sources"), quellen, quelleName),
      wahl("sprache", T("Sprache der Meldungen", "Language of stories"), T("Alle Sprachen", "All languages"), ["de", "en"], (w) => ({ de: T("Deutsch", "German"), en: T("Englisch", "English") })[w])),
    d.errors.length > 0 && h("p.klein.leise", {}, T("Zuletzt nicht erreichbar: ", "Recently unreachable: ") + d.errors.join(", ")), liste, ausblickHinweis()];
}

/* ---------- Lernen ---------- */
const balken = (n, von) => h("div.balken", {}, h("i", { style: `width:${n / von * 100}%` }));
// Umschläge der Bände: Grundfarbe, Schriftfarbe und ein Motiv
const UMSCHLAG = { basics: ["#fffaf6", "#17100e"], "asset-management": ["#2323ff", "#ffffff"], "corporate-finance": ["#17100e", "#ffd6c2"], accounting: ["#ff7a4a", "#17100e"], "fixed-income": ["#ffd6c2", "#17100e"] };
function umschlagBild(id) {
  const svg = s("svg", { viewBox: "0 0 200 180", preserveAspectRatio: "xMidYMax slice", "aria-hidden": "true" }), T = "#17100e", W = "#fffaf6", L = "#ffd6c2", B = "#2323ff", O = "#ff7a4a";
  const p = (d, fill, stroke = T, w = 4) => svg.append(s("path", { d, fill, stroke, "stroke-width": w, "stroke-linejoin": "round" }));
  if (id === "basics") { // wachsende Münztürme
    for (const [x, n, f] of [[42, 3, L], [100, 6, O], [160, 10, B]]) for (let i = 0; i < n; i++) { const y = 184 - i * 14, v = [0, 3, -2, 1][i % 4]; p(`M${x - 25 + v},${y - 14}v12a25,8 0 0 0 50,0v-12z`, f); p(`M${x - 25 + v},${y - 14}a25,8 0 0 1 50,0a25,8 0 0 1 -50,0z`, i === n - 1 ? W : f); }
  } else if (id === "asset-management") { // Tortendiagramm mit herausgezogenem Stück
    const R = 78, k = (a, r = R, dx = 0, dy = 0) => `${100 + dx + Math.cos(a) * r},${102 + dy + Math.sin(a) * r}`, stueck = (a, b, f, dx = 0, dy = 0) => { p(`M${100 + dx},${114 + dy}L${k(a, R, dx, dy + 12)}A${R},${R} 0 ${b - a > 3.14 ? 1 : 0} 1 ${k(b, R, dx, dy + 12)}Z`, T); p(`M${100 + dx},${102 + dy}L${k(a, R, dx, dy)}A${R},${R} 0 ${b - a > 3.14 ? 1 : 0} 1 ${k(b, R, dx, dy)}Z`, f); };
    stueck(.5, 2.5, O); stueck(2.5, 4.9, W); stueck(4.9, 5.7, "#8d93ff"); stueck(5.7, 6.783, L, 16, -2);
  } else if (id === "fixed-income") { // Zinswippe: Kurs gegen Rendite
    p("M100,96L138,190H62Z", B); p("M8,128L186,52L192,66L14,142Z", W); p("M100,97m-9,0a9,9 0 1 0 18,0a9,9 0 1 0 -18,0", O);
    p("M18,72h46v44l-46,20z", O); p("M28,86h26M28,99h22", "none"); p("M150,22l26,-14l14,40l-34,16z", T, W);
  } else if (id === "corporate-finance") { // Hochhäuser von unten gesehen
    for (const [a, b, c, e, f] of [[-10, 62, 22, 60, B], [140, 214, 148, 34, O], [56, 146, 82, 4, L]]) { const m = (a + b) / 2; p(`M${a},190L${c},${e}L${c + 34},${e - 8}L${b},190Z`, f); p(`M${m + 12},190L${c + 20},${e - 5}L${c + 34},${e - 8}L${b},190Z`, T); for (let i = 1; i < 8; i++) { const t = i / 8, y = e + (190 - e) * t, l = c + (a - c) * t, q = c + 20 + (m + 12 - c - 20) * t; p(`M${l + 4},${y}L${q - 3},${y - 2}`, "none", T, 3 + t * 5); } }
  } else { // aufgeschlagenes Kontobuch mit T-Konten
    p("M100,66C76,46 34,44 4,56V170C34,158 76,160 100,180C124,160 166,158 196,170V56C166,44 124,46 100,66Z", T); p("M100,58C76,38 38,36 10,48V158C38,148 76,150 100,170Z", W); p("M100,58C124,38 162,36 190,48V158C162,148 124,150 100,170Z", L); p("M100,58V170", "none");
    for (const x of [0, 92]) { p(`M${24 + x},${x ? 76 : 68}L${84 + x},${x ? 68 : 80}`, "none", T, 5); p(`M${54 + x},74V142`, "none", T, 5); for (let i = 0; i < 4; i++) { p(`M${28 + x},${90 + i * 14}h18`, "none", B, 4); p(`M${62 + x},${92 + i * 14}h18`, "none", "#d8481c", 4); } }
  }
  return svg;
}
// Avatar-Tab mit seitlichem Menü: Charakter, Arena, Dungeon, Rangliste
const AVATARMENUE = () => {
  const e = etage(), lv = levelInfo().l;
  return [["charakter", "01", T("Charakter", "Character"), `Level ${lv}`],
    ["arena", "02", "Arena", T("Gegen echte Gegner", "Against real players")],
    ["dungeon", "03", "Dungeon", e >= ALLE_ETAGEN ? T("Alle geschafft", "All cleared") : T(`Dungeon ${Math.floor(e / ETAGEN) + 1}, Etage ${e % ETAGEN + 1}`, `Dungeon ${Math.floor(e / ETAGEN) + 1}, floor ${e % ETAGEN + 1}`)],
    ["rangliste", "04", T("Rangliste", "Leaderboard"), T("Meiste Arena-Siege", "Most arena wins")]];
};
// Lernen-Tab mit seitlichem Menü: Lernen (Lektionen, Fächer, Prüfungen), Training (je Skill) und Lesen (Bücher)
const LERNMENUE = () => [["", "01", T("Lernen", "Learn"), T(`${anzahlGelernt()} von ${LEKTIONEN.length} gelernt`, `${anzahlGelernt()} of ${LEKTIONEN.length} learned`)],
  ["training", "02", "Training", (([a, b]) => T(`${a} von ${b} gelöst`, `${a} of ${b} solved`))(trainingStand())],
  ["lesen", "03", T("Lesen", "Reading"), T(`${BUECHER.length} Bücher`, `${BUECHER.length} books`)]];
function menueRahmen(tab, punkte, aktiv, teile) {
  const menue = h("nav.seitenmenue", { "aria-label": T("Bereiche in diesem Tab", "Sections in this tab") },
      punkte.map(([id, nr, titel, info]) => h("a", { href: "#" + tab + (id && "/" + id), "aria-current": id === aktiv ? "page" : null },
        h("span.bereichsnr", { "aria-hidden": "true" }, nr), h("span", {}, h("b", {}, titel), h("small", {}, info)))));
  // Am Handy liegt das Menü quer: den aktiven Punkt ins Bild schieben
  requestAnimationFrame(() => { const a = menue.querySelector("[aria-current]"); if (a && menue.scrollWidth > menue.clientWidth) menue.scrollLeft = a.offsetLeft - menue.offsetLeft - 8; });
  return [h("div.lernlayout", {}, menue, h("div.lerninhalt", {}, ...teile.filter(Boolean)))];
}
const bereichsKopf = (nr, titel, text) => h("header.bereichskopf", {}, h("span.bereichsnr", { "aria-hidden": "true" }, nr), h("div", {}, h("h1", {}, titel), text && h("p.leise", {}, text)));

function einheitenBereich() {
  const l = naechste(), tests = speicher("tests", {}), o = l && ordnerVon(l.id);
  return [bereichsKopf("01", T("Lernen", "Learn"), T(`${anzahlGelernt()} von ${LEKTIONEN.length} Lektionen abgeschlossen`, `${anzahlGelernt()} of ${LEKTIONEN.length} lessons completed`)),
      balken(anzahlGelernt(), LEKTIONEN.length),
    l ? h("a.naechste", { href: "#lernen/" + l.id }, h("span.klein", {}, anzahlGelernt() ? T("Weiter mit", "Continue with") : T("Starte mit", "Start with"), " · ", o.titel), h("b", {}, l.titel), h("span.klein.leise", {}, `${l.dauer} min · ${l.kurz}`), h("span.knopf", {}, anzahlGelernt() ? T("Weiterlernen", "Continue") : T("Loslegen", "Start")))
      : h("p.naechste", {}, h("b", {}, T("Alle Lektionen gelernt", "All lessons learned")), h("span.klein.leise", {}, T("Wiederhole die Abschlusstests, um sicher zu bleiben.", "Retake the final tests to stay sharp."))),
    wiederholungKarte(),
    lernpfad(),
    h("h2", { style: "margin:30px 0 14px" }, T("Alle Fächer", "All subjects")),
    h("div.baende", {}, ORDNER.map((x) => { const n = fertigIn(x), alle = lektionenIn(x), min = alle.reduce((a, b) => a + b.dauer, 0), [f, tt] = UMSCHLAG[x.id];
      return h("a.band", { href: "#lernen/" + x.id }, h("div.minicover", { style: `--f:${f};--t:${tt}` }, umschlagBild(x.id)),
        h("div", {}, h("span.klein.leise", {}, x.stufe), h("h3", {}, x.titel), balken(n, alle.length), h("span.klein", {}, T(`${n} von ${alle.length} Lektionen · ca. ${min} Min.`, `${n} of ${alle.length} lessons · approx. ${min} min`)), ((tests[x.id] || 0) >= 70 || PRUEFUNGEN.some((p) => p.ordner === x.id && p.ehrentitel && pruefungBestanden(p))) && h("span.fertig", {}, T("Test bestanden", "Test passed")))); })),
    h("p.klein.leise", {}, T("Die Inhalte orientieren sich an Themen des CFA-Programms, sind aber eigenständig geschrieben. Es besteht keine Verbindung zum CFA Institute. Für die Prüfung brauchst du zusätzlich das offizielle Material und viele Übungsaufgaben.", "The content follows topics of the CFA Program but is written independently. There is no affiliation with CFA Institute. For the exam you also need the official material and plenty of practice questions."))];
}
function dungeonBereich() {
  return [bereichsKopf("03", "Dungeon", T("Teste dein Wissen im Kampf und sammle Beute.", "Put your knowledge to the test in battle and collect loot.")), dungeonKarte(), ...dungeonListe()];
}

function ordnerSeite(o) {
  sichere("ordner", o.id);
  const n = fertigIn(o), alle = lektionenIn(o), l = naechste(o), best = speicher("tests", {})[o.id];
  return [
    h("a.klein", { href: "#lernen" }, T("Alle Ordner", "All folders")),
    h("div.titelzeile", { style: "margin-top:14px" }, h("div", {}, h("h1", {}, o.titel), h("p.leise", { style: "margin-top:8px" }, o.text), balken(n, alle.length), h("p.leise", {}, T(`${n} von ${alle.length} Lektionen abgeschlossen`, `${n} of ${alle.length} lessons completed`))),
      l && h("a.knopf", { href: "#lernen/" + l.id }, n ? T("Weiterlernen", "Continue") : T("Ordner starten", "Start folder"))),
    ...o.kapitel.map(([titel, ids, nr]) => h("section.modul", {}, h("div", {}, h("span.klein.leise", {}, T("Stufe ", "Stage ") + nr + ": " + LERNSTUFEN[nr - 1].titel), h("h2", {}, titel), h("p.leise.klein", { style: "margin-top:6px" }, T(`${ids.filter((i) => gelernt.has(i)).length} von ${ids.length} gelernt`, `${ids.filter((i) => gelernt.has(i)).length} of ${ids.length} learned`))),
      lektionsListe(ids))),
    PRUEFUNGEN.some((p) => p.ordner === o.id) ? h("section.modul", {}, h("div", {}, h("h2", {}, T("Prüfungen", "Exams"))), h("div", {}, PRUEFUNGEN.filter((p) => p.ordner === o.id).map(pruefungZeile)))
    : h("section.modul", {}, h("div", {}, h("h2", {}, T("Abschlusstest", "Final test")), best != null && h("p.leise.klein", { style: "margin-top:6px" }, T(`Bestes Ergebnis: ${best} %`, `Best result: ${best}%`))),
      h("div", { style: "padding:0 16px" }, h("p", {}, T(`${TESTFRAGEN} zufällige Fragen aus diesem Ordner, ohne Hilfe. Ab 70 % hast du bestanden.`, `${TESTFRAGEN} random questions from this folder, no help. You pass with 70% or more.`)), h("a.knopf", { href: "#lernen/test-" + o.id, style: "margin-top:14px" }, best == null ? T("Test starten", "Start test") : T("Test wiederholen", "Retake test")))),
  ];
}

const TESTFRAGEN = 12;
// Fragebogen mit Auswertung am Ende, für Tests, Training, Wiederholung und Prüfungen.
// Eine Frage = Quizfrage oder Rechenaufgabe (typ "zahl") + { l: Lektion, key }. Mit "minuten" läuft eine Uhr.
function fragenBlatt({ zurueck, titel, text, fragen, ergebnis, beiErgebnis, neu: nochmal, minuten, lernplan: mitPlan }) {
  const wahl = new Map(), status = h("p", { role: "status" }, T(`0 von ${fragen.length} beantwortet`, `0 of ${fragen.length} answered`)), weiter = h("div.knopfreihe"), lohn = h("div");
  const bloecke = fragen.map((q, i) => {
    const info = h("div.klein", { style: "margin-top:10px" });
    const zaehle = () => { status.textContent = T(`${wahl.size} von ${fragen.length} beantwortet`, `${wahl.size} of ${fragen.length} answered`); };
    if (q.typ === "zahl") {
      const { feld, el } = zahlFeld(q, () => { deuteZahl(feld.value).length ? wahl.set(i, feld.value) : wahl.delete(i); zaehle(); });
      return { el: h("fieldset", {}, h("legend", {}, `${i + 1}. ${q.f} `, h("span.leise.klein", {}, rundung(q))), el, info), info, q, richtig: () => wahl.has(i) && stimmt(q, wahl.get(i)),
        zeige: (ok) => { feld.disabled = true; el.classList.add(ok ? "richtig" : "falsch"); info.append(loesungsweg(q)); } };
    }
    const optionen = mische(q.a.map((a, k) => ({ a, k }))).map(({ a, k }) => ({ k, el: h("label.antwort.wahl", {}, h("input", { type: "radio", name: "f" + i, onchange: () => { wahl.set(i, k); zaehle(); } }), h("span", {}, a)) }));
    return { el: h("fieldset", {}, h("legend", {}, `${i + 1}. ${q.f}`), optionen.map((x) => x.el), info), info, q, richtig: () => wahl.get(i) === q.r,
      zeige: () => optionen.forEach(({ k, el }) => { el.querySelector("input").disabled = true; if (k === q.r) el.classList.add("richtig"); else if (k === wahl.get(i)) el.classList.add("falsch"); }) };
  });
  let warnung = false, vorbei = false;
  const auswerten = (zeitUm) => {
    if (vorbei) return;
    if (minuten && !zeitUm && wahl.size < fragen.length && !warnung) { warnung = true; status.textContent = T(`Noch ${fragen.length - wahl.size} offen. Drück noch einmal, um trotzdem abzugeben.`, `${fragen.length - wahl.size} still open. Press again to submit anyway.`); return; }
    if (!minuten && wahl.size < fragen.length) { const n = fragen.length - wahl.size; status.textContent = n === 1 ? T("Es fehlt noch eine Antwort.", "One answer is still missing.") : T(`Es fehlen noch ${n} Antworten.`, `${n} answers are still missing.`); bloecke.find((_, i) => !wahl.has(i)).el.scrollIntoView({ block: "center" }); return; }
    vorbei = true; zeituhr?.stopp();
    const gut = bloecke.filter((b) => b.richtig()).length, p = Math.round(gut / fragen.length * 100);
    bloecke.forEach(({ zeige: loese, richtig, info, q }) => {
      const ok = richtig(); loese(ok); notiere(q.key, ok);
      info.prepend(h("b", {}, ok ? T("Richtig. ", "Correct. ") : T("Falsch. ", "Wrong. ")), q.typ === "zahl" ? "" : q.e + " ", !ok && h("a.zurlektion", { href: "#lernen/" + q.l.id }, T("Nachlesen: ", "Review: ") + q.l.titel) || "");
    });
    const teile = belohnung(() => { bloecke.forEach(({ q, richtig }) => { if (richtig()) meistere(q.key); }); beiErgebnis?.(p); });
    status.textContent = (zeitUm ? T("Die Zeit ist um. ", "Time is up. ") : "") + ergebnis(gut, p);
    lohn.append(belohnungsZeile(teile) || "", mitPlan ? lernplan(bloecke.filter((b) => !b.richtig()).map((b) => b.q)) : "");
    if (zeitUm) status.scrollIntoView({ block: "center" });
    abgeben.remove(); weiter.append(h("button.knopf", { type: "button", onclick: () => zeige(true) }, nochmal), h("a.knopf.leise", { href: zurueck[0] }, T("Zurück", "Back")));
  };
  const abgeben = h("button.knopf", { type: "button", onclick: () => auswerten(false) }, minuten ? T("Abgeben", "Submit") : T("Auswerten", "Check answers"));
  const zeituhr = minuten ? uhrLeiste(minuten, () => auswerten(true)) : null;
  return [h("article.lektion", {}, h("a.klein", { href: zurueck[0] }, zurueck[1]), h("h1", {}, titel), h("p.kurz", {}, text), zeituhr?.el,
    bloecke.map((b) => b.el), h("div.weiter", {}, status, abgeben, weiter), lohn)];
}
function testSeite(o) {
  const fragen = mische(lektionenIn(o).flatMap((l) => l.quiz.map((q, i) => ({ ...q, l, key: l.id + ":" + i })))).slice(0, TESTFRAGEN);
  return fragenBlatt({ zurueck: ["#lernen/" + o.id, o.titel], titel: T("Abschlusstest ", "Final test: ") + o.titel, text: T(`${fragen.length} Fragen, gemischt aus allen Kapiteln. Nimm dir etwas zum Rechnen dazu.`, `${fragen.length} questions mixed from all chapters. Keep a calculator handy.`), fragen, neu: T("Neuer Test", "New test"),
    ergebnis: (gut, p) => T(`${gut} von ${fragen.length} richtig (${p} %). `, `${gut} of ${fragen.length} correct (${p}%). `) + (p >= 70 ? T("Bestanden.", "Passed.") : T("Noch nicht bestanden. Lies die markierten Lektionen nach und versuch es noch einmal.", "Not passed yet. Review the marked lessons and try again.")),
    beiErgebnis: (p) => { const t = speicher("tests", {}); t[o.id] = Math.max(t[o.id] || 0, p); sichere("tests", t); } });
}

function liniendiagramm({ reihen, x: xName, fmt, marker }, breite) {
  const W = Math.max(260, breite), H = 250, o = 10, u = 42, farben = ["var(--s1)", "var(--s2)"];
  const alle = reihen.flatMap((r) => r[1]), xs = alle.map((p) => p[0]), ys = alle.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let lo = Math.min(0, ...ys), hi = Math.max(0, ...ys);
  // Runde Achsenschritte: 1, 2, 2,5 oder 5 mal Zehnerpotenz
  const roh = (hi - lo || 1) / 4, pot = 10 ** Math.floor(Math.log10(roh)), schritt = [1, 2, 2.5, 5, 10].map((f) => f * pot).find((v) => v >= roh);
  lo = Math.floor(lo / schritt) * schritt; hi = Math.ceil(hi / schritt) * schritt || schritt;
  const stellen = schritt >= 1 && schritt % 1 === 0 ? 0 : schritt >= 0.1 && Math.abs(schritt * 10 % 1) < 1e-9 ? 1 : 2;
  const ticks = []; for (let v = lo; v <= hi + schritt / 2; v += schritt) ticks.push(v);
  const achse = (v) => zahl(Math.abs(v) < 1e-9 ? 0 : v, stellen);
  const l = Math.max(...ticks.map((v) => achse(v).length)) * 7.2 + 12, r = 12;
  const X = (v) => l + (v - x0) / (x1 - x0) * (W - l - r), Y = (v) => o + (hi - v) / (hi - lo) * (H - o - u);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, height: H, role: "img", "aria-label": reihen.map((q) => q[0]).join(T(" und ", " and ")) + T(" nach ", " by ") + xName });
  const text = (x, y, t, anker) => { const e = s("text", { x, y, "text-anchor": anker }); e.textContent = t; svg.append(e); };
  for (const v of ticks) { svg.append(s("line", { x1: l, x2: W - r, y1: Y(v), y2: Y(v), stroke: "var(--linie)", "stroke-width": 1 })); text(l - 8, Y(v) + 4, achse(v), "end"); }
  const anz = Math.min(5, x1 - x0); for (let i = 0; i <= anz; i++) { const v = x0 + (x1 - x0) * i / anz, g = (x1 - x0) >= 5 ? Math.round(v) : v; text(X(g), H - u + 18, zahl(g, g % 1 ? 1 : 0), "middle"); }
  text((l + W - r) / 2, H - 4, xName, "middle");
  if (marker != null && marker >= x0 && marker <= x1) svg.append(s("line", { x1: X(marker), x2: X(marker), y1: o, y2: H - u, stroke: "var(--leise)", "stroke-width": 1, "stroke-dasharray": "4 4" }));
  reihen.forEach(([, p], i) => svg.append(s("path", { d: "M" + p.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join("L"), fill: "none", stroke: farben[i], "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" })));
  const faden = s("line", { y1: o, y2: H - u, stroke: "var(--leise)", "stroke-width": 1, visibility: "hidden" });
  const punkte = reihen.map((_, i) => s("circle", { r: 4.5, fill: farben[i], stroke: "var(--grund)", "stroke-width": 2, visibility: "hidden" }));
  svg.append(faden, ...punkte);
  const tipp = h("div.tipp", { hidden: true }), box = h("div.chart", {});
  const zeige = (an) => { tipp.hidden = !an; [faden, ...punkte].forEach((e) => e.setAttribute("visibility", an ? "visible" : "hidden")); };
  svg.addEventListener("pointermove", (e) => {
    const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) / b.width * W, p0 = reihen[0][1];
    let k = 0; p0.forEach((p, i) => { if (Math.abs(X(p[0]) - px) < Math.abs(X(p0[k][0]) - px)) k = i; });
    const cx = X(p0[k][0]); faden.setAttribute("x1", cx); faden.setAttribute("x2", cx);
    punkte.forEach((c, i) => { c.setAttribute("cx", cx); c.setAttribute("cy", Y(reihen[i][1][k][1])); });
    tipp.replaceChildren(h("div.leise", {}, `${xName}: ${zahl(p0[k][0], p0[k][0] % 1 ? 1 : 0)}`), ...reihen.map(([n, p]) => h("div", {}, n + ": ", h("b", {}, fmt(p[k][1])))));
    zeige(true);
    const links = cx / W * b.width; tipp.style.top = "36px";
    tipp.style.left = Math.max(0, Math.min(b.width - tipp.offsetWidth, links + 12 + tipp.offsetWidth > b.width ? links - 12 - tipp.offsetWidth : links + 12)) + "px";
  });
  svg.addEventListener("pointerleave", () => zeige(false));
  box.append(h("div.legende", {}, reihen.map(([n], i) => h("span", {}, h("i", { style: "background:" + farben[i] }), n))), svg, tipp);
  return box;
}

function rechner(r) {
  const v = {}, werte = h("dl.werte"), satz = h("p", { "aria-live": "polite" }), bild = h("div"), tab = h("div.tabelle"), det = h("details", {}, h("summary", {}, T("Werte als Tabelle", "Values as table")), tab);
  const zeichne = () => {
    const e = r.rechne(v);
    werte.replaceChildren(...e.werte.map(([a, b]) => h("div", {}, h("dt", {}, a), h("dd", {}, b))));
    satz.textContent = e.satz;
    det.hidden = !e.chart;
    if (!e.chart) return;
    bild.replaceChildren(liniendiagramm(e.chart, bild.clientWidth || 640));
    const c = e.chart;
    tab.replaceChildren(h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, c.x), c.reihen.map((q) => h("th", {}, q[0])))),
      h("tbody", {}, c.reihen[0][1].map((p, i) => h("tr", {}, h("td", {}, zahl(p[0], p[0] % 1 ? 1 : 0)), c.reihen.map((q) => h("td", {}, c.fmt(q[1][i][1]))))))));
  };
  const felder = r.felder.map(([key, label, min, max, step, start, einheit]) => {
    v[key] = start;
    const st = (String(step).split(".")[1] || "").length, zeig = () => mitEinheit(zahl(v[key], st), einheit), out = h("output", {}, zeig());
    return h("label.feld", {}, h("span", {}, label, out), h("input", { type: "range", min, max, step, value: start, oninput: (e) => { v[key] = +e.target.value; out.textContent = zeig(); zeichne(); } }));
  });
  const el = h("div.rechner", {}, h("div.felder", {}, felder), werte, satz, bild, det);
  new ResizeObserver(zeichne).observe(el);
  return el;
}

function quiz(l, versuche) {
  const richtig = new Set();
  return l.quiz.map((q, i) => {
    const info = h("p", { "aria-live": "polite", style: "margin-top:10px" });
    let erster = true;
    const knoepfe = mische(q.a.map((a, k) => ({ a, k }))).map(({ a, k }) => h("button.antwort", { type: "button", onclick: (e) => {
      if (k === q.r) {
        e.currentTarget.classList.add("richtig"); knoepfe.forEach((b) => { b.disabled = true; });
        info.textContent = T("Richtig. ", "Correct. ") + q.e; richtig.add(i);
        const teile = belohnung(() => { if (erster) meistere(l.id + ":" + i); if (richtig.size === l.quiz.length) versuche(true); });
        if (teile.length) info.after(belohnungsZeile(teile));
      } else { erster = false; e.currentTarget.classList.add("falsch"); e.currentTarget.disabled = true; info.textContent = T("Das stimmt nicht. Versuch es noch einmal.", "That’s not right. Try again."); }
    } }, a));
    return h("fieldset", {}, h("legend", {}, q.f), knoepfe, info);
  });
}

function lektionSeite(id) {
  const l = lektion(id);
  if (!l) return [h("h1", {}, T("Diese Lektion gibt es nicht", "This lesson doesn’t exist")), h("p", { style: "margin-top:16px" }, h("a", { href: "#lernen" }, T("Zur Übersicht", "To the overview")))];
  const text = h("div.text"); text.innerHTML = l.inhalt; // eigener, fester Inhalt aus lektionen.js
  const o = ordnerVon(id), alle = lektionenIn(o), folge = alle[alle.indexOf(l) + 1];
  sichere("ordner", o.id);
  const rechnen = aufgabenVon(id), offeneAufgaben = () => rechnen.filter((_, j) => !gemeistert.has(id + "#" + j)).length;
  const status = h("span.leise", { role: "status" }, gelernt.has(id) ? T("Diese Lektion hast du abgeschlossen.", "You have completed this lesson.") : rechnen.length ? T("Löse alle Rechenaufgaben und Fragen, um die Lektion abzuschließen.", "Solve all calculations and questions to complete the lesson.") : T("Beantworte alle Fragen richtig, um die Lektion abzuschließen.", "Answer every question correctly to complete the lesson."));
  let quizFertig = l.quiz.every((_, i) => gemeistert.has(id + ":" + i));
  // Abgeschlossen ist eine Lektion, wenn Quiz und Rechenaufgaben gelöst sind
  const versuche = (quizGerade) => {
    quizFertig ||= quizGerade === true; if (gelernt.has(id)) return;
    const n = offeneAufgaben();
    if (quizFertig && !n) { merke(id); planeLektion(id); status.textContent = T("Geschafft. Die Lektion ist abgeschlossen.", "Done. The lesson is complete."); }
    else if (quizFertig) status.textContent = n === 1 ? T("Es fehlt noch eine Rechenaufgabe.", "One calculation is still missing.") : T(`Es fehlen noch ${n} Rechenaufgaben.`, `${n} calculations are still missing.`);
    else if (!n) status.textContent = T("Jetzt fehlen nur noch die Fragen.", "Only the questions are left.");
  };
  return [h("article.lektion", {},
    h("a.klein", { href: "#lernen/" + o.id }, `${o.titel}: ${o.kapitel.find((k) => k[1].includes(id))[0]}`),
    h("h1", {}, l.titel), h("p.kurz", {}, l.kurz), text,
    h("section.block", {}, h("h2", {}, T("Die Formel", "The formula")), h("div.formel", {}, l.formel.map((f) => /[=≈→]/.test(f) && !/^(r|g|E|rₑ|a, b|S|X₁|z) ?[,=]? ?(=|,|Working)/.test(f) ? h("b", {}, f) : h("span.klein.leise", {}, f)))),
    l.rechner && h("section.block", {}, h("h2", {}, l.rechner.titel), rechner(l.rechner)),
    rechnen.length > 0 && aufgabenBlock(id, versuche),
    buchTipp(id),
    h("section.block", {}, h("h2", {}, T("Teste dich", "Test yourself")), quiz(l, versuche)),
    h("div.weiter", {}, status, folge ? h("a.knopf", { href: "#lernen/" + folge.id }, T("Weiter: ", "Next: ") + folge.titel) : h("a.knopf", { href: "#lernen/" + (PRUEFUNGEN.some((p) => p.ordner === o.id) ? "pruefung-" + PRUEFUNGEN.findLast((p) => p.ordner === o.id).id : "test-" + o.id) }, T("Zum Abschlusstest", "To the final test"))))];
}

const istAvatarSeite = (arg) => ["charakter", "avatar", "profil", "inventar", "skills", "arena", "rangliste"].includes(arg) || /^(dungeon|duell)(-|$)/.test(arg);
function avatarRoute(arg = "") {
  const teil = (id, ...inhalt) => menueRahmen("avatar", AVATARMENUE(), id, inhalt.flat());
  if (arg === "neu" && (TESTVERSION || istNeu())) return erstellenSeite();
  if (arg === "arena") return teil("arena", arenaBereich());
  if (arg === "rangliste") return teil("rangliste", ranglisteBereich());
  if (/^(dungeon|duell)(-|$)/.test(arg)) {
    const [, art, zahl] = /^(dungeon|duell)-(\d{1,2})$/.exec(arg) || [], n = zahl - 1;
    if (art === "duell" && n >= 0 && n < ALLE_ETAGEN) return duellSeite(n); // Kampf in voller Breite
    return teil("dungeon", art === "dungeon" && n >= 0 && n < DUNGEONS.length ? dungeonSeite(n) : dungeonBereich());
  }
  const skill = SKILLS.find((x) => "training-" + x.id === arg);
  return teil("charakter", skill ? trainingSeite(skill) : charakterSeite(arg === "inventar" || arg === "skills" ? arg : "avatar"));
}
function lernRoute(arg = "") {
  const teil = (id, inhalt) => menueRahmen("lernen", LERNMENUE(), id, inhalt), skill = SKILLS.find((x) => "training-" + x.id === arg);
  return arg === "lesen" ? teil("lesen", lesenSeite()) : skill ? teil("training", trainingSeite(skill, "lernen")) : /^training(-|$)/.test(arg) ? teil("training", trainingBereich()) : teil("", lernInhalt(arg));
}
function lernInhalt(arg = "") {
  if (arg === "" || arg === "einheiten") return einheitenBereich();
  const pr = PRUEFUNGEN.find((x) => "pruefung-" + x.id === arg);
  if (pr) return pruefungSeite(pr);
  if (arg === "wiederholen") return wiederholenSeite();
  if (/^stufe-[123]$/.test(arg)) return stufenSeite(+arg.slice(6));
  const o = ORDNER.find((x) => x.id === arg), t = ORDNER.find((x) => "test-" + x.id === arg);
  return o ? ordnerSeite(o) : t ? testSeite(t) : lektionSeite(arg);
}

/* ---------- Navigation und Aktualisierung ---------- */
let lauf = 0;
async function zeige(springen) {
  const [bereich = "", arg] = location.hash.slice(1).split("/");
  if (bereich === "lesen") return location.replace("#lernen/lesen"); // Lesen war früher ein eigener Tab
  if (bereich === "lernen" && arg && istAvatarSeite(arg)) return location.replace("#avatar/" + arg); // alte Adressen aus der Zeit vor dem Avatar-Tab
  const seite = ["heute", "news", "avatar", "lernen"].includes(bereich) ? bereich : "heute", nr = ++lauf;
  document.querySelectorAll(".kopf nav a").forEach((a) => a.getAttribute("href") === "#" + seite ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  let teile;
  // Neue Spieler erstellen zuerst ihre Figur
  const neuHier = istNeu(); if (neuHier && !springen && main.querySelector(".erstellen")) return; document.body.classList.toggle("erstellt-gerade", neuHier);
  try { teile = neuHier ? erstellenSeite() : seite === "heute" ? await heute(arg) : seite === "news" ? await news() : seite === "avatar" ? avatarRoute(arg) : lernRoute(arg); }
  catch (e) { console.error(e); teile = [offline()]; }
  if (nr !== lauf) return; // inzwischen wurde woanders hin gewechselt
  main.replaceChildren(...teile.filter(Boolean));
  document.title = ((["avatar", "lernen"].includes(seite) || neuHier) && main.querySelector("h1") ? main.querySelector("h1").textContent : (EN ? { heute: "Today", news: "News", avatar: "Avatar", lernen: "Learn" } : { heute: "Heute", news: "News", avatar: "Avatar", lernen: "Lernen" })[seite]) + " | Finanzhero";
  if (springen) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
}

let bekannt = null;
async function pruefe() {
  let d;
  try { d = await api("/api/news"); } catch { stand.textContent = "Offline"; return; }
  stand.textContent = d.updated ? T(`Stand ${uhr(d.updated)}`, `Updated ${uhr(d.updated)}`) : T("Lädt …", "Loading …");
  if (d.updated !== bekannt) {
    const erste = bekannt === null; bekannt = d.updated;
    // Wer gerade liest, sucht oder einen alten Tag ansieht, wird nicht unterbrochen
    if (!erste && /^#?(heute)?$/.test(location.hash) || document.querySelector(".hinweis") && !/^#(lernen|avatar)/.test(location.hash)) zeige();
  }
  if (d.loading) setTimeout(pruefe, 1500);
}
neu.addEventListener("click", async () => {
  neu.disabled = true; neuText(T("Lädt …", "Loading …"));
  try { await api("/api/aktualisieren", { method: "POST" }); await pruefe(); if (!/^#(lernen|avatar)/.test(location.hash)) await zeige(); }
  catch { stand.textContent = "Offline"; }
  neu.disabled = false; neuText(T("Aktualisieren", "Refresh"));
});
addEventListener("hashchange", () => zeige(true));
// Feste Texte aus index.html in der gewählten Sprache
if (EN) {
  neuText("Refresh");
  document.querySelectorAll(".kopf nav a").forEach((a) => { a.textContent = { "#heute": "Today", "#news": "News", "#avatar": "Avatar", "#lernen": "Learn" }[a.getAttribute("href")]; });
  document.querySelector("nav").setAttribute("aria-label", "Sections");
  document.getElementById("fuss").textContent = "Finanzhero explains and informs. This is not investment advice. Prices from Yahoo Finance, partly delayed. News belongs to the linked outlets.";
}
document.querySelectorAll("[data-sprache]").forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.sprache === SPRACHE)); b.addEventListener("click", () => setzeSprache(b.dataset.sprache)); });
zeige(); pruefe(); setInterval(pruefe, 60000);

// Höhe der klebenden Kopfzeile, damit fixierte Elemente direkt darunter stehen bleiben
{ const kopf = document.querySelector(".kopf"); new ResizeObserver(() => document.documentElement.style.setProperty("--kopfhoehe", kopf.offsetHeight + "px")).observe(kopf); }
