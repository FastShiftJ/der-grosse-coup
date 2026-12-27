// Mehrspieler ohne Browser: Jede Aktion muss beim Gastgeber und bei allen Mitspielern ankommen. Aufruf: node tests/actions.mjs
import { Coup, Netz, pruefe, fazit, TAKT } from './laden.mjs';

const K = Coup.Karte;
const N = new Netz({ team: ['pixel', 'klick', 'tamtam', 'gecko'], anzahl: 2 });
const H = N.sim, [B, C] = [N.mit.get(1), N.mit.get(2)], alle = [H, B.sim, C.sim];
for (const s of alle) for (const g of s.wachen) g.x0 = g.x;
const wachenWeg = () => { for (const g of H.wachen) { g.x = 44; g.z = 0; g.weg = [[44, 0]]; g.sitzt = true; g.basis = -Math.PI / 2; g.wp = 0; g.zustand = 'runde'; g.pfad = null; } };
H.stepWache = () => {}; wachenWeg();                                  // Statisten, damit nur die Aktionen zählen
const hin = (m, x, z) => { H.versetze(m, x, z); N.takt(0.6); };
const tuere = (id) => alle.map((s) => s.tueren.find((t) => t.id === id).zu);
const [anna, ben, cem, bot] = H.team;
N.takt(1);

console.log('Beitritt');
pruefe(B.sim.aktiv.id === 'klick' && C.sim.aktiv.id === 'tamtam' && bot.spieler === null, 'jeder bekommt seine Figur, der vierte Platz ist frei');
pruefe(alle.every((s) => s.code === H.code && s.ringe.join() === H.ringe.join()), 'gleicher Code und gleiche Tresorringe');
pruefe(alle.every((s) => s.team.every((m, i) => Math.hypot(m.x - H.team[i].x, m.z - H.team[i].z) < 0.05)), 'alle stehen am selben Ort');

console.log('Bewegung');
hin(ben, 22, 26); hin(cem, 22, 24);
let x0 = B.sim.aktiv.z; N.takt(TAKT * 3, { 1: { x: 0, z: 1 } });
pruefe(B.sim.aktiv.z > x0 + 0.05, 'eigene Figur läuft sofort los');
N.takt(1.2, { 1: { x: 0, z: 1 } }); N.takt(1.2);
pruefe(Math.hypot(ben.x - B.sim.aktiv.x, ben.z - B.sim.aktiv.z) < 0.05 && Math.hypot(C.sim.team[1].x - ben.x, C.sim.team[1].z - ben.z) < 0.05 && ben.z > x0 + 2, `Mitspieler läuft ${(ben.z - x0).toFixed(1)} Felder, bei allen gleich`);
hin(anna, 22, 22); x0 = anna.z; N.takt(1, { 0: { x: 0, z: 1, renn: true } }); N.takt(0.8);
pruefe(anna.z > x0 + 2 && [B, C].every((s) => Math.abs(s.sim.team[0].z - anna.z) < 0.05), 'Gastgeber läuft bei beiden Mitspielern');
B.sim.aktiv.schleich = true; N.takt(1.2);
pruefe(ben.schleich && C.sim.team[1].schleich, 'Schleichen kommt an');
{ const vor = [ben.x, ben.z]; B.sim.aktiv.x = 5; B.sim.aktiv.z = 5; N.takt(1); pruefe(Math.hypot(ben.x - vor[0], ben.z - vor[1]) < 0.3 && Math.hypot(B.sim.aktiv.x - ben.x, B.sim.aktiv.z - ben.z) < 0.3, 'Teleport wird abgewiesen und zurückgesetzt'); }

