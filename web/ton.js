// Kampfklänge und Filmmusik über Web Audio. Alles ist mit ton/klaenge-erzeugen.py selbst berechnet, nur Münzen und Steinklang stammen von Kenney.nl (CC0, siehe ton/LIZENZ-kenney.txt).
const TON = (() => {
  const LAUT = { hieb1: .42, hieb2: .42, hieb3: .42, schlag1: .62, schlag2: .62, schlag3: .62, schlag4: .62, klirr1: .5, klirr2: .5, klirr3: .5, wucht: .95, explosion: .9, blitz: .55, welle: .6, fluch: .6, flamme: .65, stern: .5, anstieg: .55, schnitt: .7, augen: .6, boss: .9, flug: .5, schlittern: .5, karte: .6, sieg: .5, niederlage: .5, muenzen: .45, stein: .45 };
  const MUSIK = ["musik-auftakt", "musik-kampf", "musik-boss", "musik-finale"], MUSIKLAUT = .23, puffer = {}, geholt = {};
  let ctx = null, effekte, musikbus, spur = null;
  const an = () => localStorage.getItem("ton") !== "aus";
  // Erst nach einer Berührung oder einem Klick darf der Browser Ton abspielen
  const wecke = () => {
    if (!an()) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC();
      const presse = ctx.createDynamicsCompressor(); presse.threshold.value = -12; presse.knee.value = 8; presse.ratio.value = 5; presse.attack.value = .003; presse.release.value = .16; presse.connect(ctx.destination); // hält dichte Szenen zusammen, ohne zu übersteuern
      effekte = ctx.createGain(); effekte.gain.value = .78; effekte.connect(presse); musikbus = ctx.createGain(); musikbus.gain.value = MUSIKLAUT; musikbus.connect(presse);
    }
    if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {}); // iPhones melden nach Anruf oder App-Wechsel „interrupted“ statt „suspended“
    return ctx;
  };
  // iPhone: „playback“ spielt auch bei eingeschaltetem Stummschalter, „ambient“ lässt fremde Musik weiterlaufen. Deshalb gilt „playback“ erst ab dem Kampf.
  const sitzung = (art) => { try { if (navigator.audioSession && navigator.audioSession.type !== art) navigator.audioSession.type = art; } catch {} };
  // Muss direkt in der Berührung laufen: Ein stummer Ton schaltet die Wiedergabe auf iPhones frei
  const entsperre = () => {
    if (!an() || ctx?.state === "running") return; if (!ctx) sitzung("ambient"); if (!wecke()) return;
    const q = ctx.createBufferSource(); q.buffer = ctx.createBuffer(1, 1, 22050); q.connect(ctx.destination); q.start(0);
  };
  const hole = (n) => geholt[n] ||= fetch("ton/" + n + ".m4a").then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then((b) => new Promise((ok, nein) => ctx.decodeAudioData(b, ok, nein))).then((p) => { puffer[n] = p; }).catch(() => { delete geholt[n]; });
  // Klänge laden erst mit dem ersten Kampf, nicht schon beim Öffnen der App
  const bereit = () => { if (!an()) return null; sitzung("playback"); if (!wecke()) return null; for (const n of [...MUSIK, ...Object.keys(LAUT)]) if (!puffer[n]) hole(n); return ctx; };
  const spiele = (n, { laut = 1, tempo = 1, spaeter = 0 } = {}) => {
    if (!wecke() || !puffer[n] || ctx.state !== "running") return;
    const q = ctx.createBufferSource(), v = ctx.createGain(), t = ctx.currentTime + spaeter; q.buffer = puffer[n]; q.playbackRate.value = tempo; v.gain.value = (LAUT[n] || .5) * laut; q.connect(v).connect(effekte); q.start(t);
    if (n === "wucht" || n === "explosion" || n === "boss") { const g = musikbus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(MUSIKLAUT * .4, t, .02); g.setTargetAtTime(MUSIKLAUT, t + .35, .35); } // Musik tritt zurück
  };
  const verklinge = (dauer) => { if (!spur) return; const { q, v } = spur, t = ctx.currentTime; spur = null; v.gain.cancelScheduledValues(t); v.gain.setValueAtTime(v.gain.value, t); v.gain.linearRampToValueAtTime(0, t + dauer); for (const x of q) x.stop(t + dauer + .02); };
  // Musik folgt der Filmzeit: In jedem Bild wird gemeldet, welches Stück an welcher Stelle (Sekunden) laufen soll. Startet, springt oder verstummt nur bei Bedarf.
  const musik = (namen, stelle = 0, aus = .12) => {
    if (!ctx || ctx.state !== "running") return; if (!namen || !an()) return verklinge(aus);
    const da = namen.filter((n) => puffer[n]), id = da.join(), t = ctx.currentTime; if (spur?.id === id && Math.abs(t - spur.ab - stelle) < .12) return;
    verklinge(aus); if (!da.length || stelle >= puffer[da[0]].duration) return; const v = ctx.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + .03); v.connect(musikbus);
    spur = { id, ab: t - stelle, v, q: da.map((n) => { const q = ctx.createBufferSource(), l = ctx.createGain(); l.gain.value = n === "musik-boss" ? .7 : 1; q.buffer = puffer[n]; q.connect(l).connect(v); q.start(t, Math.max(0, stelle)); return q; }) };
  };
  const schalte = () => { localStorage.setItem("ton", an() ? "aus" : "an"); if (an()) { bereit(); spiele("hieb1", { laut: .8 }); } else { verklinge(.05); ctx?.suspend(); } return an(); };
  // Bei Touch zählt erst das Loslassen als Berührung, bei der Maus schon das Drücken. Die Zuhörer bleiben, damit der Ton nach einer Unterbrechung zurückkommt.
  for (const e of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(e, entsperre, { passive: true, capture: true });
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (an()) ctx.resume().catch(() => {}); });
  return { an, bereit, spiele, musik, schalte, get ctx() { return ctx; }, get ausgang() { return [effekte, musikbus]; }, puffer };
})();
