// Mehrspieler in echten Browsern gegen den lokalen Worker (npm run dev). Aufruf: node tests/browser.mjs <ws|http|poll|gemischt|vier|schiff> [Adresse]
//   ws        alle über WebSocket            http  WebSocket gesperrt, Empfang über die Dauerverbindung
//   poll      auch die Dauerverbindung gesperrt, es wird abgefragt        gemischt  Gastgeber WebSocket, Mitspieler HTTP
//   vier      vier Leute, ein abgewiesener fünfter, Ausstieg, Wiedereinstieg, Ende des Raums        schiff  zu zweit auf dem Casino-Schiff
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${execSync('npm root -g').toString().trim()}/playwright`); }
const modus = process.argv[2] || 'ws', URL0 = process.argv[3] || 'http://localhost:8787', BILD = process.env.BILDER;
let schlecht = 0;
const pruefe = (ok, t) => { console.log(ok ? '  ok    ' : '  FEHLER', t); if (!ok) { schlecht++; process.exitCode = 1; } };
const browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const fehler = [];

async function seite(name, netz = 'ws', url = URL0) {
  const kontext = await browser.newContext({ viewport: { width: 460, height: 340 } });
  await kontext.route(/fonts\.g/, (r) => r.abort());
  await kontext.addInitScript(([n, w]) => {
    if (location.protocol === 'about:') return;
    localStorage.setItem('derGrosseCoup.v1', JSON.stringify({ einst: { name: n, grafik: 'sparsam', stumm: true } }));
    if (w !== 'ws') window.WebSocket = class { constructor() { throw new Error('gesperrt'); } };
    if (w === 'poll') { const echt = window.fetch; window.fetch = (u, o) => (String(u).includes('/h/stream') ? Promise.resolve(new Response('nein', { status: 502 })) : echt(u, o)); }
  }, [name, netz]);
  const p = await kontext.newPage(); p.setDefaultTimeout(9000);
  p.on('pageerror', (e) => fehler.push(`${name}: ${e.stack}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|fonts|Failed to load resource/.test(m.text())) fehler.push(`${name}: ${m.text()}`); });
  await p.goto(url); await p.waitForFunction(() => globalThis.Coup?.gruppe && document.body.dataset.seite !== 'laden', null, { timeout: 40000 });
  // Ohne Grafikkarte bremst das 3D-Bild mehrere Fenster aus. Für die Bilder (BILDER=Ordner) wird es gezeichnet
  if (!BILD) await p.evaluate(() => { Coup.welt.r.render = () => {}; });
  return p;
}
const warte = (p, f, arg, ms = 12000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const alle = (ps, f, arg, ms) => Promise.all(ps.map((p) => warte(p, f, arg, ms))).then((l) => l.every(Boolean));
const bild = (p, n) => (BILD ? p.screenshot({ path: `${BILD}/${modus}-${n}.png` }) : null);

const netzVon = (i) => (modus === 'schiff' ? 'ws' : modus === 'gemischt' ? (i ? 'http' : 'ws') : modus === 'vier' ? ['ws', 'http', 'ws', 'poll', 'ws'][i] : modus);
const anna = await seite('Anna', netzVon(0));
await anna.click('#gemeinsam'); await anna.click('#gErstellen');
pruefe(await warte(anna, () => Coup.party.code.length === 4), 'Raum eröffnet');
const link = await anna.inputValue('#gLinkfeld'), code = await anna.evaluate(() => Coup.party.code);
pruefe(link === `${URL0}/?room=${code}`, `Einladungslink ${link.replace(URL0, '')}`);
const ben = await seite('Ben', netzVon(1), link); await warte(ben, () => Coup.party.players.length === 2);
const weitere = modus === 'vier' ? await Promise.all(['Cem', 'Dora'].map((n, i) => seite(n, netzVon(i + 2), link))) : [];
await alle(weitere, () => Coup.party.players.length === 4, null, 20000);
// Wer zuerst fertig lädt, bekommt die kleinere Nummer
const nummern = await Promise.all(weitere.map((p) => p.evaluate(() => Coup.party.id))); if (nummern[0] > nummern[1]) weitere.reverse();
const leute = [anna, ben, ...weitere];
pruefe(await alle(leute, (n) => Coup.party.players.length === n, leute.length, 20000), `${leute.length} Leute sehen einander in der Lobby`);
const wege = await Promise.all(leute.map((p) => p.evaluate(() => Coup.party.room.socket.receiving)));
pruefe(wege.slice().sort().join() === leute.map((_, i) => ({ ws: 'ws', http: 'stream', poll: 'poll' })[netzVon(i)]).sort().join(), `Verbindungen: ${wege.join(', ')}`);
if (modus === 'vier') {
  const eva = await seite('Eva', 'ws', link); pruefe(await warte(eva, () => /Raum ist voll/.test(document.getElementById('gFehler').textContent)), 'Fünfter bekommt „Raum ist voll“'); await eva.context().close();
}
const figuren = await anna.evaluate(() => Coup.party.players.map((p) => p.figur));
pruefe(new Set(figuren).size === leute.length, `jeder hat eine eigene Figur: ${figuren.join(', ')}`);
await ben.click('.karte[data-t="turbo"]'); await anna.click('#gEingaenge [data-e="rampe"]');
pruefe(await alle(leute, () => Coup.party.players.some((p) => p.name === 'Ben' && p.figur === 'turbo') && Coup.party.options.eingang === 'rampe'), 'Figurwahl und Eingang kommen bei allen an');
{ const f = ben.locator('#gName2'); await f.fill(''); await f.pressSequentially('Mert T1', { delay: 15 }); pruefe(await alle(leute, () => Coup.party.players.some((p) => p.name === 'Mert T1')) && await ben.evaluate(() => Coup.seite() === 'gruppe' && !Coup.einst.stumm === false), 'Name ändern, Tippen löst keine Hotkeys aus'); await f.fill('Ben'); await warte(anna, () => Coup.party.players[1].name === 'Ben'); }
await bild(anna, 'lobby-host'); await bild(ben, 'lobby-gast');
if (modus === 'schiff') {
  await anna.click('#gOrte [data-o="schiff"]'); await anna.click('#gEingaenge [data-e="luke"]'); await ben.click('.karte[data-t="abra"]');
  pruefe(await alle(leute, () => Coup.party.options.ort === 'schiff' && Coup.party.options.eingang === 'luke' && Coup.party.players[1].figur === 'abra'), 'Ort, Eingang und neue Figur kommen bei allen an'); await bild(ben, 'lobby');
  await anna.click('#gLos'); pruefe(await alle(leute, () => Coup.seite() === 'hud' && Coup.sim.K.id === 'schiff' && Coup.sim.team[1].id === 'abra', null, 20000), 'Coup auf dem Schiff startet bei allen');
  await anna.evaluate(() => { const S = Coup.sim; S.stepWache = S.stepKameras = S.stepRoboter = () => {}; S.laser.length = 0; S.versetze(S.team[1], 28, 16); }); await warte(ben, () => Math.hypot(Coup.sim.aktiv.x - 28, Coup.sim.aktiv.z - 16) < 0.05); await ben.waitForTimeout(250); await ben.keyboard.press('KeyE');
  pruefe(await warte(ben, () => document.getElementById('tresorfeld').classList.contains('auf') && !document.getElementById('walzen').hidden), 'Walzenschloss beim Mitspieler offen'); await bild(ben, 'walzen');
  for (let i = 0; i < 3; i++) await ben.waitForFunction((n) => { const v = Coup.sim.walzeBei(n); if (v > 0.2 && v < 5.8) return false; document.querySelectorAll('.walze button')[n].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return true; }, i, { timeout: 15000, polling: 20 });
  pruefe(await alle(leute, () => !Coup.sim.tresorTuer.zu), 'Mitspieler hält die Walzen an, das Schloss geht bei allen auf');
  await warte(ben, () => !document.querySelector('.blende.auf')); await anna.evaluate(() => { const S = Coup.sim; S.hatReplik = true; S.versetze(S.team[1], 31, 16); }); await warte(ben, () => Math.abs(Coup.sim.aktiv.x - 31) < 0.05); await ben.waitForTimeout(250); await ben.keyboard.press('KeyE');
  pruefe(await alle(leute, () => Coup.sim.diamantWeg && Coup.sim.team[1].diamant && !Coup.sim.alarm), 'Rosalinde getauscht, kein Alarm, bei allen gleich'); await bild(ben, 'schatz');
  await anna.evaluate(() => { const S = Coup.sim; S.team.forEach((m) => S.versetze(m, 18, 8)); }); await ben.waitForTimeout(500); for (const p of leute) await p.evaluate(() => Coup.sim.geheZu(18, 8));
  pruefe(await alle(leute, () => Coup.sim.ende?.sieg, null, 9000), 'Sieg bei allen'); pruefe(await alle(leute, () => { const s = JSON.parse(localStorage.getItem('derGrosseCoup.v1')); return !s.lauf && !Object.keys(s.rekorde || {}).length && !Object.keys(s.erfolge || {}).length; }), 'nichts gespeichert');
  pruefe(!fehler.length, `keine Fehler in der Konsole${fehler.length ? `:\n${[...new Set(fehler)].slice(0, 5).join('\n')}` : ''}`); await browser.close(); process.exit();
}
// In der Lobby darf der Tab gewechselt werden
await anna.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; });
pruefe(await anna.evaluate(() => Coup.party.active), 'Tabwechsel in der Lobby trennt nicht');

