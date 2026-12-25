"use strict";
/* Akademie: drei Stufen, Rechenaufgaben mit wechselnden Zahlen, verteilte Wiederholung, Prüfungen auf Zeit.
   Rechenaufgaben stehen in aufgaben.js. Schlüssel: Quizfrage "lektion:0", Rechenaufgabe "lektion#0". */

const LERNSTUFEN = [
  { nr: 1, titel: T("Fundament", "Foundation"), text: T("Geld, Zinsen, Märkte, Buchführung und Steuern. Hier legst du die Basis.", "Money, interest, markets, bookkeeping and tax. This is where you lay the groundwork.") },
  { nr: 2, titel: T("Aufbau", "Core"), text: T("Die Kernfächer mit ihren Modellen und Kennzahlen: verstehen und selbst rechnen.", "The core subjects with their models and ratios: understand them and do the maths yourself.") },
  { nr: 3, titel: T("Profi", "Pro"), text: T("Spezialwissen, Strategien und Fallstudien auf dem Niveau professioneller Prüfungen.", "Specialist knowledge, strategies and case studies at the level of professional exams.") },
];
const kapitelIn = (nr) => ORDNER.flatMap((o) => o.kapitel.filter((k) => k[2] === nr).map((k) => ({ o, titel: k[0], ids: k[1] })));
const stufenLektionen = (nr) => kapitelIn(nr).flatMap((k) => k.ids).map(lektion);

