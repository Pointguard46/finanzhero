// Lesen: empfohlene Finanzbücher, sortiert nach den vier Lernordnern.
// link bleibt leer, bis ein Partnerlink feststeht. Dann erscheint der Knopf "Zum Buch" mit Werbehinweis.
const BUECHER = [
  // Basics
  { id: "psychologie-geld", ordner: "basics", titel: "Über die Psychologie des Geldes", autor: "Morgan Housel", sprache: "Deutsch", stufe: "Einstieg",
    text: "Kurze Kapitel darüber, warum Verhalten beim Geld mehr zählt als Wissen. Geduld, Zinseszins und das Gefühl für „genug“.", lektionen: ["zinseszins", "diversifikation"], link: "" },
  { id: "kommer-etf", ordner: "basics", titel: "Souverän investieren mit Indexfonds und ETFs", autor: "Gerd Kommer", sprache: "Deutsch", stufe: "Einstieg",
    text: "Der deutsche Standard für passives Investieren. Erklärt Kosten, Streuung und Steuern und warum einfache Strategien oft gewinnen.", lektionen: ["anlageklassen", "diversifikation", "kapitalertrag"], link: "" },
  { id: "babylon", ordner: "basics", titel: "Der reichste Mann von Babylon", autor: "George S. Clason", sprache: "Deutsch", stufe: "Einstieg",
    text: "Spargrundsätze als Gleichnisse erzählt. An einem Abend gelesen und ein guter erster Schritt.", lektionen: ["zinseszins"], link: "" },
  { id: "kostolany", ordner: "basics", titel: "Die Kunst über Geld nachzudenken", autor: "André Kostolany", sprache: "Deutsch", stufe: "Einstieg",
    text: "Börsenanekdoten mit zeitlosen Gedanken zu Zinsen, Geldmenge und Massenpsychologie.", lektionen: ["leitzins", "konjunktur", "inflation"], link: "" },
  { id: "graham-statements", ordner: "basics", titel: "The Interpretation of Financial Statements", autor: "Benjamin Graham", sprache: "Englisch", stufe: "Einstieg",
    text: "Ein schmaler Klassiker: Bilanz und GuV Posten für Posten, aus Sicht eines Anlegers.", lektionen: ["abschluss", "buchung"], link: "" },
  // Asset Management
  { id: "intelligent-investieren", ordner: "asset-management", titel: "Intelligent investieren", autor: "Benjamin Graham", sprache: "Deutsch", stufe: "Fortgeschritten",
    text: "Das Grundlagenwerk des Value Investing. Hier stammen Mr. Market und die Sicherheitsmarge her.", lektionen: ["anlagepolitik", "behavioral"], link: "" },
  { id: "random-walk", ordner: "asset-management", titel: "A Random Walk Down Wall Street", autor: "Burton G. Malkiel", sprache: "Englisch", stufe: "Fortgeschritten",
    text: "Warum Märkte schwer zu schlagen sind. Effizienzmarkthypothese, Blasen und Indexfonds anschaulich erklärt.", lektionen: ["effizienz", "faktoren"], link: "" },
  { id: "kahneman", ordner: "asset-management", titel: "Schnelles Denken, langsames Denken", autor: "Daniel Kahneman", sprache: "Deutsch", stufe: "Fortgeschritten",
    text: "Die Denkfehler hinter Behavioral Finance, vom Nobelpreisträger selbst. Ankereffekt, Verlustaversion und Selbstüberschätzung.", lektionen: ["behavioral"], link: "" },
  { id: "bogle", ordner: "asset-management", titel: "The Little Book of Common Sense Investing", autor: "John C. Bogle", sprache: "Englisch", stufe: "Fortgeschritten",
    text: "Der Gründer von Vanguard rechnet vor, wie Kosten die Rendite auffressen.", lektionen: ["performance", "anlagepolitik"], link: "" },
  { id: "fabozzi", ordner: "asset-management", titel: "Bond Markets, Analysis, and Strategies", autor: "Frank J. Fabozzi", sprache: "Englisch", stufe: "Profi",
    text: "Das Lehrbuch zu Anleihen: Bewertung, Zinskurve, Duration und Kreditrisiko.", lektionen: ["anleihen", "zinskurve", "duration", "kreditrisiko"], link: "" },
  { id: "hull", ordner: "asset-management", titel: "Options, Futures, and Other Derivatives", autor: "John C. Hull", sprache: "Englisch", stufe: "Profi",
    text: "Die Standardreferenz zu Derivaten, von Forwards bis Black-Scholes.", lektionen: ["futures", "optionen", "optionsstrategien"], link: "" },
  { id: "ilmanen", ordner: "asset-management", titel: "Expected Returns", autor: "Antti Ilmanen", sprache: "Englisch", stufe: "Profi",
    text: "Woher Renditen wirklich kommen: Risikoprämien und Faktoren über alle Anlageklassen, mit langen Datenreihen.", lektionen: ["faktoren", "capm", "alternativen"], link: "" },
  { id: "grinold-kahn", ordner: "asset-management", titel: "Active Portfolio Management", autor: "Richard C. Grinold, Ronald N. Kahn", sprache: "Englisch", stufe: "Profi",
    text: "Die Mathematik hinter aktivem Management: Information Ratio, Risikomodelle und Portfoliokonstruktion.", lektionen: ["performance", "risikomass", "effizienzlinie"], link: "" },
  // Corporate Finance
  { id: "barbarians", ordner: "corporate-finance", titel: "Barbarians at the Gate", autor: "Bryan Burrough, John Helyar", sprache: "Englisch", stufe: "Einstieg",
    text: "Die wahre Geschichte der Übernahme von RJR Nabisco. Ein LBO, spannend wie ein Krimi erzählt.", lektionen: ["lbo", "mna"], link: "" },
  { id: "outsiders", ordner: "corporate-finance", titel: "The Outsiders", autor: "William N. Thorndike", sprache: "Englisch", stufe: "Fortgeschritten",
    text: "Acht CEOs, die vor allem eins gut konnten: Kapital klug verteilen. Rückkäufe, Schulden und Übernahmen in der Praxis.", lektionen: ["ausschuettung", "kapitalstruktur"], link: "" },
  { id: "brealey-myers", ordner: "corporate-finance", titel: "Principles of Corporate Finance", autor: "Richard A. Brealey, Stewart C. Myers, Franklin Allen", sprache: "Englisch", stufe: "Fortgeschritten",
    text: "Das klassische Lehrbuch. Kapitalwert, Kapitalkosten, Kapitalstruktur und Ausschüttung gründlich hergeleitet.", lektionen: ["kapitalwert", "wacc", "kapitalstruktur", "ausschuettung"], link: "" },
  { id: "rosenbaum-pearl", ordner: "corporate-finance", titel: "Investment Banking", autor: "Joshua Rosenbaum, Joshua Pearl", sprache: "Englisch", stufe: "Fortgeschritten",
    text: "Bewertung so, wie Banken sie machen: Multiples, DCF, LBO und M&A-Prozess Schritt für Schritt.", lektionen: ["multiples", "dcf", "mna", "lbo"], link: "" },
  { id: "damodaran", ordner: "corporate-finance", titel: "Investment Valuation", autor: "Aswath Damodaran", sprache: "Englisch", stufe: "Profi",
    text: "Das umfassende Werk zur Unternehmensbewertung vom bekanntesten Bewertungsprofessor.", lektionen: ["dcf", "ddm", "multiples", "kgv"], link: "" },
  { id: "mckinsey-valuation", ordner: "corporate-finance", titel: "Valuation", autor: "Tim Koller, Marc Goedhart, David Wessels", sprache: "Englisch", stufe: "Profi",
    text: "Das Bewertungshandbuch aus der Beratungspraxis. Stark beim sauberen DCF und bei den Kapitalkosten.", lektionen: ["dcfpraxis", "wacc", "dcf"], link: "" },
  // Accounting
  { id: "buffett-statements", ordner: "accounting", titel: "Warren Buffett and the Interpretation of Financial Statements", autor: "Mary Buffett, David Clark", sprache: "Englisch", stufe: "Einstieg",
    text: "Woran man in Abschlüssen ein Unternehmen mit dauerhaftem Vorteil erkennt. Kurz und leicht verständlich.", lektionen: ["kennzahlen", "dupont"], link: "" },
  { id: "coenenberg", ordner: "accounting", titel: "Jahresabschluss und Jahresabschlussanalyse", autor: "Adolf G. Coenenberg, Axel Haller, Wolfgang Schultze", sprache: "Deutsch", stufe: "Profi",
    text: "Das deutsche Standardwerk zu HGB und IFRS, von der Bilanzierung bis zur Analyse.", lektionen: ["umsatzrealisierung", "anlagevermoegen", "latentesteuern", "konzern", "kennzahlen"], link: "" },
  { id: "fridson", ordner: "accounting", titel: "Financial Statement Analysis", autor: "Martin Fridson, Fernando Alvarez", sprache: "Englisch", stufe: "Fortgeschritten",
    text: "Abschlüsse kritisch lesen: Kapitalfluss, Kennzahlen und typische Verzerrungen.", lektionen: ["kapitalfluss", "kennzahlen", "dupont"], link: "" },
  { id: "shenanigans", ordner: "accounting", titel: "Financial Shenanigans", autor: "Howard M. Schilit u. a.", sprache: "Englisch", stufe: "Profi",
    text: "Die Tricks der Bilanzkosmetik mit echten Fällen, und wie du sie erkennst.", lektionen: ["bilanzqualitaet", "umsatzrealisierung", "kapitalfluss"], link: "" },
];
const STUFEN = ["Einstieg", "Fortgeschritten", "Profi"];
const stufeName = (x) => EN ? { Einstieg: "Beginner", Fortgeschritten: "Advanced", Profi: "Pro" }[x] : x;
const spracheName = (x) => EN ? { Deutsch: "German", Englisch: "English" }[x] : x;
// Englische Fassung: [Originaltitel oder null, Beschreibung]
const BUECHER_EN = {
  "psychologie-geld": ["The Psychology of Money", "Short chapters on why behaviour matters more than knowledge with money. Patience, compounding and a feel for “enough”."],
  "kommer-etf": [null, "The German standard work on passive investing. Covers costs, diversification and taxes, and why simple strategies often win. Available in German only."],
  "babylon": ["The Richest Man in Babylon", "Saving principles told as parables. Read in one evening and a good first step."],
  "kostolany": [null, "Stock market anecdotes with timeless thoughts on interest rates, money supply and crowd psychology. A German classic."],
  "graham-statements": [null, "A slim classic: the balance sheet and income statement line by line, from an investor’s point of view."],
  "intelligent-investieren": ["The Intelligent Investor", "The foundation of value investing. This is where Mr. Market and the margin of safety come from."],
  "random-walk": [null, "Why markets are hard to beat. The efficient market hypothesis, bubbles and index funds, clearly explained."],
  "kahneman": ["Thinking, Fast and Slow", "The thinking errors behind behavioral finance, from the Nobel laureate himself. Anchoring, loss aversion and overconfidence."],
  "bogle": [null, "The founder of Vanguard shows how costs eat into returns."],
  "fabozzi": [null, "The textbook on bonds: valuation, the yield curve, duration and credit risk."],
  "hull": [null, "The standard reference on derivatives, from forwards to Black-Scholes."],
  "ilmanen": [null, "Where returns really come from: risk premia and factors across all asset classes, with long data series."],
  "grinold-kahn": [null, "The mathematics behind active management: information ratio, risk models and portfolio construction."],
  "barbarians": [null, "The true story of the RJR Nabisco takeover. An LBO told like a thriller."],
  "outsiders": [null, "Eight CEOs who were above all good at one thing: allocating capital wisely. Buybacks, debt and acquisitions in practice."],
  "brealey-myers": [null, "The classic textbook. Net present value, cost of capital, capital structure and payout derived thoroughly."],
  "rosenbaum-pearl": [null, "Valuation the way banks do it: multiples, DCF, LBO and the M&A process step by step."],
  "damodaran": [null, "The comprehensive work on company valuation from the best-known valuation professor."],
  "mckinsey-valuation": [null, "The valuation handbook from consulting practice. Strong on a clean DCF and the cost of capital."],
  "buffett-statements": [null, "How to spot a company with a lasting advantage in its financial statements. Short and easy to follow."],
  "coenenberg": [null, "The German standard work on HGB and IFRS, from accounting to analysis. Available in German only."],
  "fridson": [null, "Reading financial statements critically: cash flow, ratios and typical distortions."],
  "shenanigans": [null, "The tricks of creative accounting with real cases, and how to spot them."],
};
if (EN) for (const b of BUECHER) { const [titel, text] = BUECHER_EN[b.id] || []; if (titel) { b.titel = titel; b.sprache = "Englisch"; } if (text) b.text = text; }

