/* Der große Coup – Zusammen einbrechen: Raum eröffnen, einladen, Figuren wählen, gemeinsam starten */
(() => {
const Coup = globalThis.Coup, { Karte: K, Ton, Netz } = Coup, $ = id => document.getElementById(id);
const party = Coup.party = new Netz.Party();
let vermittler = null, steck = null, raumWahl = null, hinweis = '';
const esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
const klasse = id => K.team.find(t => t.id === id), host = () => party.role === 'host';
const setz = (el, html) => { if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } };

/* ---------- Anzeige ---------- */
function zeichne() {
  if (Coup.seite() !== 'gruppe') return;
  const an = party.active && !!party.options, zu = vermittler === false;
  $('gEintritt').hidden = an; $('gRaum').hidden = !an; $('gruppe').querySelector('footer').hidden = !an; $('gSchichten').hidden = $('gOrte').hidden = !an;
  $('gErstellen').textContent = party.busy === 'host' ? 'Raum wird eröffnet …' : 'Raum eröffnen'; $('gBeitreten').textContent = party.busy === 'join' ? 'Verbinde …' : 'Beitreten';
  $('gErstellen').disabled = $('gBeitreten').disabled = !!party.busy || zu || (party.active && !an);
  $('gFehler').textContent = party.error || (zu ? 'Hier läuft kein Vermittler. Zusammen spielen geht nur auf der Adresse, auf der auch der Cloudflare-Worker läuft. Allein kannst du überall einbrechen.' : '');
  if (!an) { if (party.lastCode && !$('gCode').value) $('gCode').value = party.lastCode; return; }
  const { options: o, players } = party, team = party.team, ich = players.find(p => p.id === party.id), fest = host() ? '' : 'disabled';
  setz($('gSchichten'), K.schichten.map(s => `<button role="radio" ${fest} aria-checked="${s.id === o.schicht}" data-s="${s.id}">${['Ruhig', 'Normal', 'Profi'][s.id]}</button>`).join(''));
  const O = Coup.karteVon(o.ort); setz($('gOrte'), Coup.Orte.map(q => `<button role="radio" ${fest} aria-checked="${q === O.id}" data-o="${q}">${Coup.karteVon(q).kurz}</button>`).join(''));
  setz($('gPlan'), Coup.planSvg({ ort: o.ort, schicht: o.schicht, eingang: o.eingang, team, raum: raumWahl }));
  setz($('gEingaenge'), O.eingaenge.map(e => `<button role="radio" ${fest} aria-checked="${e.id === o.eingang}" data-e="${e.id}">${e.name}</button>`).join(''));
  const e = O.eingaenge.find(q => q.id === o.eingang), r = O.raeume.find(q => q.id === raumWahl);
  setz($('gInfo'), r ? `<b>${r.name}.</b> ${r.info}` : `<b>${e.name}, ${e.raum}.</b> ${e.plus} ${e.minus}<br>${O.schichtText[o.schicht]}.`);
  $('gRaumcode').textContent = party.code; $('gLinkfeld').value = party.link;
  setz($('gKarten'), K.team.map(t => {
    const p = players.find(q => q.figur === t.id), bot = !p && team.includes(t.id);
    return `<button class="karte" style="--k:${t.farbe}" data-t="${t.id}" aria-pressed="${p === ich && !!p}" ${p && p !== ich ? 'disabled' : ''}><img src="${Coup.portraetVon(t.id)}" alt=""><span><b>${t.name}</b>${t.rolle}</span>${p ? `<em>${p === ich ? 'du' : esc(p.name)}</em>` : bot ? '<em class="bot">Rechner</em>' : ''}</button>`;
  }).join(''));
  const t = klasse(steck || ich?.figur || 'pixel'); setz($('gSteckbrief'), `<p><b>${t.name}, ${t.kann}:</b> ${t.kurz}</p><p><b>Immer:</b> ${t.extra}</p>`);
  const n = players.length, frei = 4 - n; let s = hinweis ? hinweis + ' ' : '';
  if (host()) s += party.hindernis || (n === 1 ? 'Noch bist du allein im Raum. Schick den Link los!' : `${n} von 4 sind da.${frei ? ` ${frei === 1 ? 'Die vierte Figur' : 'Die übrigen Figuren'} führt der Rechner.` : ''}`);
  else s += party.running ? 'Der Coup läuft schon. Du kannst einsteigen, solange eine Figur frei ist.' : `${esc(players[0]?.name || 'Der Gastgeber')} plant den Coup und startet ihn.`;
  $('gStatus').textContent = s; $('gLos').textContent = host() ? 'Einbrechen' : party.running ? 'Einsteigen' : 'Warte auf Start'; $('gLos').disabled = host() ? !!party.hindernis : !party.running;
}

/* ---------- Bedienung ---------- */
const klick = (id, f) => $(id).addEventListener('click', e => { Ton.an(); Ton.spiel('klick'); f(e); });
const knopfIn = (id, attr, f) => klick(id, e => { const b = e.target.closest(`[data-${attr}]`); if (b && !b.disabled) f(b.dataset[attr]); });
$('gZurueck').innerHTML = Coup.ikon('zurueck');
for (const id of ['gName', 'gName2']) $(id).addEventListener('input', e => { const name = e.target.value.slice(0, 16); for (const q of ['gName', 'gName2']) if (q !== id) $(q).value = name; Coup.einst.name = name; Coup.sichern(); party.updateMe({ name }); });
klick('gErstellen', () => { hinweis = ''; party.host({ ort: Coup.wahl.ort, eingang: Coup.wahl.eingang, schicht: Coup.wahl.schicht }); });
$('gForm').addEventListener('submit', e => { e.preventDefault(); Ton.an(); const c = Netz.cleanCode($('gCode').value); hinweis = ''; if (c.length < 4) { party.error = 'Ein Raumcode hat vier Zeichen.'; zeichne(); } else party.join(c); });
$('gCode').addEventListener('input', e => { e.target.value = Netz.cleanCode(e.target.value); });
klick('gZurueck', () => { verlassen(); });
knopfIn('gSchichten', 's', s => { if (host()) party.setOption('schicht', +s); });
knopfIn('gOrte', 'o', o => { raumWahl = null; if (host()) party.setOption('ort', o); });
knopfIn('gEingaenge', 'e', e => { raumWahl = null; if (host()) party.setOption('eingang', e); });
$('gPlan').addEventListener('click', e => { const q = e.target.closest('[data-ein]'), r = e.target.closest('[data-raum]'); if (q && host()) { raumWahl = null; party.setOption('eingang', q.dataset.ein); } else if (r) { raumWahl = raumWahl === r.dataset.raum ? null : r.dataset.raum; zeichne(); } });
knopfIn('gKarten', 't', t => { steck = null; party.updateMe({ figur: t }); });
$('gKarten').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && e.pointerType === 'mouse') { steck = b.dataset.t; const t = klasse(steck); setz($('gSteckbrief'), `<p><b>${t.name}, ${t.kann}:</b> ${t.kurz}</p><p><b>Immer:</b> ${t.extra}</p>`); } });
$('gKarten').addEventListener('pointerleave', () => { steck = null; zeichne(); });
let linkT = 0;
klick('gLink', async () => {
  const feld = $('gLinkfeld'); let ok = false;
  if (matchMedia('(pointer:coarse)').matches && navigator.share) { try { await navigator.share({ title: 'Der große Coup', text: 'Komm in meine Bande!', url: party.link }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(party.link); ok = true; } catch { feld.focus(); feld.select(); try { ok = document.execCommand('copy'); } catch {} }
  $('gLink').textContent = ok ? 'Kopiert!' : 'Link markiert'; clearTimeout(linkT); linkT = setTimeout(() => { $('gLink').textContent = 'Link kopieren'; }, 1800);
});
$('gLinkfeld').addEventListener('focus', e => e.target.select());
klick('gLos', () => { hinweis = ''; if (host()) { if (!party.hindernis) party.launch(); } else if (party.running) { party.enter(); hinweis = 'Alle Figuren sind gerade vergeben.'; setTimeout(() => { if (hinweis) zeichne(); }, 1500); } });

/* ---------- Adresse ---------- */
function adresse() { try { const u = new URL(location.href); if (party.role === 'client') u.searchParams.set('room', party.code); else u.searchParams.delete('room'); if (u.href !== location.href) history.replaceState(null, '', u); } catch {} }

/* ---------- Coup ---------- */
party.on('change', () => { adresse(); zeichne(); });
party.on('start', ({ session }) => { hinweis = ''; Coup.beginne(session.sim, session); });
party.on('stop', () => { if (!Coup.sitzung) { zeichne(); return; } if (Coup.sim.ende) { ergebnisknoepfe(); return; } hinweis = 'Der Gastgeber hat den Coup beendet.'; Coup.beenden('gruppe'); });
party.on('notice', ({ text }) => { if (Coup.sitzung && Coup.imCoup() && !Coup.sim.ende) Coup.melde(text, 1); });
party.on('lost', ({ text, host: war }) => {
  adresse(); if (!Coup.sitzung) { zeichne(); return; }
  if (Coup.sim.ende) { ergebnisknoepfe(); return; }
  if (war) Coup.melde('Verbindung verloren. Die anderen Figuren führt jetzt der Rechner.', 1); else Coup.beenden('gruppe');
});
addEventListener('pagehide', () => party.leave()); addEventListener('pageshow', e => { if (e.persisted) { if (Coup.sitzung) Coup.beenden('gruppe'); else zeichne(); } });

const name = id => party.players.find(p => p.id === id)?.name || namen.get(id) || 'Mitspieler', namen = new Map();
/* Namen merken: Im Ergebnis stehen auch Leute, die den Raum schon verlassen haben */
party.on('change', () => party.players.forEach(p => namen.set(p.id, p.name)));
function vorCoup() { if (!Coup.sitzung) return; raumWahl = null; }
/* Tab gewechselt: Mitten im Coup steht das Bild still, also trennen. In der Lobby nicht, sonst ließe sich der Link nicht verschicken */
function tabWeg() {
  if (!Coup.sitzung || Coup.sim.ende || !party.active) return; const war = host(); party.leave(); adresse();
  party.error = war ? 'Du hast den Tab gewechselt. Damit ist der Raum geschlossen und der Coup vorbei.' : 'Du hast den Tab gewechselt und damit den Raum verlassen. Mit „Beitreten“ kommst du zurück.'; Coup.beenden('gruppe');
}
function zurLobby() { party.quit(); hinweis = ''; Coup.beenden('gruppe'); }
function nochmal() { if (host() && !party.hindernis) party.launch(); }
function verlassen() { party.leave(); party.error = ''; hinweis = ''; adresse(); if (Coup.sitzung) Coup.beenden('titel'); else Coup.zeige('titel'); }
function ergebnisknoepfe() {
  const g = !!Coup.sitzung; $('rNochmal').hidden = g && !host(); $('rPlan').textContent = g ? 'Zur Bande' : 'Neuer Plan'; $('rPlan').classList.toggle('haupt', g && !host()); $('rTitel').textContent = g ? 'Raum verlassen' : 'Zum Titel';
}

/* ---------- Start der Seite ---------- */
async function pruefeVermittler() { vermittler = await Netz.relayRunning(); zeichne(); }
function start() {
  $('gName').value = $('gName2').value = party.me.name = Coup.einst.name || ''; const c = Netz.cleanCode(new URLSearchParams(location.search).get('room'));
  if (c.length === 4) { $('gCode').value = c; Coup.zeige('gruppe'); party.join(c); }
}
Coup.gruppe = { zeichne: () => { zeichne(); $('gruppe').scrollTop = 0; if (!party.active && !party.busy) pruefeVermittler(); }, start, name, vorCoup, tabWeg, zurLobby, nochmal, verlassen, ergebnisknoepfe };
})();
