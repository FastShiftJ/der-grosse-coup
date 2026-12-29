// Sitzung eines Mitspielers: Die eigene Figur läuft sofort auf diesem Gerät. Alles andere – Wachen, Kameras, Türen,
// Beute, Alarm, die übrigen Figuren – kommt vom Gastgeber und wird leicht verzögert flüssig nachgeführt.
(() => {
const Coup = globalThis.Coup, { Sim, winkelDiff, klemme } = Coup;
const { NetClock, Track, ZUSTAND, WACHE, MERKER, PAUSEN, packWeg, unpackWeg, unpackTritt } = Coup.Netz;
const hyp = Math.hypot;

const TAKT = 1 / 60;
const SEND = 0.1;
const URGENT = 0.045;
const NOCHMAL = 0.6;             // Sekunden, nach denen eine unbeantwortete Bitte wiederholt werden darf

/** Abbild des Coups. Rechnet nur die eigene Bewegung; Entscheidungen werden beim Gastgeber angefragt. */
class Spiegel extends Sim {
  constructor(schnappschuss) {
    super(schnappschuss.o);
    this.spiegel = true;
    this.fragen = [];
    this.eilig = false;
    this.gefragt = {};
    this.enden = {};
    this.laserFrei = 0;
    this.drehungen = [];         // eigene, vom Gastgeber noch nicht quittierte Drehungen am Tresor
    this.gedreht = 0;
    this.zeit = schnappschuss.t;
    this.aktivNr = schnappschuss.du;
    for (const m of this.team) { m.spur = new Track(); m.enden = {}; m.weg = null; }
    for (const g of this.wachen) g.spur = new Track();
    this.nimm(schnappschuss.t, schnappschuss.stand, schnappschuss.tritte, [], true);
    this.zeitenSetzen();
    for (const t of this.tueren) if (t.art === 'tresor') t.auf = t.zu ? 0 : 1;
  }

  // ---------------------------------------------------------------- Anfragen an den Gastgeber

  frage(typ, daten) {
    this.fragen.push(daten ? [typ, daten] : [typ]);
    this.eilig = true;
  }

  /** Wie frage(), aber höchstens alle paar Zehntel. Für Bitten, die eine gehaltene Taste auslöst. */
  bitte(typ) {
    if (this.gefragt[typ] > performance.now()) return;
    this.gefragt[typ] = performance.now() + NOCHMAL * 1000;
    this.frage(typ);
  }

  verlasseVersteck() { this.bitte('heraus'); }
  loslassen() { this.bitte('runter'); }
  brichAb(m) { m.tut = null; this.frage('abbruch'); this.melde('abbruch', {}); }
  fertig() {}                     // das Ergebnis der Aktion meldet der Gastgeber
  abdruck() {}                    // nasse Spuren ebenso
  geraeusch(x, z, r, art) { this.melde('geraeusch', { x, z, r, art }); }
  pfeife() { this.frage('pfiff'); }
  setzeFolgen(an) { this.frage('folgen', { an }); }

  handle(a, m = this.aktiv) {
    if (!a || m.tut || m.zustand === 'schacht') return;
    // Hinweise und Eingabefelder brauchen keine Rückfrage
    if (!a.dauer) { a.tu(); return; }
    m.pfad = null;
    if (m.zustand === 'frei') m.blick = Math.atan2(a.z - m.z, a.x - m.x);
    m.tut = { key: a.key, text: a.text, t: 0, dauer: a.dauer };
    this.melde('werkelt', { x: a.x, z: a.z });
    this.frage('aktion', { k: a.key });
  }

  faehigkeit(x, z) {
    const m = this.aktiv;
    if (m.zustand === 'decke') { this.loslassen(); return true; }
    if (m.zustand !== 'frei' || m.tut) return false;
    this.frage('kann', x === undefined ? {} : { x, z });
    return true;
  }

  wechsle(nr) {
    const m = this.team[nr];
    if (!m || m.spieler != null || m.zustand === 'raus' || m.zustand === 'gefangen') return false;
    this.frage('figur', { nr });
    return true;
  }

  /** Antwortet sofort mit dem erwarteten Ergebnis; die Tür öffnet der Gastgeber. */
  codeVersuch(id, s) {
    if (this.sperre > 0) return 'gesperrt';
    this.frage('code', { id, s });
    return s === this.code ? 'richtig' : (this.fehlversuche + 1) % 3 === 0 ? 'gesperrt' : 'falsch';
  }

  /** Ob die Walze sitzt, sieht man sofort. Der Gastgeber prüft mit dem Zeitpunkt des Tippens nach. */
  walzeStopp(i, t = this.zeit) {
    if (this.walzen[i] || !this.tresorTuer.zu) return 'treffer';
    this.frage('walze', { i, t });
    const p = this.walzeBei(i, t), n = Coup.WALZE.zeichen;
    if (Math.min(p, n - p) > 0.55) return (this.fehlversuche + 1) % 3 === 0 ? 'laut' : 'daneben';
    this.walzen[i] = 1;
    return this.walzen.every(Boolean) ? 'auf' : 'treffer';
  }

  ringDreh(i, d) {
    this.kopple(i, d, this.hat('klick'));
    this.drehungen.push([++this.gedreht, i, d]);
    this.frage('ring', { i, d });
    return this.ringe.every((r) => r === 0);
  }

  // ---------------------------------------------------------------- Stand vom Gastgeber

  /** Übernimmt geänderte Blöcke, siehe codec.js. */
  nimm(t, bloecke, tritte, weg, anfang) {
    const keys = Object.keys(bloecke);
    // Erst die Wege, dann die Zustände: Ein Ortswechsel braucht den neuen Platz
    for (const k of keys) {
      const v = bloecke[k], o = k[0] === 'f' && this.team[k.slice(1)];
      const s = o && unpackWeg(v);
      if (!s) continue;
      o.weg = s;
      o.spur.push(t, s);
      if (anfang) { [o.x, o.z, o.blick] = s.v; Object.assign(o, { schleich: s.schleich, renn: s.renn }); }
    }
    for (const k of keys) {
      const v = bloecke[k], i = k.slice(1);
      switch (k[0]) {
        case 'm': this._mitglied(this.team[i], v); break;
        case 'e': this.team[i].entdeckt = v / 20; break;
        case 'g': {
          const s = { v: [v[0] / 100, v[1] / 100, v[2] / 100, v[3] / 50, v[4] / 10], zustand: WACHE[v[5]] }, g = this.wachen[i];
          g.spur.push(t, s);
          if (anfang) { [g.x, g.z, g.blick, g.meter, g.tempo] = s.v; g.zustand = s.zustand; }
          break;
        }
        case 'k': Object.assign(this.kameras[i], { soll: v[0] / 100, meter: v[1] / 20, ende: v[2] }); if (anfang) this.kameras[i].blick = v[0] / 100; break;
        case 't': this.tueren[i].zu = !!v[0]; this.tueren[i].ende = v[1]; break;
        case 'l': this.laser[i].ende = v; break;
        case 'b': this.beute.forEach((b, n) => { b.weg = v[n] === '1'; }); break;
        case 'd': this.dinge.forEach((d, n) => { d.weg = !!v[n][0]; d.ende = v[n][1]; d.cdEnde = v[n][2]; }); break;
        case 'r': this.ringHost = v; this.ringe = v.slice(); break;
        case 'w': this.walzen = v.slice(); break;
        case 'q': { const q = this.roboter[i]; Object.assign(q, { soll: [v[0] / 100, v[1] / 100, v[2] / 100], enden: v.slice(3) }); if (anfang) [q.x, q.z, q.blick] = q.soll; break; }
        case 's': PAUSEN.forEach((p, n) => { this.enden[p] = v[n]; }); break;
        case 'z': MERKER.forEach((p, n) => { this[p] = !!v[n]; }); [this.wachsam, this.gesichtet, this.fehlversuche] = v.slice(MERKER.length); break;
        case 'A': this.alarm = v ? { rest: v[0] - this.zeit, ganz: v[1], t: this.zeit - v[2], grund: v[3], ende: v[0], seit: v[2] } : null; break;
        case 'a': this.affen = v.map(([x, z, vx, vz, seit]) => ({ x: x / 100, z: z / 100, vx: vx / 100, vz: vz / 100, seit, t: 0, flug: 0 })); break;
        case 'x': this.ende = v || null; break;
        default:
      }
    }
    for (const p of tritte) this.tritte.push(unpackTritt(p));
    if (weg.length) this.tritte = this.tritte.filter((q) => !weg.includes(q.id));
  }

  /** Stand des Gastgebers plus die eigenen Drehungen, die er noch nicht kennt. So springt beim Drehen nichts zurück. */
  ringeAbgleichen(quittung) {
    this.drehungen = this.drehungen.filter(([n]) => n > quittung);
    this.ringe = this.ringHost.slice();
    for (const [, i, d] of this.drehungen) this.kopple(i, d, this.hat('klick'));
  }

  _mitglied(m, [spieler, zustand, sprung, versteck, diamant, beute, cd, wirkt, schutz, folgt, tut, schacht]) {
    const eigen = m === this.aktiv;
    Object.assign(m, { spieler, zustand: ZUSTAND[zustand], versteck: versteck || undefined, diamant: !!diamant, beute, folgt, enden: { cd, wirkt, schutz, tut: tut ? tut[2] : 0, schacht: schacht ? schacht[2] : 0 } });
    if (schacht) Object.assign(m, { schachtVon: this.K.schaechte.find((s) => s.id === schacht[0]), schachtZiel: this.K.schaechte.find((s) => s.id === schacht[1]), schachtD: schacht[3] });
    if (!eigen) m.tut = tut ? { text: tut[0], dauer: tut[1], t: 0 } : null;
    else if (m.zustand !== 'frei') m.tut = null;
    if (sprung === m.sprung) return;
    m.sprung = sprung;
    if (eigen) this._ansPlatz(m); else m.spur.list.splice(0, m.spur.list.length - 1);
  }

  /** Eigene Figur auf den Platz setzen, den der Gastgeber vorgibt. */
  _ansPlatz(m) {
    if (m.weg) [m.x, m.z, m.blick] = m.weg.v;
    Object.assign(m, { pfad: null, danach: null, tut: null });
  }

  /** Der Gastgeber hat mir eine andere Figur zugeteilt. */
  setzeFigur(nr) {
    if (nr < 0 || nr === this.aktivNr || !this.team[nr]) return;
    Object.assign(this.aktiv, { pfad: null, danach: null, tut: null });
    this.aktivNr = nr;
    this._ansPlatz(this.aktiv);
    this.aktiv.renn = false;
  }

  // ---------------------------------------------------------------- Ablauf

  /** Rechnet laufende Zeiten aus ihren Endzeitpunkten. */
  zeitenSetzen() {
    const rest = (e) => (e ? Math.max(0, e - this.zeit) : 0);
    for (const p of PAUSEN) this[p] = rest(this.enden[p]);
    for (const m of this.team) {
      m.cd = rest(m.enden.cd); m.wirkt = rest(m.enden.wirkt); m.schutz = rest(m.enden.schutz); m.schachtT = rest(m.enden.schacht);
      if (m !== this.aktiv && m.tut) m.tut.t = m.tut.dauer - rest(m.enden.tut);
    }
    for (const l of this.laser) l.gehackt = rest(l.ende);
    for (const t of this.tueren) t.keil = rest(t.ende);
    for (const d of this.dinge) { d.t = rest(d.ende); d.cd = rest(d.cdEnde); }
    for (const q of this.roboter) if (q.enden) [q.aus, q.ruf, q.warte] = q.enden.map(rest);
    for (const k of this.kameras) { k.aus = rest(k.ende); k.an = !k.aus && !this.stromAus && !this.pultAus; }
    for (const a of this.affen) { a.t = this.zeit - a.seit; a.flug = Math.max(0, 0.6 - a.t); }
    for (const t of this.tritte) t.t = Math.max(0, this.zeit - t.seit);
    if (this.tritte.length) this.tritte = this.tritte.filter((t) => t.t < 28);
    if (this.alarm) { this.alarm.rest = this.alarm.ende - this.zeit; this.alarm.t = this.zeit - this.alarm.seit; }
  }

  /** Führt alles Fremde bis zur Netzzeit t nach. */
  nachfuehren(t, dt) {
    this.zeit = Math.max(this.zeit, t);
    this.zeitenSetzen();
    this.stepLaser(0);
    for (const m of this.team) {
      if (m === this.aktiv) continue;
      const s = m.spur.at(this.zeit), ax = m.x, az = m.z;
      if (s) { [m.x, m.z, m.blick] = s.v; m.schleich = s.schleich; m.renn = s.renn; }
      const tempo = Math.min(9, hyp(m.x - ax, m.z - az) / Math.max(dt, 1e-3));
      m.tempo += (tempo - m.tempo) * Math.min(1, dt * 14);
      if (m.tempo < 0.05) m.tempo = 0;
    }
    for (const g of this.wachen) {
      const s = g.spur.at(this.zeit), ax = g.x, az = g.z;
      if (!s) continue;
      [g.x, g.z, g.blick, g.meter, g.tempo] = s.v;
      g.zustand = s.zustand;
      if ((g.schritt += Math.min(1, hyp(g.x - ax, g.z - az))) > 0.85) { g.schritt = 0; this.melde('gschritt', { x: g.x, z: g.z }); }
    }
    for (const k of this.kameras) k.blick += winkelDiff(k.soll ?? k.blick, k.blick) * klemme(dt * 9, 0, 1);
    for (const q of this.roboter) if (q.soll) { const k = klemme(dt * 7, 0, 1); q.x += (q.soll[0] - q.x) * k; q.z += (q.soll[1] - q.z) * k; q.blick += winkelDiff(q.soll[2], q.blick) * k; }
    this.stepTueren(dt);
  }

  /** Ein Schritt der eigenen Figur. */
  schritt(dt, ein) {
    const m = this.aktiv;
    if (this.ende) return;
    if (m.zustand === 'raus' || m.zustand === 'gefangen' || m.zustand === 'schacht') { m.tempo = 0; return; }
    this.als(m, () => {
      this.steuere(m, dt, ein);
      // Ob ich im Strahl stehe, entscheidet, was ich hier sehe. Die Folgen bestimmt der Gastgeber
      if (m.zustand !== 'frei' || m.schutz > 0 || this.laserFrei > this.zeit) return;
      const l = this.imLaser(m);
      if (l) { this.laserFrei = this.zeit + 1.2; this.frage('laser', { i: this.laser.indexOf(l) }); }
    });
  }
}

class RemoteSession {
  /** send(msg) verschickt eine Nachricht an den Gastgeber. */
  constructor(schnappschuss, send) {
    this.sim = new Spiegel(schnappschuss);
    this.send = send;
    this.clock = new NetClock();
    this.clock.receive(schnappschuss.t);
    this.queue = [];
    this.zeit = 0;
    this.rest = 0;
    this.sinceSend = 0;
    this.heard = performance.now();
  }

  get host() { return false; }

  /** Sekunden seit der letzten Nachricht des Gastgebers. */
  get silence() {
    return (performance.now() - this.heard) / 1000;
  }

  receive([, t, bloecke, tritte, weg, ereignisse, du, gedreht]) {
    const { sim } = this;
    this.heard = performance.now();
    this.clock.receive(t);
    // Die Zuteilung zuerst: Die Zustände danach gelten schon für die neue Figur
    for (const k of Object.keys(bloecke)) if (k[0] === 'f' && sim.team[k.slice(1)]) sim.team[k.slice(1)].weg = unpackWeg(bloecke[k]);
    sim.setzeFigur(du);
    sim.nimm(t, bloecke, tritte, weg, false);
    sim.ringeAbgleichen(gedreht);
    for (const [typ, d] of ereignisse) {
      const e = { ...d, typ }, meins = e.von === du;
      if (meins && (typ === 'abbruch' || typ === 'werkelt' || (typ === 'geraeusch' && e.art === 'schritt'))) continue;     // hier schon erlebt
      if (meins && typ !== 'ende') sim.ereignisse.push(e); else this.queue.push({ t, e });
    }
  }

  /** Schreibt die Anzeige um dt Sekunden fort. ein: Eingabe dieses Spielers. */
  takt(dt, ein) {
    const { sim } = this;
    this.clock.advance(dt);
    sim.nachfuehren(this.clock.t, dt);
    this.rest = Math.min(this.rest + dt, TAKT * 7);
    while (this.rest >= TAKT) { sim.schritt(TAKT, ein); this.rest -= TAKT; }
    while (this.queue.length && this.queue[0].t <= sim.zeit) sim.ereignisse.push(this.queue.shift().e);
    this.zeit += dt;
    this.sinceSend += dt;
    if (this.sinceSend >= SEND || (sim.eilig && this.sinceSend >= URGENT)) this._melde();
  }

  /** Weg der eigenen Figur und Anfragen an den Gastgeber. */
  _melde() {
    this.sinceSend = 0;
    const { sim } = this, m = sim.aktiv;
    sim.eilig = false;
    this.send(['c', Math.round(this.zeit * 1000) / 1000, m.nr, m.sprung, packWeg(m), sim.fragen.splice(0)]);
  }
}

Object.assign(Coup.Netz, { RemoteSession, Spiegel });
})();
