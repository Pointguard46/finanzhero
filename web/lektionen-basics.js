// Kurzform für neue Lektionen. Quiz: [Frage, richtige Antwort, [falsche Antworten], Erklärung].
// Die Reihenfolge der Antworten mischt die App bei jedem Anzeigen.
function L(id, titel, dauer, kurz, inhalt, formel, rechner, quiz) {
  LEKTIONEN.push({ id, titel, dauer, kurz, inhalt, formel, rechner, quiz: quiz.map(([f, gut, schlecht, e]) => ({ f, a: [gut, ...schlecht], r: 0, e })) });
}

L("anlageklassen", "Die Anlageklassen im Überblick", 6, "Aktie, Anleihe, Fonds, Immobilie, Rohstoff: Was du jeweils besitzt und wofür du bezahlt wirst.",
  `<p>Jede Rendite ist eine Entschädigung: für Verzicht auf Geld, für Risiko oder für fehlende Verkäuflichkeit. <mark>Wer verspricht, hohe Rendite gebe es ohne Risiko, verschweigt das Risiko.</mark></p>
<div class="tabelle"><table><thead><tr><th>Klasse</th><th>Was du hast</th><th>Ertrag</th><th>Hauptrisiko</th></tr></thead><tbody>
<tr><td><b>Geldmarkt</b></td><td>Kurzfristige Forderung</td><td>Zins nahe Leitzins</td><td>Inflation</td></tr>
<tr><td><b>Anleihen</b></td><td>Kredit an Staat oder Firma</td><td>Kupon, Kursänderung</td><td>Zinsen, Ausfall</td></tr>
<tr><td><b>Aktien</b></td><td>Anteil am Unternehmen</td><td>Dividende, Kursgewinn</td><td>Gewinne, Stimmung</td></tr>
<tr><td><b>Immobilien</b></td><td>Sachwert</td><td>Miete, Wertzuwachs</td><td>Zinsen, Leerstand, Klumpen</td></tr>
<tr><td><b>Rohstoffe</b></td><td>Ware oder Termingeschäft</td><td>nur Preisänderung</td><td>Konjunktur, Politik</td></tr></tbody></table></div>
<h3>Fonds und ETFs</h3><p>Ein Fonds ist keine eigene Anlageklasse, sondern ein Behälter. Ein ETF ist ein börsengehandelter Fonds und bildet meist einen Index nach. Das Fondsvermögen ist Sondervermögen: Es gehört bei einer Pleite des Anbieters nicht zur Insolvenzmasse.</p>
<h3>Das magische Dreieck</h3><p>Rendite, Sicherheit und Liquidität lassen sich nie gleichzeitig maximieren. Tagesgeld ist sicher und verfügbar, bringt aber wenig. Private Beteiligungen können viel bringen, binden aber Geld über Jahre.</p>
<h3>Primär- und Sekundärmarkt</h3><p>Nur bei der Ausgabe (Primärmarkt) fließt Geld an die Firma. An der Börse (Sekundärmarkt) handeln Anleger untereinander. Trotzdem ist der Kurs für Firmen wichtig, denn er bestimmt, wie teuer neues Eigenkapital wird.</p>`,
  ["Erwartete Rendite = risikofreier Zins + Risikoprämien", "Prämien gibt es z. B. für Laufzeit, Ausfall, Aktienrisiko, Illiquidität"], null, [
    ["Eine Fondsgesellschaft geht pleite. Was passiert mit deinem ETF-Vermögen?", "Es ist als Sondervermögen geschützt", ["Es fällt in die Insolvenzmasse", "Die Börse erstattet es"], "Das Fondsvermögen wird getrennt verwahrt. Kursverluste der enthaltenen Wertpapiere trägst du aber selbst."],
    ["Du kaufst eine Aktie an der Börse. Wer bekommt dein Geld?", "Der verkaufende Anleger", ["Das Unternehmen", "Die Börsenaufsicht"], "Der Börsenhandel ist Sekundärmarkt. Die Firma bekommt nur bei der Ausgabe neuer Aktien Geld."],
    ["Wofür entschädigt die Illiquiditätsprämie?", "Dafür, dass man nicht jederzeit verkaufen kann", ["Für Inflation", "Für Wechselkursrisiken"], "Deshalb verlangen Anleger bei Private Equity oder Immobilien einen Aufschlag."]]);

