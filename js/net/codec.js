// Übertragungsformat: Der Stand des Coups als kleine Blöcke. Verschickt werden nur Blöcke, die sich geändert haben.
//   f0… Weg der Teamfiguren    m0… ihr Zustand      e0… Aufmerksamkeit    g0… Wachen    k0… Kameras
//   t0… Türen    l0… Laser     b Beute    d Dinge   r Tresorringe    w Walzen    q0… Saugroboter    s Abschaltzeiten    z Merker    A Alarm    a Affen    x Ergebnis
// Laufende Zeiten stehen als Endzeitpunkt darin. So ändern sie sich nicht in jeder Meldung.
(() => {
const Coup = globalThis.Coup, K = Coup.Karte, { winkelDiff } = Coup;

/** Muss bei Gastgeber und Mitspielern gleich sein. Bei jeder Änderung am Protokoll erhöhen. */
const PROTOCOL = 2;
/** Kurzfassung aller Orte: Unterschiedliche Stände würden Türen und Beute vertauschen. */
const MARKE = [PROTOCOL, K.team.length, ...Coup.Orte.flatMap((o) => ['raeume', 'tueren', 'beute', 'dinge', 'verstecke', 'schaechte', 'kameras', 'laser', 'wachen', 'roboter', 'eingaenge'].map((k) => Coup.karteVon(o)[k].length))].join('.');

const ZUSTAND = ['frei', 'versteckt', 'decke', 'schacht', 'gefangen', 'raus'];
const WACHE = ['runde', 'neugierig', 'spur', 'suche', 'jagd', 'schlaf', 'kuschel'];
const MERKER = ['hatSchluessel', 'hatReplik', 'kenntCode', 'diamantWeg', 'tauschOk', 'gitterZu'];
const PAUSEN = ['stromAus', 'pultAus', 'plattenAus', 'sperre', 'horn'];

const int = Math.round, zehntel = (v) => Math.round(v * 10) / 10;
const winkel = (w) => int(winkelDiff(w, 0) * 100);
/** Verschickte Zahlen auf drei Stellen kürzen. */
const kurz = (v) => (typeof v === 'number' ? int(v * 1000) / 1000 : v);

/** Weg einer Figur als ganze Zahlen: Millimeter, Hundertstel Bogenmaß, Haltung. */
const packWeg = (m) => [int(m.x * 1000), int(m.z * 1000), winkel(m.blick), (m.schleich ? 1 : 0) | (m.renn ? 2 : 0)];

/** Prüft einen Weg aus dem Netz; null bei unbrauchbaren Werten. */
function unpackWeg(p) {
  if (!Array.isArray(p) || p.length < 4 || !p.every(Number.isFinite)) return null;
  const x = p[0] / 1000, z = p[1] / 1000;
  return x < -1 || z < -1 || x > K.B || z > K.H ? null : { v: [x, z, p[2] / 100], schleich: !!(p[3] & 1), renn: !!(p[3] & 2) };
}

/** Der ganze Stand als Blöcke. Fußspuren laufen getrennt, weil ständig neue dazukommen. */
function stand(S) {
  const ende = (v) => (v > 0 ? zehntel(S.zeit + v) : 0), aus = {};
  S.team.forEach((m, i) => {
    aus[`f${i}`] = packWeg(m);
    aus[`m${i}`] = [m.spieler, ZUSTAND.indexOf(m.zustand), m.sprung, m.versteck || 0, m.diamant ? 1 : 0, m.beute, ende(m.cd), ende(m.wirkt), ende(m.schutz), m.folgt,
      m.tut ? [m.tut.text, m.tut.dauer, ende(m.tut.dauer - m.tut.t)] : 0, m.zustand === 'schacht' ? [m.schachtVon.id, m.schachtZiel.id, ende(m.schachtT), kurz(m.schachtD)] : 0];
    aus[`e${i}`] = int(m.entdeckt * 20);
  });
  S.wachen.forEach((g, i) => { aus[`g${i}`] = [int(g.x * 100), int(g.z * 100), winkel(g.blick), int(g.meter * 50), int(g.tempo * 10), WACHE.indexOf(g.zustand)]; });
  S.kameras.forEach((k, i) => { aus[`k${i}`] = [winkel(k.blick), int(k.meter * 20), ende(k.aus)]; });
  S.tueren.forEach((t, i) => { aus[`t${i}`] = [t.zu ? 1 : 0, ende(t.keil)]; });
  S.laser.forEach((l, i) => { aus[`l${i}`] = ende(l.gehackt); });
  aus.b = S.beute.map((b) => (b.weg ? 1 : 0)).join('');
  aus.d = S.dinge.map((d) => [d.weg ? 1 : 0, ende(d.t), ende(d.cd)]);
  aus.r = S.ringe;
  aus.w = S.walzen;
  S.roboter.forEach((q, i) => { aus[`q${i}`] = [int(q.x * 100), int(q.z * 100), winkel(q.blick), ende(q.aus), ende(q.ruf), ende(q.warte)]; });
  aus.s = PAUSEN.map((k) => ende(S[k]));
  aus.z = [...MERKER.map((k) => (S[k] ? 1 : 0)), S.wachsam, S.gesichtet, S.fehlversuche];
  aus.A = S.alarm ? [ende(S.alarm.rest), S.alarm.ganz, zehntel(S.zeit - S.alarm.t), S.alarm.grund] : 0;
  aus.a = S.affen.map((a) => [int(a.x * 100), int(a.z * 100), int(a.vx * 100), int(a.vz * 100), zehntel(S.zeit - a.t)]);
  aus.x = S.ende || 0;
  return aus;
}

const packTritt = (S, t) => [t.id, t.wer, int(t.x * 100), int(t.z * 100), winkel(t.w), zehntel(S.zeit - t.t), t.links];
const unpackTritt = ([id, wer, x, z, w, seit, links]) => ({ id, wer, x: x / 100, z: z / 100, w: w / 100, seit, links, t: 0 });

/** Entstehen beim Mitspieler selbst aus der Bewegung. */
const STUMM = new Set(['schritt', 'gschritt', 'tuer']);

function packEreignis({ typ, ...rest }) {
  const d = {};
  for (const k of Object.keys(rest)) if (rest[k] !== undefined) d[k] = kurz(rest[k]);
  return [typ, d];
}

Object.assign(Coup.Netz, { PROTOCOL, MARKE, ZUSTAND, WACHE, MERKER, PAUSEN, STUMM, packWeg, unpackWeg, stand, packTritt, unpackTritt, packEreignis });
})();
