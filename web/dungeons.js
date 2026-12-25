"use strict";
/* Zehn Dungeons mit je fünf Etagen. Etagen sind durchnummeriert von 0 bis 49, jede fünfte ist ein Boss.
   Gegner werden aus festen Werten berechnet und sind deshalb immer gleich. */
const ETAGEN = 5, CHANCE_EPISCH = .2, MAX_STUFE = 3, KLEIDUNGSETAGE = 2;
const D = (name, ton, fokus, text, beute, gegner, boss) => ({ name, ton, fokus, text, beute, gegner, boss });
const DUNGEONS = [
  D("Keller der Kleinsparer", "#6f8a5c", "markt", "Feucht, dunkel und voller vergessener Sparbücher.", "goldklinge", [["Sockengeld-Geist", "geist", 0], ["Münz-Ghul", "zombie", 0], ["Rostgerippe", "skelett", 0], ["Tagesgeld-Mumie", "mumie", 0]],
    { name: "Graf Geiz", art: "Vampir", rolle: "hat seit 300 Jahren keinen Cent ausgegeben", avatar: bossWesen("vampir", 0, { koerper: [["guertel", "#17141c", "#e3ad1d"]] }) }),
  D("Höhle der Haushaltsbücher", "#a8713f", "bilanz", "Jeder Beleg wird hier aufgehoben. Wirklich jeder.", "drachenschal", [["Belegwolf", "werwolf", 0], ["Kassengespenst", "geist", 1], ["Doppelbuch-Echse", "echse", 0], ["Kontenknacker", "schurke", 3]],
    { name: "Garm", art: "Werwolf", rolle: "frisst Belege und alle, die sie suchen", avatar: bossWesen("werwolf", 1, { wesen: { haut: "#2c2a36", haar: "#17141f", auge: "#ff2038", hand: "#2c2a36", muskel: 1.5, arm: 1.35, zeichen: ["narbe"], kleid: ["#2c2a36", "#4a2030", "#17141c", "#08070c"], koerper: [["fellkragen", "#17141f"], ["schweif", "#2c2a36", true], ["guertel", "#4a2f1c", "#e3ad1d"], ["ketten", "#8b8f9c"]] } }) }),
  D("Labyrinth der Steuern", "#b0485a", "steuern", "Hinter jedem Formular wartet noch ein Formular.", "daemonenmaske", [["Freibetrag-Hexe", "hexe", 0], ["Paragrafenritter", "ritter", 0], ["Fristenfresser", "daemon", 0], ["Betriebsprüfer", "schurke", 0]],
    { name: "Generalin Akane", art: "Bösewicht", rolle: "kennt keine Gnade und keine Fristverlängerung", avatar: bossWesen("schurke", 1, { frisur: 1, wesen: { haut: "#f0d9cd", haar: "#b01e2c", haar2: 0, auge: "#ffb52e", schlitz: 1, zeichen: ["ringe", "rune"], kante: "#e3ad1d", koerper: [["rock", "#23203a", "#e3ad1d"], ["stehkragen", "#23203a", "#e3ad1d"], ["epauletten", "#e3ad1d"], ["guertel", "#3c2513", "#e3ad1d"], ["umhang", "#8f1f2c"]], kleid: ["#23203a", "#17141f", "#17141c", "#08070c"] } }) }),
  D("Wüste der Inflation", "#d98a2b", "markt", "Mit jedem Schritt wird dein Wasser teurer.", "phoenixfluegel", [["Preistreiber", "daemon", 0], ["Warenkorb-Mumie", "mumie", 2], ["Sandgolem", "golem", 1], ["Kaufkraftfresser", "echse", 1]],
    { name: "Rasul der Verbrenner", art: "Feuerdämon", rolle: "verbrennt Geld, um sich zu wärmen", avatar: bossWesen("daemon", 0, { frisur: 23, wesen: { haut: "#4a1c1c", hand: "#4a1c1c", runen: "#ff8a1f", zeichenfarbe: "#ff8a1f", muskel: 1.35, arm: 1.25, kleid: ["#4a1c1c", "#1f1b2a", "#17101c", "#08070c"], koerper: [["schweif", "#4a1c1c"], ["guertel", "#17101c", "#ffb52e"], ["flammen"]] } }) }),
  D("Mine der Bilanzen", "#4f7fa8", "bilanz", "Tief unten liegen die stillen Reserven.", "zwillingsklingen", [["Goodwill-Gräber", "zombie", 1], ["Rückstellungsgolem", "golem", 0], ["Abschreiber", "skelett", 1], ["Stille Reserve", "geist", 2]],
    { name: "Der Schwarze Prüfer", art: "Verfluchter Ritter", rolle: "hat noch jede Bilanz zu Fall gebracht", avatar: bossWesen("ritter", 0, { wesen: { kleid: ["#23222d", "#17141c", "#17141c", "#08070c"], hand: "#23222d", auge: "#39d0ff", muskel: 1.3, kopf: [], koerper: [["schulterplatten", "#2f2e3c", "#39d0ff"], ["umhang", "#17305a"], ["guertel", "#17141c", "#39d0ff"], ["rock", "#17305a"]] }, kopf: [["helm", "#23222d", "#39d0ff", "#17305a"]] }) }),
  D("Turm der Zinsen", "#2f9fb8", "risiko", "Je höher du steigst, desto tiefer fallen die Kurse.", "visier", [["Kupon-Vampir", "vampir", 1], ["Zinshexe", "hexe", 1], ["Spreadläufer", "werwolf", 2], ["Inverse Kurve", "schurke", 2]],
    { name: "Doktor Zins", art: "Bösewicht", rolle: "experimentiert mit fremdem Geld", avatar: bossWesen("schurke", 0, { frisur: 0, wesen: { haut: "#b9c4d6", haar: "#f2f4ff", haar2: 0, auge: "#39d0ff", mund: "reisser", zeichen: ["ringe", "blitz"], zeichenfarbe: "#2f5fc4", kante: "#39d0ff", kleid: ["#e9ebf5", "#23304a", "#17141c", "#08070c"], aufschlag: "#39d0ff", koerper: [["rock", "#e9ebf5", "#39d0ff"], ["stehkragen", "#e9ebf5", "#39d0ff"], ["guertel", "#23304a", "#39d0ff"]] }, kopf: [["ohrringe", "#39d0ff"]] }) }),
  D("Festung der Firmenjäger", "#7c5a48", "bewertung", "Wer hier eintritt, wird bewertet, zerlegt und verkauft.", "drachenhoerner", [["Multiple-Söldner", "ritter", 1], ["Due-Diligence-Ghul", "zombie", 2], ["Synergie-Phantom", "geist", 0], ["Schuldenhebel", "golem", 2]],
    { name: "Baron Viktor", art: "Bösewicht", rolle: "kauft Firmen, zerlegt sie und lacht dabei", avatar: bossWesen("schurke", 0, { frisur: 26, wesen: { haut: "#c9a48c", haar: "#17141f", auge: "#b45cff", augapfel: "#17101c", mund: "grinsen", zeichen: ["ringe", "narbe", "kriegsbemalung"], zeichenfarbe: "#6a3aa0", kante: "#b45cff", muskel: 1.3, arm: 1.2, kleid: ["#2b2033", "#17141c", "#17141c", "#08070c"], koerper: [["rock", "#2b2033", "#b45cff"], ["stehkragen", "#2b2033", "#b45cff"], ["schulterplatten", "#3c2c4a", "#b45cff"], ["guertel", "#17141c", "#e3ad1d"], ["umhang", "#4a2a86"]] } }) }),
  D("Vulkan der Volatilität", "#e0522d", "risiko", "Der Boden schwankt. Manchmal um drei Sigma.", "flammenaura", [["Nachschuss-Dämon", "daemon", 1], ["Gamma-Wolf", "werwolf", 1], ["Schwarzer Schwan", "vampir", 2], ["Panikmacher", "schurke", 1]],
    { name: "Kaida", art: "Drachenwesen", rolle: "handelt nur, wenn alles brennt", avatar: bossWesen("echse", 2, { wesen: { haut: "#8f1f24", hand: "#8f1f24", hell: "#ffb04a", auge: "#fff27a", muskel: 1.4, arm: 1.25, kleid: ["#8f1f24", "#23222d", "#4a1418", "#17141c"], kopf: [["echse"], ["hoerner", "#23222d", 1.15]], koerper: [["echsenschwanz", "#8f1f24", "#ffb04a"], ["guertel", "#23222d", "#e3ad1d"], ["fluegel"]] } }) }),
  D("Himmel der Hedgefonds", "#7a6bd0", "portfolio", "Über den Wolken wird mit Hebel gerechnet.", "drachenfluegel", [["Alpha-Vampir", "vampir", 0], ["Leerverkäufer", "geist", 1], ["Faktorjäger", "ritter", 2], ["Zwei-und-Zwanzig", "daemon", 2]],
    { name: "Fürstin Leila", art: "Dämonin", rolle: "nimmt zwei Prozent und zwanzig vom Rest", avatar: bossWesen("daemon", 1, { frisur: 1, wesen: { haut: "#9a86b8", hand: "#9a86b8", haar: "#17141f", haar2: "#2fb8a0", auge: "#ff4f8a", auge2: "#39e0c0", augapfel: "#17101c", muskel: 1, arm: 1, mund: "grinsen", zeichen: ["ringe", "streifen"], zeichenfarbe: "#2a1640", stoff: "platte", kleid: ["#2a1f3c", "#17141f", "#17141c", "#08070c"], kopf: [["hoerner", "#17101c", .85], ["ohrringe"]], koerper: [["rock", "#2a1f3c", "#2fb8a0"], ["schulterplatten", "#2a1f3c", "#2fb8a0"], ["guertel", "#17101c", "#2fb8a0"]] } }) }),
  D("Thron des Orakels", "#d9b23c", "bewertung", "Hier wird nicht spekuliert. Hier wird gewusst.", "heiligenschein", [["Marktflüsterer", "hexe", 2], ["Krisenprophet", "skelett", 2], ["Letzte Instanz", "ritter", 2], ["Schatten des Orakels", "geist", 2]],
    { name: "Das Orakel", art: "Uraltes Wesen", rolle: "hat jede Krise kommen sehen und keine verhindert", avatar: bossWesen("schurke", 1, { frisur: 1, wesen: { haut: "#8f93b0", haar: "#f4f2ff", haar2: 0, auge: "#ffd21f", augapfel: "#0c0812", schlitz: 1, mund: "reisser", zeichen: ["stirnauge", "streifen"], zeichenfarbe: "#b01e3a", ohren: "spitz", krallen: "#17101c", offen: 1, hand: "#8f93b0", kante: "#ffd23b", kleid: ["#1a1430", "#100c1e", "#17141c", "#e3ad1d"], aufschlag: "#ffd23b", koerper: [["rock", "#1a1430", "#ffd23b"], ["schulterplatten", "#e3ad1d", "#fff3b0"], ["guertel", "#e3ad1d", "#b01e3a"], ["umhang", "#4a1030", "#e3ad1d"]] }, kopf: [["ohrringe"]] }) }),
];
// Englische Namen und Texte: [Name, Text, [Gegner], [Boss, Art, Rolle]]
const DUNGEONS_EN = [
  ["Cellar of the Small Savers", "Damp, dark and full of forgotten savings books.", ["Sock-Money Spirit", "Coin Ghoul", "Rust Skeleton", "Overnight-Deposit Mummy"], ["Count Scrooge", "Vampire", "hasn’t spent a cent in 300 years"]],
  ["Cave of the Ledgers", "Every receipt is kept here. Really every one.", ["Receipt Wolf", "Till Ghost", "Double-Entry Lizard", "Account Cracker"], ["Garm", "Werewolf", "eats receipts and everyone looking for them"]],
  ["Labyrinth of Taxes", "Behind every form waits another form.", ["Allowance Witch", "Section Knight", "Deadline Devourer", "Tax Auditor"], ["General Akane", "Villain", "knows no mercy and no deadline extensions"]],
  ["Desert of Inflation", "With every step your water gets more expensive.", ["Price Driver", "Shopping-Basket Mummy", "Sand Golem", "Purchasing-Power Eater"], ["Rasul the Burner", "Fire demon", "burns money to keep warm"]],
  ["Mine of the Balance Sheets", "The hidden reserves lie deep below.", ["Goodwill Digger", "Provision Golem", "Depreciator", "Hidden Reserve"], ["The Black Auditor", "Cursed knight", "has brought down every balance sheet so far"]],
  ["Tower of Interest", "The higher you climb, the deeper prices fall.", ["Coupon Vampire", "Rate Witch", "Spread Runner", "Inverted Curve"], ["Doctor Rate", "Villain", "experiments with other people’s money"]],
  ["Fortress of the Corporate Raiders", "Whoever enters is valued, broken up and sold.", ["Multiple Mercenary", "Due-Diligence Ghoul", "Synergy Phantom", "Debt Lever"], ["Baron Viktor", "Villain", "buys companies, breaks them up and laughs"]],
  ["Volcano of Volatility", "The ground shakes. Sometimes by three sigma.", ["Margin-Call Demon", "Gamma Wolf", "Black Swan", "Panic Monger"], ["Kaida", "Dragonkin", "only trades when everything is burning"]],
  ["Heaven of the Hedge Funds", "Above the clouds, everything runs on leverage.", ["Alpha Vampire", "Short Seller", "Factor Hunter", "Two-and-Twenty"], ["Princess Leila", "Demoness", "takes two percent and twenty of the rest"]],
  ["Throne of the Oracle", "No speculation here. Only knowledge.", ["Market Whisperer", "Crisis Prophet", "Last Resort", "Shadow of the Oracle"], ["The Oracle", "Ancient being", "saw every crisis coming and prevented none"]],
];
if (EN) DUNGEONS.forEach((d, i) => { const [name, text, gegner, [bn, art, rolle]] = DUNGEONS_EN[i]; Object.assign(d, { name, text }); d.gegner.forEach((g, k) => { g[0] = gegner[k]; }); Object.assign(d.boss, { name: bn, art, rolle }); });
const ALLE_ETAGEN = DUNGEONS.length * ETAGEN;