console.log('Beute und Dinge');
const frei = (o) => { for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (H.begehbar(o.x + dx, o.z + dz) && K.raumBei(o.x + dx, o.z + dz)?.id === K.raumBei(o.x, o.z)?.id) return [o.x + dx, o.z + dz]; };
const tu = (s, key) => { const a = s.sim.aktionen(s.sim.aktiv).find((o) => o.key === key); if (a) s.sim.handle(a); return !!a; };
const b0 = K.beute[0], b1 = K.beute[1];
hin(ben, ...frei(b0)); pruefe(tu(B, b0.id), `Mitspieler greift nach „${b0.name}“`); N.takt(3);
pruefe(alle.every((s) => s.beute[0].weg && s.team[1].beute.includes(b0.id)) && [0, 1, 2].every((i) => N.sah(i, 'beute')), 'Beute ist bei allen weg und bei Klick');
hin(ben, ...frei(b1)); hin(cem, ...frei(b1)); tu(B, b1.id); tu(C, b1.id); N.takt(4);
pruefe(H.team.filter((m) => m.beute.includes(b1.id)).length === 1 && (N.sah(1, 'hinweis', (e) => /schneller/.test(e.text)) || N.sah(2, 'hinweis', (e) => /schneller/.test(e.text))), 'greifen zwei gleichzeitig zu, bekommt es nur einer');
const schl = K.dinge.find((d) => d.id === 'schluessel'); hin(cem, ...frei(schl)); tu(C, 'schluessel'); N.takt(2);
pruefe(alle.every((s) => s.hatSchluessel), 'Schlüssel gehört allen');
hin(ben, ...frei(schl)); hin(ben, 22, 26); { const a = B.sim.aktionen(B.sim.aktiv, false).find((o) => o.key === 'replik'); B.sim.handle(a); N.takt(2); } pruefe(!H.hatReplik, 'Aktion außer Reichweite wird abgewiesen');
{ const d = K.dinge.find((o) => o.id === 'pult'); hin(cem, ...frei(d)); tu(C, 'pult'); N.takt(0.8); N.takt(0.3, { 2: { x: 0, z: 1 } }); N.takt(3); pruefe(!H.pultAus && !cem.tut, 'Weglaufen bricht die Aktion ab'); hin(cem, ...frei(d)); tu(C, 'pult'); N.takt(4); pruefe(alle.every((s) => s.pultAus > 60 && !s.kameras.some((k) => k.an)), 'Laser und Kameras schlafen bei allen'); }

console.log('Türen und Tresor');
const vor = (id, dz) => { const t = H.tueren.find((o) => o.id === id); return H.begehbar(t.x, t.z + dz) ? [t.x, t.z + dz] : H.begehbar(t.x + dz, t.z) ? [t.x + dz, t.z] : [t.x - dz, t.z]; };
hin(cem, ...vor('c1', 1)); C.sim.handle(C.sim.aktionen(C.sim.aktiv).find((o) => o.key === 'c1')); N.takt(0.2);
pruefe(N.sah(2, 'codefeld') && !N.sah(0, 'codefeld') && !N.sah(1, 'codefeld'), 'Codefeld geht nur bei dem auf, der davorsteht');
pruefe(C.sim.codeVersuch('c1', '0000') === 'falsch', 'falscher Code'); N.takt(0.6); pruefe(H.fehlversuche === 1 && B.sim.fehlversuche === 1 && tuere('c1').every(Boolean), 'Fehlversuch zählt bei allen');
pruefe(C.sim.codeVersuch('c1', H.code) === 'richtig', 'richtiger Code'); N.takt(0.6); pruefe(tuere('c1').every((z) => !z), 'Codetür ist bei allen offen');
hin(ben, 22, 8); hin(anna, 21, 8); const ringe = H.ringe.slice(); B.sim.ringDreh(0, 1); H.ringDreh(1, -1); N.takt(0.8);
pruefe(alle.every((s) => s.ringe.join() === H.ringe.join()) && H.ringe.join() !== ringe.join(), 'zwei drehen gleichzeitig am Tresor, alle sehen denselben Stand');
for (let i = 0; i < 3; i++) for (let n = 0; H.ringe[i] && n < 9; n++) { B.sim.ringDreh(i, 1); N.takt(0.4); }
N.takt(0.5); H.tueren.find((t) => t.id === 'v1').zu = true; H.ringe = [3, 0, 0]; N.takt(1);
{ const vorher = B.sim.gedreht; let zurueck = 0, alt = B.sim.ringe[0]; for (let n = 0; n < 5; n++) { B.sim.ringDreh(0, 1); for (let k = 0; k < 6; k++) { N.takt(TAKT * 2); const s = B.sim.ringe[0]; if ((s - alt + 8) % 8 > 1) zurueck++; alt = s; } } N.takt(1); pruefe(!zurueck && B.sim.gedreht === vorher + 5 && !B.sim.drehungen.length && H.ringe[0] === 0, 'schnelles Drehen springt nicht zurück'); }
pruefe(tuere('v1').every((z) => !z) && [0, 1, 2].every((i) => N.sah(i, 'tresor')), 'Tresor geht bei allen auf');

