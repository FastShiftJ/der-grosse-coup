/* Der große Coup – Oberfläche, Eingaben, Speichern, Ablauf */
(() => {
const Coup = globalThis.Coup, { Karte: K, Ton, Sim } = Coup, $ = id => document.getElementById(id), körper = document.body, klemme = Coup.klemme;
const IK = { zurueck: '<path d="M15 5l-7 7 7 7"/>', plan: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', ton: '<path d="M4 9.5v5h4l5 4v-13l-5 4zM16.5 9a4.5 4.5 0 010 6M19 6.5a8 8 0 010 11"/>', stumm: '<path d="M4 9.5v5h4l5 4v-13l-5 4zM17 9.5l5 5M22 9.5l-5 5"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', auge: '<path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>',
  hand: '<path d="M7 12V6.5a1.5 1.5 0 013 0V11m0-1V4.5a1.5 1.5 0 013 0V11m0-1V5.500a1.500 1.500 0 013 0V12m0-2a1.500 1.500 0 013 0v5a6 6 0 01-6 6h-1c-3 0-4.500-1.500-6-4l-2.500-4c-.8-1.600 1.200-2.600 2.300-1.400L7 13"/>', stern: '<path d="M13 2L5 13.500h5L10 22l9-12.500h-5.500z"/>', schleich: '<path d="M3 17c4 .5 5-1 6-4s2-6 5-6 5 2.500 5 5.500-1 5-4 5H3zM17 9.500h.01"/>', renn: '<path d="M4 7h7M3 12h6M4 17h5M12 5l7 7-7 7"/>', folge: '<circle cx="7" cy="8" r="2.600"/><circle cx="17" cy="8" r="2.600"/><path d="M2.500 19c0-4 2-6 4.500-6s4.500 2 4.500 6M12.500 19c0-4 2-6 4.500-6s4.500 2 4.500 6"/>', pfeif: '<path d="M9 18V5l11-2v12"/><circle cx="6.500" cy="18" r="2.600"/><circle cx="17.500" cy="15" r="2.600"/>', links: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/>', rechts: '<path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3"/>' };
const ikon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
const STERN = an => `<svg viewBox="0 0 24 24" class="${an ? 'an' : ''}" aria-hidden="true"><path d="M12 2l3 6.700 7.200.8-5.400 4.900 1.600 7.200L12 17.900l-6.400 3.700 1.600-7.200L1.800 9.500 9 8.700z"/></svg>`;
const geld = n => n.toLocaleString('de-DE') + ' €', zeit = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ---------- Speichern ---------- */
const FACH = 'derGrosseCoup.v1';
const leer = () => ({ einst: { musik: 60, effekte: 80, stumm: false, grafik: matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 500 ? 'sparsam' : 'hoch', tipps: true }, rekorde: {}, wahl: { team: ['pixel', 'gecko', 'tamtam'], eingang: 'haupt', schicht: 0, ort: 'museum' }, gesehen: {}, lauf: null, szenen: {}, erfolge: {}, tag: {}, gelungen: {} });
let Stand = leer();
try { const s = JSON.parse(localStorage.getItem(FACH)); if (s) { const l = leer(); Stand = { ...l, ...s, einst: { ...l.einst, ...s.einst }, wahl: { ...l.wahl, ...s.wahl } }; if (!Array.isArray(Stand.wahl.team)) Stand.wahl.team = l.wahl.team; } } catch {}
const sichern = () => { try { localStorage.setItem(FACH, JSON.stringify(Stand)); } catch {} };
const sichereLauf = () => { if (sim && !sitzung && !sim.ende && seite === 'hud') { Stand.lauf = sim.sichern(); sichern(); } };

/* sitzung: gemeinsamer Coup (Gastgeber oder Mitspieler), sonst null. Er pausiert nie und wird nicht gespeichert */
let welt, sim = null, sitzung = null, seite = 'laden', portraet = {}, pause = false, blende = null, raumWahl = null, letzte = 0, rest = 0, sicherT = 0;
const einst = Stand.einst, wahl = Stand.wahl, frei = t => !t.nach || Coup.gelungen(Stand, t.nach);
/* Der Ort, um den es gerade geht: im Coup der des Coups, sonst der geplante */
const hier = () => sim ? sim.K : Coup.karteVon(wahl.ort);

/* ---------- Seiten und Blenden ---------- */
function zeige(s) { seite = s; körper.dataset.seite = s; if (s === 'titel') { Ton.ort('museum'); Ton.stimmung('titel'); titelText(); } if (s === 'gruppe') { Ton.stimmung('ruhig'); Coup.gruppe.zeichne(); } if (s === 'planung') { Ton.stimmung('ruhig'); planung(); $('planung').scrollTop = 0; } }
const stapel = [];
function oeffne(id) { if (blende) { stapel.push(blende); $(blende).classList.remove('auf'); } blende = id; $(id).classList.add('auf'); eingabeLeeren(); ($(id).querySelector('.haupt') || $(id).querySelector('button'))?.focus({ preventScroll: true }); }
function schliesse() { if (!blende) return; $(blende).classList.remove('auf'); blende = stapel.pop() || null; if (blende) $(blende).classList.add('auf'); else if (seite === 'hud') { pause = false; Ton.ruhe(false); $('buehne').focus({ preventScroll: true }); } }
const allesZu = () => { stapel.length = 0; if (blende) $(blende).classList.remove('auf'); blende = null; pause = false; Ton.ruhe(false); };
function pausiere() { if (seite !== 'hud' || pause || !sim || sim.ende) return; if (blende) { stapel.length = 0; $(blende).classList.remove('auf'); blende = null; } pause = !sitzung; sichereLauf(); $('pTitel').textContent = sitzung ? 'Menü' : 'Pause'; $('pText').textContent = sitzung ? 'Der Coup läuft weiter. Such dir vorher eine ruhige Ecke.' : 'Dein Stand ist gesichert.'; $('zNeu').hidden = !!sitzung; $('zTitel').textContent = !sitzung ? 'Zum Titel' : sitzung.host ? 'Coup für alle beenden' : 'Coup verlassen'; oeffne('pause'); Ton.ruhe(pause); }
function titelText() {
  const n = Coup.Orte.flatMap(o => [0, 1, 2].map(i => Stand.rekorde[Coup.rekordFach(o, i)]?.summe || 0)).reduce((a, b) => a + b, 0), er = Object.keys(Stand.erfolge).length;
  $('rekord').textContent = n || er ? `${n} von ${Coup.Orte.length * 27} Sternen, ${er} von ${Coup.Erfolge.length} Erfolgen` : ''; const heute = Stand.tag.letzter === Coup.tagVon(); $('tTag').classList.toggle('punkt', !heute); $('tTag').textContent = heute ? 'Tagesaufgabe ✓' : 'Tagesaufgabe'; $('weiterspielen').hidden = !Stand.lauf; $('neu').classList.toggle('haupt', !Stand.lauf);
}

/* ---------- Planung ---------- */
const klasseVon = id => K.team.find(t => t.id === id);
function planung() {
  const O = Coup.karteVon(wahl.ort); wahl.team = wahl.team.filter(id => klasseVon(id) && frei(klasseVon(id))); const ein = O.eingaenge.find(e => e.id === wahl.eingang); if (!ein || ein.nur && !wahl.team.includes(ein.nur)) wahl.eingang = O.eingaenge[0].id;
  $('orte').innerHTML = Coup.Orte.map(o => `<button role="radio" aria-checked="${o === O.id}" data-o="${o}">${Coup.karteVon(o).kurz}</button>`).join('');
  $('schichten').innerHTML = K.schichten.map(s => `<button role="radio" aria-checked="${s.id === wahl.schicht}" data-s="${s.id}">${['Ruhig', 'Normal', 'Profi'][s.id]}</button>`).join('');
  $('grundriss').innerHTML = Coup.planSvg({ ort: wahl.ort, schicht: wahl.schicht, eingang: wahl.eingang, team: wahl.team, raum: raumWahl });
  $('eingaenge').innerHTML = O.eingaenge.map(e => `<button role="radio" aria-checked="${e.id === wahl.eingang}" aria-disabled="${!!e.nur && !wahl.team.includes(e.nur)}" data-e="${e.id}">${e.name}</button>`).join('');
  $('teamkarten').innerHTML = K.team.map(t => `<button class="karte" style="--k:${t.farbe}" data-t="${t.id}" aria-pressed="${wahl.team.includes(t.id)}" ${frei(t) ? '' : 'aria-disabled="true"'}><img src="${portraet[t.id]}" alt=""><span><b>${t.name}</b>${t.rolle}</span></button>`).join('');
  $('teamzahl').textContent = wahl.team.length === 3 ? 'Dein Team steht' : `Wähle noch ${3 - wahl.team.length === 1 ? 'eine Person' : 'zwei Leute'}`; if (!wahl.team.length) $('teamzahl').textContent = 'Wähle drei Leute';
  $('los').disabled = wahl.team.length !== 3; const e = O.eingaenge.find(e => e.id === wahl.eingang), r = O.raeume.find(r => r.id === raumWahl);
  $('planinfo').innerHTML = r ? `<b>${r.name}.</b> ${r.info}` : `<b>${e.name}, ${e.raum}.</b> ${e.plus} ${e.minus} <br>${O.schichtText[wahl.schicht]}. Tippe auf einen Raum für Hinweise.`; steckbrief(steck || wahl.team[0] || 'pixel'); $('ratschlag').textContent = ratschlag();
}
let steck = null;
function steckbrief(id) { const t = klasseVon(id); $('steckbrief').innerHTML = (frei(t) ? '' : `<p><b>Noch nicht dabei:</b> ${t.name} kommt dazu, wenn du den Coup ${Coup.karteVon(t.nach).im} schaffst.</p>`) + `<p><b>${t.kann}:</b> ${t.kurz}</p><p><b>Immer:</b> ${t.extra}</p>`; }
function ratschlag() {
  const t = wahl.team, h = id => t.includes(id); if (t.length < 3) return 'Jede Dreiergruppe kann es schaffen, nur auf anderen Wegen.';
  const fertig = (auf, dia) => `Möglicher Weg: ${auf}. ${dia}`;
  if (wahl.ort === 'schiff') return fertig(h('pixel') ? 'Pixel hackt eine Codetür zum Goldenen Salon' : h('klick') ? 'Klick knackt im Funkraum die Tür zum Goldenen Salon' : wahl.eingang === 'anker' ? 'Code im Logbuch auf der Brücke lesen, dann durch eine Codetür' : wahl.eingang === 'gangway' ? 'Schlüssel aus der Kajüte holen, leise am Kapitän vorbei, dann durch den Funkraum' : 'Zettel mit dem Code im Funkraum lesen, dann durch eine Codetür',
    h('pixel') ? 'Die Alarmplatte schaltet Pixel aus.' : wahl.eingang === 'anker' ? 'Ohne Marzipanschwein wird es laut: Fluchtweg offenhalten.' : 'Mit dem Marzipanschwein aus der Kombüse bleibt es still.');
  const auf = h('pixel') ? 'Pixel hackt eine Codetür zum Juwelensaal' : h('klick') ? 'Klick knackt die Westtür zum Juwelensaal' : wahl.eingang === 'kanal' ? 'Generalschlüssel vom Brett nehmen und durch die Westtür' : wahl.eingang === 'dach' ? 'Code vom Schreibtisch lesen und durch die Codetür' : wahl.eingang === 'rampe' ? 'Elfie weglocken, Code in der Wachzentrale lesen, durch die Osttür' : 'Schlüssel aus dem Heizkeller holen und durch die Westtür';
  const dia = h('pixel') ? 'Die Alarmplatte schaltet Pixel aus.' : wahl.eingang === 'haupt' || wahl.eingang === 'kanal' ? 'Mit dem Glasdiamanten aus dem Shop bleibt es still.' : 'Ohne Glasdiamant wird es laut: Fluchtweg offenhalten.'; return fertig(auf, dia);
}
$('orte').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.o === wahl.ort) return; wahl.ort = b.dataset.o; wahl.eingang = ''; raumWahl = null; Ton.an(); Ton.spiel('wahl'); planung(); kapitel(); });
$('grundriss').addEventListener('click', e => { const q = e.target.closest('[data-ein]'), r = e.target.closest('[data-raum]'); if (q) waehleEingang(q.dataset.ein); else if (r) { raumWahl = raumWahl === r.dataset.raum ? null : r.dataset.raum; Ton.spiel('klick'); planung(); } });
function waehleEingang(id) { const e = hier().eingaenge.find(e => e.id === id); if (e.nur && !wahl.team.includes(e.nur)) { $('planinfo').innerHTML = `<b>${e.name}.</b> Hier kommt nur ein Team mit Gecko, dem Kletterer, hinein.`; Ton.spiel('falsch'); return; } wahl.eingang = id; raumWahl = null; Ton.spiel('wahl'); planung(); }
$('eingaenge').addEventListener('click', e => { const b = e.target.closest('button'); if (b) waehleEingang(b.dataset.e); });
$('schichten').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { wahl.schicht = +b.dataset.s; raumWahl = null; Ton.spiel('klick'); planung(); } });
$('teamkarten').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.t, i = wahl.team.indexOf(id); steck = id; if (!frei(klasseVon(id))) { Ton.spiel('falsch'); planung(); return; } if (i >= 0) wahl.team.splice(i, 1); else { if (wahl.team.length === 3) wahl.team.shift(); wahl.team.push(id); } Ton.spiel(i >= 0 ? 'klick' : 'wahl'); planung(); $('teamkarten').querySelector(`[data-t=${id}]`).focus({ preventScroll: true }); });
$('teamkarten').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && e.pointerType === 'mouse') steckbrief(b.dataset.t); });
$('los').onclick = () => { sichern(); beginne(new Sim(wahl)); };

