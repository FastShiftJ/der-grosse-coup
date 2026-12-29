/* Der große Coup – Ton: Geräusche und Musik, komplett im Browser erzeugt */
(() => {
const Coup = globalThis.Coup;
let c = null, haupt, musik, effekt, hall, rausch, naechste = 0, takt = 0, stimmung = 'titel', meer = false, uhr = null, stumm = false;
const laut = { musik: .6, effekte: .8 };
const hz = n => 440 * 2 ** ((n - 69) / 12);

function an() {
  if (c) { if (c.state === 'suspended') c.resume().catch(() => {}); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try { c = new A(); } catch { return; }
  haupt = c.createDynamicsCompressor(); haupt.connect(c.destination); musik = c.createGain(); effekt = c.createGain(); musik.connect(haupt); effekt.connect(haupt);
  rausch = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  hall = c.createDelay(1); hall.delayTime.value = .21; const r = c.createGain(); r.gain.value = .3; hall.connect(r); r.connect(hall); r.connect(musik); pegel(); naechste = c.currentTime + .1; uhr = setInterval(planen, 60);
}
function pegel() { if (!c) return; musik.gain.setTargetAtTime(stumm ? 0 : laut.musik * .5, c.currentTime, .05); effekt.gain.setTargetAtTime(stumm ? 0 : laut.effekte * .8, c.currentTime, .05); }
function ton(f, t, l, g, o = {}) {
  const q = c.createOscillator(), a = c.createGain(); q.type = o.art || 'sine'; q.frequency.setValueAtTime(f, t); if (o.bis) q.frequency.exponentialRampToValueAtTime(o.bis, t + l);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (o.an || .006)); a.gain.exponentialRampToValueAtTime(.0008, t + l); let z = a;
  if (o.tief) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = o.tief; a.connect(b); z = b; }
  q.connect(a); z.connect(o.ziel || effekt); if (o.hall) a.connect(hall); q.start(t); q.stop(t + l + .05);
}
function zisch(t, l, g, f, o = {}) {
  const q = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); q.buffer = rausch; b.type = o.art || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.bis) b.frequency.exponentialRampToValueAtTime(o.bis, t + l); b.Q.value = o.q || 1;
  a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + l); q.connect(b); b.connect(a); a.connect(o.ziel || effekt); q.start(t, Math.random() * .5); q.stop(t + l + .02);
}
/* Krimi-Jazz in e-Moll: Kontrabass, Fingerschnipsen, Besen, Vibraphon */
const BASS = [40, 43, 45, 46, 47, 45, 43, 38, 40, 43, 45, 46, 47, 50, 49, 47, 45, 48, 50, 51, 52, 50, 48, 47, 47, 46, 45, 43, 42, 43, 38, 39];
const VIBRA = [[0, 71], [1.5, 74], [2, 76], [3.5, 75], [4, 74], [5.5, 71], [16, 72], [17.5, 76], [18, 81], [19.5, 80], [20, 76], [24, 78], [25.5, 75], [26, 71], [27.5, 69], [28, 66]];
/* An Bord: Tango in a-Moll mit Akkordeon, dazu Wellen und Möwen */
const BASS_MEER = [45, 40, 45, 48, 50, 45, 50, 53, 52, 47, 52, 56, 45, 48, 47, 44, 45, 40, 45, 48, 53, 48, 53, 57, 52, 47, 44, 52, 45, 52, 45, 44];
const AKK = [[57, 60, 64], [57, 62, 65], [56, 59, 64], [57, 60, 64], [57, 60, 64], [57, 60, 65], [56, 59, 62], [57, 60, 64]];
const MELODIE = [[0, 76], [1.5, 75], [2, 76], [3, 72], [4, 74], [5.5, 77], [6, 74], [8, 71], [9.5, 74], [10, 80], [11, 76], [12, 72], [16, 81], [17.5, 80], [18, 81], [19, 76], [20, 77], [21.5, 81], [22, 77], [24, 76], [25.5, 74], [26, 71], [28, 69]];
function tango(t, i, s, m, leise) {
  if (i % 2 || i % 8 === 0) for (const k of AKK[i >> 2]) ton(hz(k), t, i % 2 ? .13 : .26, .034 * leise, { ...m, art: 'sawtooth', tief: 1900, an: .02 });
  if (i % 4 === 3) for (const k of AKK[i >> 2]) ton(hz(k), t + s * .5, .1, .026 * leise, { ...m, art: 'sawtooth', tief: 1700, an: .015 });
  if (i % 8 === 0) zisch(t, s * 6, .12 * leise, 260, { ...m, bis: 720, q: .6 }); if (i === 14 && Math.random() < .5) for (let q = 0; q < 3; q++) ton(1500, t + q * .22, .2, .025, { ...m, bis: 980, hall: 1 });
}
const TEMPO = { titel: 104, ruhig: 96, spannung: 118, flucht: 164, sieg: 126 };
function planen() {
  if (!c || c.state !== 'running') return; if (naechste < c.currentTime - .3) naechste = c.currentTime + .05;
  while (naechste < c.currentTime + .18) { const s = 60 / (TEMPO[stimmung] || 100), t = naechste, i = takt % 32; if (stimmung !== 'aus') schlag(t, i, s); naechste += s; takt++; }
}
function schlag(t, i, s) {
  const m = { ziel: musik }, f = stimmung === 'flucht', leise = stimmung === 'ruhig' ? .75 : 1, bord = meer && !f, n = (bord ? BASS_MEER : BASS)[i];
  if (bord) tango(t, i, s, m, leise);
  ton(hz(n - 12 + (f ? 12 : 0)), t, s * .95, .5 * leise, { ...m, art: 'triangle', tief: 700, an: .012 }); ton(hz(n), t, .09, .1 * leise, { ...m, art: 'sawtooth', tief: 900 });
  if (i % 4 === 3 || f) ton(hz(n - 12 + (f ? 12 : 0)), t + s * .66, s * .3, .26 * leise, { ...m, art: 'triangle', tief: 600 });
  if (i % 2) { zisch(t, .05, .5 * leise, 2300, { ...m, q: 3 }); zisch(t + .012, .04, .25 * leise, 1500, { ...m, q: 4 }); }
  zisch(t, .06, .07 * leise, 7500, { ...m, art: 'highpass' }); if (i % 2) zisch(t + s * .66, .05, .06 * leise, 8000, { ...m, art: 'highpass' });
  if (f) { ton(110, t, .12, .5, { ...m, bis: 45 }); if (i % 2) zisch(t, .12, .3, 1800, m); if (i % 8 < 3) for (const k of [64, 67, 70]) ton(hz(k), t + (i % 2 ? s * .5 : 0), .13, .06, { ...m, art: 'sawtooth', tief: 2200 }); }
  if (stimmung === 'spannung' && i % 4 === 0) for (const k of [58, 64]) ton(hz(k), t, s * 3.5, .035, { ...m, art: 'sawtooth', tief: 800, an: .5 });
  if (stimmung === 'titel' || stimmung === 'sieg' || (stimmung === 'ruhig' && Math.floor(takt / 32) % 2)) for (const [p, k] of bord ? MELODIE : VIBRA) if (Math.floor(p) === i) { const z = t + (p % 1 ? s * .66 : 0), q = stimmung === 'ruhig' ? .07 : .13; ton(hz(k), z, .9, q, { ...m, hall: 1 }); ton(hz(k) * 4, z, .12, q * .3, m); }
}
const jetzt = () => c.currentTime + .005;
const K = {
  klick: t => ton(520, t, .06, .18, { art: 'triangle', bis: 760 }), wahl: t => { ton(330, t, .07, .2, { art: 'triangle' }); ton(495, t + .06, .1, .2, { art: 'triangle' }); },
  schritt: (t, o) => zisch(t, .05, Math.min(.3, .03 + o.r * .035), o.nass ? 1400 : 520, { q: 1.5 }), gschritt: (t, o) => zisch(t, .07, .22 * o.v, 210, { q: 2 }),
  tuer: t => { ton(140, t, .22, .12, { art: 'sawtooth', bis: 210, tief: 900 }); zisch(t + .18, .05, .2, 400); }, schloss: t => { zisch(t, .03, .5, 2600, { q: 5 }); zisch(t + .1, .05, .5, 1400, { q: 4 }); ton(660, t + .14, .14, .16, { art: 'triangle' }); },
  beute: t => [76, 80, 83, 88].forEach((n, i) => ton(hz(n), t + i * .055, .25, .16, { art: 'triangle' })), fund: t => [71, 76, 79].forEach((n, i) => ton(hz(n), t + i * .08, .3, .18, { art: 'triangle' })),
  diamant: t => [64, 68, 71, 76, 80, 83, 88, 92].forEach((n, i) => ton(hz(n), t + i * .07, .9, .14)), tresor: t => { zisch(t, .5, .4, 300, { bis: 90 }); ton(70, t, .7, .5, { bis: 40 }); [59, 64, 68, 71].forEach(n => ton(hz(n), t + .3, 1.2, .1, { art: 'triangle' })); },
  ring: t => { zisch(t, .035, .5, 1900, { q: 6 }); ton(210, t, .06, .2, { art: 'square', tief: 900 }); }, einrast: t => { zisch(t, .05, .6, 900, { q: 3 }); ton(392, t + .03, .2, .2, { art: 'triangle' }); },
  taste: t => ton(780, t, .08, .16, { art: 'square', tief: 2600 }), falsch: t => { ton(190, t, .22, .25, { art: 'square', tief: 1200 }); ton(150, t + .16, .3, .25, { art: 'square', tief: 1000 }); }, richtig: t => { ton(880, t, .1, .2, { art: 'square', tief: 3000 }); ton(1320, t + .1, .2, .2, { art: 'square', tief: 3500 }); },
  hm: t => { ton(165, t, .16, .3, { art: 'sawtooth', tief: 650, bis: 150 }); ton(160, t + .18, .24, .3, { art: 'sawtooth', tief: 750, bis: 260 }); }, halt: t => { ton(300, t, .13, .34, { art: 'sawtooth', tief: 1300, bis: 420 }); ton(330, t + .14, .3, .34, { art: 'sawtooth', tief: 1400, bis: 220 }); }, ruhig: t => { ton(200, t, .16, .2, { art: 'sawtooth', tief: 650 }); ton(150, t + .16, .22, .2, { art: 'sawtooth', tief: 550 }); },
  pfiff: t => { ton(1300, t, .16, .22, { bis: 1900 }); ton(1900, t + .2, .28, .22, { bis: 1250 }); }, affe: t => { for (let i = 0; i < 5; i++) { zisch(t + i * .11, .07, .4, 5200, { art: 'highpass' }); ton(i % 2 ? 240 : 190, t + i * .11, .06, .3, { art: 'square', tief: 900 }); } },
  automat: t => { for (let i = 0; i < 4; i++) { ton(90 + Math.random() * 40, t + i * .14, .12, .5, { art: 'square', tief: 400 }); zisch(t + i * .14, .08, .3, 700); } }, grammo: t => [62, 66, 69, 66].forEach((n, i) => ton(hz(n), t + i * .17, .2, .2, { art: 'sawtooth', tief: 1500 })), telefon: t => { for (let i = 0; i < 12; i++) ton(i % 2 ? 1400 : 1180, t + i * .045, .05, .2, { art: 'triangle' }); },
  hack: t => { for (let i = 0; i < 8; i++) ton(500 + Math.random() * 1600, t + i * .045, .04, .13, { art: 'square', tief: 3500 }); ton(900, t + .4, .4, .2, { bis: 90 }); }, strom: t => { ton(400, t, .9, .3, { art: 'sawtooth', bis: 35, tief: 1200 }); zisch(t, .1, .5, 3000); }, stromda: t => ton(60, t, .7, .3, { art: 'sawtooth', bis: 330, tief: 1200 }),
  wusch: t => zisch(t, .35, .4, 500, { bis: 3500, q: 1.5 }), puff: t => { zisch(t, .3, .5, 1200, { bis: 300 }); ton(520, t + .08, .25, .16, { art: 'triangle', bis: 1040 }); }, keil: t => { ton(160, t, .1, .5, { art: 'square', tief: 700 }); zisch(t, .06, .5, 900); }, versteck: t => { zisch(t, .14, .3, 700); zisch(t + .12, .08, .3, 350); },
  laser: t => ton(1500, t, .35, .3, { art: 'sawtooth', bis: 120, tief: 3500 }), glas: t => { for (let i = 0; i < 5; i++) ton(2200 + Math.random() * 2500, t + i * .03, .12, .09); }, alarm: t => { for (let i = 0; i < 6; i++) ton(i % 2 ? 620 : 830, t + i * .24, .24, .28, { art: 'square', tief: 2200 }); }, sirene: t => { ton(620, t, .48, .09, { art: 'square', tief: 1600, bis: 840 }); ton(840, t + .5, .48, .09, { art: 'square', tief: 1600, bis: 620 }); },
  gefangen: t => { [330, 294, 262, 196].forEach((f, i) => ton(f, t + i * .17, .24, .26, { art: 'sawtooth', tief: 1100 })); }, frei: t => [60, 67, 72].forEach((n, i) => ton(hz(n), t + i * .07, .2, .2, { art: 'triangle' })), gitter: t => { for (let i = 0; i < 6; i++) zisch(t + i * .08, .07, .4, 1700 - i * 180, { q: 4 }); ton(70, t + .5, .4, .7, { bis: 40 }); },
  robo: t => { for (let i = 0; i < 6; i++) ton(i % 2 ? 1900 : 1450, t + i * .09, .07, .2, { art: 'square', tief: 4200 }); }, petze: t => { for (let i = 0; i < 3; i++) { ton(950, t + i * .2, .16, .3, { art: 'sawtooth', tief: 3200, bis: 1900 }); zisch(t + i * .2, .12, .2, 2600, { q: 4 }); } },
  horn: t => { for (const [f, g] of [[98, .5], [147, .34], [196, .16]]) ton(f, t, 1.9, g, { art: 'sawtooth', tief: 520, an: .12 }); }, glocke: t => { for (let i = 0; i < 4; i++) { ton(880, t + i * .3, .7, .22); ton(2217, t + i * .3, .4, .08); } }, klavier: t => [64, 67, 71, 76, 74, 71, 67, 72].forEach((n, i) => ton(hz(n), t + i * .11, .3, .2, { art: 'triangle' })),
  wuff: t => { ton(420, t, .1, .34, { art: 'sawtooth', tief: 1500, bis: 210 }); ton(470, t + .2, .12, .34, { art: 'sawtooth', tief: 1500, bis: 230 }); }, herz: t => [72, 76, 79].forEach((n, i) => ton(hz(n), t + .3 + i * .07, .25, .12, { art: 'triangle' })), schnarch: t => { zisch(t, .7, .12, 240, { bis: 420, q: 3 }); },
  knarz: t => { ton(150, t, .16, .14, { art: 'sawtooth', tief: 800, bis: 95 }); zisch(t, .06, .16, 700, { q: 3 }); }, dreh: t => ton(620, t, .03, .05, { art: 'square', tief: 1800 }), bingo: (t, o) => [76, 80, 83].forEach((n, i) => ton(hz(n + (o.n || 0) * 2), t + i * .05, .2, .17, { art: 'square', tief: 3200 })), erfolg: t => [72, 76, 79, 84, 88].forEach((n, i) => ton(hz(n), t + i * .09, .5, .16, { art: 'triangle' })), blatt: t => zisch(t, .16, .25, 1800, { bis: 3600, q: .8 }),
  tick: t => ton(1000, t, .05, .2, { art: 'square', tief: 2500 }), stern: (t, o) => { ton(hz(76 + (o.n || 0) * 2), t, .4, .2, { art: 'triangle' }); ton(hz(88 + (o.n || 0) * 2), t, .3, .08); }, niete: t => { [55, 54, 53, 52].forEach((n, i) => ton(hz(n), t + i * .3, .4, .25, { art: 'sawtooth', tief: 900 })); },
};
Coup.Ton = {
  an, spiel(n, o = {}) { if (c && c.state === 'running' && !stumm && K[n]) try { K[n](jetzt(), o); } catch {} },
  ort(id) { meer = id === 'schiff'; }, stimmung(s) { if (s !== stimmung) { stimmung = s; takt = Math.ceil(takt / 8) * 8; } }, regler(m, e, s) { laut.musik = m; laut.effekte = e; stumm = s; pegel(); }, ruhe(p) { if (c) p ? c.suspend().catch(() => {}) : c.resume().catch(() => {}); }, get laeuft() { return c?.state === 'running'; },
};
})();
