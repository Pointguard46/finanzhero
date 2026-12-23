// Lerninhalte. Eine Lektion = { id, titel, kurz, dauer, inhalt (HTML), formel, rechner, quiz }.
// rechner.felder: [Schlüssel, Beschriftung, min, max, Schritt, Startwert, Einheit]
// rechner.rechne(v) liefert { werte: [[Name, Text]], satz, chart? }
const eur = (n, d = 0) => n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }) + " €";
const zahl = (n, d = 1) => n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (n, d = 1) => zahl(n, d) + " %";
const reihe = (n, f) => Array.from({ length: n + 1 }, (_, i) => [i, f(i)]);
const normCdf = (x) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const p = 0.3989423 * Math.exp(-x * x / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
};

const LEKTIONEN = [
  {
    id: "zinseszins", dauer: 5, titel: "Zinseszins und der Zeitwert des Geldes",
    kurz: "100 € heute sind mehr wert als 100 € in zehn Jahren. Fast jedes andere Modell baut darauf auf.",
    inhalt: `<p>Geld, das du heute hast, kannst du anlegen. Deshalb ist es mehr wert als derselbe Betrag später. Lässt du die Erträge liegen, verdienen im nächsten Jahr auch sie Zinsen: <mark>Zinsen auf Zinsen lassen Vermögen nicht gleichmäßig, sondern immer schneller wachsen.</mark></p>
<h3>In beide Richtungen rechnen</h3>
<p><b>Aufzinsen</b> beantwortet: Was wird aus meinem Geld? <b>Abzinsen</b> dreht die Frage um: Was ist eine künftige Zahlung heute wert? Bei 5 % Zins sind 1.000 € in zehn Jahren heute rund 614 € wert. Mit genau diesem Schritt werden später Aktien, Anleihen und ganze Firmen bewertet.</p>
<h3>Die 72er-Regel</h3>
<p>Teile 72 durch den Zinssatz, und du weißt ungefähr, nach wie vielen Jahren sich Geld verdoppelt. Bei 6 % sind es etwa 12 Jahre.</p>
<h3>Grenzen</h3>
<p>Die Formel nimmt jedes Jahr dieselbe Rendite an. An der Börse schwankt sie, und Steuern, Gebühren und Inflation gehen noch ab.</p>`,
    formel: ["Endwert = Startkapital × (1 + r)ⁿ", "Barwert = Zahlung ÷ (1 + r)ⁿ", "r = Zinssatz pro Jahr, n = Anzahl der Jahre"],
    rechner: {
      titel: "Was wird aus deinem Geld?",
      felder: [["k", "Startkapital", 0, 50000, 500, 5000, "€"], ["s", "Sparrate pro Monat", 0, 1000, 25, 150, "€"], ["r", "Rendite pro Jahr", 0, 12, 0.5, 6, "%"], ["n", "Laufzeit", 1, 40, 1, 25, "Jahre"]],
      rechne(v) {
        const m = Math.pow(1 + v.r / 100, 1 / 12) - 1;
        const wert = (j) => v.k * Math.pow(1 + m, j * 12) + (m ? v.s * (Math.pow(1 + m, j * 12) - 1) / m : v.s * 12 * j);
        const ein = (j) => v.k + v.s * 12 * j, e = wert(v.n), i = ein(v.n);
        return { werte: [["Endkapital", eur(e)], ["Selbst eingezahlt", eur(i)], ["Erträge", eur(e - i)]],
          satz: e > 0 ? `${pct((e - i) / e * 100, 0)} des Endkapitals stammen aus Erträgen, nicht aus deinen Einzahlungen.` : "",
          chart: { x: "Jahr", fmt: (y) => eur(y), reihen: [["Mit Zinseszins", reihe(v.n, wert)], ["Eingezahlt", reihe(v.n, ein)]] } };
      },
    },
    quiz: [
      { f: "Nach wie vielen Jahren verdoppelt sich Geld bei 8 % Rendite ungefähr?", a: ["5 Jahre", "9 Jahre", "12,5 Jahre"], r: 1, e: "72 ÷ 8 = 9. Die 72er-Regel liefert eine gute Näherung." },
      { f: "Der Zinssatz steigt. Was passiert mit dem heutigen Wert einer künftigen Zahlung?", a: ["Er sinkt", "Er steigt", "Er bleibt gleich"], r: 0, e: "Je höher der Zins, desto stärker wird abgezinst. Deshalb drücken steigende Zinsen oft auf Aktien- und Anleihekurse." },
    ],
  },
  {
    id: "inflation", dauer: 4, titel: "Inflation und Realzins",
    kurz: "Entscheidend ist, was du dir von deinem Geld kaufen kannst, und nicht, welche Zahl auf dem Konto steht.",
    inhalt: `<p>Inflation heißt: Das allgemeine Preisniveau steigt, und Geld verliert Kaufkraft. Gemessen wird sie mit einem Warenkorb typischer Haushaltsausgaben. <mark>Bei 2 % Zinsen und 3 % Inflation wirst du jedes Jahr ärmer, obwohl dein Kontostand wächst.</mark></p>
<h3>Woher Inflation kommt</h3>
<ul><li><b>Nachfrage:</b> Alle wollen mehr kaufen, als hergestellt werden kann.</li><li><b>Kosten:</b> Energie, Rohstoffe oder Löhne werden teurer.</li><li><b>Erwartungen:</b> Wer steigende Preise erwartet, verlangt mehr Lohn und höhere Preise.</li></ul>
<h3>Kerninflation</h3>
<p>In Nachrichten liest du oft zwei Werte. Die Kernrate lässt schwankende Preise wie Energie und Lebensmittel weg und zeigt den Trend besser.</p>
<h3>Warum nicht null?</h3>
<p>Die EZB strebt mittelfristig 2 % an. Fallende Preise (Deflation) sind gefährlich, weil Käufe aufgeschoben werden und Schulden real schwerer wiegen.</p>`,
    formel: ["Realzins ≈ Nominalzins − Inflation", "genau: (1 + Nominalzins) ÷ (1 + Inflation) − 1"],
    rechner: {
      titel: "Was bleibt von der Kaufkraft?",
      felder: [["k", "Guthaben", 1000, 100000, 1000, 10000, "€"], ["z", "Zinsen aufs Konto", 0, 8, 0.25, 1, "%"], ["i", "Inflation", 0, 10, 0.25, 2.5, "%"], ["n", "Zeitraum", 1, 30, 1, 15, "Jahre"]],
      rechne(v) {
        const q = (1 + v.z / 100) / (1 + v.i / 100), real = (j) => v.k * Math.pow(q, j), nom = (j) => v.k * Math.pow(1 + v.z / 100, j), d = real(v.n) - v.k;
        return { werte: [["Kontostand", eur(nom(v.n))], ["Kaufkraft in heutigem Geld", eur(real(v.n))], ["Realzins pro Jahr", pct((q - 1) * 100, 2)]],
          satz: `Deine Kaufkraft ${d < 0 ? "sinkt" : "wächst"} um ${eur(Math.abs(d))}.`,
          chart: { x: "Jahr", fmt: (y) => eur(y), reihen: [["Kontostand", reihe(v.n, nom)], ["Kaufkraft", reihe(v.n, real)]] } };
      },
    },
    quiz: [
      { f: "Dein Tagesgeld bringt 2 %, die Inflation liegt bei 3,5 %. Wie hoch ist dein Realzins ungefähr?", a: ["+5,5 %", "+1,5 %", "−1,5 %"], r: 2, e: "2 − 3,5 = −1,5. Du verlierst real Kaufkraft." },
      { f: "Wem hilft eine unerwartet hohe Inflation?", a: ["Sparern mit Festzins", "Schuldnern mit Festzins", "Niemandem"], r: 1, e: "Die Schuld bleibt nominal gleich, während Preise und meist auch Löhne steigen. Real schrumpft sie." },
    ],
  },
  {
    id: "leitzins", dauer: 6, titel: "Leitzins und Geldpolitik",
    kurz: "EZB und Fed drehen an einem Zinssatz, und fast alle Preise an den Märkten reagieren.",
    inhalt: `<p>Der Leitzins bestimmt, zu welchen Bedingungen Banken bei der Zentralbank Geld anlegen oder leihen. Banken geben ihn weiter: an Tagesgeld, Kredite und Baufinanzierungen. <mark>Höhere Zinsen bremsen Wirtschaft und Inflation, niedrigere schieben beide an.</mark></p>
<h3>Die Wirkungskette</h3>
<ol><li>Die Zentralbank erhöht den Leitzins.</li><li>Kredite werden teurer, Sparen wird attraktiver.</li><li>Haushalte und Firmen geben weniger aus.</li><li>Die Nachfrage sinkt, Preise steigen langsamer.</li></ol>
<p>Das dauert: Bis die volle Wirkung ankommt, vergehen oft ein bis zwei Jahre.</p>
<h3>Wer entscheidet?</h3>
<p>Für den Euroraum die <b>EZB</b>, die vor allem auf stabile Preise achten soll. In den USA die <b>Fed</b>, die zusätzlich auf hohe Beschäftigung zielt.</p>
<h3>Warum Märkte auf Worte reagieren</h3>
<p>Erwartete Schritte stecken schon in den Kursen. Bewegung entsteht durch Überraschungen. Darum ist die Pressekonferenz oft wichtiger als der Beschluss. „Falken“ wollen eher höhere, „Tauben“ eher niedrigere Zinsen.</p>`,
    formel: ["Leitzins ↑ → Kredite teurer → Nachfrage ↓ → Inflation ↓"],
    rechner: {
      titel: "So wirkt der Zins auf einen Immobilienkredit",
      felder: [["k", "Kredit", 50000, 600000, 10000, 300000, "€"], ["z", "Kreditzins", 0.5, 9, 0.1, 3.5, "%"], ["n", "Laufzeit bis zur Tilgung", 5, 35, 1, 25, "Jahre"]],
      rechne(v) {
        const rate = (z) => { const m = z / 1200; return v.k * m / (1 - Math.pow(1 + m, -v.n * 12)); };
        const r = rate(v.z);
        return { werte: [["Monatsrate", eur(r)], ["Zinsen insgesamt", eur(r * 12 * v.n - v.k)], ["Rate bei 1 Punkt mehr", eur(rate(v.z + 1))]],
          satz: `Ein Prozentpunkt mehr Zins kostet ${eur(rate(v.z + 1) - r)} zusätzlich im Monat. So bremst Geldpolitik die Nachfrage.` };
      },
    },
    quiz: [
      { f: "Die Inflation ist deutlich zu hoch. Was tut eine Zentralbank typischerweise?", a: ["Leitzins senken", "Leitzins erhöhen", "Steuern erhöhen"], r: 1, e: "Höhere Zinsen dämpfen die Nachfrage. Über Steuern entscheiden Regierung und Parlament." },
      { f: "Die EZB senkt wie erwartet, der Dax bewegt sich kaum. Warum?", a: ["Zinsen sind Aktien egal", "Die Senkung war schon eingepreist", "Der Dax reagiert nur auf die Fed"], r: 1, e: "Kurse enthalten die Erwartungen. Nur die Abweichung davon bewegt sie stark." },
    ],
  },
  {
    id: "konjunktur", dauer: 4, titel: "Der Konjunkturzyklus",
    kurz: "Wirtschaft wächst in Wellen. Wer die Phase kennt, versteht, warum Märkte nervös oder euphorisch sind.",
    inhalt: `<p>Das Bruttoinlandsprodukt (BIP) misst den Wert aller Waren und Dienstleistungen, die ein Land herstellt. Es schwankt um einen langfristigen Trend.</p>
<div class="tabelle"><table><thead><tr><th>Phase</th><th>Wirtschaft</th><th>Zinsen</th><th>Typisch gefragt</th></tr></thead><tbody>
<tr><td><b>Aufschwung</b></td><td>Aufträge und Jobs nehmen zu</td><td>niedrig</td><td>Aktien, vor allem zyklische</td></tr>
<tr><td><b>Boom</b></td><td>Volle Auslastung, Preise steigen</td><td>steigend</td><td>Rohstoffe</td></tr>
<tr><td><b>Abschwung</b></td><td>Firmen investieren weniger</td><td>hoch</td><td>Defensive Werte wie Versorger</td></tr>
<tr><td><b>Rezession</b></td><td>Produktion fällt, Arbeitslosigkeit steigt</td><td>sinkend</td><td>Sichere Staatsanleihen</td></tr></tbody></table></div>
<p><mark>Die Börse läuft der Wirtschaft meist um einige Monate voraus.</mark> Deshalb steigen Kurse oft schon, während die Nachrichten noch schlecht sind.</p>
<h3>Frühe und späte Signale</h3>
<p>Früh: Ifo-Index, Einkaufsmanagerindex (über 50 bedeutet Wachstum), Auftragseingänge. Spät: die Arbeitslosigkeit, denn Firmen entlassen erst, wenn es nicht mehr anders geht.</p>
<h3>Grenzen</h3>
<p>Phasen sind unterschiedlich lang und erst im Rückblick klar erkennbar. Die „typisch gefragten“ Anlagen sind Tendenzen und kein Fahrplan.</p>`,
    formel: ["BIP = Konsum + Investitionen + Staatsausgaben + (Exporte − Importe)", "Technische Rezession = zwei Quartale in Folge schrumpfendes BIP"],
    quiz: [
      { f: "Welcher Wert ist ein Frühindikator?", a: ["Arbeitslosenquote", "Einkaufsmanagerindex", "BIP des Vorjahres"], r: 1, e: "Einkaufsmanager merken früh, ob Aufträge kommen. Die Arbeitslosigkeit reagiert spät." },
      { f: "Wann spricht man von einer technischen Rezession?", a: ["Wenn der Dax 20 % fällt", "Wenn das BIP zwei Quartale in Folge schrumpft", "Wenn die Inflation negativ ist"], r: 1, e: "Ein Minus von 20 % an der Börse heißt Bärenmarkt." },
    ],
  },
  {
    id: "abschluss", dauer: 6, titel: "Bilanz, Gewinnrechnung und Cashflow",
    kurz: "Drei Tabellen erzählen die ganze Geschichte einer Firma. Du musst nur wissen, wo du hinschaust.",
    inhalt: `<h3>Drei Blickwinkel</h3>
<ul><li><b>Bilanz:</b> ein Foto am Stichtag. Links steht, was die Firma besitzt, rechts, wem es gehört: Eigentümern (Eigenkapital) oder Gläubigern (Schulden).</li>
<li><b>Gewinn- und Verlustrechnung:</b> der Film des Jahres. Vom Umsatz gehen Schritt für Schritt Kosten, Zinsen und Steuern ab.</li>
<li><b>Cashflow-Rechnung:</b> zeigt, wie viel Geld wirklich geflossen ist.</li></ul>
<p><mark>Gewinn ist teilweise Ansichtssache, Geld auf dem Konto nicht.</mark> Verkauft eine Firma auf Rechnung, steht sofort ein Gewinn in den Büchern, auch wenn der Kunde noch nicht gezahlt hat. Profitable Firmen können so zahlungsunfähig werden.</p>
<h3>Begriffe aus den Nachrichten</h3>
<ul><li><b>EBIT:</b> Gewinn vor Zinsen und Steuern, also das Ergebnis des eigentlichen Geschäfts.</li><li><b>EBITDA:</b> zusätzlich vor Abschreibungen. Sieht immer besser aus, blendet aber den Verschleiß von Maschinen aus.</li><li><b>Free Cashflow:</b> was nach Investitionen übrig bleibt, für Dividenden, Schuldenabbau oder Zukäufe.</li></ul>
<h3>Warnsignale</h3>
<p>Der Gewinn steigt, der operative Cashflow fällt. Schulden wachsen schneller als der Umsatz. „Einmaleffekte“ kehren jedes Jahr wieder.</p>`,
    formel: ["Vermögen = Eigenkapital + Schulden", "EBIT-Marge = EBIT ÷ Umsatz", "Eigenkapitalrendite = Gewinn ÷ Eigenkapital"],
    rechner: {
      titel: "Eine Firma im Schnellcheck",
      felder: [["u", "Umsatz", 100, 1000, 10, 500, "Mio. €"], ["k", "Betriebskosten", 50, 1000, 10, 430, "Mio. €"], ["e", "Eigenkapital", 50, 600, 10, 200, "Mio. €"], ["s", "Schulden", 0, 800, 10, 250, "Mio. €"]],
      rechne(v) {
        const ebit = v.u - v.k, vorSt = ebit - v.s * 0.05, g = vorSt > 0 ? vorSt * 0.7 : vorSt, q = v.e / (v.e + v.s) * 100;
        return { werte: [["EBIT-Marge", pct(ebit / v.u * 100)], ["Eigenkapitalrendite", pct(g / v.e * 100)], ["Eigenkapitalquote", pct(q, 0)]],
          satz: g < 0 ? "Die Firma macht Verlust. Er zehrt am Eigenkapital." : `Vom Umsatz bleiben nach Zinsen und Steuern ${zahl(g)} Mio. € Gewinn. Mehr Schulden statt Eigenkapital heben die Rendite, aber auch das Risiko.` + " (Annahme: 5 % Schuldzins, 30 % Steuern)" };
      },
    },
    quiz: [
      { f: "Was zeigt am besten, ob wirklich Geld hereinkommt?", a: ["Die Bilanz", "Die Gewinn- und Verlustrechnung", "Die Cashflow-Rechnung"], r: 2, e: "Nur sie erfasst tatsächliche Zahlungen statt gebuchter Erträge." },
      { f: "Was lässt das EBITDA im Vergleich zum EBIT weg?", a: ["Steuern", "Abschreibungen", "Personalkosten"], r: 1, e: "Steuern und Zinsen fehlen in beiden. Beim EBITDA fehlen zusätzlich die Abschreibungen." },
    ],
  },
  {
    id: "kgv", dauer: 5, titel: "KGV und andere Kennzahlen",
    kurz: "Eine Aktie für 20 € kann teuer und eine für 900 € günstig sein. Der Kurs allein sagt nichts.",
    inhalt: `<p>Das Kurs-Gewinn-Verhältnis (KGV) setzt den Preis ins Verhältnis zum Gewinn. <mark>Ein KGV von 15 heißt: Du zahlst das 15-Fache des Jahresgewinns.</mark> Umgedreht ergibt sich die Gewinnrendite: 1 ÷ 15 sind rund 6,7 %.</p>
<h3>Hoch oder niedrig?</h3>
<p>Ein hohes KGV bedeutet meist, dass Anleger starkes Wachstum erwarten. Ein niedriges kann ein Schnäppchen sein oder ein Zeichen, dass der Markt sinkende Gewinne kommen sieht. Vergleiche deshalb nur innerhalb einer Branche und mit der eigenen Vergangenheit der Firma.</p>
<h3>Weitere Kennzahlen</h3>
<ul><li><b>KUV</b> (Kurs zu Umsatz): für Firmen ohne Gewinn.</li><li><b>KBV</b> (Kurs zu Buchwert): vor allem bei Banken und Versicherern.</li><li><b>Dividendenrendite:</b> Dividende ÷ Kurs. Sehr hohe Werte entstehen oft durch einen Kurssturz.</li></ul>
<h3>Grenzen</h3>
<p>Bei Verlusten ist das KGV sinnlos. Bei zyklischen Firmen wirkt es oft gerade am Höhepunkt niedrig, weil der Gewinn dann außergewöhnlich hoch ist. Schulden berücksichtigt es nicht.</p>`,
    formel: ["KGV = Aktienkurs ÷ Gewinn je Aktie", "Gewinn je Aktie = Jahresgewinn ÷ Anzahl der Aktien"],
    rechner: {
      titel: "Teuer oder günstig?",
      felder: [["p", "Aktienkurs", 5, 500, 5, 120, "€"], ["g", "Gewinn je Aktie", 0.5, 30, 0.5, 6, "€"], ["w", "Gewinnwachstum pro Jahr", -5, 30, 1, 8, "%"], ["d", "Dividende je Aktie", 0, 15, 0.25, 2, "€"]],
      rechne(v) {
        const k = v.p / v.g, k5 = v.p / (v.g * Math.pow(1 + v.w / 100, 5));
        return { werte: [["KGV heute", zahl(k)], ["KGV auf Gewinn in 5 Jahren", zahl(k5)], ["Dividendenrendite", pct(v.d / v.p * 100)]],
          satz: `Wächst der Gewinn wie angenommen, zahlst du heute das ${zahl(k5)}-Fache des Gewinns in fünf Jahren.` + (v.d > v.g ? " Achtung: Die Dividende ist höher als der Gewinn und so nicht dauerhaft zahlbar." : "") };
      },
    },
    quiz: [
      { f: "Kurs 80 €, Gewinn je Aktie 4 €. Wie hoch ist das KGV?", a: ["20", "32", "0,05"], r: 0, e: "80 ÷ 4 = 20." },
      { f: "Aktie A hat KGV 8, Aktie B KGV 30. Was stimmt?", a: ["A ist sicher der bessere Kauf", "Von B erwartet der Markt mehr Wachstum", "B macht Verlust"], r: 1, e: "Ein niedriges KGV kann auch auf erwartete Probleme hinweisen. Ohne Kontext ist es kein Kaufsignal." },
    ],
  },
  {
    id: "dcf", dauer: 7, titel: "Das DCF-Modell",
    kurz: "Eine Firma ist so viel wert wie alles Geld, das sie künftig abwirft, gerechnet in heutigem Wert.",
    inhalt: `<p>DCF steht für Discounted Cashflow. Es ist das Standardwerkzeug von Analysten und Investmentbanken und im Kern nur Abzinsen, wie du es vom Zinseszins kennst.</p>
<h3>In vier Schritten</h3>
<ol><li>Den Free Cashflow der nächsten fünf bis zehn Jahre schätzen.</li><li>Jeden Betrag mit den Kapitalkosten (WACC) auf heute abzinsen.</li><li>Für die Zeit danach einen <b>Endwert</b> mit kleinem, dauerhaftem Wachstum ansetzen.</li><li>Alles addieren und die Nettoschulden abziehen. Das ergibt den Wert des Eigenkapitals.</li></ol>
<p><mark>Der Endwert macht häufig weit mehr als die Hälfte des Ergebnisses aus.</mark> Er hängt an zwei Annahmen: Wachstum und Zinssatz. Schiebe beide im Rechner ein wenig, und du siehst, wie stark der Wert springt.</p>
<h3>Grenzen</h3>
<p>Das Modell ist nur so gut wie seine Annahmen. Profis rechnen deshalb mehrere Szenarien und nennen eine Spanne. Ein DCF mit Ergebnis auf den Cent genau täuscht Sicherheit vor.</p>`,
    formel: ["Wert = Σ FCFₜ ÷ (1 + WACC)ᵗ + Endwert ÷ (1 + WACC)ⁿ", "Endwert = FCFₙ × (1 + g) ÷ (WACC − g)", "g = ewiges Wachstum, muss kleiner als der WACC sein"],
    rechner: {
      titel: "Bewerte eine Firma",
      felder: [["f", "Free Cashflow heute", 10, 500, 10, 100, "Mio. €"], ["w", "Wachstum Jahr 1 bis 5", -5, 25, 1, 8, "%"], ["z", "Kapitalkosten (WACC)", 5, 14, 0.25, 8, "%"], ["g", "Ewiges Wachstum danach", 0, 3, 0.25, 1.5, "%"]],
      rechne(v) {
        let f = v.f, phase = 0;
        for (let t = 1; t <= 5; t++) { f *= 1 + v.w / 100; phase += f / Math.pow(1 + v.z / 100, t); }
        const end = f * (1 + v.g / 100) / ((v.z - v.g) / 100) / Math.pow(1 + v.z / 100, 5), ges = phase + end;
        return { werte: [["Unternehmenswert", zahl(ges, 0) + " Mio. €"], ["Wert der ersten 5 Jahre", zahl(phase, 0) + " Mio. €"], ["Wert des Endwerts", zahl(end, 0) + " Mio. €"]],
          satz: `${pct(end / ges * 100, 0)} des Werts stammen aus der Zeit nach Jahr 5, also aus dem Teil, den man am schlechtesten vorhersagen kann.` };
      },
    },
    quiz: [
      { f: "Der WACC steigt von 8 % auf 9 %. Was passiert mit dem DCF-Wert?", a: ["Er sinkt", "Er steigt", "Er bleibt gleich"], r: 0, e: "Künftige Zahlungen werden stärker abgezinst. Das trifft Wachstumsfirmen besonders, weil ihr Geld weit in der Zukunft liegt." },
      { f: "Welcher Teil ist meist am größten und am unsichersten?", a: ["Der Cashflow im ersten Jahr", "Der Endwert", "Die Nettoschulden"], r: 1, e: "Der Endwert fasst alle Jahre nach der Planung in einer Zahl zusammen." },
    ],
  },
  {
    id: "wacc", dauer: 5, titel: "Kapitalkosten (WACC)",
    kurz: "Geld ist nie kostenlos. Der WACC sagt, welche Rendite eine Firma mindestens schaffen muss.",
    inhalt: `<p>Firmen finanzieren sich über Eigentümer und Kreditgeber. Beide wollen eine Gegenleistung. Der WACC (Weighted Average Cost of Capital) ist der nach Anteilen gewichtete Durchschnitt.</p>
<p><mark>Nur Projekte mit einer Rendite über dem WACC schaffen Wert.</mark> Verdient eine Firma 6 % auf ihr Kapital, das 8 % kostet, vernichtet sie Wert, auch wenn sie Gewinn ausweist.</p>
<h3>Warum Eigenkapital teurer ist</h3>
<p>Kreditgeber bekommen feste Zinsen und werden bei einer Pleite zuerst bedient. Aktionäre kommen zuletzt und verlangen für dieses Risiko mehr. Außerdem mindern Schuldzinsen die Steuer, der sogenannte Steuervorteil.</p>
<h3>Also möglichst viele Schulden?</h3>
<p>Nein. Mit steigender Verschuldung wächst das Pleiterisiko, und irgendwann verlangen alle Geldgeber mehr. Der Rechner hält die Kosten fest und zeigt diesen Effekt nicht, genau das ist die Schwäche der einfachen Formel.</p>`,
    formel: ["WACC = E÷(E+F) × rₑ + F÷(E+F) × r_f × (1 − Steuersatz)", "E = Eigenkapital, F = Fremdkapital (Marktwerte)", "rₑ = geforderte Rendite der Aktionäre, r_f = Kreditzins"],
    rechner: {
      titel: "Kapitalkosten berechnen",
      felder: [["a", "Anteil Eigenkapital", 10, 100, 5, 60, "%"], ["e", "Kosten Eigenkapital", 5, 16, 0.5, 9, "%"], ["f", "Kreditzins", 1, 12, 0.25, 5, "%"], ["s", "Steuersatz", 0, 40, 1, 30, "%"]],
      rechne(v) {
        const ek = v.a / 100 * v.e, fk = (1 - v.a / 100) * v.f * (1 - v.s / 100);
        return { werte: [["WACC", pct(ek + fk, 2)], ["Beitrag Eigenkapital", pct(ek, 2)], ["Beitrag Schulden", pct(fk, 2)]],
          satz: `Jedes Projekt muss mehr als ${pct(ek + fk, 2)} Rendite bringen, damit es Wert schafft.` };
      },
    },
    quiz: [
      { f: "Der WACC beträgt 7 %, ein Projekt bringt 5 %. Was folgt daraus?", a: ["Es schafft Wert, weil 5 % positiv sind", "Es vernichtet Wert", "Das lässt sich nicht sagen"], r: 1, e: "Die Geldgeber könnten bei gleichem Risiko anderswo 7 % erzielen." },
      { f: "Warum verlangen Aktionäre mehr Rendite als Banken?", a: ["Sie tragen mehr Risiko", "Sie zahlen mehr Steuern", "Das ist gesetzlich festgelegt"], r: 0, e: "Bei einer Pleite bekommen sie zuletzt Geld, meistens gar keines." },
    ],
  },
  {
    id: "anleihen", dauer: 5, titel: "Anleihen: Kurs gegen Rendite",
    kurz: "Steigen die Zinsen, fallen die Kurse. Wer das verstanden hat, versteht die halbe Marktberichterstattung.",
    inhalt: `<p>Mit einer Anleihe leihst du einem Staat oder einer Firma Geld. Du bekommst jedes Jahr einen festen Zins (Kupon) und am Ende den Nennwert zurück.</p>
<h3>Warum sie sich gegenläufig bewegen</h3>
<p>Deine Anleihe zahlt 3 %. Nun gibt es neue mit 4 %. Niemand kauft deine noch zum vollen Preis, also fällt ihr Kurs, bis auch sie einem Käufer rund 4 % bringt. <mark>Kurs und Rendite sind wie zwei Seiten einer Wippe.</mark></p>
<h3>Laufzeit ist Hebel</h3>
<p>Je länger die Laufzeit, desto stärker reagiert der Kurs. Das Maß dafür heißt <b>Duration</b>: Bei einer Duration von 8 kostet ein Prozentpunkt mehr Zins rund 8 % Kurs.</p>
<h3>Ausfallrisiko</h3>
<p>Ratingagenturen bewerten Schuldner von AAA bis D. Ab BB+ abwärts spricht man von Hochzins- oder Ramschanleihen. Der Renditeabstand zu sicheren Staatsanleihen heißt <b>Spread</b> und ist ein Angstbarometer.</p>`,
    formel: ["Kurs = Σ Kupon ÷ (1 + r)ᵗ + Nennwert ÷ (1 + r)ⁿ", "r = aktueller Marktzins, n = Restlaufzeit"],
    rechner: {
      titel: "Die Zinswippe",
      felder: [["c", "Kupon der Anleihe", 0, 8, 0.25, 3, "%"], ["r", "Aktueller Marktzins", 0, 10, 0.25, 4, "%"], ["n", "Restlaufzeit", 1, 30, 1, 10, "Jahre"]],
      rechne(v) {
        const kurs = (z) => { let s = 100 / Math.pow(1 + z / 100, v.n); for (let t = 1; t <= v.n; t++) s += v.c / Math.pow(1 + z / 100, t); return s; };
        const k = kurs(v.r), d = (kurs(v.r + 1) / k - 1) * 100;
        return { werte: [["Fairer Kurs", pct(k, 2)], ["Bei 1 Punkt mehr Zins", pct(d)], ["Kurs bei 1 Punkt mehr", pct(kurs(v.r + 1), 2)]],
          satz: Math.abs(k - 100) < 0.005 ? "Kupon gleich Marktzins: Die Anleihe notiert genau zum Nennwert." : `Die Anleihe zahlt ${k < 100 ? "weniger" : "mehr"} als der Markt und notiert deshalb ${k < 100 ? "unter" : "über"} 100 % des Nennwerts.`,
          chart: { x: "Marktzins in %", fmt: (y) => pct(y, 1), marker: v.r, reihen: [["Anleihekurs", reihe(20, (i) => i).map(([i]) => [i / 2, kurs(i / 2)])]] } };
      },
    },
    quiz: [
      { f: "In den Nachrichten steht: „Renditen von Bundesanleihen steigen.“ Was machen deren Kurse?", a: ["Sie steigen auch", "Sie fallen", "Sie sind fest"], r: 1, e: "Steigende Rendite und fallender Kurs sind dieselbe Nachricht." },
      { f: "Welche Anleihe verliert bei steigenden Zinsen am meisten?", a: ["Restlaufzeit 2 Jahre", "Restlaufzeit 10 Jahre", "Restlaufzeit 30 Jahre"], r: 2, e: "Du bist am längsten an den alten, zu niedrigen Zins gebunden." },
    ],
  },
  {
    id: "zinskurve", dauer: 4, titel: "Die Zinsstrukturkurve",
    kurz: "Eine einzige Linie verrät, was der Anleihemarkt über die Zukunft der Wirtschaft denkt.",
    inhalt: `<p>Trägt man die Renditen von Staatsanleihen nach Laufzeit auf, entsteht die Zinskurve.</p>
<ul><li><b>Normal (steigend):</b> Wer sein Geld länger bindet, bekommt mehr.</li><li><b>Flach:</b> Der Markt ist unsicher, oft ein Übergang.</li><li><b>Invers (fallend):</b> Kurze Laufzeiten bringen mehr als lange. Der Markt rechnet mit sinkenden Zinsen und damit oft mit einem Abschwung.</li></ul>
<p><mark>In den USA ging den meisten Rezessionen der vergangenen Jahrzehnte eine inverse Kurve voraus.</mark> Beobachtet wird vor allem der Abstand zwischen zehn- und zweijährigen Renditen.</p>
<h3>Warum Banken darauf schauen</h3>
<p>Banken leihen sich kurzfristig Geld und verleihen es langfristig. Eine steile Kurve bringt ihnen Marge, eine inverse drückt sie.</p>
<h3>Grenzen</h3>
<p>Zwischen Signal und Rezession lagen manchmal Monate, manchmal fast zwei Jahre, und es gab Fehlalarme. Auch Anleihekäufe der Zentralbanken verzerren die Kurve.</p>`,
    formel: ["Spread = Rendite 10 Jahre − Rendite 2 Jahre", "Spread < 0 → inverse Kurve"],
    rechner: {
      titel: "Baue deine Zinskurve",
      felder: [["a", "Rendite 2 Jahre", 0, 7, 0.1, 4.5, "%"], ["b", "Rendite 10 Jahre", 0, 7, 0.1, 3.9, "%"]],
      rechne(v) {
        const s = v.b - v.a;
        return { werte: [["Spread", zahl(s * 100, 0) + " Basispunkte"], ["Form der Kurve", s < -0.1 ? "invers" : s <= 0.25 ? "flach" : "normal"]],
          satz: s < -0.1 ? "Der Markt erwartet sinkende Zinsen. Das gilt als Warnsignal für die Konjunktur." : s <= 0.25 ? "Kaum ein Aufschlag für lange Laufzeiten: Der Markt ist unentschlossen." : "Lange Laufzeiten werden mit mehr Rendite belohnt. Das ist der Normalfall.",
          chart: { x: "Laufzeit in Jahren", fmt: (y) => pct(y, 2), reihen: [["Rendite (zwischen 2 und 10 Jahren vereinfacht)", reihe(8, (i) => i).map(([i]) => [2 + i, v.a + s * Math.log(1 + i) / Math.log(9)])]] } };
      },
    },
    quiz: [
      { f: "2 Jahre bringen 4,8 %, 10 Jahre 4,1 %. Wie nennt man das?", a: ["Normale Kurve", "Inverse Kurve", "Steile Kurve"], r: 1, e: "Kurz bringt mehr als lang: Spread −70 Basispunkte." },
      { f: "Wie viel sind 25 Basispunkte?", a: ["0,25 Prozentpunkte", "2,5 Prozentpunkte", "25 Prozent"], r: 0, e: "100 Basispunkte sind 1 Prozentpunkt. 25 ist die übliche Schrittgröße bei Leitzinsen." },
    ],
  },
  {
    id: "diversifikation", dauer: 6, titel: "Diversifikation und Portfoliotheorie",
    kurz: "Streuung senkt das Risiko, ohne dass du dafür im gleichen Maß auf Rendite verzichten musst.",
    inhalt: `<p>Harry Markowitz zeigte 1952: Es zählt nicht nur, wie riskant eine einzelne Anlage ist, sondern <mark>wie sich Anlagen zueinander bewegen</mark>. Dieses Zusammenspiel heißt <b>Korrelation</b> und reicht von −1 (genau gegenläufig) bis +1 (völlig gleich).</p>
<h3>Zwei Arten von Risiko</h3>
<ul><li><b>Einzelrisiko:</b> Skandal, Produktflop, Pleite. Lässt sich durch Streuung fast ganz beseitigen.</li><li><b>Marktrisiko:</b> Krisen treffen alle. Lässt sich nicht wegstreuen.</li></ul>
<h3>Risiko messen</h3>
<p>Als Maß dient die <b>Volatilität</b>, also die Schwankung der Renditen. Die <b>Sharpe-Ratio</b> teilt die Mehrrendite gegenüber einer sicheren Anlage durch diese Schwankung. Je höher, desto besser wurde das Risiko bezahlt.</p>
<h3>Grenzen</h3>
<p>Korrelationen sind nicht stabil. In Crashs fallen oft viele Anlagen gleichzeitig, genau dann, wenn man die Streuung am dringendsten bräuchte. Und Schwankung ist nicht dasselbe wie dauerhafter Verlust.</p>`,
    formel: ["σ² = a²σ₁² + b²σ₂² + 2ab × σ₁σ₂ × ρ", "a, b = Anteile, σ = Volatilität, ρ = Korrelation", "Sharpe-Ratio = (Rendite − sicherer Zins) ÷ Volatilität"],
    rechner: {
      titel: "Zwei Anlagen mischen",
      felder: [["a", "Anteil Aktien (Rest Anleihen)", 0, 100, 5, 60, "%"], ["s", "Schwankung Aktien", 5, 35, 1, 18, "%"], ["t", "Schwankung Anleihen", 1, 15, 1, 6, "%"], ["k", "Korrelation", -1, 1, 0.1, 0.1, ""]],
      rechne(v) {
        const vol = (a) => Math.sqrt(Math.max(0, (a * v.s) ** 2 + ((1 - a) * v.t) ** 2 + 2 * a * (1 - a) * v.s * v.t * v.k));
        const a = v.a / 100, p = vol(a), m = a * v.s + (1 - a) * v.t;
        return { werte: [["Schwankung der Mischung", pct(p)], ["Ohne Streuungseffekt", pct(m)], ["Durch Streuung gespart", zahl(m - p) + " Punkte"]],
          satz: v.k >= 1 ? "Bei einer Korrelation von 1 bringt Streuung nichts." : "Je niedriger die Korrelation, desto weiter hängt die Kurve unter dem reinen Durchschnitt.",
          chart: { x: "Aktienanteil in %", fmt: (y) => pct(y), marker: v.a, reihen: [["Schwankung der Mischung", reihe(20, (i) => i).map(([i]) => [i * 5, vol(i / 20)])], ["Ohne Streuungseffekt", reihe(20, (i) => i).map(([i]) => [i * 5, i / 20 * v.s + (1 - i / 20) * v.t])]] } };
      },
    },
    quiz: [
      { f: "Welche Mischung streut am besten?", a: ["Zehn deutsche Autoaktien", "Ein weltweiter Aktien-ETF mit über 1.000 Firmen", "Zwei US-Techaktien"], r: 1, e: "Zehn Autoaktien hängen alle an derselben Branche. Die Anzahl allein genügt nicht." },
      { f: "Welches Risiko bleibt auch bei perfekter Streuung?", a: ["Das Marktrisiko", "Das Risiko eines Bilanzskandals", "Keines"], r: 0, e: "Eine weltweite Krise trifft fast alle Firmen zugleich." },
    ],
  },
  {
    id: "capm", dauer: 5, titel: "CAPM: der Preis des Risikos",
    kurz: "Welche Rendite solltest du für ein bestimmtes Risiko mindestens verlangen?",
    inhalt: `<p>Das Capital Asset Pricing Model zieht den logischen Schluss aus der Portfoliotheorie: Einzelrisiken kann man wegstreuen, also bezahlt der Markt dafür nichts. <mark>Belohnt wird nur das Marktrisiko, und das misst Beta.</mark></p>
<ul><li><b>Beta 1:</b> schwankt wie der Markt.</li><li><b>Beta 1,5:</b> Steigt der Markt 10 %, steigt die Aktie im Schnitt 15 %. Nach unten gilt das genauso.</li><li><b>Beta 0,5:</b> ruhiger, etwa Versorger oder Lebensmittel.</li></ul>
<h3>Alpha</h3>
<p>Liefert ein Fonds mehr, als das CAPM für sein Beta erwarten lässt, heißt der Überschuss Alpha. Danach suchen alle aktiven Manager, und nur wenige finden es dauerhaft.</p>
<h3>Wofür man es braucht</h3>
<p>Das CAPM liefert die Eigenkapitalkosten für den WACC, und der steckt wiederum im DCF-Modell.</p>
<h3>Grenzen</h3>
<p>Beta stammt aus der Vergangenheit. Empirisch erklärt es Renditen nur teilweise, weshalb Fama und French weitere Faktoren wie Firmengröße und Bewertung ergänzten.</p>`,
    formel: ["Erwartete Rendite = sicherer Zins + Beta × (Marktrendite − sicherer Zins)"],
    rechner: {
      titel: "Welche Rendite ist angemessen?",
      felder: [["f", "Sicherer Zins", 0, 6, 0.25, 2.5, "%"], ["m", "Erwartete Marktrendite", 3, 12, 0.25, 7.5, "%"], ["b", "Beta der Aktie", 0, 2.5, 0.1, 1.3, ""]],
      rechne(v) {
        const e = v.f + v.b * (v.m - v.f);
        return { werte: [["Geforderte Rendite", pct(e, 2)], ["Risikoprämie des Markts", pct(v.m - v.f, 2)]],
          satz: `Erwartest du von der Aktie weniger als ${pct(e, 2)}, wird dir das Risiko laut Modell nicht angemessen bezahlt.`,
          chart: { x: "Beta", fmt: (y) => pct(y, 2), marker: v.b, reihen: [["Geforderte Rendite", reihe(25, (i) => i).map(([i]) => [i / 10, v.f + i / 10 * (v.m - v.f)])]] } };
      },
    },
    quiz: [
      { f: "Sicherer Zins 2 %, Marktrendite 7 %, Beta 1,2. Welche Rendite fordert das CAPM?", a: ["8 %", "8,4 %", "9 %"], r: 0, e: "2 + 1,2 × (7 − 2) = 8 %." },
      { f: "Warum belohnt das CAPM Einzelrisiken nicht?", a: ["Weil sie klein sind", "Weil man sie durch Streuung vermeiden kann", "Weil sie nicht messbar sind"], r: 1, e: "Für ein Risiko, das jeder kostenlos loswerden kann, zahlt der Markt keine Prämie." },
    ],
  },
  {
    id: "effizienz", dauer: 5, titel: "Effiziente Märkte",
    kurz: "Wenn alle Informationen schon im Kurs stecken, lässt sich der Markt kaum schlagen.",
    inhalt: `<p>Eugene Famas These: Tausende gut informierte Anleger handeln jede Nachricht sofort. <mark>Kurse ändern sich deshalb nur durch Neues, und Neues ist per Definition nicht vorhersehbar.</mark></p>
<h3>Drei Stufen</h3>
<ul><li><b>Schwach:</b> Alte Kurse stecken im Preis. Chartanalyse hilft dann nicht.</li><li><b>Mittelstark:</b> Alle öffentlichen Informationen stecken drin. Geschäftsberichte zu lesen bringt keinen Vorsprung.</li><li><b>Stark:</b> Sogar Insiderwissen ist enthalten. Das gilt als widerlegt.</li></ul>
<h3>Was daraus folgt</h3>
<p>Langfristig bleiben die meisten aktiven Fonds nach Kosten hinter ihrem Vergleichsindex. Daraus entstand die Idee der günstigen Indexfonds (ETFs).</p>
<h3>Der Einwand</h3>
<p>Wären Märkte perfekt effizient, würde sich Analyse nicht lohnen, niemand würde sie betreiben, und die Märkte wären nicht mehr effizient. Realistisch ist: meistens ziemlich effizient, manchmal grob falsch. Blasen gibt es trotzdem.</p>`,
    formel: ["Nettorendite = Marktrendite + Alpha − Kosten", "Im Durchschnitt aller Anleger ist Alpha vor Kosten null"],
    rechner: {
      titel: "Was Gebühren kosten",
      felder: [["k", "Anlagebetrag", 1000, 100000, 1000, 20000, "€"], ["r", "Rendite vor Kosten", 1, 10, 0.5, 6, "%"], ["a", "Kosten günstiger Indexfonds", 0, 1, 0.05, 0.2, "%"], ["b", "Kosten aktiver Fonds", 0.5, 3, 0.1, 1.8, "%"], ["n", "Laufzeit", 5, 40, 1, 30, "Jahre"]],
      rechne(v) {
        const w = (c) => (j) => v.k * Math.pow((1 + v.r / 100) * (1 - c / 100), j), x = w(v.a)(v.n), y = w(v.b)(v.n);
        return { werte: [["Indexfonds", eur(x)], ["Aktiver Fonds", eur(y)], ["Unterschied", eur(x - y)]],
          satz: "Beide Fonds haben hier dieselbe Rendite vor Kosten. Der Abstand entsteht allein durch die Gebühren.",
          chart: { x: "Jahr", fmt: (z) => eur(z), reihen: [["Indexfonds", reihe(v.n, w(v.a))], ["Aktiver Fonds", reihe(v.n, w(v.b))]] } };
      },
    },
    quiz: [
      { f: "Eine Firma meldet Rekordgewinne, der Kurs fällt. Was erklärt das am besten?", a: ["Der Markt hatte noch mehr erwartet", "Die Börse irrt sich immer", "Gewinne sind für Kurse egal"], r: 0, e: "Gute Nachrichten, die schlechter als erwartet ausfallen, sind für den Kurs schlechte Nachrichten." },
      { f: "Was spricht gegen die starke Form der Effizienz?", a: ["Indexfonds sind billig", "Mit Insiderwissen lassen sich Gewinne erzielen", "Kurse schwanken"], r: 1, e: "Gerade deshalb ist Insiderhandel verboten." },
    ],
  },
  {
    id: "behavioral", dauer: 5, titel: "Behavioral Finance",
    kurz: "Dein größter Gegner an der Börse sitzt vor dem Bildschirm.",
    inhalt: `<p>Daniel Kahneman und Amos Tversky zeigten, dass Menschen systematisch von rationalen Entscheidungen abweichen. <mark>Verluste schmerzen grob doppelt so stark, wie gleich hohe Gewinne freuen.</mark></p>
<h3>Die teuersten Denkfehler</h3>
<ul><li><b>Verlustaversion:</b> Verlierer werden zu lange gehalten, Gewinner zu früh verkauft.</li><li><b>Herdentrieb:</b> Alle kaufen, also kaufe ich auch. So entstehen Blasen.</li><li><b>Selbstüberschätzung:</b> Wer viel handelt, schneidet im Schnitt schlechter ab.</li><li><b>Ankereffekt:</b> „Die stand mal bei 100 €.“ Dein Einstiegskurs ist dem Markt egal.</li><li><b>Bestätigungsfehler:</b> Wir lesen, was unsere Meinung stützt.</li></ul>
<h3>Gegenmittel</h3>
<p>Regeln aufschreiben, bevor es hektisch wird. Regelmäßig und automatisch handeln statt nach Gefühl. Aktiv nach dem besten Gegenargument suchen. Seltener ins Depot schauen.</p>
<h3>Verluste sind nicht symmetrisch</h3>
<p>Wer 50 % verliert, braucht 100 % Gewinn, um wieder bei null zu sein. Probiere es aus.</p>`,
    formel: ["Nötiger Gewinn = 1 ÷ (1 − Verlust) − 1"],
    rechner: {
      titel: "Der Weg zurück auf null",
      felder: [["v", "Verlust", 5, 90, 5, 50, "%"], ["r", "Rendite pro Jahr danach", 1, 15, 0.5, 7, "%"]],
      rechne(v) {
        const g = 1 / (1 - v.v / 100) - 1, j = Math.log(1 + g) / Math.log(1 + v.r / 100);
        return { werte: [["Nötiger Gewinn", pct(g * 100, 0)], ["Dauer bis zum Ausgleich", zahl(j) + " Jahre"]], satz: "Große Verluste zu vermeiden ist wichtiger, als jeden Gewinn mitzunehmen.",
          chart: { x: "Verlust in %", fmt: (y) => pct(y, 0), marker: v.v, reihen: [["Nötiger Gewinn", reihe(17, (i) => i).map(([i]) => [5 + i * 5, (1 / (1 - (5 + i * 5) / 100) - 1) * 100])]] } };
      },
    },
    quiz: [
      { f: "Du verkaufst eine Aktie nicht, „weil sie erst wieder auf meinen Kaufkurs steigen muss“. Was steckt dahinter?", a: ["Diversifikation", "Verlustaversion und Ankereffekt", "Markteffizienz"], r: 1, e: "Wichtig ist nur die Zukunft der Aktie. Gute Testfrage: Würdest du sie heute neu kaufen?" },
      { f: "Nach 20 % Verlust brauchst du wie viel Gewinn bis null?", a: ["20 %", "25 %", "40 %"], r: 1, e: "Aus 100 werden 80. Von 80 auf 100 sind es 25 %." },
    ],
  },
  {
    id: "wechselkurse", dauer: 5, titel: "Wechselkurse und Zinsparität",
    kurz: "Warum Dollar und Euro schwanken und was Zinsen damit zu tun haben.",
    inhalt: `<p>Ein Wechselkurs ist ein Preis. Er entsteht aus Angebot und Nachfrage nach Währungen. Steht EUR/USD bei 1,10, bekommst du für einen Euro 1,10 Dollar. Steigt der Wert, wird der Euro stärker.</p>
<h3>Was Währungen bewegt</h3>
<ul><li><b>Zinsen:</b> Höhere Zinsen ziehen Kapital an und stärken oft die Währung.</li><li><b>Inflation:</b> Verliert eine Währung im Inland Kaufkraft, wertet sie langfristig auch außen ab (Kaufkraftparität).</li><li><b>Vertrauen:</b> In Krisen flüchten viele in Dollar oder Schweizer Franken.</li></ul>
<h3>Die Zinsparität</h3>
<p>Bringen Dollar 5 % und Euro 3 %, klingt es nach einem geschenkten Gewinn. <mark>Der Terminkurs gleicht den Zinsvorteil aber aus</mark>, sonst gäbe es risikolosen Profit. Wer auf die Absicherung verzichtet, spekuliert auf den Kurs. Das heißt „Carry Trade“.</p>
<h3>Wen es trifft</h3>
<p>Ein starker Euro macht Importe und Urlaub günstiger, belastet aber Exporteure. Auch dein ETF auf US-Aktien schwankt mit dem Dollar.</p>`,
    formel: ["Terminkurs = Kassakurs × (1 + i_USD) ÷ (1 + i_EUR)", "Kurse in Dollar je Euro, Laufzeit ein Jahr"],
    rechner: {
      titel: "Terminkurs für ein Jahr",
      felder: [["k", "Dollar je Euro heute", 0.8, 1.6, 0.01, 1.1, "$"], ["e", "Zins im Euroraum", 0, 8, 0.25, 2.5, "%"], ["u", "Zins in den USA", 0, 8, 0.25, 4.5, "%"]],
      rechne(v) {
        const t = v.k * (1 + v.u / 100) / (1 + v.e / 100);
        return { werte: [["Terminkurs in 1 Jahr", zahl(t, 4) + " $"], ["Veränderung des Euro", pct((t / v.k - 1) * 100, 2)]],
          satz: Math.abs(v.u - v.e) < 0.001 ? "Gleiche Zinsen, gleicher Terminkurs." : `Der Zinsvorteil ${v.u > v.e ? "des Dollars" : "des Euro"} wird durch den Terminkurs genau aufgezehrt.` };
      },
    },
    quiz: [
      { f: "EUR/USD steigt von 1,05 auf 1,15. Was stimmt?", a: ["Der Euro ist stärker geworden", "Der Dollar ist stärker geworden", "US-Importe werden für Europäer teurer"], r: 0, e: "Du bekommst mehr Dollar pro Euro. US-Waren werden für dich günstiger." },
      { f: "Die Fed erhöht überraschend die Zinsen. Was passiert tendenziell?", a: ["Der Dollar wertet auf", "Der Dollar wertet ab", "Der Euro wertet auf"], r: 0, e: "Anlagen in Dollar werden attraktiver, die Nachfrage nach Dollar steigt." },
    ],
  },
  {
    id: "optionen", dauer: 7, titel: "Optionen und Black-Scholes",
    kurz: "Ein Recht ohne Pflicht hat einen Preis. 1973 fand man heraus, wie man ihn berechnet.",
    inhalt: `<p>Ein <b>Call</b> gibt dir das Recht, eine Aktie zu einem festen Preis (Strike) zu kaufen, ein <b>Put</b> das Recht, sie zu verkaufen. Dafür zahlst du eine Prämie. <mark>Als Käufer verlierst du höchstens die Prämie, als Verkäufer unter Umständen ein Vielfaches.</mark></p>
<h3>Wofür man sie nutzt</h3>
<ul><li><b>Absichern:</b> Ein Put wirkt wie eine Versicherung gegen fallende Kurse.</li><li><b>Spekulieren:</b> Kleiner Einsatz, großer Hebel, häufig Totalverlust.</li></ul>
<h3>Was den Preis bestimmt</h3>
<p>Black und Scholes zeigten: Es kommt nicht darauf an, ob die Aktie steigen wird. Wichtig sind Kurs, Strike, Restlaufzeit, Zins und vor allem die <b>Volatilität</b>. Mehr Schwankung macht jede Option teurer, weil große Ausschläge dem Käufer nützen und Verluste begrenzt sind.</p>
<p>Umgekehrt lässt sich aus Optionspreisen die erwartete Schwankung ablesen. So entsteht der <b>VIX</b>, das „Angstbarometer“ der Wall Street.</p>
<h3>Grenzen</h3>
<p>Das Modell nimmt konstante Volatilität und keine Kurssprünge an. Extreme Tage kommen in der Wirklichkeit deutlich häufiger vor.</p>`,
    formel: ["Call = S × N(d₁) − K × e^(−rT) × N(d₂)", "d₁ = [ln(S÷K) + (r + σ²÷2) × T] ÷ (σ√T),  d₂ = d₁ − σ√T", "S = Kurs, K = Strike, T = Jahre, N = Normalverteilung"],
    rechner: {
      titel: "Preis einer Kaufoption (Call)",
      felder: [["s", "Aktienkurs", 50, 150, 1, 100, "€"], ["k", "Strike", 50, 150, 1, 105, "€"], ["t", "Restlaufzeit", 1, 24, 1, 6, "Monate"], ["v", "Volatilität", 5, 80, 1, 25, "%"], ["r", "Sicherer Zins", 0, 8, 0.25, 2.5, "%"]],
      rechne(v) {
        const T = v.t / 12, s = v.v / 100, r = v.r / 100, w = s * Math.sqrt(T), d1 = (Math.log(v.s / v.k) + (r + s * s / 2) * T) / w;
        const c = v.s * normCdf(d1) - v.k * Math.exp(-r * T) * normCdf(d1 - w);
        return { werte: [["Preis des Calls", eur(c, 2)], ["Gewinnschwelle am Laufzeitende", eur(v.k + c, 2)], ["Delta", zahl(normCdf(d1), 2)]],
          satz: `Steigt die Aktie um 1 €, gewinnt die Option rund ${zahl(normCdf(d1) * 100, 0)} Cent. Das ist das Delta.`,
          chart: { x: "Aktienkurs am Laufzeitende in €", fmt: (y) => eur(y, 2), reihen: [["Gewinn oder Verlust je Aktie", [...new Set([40, 60, 80, 100, 120, 140, 160, v.k])].sort((a, b) => a - b).map((x) => [x, Math.max(0, x - v.k) - c])]] } };
      },
    },
    quiz: [
      { f: "Du kaufst einen Call für 3 €. Wie viel kannst du höchstens verlieren?", a: ["3 €", "Den ganzen Aktienkurs", "Unbegrenzt"], r: 0, e: "Du musst das Recht nicht ausüben. Unbegrenzt ist das Risiko beim Verkäufer eines ungedeckten Calls." },
      { f: "Die Märkte werden plötzlich sehr nervös. Was passiert mit Optionspreisen?", a: ["Sie fallen", "Sie steigen", "Nichts"], r: 1, e: "Höhere erwartete Volatilität verteuert Calls und Puts. Der VIX springt nach oben." },
    ],
  },
];