L("buchung", "Doppelte Buchführung", 7, "Soll und Haben sind keine Wertung. Sie sind das Koordinatensystem, in dem jede Firma ihre Welt beschreibt.",
  `<p>Jeder Geschäftsvorfall berührt mindestens zwei Konten. <mark>Die Summe im Soll ist immer gleich der Summe im Haben.</mark> Dadurch bleibt die Bilanzgleichung stets erfüllt.</p>
<h3>Die Logik</h3><div class="tabelle"><table><thead><tr><th>Kontoart</th><th>Zunahme</th><th>Abnahme</th></tr></thead><tbody>
<tr><td>Vermögen (Aktiva)</td><td>Soll</td><td>Haben</td></tr><tr><td>Schulden, Eigenkapital (Passiva)</td><td>Haben</td><td>Soll</td></tr>
<tr><td>Aufwand</td><td>Soll</td><td>Haben</td></tr><tr><td>Ertrag</td><td>Haben</td><td>Soll</td></tr></tbody></table></div>
<h3>Vier Beispiele</h3><ul>
<li><b>Maschine per Kredit, 50.000 €:</b> Maschinen an Bankdarlehen. Beide Seiten der Bilanz wachsen, der Gewinn bleibt gleich.</li>
<li><b>Verkauf auf Rechnung, 10.000 €:</b> Forderungen an Umsatzerlöse. Gewinn entsteht, Geld ist noch keines da.</li>
<li><b>Kunde zahlt:</b> Bank an Forderungen. Reiner Aktivtausch ohne Gewinn.</li>
<li><b>Gehälter, 4.000 €:</b> Personalaufwand an Bank. Vermögen und Eigenkapital sinken.</li></ul>
<h3>Vom Buchungssatz zum Abschluss</h3><p>Erfolgskonten werden am Jahresende über die Gewinn- und Verlustrechnung abgeschlossen. Ihr Saldo, der Gewinn, landet im Eigenkapital. So hängen GuV und Bilanz zusammen. Umsatzsteuer lassen wir hier zur Vereinfachung weg.</p>`,
  ["Aktiva = Eigenkapital + Schulden", "Buchungssatz: Soll-Konto an Haben-Konto", "Eigenkapital Ende = Anfang + Gewinn − Ausschüttung + Einlagen"],
  { titel: "Wie Vorfälle die Bilanz verändern", felder: [["e", "Eigenkapital zu Beginn", 10, 200, 5, 50, "Tsd. €"], ["k", "Maschine auf Kredit", 0, 200, 5, 50, "Tsd. €"], ["u", "Verkäufe auf Rechnung", 0, 200, 5, 40, "Tsd. €"], ["z", "davon schon bezahlt", 0, 100, 5, 50, "%"], ["a", "Bar bezahlte Aufwendungen", 0, 200, 5, 25, "Tsd. €"]],
    rechne(v) { const g = v.u - v.a, b = v.e + v.u * v.z / 100 - v.a, f = v.u * (1 - v.z / 100); return { werte: [["Gewinn", zahl(g) + " Tsd. €"], ["Bankguthaben", zahl(b) + " Tsd. €"], ["Forderungen", zahl(f) + " Tsd. €"], ["Bilanzsumme", zahl(v.e + g + v.k + Math.max(0, -b)) + " Tsd. €"]],
      satz: (b < 0 ? "Das Konto ist überzogen. Der Betrag steht als Bankschuld auf der Passivseite. " : "") + `Eigenkapital ${zahl(v.e + g)} + Schulden ${zahl(v.k + Math.max(0, -b))} = Vermögen ${zahl(v.k + f + Math.max(0, b))} Tsd. €. Die Bilanz geht immer auf.` }; } }, [
    ["Eine Firma kauft Waren für 5.000 € bar. Wie lautet die Buchung bei Aktivierung als Vorrat?", "Vorräte an Kasse", ["Kasse an Vorräte", "Aufwand an Eigenkapital"], "Vorräte nehmen zu (Soll), Kasse nimmt ab (Haben). Aufwand entsteht erst beim Verkauf der Ware."],
    ["Ein Kunde begleicht eine alte Rechnung. Was passiert mit dem Gewinn?", "Nichts", ["Er steigt", "Er sinkt"], "Der Ertrag wurde schon beim Verkauf gebucht. Jetzt wird nur Forderung in Geld getauscht."],
    ["Welche Buchung erhöht die Bilanzsumme?", "Maschine auf Kredit kaufen", ["Forderung wird bezahlt", "Kredit aus Bankguthaben tilgen"], "Vermögen und Schulden wachsen gleichzeitig. Die Tilgung verkürzt die Bilanz."]]);

