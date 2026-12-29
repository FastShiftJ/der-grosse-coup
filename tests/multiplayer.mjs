// Ganzer Coup zu viert ohne Browser: Gastgeber und drei Mitspieler irren mit echten Wachen durch Museum oder Schiff, einer geht,
// einer kommt dazu. Alle Bilder müssen übereinstimmen. Aufruf: node tests/multiplayer.mjs [Schicht] [Startwert] [http|ws] [museum|schiff]
import { Coup, Netz, pruefe, fazit } from './laden.mjs';

const schicht = Number(process.argv[2] ?? 1), saat = Number(process.argv[3] ?? 7), http = process.argv[4] === 'http', ort = process.argv[5] || 'museum';
const N = new Netz({ team: ort === 'schiff' ? ['mops', 'pixel', 'abra', 'turbo'] : ['tamtam', 'pixel', 'klick', 'turbo'], ort, eingang: ort === 'schiff' ? 'luke' : 'rampe', schicht, saat, anzahl: 3, von: http ? 0.08 : 0.03, bis: http ? 0.35 : 0.1 });
const H = N.sim, q = (l, p) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) * p)] : 0; };
let zufall = saat; const rnd = () => { zufall = (zufall * 16807) % 2147483647; return zufall / 2147483647; };
// Wer ziellos läuft, wird sofort geschnappt. Damit der Coup lange genug dauert, zählen Alarm und Netz erst später
for (const f of ['fange', 'alarmAn']) { const echt = H[f]; H[f] = function (...a) { if (this.zeit > 60) echt.apply(this, a); }; }
const ziele = [], fremd = [], eigen = [], wachen = [];
const lenke = (s, i) => {
  const m = s.aktiv; if (m.zustand !== 'frei') return;
  if (!m.pfad && !m.tut) { const a = s.aktionen(m, false).filter((o) => o.dauer && !o.nein && !o.key.startsWith('h') && !o.key.startsWith('aus')); const nah = s.aktionen(m).find((o) => o.dauer && !o.nein && !o.key.startsWith('h'));
    if (nah && rnd() < 0.7) { s.handle(nah); return; }
    const z = a.length && rnd() < 0.7 ? a[Math.floor(rnd() * a.length)] : { x: 1 + rnd() * 43, z: 1 + rnd() * 31 }; s.geheZu(z.x, z.z); m.schleich = rnd() < 0.5; ziele[i] = z; }
  if (rnd() < 0.05) s.faehigkeit(); if (rnd() < 0.03) s.pfeife();
};
let bilder = 0; const t0 = performance.now();
for (let i = 0; i < 480 && !H.ende; i++) {
  N.takt(0.25);
  lenke(H, 0); for (const [id, s] of N.mit) lenke(s.sim, id);
  if (i === 80) { N.gast.remove(3); N.mit.delete(3); pruefe(H.team[3].spieler === null, 'jemand geht, der Rechner übernimmt'); }
  if (i === 120 && !H.ende) { if (N.gast.add(3, 'turbo')) { N.beitreten(3); pruefe(true, 'jemand steigt mitten im Coup ein'); } }
  for (const [id, s] of N.mit) {
    const p = N.gast.peers.get(id).figur; bilder++;
    if (p.nr === s.sim.aktivNr && p.zustand === 'frei' && s.sim.aktiv.zustand === 'frei') eigen.push(Math.hypot(p.x - s.sim.aktiv.x, p.z - s.sim.aktiv.z));
    s.sim.team.forEach((m, n) => { if (m !== s.sim.aktiv && m.zustand === 'frei' && H.team[n].zustand === 'frei') fremd.push(Math.hypot(m.x - H.team[n].x, m.z - H.team[n].z)); });
    s.sim.wachen.forEach((g, n) => wachen.push(Math.hypot(g.x - H.wachen[n].x, g.z - H.wachen[n].z)));
  }
}
N.takt(3);
console.log(`${ort}, Schicht ${schicht}: ${H.zeit.toFixed(0)} s Spielzeit in ${((performance.now() - t0) / 1000).toFixed(0)} s, Ende ${H.ende ? H.ende.grund : '-'}, Alarm ${H.alarm?.grund || '-'}, gesichtet ${H.gesichtet}, Beute ${H.beute.filter((b) => b.weg).length}`);
for (const [n, l] of [['eigene Figur beim Gastgeber', eigen], ['andere Figuren', fremd], ['Wachen', wachen]]) console.log(`  Abstand ${n}: Median ${q(l, 0.5).toFixed(2)}, 95 % ${q(l, 0.95).toFixed(2)} Felder`);
console.log(`  ${(N.bytes / 1024 / N.jetzt).toFixed(1)} kB/s für alle zusammen`);
pruefe(q(wachen, 0.95) < (http ? 3 : 1.6) && q(eigen, 0.95) < (http ? 4 : 2.4), 'Bilder laufen nicht auseinander');
for (const [id, s] of N.mit) {
  const S = s.sim, w = `Mitspieler ${id}: `;
  pruefe(S.beute.every((b, i) => b.weg === H.beute[i].weg) && S.dinge.every((d, i) => d.weg === H.dinge[i].weg) && S.team.every((m, i) => m.beute.join() === H.team[i].beute.join() && m.diamant === H.team[i].diamant), w + 'Beute gleich');
  pruefe(S.tueren.every((t, i) => t.zu === H.tueren[i].zu) && S.ringe.join() === H.ringe.join() && S.walzen.join() === H.walzen.join(), w + 'Türen und Tresor gleich');
  pruefe(S.team.every((m, i) => m.zustand === H.team[i].zustand && m.spieler === H.team[i].spieler) && ['hatSchluessel', 'hatReplik', 'kenntCode', 'diamantWeg', 'wachsam', 'gitterZu'].every((k) => S[k] === H[k]) && !S.alarm === !H.alarm, w + 'Zustände gleich');
  pruefe(JSON.stringify(S.ende) === JSON.stringify(H.ende), w + 'Ergebnis gleich');
  pruefe(S.roboter.every((b, i) => Math.hypot(b.x - H.roboter[i].x, b.z - H.roboter[i].z) < 1.5), w + 'Saugroboter gleich');
  pruefe(Math.abs(S.tritte.length - H.tritte.length) <= 8, w + `Fußspuren ${S.tritte.length}/${H.tritte.length}`);
}
fazit();