/* ---------- Mission ---------- */
function beginne(s, gemeinsam = null) {
  sitzung = gemeinsam; Coup.sitzung = sitzung; Coup.gruppe?.vorCoup(); sim = s; Coup.sim = s; allesZu(); eingabeLeeren(); $('schilder').textContent = ''; blasen.length = 0; meldungen.length = 0; $('meldung').hidden = true; zielen = false; welt.starte(s); Ton.ort(s.K.id); if (!sitzung) { Stand.lauf = s.sichern(); sichern(); } körper.classList.toggle('gemeinsam', !!sitzung); namen = s.team.map(() => { const e = document.createElement('div'); e.className = 'namen'; e.hidden = true; $('schilder').append(e); return e; }); rest = 0; tippT = 0; tippUhr = 0;
  $('leute').innerHTML = s.team.map((m, i) => `<button class="kopf-k" style="--k:${m.farbe}" data-n="${i}" aria-label="${m.name}, ${m.rolle}"><img src="${portraet[m.id]}" alt=""><kbd>${i + 1}</kbd><em></em><i></i><u></u></button>`).join(''); körper.classList.toggle('alarm', !!s.alarm); zeige('hud'); Ton.stimmung(s.alarm ? 'flucht' : 'ruhig'); hud(true); $('buehne').focus({ preventScroll: true });
  if (s.o.tag && !sitzung && s.zeit < 1) { melde('Tagesaufgabe: ' + Coup.tagesaufgabe(s.o.tag).text, 1); meldT += 2; }
}
$('leute').addEventListener('click', e => { const b = e.target.closest('button'); if (b) wechsle(+b.dataset.n); });
function wechsle(n) {
  const m = sim.team[n]; if (sitzung && m && m.spieler != null && m !== sim.aktiv) { if (sim.aktiv.zustand === 'raus') sim.schauNr = n; else melde(`${m.name} wird von ${Coup.gruppe.name(m.spieler)} gespielt.`); return; }
  if (sim.wechsle(n)) { zielen = false; Ton.spiel('klick'); tipp('gewechselt'); } }
function naechster() { if (sim.naechster()) { zielen = false; Ton.spiel('klick'); tipp('gewechselt'); } }

/* ---------- Eingaben ---------- */
const druck = new Set(), stick = { x: 0, z: 0, id: null }; let renn = false, zielen = false, maus = null, laufRenn = false;
function eingabeLeeren() { druck.clear(); stick.x = stick.z = 0; stick.id = null; $('stick').firstElementChild.style.transform = ''; }
const RICHTUNG = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const tippfeld = e => e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea');
addEventListener('keydown', e => {
  Ton.an(); regler(); if (tippfeld(e)) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (blende === 'codefeld') { if (/^\d$/.test(e.key)) { codeTaste(e.key); e.preventDefault(); return; } if (e.key === 'Backspace') { codeTaste('ab'); return; } }
  if (blende === 'tresorfeld' && !walzenschloss()) { const d = { ArrowUp: ['r', -1], ArrowDown: ['r', 1], ArrowLeft: ['d', -1], ArrowRight: ['d', 1], KeyW: ['r', -1], KeyS: ['r', 1], KeyA: ['d', -1], KeyD: ['d', 1] }[e.code]; if (d) { e.preventDefault(); if (d[0] === 'r') { ring = (ring + d[1] + 3) % 3; tresorBild(); } else ringDreh(ring, d[1]); return; } }
  if (blende === 'tresorfeld' && walzenschloss()) { const n = /^Digit[1-3]$/.test(e.code) ? +e.code[5] - 1 : ['Space', 'KeyE', 'Enter'].includes(e.code) ? sim.walzen.indexOf(0) : -1; if (n >= 0) { e.preventDefault(); if (!e.repeat) walzeHalt(n); return; } }
  if (blende === 'szene' && ['Space', 'KeyE', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); if (e.code === 'Escape') szeneZu(); else if (!e.repeat) szeneWeiter(); return; }
  if (e.code === 'Escape') { if (blende) { if (blende !== 'ergebnis') schliesse(); } else if (zielen) zielen = false; else pausiere(); return; }
  if (blende || seite !== 'hud') return;
  if (RICHTUNG[e.code]) { druck.add(e.code); e.preventDefault(); return; }
  if (e.repeat) return; const t = e.code;
  if (t === 'ShiftLeft' || t === 'ShiftRight') druck.add('renn');
  else if (t === 'KeyE' || t === 'Enter' || t === 'Space') { if (t === 'Enter' && e.target.tagName === 'BUTTON') return; e.preventDefault(); if (zielen) zuende(); else tu(); }
  else if (t === 'KeyQ') faehigkeit(); else if (t === 'KeyC') schleich(); else if (t === 'KeyF') folge(); else if (t === 'KeyR') pfeif();
  else if (t === 'Tab') { e.preventDefault(); naechster(); } else if (/^Digit[1-4]$/.test(t)) wechsle(+t[5] - 1);
  else if (t === 'KeyM') planblick(); else if (t === 'KeyP') pausiere(); else if (t === 'KeyT') tonUm(); else if (e.key === '+') welt.zoom = klemme(welt.zoom * .88, .6, 2.1); else if (e.key === '-') welt.zoom = klemme(welt.zoom * 1.14, .6, 2.1);
});
addEventListener('keyup', e => { druck.delete(e.code); if (e.code.startsWith('Shift')) druck.delete('renn'); });
addEventListener('blur', () => { eingabeLeeren(); if (!sitzung) pausiere(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && sitzung) { eingabeLeeren(); Coup.gruppe.tabWeg(); Ton.ruhe(true); } else if (document.hidden) { pausiere(); sichereLauf(); Ton.ruhe(true); } else if (!pause) Ton.ruhe(false); }); addEventListener('pagehide', sichereLauf);
addEventListener('pointerdown', e => { Ton.an(); regler(); körper.classList.toggle('touch', e.pointerType !== 'mouse'); }, true); if (matchMedia('(pointer:coarse)').matches) körper.classList.add('touch');
addEventListener('contextmenu', e => { if (!tippfeld(e)) e.preventDefault(); });

