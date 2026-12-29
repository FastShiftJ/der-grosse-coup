/* Der große Coup – Grundriss als Zeichnung (SVG) */
(() => {
const Coup = globalThis.Coup;
const misch = (f, a) => { const n = parseInt(f.slice(1), 16), m = v => Math.round(v + (255 - v) * a); return `rgb(${m(n >> 16)},${m(n >> 8 & 255)},${m(n & 255)})`; };
const EIN = { haupt: [22, 33.1, 0], rampe: [45.1, 28, -90], kanal: [2, 2, 0], dach: [42, 2, 0], gangway: [8, 31.6, 0], schlauchboot: [7, 1, 180], luke: [18, 9.4, 0], anker: [44.6, 16, -90] }, VON_OBEN = new Set(['kanal', 'dach', 'luke']);
const KURZ = { technik: 'Technik', heiz: 'Heizkeller', direktion: 'Direktion', zentrale: 'Wachzentrale', maschine: 'Maschine', kajuete: 'Kajüte' };
/* o: schicht, eingang, team (ids), raum (id), sim (Stand im Spiel) */
Coup.planSvg = o => {
  const s = [], S = o.sim, K = S ? S.K : Coup.karteVon(o.ort), schiff = K.id === 'schiff';
  if (schiff) s.push(`<path d="M.3 9L1.3 7 2.5 5.2 4.2 2.200H36.800L38.7 4.3 40.6 7 42.2 9.8 43.6 12.8 44.7 16 43.6 19.2 42.2 22.2 40.6 25 38.7 27.7 36.8 29.800H4.200L2.5 26.8 1.3 25 .3 23Z" fill="#c9b48f" stroke="#1c1526" stroke-width=".5" stroke-linejoin="round"/><rect x="9" y="6" width="27" height="20" fill="#1c1526"/>`);
  else s.push(`<rect x="-.5" y="-.5" width="${K.B}" height="${K.H}" fill="#1c1526"/>`);
  for (const r of K.raeume) s.push(`<g class="raum${o.raum === r.id ? ' an' : ''}" data-raum="${r.id}"><rect x="${r.x0 - .5}" y="${r.z0 - .5}" width="${r.x1 - r.x0 + 1}" height="${r.z1 - r.z0 + 1}" fill="${r.deck ? 'transparent' : misch(r.wand, .62)}"/></g>`);
  for (const [x0, z0, x1, z1, w] of K.belaege) if (w === 4) s.push(`<g stroke="#7a4a2b" stroke-width=".16" stroke-dasharray=".5 .25" pointer-events="none">${Array.from({ length: (z1 - z0 + 1) * 2 }, (_, i) => `<path d="M${x0 - .4} ${z0 - .25 + i / 2}H${x1 + .4}"/>`).join('')}</g>`);
  for (const q of K.roboter) if ((q.ab || 0) <= o.schicht && !S) s.push(`<g pointer-events="none"><path d="M${q.weg.map(p => p.join(' ')).join('L')}Z" fill="none" stroke="#ff7a1a" stroke-width=".18" stroke-dasharray=".25 .3"/><circle cx="${q.weg[0][0]}" cy="${q.weg[0][1]}" r=".6" fill="#fff" stroke="#1c1526" stroke-width=".18"/><circle cx="${q.weg[0][0]}" cy="${q.weg[0][1]}" r=".22" fill="#ff7a1a"/></g>`);
  for (const m of K.moebel) s.push(`<rect x="${m.x - .42}" y="${m.z - .42}" width="${m.b - .16}" height="${m.t - .16}" rx=".15" fill="#1c1526" opacity="${m.hoch ? .34 : .17}" pointer-events="none"/>`);
  for (const t of K.tueren) {
    const f = { bogen: '#fff0d2', tuer: '#c98643', schloss: '#d8304f', code: '#2f63b8', tresor: '#ffc93c', aussen: '#ff7a1a' }[t.art];
    s.push(`<rect x="${t.x - .5}" y="${t.z - .5}" width="1" height="1" fill="${f}"/>`);
    if (t.art === 'schloss') s.push(`<path d="M${t.x} ${t.z - .22}v.4" stroke="#fff" stroke-width=".26" stroke-linecap="round"/>`);
    if (t.art === 'code') s.push(`<g fill="#fff">${[-.2, .2].map(a => [-.2, .2].map(b => `<circle cx="${t.x + a}" cy="${t.z + b}" r=".12"/>`).join('')).join('')}</g>`);
  }
  for (const l of K.laser) if ((l.ab || 0) <= o.schicht) s.push(`<path d="M${l.x0 - (l.z0 === l.z1 ? .4 : 0)} ${l.z0 - (l.x0 === l.x1 ? .4 : 0)}L${l.x1 + (l.z0 === l.z1 ? .4 : 0)} ${l.z1 + (l.x0 === l.x1 ? .4 : 0)}" stroke="#ff2e55" stroke-width=".28" ${l.an ? 'stroke-dasharray=".7 .35"' : ''}/>`);
  for (const k of K.kameras) if ((k.ab || 0) <= o.schicht) { const w = k.winkel * Math.PI / 180, p = a => `${k.x + Math.cos(w + a) * 4} ${k.z + Math.sin(w + a) * 4}`; s.push(`<path d="M${k.x} ${k.z}L${p(-.42)}L${p(.42)}Z" fill="#1698a8" opacity=".38" pointer-events="none"/><circle cx="${k.x}" cy="${k.z}" r=".42" fill="#0f4a55"/>`); }
  if (!S) for (const g of K.wachen) if ((g.ab || 0) <= o.schicht) {
    if (!g.sitzt) s.push(`<path d="M${g.weg.map(p => p[0] + ' ' + p[1]).join('L')}Z" fill="none" stroke="#1d4f86" stroke-width=".24" stroke-dasharray=".55 .5" stroke-linejoin="round" pointer-events="none"/>`);
    const [x, z] = g.weg[0]; s.push(`<g pointer-events="none"><circle cx="${x}" cy="${z}" r=".85" fill="#1d4f86" stroke="#fff" stroke-width=".18"/><path d="M${x - .55} ${z + .05}q.55-.75 1.1 0z" fill="#ffc93c"/><path d="M${x - .65} ${z + .12}h1.3" stroke="#fff" stroke-width=".2"/></g>`);
  }
  for (const b of K.beute) if (!S || !S.beute.find(q => q.id === b.id).weg) s.push(`<rect x="${b.x - .3}" y="${b.z - .3}" width=".6" height=".6" transform="rotate(45 ${b.x} ${b.z})" fill="#ffc93c" stroke="#1c1526" stroke-width=".14" pointer-events="none"/>`);
  if (!S?.diamantWeg && schiff) s.push(`<g pointer-events="none" stroke="#1c1526" stroke-width=".2"><ellipse cx="${K.schatz.x}" cy="${K.schatz.z}" rx="1.25" ry=".95" fill="#ffc93c"/><path d="M${K.schatz.x - .3} ${K.schatz.z - .5}h.6"/><circle cx="${K.schatz.x + 1}" cy="${K.schatz.z}" r=".42" fill="#ff9d3c"/></g>`);
  else if (!S?.diamantWeg) s.push(`<path d="M20.6 2.4l.7-.8h1.4l.7.8L22 4.3z" fill="#bfeaff" stroke="#1c1526" stroke-width=".2" stroke-linejoin="round" pointer-events="none"/>`);
  const ding = (x, z, d) => s.push(`<g transform="translate(${x} ${z})" pointer-events="none">${d}</g>`);
  const wo = id => K.dinge.find(d => d.id === id);
  if (!S?.hatSchluessel) ding(schiff ? wo('schluessel').x - .5 : 1.7, schiff ? wo('schluessel').z + .3 : 5.2, '<circle r=".42" fill="none" stroke="#1c1526" stroke-width=".28"/><path d="M.42 0h1.3v.45m-.5-.45v.35" fill="none" stroke="#1c1526" stroke-width=".28"/>');
  if (!S?.hatReplik && schiff) ding(wo('replik').x + .3, wo('replik').z, '<ellipse rx=".85" ry=".62" fill="#ffb8c9" stroke="#1c1526" stroke-width=".18" stroke-dasharray=".3 .15"/><circle cx=".7" r=".26" fill="#ff8fa8" stroke="#1c1526" stroke-width=".14"/>');
  else if (!S?.hatReplik) ding(1.4, 27, '<path d="M-.9 -.3l.5-.55h.8l.5.55L0 1z" fill="#fff" stroke="#1c1526" stroke-width=".2" stroke-dasharray=".3 .15"/>');
  for (const [x, z] of schiff ? [[25, 7.4], [30.4, 7.3]] : [[33.2, 1.2], [40, 4.2]]) if (!S?.kenntCode) ding(x, z, '<rect x="-.7" y="-.5" width="1.4" height="1" fill="#fff" stroke="#1c1526" stroke-width=".14"/><path d="M-.45 0h.9" stroke="#2f63b8" stroke-width=".28" stroke-dasharray=".16 .1"/>');
  if (o.team?.includes('gecko') || o.team?.includes('mops')) for (const v of K.schaechte) s.push(`<g pointer-events="none"><rect x="${v.x - .42}" y="${v.z - .42}" width=".84" height=".84" fill="#7cb518" stroke="#1c1526" stroke-width=".14"/><path d="M${v.x - .25} ${v.z - .15}h.5m-.5 .3h.5" stroke="#1c1526" stroke-width=".12"/></g>`);
  for (const r of K.raeume) { const kurz = KURZ[r.id], y = r.deck ? r.z1 - r.z0 < 4 ? r.z0 + 1.4 : r.id === 'bug' ? 15 : 9.5 : schiff ? r.z1 - .3 : r.z1 - r.z0 < 4 ? (r.z0 + r.z1) / 2 + .3 : r.id === 'tresor' ? r.z1 - .2 : r.id === 'juwel' ? r.z1 - .3 : r.z1 - .55, n = r.name.length * .62, breit = r.x1 - r.x0 + (schiff ? .9 : .7); s.push(`<text class="name" x="${(r.x0 + r.x1) / 2}" y="${y}" font-size="${Math.min(1.12, 1.12 * breit / n)}" text-anchor="middle" stroke="#fff0d2" stroke-width=".28" paint-order="stroke">${kurz || r.name}</text>`); }
  if (!S) for (const e of K.eingaenge) { const [x, z, w] = EIN[e.id], an = o.eingang === e.id, zu = e.nur && !o.team?.includes(e.nur); s.push(`<g class="ein" data-ein="${e.id}" opacity="${zu ? .55 : 1}"><circle cx="${x}" cy="${z}" r="2.4" fill="transparent"/><circle cx="${x}" cy="${z}" r="${an ? 1.65 : 1.2}" fill="${an ? '#ff7a1a' : '#fff'}" stroke="#1c1526" stroke-width=".28"/><path transform="translate(${x} ${z}) rotate(${w}) scale(${an ? 1.25 : 1})" d="${VON_OBEN.has(e.id) ? 'M0-.6V.45M-.45 0L0 .5.45 0' : 'M0 .6V-.45M-.45 0L0-.5.45 0'}" fill="none" stroke="#1c1526" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round"/></g>`); }
  if (S) { S.team.forEach(m => { if (m.zustand !== 'raus') s.push(`<circle cx="${m.x}" cy="${m.z}" r="${m === S.aktiv ? 1 : .75}" fill="${m.farbe}" stroke="${m === S.aktiv ? '#ff7a1a' : '#fff'}" stroke-width=".3"/>`); }); }
  return `<svg class="plan" viewBox="-1.6 -1.6 ${K.B + 3} ${K.H + 3.4}" role="img" aria-label="Grundriss: ${K.name}">${s.join('')}</svg>`;
};
})();
