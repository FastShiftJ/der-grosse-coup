// Sitzung des Gastgebers: rechnet den maßgeblichen Coup, führt die Figuren der Mitspieler nach und verteilt
// Lagemeldungen (etwa 10 je Sekunde) und Ereignisse. Mitspieler melden nur den Weg ihrer eigenen Figur; über Wachen,
// Türen, Beute, Tresor, Alarm und Ergebnis entscheidet allein dieser Rechner.
(() => {
const Coup = globalThis.Coup, { NetClock, Track, MARKE, STUMM, stand, packTritt, packEreignis, unpackWeg } = Coup.Netz;
const hyp = Math.hypot;

const TAKT = 1 / 60;
const SEND = 0.1;                // Sekunden zwischen zwei Lagemeldungen
const URGENT = 0.045;            // schneller, wenn etwas Wichtiges passiert ist
const EILIG = new Set(['entdeckt', 'alarm', 'gefangen', 'befreit', 'raus', 'ende', 'laser', 'schlossauf', 'tresor', 'diamant', 'beute', 'fund', 'versteck', 'schacht', 'decke', 'wechsel', 'puff', 'rutsch', 'wurf', 'pfiff', 'codefeld', 'tresorfeld']);
const PERSOENLICH = new Set(['hinweis', 'codefeld', 'tresorfeld', 'abbruch', 'werkelt', 'folgen', 'wirkungEnde']);
const MAX_ANFRAGEN = 12;         // je Meldung

/** Ein Mitspieler aus Sicht des Gastgebers; führt dessen Figur im Museum. */
class Peer {
  constructor(sitzung, id) {
    this.sitzung = sitzung;
    this.id = id;
    this.clock = new NetClock();
    this.track = new Track();
    this.stand = '';
    this.letzte = null;
    this.gedreht = 0;            // erledigte Drehungen am Tresor, als Quittung für den Vorgriff des Mitspielers
    this.seen = performance.now();
  }

  get figur() {
    return this.sitzung.sim.team.find((m) => m.spieler === this.id);
  }

  receive([, t, nr, sprung, weg, anfragen]) {
    this.seen = performance.now();
    const m = this.figur;
    if (!m || !Number.isFinite(t) || this.sitzung.sim.ende) return;
    this.clock.receive(t);
    const s = unpackWeg(weg);
    // Meldungen von vor einem Figurwechsel oder Ortswechsel gelten nicht mehr
    if (this.stand !== `${m.nr}.${m.sprung}`) { this.stand = `${m.nr}.${m.sprung}`; this.track.clear(); this.letzte = null; }
    if (s && nr === m.nr && sprung === m.sprung) {
      const vor = this.letzte ? this.letzte.v : [m.x, m.z], seit = this.letzte ? Math.max(0, t - this.letzte.t) : 0.5;
      // Durch Wände oder schneller als Turbo geht nicht: zurück an den Platz, den der Gastgeber kennt
      if (hyp(s.v[0] - vor[0], s.v[1] - vor[1]) > 1.6 + seit * 8 || !this.sitzung.sim.begehbar(Math.round(s.v[0]), Math.round(s.v[1]))) m.sprung++;
      else { this.track.push(t, s); this.letzte = { ...s, t }; }
    }
    if (Array.isArray(anfragen)) for (const a of anfragen.slice(0, MAX_ANFRAGEN)) if (Array.isArray(a)) this.sitzung.anfrage(this, a[0], a[1] || {});
  }

  /** Setzt die Figur auf ihren überblendeten Platz. Wird aus der Spiellogik in jedem Schritt gerufen. */
  fuehre(m) {
    if (this.stand !== `${m.nr}.${m.sprung}`) return;
    const s = this.track.at(this.clock.t ?? 0);
    if (!s) return;
    [m.x, m.z, m.blick] = s.v;
    m.schleich = s.schleich;
    m.renn = s.renn;
  }
}

class HostSession {
  /** ids: Nummern der Mitspieler im Raum, in der Reihenfolge des Teams nach dem Gastgeber. send(id, text) verschickt. */
  constructor(sim, ids, send) {
    this.sim = sim;
    this.sendText = send;
    this.peers = new Map();
    this.cache = new Map();
    this.ereignisse = [];
    this.tritte = new Set();
    this.rest = 0;
    this.sinceSend = 0;
    sim.team[0].spieler = 0;
    ids.forEach((id, i) => { sim.team[i + 1].spieler = id; this._peer(id); });
  }

  get host() { return true; }

  _peer(id) {
    const p = new Peer(this, id);
    this.peers.set(id, p);
    this.sim.ferne.set(id, p);
  }

  // ---------------------------------------------------------------- Teilnehmer

  /** Nimmt jemanden in den laufenden Coup auf, am liebsten mit der Wunschfigur. Liefert false, wenn keine Figur frei ist. */
  add(id, wunsch) {
    const { sim } = this;
    if (sim.ende || this.peers.has(id)) return false;
    const frei = sim.team.filter((m) => m.spieler == null && m.zustand !== 'raus');
    const m = frei.find((o) => o.id === wunsch && o.zustand !== 'gefangen') || frei.find((o) => o.zustand !== 'gefangen');
    if (!m || !sim.uebernimm(id, m.nr)) return false;
    this._peer(id);
    return true;
  }

  /** Der Rechner führt die Figur weiter, wenn jemand geht. */
  remove(id) {
    if (!this.peers.delete(id)) return;
    this.sim.ferne.delete(id);
    if (!this.sim.ende) this.sim.gibFrei(id);
  }

  /** Vollständiger Stand für jemanden, der gerade dazukommt. */
  snapshot(id) {
    const { sim } = this;
    return { v: MARKE, o: sim.o, t: sim.zeit, du: this.peers.get(id).figur.nr, stand: stand(sim), tritte: sim.tritte.map((t) => packTritt(sim, t)) };
  }

  // ---------------------------------------------------------------- Anfragen der Mitspieler

  /** Prüft und erledigt eine Anfrage. */
  anfrage(peer, typ, q) {
    const { sim } = this, m = peer.figur;
    if (!m || sim.ende) return;
    // Für Reichweiten zählt der neueste gemeldete Platz, nicht der geglättete
    if (peer.letzte && m.zustand === 'frei' && peer.stand === `${m.nr}.${m.sprung}`) [m.x, m.z, m.blick] = peer.letzte.v;
    const nah = (x, z, d) => hyp(m.x - x, m.z - z) < d;
    switch (typ) {
      case 'aktion': {
        const a = sim.aktionen(m).find((o) => o.key === q.k) || sim.aktionen(m, false).find((o) => o.key === q.k && nah(o.x, o.z, (o.reich || 1.45) + 0.2));
        if (a) sim.handle(a, m); else sim.als(m, () => sim.melde('hinweis', { text: 'Da war jemand schneller.' }));
        return;
      }
      case 'abbruch':
        m.tut = null;
        return;
      case 'heraus':
        if (m.zustand === 'versteckt') sim.verlasseVersteck(m);
        return;
      case 'runter':
        if (m.zustand === 'decke') sim.loslassen(m);
        return;
      case 'kann':
        if (m.zustand !== 'decke') sim.faehigkeit(Number.isFinite(q.x) ? q.x : undefined, Number.isFinite(q.z) ? q.z : undefined, m);
        return;
      case 'pfiff':
        sim.pfeife(m);
        return;
      case 'folgen':
        sim.setzeFolgen(!!q.an, m);
        return;
      case 'figur':
        if (Number.isInteger(q.nr)) sim.uebernimm(peer.id, q.nr);
        return;
      case 'laser': {
        const l = sim.laser[q.i];
        if (l && m.zustand === 'frei' && m.schutz <= 0 && nah(Math.min(Math.max(m.x, l.x0), l.x1), Math.min(Math.max(m.z, l.z0), l.z1), 2)) sim.als(m, () => sim.laserTreffer(m, l));
        return;
      }
      case 'code': {
        const t = sim.tueren.find((o) => o.id === q.id && o.art === 'code');
        if (t && t.zu && nah(t.x, t.z, 3)) sim.als(m, () => sim.codeVersuch(t.id, String(q.s)));
        return;
      }
      case 'ring': {
        const t = sim.tueren.find((o) => o.art === 'tresor');
        peer.gedreht++;
        if (t.zu && nah(t.x, t.z, 3) && [0, 1, 2].includes(q.i) && (q.d === 1 || q.d === -1)) sim.ringDreh(q.i, q.d);
        return;
      }
      case 'walze': {
        const t = sim.tresorTuer;
        if (t.zu && nah(t.x, t.z, 3) && [0, 1, 2].includes(q.i) && Number.isFinite(q.t)) sim.als(m, () => sim.walzeStopp(q.i, Math.min(sim.zeit, Math.max(sim.zeit - 2, q.t))));
        return;
      }
      default:
    }
  }

  // ---------------------------------------------------------------- Ablauf und Verteilung

  /** Schreibt den Coup um dt Sekunden fort. ein: Eingabe des Gastgebers. */
  takt(dt, ein) {
    const { sim } = this;
    this.rest = Math.min(this.rest + dt, TAKT * 7);
    while (this.rest >= TAKT) {
      for (const p of this.peers.values()) p.clock.advance(TAKT);
      sim.schritt(TAKT, ein);
      this.rest -= TAKT;
    }
    // Die Oberfläche leert die Liste nach jedem Bild, darum ist hier jedes Ereignis genau einmal zu sehen
    for (const e of sim.ereignisse) {
      if (STUMM.has(e.typ)) continue;
      const an = PERSOENLICH.has(e.typ) && e.von != null ? sim.team[e.von].spieler : null;
      if (an === 0 || (an === null && PERSOENLICH.has(e.typ) && e.von != null)) continue;
      this.ereignisse.push({ an, item: packEreignis(e) });
      if (EILIG.has(e.typ)) this.sinceSend = Math.max(this.sinceSend, SEND - URGENT);
    }
    this.sinceSend += dt;
    if (this.sinceSend >= SEND) this._verteile();
  }

  _verteile() {
    this.sinceSend = 0;
    const { sim, peers, cache } = this, neu = {}, da = new Set(), tritte = [], ereignisse = this.ereignisse;
    this.ereignisse = [];
    for (const [k, v] of Object.entries(stand(sim))) {
      const s = JSON.stringify(v);
      if (cache.get(k) !== s) { cache.set(k, s); neu[k] = v; }
    }
    for (const t of sim.tritte) { da.add(t.id); if (!this.tritte.has(t.id)) tritte.push(packTritt(sim, t)); }
    const weg = [...this.tritte].filter((id) => !da.has(id));
    this.tritte = da;
    if (!peers.size) return;
    const gleich = JSON.stringify([Math.round(sim.zeit * 1000) / 1000, neu, tritte, weg]).slice(1, -1);
    for (const p of peers.values()) {
      const eigene = ereignisse.filter((e) => e.an === null || e.an === p.id).map((e) => e.item);
      this.sendText(p.id, `["u",${gleich},${JSON.stringify(eigene)},${p.figur ? p.figur.nr : -1},${p.gedreht}]`);
    }
  }
}

Object.assign(Coup.Netz, { HostSession });
})();