const buehne = $('buehne'), finger = new Map(); let geste = null;
buehne.addEventListener('pointerdown', e => { if (seite !== 'hud') return; buehne.setPointerCapture?.(e.pointerId); finger.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), knopf: e.button, zog: false }); if (finger.size === 2) { const [a, b] = [...finger.values()]; geste = { d: Math.hypot(a.x - b.x, a.y - b.y), z: welt.zoom }; } });
buehne.addEventListener('pointermove', e => {
  maus = [e.clientX, e.clientY]; const f = finger.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (Math.hypot(f.x - f.sx, f.y - f.sy) > 12) f.zog = true;
  if (finger.size === 2 && geste) { const [a, b] = [...finger.values()]; welt.zoom = klemme(geste.z * geste.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), .6, 2.1); a.zog = b.zog = true; } else if (f.zog) { const s = 11.5 * welt.zoom / welt.h; welt.versatz.x = klemme(welt.versatz.x - dx * s, -14, 14); welt.versatz.z = klemme(welt.versatz.z - dy * s * 1.2, -14, 14); }
});
const hoch = e => { const f = finger.get(e.pointerId); finger.delete(e.pointerId); geste = null; if (f && !f.zog && e.type === 'pointerup' && f.knopf === 0 && !blende && seite === 'hud') tippe(e.clientX, e.clientY); };
buehne.addEventListener('pointerup', hoch); buehne.addEventListener('pointercancel', hoch); buehne.addEventListener('wheel', e => { e.preventDefault(); if (seite === 'hud') welt.zoom = klemme(welt.zoom * Math.exp(e.deltaY * .0011), .6, 2.1); }, { passive: false });
let tippZuletzt = 0;
function tippe(px, py) {
  if (!sim || sim.ende) return; const p = welt.boden(px, py); if (zielen) { if (p) wurfPunkt = p; zuende(); return; }
  for (const m of sim.team) if (m !== sim.aktiv && m.spieler == null && ['frei', 'versteckt', 'decke'].includes(m.zustand)) { const [x, y] = welt.aufBild(m.x, .8, m.z); if (Math.hypot(x - px, y - py) < 30) return wechsle(m.nr); }
  const jetzt = performance.now(), schnell = jetzt - tippZuletzt < 340; tippZuletzt = jetzt; laufRenn = schnell; let best = null, bd = 42;
  for (const a of sim.aktionen(sim.aktiv, false)) { if (a.key === 'raus') continue; const [x, y] = welt.aufBild(a.x, .6, a.z), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = a; } }
  if (best) return geheUndTu(best); if (p) { if (!sim.geheZu(p[0], p[1])) Ton.spiel('falsch'); else Ton.spiel('klick'); }
}
/* Zu einem Ding laufen und es benutzen */
function geheUndTu(a) {
  const m = sim.aktiv, da = sim.aktionen(m).find(q => q.key === a.key); if (da) { sim.handle(da); return; }
  let best = null, bl = 1e9; const alt = [m.x, m.z];
  for (let z = Math.round(a.z) - 2; z <= a.z + 2; z++) for (let x = Math.round(a.x) - 2; x <= a.x + 2; x++) { if (!sim.begehbar(x, z)) continue; m.x = x; m.z = z; const geht = sim.aktionen(m).some(q => q.key === a.key); [m.x, m.z] = alt; if (!geht) continue; const w = sim.weg(m.x, m.z, x, z); if (w && w.laenge < bl) { bl = w.laenge; best = [x, z]; } }
  if (!best) { melde('Da kommt man so nicht hin.'); Ton.spiel('falsch'); return; } Ton.spiel('klick'); sim.geheZu(best[0], best[1], () => { const q = sim.aktionen(m).find(q => q.key === a.key); if (q && m === sim.aktiv) sim.handle(q); });
}
const stickEl = $('stick'); const stickZug = e => { const r = stickEl.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .72), z = (e.clientY - r.top - R) / (R * .72); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } stick.x = x; stick.z = z; stickEl.firstElementChild.style.transform = `translate(${x * R * .6}px,${z * R * .6}px)`; };
stickEl.addEventListener('pointerdown', e => { stick.id = e.pointerId; stickEl.setPointerCapture(e.pointerId); stickZug(e); }); stickEl.addEventListener('pointermove', e => { if (e.pointerId === stick.id) stickZug(e); }); for (const t of ['pointerup', 'pointercancel']) stickEl.addEventListener(t, e => { if (e.pointerId === stick.id) { stick.x = stick.z = 0; stick.id = null; stickEl.firstElementChild.style.transform = ''; } });

/* ---------- Befehle ---------- */
function tu() { const a = sim.besteAktion(sim.aktiv); if (a) sim.handle(a); else melde('Hier gibt es nichts zu tun.'); }
let wurfPunkt = null;
function faehigkeit() {
  const m = sim.aktiv; if (zielen) return zuende();
  if (m.id === 'tamtam' && m.cd <= 0 && m.zustand === 'frei') { zielen = true; wurfPunkt = null; melde(körper.classList.contains('touch') ? 'Tippe dahin, wo der Affe trommeln soll.' : 'Klicke dahin, wo der Affe trommeln soll. Esc bricht ab.'); return; } sim.faehigkeit();
}
function zuende() { zielen = false; const p = wurfPunkt || wurfZiel(); sim.faehigkeit(p?.[0], p?.[1]); wurfPunkt = null; }
function wurfZiel() { const m = sim.aktiv, p = maus && !körper.classList.contains('touch') ? welt.boden(maus[0], maus[1]) : null; if (!p) return [m.x + Math.cos(m.blick) * 5, m.z + Math.sin(m.blick) * 5]; const d = Math.hypot(p[0] - m.x, p[1] - m.z), k = Math.min(1, 9 / Math.max(.1, d)); return [m.x + (p[0] - m.x) * k, m.z + (p[1] - m.z) * k]; }
function schleich() { const m = sim.aktiv; m.schleich = !m.schleich; if (m.schleich) renn = false; Ton.spiel('klick'); tipp('geschlichen'); }
function rennUm() { renn = !renn; if (renn) sim.aktiv.schleich = false; Ton.spiel('klick'); }
function folge() { if (sitzung && !sim.team.some(m => m.spieler == null && !['raus', 'gefangen'].includes(m.zustand))) return melde('Gerade ist keine Figur frei, die dir folgen könnte.'); sim.setzeFolgen(!sim.gefolge); Ton.spiel('klick'); }
function pfeif() { sim.pfeife(); }
function planblick() { if (seite !== 'hud' || sim.ende) return; pause = !sitzung; $('planbild').innerHTML = Coup.planSvg({ schicht: sim.o.schicht, sim, team: sim.o.team }); $('planblickinfo').innerHTML = 'Tippe auf einen Raum für Hinweise.'; oeffne('planblick'); }
$('planbild').addEventListener('click', e => { const r = hier().raeume.find(r => r.id === e.target.closest('[data-raum]')?.dataset.raum); if (r) $('planblickinfo').innerHTML = `<b>${r.name}.</b> ${r.info}`; });
function tonUm() { einst.stumm = !einst.stumm; regler(); sichern(); }
function regler() { Ton.regler(einst.musik / 100, einst.effekte / 100, einst.stumm); $('bTon').innerHTML = ikon(einst.stumm ? 'stumm' : 'ton'); }
const knopf = (id, i, t, k, f) => { const b = $(id); b.innerHTML = `${ikon(i)}<span>${t}</span><kbd>${k}</kbd>`; b.onclick = () => { if (sim && !sim.ende) f(); buehne.focus({ preventScroll: true }); }; };
knopf('aPfeif', 'pfeif', 'Pfeifen', 'R', pfeif); knopf('aFolge', 'folge', 'Folgen', 'F', folge); knopf('aSchleich', 'schleich', 'Schleichen', 'C', schleich); knopf('aRenn', 'renn', 'Rennen', '⇧', rennUm); knopf('aKann', 'stern', '', 'Q', faehigkeit); knopf('aTu', 'hand', 'Aktion', 'E', () => zielen ? zuende() : tu()); $('prompt').onclick = () => { tu(); buehne.focus({ preventScroll: true }); };
$('bPlan').innerHTML = ikon('plan'); $('bPause').innerHTML = ikon('pause'); $('pZurueck').innerHTML = ikon('zurueck'); $('bPlan').onclick = planblick; $('bPause').onclick = pausiere; $('bTon').onclick = () => { tonUm(); buehne.focus({ preventScroll: true }); }; $('hWach').innerHTML = ikon('auge').repeat(3);

/* ---------- Türcode ---------- */
let codeTuer = null, codeText = '', codeFest = false;
function codefeld(id) { codeTuer = id; codeText = ''; codeFest = false; $('codeanzeige').className = ''; $('codehinweis').innerHTML = sim.kenntCode ? `Notiert: <span class="zettel">${sim.code}</span>` : 'Vier Tasten sind abgegriffen, jede kommt einmal vor. Nach drei Fehlern piept es laut. ' + sim.K.text.code; $('codetasten').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'ab', 0].map(n => `<button data-c="${n}" class="${sim.code.includes(n) ? 'ab' : ''}" ${n === 'ab' ? 'aria-label="Löschen"' : ''}>${n === 'ab' ? '⌫' : n}</button>`).join(''); codeZeig(); oeffne('codefeld'); }
const codeZeig = () => $('codeanzeige').textContent = codeText.padEnd(4, '·');
function codeTaste(n) {
  if (codeFest) return; if (n === 'ab') codeText = codeText.slice(0, -1); else if (codeText.length < 4) codeText += n; Ton.spiel('taste'); codeZeig(); if (codeText.length < 4) return;
  const r = sim.codeVersuch(codeTuer, codeText); codeFest = true; $('codeanzeige').className = r === 'richtig' ? 'richtig' : 'falsch'; Ton.spiel(r === 'richtig' ? 'richtig' : 'falsch'); if (r === 'gesperrt') $('codehinweis').textContent = 'Gesperrt und laut! Kurz warten.';
  setTimeout(() => { codeFest = false; if (blende !== 'codefeld') return; if (r !== 'falsch') schliesse(); else { codeText = ''; $('codeanzeige').className = ''; codeZeig(); } }, r === 'richtig' ? 380 : 700);
}
$('codetasten').addEventListener('click', e => { const b = e.target.closest('button'); if (b) codeTaste(b.dataset.c); });