L("abgrenzung", "Periodengerecht rechnen: Abschreibung und Abgrenzung", 6, "Wann eine Ausgabe den Gewinn trifft, ist eine der wichtigsten Fragen der Rechnungslegung.",
  `<p>Nicht die Zahlung entscheidet, sondern die wirtschaftliche Zugehörigkeit. <mark>Erträge zählen, wenn die Leistung erbracht ist, Aufwendungen, wenn der Nutzen verbraucht wird.</mark></p>
<h3>Abschreibung</h3><p>Eine Maschine für 100.000 € mit zehn Jahren Nutzung kostet pro Jahr 10.000 € Aufwand, obwohl das Geld sofort abfloss. Die Abschreibung selbst ist kein Geldabfluss. Darum wird sie in der Cashflow-Rechnung wieder addiert.</p>
<h3>Vier Abgrenzungsfälle</h3><div class="tabelle"><table><thead><tr><th>Fall</th><th>Beispiel</th><th>Bilanzposten</th></tr></thead><tbody>
<tr><td>Zahlung vor Aufwand</td><td>Versicherung im Voraus</td><td>Aktive Rechnungsabgrenzung</td></tr><tr><td>Aufwand vor Zahlung</td><td>Strom, Rechnung kommt später</td><td>Verbindlichkeit</td></tr>
<tr><td>Einnahme vor Ertrag</td><td>Jahresabo, vorab bezahlt</td><td>Passive Abgrenzung</td></tr><tr><td>Ertrag vor Einnahme</td><td>Verkauf auf Rechnung</td><td>Forderung</td></tr></tbody></table></div>
<h3>Rückstellungen</h3><p>Ist eine Verpflichtung wahrscheinlich, aber Höhe oder Zeitpunkt unsicher, etwa bei einem Gerichtsverfahren, wird geschätzt und vorgesorgt. Hier ist Ermessen im Spiel, und hier schauen Analysten besonders genau hin.</p>
<h3>HGB, UGB, IFRS</h3><p>Das deutsche HGB und das österreichische UGB betonen Vorsicht und Gläubigerschutz. IFRS, Pflicht für Konzernabschlüsse börsennotierter EU-Firmen, stellen entscheidungsnützliche Informationen für Investoren in den Vordergrund.</p>`,
  ["Lineare Abschreibung = (Anschaffungskosten − Restwert) ÷ Nutzungsdauer", "Buchwert = Anschaffungskosten − kumulierte Abschreibung"],
  { titel: "Ausgabe gegen Aufwand", felder: [["k", "Kaufpreis", 10, 500, 10, 100, "Tsd. €"], ["r", "Restwert", 0, 30, 5, 10, "% vom Preis"], ["n", "Nutzungsdauer", 2, 20, 1, 10, "Jahre"]],
    rechne(v) { const a = v.k * (1 - v.r / 100) / v.n; return { werte: [["Abschreibung pro Jahr", zahl(a) + " Tsd. €"], ["Geldabfluss im 1. Jahr", zahl(v.k) + " Tsd. €"], ["Buchwert nach 1 Jahr", zahl(v.k - a) + " Tsd. €"]], satz: `Im ersten Jahr belastet der Kauf den Gewinn nur mit ${zahl(a / v.k * 100, 0)} % dessen, was vom Konto abgeht.`, chart: { x: "Jahr", fmt: (y) => zahl(y) + " Tsd. €", reihen: [["Buchwert", reihe(v.n, (j) => v.k - a * j)]] } }; } }, [
    ["Ein Streamingdienst kassiert im Dezember 120 € für ein Jahresabo ab Januar. Wie viel Umsatz zählt im Dezember?", "0 €", ["10 €", "120 €"], "Die Leistung beginnt erst im Januar. Bis dahin steht der Betrag als passive Abgrenzung in der Bilanz."],
    ["Maschine 60.000 €, Restwert 6.000 €, 9 Jahre. Lineare Abschreibung?", "6.000 €", ["6.667 €", "7.333 €"], "(60.000 − 6.000) ÷ 9 = 6.000 €."],
    ["Warum wird die Abschreibung im Cashflow wieder addiert?", "Sie senkt den Gewinn, aber es fließt kein Geld ab", ["Weil sie vom Staat erstattet wird", "Weil sie ein Ertrag ist"], "Das Geld floss schon beim Kauf ab und steht dort im Investitions-Cashflow."]]);

