/* Der große Coup – Spielregeln. Läuft ohne Grafik; die Oberfläche liest den Zustand und holt Ereignisse aus sim.ereignisse. */
(() => {
const Coup = globalThis.Coup, { B, H, team: TEAM, schichten: SCHICHTEN } = Coup.Karte;   // Rastermaß, Team und Schichten gelten für alle Orte
const rd = Math.round, hyp = Math.hypot, PI = Math.PI;
const winkelDiff = (a, b) => { let d = (a - b) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
const klemme = (v, a, b) => v < a ? a : v > b ? b : v;
const zufallAus = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const SICHT = { weit: 7, nah: 4.2, breite: 31 * PI / 180 };          // Wachen
const KSICHT = { weit: 7.5, breite: 22 * PI / 180 };                  // Kameras
const TEMPO = { schleich: 1.55, geh: 2.7, renn: 4.5 };
const RADIUS = .27, GITTER_NACH = 25;
const STERNZEIT = [600, 390, 240];                                    // 1, 2, 3 Sterne
const STERNBEUTE = [150000, 450000, 800000];
/* Allein läuft die Zeit am Schloss auf 40 %, dafür drehen die Walzen doppelt so schnell */
const WALZE = { zeichen: 6, tempo: [1.5, 1.9, 2.3], klick: .55 };   // Walzenschloss: Zeichen je Umlauf, Zeichen je Sekunde. Zeichen 0 ist das Schwein
const BLIND = new Set(['schlaf', 'kuschel']);                         // Wachen, die gerade nichts sehen

class Sim {
  constructor(o) {
    this.o = { team: o.team.slice(), eingang: o.eingang, schicht: o.schicht, saat: o.saat ?? (Math.random() * 1e9 | 0) };
    /* Mehrspieler: Jede Figur hat eine Person (m.spieler, 0 = Gastgeber) oder wird vom Rechner geführt (null). ferne: Nummer → Mitspieler am Netz */
    this.mehr = !!o.mehr; if (this.mehr) this.o.mehr = true; this.ferne = new Map(); this.fuer = null; this.schauNr = -1;
    if (o.ort && o.ort !== 'museum') this.o.ort = o.ort; if (o.tag) this.o.tag = o.tag;
    const K = this.K = Coup.karteVon(o.ort); this.schatz = K.schatz; this.stat = {};
    this.regel = SCHICHTEN[o.schicht];
    this.zufall = zufallAus(this.o.saat);
    this.ereignisse = [];
    this.zeit = 0; this.ende = null; this.alarm = null; this.funk = null;
    this.gesichtet = 0; this.spuren = 0; this.wachsam = 0;
    this.hatSchluessel = this.hatReplik = this.kenntCode = this.diamantWeg = this.tauschOk = false;
    this.stromAus = 0; this.pultAus = 0; this.plattenAus = 0; this.gitterZu = false; this.horn = 0;
    const ziffern = [1,2,3,4,5,6,7,8,9].sort(() => this.zufall() - .5);
    this.code = ziffern.slice(0, 4).join('');
    this.fehlversuche = 0; this.sperre = 0;
    this.ringe = [0, 0, 0];
    while (this.ringe.some(r => !r)) { this.ringe = [0, 0, 0]; for (let i = 0; i < 9; i++) this.kopple(i % 3, this.zufall() < .5 ? 1 : -1, false); }
    this.tueren = K.tueren.map(t => ({ ...t, zu: ['schloss', 'code', 'tresor', 'aussen'].includes(t.art), auf: t.art === 'bogen' ? 1 : 0, keil: 0 }));
    this.tuerBei = {}; this.tueren.forEach(t => this.tuerBei[t.z * B + t.x] = t);
    this.beute = K.beute.map(b => ({ ...b, weg: false, entdeckt: false }));
    this.dinge = K.dinge.map(d => ({ ...d, weg: false, t: 0 }));
    this.affen = []; this.tritte = []; this.trittNr = 0;
    this.kameras = K.kameras.filter(k => (k.ab || 0) <= o.schicht).map((k, i) => ({ ...k, basis: k.winkel * PI / 180, blick: k.winkel * PI / 180, schwenkR: k.schwenk * PI / 180, meter: 0, aus: 0, phase: i * 1.7 }));
    this.laser = K.laser.filter(l => (l.ab || 0) <= o.schicht).map(l => ({ ...l, gehackt: 0, blinkt: !!l.an, aktivJetzt: true }));
    this.laserFeld = {};
    this.laser.forEach(l => { for (let z = l.z0; z <= l.z1; z++) for (let x = l.x0; x <= l.x1; x++) (this.laserFeld[z * B + x] ||= []).push(l); });
    const e = K.eingaenge.find(e => e.id === o.eingang);
    this.team = o.team.map((id, i) => ({ ...TEAM.find(t => t.id === id), nr: i, x: e.start[i][0], z: e.start[i][1], blick: 0, zustand: 'frei', schleich: false, renn: false, tempo: 0,
      beute: [], diamant: false, pfad: null, danach: null, tut: null, cd: 0, wirkt: 0, nass: e.nass ? 12 : 0, schritt: 0, schutz: 0, entdeckt: 0, folgeT: 0, spieler: null, folgt: -1, sprung: 0 }));
    this.aktivNr = 0; this.folgen = false;
    this.wachen = K.wachen.filter(w => (w.ab || 0) <= o.schicht).map(w => {
      const g = { ...w, weg: w.weg.map(p => p.slice()), wp: 0, x: w.weg[0][0], z: w.weg[0][1], zustand: 'runde', meter: 0, pfad: null, warte: 0, tempo: 0, schritt: 0, ziel: null, sieht: null, pfiff: 0, blind: 0, suchT: 0, spurId: 0, uhr: this.zufall() * 6, basis: 0, neu: 0 };
      g.basis = g.blick = w.sitzt ? w.blick * PI / 180 : Math.atan2(g.weg[1 % g.weg.length][1] - g.z, g.weg[1 % g.weg.length][0] - g.x);
      if (w.schlaeft) g.zustand = 'schlaf';
      return g;
    });
    this.tresorTuer = this.tueren.find(t => t.art === 'tresor'); this.kasten = K.dinge.find(d => d.id === 'kasten');
    this.walzen = [0, 0, 0]; this.walzPhase = [0, 0, 0];
    if (K.tresor.schloss === 'walzen') this.walzPhase = this.walzPhase.map(() => this.zufall() * WALZE.zeichen);
    this.roboter = K.roboter.filter(q => (q.ab || 0) <= o.schicht).map(q => ({ ...q, x: q.weg[0][0], z: q.weg[0][1], wp: 1, blick: 0, aus: 0, ruf: 0, warte: 0 }));
  }
  get aktiv() { return this.team[this.aktivNr]; }
  /* Figur, der die Kamera folgt: Wer schon draußen ist, schaut den anderen zu */
  get schau() {
    const a = this.aktiv, da = m => m && m.zustand !== 'raus'; if (!this.mehr || da(a)) return a;
    return da(this.team[this.schauNr]) ? this.team[this.schauNr] : this.team.find(m => m.spieler != null && da(m)) || this.team.find(da) || a;
  }
  melde(typ, d) { this.stat[typ] = (this.stat[typ] || 0) + 1; if (d?.rein) this.stat.rein = (this.stat.rein || 0) + 1; this.ereignisse.push(this.fuer == null ? { typ, ...d } : { typ, ...d, von: this.fuer }); }
  /* Führt f im Namen von m aus, damit Hinweise bei der richtigen Person landen */
  als(m, f) { const v = this.fuer; this.fuer = m.nr; try { return f(); } finally { this.fuer = v; } }
  gesteuert(m) { return this.mehr ? m.spieler != null : m === this.aktiv; }
  versetze(m, x, z) { m.x = x; m.z = z; m.sprung++; m.pfad = null; }
  hat(id) { return this.team.some(m => m.id === id && m.zustand !== 'gefangen' && m.zustand !== 'raus'); }

  /* ---------- Raster ---------- */
  undurchsichtig(x, z) {
    if (x < 0 || z < 0 || x >= B || z >= H || this.K.hoch[z][x]) return true;
    const t = this.tuerBei[z * B + x]; return !!t && t.auf < .5;
  }
  /* Entfernung bis zum ersten Sichthindernis */
  strahl(x, z, dx, dz, max, geduckt) {
    let cx = Math.floor(x + .5), cz = Math.floor(z + .5);
    const { nieder } = this.K, sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ix = Math.abs(1 / (dx || 1e-9)), iz = Math.abs(1 / (dz || 1e-9));
    let tx = (dx > 0 ? cx + .5 - x : x - cx + .5) * ix, tz = (dz > 0 ? cz + .5 - z : z - cz + .5) * iz, t = 0;
    for (let i = 0; i < 60; i++) {
      if (tx < tz) { t = tx; tx += ix; cx += sx; } else { t = tz; tz += iz; cz += sz; }
      if (t >= max) return max;
      if (this.undurchsichtig(cx, cz) || (geduckt && nieder[cz] && nieder[cz][cx])) return t;
    }
    return max;
  }
  freieSicht(ax, az, bx, bz, geduckt) { const d = hyp(bx - ax, bz - az); return d < .05 || this.strahl(ax, az, (bx - ax) / d, (bz - az) / d, d, geduckt) >= d - .001; }
  begehbar(x, z, wache) {
    if (x < 0 || z < 0 || x >= B || z >= H || this.K.fest[z][x]) return false;
    const t = this.tuerBei[z * B + x]; if (!t) return true;
    if (t.art === 'aussen' || (t.art === 'tresor' && wache)) return false;
    return wache ? t.keil <= 0 : !t.zu;
  }
  naechstesFeld(x, z, wache) {
    x = klemme(rd(x), 0, B - 1); z = klemme(rd(z), 0, H - 1);
    if (this.begehbar(x, z, wache)) return [x, z];
    let best = null, bd = 9e9;
    for (let r = 1; r < 5 && !best; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++)
      if (this.begehbar(x + dx, z + dz, wache)) { const d = hyp(dx, dz); if (d < bd) { bd = d; best = [x + dx, z + dz]; } }
    return best;
  }
  /* A* mit Glättung. Liefert Wegpunkte oder null */
  weg(ax, az, bx, bz, wache) {
    const s = this.naechstesFeld(ax, az, wache), e = this.naechstesFeld(bx, bz, wache); if (!s || !e) return null;
    const N = B * H, g = new Float32Array(N).fill(1e9), von = new Int16Array(N).fill(-1), zu = new Uint8Array(N), offen = [];
    const S = s[1] * B + s[0], E = e[1] * B + e[0]; g[S] = 0; offen.push([0, S]);
    const innen = this.K.raumBei(s[0], s[1])?.id, vonInnen = (x, z) => { const t = this.tuerBei[z * B + x]; return !!t && t.zu && !!t.frei && t.frei === innen; };   // geht von dieser Seite auf
    const sperrt = (x, z) => !(this.begehbar(x, z, wache) || (!wache && vonInnen(x, z))) || (!wache && (this.laserFeld[z * B + x] || []).some(l => !l.blinkt && this.laserAn(l)));
    while (offen.length) {
      let bi = 0; for (let i = 1; i < offen.length; i++) if (offen[i][0] < offen[bi][0]) bi = i;
      const c = offen[bi][1]; offen[bi] = offen[offen.length - 1]; offen.pop();
      if (c === E) break; if (zu[c]) continue; zu[c] = 1;
      const x = c % B, z = c / B | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue; const nx = x + dx, nz = z + dz;
        if (sperrt(nx, nz)) continue;
        if (dx && dz && (sperrt(x + dx, z) || sperrt(x, z + dz) || this.tuerBei[nz * B + nx] || this.tuerBei[c])) continue;
        const n = nz * B + nx, k = g[c] + (dx && dz ? 1.414 : 1);
        if (k < g[n]) { g[n] = k; von[n] = c; offen.push([k + hyp(nx - e[0], nz - e[1]), n]); }
      }
    }
    if (S !== E && von[E] < 0) return null;
    const p = []; for (let c = E; c !== -1; c = von[c]) p.unshift([c % B, c / B | 0]);
    const aus = []; let i = 0;
    while (i < p.length - 1) { let j = p.length - 1; while (j > i + 1 && !this.freieBahn(p[i], p[j], sperrt)) j--; aus.push(p[j]); i = j; }
    aus.laenge = g[E]; if (!aus.length) aus.push(e);
    return aus;
  }
  freieBahn(a, b, sperrt) {
    const d = hyp(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d * .3, nz = (b[0] - a[0]) / d * .3, n = Math.ceil(d * 4);
    for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (sperrt(rd(x + nx), rd(z + nz)) || sperrt(rd(x - nx), rd(z - nz))) return false; }
    return true;
  }

  /* ---------- Ablauf ---------- */
  schritt(dt, ein) {
    if (this.ende) return;
    this.zeit += dt;
    for (const k of ['stromAus', 'pultAus', 'plattenAus', 'sperre', 'horn']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    this.stepLaser(dt); this.stepTueren(dt); this.stepLaerm(dt);
    for (const m of this.team) this.als(m, () => this.stepMitglied(m, dt, m === this.aktiv ? ein : null));
    for (const g of this.wachen) this.stepWache(g, dt);
    this.stepKameras(dt); this.stepRoboter(dt); this.stepPetze(dt);
    this.tritte = this.tritte.filter(t => (t.t += dt) < 28);
    if (this.alarm) {
      const vorher = this.alarm.rest; this.alarm.rest -= dt; this.alarm.t += dt;
      if (!this.gitterZu && this.alarm.t > GITTER_NACH) { this.gitterZu = true; this.melde('gitter', {}); }
      if (vorher > 10 && this.alarm.rest <= 10) this.melde('hinweis', { text: 'Noch zehn Sekunden!' });
      if (this.alarm.rest <= 0) this.schluss('zeit');
    }
    this.pruefeEnde();
  }
  laserAn(l) { return !(this.stromAus > 0 || this.pultAus > 0 || l.gehackt > 0) && l.aktivJetzt; }
  /* Sekunden, die ein Laser sicher noch aus ist (0 = an) */
  laserPause(l) {
    let p = Math.max(this.stromAus, this.pultAus, l.gehackt);
    if (l.blinkt) { const c = (this.zeit + l.versatz) % (l.an + l.aus); if (c >= l.an) p = Math.max(p, l.an + l.aus - c); }
    return p;
  }
  stepLaser(dt) { for (const l of this.laser) { if (l.gehackt > 0) l.gehackt -= dt; l.aktivJetzt = !l.blinkt || (this.zeit + l.versatz) % (l.an + l.aus) < l.an; } }
  stepTueren(dt) {
    for (const t of this.tueren) {
      if (t.keil > 0) t.keil -= dt; if (t.art === 'bogen' || t.art === 'aussen') continue;
      let jemand = false;
      for (const m of this.team) if (m.zustand === 'frei' || m.zustand === 'decke') {
        const d = hyp(m.x - t.x, m.z - t.z);
        if (t.zu && t.frei && !this.spiegel && d < 1.25 && this.K.raumBei(m.x, m.z)?.id === t.frei) { t.zu = false; this.melde('schlossauf', { x: t.x, z: t.z, text: 'Von innen offen' }); }
        if (!t.zu && d < 1.1 && (m.tempo > .1 || d < .6)) jemand = true;
      }
      if (t.art !== 'tresor' && t.keil <= 0) for (const g of this.wachen) if (hyp(g.x - t.x, g.z - t.z) < 1.15 && (g.tempo > .1 || hyp(g.x - t.x, g.z - t.z) < .6)) jemand = true;
      if (t.art === 'tresor') jemand = !t.zu;
      const vor = t.auf; t.auf = klemme(t.auf + (jemand ? 5 : -2.5) * dt, 0, 1);
      if (vor === 0 && t.auf > 0) this.melde('tuer', { x: t.x, z: t.z });
    }
  }
  stepLaerm(dt) {
    for (const a of this.affen) { a.t += dt; if (a.flug > 0) { a.flug -= dt; continue; } a.takt -= dt; if (a.takt <= 0) { a.takt = 1; this.melde('affe', { x: a.x, z: a.z }); this.geraeusch(a.x, a.z, 10, 'affe', 2); } }
    this.affen = this.affen.filter(a => a.t < 7);
    for (const d of this.dinge) if (d.t > 0) {
      const vor = d.t; d.t -= dt;
      if (d.t < 6 && Math.floor(vor * .8) !== Math.floor(d.t * .8)) { this.melde('laerm', { x: d.x, z: d.z, id: d.id, text: d.ruf }); this.geraeusch(d.x, d.z, 12, 'ding', 2); }
    }
  }
  /* Geräusch: Wände dämpfen. max begrenzt, wie viele Wachen losgehen */
  geraeusch(x, z, r, art, max = 9) {
    this.melde('geraeusch', { x, z, r, art });
    if (this.horn > 0 && art !== 'horn') return;      // Das Nebelhorn übertönt alles
    const hoerer = [];
    for (const g of this.wachen) {
      if (g.zustand === 'jagd' || this.alarm) continue;
      const d = hyp(g.x - x, g.z - z), eff = (this.freieSicht(g.x, g.z, x, z) ? r : r * .72) * (g.zustand === 'schlaf' ? .75 : 1);
      if (d < eff) hoerer.push([d, g]);
    }
    hoerer.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [, g] of hoerer) {
      if (g.zustand === 'neugierig' && g.ziel && hyp(g.ziel[0] - x, g.ziel[1] - z) < 2.5) { n++; g.ziel = [x, z]; continue; }
      if (g.zustand === 'kuschel') continue; if (n >= max) break; n++;
      if (g.zustand === 'schlaf') { this.wecke(g, x, z); continue; }
      this.neugierig(g, x, z, art === 'schritt' || art === 'glas' ? 'Hm? Wer da?' : 'Was ist da los?');
    }
  }
  neugierig(g, x, z, text) {
    if (g.zustand === 'jagd') return;
    if (g.zustand !== 'neugierig') { this.melde('blase', { g: g.id, text, art: 'frage' }); g.warte = .55; }
    g.zustand = 'neugierig'; g.ziel = [x, z]; g.pfad = null; g.festT = 0;
  }

  /* Der Kapitän schreckt hoch, schaut sich um und schläft später wieder ein */
  wecke(g, x, z) { g.zustand = 'runde'; g.wachT = 14; g.basis = Math.atan2(z - g.z, x - g.x); this.melde('blase', { g: g.id, text: 'Hä? Land in Sicht?', art: 'frage' }); }

  /* ---------- Roboter und Papagei ---------- */
  stepRoboter(dt) {
    for (const q of this.roboter) {
      if (q.aus > 0) { q.aus -= dt; continue; }
      if (q.ruf > 0) q.ruf -= dt;
      this.tritte = this.tritte.filter(t => hyp(t.x - q.x, t.z - q.z) > .55);
      const m = q.ruf <= 0 && !this.alarm && this.team.find(m => m.zustand === 'frei' && m.schutz <= 0 && hyp(m.x - q.x, m.z - q.z) < 1.3 && this.freieSicht(q.x, q.z, m.x, m.z));
      if (m) { q.ruf = 7; q.warte = 1.6; q.blick = Math.atan2(m.z - q.z, m.x - q.x); this.melde('robo', { x: q.x, z: q.z, m: m.nr }); this.geraeusch(q.x, q.z, 11, 'ding', 2); }
      if (q.warte > 0) { q.warte -= dt; continue; }
      const p = q.weg[q.wp], dx = p[0] - q.x, dz = p[1] - q.z, d = hyp(dx, dz);
      if (d < .06) { q.wp = (q.wp + 1) % q.weg.length; continue; }
      const w = winkelDiff(Math.atan2(dz, dx), q.blick); q.blick += klemme(w, -2.6 * dt, 2.6 * dt);
      if (Math.abs(w) < .25) { const s = Math.min(d, 1.05 * dt); q.x += dx / d * s; q.z += dz / d * s; }
    }
  }
  /* Papagei Petze: Wer in seinem Raum läuft statt zu schleichen, wird lauthals verraten */
  stepPetze(dt) {
    for (const p of this.dinge) if (p.art === 'petze' && !p.weg) {
      if (p.cd > 0) { p.cd -= dt; continue; } if (this.alarm) continue;
      const hier = this.K.raumBei(p.x, p.z), m = this.team.find(m => m.zustand === 'frei' && m.tempo > .3 && !(m.schleich && !m.renn) && hyp(m.x - p.x, m.z - p.z) < 6 && this.K.raumBei(m.x, m.z) === hier);
      if (m) { p.cd = 7; this.melde('petze', { x: p.x, z: p.z }); this.geraeusch(p.x, p.z, 12, 'ding', 3); }
    }
  }

  /* ---------- Team ---------- */
  sichtbar(m) { return (m.zustand === 'frei' || m.zustand === 'gefangen') && m.schutz <= 0; }
  stepMitglied(m, dt, ein) {
    if (m.cd > 0) m.cd -= dt; if (m.schutz > 0) m.schutz -= dt; m.entdeckt = Math.max(0, m.entdeckt - dt * 3);
    if (m.wirkt > 0) { m.wirkt -= dt; if (m.wirkt <= 0) { if (m.zustand === 'decke') m.zustand = 'frei'; this.melde('wirkungEnde', { m: m.nr }); } }
    if (m.zustand === 'raus' || m.zustand === 'gefangen') { m.tempo = 0; return; }
    if (m.zustand === 'schacht') { m.schachtT -= dt; m.tempo = 0; if (m.schachtT <= 0) { m.zustand = 'frei'; const f = this.naechstesFeld(m.schachtZiel.x, m.schachtZiel.z); this.versetze(m, f[0], f[1]); this.melde('schacht', { x: m.x, z: m.z }); } return; }
    const fern = m.spieler > 0 && this.ferne.get(m.spieler);
    if (fern) this.stepFern(m, dt, fern);
    else { this.steuere(m, dt, ein); if (m.zustand === 'frei' && m.schutz <= 0) { const l = this.imLaser(m); if (l) this.laserTreffer(m, l); } }
    if (this.diamantWeg && m.zustand === 'frei') for (const a of this.ausgaenge()) if (a.offen && hyp(m.x - a.x, m.z - a.z) < .75) { this.raus(m); break; }
  }
  /* Figur eines Mitspielers: Der Weg kommt aus dem Netz, Schritte und Spuren entstehen hier */
  stepFern(m, dt, fern) {
    if (m.tut && (m.tut.t += dt) >= m.tut.dauer) { const { key } = m.tut; m.tut = null; this.fertig(m, key); }
    if (m.zustand !== 'frei') { m.tempo = 0; return; }
    const ax = m.x, az = m.z, rutscht = m.id === 'turbo' && m.wirkt > 0; fern.fuehre(m);
    const weit = hyp(m.x - ax, m.z - az); m.tempo += (Math.min(9, weit / dt) - m.tempo) * .3; if (m.tempo < .05) m.tempo = 0;
    if ((m.schritt += Math.min(weit, .3)) > (m.renn ? 1.15 : .8)) { m.schritt = 0; this.tritt(m, rutscht); }
  }
  /* Eine Aktion ist fertig. Bis dahin kann jemand anderes schneller gewesen sein */
  fertig(m, key) { const a = this.aktionen(m, false).find(a => a.key === key); if (a) a.tu(); else this.melde('hinweis', { text: 'Da war jemand schneller.' }); }
  brichAb(m) { m.tut = null; this.melde('abbruch', {}); }
  loslassen(m) { m.zustand = 'frei'; m.wirkt = 0; }
  /* Bewegung nach Eingabe, Wegpunkten oder als Begleitung */
  steuere(m, dt, ein) {
    let vx = 0, vz = 0; const will = ein && hyp(ein.x, ein.z) > .15;
    if (will) { m.pfad = null; m.danach = null; if (m.tut) this.brichAb(m); const l = Math.max(1, hyp(ein.x, ein.z)); vx = ein.x / l; vz = ein.z / l; }
    if (m.zustand === 'versteckt') { m.tempo = 0; if (will || m.pfad) this.verlasseVersteck(m); if (m.zustand !== 'frei') return; }
    if (m.zustand === 'decke') { m.tempo = 0; if (will && m.wirkt < 6.3) this.loslassen(m); if (m.zustand !== 'frei') return; }
    if (m.tut) {
      m.tempo = 0; m.tut.t += dt;
      if (m.tut.t >= m.tut.dauer) { const { key } = m.tut; m.tut = null; this.fertig(m, key); }
      return;
    }
    const rutscht = m.id === 'turbo' && m.wirkt > 0;
    if (ein) m.renn = !!ein.renn;
    if (!ein && this.mehr) this.stepBot(m, dt); else if (!ein && this.folgen) this.folge(m, dt); else if (!ein && !m.danach && !m.pfad) m.renn = false;
    let v = rutscht ? 7.4 : m.renn ? TEMPO.renn : m.schleich ? TEMPO.schleich : TEMPO.geh; if (m.diamant) v *= .87;
    if (rutscht && !will && !m.pfad) { vx = Math.cos(m.blick); vz = Math.sin(m.blick); }
    if (m.pfad) {
      const p = m.pfad[0], dx = p[0] - m.x, dz = p[1] - m.z, d = hyp(dx, dz);
      if (d < .1) { m.pfad.shift(); if (!m.pfad.length) { m.pfad = null; if (m.danach) { const f = m.danach; m.danach = null; f(); } } }
      else {
        vx = dx / d; vz = dz / d; v = Math.min(v, d / dt);
        // Vor blinkenden Lasern warten
        const hier = this.laserFeld[rd(m.z) * B + rd(m.x)], dort = this.laserFeld[rd(m.z + vz * .7) * B + rd(m.x + vx * .7)];
        if (dort) for (const l of dort) if (!(hier && hier.includes(l)) && this.laserPause(l) < (l.blinkt ? 1.1 : .6)) { vx = vz = 0; if (!l.blinkt) m.pfad = null; }
      }
    }
    const s = hyp(vx, vz);
    if (s > .05) {
      const ax = m.x, az = m.z; this.bewege(m, vx * v * dt, vz * v * dt);
      m.blick += winkelDiff(Math.atan2(vz, vx), m.blick) * Math.min(1, dt * 14);
      const weit = hyp(m.x - ax, m.z - az); m.tempo = weit / dt; m.schritt += weit;
      if (m.pfad && weit < .2 * v * dt) { m.klemmt = (m.klemmt || 0) + dt; if (m.klemmt > .5) { m.pfad = null; m.danach = null; m.klemmt = 0; } } else m.klemmt = 0;
      const sl = m.renn ? 1.15 : .8;
      if (m.schritt > sl) { m.schritt = 0; this.tritt(m, rutscht); }
    } else m.tempo = 0;
  }
  imLaser(m) {
    for (const l of this.laser) if (this.laserAn(l)) {
      const t = klemme(((m.x - l.x0) * (l.x1 - l.x0) + (m.z - l.z0) * (l.z1 - l.z0)) / ((l.x1 - l.x0) ** 2 + (l.z1 - l.z0) ** 2), 0, 1);
      if (hyp(m.x - l.x0 - t * (l.x1 - l.x0), m.z - l.z0 - t * (l.z1 - l.z0)) < .24) return l;
    }
    return null;
  }
  laserTreffer(m, l) {
    m.schutz = 1.2; this.melde('laser', { x: m.x, z: m.z });
    if (this.regel.laserAlarm) this.alarmAn('Laser berührt!', m); else { this.gesichtet++; l.gehackt = 3; this.geraeusch(m.x, m.z, 15, 'glas', 2); this.melde('hinweis', { text: 'Laser berührt. In der ruhigen Schicht kommt nur jemand nachsehen.' }); }
  }
  ausgaenge() { return this.K.eingaenge.map(e => ({ ...e, offen: !(e.gitter && this.gitterZu) && !(e.nur && !this.team.some(m => m.id === e.nur)) })); }
  raus(m) { m.zustand = 'raus'; m.pfad = m.tut = null; this.melde('raus', { m: m.nr, x: m.x, z: m.z }); if (!this.mehr && m === this.aktiv) this.naechster(); }
  passt(x, z) {
    for (const [dx, dz] of [[RADIUS, 0], [-RADIUS, 0], [0, RADIUS], [0, -RADIUS], [.19, .19], [-.19, .19], [.19, -.19], [-.19, -.19]]) if (!this.begehbar(rd(x + dx), rd(z + dz))) return false;
    return true;
  }
  bewege(m, dx, dz) {
    const n = Math.max(1, Math.ceil(hyp(dx, dz) / .15)); dx /= n; dz /= n;
    for (let i = 0; i < n; i++) {
      if (this.passt(m.x + dx, m.z + dz)) { m.x += dx; m.z += dz; continue; }
      let ok = false;
      if (Math.abs(dx) > 1e-5 && this.passt(m.x + dx, m.z)) { m.x += dx; ok = true; } else if (Math.abs(dz) > 1e-5 && this.passt(m.x, m.z + dz)) { m.z += dz; ok = true; }
      // an Türkanten sanft zur Mitte schieben
      if (!ok || Math.abs(dx) < 1e-5 || Math.abs(dz) < 1e-5) {
        const q = .035;
        if (Math.abs(dx) > Math.abs(dz)) { const r = rd(m.z) - m.z; if (this.begehbar(rd(m.x + Math.sign(dx) * .6), rd(m.z)) && Math.abs(r) > .01 && this.passt(m.x, m.z + klemme(r, -q, q))) m.z += klemme(r, -q, q); }
        else { const r = rd(m.x) - m.x; if (this.begehbar(rd(m.x), rd(m.z + Math.sign(dz) * .6)) && Math.abs(r) > .01 && this.passt(m.x + klemme(r, -q, q), m.z)) m.x += klemme(r, -q, q); }
      }
    }
  }
  tritt(m, stumm) {
    const bx = rd(m.x), bz = rd(m.z), bl = this.K.belag[bz]?.[bx] || 0, knarz = bl === 4 && !stumm;
    let r = stumm || (m.schleich && !m.renn) ? 0 : m.renn ? (m.id === 'turbo' ? 2.6 : 7) : 2.5; if (bl === 1) r *= .5; if (m.klein) r *= .7; if (knarz) r = m.renn ? 8.5 : r ? 6 : 3.2;
    this.melde('schritt', { m: m.nr, x: m.x, z: m.z, r, nass: bl === 2, knarz });
    if (r > 1.5) this.geraeusch(m.x, m.z, r, 'schritt', 2);
    this.abdruck(m, bl);
  }
  abdruck(m, bl) {
    if (bl === 2) m.nass = 13; else if (bl === 3) m.nass = 0;
    else if (m.nass > 0) { m.nass--; this.tritte.push({ id: ++this.trittNr, wer: m.nr, x: m.x, z: m.z, w: m.blick, t: 0, links: this.trittNr % 2 }); }
  }
  folge(m, dt) {
    if (m.zustand !== 'frei' || m.danach) return;
    const a = this.mehr ? this.team[m.folgt] : this.aktiv; if (a.zustand !== 'frei') return;
    const reihe = this.team.filter(o => o !== a && o.zustand === 'frei' && (!this.mehr || o.folgt === a.nr)).indexOf(m), ab = 1 + reihe * .8, d = hyp(a.x - m.x, a.z - m.z);
    m.renn = (a.renn && d > 1.6) || !!this.alarm && d > 2; m.schleich = a.schleich;
    if (d < ab && this.freieSicht(a.x, a.z, m.x, m.z)) { m.pfad = null; return; }
    if ((m.folgeT -= dt) > 0) return; m.folgeT = .3;
    const p = this.weg(m.x, m.z, a.x, a.z);
    if (!p || p.laenge > 18 + (this.alarm ? 30 : 0)) { m.pfad = null; if (!m.zuweit) { m.zuweit = true; this.melde('blase', { m: m.nr, text: 'Ich warte hier!', art: 'team' }); } return; }
    m.zuweit = false; m.pfad = p; if (p.length === 1 && d < ab) m.pfad = null;
  }
  /* Mehrspieler: Figur ohne Person. Folgt, wem sie zugeteilt ist, hilft in der Nähe und bringt sich am Ende selbst hinaus */
  stepBot(m, dt) {
    if (m.zustand !== 'frei' || m.danach || m.tut) return;
    const leute = this.team.filter(o => o.spieler != null), frei = leute.some(o => !['raus', 'gefangen'].includes(o.zustand)), a = this.team[m.folgt];
    if (this.alarm && this.alarm.rest > 12) {
      const o = this.team.find(o => o.zustand === 'gefangen' && hyp(o.x - m.x, o.z - m.z) < (frei ? 7 : 99) && !this.wachen.some(g => hyp(g.x - o.x, g.z - o.z) < 3.5));
      if (o) { const h = this.aktionen(m).find(h => h.key === 'frei' + o.nr); if (h) return this.handle(h, m); m.renn = true; if ((m.folgeT -= dt) <= 0) { m.folgeT = .5; m.pfad = this.weg(m.x, m.z, o.x, o.z); } if (m.pfad) return; }
    }
    if (a && a.spieler != null && !['raus', 'gefangen'].includes(a.zustand)) return this.folge(m, dt);
    if (!frei || (this.alarm && (this.diamantWeg || this.alarm.rest < 25)) || (this.diamantWeg && leute.some(o => o.zustand === 'raus'))) return this.heim(m, dt);
    if (!m.pfad) m.renn = false;
  }
  heim(m, dt) {
    m.renn = !!this.alarm; m.schleich = !this.alarm; const h = !this.diamantWeg && this.aktionen(m).find(h => h.key.startsWith('aus')); if (h) return this.handle(h, m);
    if (!this.diamantWeg && !this.alarm) { m.pfad = null; return; }
    if ((m.folgeT -= dt) > 0) return; m.folgeT = .6; let best = null;
    for (const e of this.ausgaenge()) if (e.offen) { const p = this.weg(m.x, m.z, e.x, e.z); if (p && (!best || p.laenge < best.laenge)) best = p; }
    m.pfad = best;
  }
  /* Mehrspieler: Person sp steuert ab jetzt die freie Figur nr */
  uebernimm(sp, nr) {
    const neu = this.team[nr], alt = this.team.find(m => m.spieler === sp); if (!neu || neu.spieler != null || neu.zustand === 'raus' || neu.zustand === 'gefangen') return false;
    if (alt) { Object.assign(alt, { spieler: null, folgt: -1, renn: false, pfad: null, danach: null }); for (const m of this.team) if (m.folgt === alt.nr) m.folgt = nr; }
    Object.assign(neu, { spieler: sp, folgt: -1, pfad: null, danach: null, tut: null, renn: false }); neu.sprung++; if (sp === 0) this.aktivNr = nr;
    this.melde('wechsel', { m: nr }); return true;
  }
  /* Person ist gegangen: Der Rechner führt die Figur weiter und schließt sich der nächsten Person an */
  gibFrei(sp) {
    const m = this.team.find(m => m.spieler === sp); if (!m) return; Object.assign(m, { spieler: null, renn: false, pfad: null, danach: null });
    const a = this.team.filter(o => o.spieler != null && !['raus', 'gefangen'].includes(o.zustand)).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z))[0]; m.folgt = a ? a.nr : -1;
    for (const o of this.team) if (o !== m && o.folgt === m.nr) o.folgt = m.folgt;
  }
  verlasseVersteck(m) { m.zustand = 'frei'; const f = this.naechstesFeld(m.x, m.z), p = m.pfad; this.versetze(m, f[0], f[1]); m.pfad = p; this.melde('versteck', { x: m.x, z: m.z }); }
  wechsle(nr) { if (this.mehr) return this.uebernimm(0, nr); const m = this.team[nr]; if (!m || m.zustand === 'raus' || m.zustand === 'gefangen' || nr === this.aktivNr) return false; this.aktiv.renn = false; this.aktivNr = nr; m.pfad = m.danach ? m.pfad : null; this.melde('wechsel', { m: nr }); return true; }
  naechster() { const n = this.team.length; for (let i = 1; i < n; i++) if (this.wechsle((this.aktivNr + i) % n)) return true; return false; }
  /* Folgt mir gerade jemand? */
  get gefolge() { return this.mehr ? this.team.some(m => m.spieler == null && m.folgt === this.aktivNr && !['raus', 'gefangen'].includes(m.zustand)) : this.folgen; }
  setzeFolgen(an, wer = this.aktiv) {
    if (this.mehr) return this.als(wer, () => { for (const m of this.team) if (m.spieler == null && (an || m.folgt === wer.nr)) { m.zuweit = false; m.folgt = an ? wer.nr : -1; m.pfad = null; if (an && m.zustand === 'versteckt') this.verlasseVersteck(m); } this.melde('folgen', { an }); });
    this.folgen = an; if (an) for (const m of this.team) { m.zuweit = false; if (m !== this.aktiv && m.zustand === 'versteckt') this.verlasseVersteck(m); } else for (const m of this.team) if (m !== this.aktiv && !m.danach) { m.pfad = null; m.renn = false; } this.melde('folgen', { an });
  }
  geheZu(x, z, danach, nah) {
    const m = this.aktiv; if (['raus', 'gefangen', 'schacht'].includes(m.zustand)) return false;
    if (m.zustand === 'versteckt') this.verlasseVersteck(m);
    m.tut = null; const p = this.weg(m.x, m.z, x, z); if (!p) { this.melde('hinweis', { text: 'Da kommt man so nicht hin.' }); return false; }
    m.pfad = p; m.danach = danach || null; if (nah) { m.renn = false; }
    return true;
  }

  /* ---------- Aktionen am Ort ---------- */
  /* Alle Möglichkeiten für ein Mitglied; nur in Reichweite, wenn nah = true */
  aktionen(m, nah = true) {
    const l = [], K = this.K, X = K.text, hier = K.raumBei(m.x, m.z)?.id;
    const dazu = (key, x, z, text, dauer, tu, mehr = {}) => {
      if (nah) { const d = hyp(m.x - x, m.z - z); if (d > (mehr.reich || 1.45)) return; if (!mehr.tuer && hier && K.raumBei(x, z)?.id !== hier) return; mehr.d = d; }
      l.push({ key, x, z, text, dauer, tu, ...mehr });
    };
    if (m.zustand === 'versteckt') return [{ key: 'raus', x: m.x, z: m.z, text: 'Versteck verlassen', dauer: 0, d: 0, tu: () => this.verlasseVersteck(m) }];
    if (m.zustand !== 'frei') return l;
    for (const o of this.team) if (o.zustand === 'gefangen') dazu('frei' + o.nr, o.x, o.z, `${o.name} befreien`, 1.8, () => { o.zustand = 'frei'; o.schutz = 3; this.melde('befreit', { x: o.x, z: o.z, m: o.nr }); }, { vor: 1 });
    for (const t of this.tueren) if (t.zu && t.art !== 'aussen') {
      const T = { tuer: 1, reich: 1.35 }, auf = text => () => { t.zu = false; this.melde('schlossauf', { x: t.x, z: t.z, text }); };
      if (t.art === 'schloss') {
        if (this.hatSchluessel) dazu(t.id, t.x, t.z, 'Aufschließen', .8, auf('Klack!'), T);
        else if (m.id === 'klick') dazu(t.id, t.x, t.z, 'Schloss knacken', 1.8, auf('Knack!'), T);
        else dazu(t.id, t.x, t.z, 'Abgeschlossen', 0, () => this.melde('hinweis', { text: X.schloss }), { ...T, nein: 1 });
      } else if (t.art === 'code') {
        if (m.id === 'pixel') dazu(t.id, t.x, t.z, 'Codeschloss hacken', 2.4, auf('Piep!'), T);
        else dazu(t.id, t.x, t.z, 'Türcode eingeben', 0, () => this.melde('codefeld', { id: t.id }), T);
      } else dazu(t.id, t.x, t.z, 'Tresor öffnen', 0, () => this.melde('tresorfeld', {}), T);
    }
    const max = m.id === 'turbo' ? 5 : m.klein ? 1 : 3, leise = m.id === 'klick' || m.id === 'abra';
    for (const b of this.beute) if (!b.weg) {
      if (m.beute.length >= max) dazu(b.id, b.x, b.z, 'Hände voll', 0, () => this.melde('hinweis', { text: m.klein ? `${m.name} hat die Schnauze voll. Mehr passt nicht hinein.` : `${m.name} trägt schon ${max} Stücke.` }), { nein: 1 });
      else dazu(b.id, b.x, b.z, `${b.name} nehmen`, b.glas ? (leise ? 1 : 2.2) : 1, () => {
        b.weg = true; m.beute.push(b.id); this.melde('beute', { x: b.x, z: b.z, name: b.name, wert: b.wert, id: b.id });
        if (b.glas && !leise) this.geraeusch(b.x, b.z, 4.5, 'glas', 1);
      });
    }
    if (!this.diamantWeg && !this.tresorTuer.zu) dazu('diamant', this.schatz.x, this.schatz.z, this.hatReplik ? X.tausche : X.nimm, 2, () => this.nimmDiamant(m), { reich: 1.5, vor: 1 });
    for (const d of this.dinge) {
      if (d.weg || d.t > 0) continue;
      if ((d.id === 'zettel' || d.id === 'tafel') && this.kenntCode) continue;
      if (d.id === 'pult' && this.pultAus > 0 || d.id === 'kasten' && this.stromAus > 0) continue;
      if (d.art === 'nebelhorn' && this.horn > 0) continue;
      dazu(d.id, d.x, d.z, d.name, d.dauer, () => this.benutze(d), d.reich ? { reich: d.reich, nach: 1 } : {});
    }
    for (const v of K.verstecke) if (!this.team.some(o => o.zustand === 'versteckt' && o.versteck === v.id)) dazu(v.id, v.x, v.z, `Verstecken: ${v.name}`, .25, () => {
      if (this.wachen.some(g => g.zustand === 'jagd' && g.sieht === m)) return this.melde('hinweis', { text: 'Die Wache schaut genau hin. Erst abschütteln!' });
      m.zustand = 'versteckt'; m.versteck = v.id; this.versetze(m, v.x, v.z); this.melde('versteck', { x: v.x, z: v.z, rein: 1 });
    }, { nach: 1, versteck: 1 });
    if (m.id === 'gecko' || m.klein) for (const s of K.schaechte) dazu(s.id, s.x, s.z, 'In den Schacht', .6, () => {
      const z = K.schaechte.find(q => q.id === s.ziel); m.zustand = 'schacht'; m.schachtZiel = z; m.schachtT = m.schachtD = 1 + hyp(z.x - s.x, z.z - s.z) / 6; m.schachtVon = s; this.melde('schacht', { x: s.x, z: s.z });
      if (this.mehr ? this.team.some(o => o.folgt === m.nr) : this.folgen) this.setzeFolgen(false, m);
    }, { nach: 1 });
    if (this.alarm && !this.diamantWeg) for (const a of this.ausgaenge()) if (a.offen) dazu('aus' + a.id, a.x, a.z, X.ohne, .4, () => this.raus(m));
    return l;
  }
  besteAktion(m) { const l = this.aktionen(m); l.sort((a, b) => (a.d + (a.nach ? .5 : 0) - (a.vor ? 1 : 0)) - (b.d + (b.nach ? .5 : 0) - (b.vor ? 1 : 0))); return l[0] || null; }
  handle(a, m = this.aktiv) { if (!a || m.tut || m.zustand === 'schacht') return; m.pfad = null; m.blick = m.zustand === 'versteckt' ? m.blick : Math.atan2(a.z - m.z, a.x - m.x); if (!a.dauer) this.als(m, a.tu); else { m.tut = { key: a.key, text: a.text, t: 0, dauer: a.dauer }; this.melde('werkelt', { x: a.x, z: a.z }); } }
  benutze(d) {
    if (d.id === 'replik') { d.weg = true; this.hatReplik = true; this.melde('fund', { x: d.x, z: d.z, text: this.K.text.replikFund }); }
    if (d.id === 'schluessel') { d.weg = true; this.hatSchluessel = true; this.melde('fund', { x: d.x, z: d.z, text: 'Generalschlüssel! Alle Türen mit Schloss gehen jetzt auf.' }); }
    if (d.id === 'zettel' || d.id === 'tafel') { this.kenntCode = true; this.melde('fund', { x: d.x, z: d.z, text: `Türcode notiert: ${this.code}` }); }
    if (d.id === 'pult') { this.pultAus = 75; this.melde('strom', { x: d.x, z: d.z, text: 'Laser und Kameras schlafen 75 Sekunden.' }); }
    if (d.id === 'kasten') {
      this.stromAus = 25; this.melde('strom', { x: d.x, z: d.z, text: 'Strom weg! 25 Sekunden ohne Laser, Kameras und Alarmplatte.' });
      const g = this.wachen.filter(g => g.zustand === 'runde' && !g.sitzt).sort((a, b) => hyp(a.x - d.x, a.z - d.z) - hyp(b.x - d.x, b.z - d.z))[0];
      if (g && !this.alarm) { this.neugierig(g, d.x, d.z + 1, 'Wer hat das Licht …?'); g.warte = 4; }
    }
    if (d.art === 'nebelhorn') { this.horn = 15; this.melde('horn', { x: d.x, z: d.z, text: d.ruf }); this.geraeusch(d.x, d.z, 30, 'horn', 0); for (const g of this.wachen) if (g.zustand === 'schlaf') this.wecke(g, d.x, d.z); }
    if (d.art === 'petze') { d.weg = true; this.melde('fund', { x: d.x, z: d.z, text: 'Tuch drüber. Petze glaubt, es ist Nacht, und schweigt.' }); }
    if (d.art === 'laerm') { d.t = 9; this.melde('hinweis', { text: `${d.los ? d.los : d.id === 'telefon' ? 'Das Telefon klingelt' : d.id === 'grammo' ? 'Das Grammophon trötet' : 'Der Automat rumpelt'} gleich. Weg hier!` }); }
  }
  nimmDiamant(m) {
    this.diamantWeg = true; m.diamant = true; this.tauschOk = this.hatReplik;
    const s = this.schatz, still = this.hatReplik || this.stromAus > 0 || this.plattenAus > 0;
    this.melde('diamant', { x: s.x, z: s.z, tausch: this.hatReplik });
    if (!still) this.alarmAn('Die Alarmplatte!', m);
  }
  codeVersuch(id, s) {
    if (this.sperre > 0) return 'gesperrt';
    const t = this.tueren.find(t => t.id === id);
    if (s === this.code) { t.zu = false; this.kenntCode = true; this.melde('schlossauf', { x: t.x, z: t.z, text: 'Piep!' }); return 'richtig'; }
    if (++this.fehlversuche % 3 === 0) { this.sperre = 8; this.geraeusch(t.x, t.z, 12, 'ding', 2); this.melde('laerm', { x: t.x, z: t.z, text: 'MÖÖÖP' }); return 'gesperrt'; }
    return 'falsch';
  }
  kopple(i, d, einzeln) { const r = this.ringe, p = (k, v) => r[k] = (r[k] + v + 8) % 8; p(i, d); if (!einzeln) { if (i === 0) p(1, d); if (i === 1) p(2, -d); } }
  ringDreh(i, d) {
    this.kopple(i, d, this.hat('klick'));
    if (this.ringe.every(r => r === 0)) { this.tresorAuf(); return true; }
    return false;
  }
  tresorAuf() { const t = this.tresorTuer; t.zu = false; this.melde('tresor', { x: t.x, z: t.z }); }
  /* Walzenschloss: Stand der Walze i zur Zeit t in Zeichen, 0 = Schwein in der Mitte */
  walzeBei(i, t = this.zeit) { if (this.walzen[i]) return 0; const n = WALZE.zeichen; return (((t * WALZE.tempo[i] * (this.mehr ? 1 : 2) * (this.hat('klick') ? WALZE.klick : 1) + this.walzPhase[i]) % n) + n) % n; }
  /* Hält Walze i an. Ergebnis: 'treffer', 'auf', 'daneben' oder 'laut' */
  walzeStopp(i, t = this.zeit) {
    if (this.walzen[i] || !this.tresorTuer.zu) return 'treffer';
    const p = this.walzeBei(i, t), d = Math.min(p, WALZE.zeichen - p);
    if (d <= .55) { this.walzen[i] = 1; this.melde('walze', { i, gut: 1 }); if (this.walzen.every(Boolean)) { this.tresorAuf(); return 'auf'; } return 'treffer'; }
    this.melde('walze', { i, gut: 0 });
    if (++this.fehlversuche % 3 === 0) { const v = this.tresorTuer; this.geraeusch(v.x, v.z, 10, 'ding', 2); this.melde('laerm', { x: v.x, z: v.z, text: 'DÜDELDÜ', id: 'walze' }); return 'laut'; }
    return 'daneben';
  }

  /* ---------- Fähigkeiten ---------- */
  hackZiel(m) {
    const l = [];
    for (const k of this.kameras) if (k.aus <= 0) l.push({ x: k.x, z: k.z, name: 'Kamera', tu: () => { k.aus = 15; k.meter = 0; } });
    for (const s of this.laser) if (s.gehackt <= 0) { const x = klemme(m.x, s.x0, s.x1), z = klemme(m.z, s.z0, s.z1); l.push({ x, z, name: 'Laser', plus: s.blinkt ? 1 : -1, tu: () => { s.gehackt = 15; } }); }
    for (const q of this.roboter) if (q.aus <= 0) l.push({ x: q.x, z: q.z, name: q.name, plus: -.5, tu: () => { q.aus = 25; } });
    if (!this.diamantWeg && this.plattenAus <= 0) l.push({ x: this.schatz.x, z: this.schatz.z, name: 'Alarmplatte', plus: this.tresorTuer.zu ? 0 : -6, tu: () => { this.plattenAus = 15; } });
    return l.map(o => ({ ...o, d: hyp(o.x - m.x, o.z - m.z) })).filter(o => o.d < 9).sort((a, b) => a.d + (a.plus || 0) - b.d - (b.plus || 0))[0] || null;
  }
  keilZiel(m) { return this.tueren.filter(t => !['bogen', 'aussen', 'tresor'].includes(t.art) && t.keil <= 0).map(t => ({ t, d: hyp(t.x - m.x, t.z - m.z) })).filter(o => o.d < 3.2).sort((a, b) => a.d - b.d)[0]?.t || null; }
  faehigkeit(zx, zz, m = this.aktiv) { return this.als(m, () => this.kannWas(m, zx, zz)); }
  kannWas(m, zx, zz) {
    if (m.zustand === 'decke') { this.loslassen(m); return true; }
    if (m.zustand !== 'frei' || m.tut) return false;
    if (m.cd > 0) { this.melde('hinweis', { text: `${m.kann} braucht noch ${Math.ceil(m.cd)} s.` }); return false; }
    const nein = text => { this.melde('hinweis', { text }); return false; };
    if (m.id === 'pixel') { const z = this.hackZiel(m); if (!z) return nein('Nichts zum Hacken in Reichweite.'); z.tu(); this.melde('hack', { x: m.x, z: m.z, zx: z.x, zz: z.z, text: `${z.name} aus!` }); }
    if (m.id === 'gecko') { if (this.wachen.some(g => g.zustand === 'jagd' && g.sieht === m)) return nein('Zu spät, die Wache schaut genau hin!'); m.zustand = 'decke'; m.pfad = null; m.wirkt = 7; this.melde('decke', { x: m.x, z: m.z }); }
    if (m.id === 'tamtam') {
      let dx = (zx ?? m.x + Math.cos(m.blick) * 6) - m.x, dz = (zz ?? m.z + Math.sin(m.blick) * 6) - m.z, d = hyp(dx, dz) || 1; const w = Math.max(.4, Math.min(d, 9, this.strahl(m.x, m.z, dx / d, dz / d, 9) - .35));
      const f = this.naechstesFeld(m.x + dx / d * w, m.z + dz / d * w, true); if (!f) return false;
      m.blick = Math.atan2(dz, dx); this.affen.push({ x: f[0], z: f[1], vx: m.x, vz: m.z, t: 0, takt: 0, flug: .6 }); this.melde('wurf', { x: m.x, z: m.z });
    }
    if (m.id === 'maske') { m.wirkt = 15; this.melde('puff', { x: m.x, z: m.z, text: 'Uniform!' }); }
    if (m.id === 'klick') { const t = this.keilZiel(m); if (!t) return nein('Keine Tür in der Nähe.'); t.keil = 20; this.melde('keil', { x: t.x, z: t.z, text: 'Verkeilt!' }); }
    if (m.id === 'turbo') { m.wirkt = 2; this.melde('rutsch', { x: m.x, z: m.z, text: 'Wusch!' }); }
    if (m.id === 'mops') {
      const g = this.wachen.filter(g => !this.alarm && !['jagd', 'schlaf', 'kuschel'].includes(g.zustand)).map(g => [hyp(g.x - m.x, g.z - m.z), g]).filter(([d, g]) => d < 6.5 && this.freieSicht(g.x, g.z, m.x, m.z)).sort((a, b) => a[0] - b[0])[0]?.[1];
      if (!g) return nein(this.alarm ? 'Bei Alarm hat niemand Zeit zum Streicheln.' : 'Keine Wache in Sicht, die sich erweichen lässt.');
      Object.assign(g, { zustand: 'kuschel', kuschelT: 7, kuschelZu: m.nr, meter: 0, pfad: null, warte: 0 }); this.melde('wuff', { x: m.x, z: m.z }); this.melde('blase', { g: g.id, text: 'Ooooh, wer bist denn du?', art: 'herz' });
    }
    if (m.id === 'abra') {
      const o = this.team.filter(o => o !== m && o.zustand === 'frei').sort((a, b) => hyp(b.x - m.x, b.z - m.z) - hyp(a.x - m.x, a.z - m.z))[0];
      if (!o || hyp(o.x - m.x, o.z - m.z) < 1.5) return nein('Gerade ist niemand weit genug weg zum Tauschen.');
      const [x, z] = [o.x, o.z]; if (o.tut) this.als(o, () => this.brichAb(o)); o.danach = m.danach = null; this.versetze(o, m.x, m.z); this.versetze(m, x, z); m.schutz = Math.max(m.schutz, .4); o.schutz = Math.max(o.schutz, .4);
      this.melde('puff', { x: m.x, z: m.z, text: 'Simsala …' }); this.melde('puff', { x: o.x, z: o.z, text: '… bim!' }); this.melde('tausch', { m: m.nr, o: o.nr });
    }
    m.cd = m.pause + Math.max(0, m.wirkt); return true;
  }
  pfeife(m = this.aktiv) { if (m.zustand !== 'frei' && m.zustand !== 'versteckt' || (m.pfeifCd || 0) > this.zeit) return; m.pfeifCd = this.zeit + 1.5; this.melde('pfiff', { x: m.x, z: m.z }); this.geraeusch(m.x, m.z, m.id === 'tamtam' ? 12 : 7, 'pfiff', 1); }

  /* ---------- Wachen ---------- */
  /* 0 nichts, 1 blasse Zone, 2 volle Zone */
  sichtAuf(g, m) {
    if (!this.sichtbar(m) || m.zustand === 'gefangen' || BLIND.has(g.zustand)) return 0;
    const dx = m.x - g.x, dz = m.z - g.z, d = hyp(dx, dz); if (d > SICHT.weit) return 0;
    if (d > .7 && Math.abs(winkelDiff(Math.atan2(dz, dx), g.blick)) > SICHT.breite) return 0;
    const duck = m.schleich && !m.renn;
    if (duck && d > SICHT.nah && g.zustand !== 'jagd') return 0;
    if (!this.freieSicht(g.x, g.z, m.x, m.z, duck && d > 1.6)) return 0;
    if (m.id === 'maske' && m.wirkt > 0 && d > 1.7 && !(this.alarm && d < 3)) return 0;
    return d <= SICHT.nah ? 2 : 1;
  }
  stepWache(g, dt) {
    g.uhr += dt; g.tempo = 0; if (g.neu > 0) g.neu -= dt;
    let bester = null, stufe = 0, bd = 9e9;
    for (const m of this.team) { const s = this.sichtAuf(g, m); if (s) { const d = hyp(m.x - g.x, m.z - g.z); if (d < bd) { bd = d; bester = m; stufe = s; } } }
    g.sieht = bester;
    if (bester) {
      let r = (stufe === 2 ? 1.5 + (SICHT.nah - Math.min(bd, SICHT.nah)) * .7 : .62) * this.regel.sehen * (1 + this.wachsam * .12);
      if (!this.gesteuert(bester) && !(this.mehr ? bester.folgt >= 0 : this.folgen)) r *= .6; if (bester.id === 'maske') r *= .6; if (bester.klein) r *= .5; if (this.alarm || g.zustand === 'jagd') r *= 2.5;
      g.meter = Math.min(1, g.meter + r * dt); bester.entdeckt = Math.max(bester.entdeckt, g.meter);
      g.zuletzt = [bester.x, bester.z];
      if (this.alarm) this.funk = { x: bester.x, z: bester.z, t: this.zeit };
      if (g.zustand !== 'jagd') {
        if (g.meter >= 1) { g.zustand = 'jagd'; g.pfad = null; g.pfiff = 0; g.blind = 0; g.schreck = .6; this.gesichtet++; this.wach(1); this.melde('entdeckt', { g: g.id, m: bester.nr, x: g.x, z: g.z }); this.melde('blase', { g: g.id, text: 'HALT!', art: 'ruf' }); }
        else if (g.meter > .4 && g.zustand !== 'neugierig') { this.neugierig(g, bester.x, bester.z, 'Moment mal …'); g.warte = .8; }
        else if (g.zustand === 'neugierig' && g.meter > .4) g.ziel = [bester.x, bester.z];
      }
    } else g.meter = Math.max(0, g.meter - dt * (g.zustand === 'jagd' ? .15 : .3));

    if (this.alarm && BLIND.has(g.zustand)) { g.zustand = 'suche'; g.ziel = null; }
    if (g.zustand === 'jagd' || this.alarm) return this.jage(g, dt, bester, bd);
    if (g.zustand === 'schlaf') return;
    if (g.zustand === 'kuschel') {
      const m = this.team[g.kuschelZu]; g.kuschelT -= dt;
      if (g.kuschelT <= 0 || m.zustand !== 'frei') { g.zustand = 'runde'; g.pfad = null; this.melde('blase', { g: g.id, text: 'So, brav. Weiter geht’s.', art: 'ruhig' }); return; }
      this.dreh(g, Math.atan2(m.z - g.z, m.x - g.x), dt, 6); if (hyp(m.x - g.x, m.z - g.z) > 1) this.laufe(g, m.x, m.z, 2.2, dt); return;
    }
    this.sucheSpuren(g, dt);
    if (g.warte > 0) { g.warte -= dt; if (g.ziel && g.zustand !== 'runde') this.dreh(g, Math.atan2(g.ziel[1] - g.z, g.ziel[0] - g.x), dt, 5); return; }

    if (g.zustand === 'runde') {
      const p = g.weg[g.wp], d = hyp(p[0] - g.x, p[1] - g.z);
      if (g.sitzt) {
        if (d > .15) { this.laufe(g, p[0], p[1], 1.5, dt); return; }
        if (g.schlaeft && (g.wachT = (g.wachT ?? 0) - dt) <= 0 && g.meter < .05) { g.zustand = 'schlaf'; this.melde('blase', { g: g.id, text: 'Chrrr …', art: 'ruhig' }); return; }
        const c = g.uhr % 17; this.dreh(g, c < 13 ? g.basis : g.dreh * PI / 180 + Math.sin((c - 13) * 1.6) * .3, dt, 3.5); return;
      }
      if (g.pauseT > 0) { g.pauseT -= dt; this.dreh(g, g.basis + Math.sin((p[2] - g.pauseT) / p[2] * 2 * PI) * .95, dt, 3); if (g.pauseT <= 0) g.wp = (g.wp + 1) % g.weg.length; return; }
      if (d < .12) { if (p[2]) { g.pauseT = p[2]; g.basis = g.blick; } else g.wp = (g.wp + 1) % g.weg.length; return; }
      if (!this.laufe(g, p[0], p[1], 1.45 + this.wachsam * .06, dt)) { g.festT = (g.festT || 0) + dt; if (g.festT > 2) { g.festT = 0; g.wp = (g.wp + 1) % g.weg.length; } }
      return;
    }
    if (g.zustand === 'neugierig') {
      const d = hyp(g.ziel[0] - g.x, g.ziel[1] - g.z), nah = d < .8;
      if (!nah && this.laufe(g, g.ziel[0], g.ziel[1], 2.1, dt)) { if (g.amZiel) { g.amZiel = false; } else return; }
      // angekommen
      const af = this.affen.find(a => hyp(a.x - g.x, a.z - g.z) < 1.4), la = this.dinge.find(q => q.t > 0 && hyp(q.x - g.x, q.z - g.z) < 2);
      if (af) { this.affen.splice(this.affen.indexOf(af), 1); this.melde('blase', { g: g.id, text: 'Och, ein Äffchen!', art: 'ruhig' }); g.warte = 2; }
      if (la) { la.t = 0; this.melde('blase', { g: g.id, text: 'Ruhe jetzt!', art: 'ruhig' }); }
      if (this.stromAus > 0 && hyp(g.x - this.kasten.x, g.z - this.kasten.z - 1) < 2) { this.stromAus = 0; this.melde('blase', { g: g.id, text: 'So. Licht!', art: 'ruhig' }); this.melde('stromda', {}); }
      this.suche(g, 5); return;
    }
    if (g.zustand === 'spur') {
      const t = this.tritte.find(t => t.id === g.spurId);
      if (!t) { this.suche(g, 6); return; }
      if (hyp(t.x - g.x, t.z - g.z) < .5) {
        const wer = t.wer; this.tritte = this.tritte.filter(q => q !== t);
        const n = this.tritte.find(q => q.wer === wer && q.id > t.id && hyp(q.x - g.x, q.z - g.z) < 4);
        if (n) g.spurId = n.id; else this.suche(g, 6); return;
      }
      if (!this.laufe(g, t.x, t.z, 1.9, dt)) this.suche(g, 4);
      return;
    }
    if (g.zustand === 'suche') {
      g.suchT -= dt;
      if (g.suchT <= 0) { g.zustand = 'runde'; g.pfad = null; this.melde('blase', { g: g.id, text: g.neu > 0 ? 'Weg …' : 'War wohl nichts.', art: 'ruhig' }); return; }
      if (g.schauT > 0) { g.schauT -= dt; this.dreh(g, g.basis + Math.sin((2 - g.schauT) * 3) * 1.15, dt, 3.4); return; }
      if (!g.ziel || hyp(g.ziel[0] - g.x, g.ziel[1] - g.z) < .5 || !this.laufe(g, g.ziel[0], g.ziel[1], 1.7, dt)) {
        g.schauT = 2; g.basis = g.blick; const a = this.zufall() * 2 * PI, r = 1.5 + this.zufall() * 2.5, f = this.naechstesFeld(g.x + Math.cos(a) * r, g.z + Math.sin(a) * r, true);
        g.ziel = f && this.K.raumBei(f[0], f[1]) === this.K.raumBei(g.x, g.z) ? f : null;
      }
    }
  }
  suche(g, t) { g.zustand = 'suche'; g.suchT = t; g.schauT = 2; g.basis = g.blick; g.ziel = null; g.pfad = null; }
  wach(n) { const v = this.wachsam; this.wachsam = Math.min(3, v + n); if (this.wachsam > v) this.melde('wachsam', { n: this.wachsam }); }
  sucheSpuren(g, dt) {
    if ((g.pruefT = (g.pruefT || 0) - dt) > 0 || g.zustand === 'spur' || g.zustand === 'neugierig') return; g.pruefT = .25;
    const im = (x, z, w) => { const dx = x - g.x, dz = z - g.z, d = hyp(dx, dz); return d < w && Math.abs(winkelDiff(Math.atan2(dz, dx), g.blick)) < SICHT.breite; };
    for (const t of this.tritte) if (t.t > .8 && im(t.x, t.z, 4.2) && this.freieSicht(g.x, g.z, t.x, t.z)) { g.zustand = 'spur'; g.spurId = t.id; g.warte = .7; g.ziel = [t.x, t.z]; g.pfad = null; this.spuren++; this.wach(1); this.melde('blase', { g: g.id, text: 'Nasse Spuren?', art: 'frage' }); return; }
    const leer = (o, x, z, text) => { o.entdeckt = true; this.spuren++; this.wach(1); g.neu = 9; this.melde('blase', { g: g.id, text, art: 'frage' }); this.suche(g, 9); g.ziel = [x, z]; g.schauT = .6; };
    for (const b of this.beute) if (b.weg && !b.entdeckt && im(b.x, b.z, 4.2) && this.naheSicht(g, b.x, b.z)) return leer(b, b.x, b.z, 'Da fehlt doch was!');
    const v = this.tresorTuer, [vx, vz] = this.K.tresor.vor; if (!v.zu && !v.entdeckt && im(v.x + (vx - v.x) * .6, v.z + (vz - v.z) * .6, 6) && this.freieSicht(g.x, g.z, vx, vz)) leer(v, vx * 2 - v.x, vz * 2 - v.z, 'Der Tresor ist offen?!');
  }
  naheSicht(g, x, z) { const d = hyp(x - g.x, z - g.z); return d < .1 || this.strahl(g.x, g.z, (x - g.x) / d, (z - g.z) / d, d) > d - .75; }
  jage(g, dt, m, d) {
    if (m) {
      g.blind = 0; g.pfiff += dt; g.ziel = [m.x, m.z]; this.dreh(g, Math.atan2(m.z - g.z, m.x - g.x), dt, 9);
      if (d < .72 && !(g.schreck > 0)) { this.fange(g, m); return; }
      if (!this.alarm && g.pfiff > this.regel.pfeife) this.alarmAn('TRRRIII! Alarm!', m, g);
      g.zustand = 'jagd'; if (g.schreck > 0) { g.schreck -= dt; return; } this.laufe(g, m.x, m.z, this.alarm ? 3.55 : 3.1, dt, true); return;
    }
    g.blind += dt;
    if (this.alarm) {
      const f = this.funk, i = this.wachen.indexOf(g), frisch = f && this.zeit - f.t < 7;
      if (g.zustand === 'jagd' && g.zuletzt && g.blind < 3.5) { if (this.laufe(g, g.zuletzt[0], g.zuletzt[1], 3.4, dt) && hyp(g.zuletzt[0] - g.x, g.zuletzt[1] - g.z) > .5) return; }
      if (g.zustand === 'jagd') { g.zustand = 'suche'; g.ziel = null; }
      if ((g.neuT = (g.neuT || 0) - dt) <= 0 || !g.ziel) {
        g.neuT = 3 + this.zufall() * 2; let x, z;
        if (frisch && i % 2 === 0) { x = f.x + (this.zufall() - .5) * 4; z = f.z + (this.zufall() - .5) * 4; }
        else { const l = this.ausgaenge().filter(e => e.offen), e = l[(i + Math.floor(this.alarm.t / 14)) % l.length]; x = e.x + (this.zufall() - .5) * 5; z = e.z + (this.zufall() - .5) * 5; }   // Ausgänge abklappern
        g.ziel = this.naechstesFeld(x, z, true); g.pfad = null; if (!g.ziel) return;
      }
      if (hyp(g.ziel[0] - g.x, g.ziel[1] - g.z) < .6) this.dreh(g, g.blick + 1, dt, 2.5); else this.laufe(g, g.ziel[0], g.ziel[1], 3.1, dt);
      return;
    }
    if (g.zuletzt && hyp(g.zuletzt[0] - g.x, g.zuletzt[1] - g.z) > .5 && g.blind < 5 && this.laufe(g, g.zuletzt[0], g.zuletzt[1], 3, dt)) return;
    g.meter = .3; g.neu = 12; this.melde('blase', { g: g.id, text: 'Wo ist er hin?', art: 'frage' }); this.suche(g, 10);
  }
  fange(g, m) {
    // Abra schlüpft einmal pro Coup aus dem Netz und taucht beim nächsten Versteck wieder auf
    if (m.id === 'abra' && !m.trick) {
      m.trick = 1; this.als(m, () => { this.melde('puff', { x: m.x, z: m.z, text: 'Simsalabim!' }); if (m.tut) this.brichAb(m); });
      const v = this.K.verstecke.map(v => [hyp(v.x - g.x, v.z - g.z), v]).filter(([d, v]) => d > 6 && !this.wachen.some(w => hyp(w.x - v.x, w.z - v.z) < 4)).sort((a, b) => a[0] - b[0])[0]?.[1] || this.K.eingaenge[0];
      const f = this.naechstesFeld(v.x, v.z); this.versetze(m, f[0], f[1]); m.danach = null; m.schutz = 2.5; g.sieht = null; g.zuletzt = null; g.blind = 9; g.meter = 0; this.melde('blase', { g: g.id, text: 'Das Netz ist leer?!', art: 'frage' }); return;
    }
    m.zustand = 'gefangen'; m.pfad = m.tut = m.danach = null; m.sprung++; m.wirkt = 0; g.sieht = null; g.warte = 1; g.blind = 9; g.meter = 0; if (this.alarm) g.zustand = 'suche';
    this.melde('gefangen', { m: m.nr, x: m.x, z: m.z });
    if (!this.alarm) this.alarmAn('Erwischt!', m, g);
    if (!this.mehr) { if (m === this.aktiv) this.naechster(); return; }
    // Wer im Netz sitzt, macht mit einer freien Figur weiter, sofern es noch eine gibt
    if (m.spieler != null) { const o = this.team.filter(o => o.spieler == null && !['raus', 'gefangen'].includes(o.zustand)).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z))[0]; if (o) this.uebernimm(m.spieler, o.nr); }
  }
  alarmAn(grund, m, g) {
    if (this.alarm) { if (m) this.funk = { x: m.x, z: m.z, t: this.zeit }; return; }
    this.alarm = { rest: this.regel.flucht, ganz: this.regel.flucht, t: 0, grund }; this.funk = m ? { x: m.x, z: m.z, t: this.zeit } : null;
    this.wachsam = 3; this.melde('alarm', { grund, x: g?.x ?? m?.x, z: g?.z ?? m?.z });
  }
  dreh(g, w, dt, v) { const d = winkelDiff(w, g.blick); g.blick += klemme(d, -v * dt, v * dt); }
  /* Läuft zu (x, z); false = kein Weg */
  laufe(g, x, z, v, dt, frei) {
    g.pfadT = (g.pfadT || 0) - dt;
    if (!g.pfad || !g.pfadZ || hyp(g.pfadZ[0] - x, g.pfadZ[1] - z) > .6 || g.pfadT <= 0) {
      g.pfadT = 1.5; g.pfadZ = [x, z]; g.pfad = this.weg(g.x, g.z, x, z, true); if (!g.pfad) return false;
      const f = this.naechstesFeld(x, z, true); if (f && f[0] === rd(x) && f[1] === rd(z)) g.pfad[g.pfad.length - 1] = [x, z];
    }
    while (g.pfad.length && hyp(g.pfad[0][0] - g.x, g.pfad[0][1] - g.z) < .08) g.pfad.shift();
    if (!g.pfad.length) { g.pfad = null; return hyp(x - g.x, z - g.z) < 1; }
    const p = g.pfad[0], dx = p[0] - g.x, dz = p[1] - g.z, d = hyp(dx, dz), w = Math.atan2(dz, dx);
    if (!frei) this.dreh(g, w, dt, 5.5);
    const s = Math.min(d, v * dt * (Math.abs(winkelDiff(w, g.blick)) > 1.2 && !frei ? .25 : 1)), nx = g.x + dx / d * s, nz = g.z + dz / d * s, t = this.tuerBei[rd(nz) * B + rd(nx)];
    if (t && t.keil > 0 && !(rd(g.x) === t.x && rd(g.z) === t.z)) { g.pfad = null; return false; }
    g.x = nx; g.z = nz; g.tempo = s / dt; g.schritt += s; if (g.schritt > .85) { g.schritt = 0; this.melde('gschritt', { x: g.x, z: g.z }); }
    return true;
  }
  stepKameras(dt) {
    for (const k of this.kameras) {
      if (k.aus > 0) k.aus -= dt;
      k.an = k.aus <= 0 && this.stromAus <= 0 && this.pultAus <= 0; if (!k.an) { k.meter = 0; continue; }
      let m = null;
      for (const o of this.team) {
        if (o.zustand !== 'frei' || o.schutz > 0 || (o.id === 'maske' && o.wirkt > 0)) continue;
        const dx = o.x - k.x, dz = o.z - k.z, d = hyp(dx, dz);
        if (d < KSICHT.weit && Math.abs(winkelDiff(Math.atan2(dz, dx), k.blick)) < KSICHT.breite && this.freieSicht(k.x, k.z, o.x, o.z, o.schleich && !o.renn && d > 2)) m = o;
      }
      if (m) {
        k.meter = Math.min(1, k.meter + dt * .95 * this.regel.sehen); m.entdeckt = Math.max(m.entdeckt, k.meter);
        if (this.alarm) this.funk = { x: m.x, z: m.z, t: this.zeit };
        else if (k.meter >= 1) { this.gesichtet++; k.meter = 0; if (this.o.schicht === 0) { this.geraeusch(m.x, m.z, 16, 'ding', 2); k.aus = 4; this.melde('hinweis', { text: 'Kamera! Jemand kommt nachsehen.' }); } else this.alarmAn('Von der Kamera erwischt!', m); }
      } else { k.meter = Math.max(0, k.meter - dt * .5); k.phase += dt; k.blick = k.basis + Math.sin(k.phase / k.takt * 2 * PI) * k.schwenkR; }
    }
  }

  /* ---------- Ende, Sterne, Speichern ---------- */
  wertVon(id) { return this.K.beute.find(b => b.id === id).wert; }
  pruefeEnde() { if (!this.ende && this.team.every(m => m.zustand === 'raus' || m.zustand === 'gefangen')) this.schluss('alle'); }
  schluss(grund) {
    const raus = this.team.filter(m => m.zustand === 'raus'), sieg = raus.some(m => m.diamant);
    const stuecke = raus.flatMap(m => m.beute), wert = stuecke.reduce((s, id) => s + this.wertVon(id), 0);
    const sterne = !sieg ? { zeit: 0, beute: 0, unsichtbar: 0 } : {
      zeit: STERNZEIT.filter(s => this.zeit <= s).length, beute: STERNBEUTE.filter(s => wert >= s).length,
      unsichtbar: this.alarm ? (raus.length === this.team.length ? 1 : 0) : this.gesichtet ? 2 : 3 };
    this.ende = { sieg, grund, zeit: this.zeit, wert, stuecke, raus: raus.length, zurueck: this.team.filter(m => m.zustand !== 'raus').map(m => m.name), alarm: !!this.alarm, gesichtet: this.gesichtet, spuren: this.spuren, tausch: this.tauschOk, stat: { ...this.stat }, sterne, summe: sterne.zeit + sterne.beute + sterne.unsichtbar };
    this.melde('ende', { sieg });
  }
  sichern() {
    if (this.ende) return null;
    return { v: 1, o: this.o, zeit: this.zeit, alarm: this.alarm, gesichtet: this.gesichtet, spuren: this.spuren, wachsam: this.wachsam, hatSchluessel: this.hatSchluessel, hatReplik: this.hatReplik, kenntCode: this.kenntCode, diamantWeg: this.diamantWeg, tauschOk: this.tauschOk,
      stromAus: this.stromAus, pultAus: this.pultAus, gitterZu: this.gitterZu, ringe: this.ringe, zu: this.tueren.map(t => +t.zu), beute: this.beute.map(b => [+b.weg, +b.entdeckt]), dinge: this.dinge.map(d => +d.weg), aktivNr: this.aktivNr, folgen: this.folgen, plattenAus: this.plattenAus, horn: this.horn, walzen: this.walzen, fehlversuche: this.fehlversuche, stat: this.stat,
      team: this.team.map(m => ({ x: m.x, z: m.z, blick: m.blick, zustand: m.zustand === 'schacht' || m.zustand === 'decke' ? 'frei' : m.zustand, versteck: m.versteck, schleich: m.schleich, beute: m.beute, diamant: m.diamant, cd: m.cd, nass: m.nass, trick: m.trick })),
      wachen: this.wachen.map(g => ({ x: g.x, z: g.z, wp: g.wp, blick: g.blick })) };
  }
  static laden(s) {
    const S = new Sim(s.o);
    for (const k of ['zeit', 'alarm', 'gesichtet', 'spuren', 'wachsam', 'hatSchluessel', 'hatReplik', 'kenntCode', 'diamantWeg', 'tauschOk', 'stromAus', 'pultAus', 'gitterZu', 'ringe', 'aktivNr', 'folgen', 'plattenAus', 'horn', 'walzen', 'fehlversuche', 'stat']) if (s[k] !== undefined) S[k] = s[k];   // ältere Stände kennen die letzten noch nicht
    S.tueren.forEach((t, i) => { t.zu = !!s.zu[i]; if (t.art === 'tresor') t.auf = t.zu ? 0 : 1; }); S.beute.forEach((b, i) => { b.weg = !!s.beute[i][0]; b.entdeckt = !!s.beute[i][1]; }); S.dinge.forEach((d, i) => d.weg = !!s.dinge[i]);
    S.team.forEach((m, i) => Object.assign(m, s.team[i], { schutz: 2 })); S.wachen.forEach((g, i) => { const w = s.wachen[i]; if (w) Object.assign(g, w, { basis: g.sitzt ? g.basis : w.blick }); });
    return S;
  }
}
Object.assign(Coup, { Sim, WALZE, SICHT, KSICHT, STERNZEIT, STERNBEUTE, winkelDiff, klemme });
})();
