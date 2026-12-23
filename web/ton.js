// Kampfklänge: freie Klänge von Kenney.nl (CC0, siehe ton/LIZENZ-kenney.txt), über Web Audio abgespielt
const TON = (() => {
  const LAUT = { treffer: .5, wucht: .85, stempel: .75, klinge: .7, hieb: .35, muenzen: .45, sieg: .5, niederlage: .5, stein: .45 };
  const puffer = {};
  let ctx = null, laden = null;
  const an = () => localStorage.getItem("ton") !== "aus";
  // Erst nach einer Berührung oder einem Klick darf der Browser Ton abspielen
  const bereit = () => {
    if (!an()) return null;
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    laden ||= Promise.all(Object.keys(LAUT).map((n) => fetch("ton/" + n + ".m4a").then((r) => r.arrayBuffer())
      .then((b) => new Promise((ok, nein) => ctx.decodeAudioData(b, ok, nein))).then((p) => { puffer[n] = p; }).catch(() => {})));
    return ctx;
  };
  const spiele = (n, { laut = 1, tempo = 1, spaeter = 0 } = {}) => {
    const c = bereit(); if (!c || !puffer[n] || c.state !== "running") return;
    const q = c.createBufferSource(), v = c.createGain();
    q.buffer = puffer[n]; q.playbackRate.value = tempo; v.gain.value = (LAUT[n] || .5) * laut;
    q.connect(v).connect(c.destination); q.start(c.currentTime + spaeter);
  };
  const schalte = () => { localStorage.setItem("ton", an() ? "aus" : "an"); if (an()) { bereit(); spiele("hieb", { laut: .8 }); } else ctx?.suspend(); return an(); };
  addEventListener("pointerdown", bereit, { passive: true }); addEventListener("keydown", bereit);
  return { an, bereit, spiele, schalte };
})();