const zonen = (stufen, x) => stufen.reduce((s, [ab, satz], i) => s + Math.max(0, Math.min(x, (stufen[i + 1] || [Infinity])[0]) - ab) * satz, 0);
// Deutscher Tarif 2026: Grenzsteuersatz steigt in zwei Zonen linear, die Steuer ist die Fläche darunter
function estDE(x) {
  const lin = (a, b, g0, g1) => { const u = Math.max(0, Math.min(x, b) - a), g = g0 + (g1 - g0) * u / (b - a); return u * (g0 + g) / 2; };
  return lin(12348, 17799, 0.14, 0.2397) + lin(17799, 69878, 0.2397, 0.42) + Math.max(0, Math.min(x, 277825) - 69878) * 0.42 + Math.max(0, x - 277825) * 0.45;
}
const estAT = (x) => zonen([[0, 0], [13539, 0.2], [21992, 0.3], [36458, 0.4], [70365, 0.48], [104859, 0.5], [1e6, 0.55]], x);

L("einkommensteuer", "Einkommensteuer: Grenz- und Durchschnittssatz", 7, "Wer mehr verdient, hat durch einen höheren Steuersatz nie weniger netto. Hier siehst du, warum.",
  `<p>Besteuert wird nicht das Gehalt, sondern das <b>zu versteuernde Einkommen</b>: Einnahmen minus Werbungskosten oder Betriebsausgaben, Sonderausgaben und weitere Abzüge.</p>
<h3>Zwei Sätze, die oft verwechselt werden</h3><ul><li><b>Grenzsteuersatz:</b> Steuer auf den nächsten verdienten Euro.</li><li><b>Durchschnittssteuersatz:</b> gesamte Steuer geteilt durch gesamtes Einkommen.</li></ul>
<p><mark>Ein höherer Satz gilt immer nur für den Teil oberhalb der Grenze.</mark> Mehr Brutto bedeutet bei der Einkommensteuer deshalb auch mehr Netto.</p>
<h3>Deutschland und Österreich (2026)</h3><ul><li><b>Deutschland:</b> steuerfrei bis 12.348 €. Danach steigt der Grenzsatz gleitend von 14 % auf 42 % (ab 69.879 €), 45 % ab 277.826 €.</li><li><b>Österreich:</b> steuerfrei bis 13.539 €. Danach feste Stufen: 20, 30, 40, 48 und 50 %, befristet 55 % über 1 Mio. €.</li></ul>
<h3>Warum der Grenzsatz für Entscheidungen zählt</h3><p>Eine absetzbare Ausgabe von 1.000 € spart bei 40 % Grenzsatz 400 €. Ein <b>Steuerabzug vom Einkommen</b> wirkt also je nach Einkommen verschieden, ein <b>Absetzbetrag von der Steuer</b> für alle gleich.</p>
<p class="leise klein">Stand: Tarif 2026 für Einzelpersonen, ohne Soli, Kirchensteuer, Sozialabgaben und Absetzbeträge. Für 2027 sind Änderungen vorgesehen. Prüfe aktuelle Werte beim Finanzministerium.</p>`,
  ["Durchschnittssatz = Steuer ÷ zu versteuerndes Einkommen", "Steuerersparnis = Abzug × Grenzsteuersatz"],
  { titel: "Deutschland und Österreich im Vergleich", felder: [["x", "Zu versteuerndes Einkommen", 10000, 200000, 1000, 50000, "€"], ["a", "Zusätzlicher Abzug", 0, 10000, 250, 1000, "€"]],
    rechne(v) { const p = reihe(20, (i) => i).map(([i]) => 10000 * i || 1); const d = estDE(v.x), o = estAT(v.x), n = Math.max(0, v.x - v.a); return { werte: [["Steuer Deutschland", `${eur(d)} (${pct(d / v.x * 100)})`], ["Steuer Österreich", `${eur(o)} (${pct(o / v.x * 100)})`], ["Ersparnis durch Abzug", `DE ${eur(d - estDE(n))}, AT ${eur(o - estAT(n))}`]], satz: "Die Prozentwerte sind Durchschnittssätze. Sozialabgaben fehlen, deshalb zeigt der Vergleich nicht, wo mehr netto bleibt.", chart: { x: "Einkommen in Tsd. €", fmt: (y) => pct(y), marker: v.x / 1000, reihen: [["Durchschnittssatz DE", p.map((x) => [Math.round(x / 1000), estDE(x) / x * 100])], ["Durchschnittssatz AT", p.map((x) => [Math.round(x / 1000), estAT(x) / x * 100])]] } }; } }, [
    ["Durch eine Gehaltserhöhung rutschst du in eine höhere Steuerstufe. Was gilt?", "Nur der Teil über der Grenze wird höher besteuert", ["Das ganze Einkommen wird höher besteuert", "Netto bleibt weniger als vorher"], "Das ist das Prinzip der Stufen- bzw. Grenzbesteuerung."],
    ["Dein Grenzsatz ist 42 %, dein Durchschnittssatz 28 %. Wie viel spart ein Abzug von 500 €?", "210 €", ["140 €", "500 €"], "Für zusätzliche Abzüge zählt der Grenzsatz: 500 × 42 % = 210 €."],
    ["Was entlastet alle Steuerpflichtigen um denselben Betrag, sofern sie genug Steuer zahlen?", "Ein Absetzbetrag von der Steuer", ["Ein Abzug vom Einkommen", "Ein höherer Spitzensatz"], "Der Wert eines Abzugs vom Einkommen hängt vom persönlichen Grenzsatz ab."]]);

