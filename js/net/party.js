// Gruppe: verbindet den Raum im Netz mit Lobby und Coup. Der Gastgeber verwaltet Teilnehmer, Vorgaben und Start,
// Mitspieler folgen ihm. Die Vorgaben eines Raums gelten nur für diesen und werden nicht gespeichert.
//   Mitspieler → Gastgeber: hi {v,name,figur} · me {name,figur} · in · out · c … (Lage)
//   Gastgeber → Mitspieler: lobby {players,options,running} · start Stand · stop · no Text · u … (Lage)
(() => {
const Coup = globalThis.Coup, K = Coup.Karte, { Emitter, HostRoom, ClientRoom, HostSession, RemoteSession, MARKE } = Coup.Netz;

const SILENT_PEER = 25;          // Sekunden ohne Lebenszeichen, nach denen ein Mitspieler als gegangen gilt
const SILENT_HOST = 20;
const GROESSE = 4;               // Figuren im Team; freie Plätze übernimmt der Rechner
const ERSATZ = ['pixel', 'klick', 'tamtam', 'gecko', 'turbo', 'maske', 'mops', 'abra'];
const VERSION_TEXT = 'Eure Spielversionen unterscheiden sich. Ladet beide die Seite neu und versucht es noch einmal.';

const cleanName = (n) => String(n ?? '').replace(/[\p{C}]/gu, '').trim().slice(0, 16) || 'Spieler';
const kennt = (id) => K.team.some((t) => t.id === id);

/** Figur, ohne die der gewählte Eingang nicht geht. */
const nurFuer = (o) => o && Coup.karteVon(o.ort).eingaenge.find((e) => e.id === o.eingang)?.nur;

/** Das Team eines Coups: erst die Menschen in ihrer Reihenfolge, dann Begleiter. Für Oberlicht und Ankerkette muss Gecko dabei sein. */
function besetzung(players, options) {
  const team = players.map((p) => p.figur), nur = nurFuer(options);
  for (const id of nur ? [nur, ...ERSATZ] : ERSATZ) if (team.length < GROESSE && !team.includes(id)) team.push(id);
  return team;
}

/** Ereignisse: change · start {session} · stop · notice {text} · lost {text, host} */
class Party extends Emitter {
  constructor() {
    super();
    this.me = { name: '', figur: 'pixel' };
    this._reset();
    this.error = '';
    this.lastCode = '';
  }

  _reset() {
    this.role = null;            // null | 'host' | 'client'
    this.busy = null;            // 'host' | 'join' während des Verbindungsaufbaus
    this.room = null;
    this.players = [];           // [{ id, name, figur }], Gastgeber zuerst
    this.options = null;         // { ort, eingang, schicht }
    this.running = false;
    this.session = null;
  }

  get active() { return !!this.role; }
  get code() { return this.room?.code || ''; }
  get id() { return this.room?.id ?? 0; }
  get link() { return `${location.origin}${location.pathname}?room=${this.code}`; }
  get others() { return this.players.filter((p) => p.id !== this.id); }
  get team() { return besetzung(this.players, this.options); }
  /** Warum der Gastgeber gerade nicht starten kann, sonst ''. */
  get hindernis() {
    const nur = nurFuer(this.options);
    return nur && !this.team.includes(nur) ? 'Hier kommt ihr nur hinein, wenn jemand Gecko spielt.' : '';
  }

  // ---------------------------------------------------------------- Verbindung

  async host(options, code = null) {
    const room = await this._connect('host', () => HostRoom.create(code));
    if (!room) return;
    this.options = { ...options };
    this.players = [{ id: 0, name: cleanName(this.me.name), figur: this.me.figur }];
    room.on('close', ({ id }) => this._gone(id));
    room.on('message', ({ id, msg }) => this._fromClient(id, msg));
    this.emit('change');
  }

  async join(code) {
    const room = await this._connect('join', () => ClientRoom.join(code));
    if (!room) return;
    room.on('message', ({ msg }) => this._fromHost(msg));
    room.send(['hi', { v: MARKE, ...this.me }]);
    this.emit('change');
  }

  async _connect(kind, open) {
    this.leave();
    this.error = '';
    this.busy = kind;
    const ticket = this.ticket = {};
    this.emit('change');
    let room = null, error = '';
    try {
      room = await open();
    } catch (err) {
      error = err.message;
    }
    // Zwischendurch abgebrochen: die späte Verbindung gleich wieder schließen
    if (this.ticket !== ticket) { room?.destroy(); return null; }
    this.busy = null;
    if (!room) {
      this.error = error;
      this.emit('change');
      return null;
    }
    this.role = kind === 'host' ? 'host' : 'client';
    this.room = room;
    this.lastCode = room.code;
    room.on('lost', ({ reason }) => this._lost(reason));
    return room;
  }

  /** Raum verlassen oder schließen; bricht auch einen laufenden Verbindungsaufbau ab. */
  leave() {
    this.ticket = null;
    clearTimeout(this.meTimer);
    this.room?.destroy();
    this._reset();
  }

  _lost(reason) {
    const host = this.role === 'host';
    const text = reason === 'hostleft' ? 'Der Gastgeber hat den Raum verlassen.'
      : host ? 'Die Verbindung zum Vermittler ist abgerissen, der Raum ist geschlossen.' : 'Die Verbindung zum Gastgeber ist abgerissen.';
    // Der Gastgeber spielt einen laufenden Coup allein weiter, die übrigen Figuren führt der Rechner
    if (host && this.session) for (const id of [...this.session.peers.keys()]) this.session.remove(id);
    this.leave();
    this.error = text;
    this.emit('lost', { text, host });
  }

  // ---------------------------------------------------------------- Eigene Angaben

  /** Name geändert: kurz warten, damit nicht jeder Buchstabe verschickt wird. Die Figur geht sofort hinaus. */
  updateMe(angaben) {
    Object.assign(this.me, angaben);
    if (!this.active) return;
    clearTimeout(this.meTimer);
    this.meTimer = setTimeout(() => {
      if (this.role === 'client') this.room.send(['me', this.me]);
      else if (this.role === 'host') this._person(0, this.me);
    }, angaben.figur ? 0 : 250);
  }

  setOption(name, value) {
    this.options[name] = value;
    if (name === 'ort') this.options.eingang = Coup.karteVon(value).eingaenge[0].id;
    this._share();
  }

  // ---------------------------------------------------------------- Gastgeber

  _person(id, { name, figur }) {
    const p = this.players.find((q) => q.id === id), vergeben = (f) => this.players.some((q) => q !== p && q.figur === f);
    let wish = cleanName(name);
    // Gleiche Namen unterscheidbar machen
    for (let n = 2; this.players.some((q) => q !== p && q.name === wish); n++) wish = `${cleanName(name).slice(0, 14)} ${n}`;
    // Jede Figur gibt es nur einmal: Wer zuerst wählt, behält sie
    const wahl = kennt(figur) && !vergeben(figur) ? figur : p?.figur || ERSATZ.find((f) => !vergeben(f));
    if (p) Object.assign(p, { name: wish, figur: wahl });
    else {
      this.players.push({ id, name: wish, figur: wahl });
      this.players.sort((a, b) => a.id - b.id);        // sonst hinge die Reihenfolge daran, wessen Anmeldung zuerst eintrifft
    }
    this._share();
  }

  _share() {
    this.room?.broadcast(['lobby', { players: this.players, options: this.options, running: this.running }]);
    this.emit('change');
  }

  _fromClient(id, msg) {
    if (!Array.isArray(msg)) return;
    const [type, data] = msg;
    const known = this.players.some((p) => p.id === id);
    if (type === 'c') this.session?.peers.get(id)?.receive(msg);
    else if (type === 'hi' && !known) {
      if (data?.v !== MARKE) {
        this.room.send(id, ['no', VERSION_TEXT]);
        setTimeout(() => this.room?.kick(id), 600);
        return;
      }
      this._person(id, data);
      this._admit(id, data.figur);
    } else if (!known) return;
    else if (type === 'me' && data) this._person(id, data);
    else if (type === 'in') this._admit(id);
    else if (type === 'out') this._retire(id);
  }

  _gone(id) {
    if (!this.players.some((p) => p.id === id)) return;
    const { name } = this.players.find((p) => p.id === id);
    const spielte = this.session?.peers.has(id) && !this.session.sim.ende;
    this._retire(id);
    this.players = this.players.filter((p) => p.id !== id);
    this._share();
    if (spielte) this.emit('notice', { text: `${name} ist weg. Die Figur führt jetzt der Rechner.` });
  }

  /** Nimmt jemanden in den laufenden Coup auf, sofern noch eine Figur frei ist. */
  _admit(id, wunsch) {
    const s = this.session, p = this.players.find((q) => q.id === id);
    if (!s || !p || !s.add(id, wunsch || p.figur)) return;
    this._sendStart(id);
    this.emit('notice', { text: `${p.name} steigt mit ein.` });
  }

  /** Jemand verlässt den Coup, bleibt aber vielleicht im Raum. */
  _retire(id) {
    if (this.session?.peers.has(id)) this.session.remove(id);
  }

  _sendStart(id) {
    this.room.send(id, ['start', this.session.snapshot(id)]);
  }

  /** Startet einen Coup für alle im Raum. */
  launch() {
    const { room } = this, ids = this.others.map((p) => p.id);
    const sim = new Coup.Sim({ team: this.team, ort: this.options.ort, eingang: this.options.eingang, schicht: this.options.schicht, mehr: true });
    this.running = true;
    this.session = new HostSession(sim, ids, (id, text) => room.sendText(id, text));
    this.emit('start', { session: this.session });
    for (const id of ids) this._sendStart(id);
    this._share();
  }

  // ---------------------------------------------------------------- Mitspieler

  _fromHost(msg) {
    if (!Array.isArray(msg)) return;
    const [type, data] = msg;
    if (type === 'u') this.session?.receive(msg);
    else if (type === 'lobby') {
      const vorher = this.players, spielt = this.session && !this.session.sim.ende;
      Object.assign(this, { players: data.players, options: data.options, running: data.running });
      this.me.figur = data.players.find((p) => p.id === this.id)?.figur || this.me.figur;
      if (spielt) for (const p of vorher) if (!data.players.some((q) => q.id === p.id)) this.emit('notice', { text: `${p.name} ist weg. Die Figur führt jetzt der Rechner.` });
      this.emit('change');
    } else if (type === 'start') {
      const { room } = this;
      this.session = new RemoteSession(data, (m) => room.send(m));
      this.running = true;
      this.emit('start', { session: this.session });
    } else if (type === 'stop') {
      this.running = false;
      this.session = null;
      this.emit('stop');
    } else if (type === 'no') {
      this.leave();
      this.error = String(data);
      this.emit('lost', { text: this.error });
    }
  }

  /** In den laufenden Coup einsteigen. */
  enter() {
    this.room.send(['in']);
  }

  // ---------------------------------------------------------------- Partie

  /** Coup beenden: Beim Gastgeber ist er für alle vorbei, Mitspieler verlassen nur ihn, nicht den Raum. */
  quit() {
    if (!this.session) return;
    this.session = null;
    if (this.role === 'client') { this.room.send(['out']); return; }
    this.running = false;
    this.room?.broadcast(['stop']);
    this._share();
  }

  /** Überwacht während des Coups, ob alle noch antworten. */
  watch() {
    const s = this.session;
    if (!s || s.sim.ende) return;
    if (this.role === 'client') {
      if (s.silence > SILENT_HOST) this._lost('silent');
      else if (s.silence > (s.sim.zeit < 12 ? 6 : 2.5)) this.emit('notice', { text: 'Verbindung zum Gastgeber stockt' });
      return;
    }
    for (const [id, p] of s.peers) {
      if (performance.now() - p.seen < SILENT_PEER * 1000) continue;
      this.room.kick(id);
      this._gone(id);
    }
  }
}

Object.assign(Coup.Netz, { Party, besetzung });
})();