await anna.evaluate(() => { const o = Coup.Sim; Coup.party.options.schicht = 0; });
await anna.click('#gLos');
pruefe(await alle(leute, () => Coup.seite() === 'hud' && Coup.sitzung, null, 20000), 'Coup startet bei allen');
pruefe(await ben.evaluate(() => Coup.sim.aktiv.id === 'turbo') && await anna.evaluate(() => Coup.sim.aktivNr === 0), 'jeder steuert seine Figur');
await anna.evaluate(() => { Coup.sim.stepWache = () => {}; Coup.sim.stepKameras = () => {}; });       // Wachen anhalten: Hier zählt die Leitung

await ben.waitForTimeout(700);
const z0 = await ben.evaluate(() => Coup.sim.aktiv.x); await ben.keyboard.down('KeyA'); await ben.waitForTimeout(700); await ben.keyboard.up('KeyA');
const benX = await ben.evaluate(() => Coup.sim.aktiv.x); await ben.waitForTimeout(300);
pruefe(benX < z0 - 0.5 && await alle(leute, (x) => Math.abs(Coup.sim.team[1].x - x) < 0.3, await ben.evaluate(() => Coup.sim.aktiv.x)), 'Mitspieler läuft mit Taste A, alle sehen ihn dort');
const a0 = await anna.evaluate(() => Coup.sim.aktiv.x); await anna.keyboard.down('KeyA'); await anna.waitForTimeout(700); await anna.keyboard.up('KeyA'); await anna.waitForTimeout(300);
pruefe(await alle(leute, ([x, x0]) => x < x0 - 0.5 && Math.abs(Coup.sim.team[0].x - x) < 0.3, [await anna.evaluate(() => Coup.sim.aktiv.x), a0]), 'Gastgeber läuft, alle sehen es');
// Aktionen in beide Richtungen
const stelle = (key) => anna.evaluate((k) => { const o = [...Coup.Karte.beute, ...Coup.Karte.dinge].find((q) => q.id === k), S = Coup.sim; for (const [x, z] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (S.begehbar(o.x + x, o.z + z)) return [o.x + x, o.z + z]; }, key);
const setze = async (nr, [x, z]) => { await anna.evaluate(([n, a, b]) => Coup.sim.versetze(Coup.sim.team[n], a, b), [nr, x, z]); await warte(leute.length > nr ? leute[nr] : anna, ([n, a, b]) => Math.hypot(Coup.sim.team[n].x - a, Coup.sim.team[n].z - b) < 0.05, [nr, x, z]); };
const beute = await anna.evaluate(() => Coup.Karte.beute.map((b) => b.id));
await setze(1, await stelle(beute[2])); await ben.waitForTimeout(200); await ben.keyboard.press('KeyE');
pruefe(await alle(leute, (id) => Coup.sim.beute.find((b) => b.id === id).weg && Coup.sim.team[1].beute.includes(id), beute[2]), 'Mitspieler nimmt Beute mit E, bei allen weg');
await setze(0, await stelle(beute[4])); await anna.keyboard.press('KeyE');
pruefe(await alle(leute, (id) => Coup.sim.beute.find((b) => b.id === id).weg && Coup.sim.team[0].beute.includes(id), beute[4]), 'Gastgeber nimmt Beute, bei allen weg');
await ben.keyboard.press('KeyR'); pruefe(await warte(anna, () => /Fiiiep/.test(document.getElementById('schilder').textContent), null, 4000), 'Pfiff des Mitspielers ist beim Gastgeber zu sehen');
{ const t = await anna.evaluate(() => { const t = Coup.sim.tueren.find((o) => o.id === 'c1'); return Coup.sim.begehbar(t.x, t.z + 1) ? [t.x, t.z + 1] : Coup.sim.begehbar(t.x + 1, t.z) ? [t.x + 1, t.z] : [t.x - 1, t.z]; }); await setze(1, t); await ben.waitForTimeout(200); await ben.keyboard.press('KeyE');
  pruefe(await warte(ben, () => document.getElementById('codefeld').classList.contains('auf')) && !(await anna.evaluate(() => document.getElementById('codefeld').classList.contains('auf'))), 'Codefeld nur beim Mitspieler offen');
  await ben.keyboard.type(await anna.evaluate(() => Coup.sim.code), { delay: 60 }); pruefe(await alle(leute, () => !Coup.sim.tueren.find((o) => o.id === 'c1').zu), 'Code öffnet die Tür bei allen'); }
if (modus !== 'vier') {                                    // Tresor: deckt schon jeder Zweierlauf ab
await setze(1, [22, 7]); await warte(ben, () => !document.querySelector('.blende.auf')); await ben.waitForTimeout(250); await ben.keyboard.press('KeyE'); await warte(ben, () => document.getElementById('tresorfeld').classList.contains('auf')); await ben.waitForTimeout(150); await bild(ben, 'tresor');
for (let r = 0; r < 3; r++) for (let n = 0; n < 9; n++) { if (await ben.evaluate((i) => Coup.sim.ringe[i] === 0, r)) break; await ben.click(`#ringtasten [data-k="${r}"] [data-d="1"]`); }
pruefe(await alle(leute, () => !Coup.sim.tueren.find((o) => o.art === 'tresor').zu), 'Mitspieler knackt den Tresor, er geht bei allen auf'); }
// Menü hält nichts an
await warte(anna, () => !document.querySelector('.blende.auf')); await anna.keyboard.press('KeyP'); const zeit = await ben.evaluate(() => Coup.sim.zeit); await ben.waitForTimeout(800);
pruefe(await anna.evaluate(() => document.getElementById('pause').classList.contains('auf')) && (await ben.evaluate(() => Coup.sim.zeit)) > zeit + 0.4, 'Menü des Gastgebers hält den Coup nicht an'); await bild(anna, 'menue'); await anna.keyboard.press('Escape');
await bild(ben, 'spiel');
pruefe(await alle(leute, () => JSON.parse(localStorage.getItem('derGrosseCoup.v1')).lauf == null), 'nichts gespeichert');

if (modus === 'vier') {
  const [, , , dora] = leute;
  await dora.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; });
  pruefe(await warte(dora, () => Coup.seite() === 'gruppe' && /Tab gewechselt/.test(document.getElementById('gFehler').textContent)), 'Tabwechsel im Coup trennt mit Erklärung');
  pruefe(await alle(leute.slice(0, 3), () => Coup.sim.team[3].spieler === null && Coup.party.players.length === 3), 'Weggang erkannt, der Rechner übernimmt');
  await dora.click('#gBeitreten'); pruefe(await warte(dora, () => Coup.seite() === 'hud' && Coup.sim.aktivNr === 3, null, 20000) && await dora.evaluate((b) => Coup.sim.beute.find((q) => q.id === b).weg && !Coup.sim.tueren.find((o) => o.id === 'c1').zu, beute[2]), 'Wiedereinstieg mitten im Coup mit vollständigem Stand');
  await leute[2].goto('about:blank'); pruefe(await alle([anna, ben], () => Coup.party.players.length === 3), 'geschlossenes Fenster wird erkannt');
}
// Gemeinsam gewinnen, dann noch eine Runde
await anna.evaluate(() => { const S = Coup.sim; S.diamantWeg = S.tauschOk = S.hatReplik = true; S.team[1].diamant = true; S.team.forEach((m, i) => { if (m.zustand !== 'raus') S.versetze(m, 41.2 + i * 0.3, 28); }); });
const da = modus === 'vier' ? [anna, ben, leute[3]] : leute;
await ben.waitForTimeout(700); for (const p of da) await p.keyboard.down('KeyD');
pruefe(await alle(da, () => Coup.sim.ende?.sieg, null, 15000), 'Sieg bei allen'); for (const p of da) await p.keyboard.up('KeyD');
pruefe(await alle(da, () => document.getElementById('ergebnis').classList.contains('auf')), 'Ergebnis bei allen'); await bild(ben, 'ergebnis');
pruefe(new Set(await Promise.all(da.map((p) => p.evaluate(() => JSON.stringify(Coup.sim.ende))))).size === 1 && !(await ben.isVisible('#rNochmal')) && await anna.isVisible('#rNochmal'), 'gleiches Ergebnis, nur der Gastgeber startet neu');
pruefe(await alle(da, () => { const s = JSON.parse(localStorage.getItem('derGrosseCoup.v1')); return !s.lauf && !Object.keys(s.rekorde || {}).length; }), 'keine Sterne und kein Stand gespeichert');
await anna.click('#rNochmal'); pruefe(await alle(da, () => !Coup.sim.ende && Coup.sim.zeit < 9 && !document.querySelector('.blende.auf')), 'neue Runde startet bei allen');
await anna.goto('about:blank'); const uebrig = da.slice(1);
pruefe(await alle(uebrig, () => Coup.seite() === 'gruppe' && /Gastgeber hat den Raum verlassen/.test(document.getElementById('gFehler').textContent), null, 15000), 'Gastgeber geht: Coup endet für alle mit Erklärung');
pruefe(!fehler.length, `keine Fehler in der Konsole${fehler.length ? `:\n${[...new Set(fehler)].slice(0, 5).join('\n')}` : ''}`);
console.log(`${modus} (${Math.round(performance.now() / 1000)} s): ${schlecht ? `${schlecht} fehlgeschlagen` : 'alles bestanden'}`);
await browser.close();
