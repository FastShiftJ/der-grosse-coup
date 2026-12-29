// Lädt Spielregeln und Netzschicht in Node und stellt eine künstliche Leitung mit schwankender Laufzeit bereit.
import '../js/karte.js';
import '../js/schiff.js';
import '../js/sim.js';
import '../js/geschichte.js';
import '../js/core/emitter.js';
import '../js/net/relaySocket.js';
import '../js/net/room.js';
import '../js/net/puppet.js';
import '../js/net/codec.js';
import '../js/net/hostSession.js';
import '../js/net/remoteSession.js';
import '../js/net/party.js';

export const { Coup } = globalThis;
export const TAKT = 1 / 60;

let schlecht = 0;
export const pruefe = (ok, text) => { console.log(ok ? '  ok    ' : '  FEHLER', text); if (!ok) { schlecht++; process.exitCode = 1; } };
export const fazit = () => console.log(schlecht ? `${schlecht} Prüfungen fehlgeschlagen` : 'Alle Prüfungen bestanden.');

/** Ein Gastgeber und anzahl Mitspieler. takt(s, eingaben) lässt Zeit vergehen; eingaben: Nummer → {x, z, renn}. */
export class Netz {
  constructor({ team, ort = 'museum', eingang = Coup.karteVon(ort).eingaenge[0].id, schicht = 0, saat = 5, anzahl = 2, von = 0.04, bis = 0.12 }) {
    this.jetzt = 0; this.leitung = []; this.von = von; this.bis = bis; this.bytes = 0; this.gesehen = [[], [], [], []];
    this.sim = new Coup.Sim({ team, ort, eingang, schicht, saat, mehr: true });
    this.gast = new Coup.Netz.HostSession(this.sim, Array.from({ length: anzahl }, (_, i) => i + 1), (id, text) => this.post(id, text));
    this.mit = new Map();
    for (let i = 1; i <= anzahl; i++) this.beitreten(i);
  }
  beitreten(id) {
    const s = new Coup.Netz.RemoteSession(JSON.parse(JSON.stringify(this.gast.snapshot(id))), (m) => this.post(0, JSON.stringify([id, m])));
    this.mit.set(id, s); return s;
  }
  post(an, text) { this.bytes += text.length; const vor = this.leitung.findLast((w) => w.an === an)?.um || 0; this.leitung.push({ an, text, um: Math.max(vor, this.jetzt + this.von + Math.random() * (this.bis - this.von)) }); }
  takt(sek, ein = {}) {
    const still = { x: 0, z: 0, renn: false };
    for (const ende = this.jetzt + sek; this.jetzt < ende;) {
      this.jetzt += TAKT;
      this.gast.takt(TAKT, ein[0] || still);
      this.gesehen[0].push(...this.sim.ereignisse.splice(0));
      for (const [id, s] of this.mit) { s.takt(TAKT, ein[id] || still); this.gesehen[id].push(...s.sim.ereignisse.splice(0)); }
      for (let i; (i = this.leitung.findIndex((w) => w.um <= this.jetzt)) >= 0;) {
        const [{ an, text }] = this.leitung.splice(i, 1), m = JSON.parse(text);
        if (an) this.mit.get(an)?.receive(m); else this.gast.peers.get(m[0])?.receive(m[1]);
      }
    }
  }
  sah(id, typ, f = () => true) { return this.gesehen[id].some((e) => e.typ === typ && f(e)); }
}