function etagenGegner(n) {
  const d = Math.floor(n / ETAGEN), e = n % ETAGEN, dungeon = DUNGEONS[d], boss = e === ETAGEN - 1, rnd = wuerfel(77 + n * 1291), ids = SKILLS.map((x) => x.id); rnd(); rnd();
  // Grundstärke steigt mit jeder Etage. Ein Skill ragt heraus, die anderen teilen sich feste Anteile.
  const stark = 1.5 + 93 * Math.pow(n / (ALLE_ETAGEN - 1), 1.1) + (boss ? 1 : 0), anteile = [.95, .9, .82, .74, .66].map((x) => [rnd(), x + (1 - x) * Math.pow(n / (ALLE_ETAGEN - 1), 3)]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const skills = Object.fromEntries(ids.map((id) => { const w = id === dungeon.fokus ? 1.2 : anteile.pop(); return [id, d === 0 && (id === "bewertung" || id === "risiko") ? 0 : Math.min(id === dungeon.fokus && n === ALLE_ETAGEN - 1 ? 104 : 97, Math.round(stark * w))]; }));
  if (boss) return { ...dungeon.boss, n, boss, fokus: dungeon.fokus, skills, avatar: { ...dungeon.boss.avatar, items: { [gegenstand(dungeon.beute).platz]: dungeon.beute } } };
  const [name, art, variante] = dungeon.gegner[e];
  return { name, art: WESEN[art][0], rolle: "", n, boss, fokus: dungeon.fokus, skills, avatar: wesenVon(art, variante) };
}

/* Beute: Boss immer episch (sein eigener Gegenstand), sonst 20 % episch, 80 % normal.
   Etage 3 jedes Dungeons bringt Kleidung, solange noch welche fehlt. Die Krone gibt es nur nach dem letzten Dungeon.
   Zuerst kommen Gegenstände, die noch fehlen, danach verbessern Funde vorhandene. */
function beute(n, inventar, zufall = Math.random) {
  const boss = n % ETAGEN === ETAGEN - 1, eigene = [...DUNGEONS.map((d) => d.beute), "krone"], fehlt = GEGENSTAENDE.filter((x) => x.kleid && !inventar[x.id]), kleid = n % ETAGEN === KLEIDUNGSETAGE && fehlt.length;
  let id;
  if (boss) id = DUNGEONS[Math.floor(n / ETAGEN)].beute;
  else {
    const episch = zufall() < CHANCE_EPISCH, topf = (e) => { const alle = (kleid ? fehlt : GEGENSTAENDE).filter((x) => x.episch === e && !eigene.includes(x.id)), neu = alle.filter((x) => !inventar[x.id]); return neu.length ? neu : alle.filter((x) => inventar[x.id] < MAX_STUFE); };
    const t = topf(episch).length ? topf(episch) : topf(!episch); id = t[Math.floor(zufall() * t.length)].id;
  }
  return { id, stufe: Math.min(MAX_STUFE, (inventar[id] || 0) + 1) };
}
const boostVon = (x, stufe) => x.boost.map(([id, p], i) => [id, p + (i ? 0 : stufe - 1)]);
function boostSumme(getragen, inventar) {
  const b = Object.fromEntries(SKILLS.map((x) => [x.id, 0]));
  for (const id of Object.values(getragen)) if (inventar[id]) for (const [k, p] of boostVon(gegenstand(id), inventar[id])) b[k] += p;
  return b;
}