L("kapitalertrag", "Steuern auf Zinsen, Dividenden und Kursgewinne", 6, "Die Rendite, die zählt, ist die nach Steuern. Und der Zeitpunkt der Steuer ist selbst Geld wert.",
  `<h3>Die Grundregeln</h3><div class="tabelle"><table><thead><tr><th></th><th>Deutschland</th><th>Österreich</th></tr></thead><tbody>
<tr><td><b>Satz</b></td><td>25 % Abgeltungsteuer + 5,5 % Soli darauf = 26,375 %, ggf. Kirchensteuer</td><td>27,5 % KESt, 25 % auf Zinsen von Bankguthaben</td></tr>
<tr><td><b>Freibetrag</b></td><td>Sparer-Pauschbetrag 1.000 €, Paare 2.000 €</td><td>kein vergleichbarer allgemeiner Freibetrag</td></tr>
<tr><td><b>Bei niedrigem Einkommen</b></td><td>Günstigerprüfung</td><td>Regelbesteuerungsoption</td></tr></tbody></table></div>
<p>Inländische Banken führen die Steuer meist automatisch ab. Bei ausländischen Brokern musst du dich oft selbst darum kümmern.</p>
<h3>Der Steuerstundungseffekt</h3><p><mark>Nicht realisierte Kursgewinne werden in der Regel erst beim Verkauf besteuert. Bis dahin arbeitet auch das Geld, das dem Staat zusteht.</mark> Wer jedes Jahr umschichtet, verliert diesen Vorteil.</p>
<h3>Fonds haben eigene Regeln</h3><p>In Deutschland wird bei thesaurierenden Fonds jährlich eine Vorabpauschale angesetzt, bei Aktienfonds sind 30 % der Erträge steuerfrei (Teilfreistellung). In Österreich werden ausschüttungsgleiche Erträge jährlich besteuert, wichtig ist dort der Status „Meldefonds“.</p>
<h3>Verluste und Quellensteuer</h3><p>Verluste mindern Gewinne, allerdings mit Einschränkungen je nach Land und Anlageart. Auf ausländische Dividenden behält oft auch das andere Land Steuer ein. Doppelbesteuerungsabkommen sorgen dafür, dass ein Teil angerechnet oder erstattet wird.</p>
<p class="leise klein">Stand 2026, vereinfacht und ohne Gewähr. Das ersetzt keine Steuerberatung.</p>`,
  ["Nettorendite = Bruttorendite × (1 − Steuersatz), bei jährlicher Besteuerung", "Endwert bei Steuer am Ende = K × [(1 + r)ⁿ − ((1 + r)ⁿ − 1) × s]"],
  { titel: "Jährlich oder erst am Ende versteuern?", felder: [["k", "Anlage", 1000, 100000, 1000, 10000, "€"], ["r", "Rendite", 1, 12, 0.5, 7, "%"], ["s", "Steuersatz", 0, 35, 0.5, 26.5, "%"], ["n", "Laufzeit", 1, 40, 1, 25, "Jahre"]],
    rechne(v) { const r = v.r / 100, s = v.s / 100, ende = (n) => v.k * ((1 + r) ** n - ((1 + r) ** n - 1) * s), jahr = (n) => v.k * (1 + r * (1 - s)) ** n; return { werte: [["Steuer erst am Ende", eur(ende(v.n))], ["Steuer jedes Jahr", eur(jahr(v.n))], ["Vorteil der Stundung", eur(ende(v.n) - jahr(v.n))]], satz: "Gleiche Rendite, gleicher Steuersatz. Der Unterschied entsteht nur durch den Zeitpunkt. Freibeträge sind nicht berücksichtigt.", chart: { x: "Jahr", fmt: (y) => eur(y), reihen: [["Steuer am Ende", reihe(v.n, ende)], ["Steuer jährlich", reihe(v.n, jahr)]] } }; } }, [
    ["Warum hilft langes Halten steuerlich?", "Die Steuer wird gestundet und das Geld verzinst sich weiter", ["Der Steuersatz sinkt jedes Jahr", "Kursgewinne verfallen"], "Bei wertsteigernden Anlagen ohne laufende Besteuerung bleibt mehr Kapital investiert."],
    ["Deutschland, Single, 1.400 € Zinsen, sonst keine Kapitalerträge. Wie viel ist steuerpflichtig?", "400 €", ["1.400 €", "0 €"], "1.000 € bleiben durch den Sparer-Pauschbetrag frei."],
    ["Was regelt ein Doppelbesteuerungsabkommen?", "Wie zwei Staaten dieselben Einkünfte besteuern dürfen", ["Den Wechselkurs für Steuern", "Den Leitzins"], "So wird etwa Quellensteuer auf Auslandsdividenden teilweise angerechnet."]]);

