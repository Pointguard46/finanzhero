"use strict";
// Kleine Helfer rund um den Browserspeicher, vor allen anderen App-Skripten geladen
const speicher = (key, leer) => { try { return JSON.parse(localStorage.getItem(key)) ?? leer; } catch { return leer; } };
const sichere = (key, wert) => { try { localStorage.setItem(key, JSON.stringify(wert)); } catch {} };
// Sprache: "de" oder "en". Ein Wechsel lädt die Seite neu, damit alle Texte und Lektionen passen.
const SPRACHE = speicher("sprache", null) === "en" ? "en" : "de";
const EN = SPRACHE === "en";
const T = (de, en) => (EN ? en : de);
const LOC = EN ? "en-GB" : "de-DE";
const PZ = EN ? "%" : " %"; // Prozentzeichen: im Deutschen mit Leerzeichen
// Zahl mit Einheit: deutsch "3,0 %", "500 Mio. €"; englisch "3.0%", "€500m", "$1.07"
const mitEinheit = (t, e) => !e ? t : !EN ? t + " " + e : e === "%" ? t + "%" : /^[€$]/.test(e) ? e[0] + t + e.slice(1) : t + " " + e;
document.documentElement.lang = SPRACHE;
function setzeSprache(s) { if (s === SPRACHE) return; sichere("sprache", s); location.reload(); }
