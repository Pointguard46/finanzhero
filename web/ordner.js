// Lernordner: [Kapiteltitel, [Lektions-IDs in Lernreihenfolge], Stufe]
const ORDNER = [
  { id: "basics", titel: "Basics", text: "Finance, Accounting und Steuern von Grund auf. Hier anfangen.", stufe: "Fundament",
    kapitel: [
      ["Finance", ["anlageklassen", "zinseszins", "inflation", "leitzins", "konjunktur", "diversifikation"], 1],
      ["Accounting", ["abschluss", "buchung", "abgrenzung"], 1],
      ["Steuern", ["einkommensteuer", "kapitalertrag", "unternehmenssteuer"], 1]] },
  { id: "asset-management", titel: "Asset Management", text: "Portfolios bauen, steuern und beurteilen wie ein professioneller Asset Manager.", stufe: "Aufbau",
    kapitel: [
      ["Quantitative Grundlagen", ["renditemasse", "statistik"], 2],
      ["Portfoliotheorie", ["effizienzlinie", "capm", "faktoren", "effizienz"], 2],
      ["Derivate, Währungen, Alternativen", ["futures", "optionen", "optionsstrategien", "wechselkurse", "alternativen"], 2],
      ["Portfoliomanagement in der Praxis", ["anlagepolitik", "risikomass", "performance", "behavioral", "ethik"], 2]] },
  { id: "fixed-income", titel: "Anleihen und Zinsen", text: "Vom ersten Kupon bis zur Absicherung einer Pensionskasse. Das erste Fach mit Rechenaufgaben bis zum Profi-Niveau.", stufe: "Fundament bis Profi",
    kapitel: [
      ["Grundlagen", ["anleihen", "anleihemarkt", "renditearten", "zinskurve"], 1],
      ["Zinsen und Kurven", ["geldmarkt", "spotforward", "duration"], 2],
      ["Kredit und Verbriefung", ["kreditrisiko", "kreditanalyse", "verbriefung"], 2],
      ["Bewertung und Zinsrisiko", ["zinsbaum", "kurvenrisiko", "immunisierung"], 3],
      ["Kreditderivate und Strategien", ["cds", "carry", "fallstudieldi"], 3]] },
  { id: "corporate-finance", titel: "Corporate Finance", text: "Investitionen, Finanzierung, Valuation und Transaktionen.", stufe: "Aufbau",
    kapitel: [
      ["Investieren und finanzieren", ["kapitalwert", "wacc", "kapitalstruktur", "ausschuettung", "umlaufvermoegen"], 2],
      ["Valuation", ["kgv", "multiples", "ddm", "dcf", "dcfpraxis"], 2],
      ["Transaktionen", ["mna", "lbo"], 2]] },
  { id: "accounting", titel: "Accounting", text: "Abschlüsse nach IFRS, HGB und US-GAAP verstehen, vergleichen und hinterfragen.", stufe: "Aufbau",
    kapitel: [
      ["Rechnungslegung im Detail", ["umsatzrealisierung", "vorraete", "anlagevermoegen", "leasing", "latentesteuern", "konzern"], 2],
      ["Finanzanalyse", ["kapitalfluss", "dupont", "kennzahlen", "bilanzqualitaet"], 2]] },
];