/* ---------- Walzenschloss: drei Walzen im richtigen Moment anhalten ---------- */
const ZEICHEN = ['<g stroke="#1c1526" stroke-width="3" stroke-linejoin="round"><path d="M20 24l3-12 11 7zM60 24l-3-12-11 7z" fill="#ff8fa8"/><ellipse cx="40" cy="40" rx="27" ry="23" fill="#ffb8c9"/><ellipse cx="40" cy="47" rx="12" ry="8.5" fill="#ff8fa8"/></g><g fill="#1c1526"><circle cx="30" cy="34" r="3.4"/><circle cx="50" cy="34" r="3.4"/><circle cx="36" cy="47" r="2.4"/><circle cx="44" cy="47" r="2.4"/></g>',
  '<g stroke="#1c1526" stroke-width="3"><path d="M30 46Q34 20 54 14M50 46Q50 28 54 14" fill="none"/><circle cx="29" cy="52" r="12" fill="#e01e3c"/><circle cx="51" cy="54" r="12" fill="#e01e3c"/></g>', '<path d="M20 54Q26 48 26 34q0-18 14-18t14 18q0 14 6 20z" fill="#ffc93c" stroke="#1c1526" stroke-width="3" stroke-linejoin="round"/><circle cx="40" cy="60" r="6" fill="#1c1526"/>',
  '<path d="M22 18h38L42 66H30q2-22 12-34H22z" fill="#3f7de0" stroke="#1c1526" stroke-width="3" stroke-linejoin="round"/>', '<path d="M40 12l18 26-18 30-18-30z" fill="#8fe3ef" stroke="#1c1526" stroke-width="3" stroke-linejoin="round"/>', '<g stroke="#1c1526" stroke-width="3"><path d="M40 62V20M22 46q0 18 18 18t18-18M30 30h20" fill="none" stroke="#1c1526" stroke-width="9" stroke-linecap="round"/><path d="M40 62V20M22 46q0 18 18 18t18-18M30 30h20" fill="none" stroke="#19b5a5" stroke-width="4" stroke-linecap="round"/></g>'];
const walzenschloss = () => sim?.K.tresor.schloss === 'walzen';
function walzenfeld() {
  $('tresortitel').textContent = 'Das Walzenschloss'; $('tresorhinweis').textContent = `Halte jede Walze an, wenn das Schwein in der Mitte steht. ${sim.hat('klick') ? 'Klick bremst die Walzen.' : 'Beim dritten Fehlgriff dudelt es laut.'}`;
  $('walzen').innerHTML = [0, 1, 2].map(i => `<div class="walze" data-i="${i}"><div class="fenster"><div class="band">${[5, 0, 1, 2, 3, 4, 5, 0, 1].map(z => `<svg viewBox="0 0 80 80" aria-hidden="true">${ZEICHEN[z]}</svg>`).join('')}</div></div><button data-i="${i}">Halt<kbd>${i + 1}</kbd></button></div>`).join('');
  $('walzen').hidden = false; $('ringfeld').hidden = true; walzenBild(); oeffne('tresorfeld'); $('walzen').querySelector('button').focus({ preventScroll: true });
}
let walzT = -1;
function walzenBild() {
  [...$('walzen').children].forEach((w, i) => { const p = sim.walzeBei(i); w.querySelector('.band').style.transform = `translateY(${-p / 9 * 100}%)`; const da = !!sim.walzen[i]; w.classList.toggle('fest', da); w.querySelector('button').disabled = da; });
  const t = Math.floor(sim.zeit * 6); if (t !== walzT) { walzT = t; if (sim.walzen.some(x => !x)) Ton.spiel('dreh'); }
}
function walzeHalt(i) {
  if (!sim || i < 0 || sim.walzen[i]) return; const e = sim.walzeStopp(i), w = $('walzen').children[i];
  if (e === 'treffer' || e === 'auf') Ton.spiel('bingo', { n: sim.walzen.filter(Boolean).length }); else { Ton.spiel('falsch'); w.classList.remove('nein'); void w.offsetWidth; w.classList.add('nein'); if (e === 'laut') $('tresorhinweis').textContent = 'Das Schloss dudelt! Gleich schaut jemand nach.'; }
  walzenBild(); if (e === 'auf') setTimeout(() => { if (blende === 'tresorfeld') schliesse(); }, 650);
}
$('walzen').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); walzeHalt(+b.dataset.i); } }); $('walzen').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !e.detail) walzeHalt(+b.dataset.i); });

/* ---------- Tresor: drei gekoppelte Ringe ---------- */
let ring = 0; const RINGE = [['Außen', 98, 74, '#ff7a1a'], ['Mitte', 71, 47, '#ffc93c'], ['Innen', 44, 20, '#19b5a5']], drehung = [0, 0, 0];
function tresorfeld() {
  if (walzenschloss()) return walzenfeld(); $('walzen').hidden = true; $('ringfeld').hidden = false; $('tresortitel').textContent = 'Die Tresortür';
  ring = 0; sim.ringe.forEach((r, i) => drehung[i] = r * 45); const b = (r, a) => `${Math.sin(a) * r} ${-Math.cos(a) * r}`;
  $('ringe').innerHTML = `<circle r="106" fill="#1c1526"/><path d="M-9-116h18L0-100z" fill="#d8304f" stroke="#1c1526" stroke-width="3"/>` + RINGE.map(([n, a, i, f], k) => { const w = .2; return `<g id="rg${k}"><path d="M${b(a, w)}A${a} ${a} 0 1 1 ${b(a, -w)}L${b(i, -w * a / i * .8)}A${i} ${i} 0 1 0 ${b(i, w * a / i * .8)}Z" fill="${f}" stroke="#1c1526" stroke-width="4" stroke-linejoin="round"/>${[1, 2, 3, 4, 5, 6, 7].map(q => `<circle cx="${Math.sin(q * Math.PI / 4) * (a + i) / 2}" cy="${-Math.cos(q * Math.PI / 4) * (a + i) / 2}" r="3" fill="#1c1526"/>`).join('')}</g>`; }).join('') + '<circle r="12" fill="#bfeaff" stroke="#fff" stroke-width="3"/>';
  $('tresorhinweis').textContent = sim.hat('klick') ? 'Dreh alle drei Kerben nach oben zum roten Pfeil. Klick hält die übrigen Ringe fest: Jeder dreht einzeln.' : 'Dreh alle drei Kerben nach oben zum roten Pfeil. Der äußere Ring nimmt die Mitte mit, die Mitte schiebt den inneren in Gegenrichtung.';
  $('ringtasten').innerHTML = RINGE.map(([n], k) => `<div class="ringzeile" data-k="${k}"><button data-d="-1" aria-label="${n} nach links">${ikon('links')}</button><span>${n}</span><button data-d="1" aria-label="${n} nach rechts">${ikon('rechts')}</button></div>`).join(''); tresorBild(); oeffne('tresorfeld');
}
function tresorBild() { sim.ringe.forEach((r, i) => { let d = (r * 45 - drehung[i]) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; drehung[i] += d; $('rg' + i).style.transform = `rotate(${drehung[i]}deg)`; }); [...$('ringtasten').children].forEach((z, i) => z.classList.toggle('an', i === ring)); }
function ringDreh(i, d) { if (!sim || sim.ringe.every(r => !r)) return; ring = i; const auf = sim.ringDreh(i, d); tresorBild(); Ton.spiel(sim.ringe[i] === 0 ? 'einrast' : 'ring'); if (auf) setTimeout(() => { if (blende === 'tresorfeld') schliesse(); }, 500); }
$('ringtasten').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ringDreh(+b.parentElement.dataset.k, +b.dataset.d); });

/* ---------- Sprechblasen, Meldungen, Tipps ---------- */
const blasen = [], meldungen = []; let meldT = 0;
function blase(art, text, wo, dauer = 1.7) { if (blasen.length > 9) blasen.shift().el.remove(); const el = document.createElement('div'); el.className = art; const s = document.createElement('span'); s.textContent = text; el.append(s); $('schilder').append(el); const b = { el, wo, t: 0, dauer }; blasen.push(b); return b; }
function knall(text, x, z, art = '') { blase('knall ' + art, text, () => [x, 1.6, z], .95).steigt = 1; }
function melde(text, wichtig) { if (wichtig) meldungen.length = 0; if (meldungen[0] !== text) { meldungen.unshift(text); meldungen.length = 1; } $('meldung').textContent = text; $('meldung').hidden = false; meldT = 1.8 + text.length * .045; }
let tippT = 0, tippUhr = 0;
const TIPPS = [
  ['laufen', () => tippT > .8, () => körper.classList.contains('touch') ? 'Mit dem Steuerkreis laufen oder auf den Boden tippen.' : 'Laufen mit WASD oder per Klick. Umschalt rennt, das macht aber Krach.'],
  ['kegel', () => tippT > 6 && sim.wachen.some(g => Math.hypot(g.x - sim.aktiv.x, g.z - sim.aktiv.z) < 9), () => 'Helle Zone: Die Wache sieht dich sofort. Gepunktete Zone: Geduckt bleibst du unentdeckt.'],
  ['schleichen', () => tippT > 14, () => körper.classList.contains('touch') ? '„Schleichen“ macht dich lautlos, und niedrige Vitrinen geben Deckung.' : 'C schleicht: lautlos, und niedrige Vitrinen geben Deckung.'],
  ['bande', () => sitzung && tippT > 20 && sim.team.some(m => m.spieler == null), () => körper.classList.contains('touch') ? 'Figuren ohne Namen führt der Rechner. „Folgen“ ruft sie zu dir, oben links übernimmst du eine.' : 'Figuren ohne Namen führt der Rechner. F ruft sie zu dir, mit 1 bis 4 übernimmst du eine.'],
  ['wechsel', () => !sitzung && tippT > 26, () => körper.classList.contains('touch') ? 'Oben links wechselst du die Figur. „Folgen“ holt die anderen nach.' : 'Mit 1, 2, 3 wechselst du die Figur, F lässt die anderen folgen.'],
  ['pfeifen', () => tippT > 45 && sim.wachen.some(g => Math.hypot(g.x - sim.aktiv.x, g.z - sim.aktiv.z) < 7), () => 'Pfeifen lockt die nächste Wache an. Danach schnell weg oder verstecken.'],
  ['versteck', () => sim.aktionen(sim.aktiv).some(a => a.key[0] === 'h'), () => 'Im Versteck findet dich niemand, solange dich keiner hineingehen sieht.'],
  ['laser', () => hier().raumBei(sim.aktiv.x, sim.aktiv.z)?.id === hier().tresor.raum, () => 'Blinkende Laser: im Takt durchgehen. Wer per Klick läuft, wartet von selbst.'],
  ['planken', () => hier().belag.some((r, z) => Math.abs(z - sim.aktiv.z) < 3 && r.some((b, x) => b === 4 && Math.abs(x - sim.aktiv.x) < 3)), () => 'Dunkle Planken knarzen, sogar beim Schleichen. Warte, bis niemand in der Nähe ist.'],
  ['robo', () => sim.roboter.some(q => Math.hypot(q.x - sim.aktiv.x, q.z - sim.aktiv.z) < 4.5), () => 'Der Saugroboter piept, wenn du in seinen orangen Kreis kommst. Er fährt immer dieselbe Runde.'],
  ['petze', () => sim.dinge.some(d => d.art === 'petze' && !d.weg && Math.hypot(d.x - sim.aktiv.x, d.z - sim.aktiv.z) < 7), () => 'Papagei Petze kreischt, sobald in der Kajüte jemand läuft. Schleichen stört ihn nicht.'],
  ['schlaf', () => sim.wachen.some(g => g.zustand === 'schlaf' && Math.hypot(g.x - sim.aktiv.x, g.z - sim.aktiv.z) < 6), () => 'Der Kapitän schläft und sieht nichts. Aber er hört gut.'],
];
function tipp(id) { Stand.gesehen[id] = 1; }
function tippPruefen(dt) { tippT += dt; if (!einst.tipps || meldT > 0 || sim.alarm || (tippUhr -= dt) > 0) return; tippUhr = .5; for (const [id, wann, text] of TIPPS) if (!Stand.gesehen[id] && wann()) { Stand.gesehen[id] = 1; melde(text()); meldT += 2.5; tippUhr = 4; return; } }

