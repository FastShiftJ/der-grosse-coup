// Nachgeführte Figuren: Netzuhr mit anpassungsfähigem Puffer und überblendete Zwischenwerte.
(() => {
const Coup = globalThis.Coup, { klemme, winkelDiff } = Coup;

/**
 * Schätzt die Zeit der Gegenstelle und läuft ihr mit einem kleinen Rückstand hinterher, damit immer zwei
 * Lagemeldungen zum Überblenden vorliegen. Unregelmäßige Leitungen (HTTP) vergrößern den Rückstand von selbst.
 */
class NetClock {
  constructor() {
    this.t = null;
    this.latest = 0;
    this.since = 0;
    this.gap = 0.1;
    this.delay = 0.2;
  }

  receive(t) {
    if (this.t === null) this.t = t - this.delay;
    else if (this.since > 0) this.gap = Math.max(Math.min(this.since, 1.2), this.gap * 0.985);
    this.latest = Math.max(this.latest, t);
    this.since = 0;
  }

  advance(dt) {
    if (this.t === null) return 0;
    this.since += dt;
    this.delay += (klemme(this.gap * 1.2 + 0.04, 0.14, 0.9) - this.delay) * (1 - Math.exp(-1.5 * dt));
    const err = this.latest + Math.min(this.since, this.gap) - this.delay - this.t;
    this.t = Math.abs(err) > 1.5 ? this.t + err : this.t + dt * (1 + klemme(err * 2, -0.7, 0.7));
    return this.t;
  }
}

/** Zeitreihe von Lagemeldungen { v: [x, z, blick, weitere Zahlen], … }; weitere Felder gelten ab dem Zeitpunkt der Meldung. */
class Track {
  constructor() {
    this.list = [];
  }

  push(t, s) {
    const last = this.list[this.list.length - 1];
    if (last && t <= last.t) return;
    // Nach einer Pause stand die Figur still: Bewegung erst kurz vor der neuen Meldung beginnen
    if (last && t - last.t > 0.45) this.list.push({ ...last, t: t - 0.1 });
    this.list.push({ ...s, t });
    if (this.list.length > 40) this.list.shift();
  }

  clear() {
    this.list.length = 0;
  }

  /** Zustand zum Zeitpunkt t mit überblendeten Zahlen oder null ohne Meldung. */
  at(t) {
    const { list } = this;
    if (!list.length) return null;
    while (list.length > 2 && list[1].t <= t) list.shift();
    const [a, b] = list;
    if (!b || t <= a.t) return a;
    const span = b.t - a.t;
    // Kleine Lücken überbrückt die Fortschreibung; kommt nichts Neues, geht es zurück auf den gemeldeten Platz
    const zuviel = t - b.t, k = zuviel <= 0 ? (t - a.t) / span : 1 + Math.max(0, zuviel < 0.08 ? zuviel : 0.16 - zuviel) / span;
    // Schacht und Versteck versetzen eine Figur: nicht quer durch die Wände gleiten
    if (Math.hypot(b.v[0] - a.v[0], b.v[1] - a.v[1]) > 1.5 + span * 9) return k < 1 ? a : b;
    return { ...(k < 1 ? a : b), v: a.v.map((n, i) => n + (i === 2 ? winkelDiff(b.v[i], n) : b.v[i] - n) * k) };
  }
}

Object.assign(Coup.Netz, { NetClock, Track });
})();