// Merkliste und Gelesen-Status werden im Spielstand gesichert
const leseStand = () => { const v = speicher("lesen", {}); return { merk: Array.isArray(v.merk) ? v.merk : [], gelesen: Array.isArray(v.gelesen) ? v.gelesen : [] }; };
function schalteBuch(liste, id) {
  const st = leseStand(), l = new Set(st[liste]);
  l.has(id) ? l.delete(id) : l.add(id);
  st[liste] = [...l]; sichere("lesen", st);
  return l.has(id);
}

// Umschlag: Farbe vom Ordner, Rasterpunkte, Tempolinien, Titel in großen Lettern
function buchUmschlag(b, klein) {
  const [f, t] = UMSCHLAG[b.ordner], n = BUECHER.indexOf(b);
  const svg = s("svg", { viewBox: "0 0 100 140", preserveAspectRatio: "none", "aria-hidden": "true" });
  for (let i = 0; i < 9; i++) { const w = (i * 37 + n * 11) % 9 + 2, a = -40 + i * 18 + (n % 5) * 3; svg.append(s("path", { d: `M50,${96 - n % 3 * 8}L${a},140L${a + w},140Z`, fill: t, opacity: ".16" })); }
  for (let y = 0; y < 6; y++) for (let x = 0; x < 9; x++) svg.append(s("circle", { cx: 6 + x * 11 + (y % 2) * 5.5, cy: 8 + y * 9, r: Math.max(.3, 2.6 - y * .45), fill: t, opacity: ".22" }));
  return h(klein ? "div.buchdeckel.klein" : "div.buchdeckel", { style: `--f:${f};--t:${t}` }, svg, h("span", {}, stufeName(b.stufe)), h("b", {}, b.titel), h("i", {}, b.autor));
}