/* ---------- Ereignisse der Simulation ---------- */
const NUR_EINER = new Set(['hinweis', 'codefeld', 'tresorfeld', 'abbruch', 'werkelt', 'folgen', 'wirkungEnde']), fuerMich = e => !sitzung?.host || !NUR_EINER.has(e.typ) || e.von == null || e.von === sim.aktivNr;
const W = g => { const i = sim.wachen.findIndex(w => w.id === g); return () => [sim.wachen[i].x, 2.05, sim.wachen[i].z]; };
const naeheV = (x, z) => klemme(1.15 - Math.hypot(x - sim.schau.x, z - sim.schau.z) / 11, 0, 1);
let knarzT = 0, schnarchT = 0;
const E = {
  schritt: e => { if (sim.team[e.m] === sim.aktiv) Ton.spiel('schritt', e); if (e.knarz && naeheV(sim.team[e.m].x, sim.team[e.m].z) > .3) { Ton.spiel('knarz'); if (sim.zeit > knarzT) { knarzT = sim.zeit + 1.6; knall('Knarz', sim.team[e.m].x, sim.team[e.m].z, 'weiss'); } } },
  robo: e => { Ton.spiel('robo'); knall('Piep piep!', e.x, e.z, 'rot'); welt.wackel = Math.max(welt.wackel, .25); }, petze: e => { Ton.spiel('petze'); knall('Diebe! Kraah!', e.x, e.z, 'rot'); }, horn: e => { Ton.spiel('horn'); knall(e.text, e.x, e.z); welt.wackel = .9; melde('Das Nebelhorn dröhnt! 15 Sekunden lang hört euch niemand.', 1); }, wuff: e => { Ton.spiel('wuff'); Ton.spiel('herz'); knall('Wuff', e.x, e.z, 'weiss'); }, gschritt: e => { const v = naeheV(e.x, e.z); if (v > .05) Ton.spiel('gschritt', { v }); },
  geraeusch: e => { if (e.art !== 'schritt' || e.r > 2.2) welt.effekt(e.x, e.z, e.r, e.art === 'schritt' ? '#ffffff' : '#ffc93c'); }, tuer: e => { if (naeheV(e.x, e.z) > .2) Ton.spiel('tuer'); },
  schlossauf: e => { Ton.spiel('schloss'); knall(e.text, e.x, e.z, 'weiss'); }, hinweis: e => melde(e.text), codefeld: e => codefeld(e.id), tresorfeld: () => tresorfeld(),
  beute: e => { Ton.spiel('beute'); welt.sterneSpruehen(e.x, 1.2, e.z, 8); knall('+' + geld(e.wert), e.x, e.z); melde(`${e.name} eingesackt.`); }, fund: e => { Ton.spiel('fund'); welt.sterneSpruehen(e.x, 1.2, e.z, 5); melde(e.text, 1); },
  diamant: e => { Ton.spiel('diamant'); welt.sterneSpruehen(e.x, 1.6, e.z, 22, sim.K.id === 'schiff' ? '#ffc93c' : '#bfeaff'); knall(sim.K.id === 'schiff' ? 'Oink!' : 'Funkel!', e.x, e.z); if (!sim.alarm) melde(e.tausch ? sim.K.text.getauscht : sim.K.text.geholt, 1); }, tresor: e => { Ton.spiel('tresor'); knall('Rumms!', e.x, e.z + 1); welt.sterneSpruehen(e.x, 1.5, e.z + 1, 10); },
  laser: e => { Ton.spiel('laser'); knall('Zisch!', e.x, e.z, 'rot'); welt.wackel = .7; }, hack: e => { Ton.spiel('hack'); knall(e.text, e.zx, e.zz, 'weiss'); welt.effekt(e.zx, e.zz, 1.6, '#19b5a5'); }, strom: e => { Ton.spiel('strom'); melde(e.text, 1); }, stromda: () => Ton.spiel('stromda'),
  pfiff: e => { Ton.spiel('pfiff'); knall('Fiiiep', e.x, e.z, 'weiss'); }, affe: e => { Ton.spiel('affe'); knall('Rumtata', e.x, e.z); }, wurf: () => Ton.spiel('wusch'), rutsch: e => { Ton.spiel('wusch'); knall(e.text, e.x, e.z, 'weiss'); }, puff: e => { Ton.spiel('puff'); knall(e.text, e.x, e.z); welt.sterneSpruehen(e.x, 1, e.z, 8, '#ffffff'); }, keil: e => { Ton.spiel('keil'); knall(e.text, e.x, e.z); }, decke: () => Ton.spiel('wusch'), wirkungEnde: () => Ton.spiel('klick'),
  laerm: e => { Ton.spiel({ automat: 'automat', grammo: 'grammo', telefon: 'telefon', glocke: 'glocke', klavier: 'klavier' }[e.id] || 'falsch'); knall(e.text, e.x, e.z); }, versteck: () => Ton.spiel('versteck'), schacht: () => Ton.spiel('versteck'),
  blase: e => { const wo = e.g ? W(e.g) : () => [sim.team[e.m].x, 2, sim.team[e.m].z]; for (const b of blasen) if (b.wer === (e.g ?? e.m)) b.t = b.dauer; blase('blase ' + e.art, e.text, wo).wer = e.g ?? e.m; if (e.g) Ton.spiel({ frage: 'hm', ruf: 'halt', ruhig: 'ruhig', herz: 'herz' }[e.art] || 'hm'); },
  entdeckt: e => { if (sitzung && e.m !== sim.aktivNr) { melde(`${sim.team[e.m].name} wurde entdeckt!`); return; } welt.wackel = Math.max(welt.wackel, .5); if (blende === 'codefeld' || blende === 'tresorfeld') { schliesse(); melde('Entdeckt! Aus dem Blickfeld, bevor die Pfeife geht!', 1); } else melde('Entdeckt! Raus aus dem Blickfeld, bevor die Pfeife geht!', 1); }, wachsam: () => {}, wechsel: e => { if (sitzung) { if (e.m !== sim.aktivNr) return; zielen = false; if (blende === 'codefeld' || blende === 'tresorfeld') schliesse(); melde(`Du spielst jetzt ${sim.aktiv.name}.`, 1); } $('stick').firstElementChild.style.transform = ''; }, folgen: e => melde(sitzung ? (e.an ? 'Die freien Figuren folgen dir.' : 'Die freien Figuren warten.') : e.an ? 'Die anderen folgen dir.' : 'Die anderen warten.'),
  alarm: e => { Ton.spiel('alarm'); Ton.stimmung('flucht'); körper.classList.add('alarm'); welt.wackel = 1; if (e.x != null) knall(e.grund, e.x, e.z, 'rot'); melde(sim.diamantWeg ? 'Alarm! Alle zum Ausgang, bevor die Polizei da ist!' : sim.K.text.alarmLeer, 1); if (!sitzung && !sim.folgen) sim.setzeFolgen(true); Stand.gesehen.flucht = 1; },
  gitter: () => { Ton.spiel('gitter'); melde(sim.K.text.gitter, 1); welt.wackel = .4; }, gefangen: e => { Ton.spiel('gefangen'); knall('Geschnappt!', e.x, e.z, 'rot'); welt.wackel = .8; if (!sim.ende) melde(sitzung && e.m === sim.aktivNr && sim.aktiv.zustand === 'gefangen' ? 'Du sitzt im Netz. Ruf die anderen, sie können dich befreien.' : `${sim.team[e.m].name} sitzt im Netz. Die anderen können helfen.`, 1); }, befreit: e => { Ton.spiel('frei'); knall('Frei!', e.x, e.z); }, raus: e => { Ton.spiel('frei'); knall('Raus!', e.x, e.z); }, ende: () => setTimeout(ergebnis, 900),
};