/* ---------- Rechenaufgaben ---------- */
const aufgabenVon = (id) => AUFGABEN[id] || [];
const aufgabe = (id, j) => ({ ...AUFGABEN[id][j](), typ: "zahl", l: lektion(id), key: id + "#" + j });
const toleranz = (q) => q.tol ?? Math.max(2 * 10 ** -q.d, Math.abs(q.wert) * 0.0005);
// Liest "1.234,5", "1,234.5", "−3,2 %" und Ähnliches. Mehrdeutiges liefert mehrere Deutungen.
function deuteZahl(text) {
  const t = text.replace(/[−–]/g, "-").replace(/[\s\u00a0'’%€$]/g, "");
  const lesarten = [t.replace(/\./g, "").replace(",", "."), t.replace(/,/g, "")];
  return [...new Set(lesarten.filter((x) => /^[+-]?(\d+\.?\d*|\.\d+)$/.test(x)).map(Number))];
}
const stimmt = (q, text) => deuteZahl(text).some((n) => Math.abs(n - q.wert) <= toleranz(q) + 1e-9);
const loesungText = (q) => mitEinheit(zahl(q.wert, q.d), q.e);
const loesungsweg = (q) => h("div.loesung", {}, h("b", {}, T("Lösungsweg", "Solution")), h("ol", {}, q.weg.map((x) => h("li", {}, x))), h("p", {}, T("Ergebnis: ", "Result: "), h("b", {}, loesungText(q))));
function zahlFeld(q, beiEingabe) {
  const feld = h("input", { type: "text", inputmode: "text", autocomplete: "off", "aria-label": T("Dein Ergebnis", "Your result") + (q.e ? " (" + q.e + ")" : ""), oninput: beiEingabe });
  return { feld, el: h("label.zahlfeld", {}, feld, h("span", {}, q.e || "")) };
}
const rundung = (q) => T(q.d ? `Runde auf ${q.d} Nachkommastelle${q.d > 1 ? "n" : ""}.` : "Runde auf eine ganze Zahl.", q.d ? `Round to ${q.d} decimal place${q.d > 1 ? "s" : ""}.` : "Round to a whole number.");

// Übungskarten in einer Lektion. Gelöst zählt, wer mit den aktuellen Zahlen ohne Lösungsweg richtig liegt.
function aufgabenBlock(id, beiGeloest) {
  return h("section.block", {}, h("h2", {}, T("Rechne selbst", "Do the maths")),
    h("p.leise.klein", {}, T("Nimm Taschenrechner oder Tabelle dazu. Bei jedem Versuch kannst du neue Zahlen holen.", "Keep a calculator or spreadsheet handy. You can get new numbers for every attempt.")),
    aufgabenVon(id).map((_, j) => {
      const karte = h("div.aufgabe");
      const neueZahlen = (fokus) => {
        const q = aufgabe(id, j), info = h("div", { "aria-live": "polite" });
        let gesehen = false;
        const { feld, el } = zahlFeld(q);
        const zeigeWeg = h("button.knopf.leise", { type: "button", onclick: () => { gesehen = true; feld.disabled = true; pruefen.remove(); zeigeWeg.remove(); info.replaceChildren(loesungsweg(q), h("p.klein", {}, T("Hol dir neue Zahlen und versuch es selbst.", "Get new numbers and try it yourself."))); } }, T("Lösungsweg zeigen", "Show solution"));
        const pruefen = h("button.knopf", { type: "submit" }, T("Prüfen", "Check"));
        const form = h("form.aufgabenform", { onsubmit: (e) => {
          e.preventDefault(); if (gesehen) return;
          if (!deuteZahl(feld.value).length) { info.textContent = T("Bitte gib eine Zahl ein.", "Please enter a number."); return; }
          if (!stimmt(q, feld.value)) { info.textContent = T("Das stimmt noch nicht. Prüfe Einheit und Rundung und versuch es noch einmal.", "Not quite. Check the unit and rounding, then try again."); feld.select(); return; }
          feld.disabled = true; pruefen.remove(); zeigeWeg.remove(); marke.hidden = false;
          const teile = belohnung(() => { meistere(q.key); beiGeloest(); });
          info.replaceChildren(h("b", {}, T("Richtig.", "Correct.")), belohnungsZeile(teile) || "", loesungsweg(q));
        } }, el, pruefen, zeigeWeg, h("button.knopf.leise", { type: "button", onclick: () => neueZahlen(true) }, T("Neue Zahlen", "New numbers")));
        const marke = h("span.fertig", { hidden: !gemeistert.has(q.key) }, T("Gelöst", "Solved"));
        karte.replaceChildren(h("div.aufgabenkopf", {}, h("b", {}, T("Aufgabe ", "Task ") + (j + 1)), marke), h("p", {}, q.f + " ", h("span.leise.klein", {}, rundung(q))), form, info);
        if (fokus) feld.focus();
      };
      neueZahlen(); return karte;
    }));
}

/* ---------- Wiederholung: Abstände wachsen mit jeder richtigen Antwort ---------- */
const ABSTAENDE = [1, 3, 7, 16, 35, 90]; // Tage
const heuteTag = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
const wiederholung = () => speicher("wiederholung", {}) || {};
const schluesselVon = (id) => [...lektion(id).quiz.map((_, i) => id + ":" + i), ...aufgabenVon(id).map((_, j) => id + "#" + j)];
const alleSchluessel = () => LEKTIONEN.filter((l) => gelernt.has(l.id)).flatMap((l) => schluesselVon(l.id));
// Gelerntes ohne Eintrag (aus der Zeit vor der Wiederholung) ist sofort fällig
const faellige = () => { const w = wiederholung(), t = heuteTag(); return alleSchluessel().filter((k) => !w[k] || w[k][1] <= t); };
function planeLektion(id) { const w = wiederholung(), t = heuteTag(); for (const k of schluesselVon(id)) w[k] ??= [0, t + ABSTAENDE[0]]; sichere("wiederholung", w); }
function notiere(key, richtig) {
  if (!gelernt.has(key.split(/[:#]/)[0])) return;
  const w = wiederholung(), t = heuteTag(), alt = w[key];
  if (!richtig) w[key] = [0, t + ABSTAENDE[0]];
  else if (!alt || alt[1] <= t) { const n = Math.min(ABSTAENDE.length - 1, (alt ? alt[0] : 0) + 1); w[key] = [n, t + ABSTAENDE[n]]; }
  sichere("wiederholung", w);
}
function frageZu(key) { const [, id, art, n] = /^(.+)([:#])(\d+)$/.exec(key), l = lektion(id); return art === "#" ? aufgabe(id, +n) : { ...l.quiz[n], l, key }; }
const WDH_MENGE = 10;
function wiederholungKarte() {
  const n = faellige().length, w = Object.values(wiederholung());
  if (!anzahlGelernt()) return null;
  const morgen = Math.min(...w.map((x) => x[1])) - heuteTag(), sicher = w.filter((x) => x[0] >= 3).length;
  return h("section.wdh", {}, h("div", {}, h("h2", {}, T("Wiederholen", "Review")),
    h("p", {}, n ? T(`${n} ${n === 1 ? "Frage ist" : "Fragen sind"} heute dran. So bleibt Gelerntes im Kopf.`, `${n} ${n === 1 ? "question is" : "questions are"} due today. This is how knowledge sticks.`)
      : T(`Für heute ist alles wiederholt. Weiter geht es ${morgen <= 1 ? "morgen" : `in ${morgen} Tagen`}.`, `All reviewed for today. The next round is ${morgen <= 1 ? "tomorrow" : `in ${morgen} days`}.`)),
    h("p.klein.leise", {}, T(`${sicher} von ${alleSchluessel().length} Fragen sitzen sicher.`, `${sicher} of ${alleSchluessel().length} questions are firmly learned.`))),
    n > 0 && h("a.knopf", { href: "#lernen/wiederholen" }, T("Jetzt wiederholen", "Review now")));
}
function wiederholenSeite() {
  const w = wiederholung(), faellig = faellige();
  if (!faellig.length) return [h("a.klein", { href: "#lernen/einheiten" }, T("Zu den Lerneinheiten", "To the lessons")), h("h1", {}, T("Alles wiederholt", "All caught up")), h("p", { style: "margin-top:16px" }, T("Heute ist keine Frage mehr fällig.", "No more questions are due today."))];
  // Am längsten Überfälliges zuerst
  const fragen = mische(faellig).sort((a, b) => (w[a]?.[1] ?? 0) - (w[b]?.[1] ?? 0)).slice(0, WDH_MENGE).map(frageZu);
  return fragenBlatt({ zurueck: ["#lernen/einheiten", T("Lerneinheiten", "Lessons")], titel: T("Wiederholen", "Review"), fragen, neu: T("Nächste Runde", "Next round"),
    text: T("Was du kannst, kommt in immer größeren Abständen wieder: nach 3, 7, 16, 35 und 90 Tagen. Was nicht sitzt, kommt morgen noch einmal.", "What you know comes back at growing intervals: after 3, 7, 16, 35 and 90 days. What you miss returns tomorrow."),
    ergebnis: (gut) => T(`${gut} von ${fragen.length} richtig. ${faellige().length ? `Heute noch fällig: ${faellige().length}.` : "Für heute ist alles wiederholt."}`, `${gut} of ${fragen.length} correct. ${faellige().length ? `Still due today: ${faellige().length}.` : "All reviewed for today."}`) });
}

/* ---------- Prüfungen auf Zeit ---------- */
const PRUEFUNGEN = [
  { id: "fundament", stufe: 1, titel: T("Zwischenprüfung Fundament", "Foundation exam"), quiz: 14, rechnen: 6, minuten: 35, lektionen: () => stufenLektionen(1) },
  { id: "anleihen-aufbau", stufe: 2, ordner: "fixed-income", titel: T("Fachprüfung Anleihen", "Bond subject exam"), quiz: 10, rechnen: 6, minuten: 35, lektionen: () => fachStufe("fixed-income", 2) },
  { id: "anleihen-profi", stufe: 3, ordner: "fixed-income", titel: T("Meisterprüfung Anleihen", "Bond master exam"), quiz: 10, rechnen: 10, minuten: 60, lektionen: () => [...fachStufe("fixed-income", 2), ...fachStufe("fixed-income", 3)], ehrentitel: T("Zinsprofi", "Master of Rates") },
];
const fachStufe = (id, nr) => ORDNER.find((o) => o.id === id).kapitel.filter((k) => k[2] === nr).flatMap((k) => k[1]).map(lektion);
const pruefungsBest = (p) => speicher("tests", {})["pruefung-" + p.id];
const pruefungBestanden = (p) => (pruefungsBest(p) || 0) >= 70;
const ehrentitel = () => PRUEFUNGEN.filter((p) => p.ehrentitel && pruefungBestanden(p)).map((p) => p.ehrentitel);
const pruefungZeile = (p) => h("div.pruefung", {}, h("div", {}, h("h3", {}, p.titel), h("p.klein.leise", {}, T(`${p.quiz} Fragen, ${p.rechnen} Rechenaufgaben, ${p.minuten} Minuten`, `${p.quiz} questions, ${p.rechnen} calculations, ${p.minuten} minutes`) + (pruefungsBest(p) != null ? T(` · Bestes Ergebnis: ${pruefungsBest(p)} %`, ` · Best result: ${pruefungsBest(p)}%`) : ""))),
  pruefungBestanden(p) && h("span.fertig", {}, T("Bestanden", "Passed")), h("a.knopf", { href: "#lernen/pruefung-" + p.id }, pruefungsBest(p) == null ? T("Zur Prüfung", "Go to exam") : T("Wiederholen", "Retake")));
function pruefungSeite(p) {
  const ls = p.lektionen(), offen = ls.filter((l) => !gelernt.has(l.id)).length, halter = h("div");
  const zurueck = p.ordner ? ["#lernen/" + p.ordner, ORDNER.find((o) => o.id === p.ordner).titel] : ["#lernen/stufe-" + p.stufe, LERNSTUFEN[p.stufe - 1].titel];
  const starte = () => {
    const fragen = [...mische(ls.flatMap((l) => l.quiz.map((q, i) => ({ ...q, l, key: l.id + ":" + i })))).slice(0, p.quiz),
      ...mische(ls.flatMap((l) => aufgabenVon(l.id).map((_, j) => [l.id, j]))).slice(0, p.rechnen).map(([id, j]) => aufgabe(id, j))];
    halter.replaceChildren(...fragenBlatt({ zurueck, titel: p.titel, minuten: p.minuten, lernplan: true, fragen, neu: T("Neue Prüfung", "New exam"),
      text: T("Offene Aufgaben zählen am Ende als falsch. Läuft die Zeit ab, wird automatisch ausgewertet.", "Unanswered tasks count as wrong. When time runs out, the exam is marked automatically."),
      ergebnis: (gut, x) => T(`${gut} von ${fragen.length} richtig (${x} %). `, `${gut} of ${fragen.length} correct (${x}%). `) + (x >= 70 ? T("Bestanden.", "Passed.") : T("Noch nicht bestanden, dafür brauchst du 70 %.", "Not passed yet, you need 70%.")),
      beiErgebnis: (x) => { const t = speicher("tests", {}); t["pruefung-" + p.id] = Math.max(t["pruefung-" + p.id] || 0, x); sichere("tests", t); } }));
    scrollTo(0, 0);
  };
  halter.append(h("article.lektion", {}, h("a.klein", { href: zurueck[0] }, zurueck[1]), h("h1", {}, p.titel),
    h("p.kurz", {}, T(`${p.quiz} Fragen und ${p.rechnen} Rechenaufgaben in ${p.minuten} Minuten.`, `${p.quiz} questions and ${p.rechnen} calculations in ${p.minuten} minutes.`)),
    h("ul", {}, h("li", {}, T("Ab 70 % hast du bestanden.", "You pass with 70% or more.")), h("li", {}, T("Taschenrechner und Tabelle sind erlaubt.", "Calculator and spreadsheet are allowed.")), h("li", {}, T("Danach zeigt dir ein Lernplan, welche Lektionen du nachholen solltest.", "Afterwards a study plan shows which lessons to revisit.")), p.ehrentitel && h("li", {}, T(`Belohnung: der Titel „${p.ehrentitel}“ und 300 XP.`, `Reward: the title “${p.ehrentitel}” and 300 XP.`)), !p.ehrentitel && h("li", {}, T("Belohnung: 300 XP.", "Reward: 300 XP."))),
    offen > 0 && h("p.klein.leise", { style: "margin-top:16px" }, T(`Aus dem Prüfungsstoff ${offen === 1 ? "ist noch 1 Lektion" : `sind noch ${offen} Lektionen`} offen. Du kannst es trotzdem versuchen.`, `${offen} ${offen === 1 ? "lesson" : "lessons"} of the exam material ${offen === 1 ? "is" : "are"} still open. You can try anyway.`)),
    h("div.knopfreihe", { style: "margin-top:26px" }, h("button.knopf", { type: "button", onclick: starte }, T("Prüfung starten", "Start exam")))));
  return [halter];
}
// Lektionen mit Fehlern, die schwächsten zuerst
function lernplan(falsche) {
  const n = new Map(); for (const q of falsche) n.set(q.l, (n.get(q.l) || 0) + 1);
  if (!n.size) return h("div.lernplan", {}, h("h2", {}, T("Dein Lernplan", "Your study plan")), h("p", {}, T("Keine Lücken gefunden.", "No gaps found.")));
  return h("div.lernplan", {}, h("h2", {}, T("Dein Lernplan", "Your study plan")), h("p", {}, T("Hier lohnt es sich am meisten nachzulesen:", "These are the lessons most worth revisiting:")),
    h("ol", {}, [...n].sort((a, b) => b[1] - a[1]).map(([l, x]) => h("li", {}, h("a", { href: "#lernen/" + l.id }, l.titel), h("span.leise.klein", {}, T(` · ${x} Fehler`, ` · ${x} ${x === 1 ? "mistake" : "mistakes"}`))))));
}
function uhrLeiste(minuten, beiEnde) {
  const ende = Date.now() + minuten * 6e4, el = h("div.pruefungsuhr", { role: "timer" }), text = h("b"); el.append(T("Restzeit ", "Time left "), text);
  let gesehen = false;
  const tick = () => { if (el.isConnected) gesehen = true; else if (gesehen) return clearInterval(lauf);
    const s = Math.max(0, Math.ceil((ende - Date.now()) / 1000)); text.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; el.classList.toggle("knapp", s <= 300);
    if (!s) { clearInterval(lauf); beiEnde(); } };
  const lauf = setInterval(tick, 500); tick();
  return { el, stopp: () => { clearInterval(lauf); el.remove(); } };
}

/* ---------- Lernpfad ---------- */
function lernpfad() {
  return h("section.pfad", {}, h("h2", {}, T("Dein Weg zum Profi", "Your path to pro")), h("ol", {}, LERNSTUFEN.map((x) => {
    const ls = stufenLektionen(x.nr), n = ls.filter((l) => gelernt.has(l.id)).length;
    return h("li", {}, h("a", { href: "#lernen/stufe-" + x.nr }, h("span.bereichsnr", { "aria-hidden": "true" }, x.nr), h("h3", {}, x.titel), h("p.klein.leise", {}, x.text), balken(n, ls.length), h("span.klein", {}, T(`${n} von ${ls.length} Lektionen`, `${n} of ${ls.length} lessons`))));
  })));
}
const lektionsListe = (ids) => h("ul", {}, ids.map(lektion).map((x) => h("li", {}, h("a", { href: "#lernen/" + x.id }, h("h3", {}, x.titel),
  gelernt.has(x.id) ? h("span.fertig", {}, T("Gelernt", "Learned")) : h("span.klein.leise", {}, `${x.dauer} min`), h("p", {}, x.kurz)))));
function stufenSeite(nr) {
  const x = LERNSTUFEN[nr - 1], ls = stufenLektionen(nr), n = ls.filter((l) => gelernt.has(l.id)).length, pr = PRUEFUNGEN.filter((p) => p.stufe === nr);
  return [h("a.klein", { href: "#lernen/einheiten" }, T("Zum Lernpfad", "To the learning path")),
    h("div", { style: "margin-top:14px" }, h("h1", {}, T("Stufe ", "Stage ") + nr + ": " + x.titel), h("p.leise", { style: "margin-top:8px" }, x.text), balken(n, ls.length), h("p.leise", {}, T(`${n} von ${ls.length} Lektionen abgeschlossen`, `${n} of ${ls.length} lessons completed`))),
    nr === 3 && h("p", { style: "margin-top:16px" }, T("Bisher ist „Anleihen und Zinsen“ bis zum Profi-Niveau ausgebaut. Die anderen Fächer folgen nach demselben Muster.", "So far, “Bonds and interest rates” goes all the way to pro level. The other subjects will follow the same pattern.")),
    ...kapitelIn(nr).map((k) => h("section.modul", {}, h("div", {}, h("span.klein.leise", {}, k.o.titel), h("h2", {}, k.titel)), lektionsListe(k.ids))),
    pr.length > 0 && h("section.modul", {}, h("div", {}, h("h2", {}, pr.length > 1 ? T("Prüfungen", "Exams") : T("Prüfung", "Exam"))), h("div", {}, pr.map(pruefungZeile)))];
}
