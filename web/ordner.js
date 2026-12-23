// Lernordner: [Kapiteltitel, [Lektions-IDs in Lernreihenfolge]]
const ORDNER = [
  { id: "basics", titel: "Basics", text: "Finance, Accounting und Steuern von Grund auf. Hier anfangen.", stufe: "Einstieg",
    kapitel: [
      ["Finance", ["anlageklassen", "zinseszins", "inflation", "leitzins", "konjunktur", "diversifikation"]],
      ["Accounting", ["abschluss", "buchung", "abgrenzung"]],
      ["Steuern", ["einkommensteuer", "kapitalertrag", "unternehmenssteuer"]]] },
  { id: "asset-management", titel: "Asset Management", text: "Portfolios bauen, steuern und beurteilen wie ein professioneller Asset Manager.", stufe: "Fortgeschritten bis Profi",
    kapitel: [
      ["Quantitative Grundlagen", ["renditemasse", "statistik"]],
      ["Portfoliotheorie", ["effizienzlinie", "capm", "faktoren", "effizienz"]],
      ["Anleihen und Zinsen", ["anleihen", "zinskurve", "duration", "kreditrisiko"]],
      ["Derivate, Währungen, Alternativen", ["futures", "optionen", "optionsstrategien", "wechselkurse", "alternativen"]],
      ["Portfoliomanagement in der Praxis", ["anlagepolitik", "risikomass", "performance", "behavioral", "ethik"]]] },
  { id: "corporate-finance", titel: "Corporate Finance", text: "Investitionen, Finanzierung, Valuation und Transaktionen.", stufe: "Fortgeschritten bis Profi",
    kapitel: [
      ["Investieren und finanzieren", ["kapitalwert", "wacc", "kapitalstruktur", "ausschuettung", "umlaufvermoegen"]],
      ["Valuation", ["kgv", "multiples", "ddm", "dcf", "dcfpraxis"]],
      ["Transaktionen", ["mna", "lbo"]]] },
  { id: "accounting", titel: "Accounting", text: "Abschlüsse nach IFRS, HGB und US-GAAP verstehen, vergleichen und hinterfragen.", stufe: "Fortgeschritten bis Profi",
    kapitel: [
      ["Rechnungslegung im Detail", ["umsatzrealisierung", "vorraete", "anlagevermoegen", "leasing", "latentesteuern", "konzern"]],
      ["Finanzanalyse", ["kapitalfluss", "dupont", "kennzahlen", "bilanzqualitaet"]]] },
];