/* ---------- Anzeige ---------- */
let alt = {}; const setz = (el, k, v, f) => { if (alt[k] !== v) { alt[k] = v; f(el, v); } }, txt = (e, v) => e.textContent = v;
function zielText() {
  if (sitzung && sim.aktiv.zustand === 'raus') return 'Du bist draußen. Drück den anderen die Daumen!'; if (sitzung && sim.aktiv.zustand === 'gefangen') return 'Du sitzt im Netz. Jemand muss dich befreien';
  const X = sim.K.text, T = sim.K.tresor; if (sim.diamantWeg) return sim.alarm ? 'Alle zum nächsten Ausgang!' : X.hinaus; if (sim.alarm) return X.alarm;
  if (!sim.tresorTuer.zu) return X.ziel; if (sim.tueren.some(t => !t.zu && (t.art === 'schloss' || t.art === 'code') && t.frei === T.raum) || sim.team.some(m => sim.K.raumBei(m.x, m.z)?.id === T.raum)) return X.vor; return sim.hatSchluessel || sim.kenntCode ? X.wegFrei : X.weg;
}
function hud(neu) {
  if (neu) alt = {}; const a = sim.aktiv, w = sim.team.flatMap(m => m.beute).reduce((s, id) => s + sim.wertVon(id), 0);
  setz($('hZeit'), 'z', zeit(sim.zeit), txt); setz($('hBeute'), 'b', geld(w), txt); setz($('hWach'), 'w', sim.wachsam, (e, v) => { [...e.children].forEach((c, i) => c.classList.toggle('an', i < v)); e.setAttribute('aria-label', `Wachsamkeit ${v} von 3`); }); setz($('hZiel'), 'ziel', zielText(), txt);
  [...$('leute').children].forEach((b, i) => { const m = sim.team[i], st = { versteckt: 'versteckt', schacht: 'im Schacht', gefangen: 'im Netz!', raus: 'draußen', decke: 'an der Decke' }[m.zustand] || (m.tut ? 'beschäftigt' : m.diamant ? `trägt ${sim.K.schatz.den}` : sitzung ? (m.spieler == null ? 'frei' : m === a ? 'du' : Coup.gruppe.name(m.spieler)) : ''); b.classList.toggle('andere', !!sitzung && m.spieler != null && m !== a); setz(b, 'm' + i, `${m === a}|${st}|${m.beute.length}`, () => { b.setAttribute('aria-pressed', m === a); b.classList.toggle('weg', m.zustand === 'raus' || m.zustand === 'gefangen'); b.querySelector('em').textContent = st; b.querySelector('i').textContent = m.beute.length || ''; }); const v = Math.round(m.entdeckt * 20) / 20; setz(b.querySelector('u'), 'u' + i, v, (e, v) => e.style.transform = `scaleX(${v})`); });
  setz($('taschen'), 't', [sim.hatSchluessel && 'Schlüssel', sim.kenntCode && 'Code ' + sim.code, sim.hatReplik && !sim.diamantWeg && sim.K.text.replik, sim.horn > 0 && `Nebelhorn ${Math.ceil(sim.horn)}`, sim.stromAus > 0 && `Strom aus ${Math.ceil(sim.stromAus)}`, sim.pultAus > 0 && `Laser aus ${Math.ceil(sim.pultAus)}`, sim.plattenAus > 0 && `Platte aus ${Math.ceil(sim.plattenAus)}`].filter(Boolean).join('|'), (e, v) => e.innerHTML = v ? v.split('|').map(s => `<span>${s}</span>`).join('') : '');
  const kt = a.zustand === 'decke' ? 'Runter' : zielen ? 'Werfen' : a.kann; setz($('aKann'), 'k', `${kt}|${a.cd > 0 ? Math.ceil(a.cd) : ''}`, (e, v) => { const [n, c] = v.split('|'); e.querySelector('span').textContent = c && n !== 'Runter' ? `${n} ${c}` : n; e.classList.toggle('warte', !!c && n !== 'Runter'); e.classList.toggle('an', zielen); });
  setz($('aSchleich'), 's', a.schleich, (e, v) => { e.classList.toggle('an', v); e.setAttribute('aria-pressed', v); }); setz($('aRenn'), 'r', a.renn || renn, (e, v) => { e.classList.toggle('an', v); e.setAttribute('aria-pressed', v); }); setz($('aFolge'), 'f', sim.gefolge, (e, v) => { e.classList.toggle('an', v); e.setAttribute('aria-pressed', v); });
  // Aktionsschild
  const p = $('prompt'), akt = a.tut ? { text: a.tut.text, f: a.tut.t / a.tut.dauer } : sim.besteAktion(a); p.hidden = !akt; setz($('aTu'), 'tu', akt ? 1 : 0, (e, v) => e.disabled = !v);
  if (akt) { setz(p, 'p', akt.text + !!akt.nein, () => { p.querySelector('span').textContent = akt.text; p.classList.toggle('nein', !!akt.nein); }); p.querySelector('i').style.transform = `scaleX(${akt.f || 0})`; const [x, y] = welt.aufBild(akt.x ?? a.x, 0, akt.z ?? a.z), b = p.offsetWidth; p.style.transform = `translate(${klemme(x - b / 2, 96, Math.max(96, welt.b - b - 10))}px,${klemme(y + 26, 130, welt.h - (welt.b < 700 ? 345 : 170))}px)`; }
  // Flucht
  setz($('flucht'), 'fl', !!sim.alarm, (e, v) => e.hidden = !v); if (sim.alarm) { const r = Math.max(0, Math.ceil(sim.alarm.rest)); if (alt.fz !== r && r <= 10 && alt.fz) Ton.spiel('tick'); setz($('fluchtzeit'), 'fz', r, txt); $('fluchtbalken').style.width = sim.alarm.rest / sim.alarm.ganz * 100 + '%'; setz($('fluchttext'), 'ft', sim.gitterZu ? sim.K.text.gitterZu : `${sim.K.text.gitterBald} ${Math.max(0, Math.ceil(25 - sim.alarm.t))} s`, txt); }
  // Wegweiser zum nächsten offenen Ausgang
  const wg = $('wegweiser'), zeig = (sim.diamantWeg || sim.alarm) && a.zustand === 'frei'; if (!zeig) wg.hidden = true; else {
    if (!wg.ziel || (wg.t = (wg.t || 0) - 1) <= 0) { wg.t = 30; let bl = 1e9; for (const e of sim.ausgaenge()) if (e.offen) { const q = sim.weg(a.x, a.z, e.x, e.z); if (q && q.laenge < bl) { bl = q.laenge; wg.ziel = e; wg.m = q.laenge; } } }
    if (wg.ziel) { wg.hidden = false; const [x, y] = welt.aufBild(wg.ziel.x, .5, wg.ziel.z), cx = welt.b / 2, cy = welt.h / 2, dx = x - cx, dy = y - cy, f = Math.min(1, (cx - 60) / Math.abs(dx || 1), (cy - 130) / Math.abs(dy || 1)); wg.style.transform = `translate(${cx + dx * f}px,${cy + dy * f - (f < 1 ? 0 : 44)}px)`; wg.firstElementChild.style.transform = `rotate(${f < 1 ? Math.atan2(dy, dx) * 180 / Math.PI - 135 : -45}deg)`; setz(wg.lastElementChild, 'wg', Math.round(wg.m) + ' m', txt); } }
}
let namen = [];
function namensschilder() {
  if (sitzung) sim.team.forEach((m, i) => { const e = namen[i], da = m.spieler != null && m !== sim.aktiv && !['raus', 'schacht'].includes(m.zustand); e.hidden = !da; if (!da) return; const t = Coup.gruppe.name(m.spieler); if (e.textContent !== t) e.textContent = t; const [x, y, vorn] = welt.aufBild(m.x, m.zustand === 'decke' ? 3.2 : m.diamant ? 2.6 : 1.95, m.z); if (!vorn) e.hidden = true; else e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; });
}
function schilder(dt) {
  namensschilder();
  for (let i = blasen.length - 1; i >= 0; i--) { const b = blasen[i]; b.t += dt; if (b.t >= b.dauer) { b.el.remove(); blasen.splice(i, 1); continue; } const [x, y, z] = b.wo(), [px, py, da] = welt.aufBild(x, y, z), k = Math.min(1, b.t * 9), s = k < 1 ? .5 + k * .62 : Math.max(1, 1.12 - (b.t - .11)); b.el.style.transform = `translate(${klemme(px, 60, welt.b - 60).toFixed(1)}px,${(klemme(py, 90, welt.h - 40) - (b.steigt ? b.t * 38 : 0)).toFixed(1)}px) scale(${s.toFixed(2)})`; b.el.style.opacity = da ? Math.min(1, (b.dauer - b.t) * 5) : 0; }
  if (dt && sim.zeit > schnarchT) { schnarchT = sim.zeit + 2.6; for (const g of sim.wachen) if (g.zustand === 'schlaf') { blase('schnarch', 'Zzz', W(g.id), 1.8).steigt = 1; if (naeheV(g.x, g.z) > .3) Ton.spiel('schnarch'); } }
  if (meldT > 0 && (meldT -= dt) <= 0) { $('meldung').hidden = true; meldungen.length = 0; }
}