console.log('Fähigkeiten');
hin(cem, 22, 24); C.sim.faehigkeit(24, 26); N.takt(1.6); pruefe(alle.every((s) => s.affen.length === 1) && C.sim.aktiv.cd > 0 && N.sah(1, 'affe'), 'Blechaffe trommelt bei allen, Abklingzeit läuft');
C.sim.pfeife(); N.takt(0.6); pruefe([0, 1, 2].every((i) => N.sah(i, 'pfiff')), 'Pfiff ist überall zu hören');
{ const t = H.tueren.find((o) => o.id === 's3'); hin(ben, ...vor('s3', 1)); B.sim.faehigkeit(); N.takt(0.8); pruefe(alle.every((s) => s.tueren.some((o) => o.keil > 15)), 'Keil steckt bei allen'); }
{ const v = K.verstecke[0], p = frei(v); hin(ben, ...p); tu(B, v.id); N.takt(1); pruefe(alle.every((s) => s.team[1].zustand === 'versteckt'), 'Verstecken'); N.takt(1, { 1: { x: p[0] - v.x, z: p[1] - v.z } }); pruefe(alle.every((s) => s.team[1].zustand === 'frei'), 'Weglaufen verlässt das Versteck'); }

console.log('Freie Figur');
B.sim.setzeFolgen(true); N.takt(0.6); pruefe(bot.folgt === 1 && B.sim.gefolge && !C.sim.gefolge, 'Begleiter folgt dem, der ruft');
hin(ben, 22, 27); N.takt(5); pruefe(Math.hypot(bot.x - ben.x, bot.z - ben.z) < 3, 'Begleiter kommt nach');
pruefe(B.sim.wechsle(3) && !C.sim.wechsle(0), 'freie Figur lässt sich übernehmen, die eines Mitspielers nicht'); N.takt(0.8);
pruefe(bot.spieler === 1 && ben.spieler === null && B.sim.aktiv.id === 'gecko', 'Figurwechsel kommt an');
x0 = bot.x; N.takt(0.8, { 1: { x: 1, z: 0 } }); N.takt(1.2); pruefe(bot.x > x0 + 1 && Math.abs(C.sim.team[3].x - bot.x) < 0.05, 'die neue Figur läuft');
{ const s = K.schaechte[0], z = K.schaechte.find((q) => q.id === s.ziel); hin(bot, ...frei(s)); tu(B, s.id); N.takt(0.9); pruefe(B.sim.aktiv.zustand === 'schacht' && B.sim.aktiv.schachtZiel.id === z.id, 'Gecko kriecht in den Schacht'); N.takt(6); pruefe(bot.zustand === 'frei' && Math.hypot(B.sim.aktiv.x - z.x, B.sim.aktiv.z - z.z) < 2.5, 'und kommt drüben heraus'); }

console.log('Alarm, Netz und Flucht');
hin(ben, 28, 15); H.diamantWeg = true; cem.diamant = true; H.als(cem, () => H.alarmAn('Probe', cem)); N.takt(0.8);
pruefe(alle.every((s) => s.alarm && Math.abs(s.alarm.rest - H.alarm.rest) < 0.6) && [1, 2].every((i) => N.sah(i, 'alarm')), 'Alarm und Fluchtzeit laufen bei allen');
hin(anna, 41, 27); hin(cem, 40, 27); H.fange(H.wachen[0], cem); N.takt(0.8);
pruefe(cem.zustand === 'gefangen' && C.sim.aktiv.id === 'klick' && ben.spieler === 2, 'wer im Netz sitzt, macht mit der freien Figur weiter');
{ const a = H.aktionen(anna).find((o) => o.key === 'frei2'); H.handle(a); N.takt(2.6); pruefe(alle.every((s) => s.team[2].zustand !== 'gefangen') && [0, 1, 2].every((i) => N.sah(i, 'befreit')), 'Befreien'); }
hin(ben, 41, 28); hin(bot, 41, 27); const raus = { 0: { x: 1, z: 0.3 }, 1: { x: 1, z: 0.4 }, 2: { x: 1, z: 0 } };
for (let i = 0; i < 12 && !H.ende; i++) N.takt(1, raus); N.takt(1);
pruefe(H.ende?.sieg && H.ende.raus === 4, `Sieg, ${H.ende?.raus} von 4 draußen`);
pruefe([B, C].every((s) => JSON.stringify(s.sim.ende) === JSON.stringify(H.ende)) && [1, 2].every((i) => N.sah(i, 'ende')), 'gleiches Ergebnis bei allen');
console.log(`  Daten: ${(N.bytes / 1024 / N.jetzt).toFixed(1)} kB/s für alle zusammen`);
fazit();