function buchKarte(b, neu) {
  const st = leseStand(), gelesen = st.gelesen.includes(b.id), merk = st.merk.includes(b.id);
  const passt = b.lektionen.map(lektion).filter(Boolean);
  return h("article.buch" + (gelesen ? ".gelesen" : ""), {},
    buchUmschlag(b),
    h("div.buchtext", {},
      h("h3", {}, b.titel), h("p.klein.leise", {}, `${b.autor} · ${spracheName(b.sprache)}`),
      h("p", {}, b.text),
      passt.length > 0 && h("p.klein.passt", {}, T("Passt zu: ", "Goes with: "), ...passt.flatMap((l, i) => [i ? ", " : "", h("a", { href: "#lernen/" + l.id }, l.titel)])),
      h("div.buchknoepfe", {},
        b.link && h("a.knopf", { href: b.link, target: "_blank", rel: "sponsored noopener" }, T("Zum Buch*", "To the book*")),
        h("button.knopf.leise", { type: "button", "aria-pressed": String(merk), onclick: () => { schalteBuch("merk", b.id); neu(); } }, merk ? T("Gemerkt", "Saved") : T("Merken", "Save")),
        h("button.knopf.leise", { type: "button", "aria-pressed": String(gelesen), onclick: () => { schalteBuch("gelesen", b.id); neu(); } }, gelesen ? T("Gelesen ✓", "Read ✓") : T("Als gelesen markieren", "Mark as read")))));
}