/* ---------- Ergebnis ---------- */
function ergebnis() {
  const e = sim.ende; if (!e || seite !== 'hud') return; if (sitzung) allesZu(); else Stand.lauf = null; const s = sim.o.schicht, bord = sim.K.id === 'schiff', tag = !sitzung && sim.o.tag, fach = Coup.rekordFach(sim.K.id, s), v = Stand.rekorde[fach], S = e.sterne; let neu = false, geschafft = false;
  if (e.sieg && !sitzung) Stand.gelungen[sim.K.id] = 1; if (tag && Coup.tagGeschafft(e, sim)) { geschafft = true; Coup.tagEintragen(Stand.tag, tag); }
  if (e.sieg && !sitzung && !tag) { const r = v || { zeit: 0, beute: 0, unsichtbar: 0, summe: 0, best: null, wert: 0 }; neu = !v || e.summe > r.lauf || (e.summe === r.lauf && e.zeit < r.best); const n = { zeit: Math.max(r.zeit, S.zeit), beute: Math.max(r.beute, S.beute), unsichtbar: Math.max(r.unsichtbar, S.unsichtbar), lauf: Math.max(r.lauf || 0, e.summe), best: r.best ? Math.min(r.best, e.zeit) : e.zeit, wert: Math.max(r.wert || 0, e.wert) }; n.summe = n.zeit + n.beute + n.unsichtbar; Stand.rekorde[fach] = n; } const frisch = sitzung ? [] : Coup.pruefeErfolge(e, sim, Stand); if (!sitzung) sichern();
  $('zErfolge').innerHTML = frisch.map(x => `<p><b>Neu im Album: ${x.name}</b>${x.text}</p>`).join(''); if (frisch.length) setTimeout(() => Ton.spiel('erfolg'), 1500);
  Ton.stimmung(e.sieg ? 'sieg' : 'ruhig'); if (!e.sieg) Ton.spiel('niete'); körper.classList.remove('alarm'); const niemand = e.raus === 0, fehlt = e.zurueck.length ? ` ${e.zurueck.join(' und ')} ${e.zurueck.length > 1 ? (bord ? 'schrubben' : 'putzen') : bord ? 'schrubbt' : 'putzt'} jetzt zur Strafe ${bord ? 'das Deck' : 'Vitrinen'}.` : '';
  $('zAusgabe').textContent = `${sim.K.kurz}, ${K.schichten[s].name}`; $('zSchlag').textContent = bord ? (e.sieg ? (S.unsichtbar === 3 ? 'Schwein weg, keiner sah was!' : e.alarm ? 'Schweinerei auf der MS Raffke!' : 'Rosalinde über Nacht von Bord!') : niemand ? 'Blinde Passagiere im Netz!' : 'Bande geht ohne Schwein von Bord!') : e.sieg ? (S.unsichtbar === 3 ? 'Diamant weg, keiner weiß wie!' : e.alarm ? 'Dreiste Flucht mit dem Mondbrocken!' : 'Mondbrocken über Nacht verschwunden!') : niemand ? 'Einbrecher im Netz!' : 'Bande türmt ohne Diamant!';
  const bleibt = bord ? 'Rosalinde bleibt in der Schatzkammer.' : 'Der Mondbrocken bleibt im Museum Valpurna.';
  $('zText').textContent = e.sieg ? `${bord ? (e.tausch ? 'Auf dem Sockel stand nur noch ein Marzipanschwein. Konsul Raffke hat hineingebissen.' : 'Zurück blieb ein leerer Sockel.') : e.tausch ? 'Im Tresor lag nur noch ein Glasdiamant aus dem Museumsshop.' : 'Zurück blieb eine leere Alarmplatte.'} ${e.wert ? `Dazu fehlen Stücke im Wert von ${geld(e.wert)}.` : 'Sonst fehlt nichts.'} Die Wachen wollen ${e.gesichtet ? `${e.gesichtet === 1 ? 'einmal' : e.gesichtet + '-mal'} jemanden gesehen haben` : 'niemanden gesehen haben'}.${fehlt}` : e.grund === 'zeit' ? `Die Polizei war schneller. ${bleibt}${fehlt}` : niemand ? `Alle zappelten im Netz, bevor ${bord ? 'Rosalinde von Bord' : 'der Diamant draußen'} war.` : bleibt + fehlt;
  $('zBild').className = e.sieg ? '' : 'niete'; $('zBild').innerHTML = (e.sieg ? sim.team.filter(m => m.zustand === 'raus') : sim.wachen.slice(0, 3)).map(m => `<img src="${portraet[m.id]}" alt="${m.name}">`).join('');
  const Z = Coup.STERNZEIT, B = Coup.STERNBEUTE, naechst = (n, l, f, t) => n < 3 ? `${t} ${f(l[n])}` : 'Besser geht es nicht'; const zeile = (n, wert, z, h) => `<div class="sz"><b>${n}</b><span>${wert}<br>${h}</span><div class="st" aria-label="${z} von 3 Sternen">${[0, 1, 2].map(i => STERN(i < z)).join('')}</div></div>`;
  $('zSterne').innerHTML = e.sieg ? zeile('Zeit', zeit(e.zeit) + ' min', S.zeit, naechst(S.zeit, Z, zeit, 'Nächster Stern unter')) + zeile('Beute', geld(e.wert), S.beute, naechst(S.beute, B, geld, 'Nächster Stern ab')) + zeile('Unsichtbar', e.alarm ? 'Alarm ausgelöst' : e.gesichtet ? `${e.gesichtet}-mal gesehen` : 'Nie gesehen', S.unsichtbar, ['Bringt alle hinaus', 'Nächster Stern ohne Alarm', 'Nächster Stern, wenn euch niemand sieht', 'Besser geht es nicht'][S.unsichtbar]) : '';
  $('zRekord').textContent = sitzung && e.sieg ? 'Eure Bande: ' + sim.team.filter(m => m.spieler != null).map(m => `${Coup.gruppe.name(m.spieler)} als ${m.name}`).join(', ') : tag ? (geschafft ? `Tagesaufgabe geschafft! ${Stand.tag.serie > 1 ? `Serie: ${Stand.tag.serie} Tage.` : 'Morgen wartet die nächste.'}` : 'Tagesaufgabe noch offen: ' + Coup.tagesaufgabe(tag).text) : e.sieg ? (neu ? 'Neuer Rekord! ' : '') + `Sammlung in dieser Schicht: ${Stand.rekorde[fach].summe} von 9 Sternen` : 'Tipp: ' + (sim.alarm?.grund?.includes('Alarmplatte') ? `Mit dem ${bord ? 'Marzipanschwein aus der Kombüse' : 'Glasdiamanten aus dem Shop'} gibt es an der Platte keinen Alarm.` : sim.alarm?.grund?.includes('Laser') ? 'Laser lassen sich hacken, am Pult abschalten oder am Sicherungskasten stromlos machen.' : 'Beobachte die Runde einer Wache einmal ganz, bevor du losläufst.');
  Coup.gruppe.ergebnisknoepfe(); pause = !sitzung; oeffne('ergebnis'); $('ergebnis').scrollTop = 0; if (e.sieg) for (let i = 0; i < e.summe; i++) setTimeout(() => Ton.spiel('stern', { n: i }), 300 + i * 170);
}
/* Coup verlassen, ohne ihn zu Ende zu spielen */
function beenden(ziel) { allesZu(); körper.classList.remove('alarm', 'gemeinsam'); sim = Coup.sim = sitzung = Coup.sitzung = null; zeige(ziel); }
const vonVorn = () => beginne(new Sim({ ...sim.o, saat: sim.o.tag ? sim.o.saat : undefined }));
/* Nach dem ersten Erfolg an einem Ort geht die Geschichte weiter, bevor die Zeitung zugeht */
const danach = f => { const id = { museum: 'nachMuseum', schiff: 'nachSchiff' }[sim.K.id]; if (sim.ende?.sieg && !Stand.szenen[id]) szene(id, f); else f(); };
$('rNochmal').onclick = () => sitzung ? Coup.gruppe.nochmal() : danach(vonVorn); $('rPlan').onclick = () => sitzung ? Coup.gruppe.zurLobby() : danach(() => beenden('planung')); $('rTitel').onclick = () => sitzung ? Coup.gruppe.verlassen() : danach(() => beenden('titel'));

/* ---------- Geschichte als Comic ---------- */
let sz = null;
function szene(id, dann) { sz = { id, i: 0, dann }; $('szTitel').textContent = Coup.Szenen[id].titel; szeneBild(); oeffne('szene'); $('szene').scrollTop = 0; }
function szeneBild() {
  const S = Coup.Szenen[sz.id], b = S.bilder[sz.i], wer = [...K.team, ...Coup.Nebenrollen].find(t => t.id === b.wer), letztes = sz.i === S.bilder.length - 1;
  $('szBild').style.setProperty('--f', b.farbe); $('szBild').innerHTML = `<img class="${sz.i % 2 ? 'rechts' : ''}${b.bild ? ' ding' : ''}" src="${portraet[b.wer || b.bild]}" alt="${wer?.name || ''}"><p class="${wer ? 'sagt' : 'erzaehlt'}">${wer ? `<b>${wer.name}</b>` : ''}${b.text}</p>${letztes && S.neu ? `<em>${S.neu}</em>` : ''}`;
  $('szWeiter').textContent = letztes ? 'Los geht’s' : 'Weiter'; $('szUeber').hidden = letztes; Ton.spiel(letztes && S.neu ? 'erfolg' : 'blatt');
}
function szeneWeiter() { if (++sz.i < Coup.Szenen[sz.id].bilder.length) szeneBild(); else szeneZu(); }
function szeneZu() { const s = sz; sz = null; Stand.szenen[s.id] = 1; sichern(); schliesse(); s.dann?.(); if (seite === 'planung') planung(); }
/* Zeigt den Auftakt eines Orts beim ersten Mal */
function kapitel() { if (!Stand.szenen[wahl.ort]) szene(wahl.ort); }
$('szWeiter').onclick = szeneWeiter; $('szUeber').onclick = szeneZu;

/* ---------- Tagesaufgabe und Album ---------- */
function tagesblatt() {
  const t = Coup.tagesaufgabe(), O = Coup.karteVon(t.ort), da = Stand.tag.letzter === t.tag, serie = Stand.tag.letzter === t.tag || Stand.tag.letzter === Coup.tagVon(new Date(Date.now() - 864e5)) ? Stand.tag.serie : 0;
  $('tgKopf').innerHTML = `<b>${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</b><br>${O.name}, ${K.schichten[t.schicht].name}. Eingang: ${O.eingaenge.find(e => e.id === t.eingang).name}.`;
  $('tgTeam').innerHTML = t.team.map(id => { const k = klasseVon(id); return `<figure style="--k:${k.farbe}"><img src="${portraet[id]}" alt=""><figcaption><b>${k.name}</b>${k.rolle}</figcaption></figure>`; }).join('');
  $('tgText').textContent = t.text; $('tgSerie').textContent = da ? `Heute schon geschafft. Serie: ${serie} ${serie === 1 ? 'Tag' : 'Tage'}.` : serie ? `Deine Serie: ${serie} ${serie === 1 ? 'Tag' : 'Tage'}. Heute geht sie weiter.` : 'Jeden Tag gibt es eine neue Aufgabe, für alle dieselbe.'; oeffne('tagesblatt');
}
function album() {
  const n = Coup.Erfolge.filter(x => Stand.erfolge[x.id]).length; $('alZahl').textContent = `${n} von ${Coup.Erfolge.length} Erfolgen.${Stand.tag.anzahl ? ` Tagesaufgaben: ${Stand.tag.anzahl}, längste Serie: ${Stand.tag.beste}.` : ''}`;
  $('alErfolge').innerHTML = Coup.Erfolge.map(x => `<p class="${Stand.erfolge[x.id] ? 'da' : ''}">${STERN(Stand.erfolge[x.id])}<span><b>${x.name}</b>${x.text}</span></p>`).join('');
  $('alSzenen').innerHTML = Object.entries(Coup.Szenen).map(([id, s]) => { const auf = Stand.szenen[id] || (s.nach && Coup.gelungen(Stand, s.nach)); return `<button data-s="${id}" ${auf ? '' : 'disabled'}>${auf ? s.titel : s.wann}</button>`; }).join(''); oeffne('album');
}
$('alSzenen').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) szene(b.dataset.s); });

