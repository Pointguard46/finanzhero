// Learning folders: [chapter title, [lesson IDs in learning order]]
const ORDNER = [
  { id: "basics", titel: "Basics", text: "Finance, accounting and tax from the ground up. Start here.", stufe: "Beginner",
    kapitel: [
      ["Finance", ["anlageklassen", "zinseszins", "inflation", "leitzins", "konjunktur", "diversifikation"]],
      ["Accounting", ["abschluss", "buchung", "abgrenzung"]],
      ["Tax", ["einkommensteuer", "kapitalertrag", "unternehmenssteuer"]]] },
  { id: "asset-management", titel: "Asset Management", text: "Build, manage and evaluate portfolios like a professional asset manager.", stufe: "Advanced to pro",
    kapitel: [
      ["Quantitative basics", ["renditemasse", "statistik"]],
      ["Portfolio theory", ["effizienzlinie", "capm", "faktoren", "effizienz"]],
      ["Bonds and interest rates", ["anleihen", "zinskurve", "duration", "kreditrisiko"]],
      ["Derivatives, currencies, alternatives", ["futures", "optionen", "optionsstrategien", "wechselkurse", "alternativen"]],
      ["Portfolio management in practice", ["anlagepolitik", "risikomass", "performance", "behavioral", "ethik"]]] },
  { id: "corporate-finance", titel: "Corporate Finance", text: "Investment, financing, valuation and transactions.", stufe: "Advanced to pro",
    kapitel: [
      ["Investing and financing", ["kapitalwert", "wacc", "kapitalstruktur", "ausschuettung", "umlaufvermoegen"]],
      ["Valuation", ["kgv", "multiples", "ddm", "dcf", "dcfpraxis"]],
      ["Transactions", ["mna", "lbo"]]] },
  { id: "accounting", titel: "Accounting", text: "Understand, compare and challenge financial statements under IFRS, German GAAP (HGB) and US GAAP.", stufe: "Advanced to pro",
    kapitel: [
      ["Financial reporting in detail", ["umsatzrealisierung", "vorraete", "anlagevermoegen", "leasing", "latentesteuern", "konzern"]],
      ["Financial analysis", ["kapitalfluss", "dupont", "kennzahlen", "bilanzqualitaet"]]] },
];