let leseFilter = "alle";
function lesenSeite() {
  const seite = h("div");
  const neu = () => {
    const st = leseStand(), y = scrollY;
    const filter = [["alle", T("Alle", "All")], ...ORDNER.map((o) => [o.id, o.titel]), ["merk", T(`Merkliste (${st.merk.length})`, `Saved (${st.merk.length})`)]];
    const zeigen = BUECHER.filter((b) => leseFilter === "alle" || (leseFilter === "merk" ? st.merk.includes(b.id) : b.ordner === leseFilter));
    const gruppen = leseFilter === "merk" ? [[T("Gemerkt", "Saved"), zeigen]] : STUFEN.map((x) => [stufeName(x), zeigen.filter((b) => b.stufe === x)]);
    seite.replaceChildren(...[
      h("div.titelzeile", {}, h("div", {}, h("h1", {}, T("Lesen", "Reading")),
        balken(st.gelesen.filter((id) => BUECHER.some((b) => b.id === id)).length, BUECHER.length),
        h("p.leise", {}, T(`${st.gelesen.length} von ${BUECHER.length} Büchern gelesen. Ausgewählte Klassiker zu jedem Lernordner, vom Einstieg bis zum Profi.`, `${st.gelesen.length} of ${BUECHER.length} books read. Selected classics for every learning folder, from beginner to pro.`)))),
      h("div.regalfilter", { role: "group", "aria-label": T("Bücher filtern", "Filter books") }, filter.map(([id, name]) =>
        h("button.knopf.leise", { type: "button", "aria-pressed": String(leseFilter === id), onclick: () => { leseFilter = id; neu(); } }, name))),
      zeigen.length === 0 && h("p.leer", {}, T("Deine Merkliste ist noch leer. Tippe bei einem Buch auf „Merken“.", "Your saved list is empty. Tap “Save” on a book.")),
      ...gruppen.filter(([, l]) => l.length).map(([titel, l]) => h("section.regal", {}, h("h2", {}, titel), h("div.buecher", {}, l.map((b) => buchKarte(b, neu))))),
      BUECHER.some((b) => b.link) && h("p.klein.leise", {}, T("* Werbelink: Wenn du über diesen Link kaufst, bekommt Finanzhero eine kleine Provision. Für dich ändert sich der Preis nicht.", "* Affiliate link: if you buy through this link, Finanzhero earns a small commission. The price stays the same for you."))].filter(Boolean));
    requestAnimationFrame(() => scrollTo(0, y));
  };
  neu();
  return [seite];
}

// Kleiner Buchtipp unter einer Lektion
function buchTipp(id) {
  const b = BUECHER.find((x) => x.lektionen[0] === id) || BUECHER.find((x) => x.lektionen.includes(id));
  if (!b) return null;
  return h("section.block.buchtipp", {}, h("h2", {}, T("Zum Weiterlesen", "Further reading")),
    h("a.buchtipplink", { href: "#lesen" }, buchUmschlag(b, true), h("span", {}, h("b", {}, b.titel), h("span.klein.leise", {}, `${b.autor} · ${spracheName(b.sprache)}`), h("span.klein", {}, b.text))));
}