/* ---------- Menüs ---------- */
const klick = (id, f) => $(id).addEventListener('click', () => { Ton.an(); regler(); Ton.spiel('klick'); f(); });
klick('neu', () => { zeige('planung'); kapitel(); }); klick('tTag', tagesblatt); klick('tAlbum', album); klick('tgLos', () => { const { tag, ort, schicht, team, eingang, saat } = Coup.tagesaufgabe(); allesZu(); beginne(new Sim({ tag, ort, schicht, team, eingang, saat })); }); klick('gemeinsam', () => zeige('gruppe')); klick('weiterspielen', () => { try { const l = Stand.lauf; if (!l.o.tag) wahlAus(l.o); beginne(Sim.laden(l)); pausiere(); } catch { Stand.lauf = null; sichern(); titelText(); } }); const wahlAus = o => { wahl.team = o.team.slice(); wahl.eingang = o.eingang; wahl.schicht = o.schicht; wahl.ort = Coup.karteVon(o.ort).id; };
klick('tHilfe', () => oeffne('hilfe')); klick('tEinst', einstOeffnen); klick('pZurueck', () => zeige('titel')); klick('zWeiter', schliesse); klick('zHilfe', () => oeffne('hilfe')); klick('zEinst', einstOeffnen);
klick('zPlan', () => { $('planbild').innerHTML = Coup.planSvg({ schicht: sim.o.schicht, sim, team: sim.o.team }); $('planblickinfo').textContent = 'Tippe auf einen Raum für Hinweise.'; oeffne('planblick'); });
klick('zNeu', () => vonVorn()); klick('zTitel', () => { if (sitzung) return Coup.gruppe.zurLobby(); sichereLauf(); beenden('titel'); }); document.querySelectorAll('.zu').forEach(b => b.addEventListener('click', () => { Ton.spiel('klick'); schliesse(); }));
function einstOeffnen() { $('eMusik').value = einst.musik; $('eEffekt').value = einst.effekte; $('eStumm').checked = einst.stumm; $('eSparsam').checked = einst.grafik === 'sparsam'; $('eTipps').checked = einst.tipps; $('eLoeschen').textContent = 'Fortschritt löschen'; loeschSicher = false; oeffne('einstellungen'); }
let loeschSicher = false; for (const [id, k, t] of [['eMusik', 'musik'], ['eEffekt', 'effekte'], ['eStumm', 'stumm', 1], ['eTipps', 'tipps', 1]]) $(id).addEventListener('input', e => { einst[k] = t ? e.target.checked : +e.target.value; if (k === 'tipps' && einst.tipps) Stand.gesehen = {}; regler(); sichern(); if (k === 'effekte') Ton.spiel('klick'); });
$('eSparsam').addEventListener('input', e => { einst.grafik = e.target.checked ? 'sparsam' : 'hoch'; welt.qualitaet(einst.grafik); sichern(); }); $('eLoeschen').onclick = () => { if (!loeschSicher) { loeschSicher = true; $('eLoeschen').textContent = 'Wirklich alles löschen?'; return; } Object.assign(Stand, { rekorde: {}, lauf: null, gesehen: {}, szenen: {}, erfolge: {}, tag: {}, gelungen: {} }); sichern(); titelText(); loeschSicher = false; $('eLoeschen').textContent = 'Gelöscht'; };
$('hilfetext').innerHTML = `<div><h3>Ziel</h3><p>Hol den Mondbrocken aus dem Museum Valpurna oder Rosalinde, das goldene Sparschwein, vom Casino-Schiff MS Raffke. Dann ab zu einem Ausgang. Sterne gibt es für Tempo, Beute und Unsichtbarkeit.</p></div>
<div><h3>Wachen austricksen</h3><p>Der helle Teil des Kegels sieht dich sofort, der gepunktete nur aufrecht. Wachen hören Schritte, Pfiffe und Lärm. Nasse Fußspuren und leere Vitrinen machen sie misstrauisch. Teppich dämpft Schritte, Fußmatten trocknen Schuhe. Hat dich jemand entdeckt, bleiben dir wenige Sekunden, um aus dem Blick zu verschwinden.</p></div>
<div><h3>Auf dem Schiff</h3><p>Dunkle Planken knarzen immer, auch beim Schleichen. Saugroboter piepen, wenn du in ihren Kreis kommst, und wischen nasse Spuren weg. Papagei Petze kreischt, wenn in der Kajüte jemand läuft. Der Kapitän schläft, bis ihn Lärm weckt. Tutet das Nebelhorn, hört euch 15 Sekunden niemand. Am Walzenschloss hältst du jede Walze an, wenn das Schwein in der Mitte steht.</p></div>
<div><h3>Alarm</h3><p>Dann läuft die Fluchtzeit. Nach 25 Sekunden fällt im Museum das Gitter am Haupteingang, am Schiff wird die Gangway eingezogen. Die anderen Ausgänge bleiben offen, Oberlicht und Ankerkette nur mit Gecko. Wer im Netz sitzt, lässt sich befreien.</p></div>
<div><h3>Album und Tagesaufgabe</h3><p>Im Album sammelst du Erfolge und liest die Geschichte nach. Nach dem Museum kommt Bonbon ins Team, nach dem Schiff Abra. Die Tagesaufgabe gibt Ort, Team und Eingang vor und ist jeden Tag neu. Sie zählt für Serie und Erfolge, nicht für die Sterne.</p></div>
<div><h3>Maus und Tastatur</h3><dl>${[['WASD, Pfeile', 'laufen'], ['Klick', 'hinlaufen oder benutzen, Doppelklick rennt'], ['Umschalt', 'rennen'], ['C', 'schleichen'], ['E', 'Aktion'], ['Q', 'Fähigkeit'], ['R', 'pfeifen'], ['1 bis 4, Tab', 'Figur wechseln'], ['F', 'Team folgt oder wartet'], ['M', 'Plan'], ['T', 'Ton'], ['P', 'Pause'], ['Mausrad', 'Zoom, Ziehen verschiebt den Blick']].map(([a, b]) => `<dt><kbd>${a}</kbd></dt><dd>${b}</dd>`).join('')}</dl></div>
<div><h3>Zusammen spielen</h3><p>Bis zu vier Leute, jeder mit eigener Figur. Wer den Raum eröffnet, verschickt den Link und startet. Freie Plätze führt der Rechner: Diese Figuren kannst du rufen oder übernehmen. Ein gemeinsamer Coup pausiert nicht und wird nicht gespeichert. Wechselst du mittendrin den Tab, bist du draußen.</p></div>
<div><h3>Touch</h3><p>Links der Steuerkreis, rechts die Knöpfe. Tippen läuft hin oder benutzt etwas, zwei Finger zoomen, Ziehen verschiebt den Blick.</p></div>`;

/* Offene Eingabefelder im gemeinsamen Coup: Auch andere drehen am Tresor oder öffnen die Tür */
let ringStand = ''; function felderAbgleichen() {
  if (blende === 'tresorfeld') { const s = sim.ringe.join(); if (!walzenschloss() && s !== ringStand) { ringStand = s; tresorBild(); } if (!sim.tueren.find(t => t.art === 'tresor').zu) setTimeout(() => { if (blende === 'tresorfeld') schliesse(); }, 450); }
  if (blende === 'codefeld' && !codeFest && !sim.tueren.find(t => t.id === codeTuer).zu) schliesse();
  if ((blende === 'codefeld' || blende === 'tresorfeld') && sim.aktiv.zustand !== 'frei') schliesse();
}
/* ---------- Hauptschleife ---------- */
function bild(t) {
  requestAnimationFrame(bild); const dt = Math.min(.1, (t - letzte) / 1000 || 0); letzte = t; if (seite === 'laden' || document.hidden) return; if (seite === 'titel') { welt.zeigeTitel(dt); return; } if (seite !== 'hud' || !sim) return;
  if (sitzung || (!pause && !sim.ende)) {
    let x = 0, z = 0; if (!blende) { for (const k of druck) if (RICHTUNG[k]) { x += RICHTUNG[k][0]; z += RICHTUNG[k][1]; } if (stick.id !== null) { x = stick.x; z = stick.z; } } if (!sim.aktiv.pfad) laufRenn = false; const ein = { x, z, renn: druck.has('renn') || renn || (laufRenn && !!sim.aktiv.pfad) };
    if (sitzung) { sitzung.takt(dt, ein); Coup.party.watch(); if (!sim) return; } else { rest += dt * (blende ? .4 : 1); let n = 0; while (rest >= 1 / 60 && n++ < 7) { sim.schritt(1 / 60, ein); rest -= 1 / 60; } if (n >= 7) rest = 0; }
    for (const e of sim.ereignisse.splice(0)) if (fuerMich(e)) E[e.typ]?.(e); if (sitzung) felderAbgleichen(); if (!sim.ende) tippPruefen(dt); if (!sitzung && (sicherT -= dt) < 0) { sicherT = 5; if (!sim.wachen.some(g => g.zustand === 'jagd')) sichereLauf(); } if (!sim.alarm) Ton.stimmung(sim.wachen.some(g => g.zustand !== 'runde' || g.meter > .3) ? 'spannung' : 'ruhig');
  }
  if (!sim) return; const m = sim.aktiv; welt.wurf.visible = zielen && m.id === 'tamtam'; if (welt.wurf.visible) { const p = wurfPunkt || wurfZiel(); welt.wurf.position.set(p[0], .06, p[1]); welt.wurf.scale.setScalar(1 + Math.sin(t / 130) * .12); } else zielen = false;
  if (blende === 'tresorfeld' && walzenschloss()) walzenBild(); welt.fluessig(dt); welt.zeige(dt, pause && !sitzung); hud(); schilder(pause ? 0 : dt);
}
const warte = () => new Promise(r => setTimeout(r, 30)), lade = (p, t) => { $('ladebalken').style.width = p + '%'; if (t) $('ladetext').textContent = t; return warte(); };
(async () => {
  try {
    await lade(15); welt = Coup.welt = new Coup.Welt(buehne, einst); await lade(55, 'Die Bande zieht sich um …'); portraet = welt.portraets(); await lade(90, 'Die Lichter gehen aus …'); regler(); addEventListener('resize', () => welt.groesse()); new ResizeObserver(() => welt.groesse()).observe(buehne); await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1500))]); await lade(100); welt.groesse(); zeige('titel'); Coup.gruppe.start(); requestAnimationFrame(bild);
  } catch (e) { console.error(e); $('ladetext').textContent = 'Das Spiel braucht WebGL. Bitte aktiviere die Hardwarebeschleunigung oder nimm einen anderen Browser.'; }
})();
buehne.addEventListener('webglcontextlost', e => { e.preventDefault(); pausiere(); });
Object.assign(Coup, { beginne, zeige, beenden, melde, ikon, sichern, einst, wahl, portraetVon: id => portraet[id], imCoup: () => seite === 'hud' && !!sim, seite: () => seite });
})();