L("unternehmenssteuer", "Unternehmens- und Umsatzsteuer", 6, "Wie viel vom Firmengewinn beim Eigentümer ankommt, entscheidet über Rechtsform und Finanzierung.",
  `<h3>Steuern auf den Gewinn</h3><ul><li><b>Deutschland:</b> Kapitalgesellschaften zahlen 15 % Körperschaftsteuer plus 5,5 % Soli darauf (15,825 %) und Gewerbesteuer je nach Gemeinde. Zusammen sind es meist rund 30 %. Ab 2028 soll der Körperschaftsteuersatz laut Gesetz schrittweise auf 10 % im Jahr 2032 sinken.</li><li><b>Österreich:</b> 23 % Körperschaftsteuer, keine Gewerbesteuer.</li></ul>
<h3>Zwei Ebenen</h3><p>Schüttet eine GmbH oder AG aus, zahlt zusätzlich der Eigentümer Steuer auf die Dividende. <mark>Schuldzinsen mindern dagegen grundsätzlich schon den Gewinn der Firma.</mark> Daher stammt der Steuervorteil von Fremdkapital, den du im WACC und bei der Kapitalstruktur wiederfindest. Zinsschranken begrenzen ihn.</p>
<p>Personengesellschaften und Einzelunternehmen zahlen selbst keine Körperschaftsteuer, ihr Gewinn wird bei den Inhabern mit Einkommensteuer belegt.</p>
<h3>Umsatzsteuer</h3><p>Sie beträgt normalerweise 19 % in Deutschland und 20 % in Österreich. Firmen ziehen die selbst gezahlte Vorsteuer ab und führen nur die Differenz ab. Für sie ist sie ein durchlaufender Posten, wirtschaftlich trägt sie der Endkunde. In der GuV stehen Umsätze daher netto.</p>
<h3>Steuerbilanz und Handelsbilanz</h3><p>Der steuerliche Gewinn weicht oft vom ausgewiesenen ab, etwa durch schnellere Abschreibungen. Daraus entstehen latente Steuern, ein Kernthema im Ordner Accounting.</p>`,
  ["Gewerbesteuer = Gewinn × 3,5 % × Hebesatz", "Gesamtlast bei Ausschüttung = 1 − (1 − t_Firma) × (1 − t_Dividende)", "Zahllast = Umsatzsteuer − Vorsteuer"],
  { titel: "Was beim Eigentümer ankommt", felder: [["g", "Gewinn vor Steuern", 10000, 1000000, 10000, 100000, "€"], ["h", "Gewerbesteuer-Hebesatz (DE)", 200, 600, 10, 410, "%"], ["q", "Ausschüttung", 0, 100, 5, 100, "%"]],
    rechne(v) { const tDE = 0.15825 + 0.035 * v.h / 100, f = (t, d) => v.g * (1 - t) * (1 - v.q / 100 * d), a = f(tDE, 0.26375), b = f(0.23, 0.275); return { werte: [["Firmensteuer Deutschland", pct(tDE * 100, 1)], ["Nach allen Steuern DE", eur(a)], ["Firmensteuer Österreich", pct(23, 1)], ["Nach allen Steuern AT", eur(b)]], satz: `Gesamtbelastung: ${pct((1 - a / v.g) * 100)} in Deutschland, ${pct((1 - b / v.g) * 100)} in Österreich. Vereinfacht, ohne Freibeträge, Hinzurechnungen und Kirchensteuer.` }; } }, [
    ["Firmensteuer 30 %, Dividendensteuer 25 %. Wie hoch ist die Gesamtlast bei voller Ausschüttung?", "47,5 %", ["55 %", "27,5 %"], "1 − 0,70 × 0,75 = 47,5 %. Die zweite Steuer fällt nur auf den Rest an."],
    ["Wer trägt die Umsatzsteuer wirtschaftlich?", "Der Endverbraucher", ["Jede Firma der Lieferkette in voller Höhe", "Die Aktionäre"], "Vorsteuerabzugsberechtigte Firmen reichen sie nur durch."],
    ["Warum ist Fremdkapital steuerlich begünstigt?", "Zinsen mindern den steuerpflichtigen Gewinn", ["Kredite sind steuerfreie Einnahmen", "Banken zahlen keine Steuern"], "Dividenden werden dagegen aus bereits versteuertem Gewinn gezahlt."]]);
