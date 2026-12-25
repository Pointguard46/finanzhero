// Learning folders: [chapter title, [lesson IDs in learning order], stage]
const ORDNER = [
  { id: "basics", titel: "Basics", text: "Finance, accounting and tax from the ground up. Start here.", stufe: "Foundation",
    kapitel: [
      ["Finance", ["anlageklassen", "zinseszins", "inflation", "leitzins", "konjunktur", "diversifikation"], 1],
      ["Accounting", ["abschluss", "buchung", "abgrenzung"], 1],
      ["Tax", ["einkommensteuer", "kapitalertrag", "unternehmenssteuer"], 1]] },
  { id: "asset-management", titel: "Asset Management", text: "Build, manage and evaluate portfolios like a professional asset manager.", stufe: "Core",
    kapitel: [
      ["Quantitative basics", ["renditemasse", "statistik"], 2],
      ["Portfolio theory", ["effizienzlinie", "capm", "faktoren", "effizienz"], 2],
      ["Derivatives, currencies, alternatives", ["futures", "optionen", "optionsstrategien", "wechselkurse", "alternativen"], 2],
      ["Portfolio management in practice", ["anlagepolitik", "risikomass", "performance", "behavioral", "ethik"], 2]] },
  { id: "fixed-income", titel: "Bonds and interest rates", text: "From your first coupon to hedging a pension fund. The first subject with calculations all the way to pro level.", stufe: "Foundation to pro",
    kapitel: [
      ["Basics", ["anleihen", "anleihemarkt", "renditearten", "zinskurve"], 1],
      ["Rates and curves", ["geldmarkt", "spotforward", "duration"], 2],
      ["Credit and securitisation", ["kreditrisiko", "kreditanalyse", "verbriefung"], 2],
      ["Valuation and rate risk", ["zinsbaum", "kurvenrisiko", "immunisierung"], 3],
      ["Credit derivatives and strategies", ["cds", "carry", "fallstudieldi"], 3]] },
  { id: "corporate-finance", titel: "Corporate Finance", text: "Investment, financing, valuation and transactions.", stufe: "Core",
    kapitel: [
      ["Investing and financing", ["kapitalwert", "wacc", "kapitalstruktur", "ausschuettung", "umlaufvermoegen"], 2],
      ["Valuation", ["kgv", "multiples", "ddm", "dcf", "dcfpraxis"], 2],
      ["Transactions", ["mna", "lbo"], 2]] },
  { id: "accounting", titel: "Accounting", text: "Understand, compare and challenge financial statements under IFRS, German GAAP (HGB) and US GAAP.", stufe: "Core",
    kapitel: [
      ["Financial reporting in detail", ["umsatzrealisierung", "vorraete", "anlagevermoegen", "leasing", "latentesteuern", "konzern"], 2],
      ["Financial analysis", ["kapitalfluss", "dupont", "kennzahlen", "bilanzqualitaet"], 2]] },
];
