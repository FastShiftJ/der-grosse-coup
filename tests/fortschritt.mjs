// Tagesaufgabe, Erfolge, Freischaltungen und alte Spielstände, dazu die Eigenheiten des Schiffs. Aufruf: node tests/fortschritt.mjs
import { Coup, pruefe, fazit, TAKT } from './laden.mjs';

const still = { x: 0, z: 0, renn: false }, neu = (o = {}) => new Coup.Sim({ team: ['pixel', 'gecko', 'tamtam'], ort: 'schiff', eingang: 'luke', schicht: 1, saat: 5, ...o });
const lauf = (S, sek, tu) => { for (let t = 0; t < sek; t += TAKT) { tu?.(S); S.schritt(TAKT, still); } };

// Tagesaufgabe: 400 Tage lang gültig und an jedem Gerät gleich
let gut = true; const aufgaben = new Set(), orte = new Set();
for (let i = 0; i < 400; i++) {
  const tag = Coup.tagVon(new Date(2026, 11, 1 + i)), t = Coup.tagesaufgabe(tag), K = Coup.karteVon(t.ort), e = K.eingaenge.find((x) => x.id === t.eingang);
  gut &&= JSON.stringify(t) === JSON.stringify(Coup.tagesaufgabe(tag)) && new Set(t.team).size === 3 && e && (!e.nur || t.team.includes(e.nur)) && !!t.text; aufgaben.add(t.aufgabe); orte.add(t.ort);
}
pruefe(gut && orte.size === 2 && aufgaben.size > 4, `400 Tagesaufgaben gültig (${aufgaben.size} Arten)`);
const T = {}; for (const d of ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-01', '2027-01-04']) Coup.tagEintragen(T, d);
pruefe(T.serie === 1 && T.beste === 3 && T.anzahl === 4, 'Serie zählt über den Jahreswechsel, reißt ab und zählt keinen Tag doppelt');

// Alter Spielstand: Rekorde aus der ersten Fassung schalten Bonbon frei
const alt = { rekorde: { 0: { summe: 5 } }, erfolge: {}, gelungen: {}, tag: {} };
pruefe(Coup.gelungen(alt, 'museum') && !Coup.gelungen(alt, 'schiff'), 'alter Rekord zählt als geschafftes Museum');
{ const S = new Coup.Sim({ team: ['pixel', 'gecko', 'tamtam'], eingang: 'rampe', schicht: 1, saat: 4 }); lauf(S, 3); const s = JSON.parse(JSON.stringify(S.sichern())); for (const k of ['horn', 'walzen', 'fehlversuche', 'stat', 'trick', 'plattenAus']) delete s[k]; delete s.o.ort;
  const L = Coup.Sim.laden(s); lauf(L, 3); pruefe(L.K.id === 'museum' && L.zeit > 5.9 && L.wachen.length === S.wachen.length, 'angefangener Coup aus der ersten Fassung läuft weiter'); }

// Schiff
{ const S = neu({ schicht: 0 }); S.versetze(S.aktiv, 28, 16); const versuch = (gutZeit) => { for (let i = 0; i < 3; i++) for (let n = 0; n < 2000 && !S.walzen[i]; n++) { const v = S.walzeBei(i); if ((v < 0.2 || v > 5.8) === gutZeit) { S.walzeStopp(i); if (!gutZeit) break; } lauf(S, TAKT); } };
  versuch(true); pruefe(!S.tresorTuer.zu, 'Walzenschloss geht auf, wenn alle drei treffen'); }
{ const S = neu(), k = S.wachen.find((g) => g.zustand === 'schlaf'); pruefe(!!k, 'Kapitän schläft zu Beginn'); S.geraeusch(k.x, k.z, 8, 'ding', 2); lauf(S, 1); pruefe(k.zustand !== 'schlaf', 'Krach weckt den Kapitän'); }
{ const S = neu(), k = S.wachen.find((g) => g.zustand === 'schlaf'); S.horn = 15; S.geraeusch(k.x, k.z, 8, 'ding', 2); lauf(S, 1); pruefe(k.zustand === 'schlaf', 'im Nebelhorn hört er nichts'); lauf(S, 15); pruefe(!(S.horn > 0), 'das Nebelhorn endet nach 15 Sekunden'); }
{ const S = neu(); lauf(S, 5); S.versetze(S.aktiv, 5, 16); const s = Coup.Sim.laden(JSON.parse(JSON.stringify(S.sichern()))); pruefe(s.K.id === 'schiff' && Math.abs(s.aktiv.x - 5) < 0.01 && s.roboter.length === S.roboter.length && s.walzen.join() === S.walzen.join(), 'Speichern und Laden auf dem Schiff'); }
{ // Erfolge am Ende eines gewonnenen Coups
  const gewinne = (team) => { const S = neu({ team, schicht: 0 }), A = { rekorde: {}, erfolge: {}, tag: {}, gelungen: {} }; S.diamantWeg = S.tauschOk = true; S.team[0].diamant = true; S.team.forEach((m) => { m.zustand = 'raus'; }); lauf(S, 0.1); if (!S.ende) S.beende?.(true, 'alle'); return S.ende?.sieg ? Coup.pruefeErfolge(S.ende, S, A).map((x) => x.id) : ['kein Sieg']; };
  const mit = gewinne(['pixel', 'gecko', 'tamtam']), ohne = gewinne(['turbo', 'gecko', 'tamtam']);
  pruefe(['erster', 'schiff', 'tausch', 'blitz', 'still'].every((i) => mit.includes(i)) && !mit.includes('laien') && !mit.includes('geist') && ohne.includes('laien'), `Erfolge stimmen: ${mit.join(', ')}`); }
fazit();
