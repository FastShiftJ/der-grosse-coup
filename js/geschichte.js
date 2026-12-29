/* Der große Coup – Geschichte, Erfolge und Tagesaufgabe (Daten und Regeln, ohne Anzeige) */
(() => {
const Coup = globalThis.Coup;

/* Nebenrollen, die nur in der Geschichte auftreten */
Coup.Nebenrollen = [
  { id: 'raffke', name: 'Konsul Raffke', farbe: '#5b2a6e', haut: '#f3b79a', haar: '#1c1526', zivil: 1 },
  { id: 'valpurna', name: 'Oma Valpurna', farbe: '#19b5a5', haut: '#e8b48c', haar: '#f4f0e6', zivil: 1 },
];

/* Szenen aus Bildern: wer spricht, was er sagt. bild: Requisite statt Figur, farbe: Hintergrund */
Coup.Szenen = {
  museum: { titel: 'Kapitel 1: Der Mondbrocken', wann: 'Vor dem ersten Coup', bilder: [
    { wer: 'valpurna', farbe: '#ffc93c', text: 'Kinder, der Zirkus ist pleite! Konsul Raffke hat beim Kartenspiel alles gewonnen. Mit fünf Assen.' },
    { wer: 'raffke', farbe: '#d8304f', text: 'Alles ganz legal! Der Mondbrocken steht jetzt im Museum. Mit Schildchen. Mit MEINEM Schildchen.' },
    { wer: 'klick', farbe: '#1e7780', text: 'Ein Museum, fünf Wachen, ein Tresor. Ich habe schon Brotdosen geknackt, die schwerer waren.' },
    { wer: 'tamtam', farbe: '#ff7a1a', text: 'Keine Waffen, kein Ärger, ein Affe mit Becken. Wir sind Profis!' },
  ] },
  nachMuseum: { titel: 'Zwischenspiel: Süße Beute', wann: 'Nach dem ersten Coup im Museum', nach: 'museum', bilder: [
    { bild: 'dia', farbe: '#1e7780', text: 'Der Mondbrocken! Größer als ein Medizinball, schwerer als ein schlechtes Gewissen. Nur klebt er ein bisschen.' },
    { wer: 'pixel', farbe: '#19b5a5', text: 'Leute? Laut Analyse sind das 100 Prozent Kandiszucker.' },
    { wer: 'mops', farbe: '#ffc93c', text: 'Schmatz. (Bonbon, der Museumsmops, hat schon ein Achtel gefressen und bleibt jetzt bei euch.)' },
    { wer: 'raffke', farbe: '#d8304f', text: 'Haha! Das echte Geld steckt längst in Rosalinde. Und Rosalinde fährt mit mir aufs Meer!' },
  ], neu: 'Bonbon ist jetzt im Team' },
  schiff: { titel: 'Kapitel 2: Schwein gehabt', wann: 'Vor dem ersten Coup auf dem Schiff', bilder: [
    { bild: 'schwein', farbe: '#1e7780', text: 'Rosalinde, das goldene Sparschwein der Stadt Valpurna. Darin: die Zirkuskasse, der Schulausflug und Omas Rente.' },
    { wer: 'valpurna', farbe: '#ffc93c', text: 'Sie steht auf seinem Casino-Schiff, der MS Raffke. Und ich habe ein Marzipanschwein bestellt. In Originalgröße.' },
    { wer: 'turbo', farbe: '#ff7a1a', text: 'Die Planken knarzen, der Saugroboter petzt, und der Papagei petzt auch. Ist da überhaupt jemand nett?' },
    { wer: 'gecko', farbe: '#7cb518', text: 'Der Kapitän. Der schläft.' },
  ] },
  nachSchiff: { titel: 'Finale: Manege frei', wann: 'Nach dem ersten Coup auf dem Schiff', nach: 'schiff', bilder: [
    { bild: 'schwein', farbe: '#ff7a1a', text: 'Rosalinde ist zurück! Aber warum klopft es da drin?' },
    { wer: 'abra', farbe: '#4b4fc9', text: 'Tadaa! Ich bin Abra, die Bordzauberin. Der Trick sollte zwei Minuten dauern. Das war im März.' },
    { wer: 'valpurna', farbe: '#ffc93c', text: 'Die Zirkuskasse ist voll, und eine Zauberin haben wir auch. Heute Abend: Manege frei!' },
    { wer: 'raffke', farbe: '#d8304f', text: 'Und ich? Ich schrubbe das Pooldeck. Mit dem Saugroboter als Chef. Er petzt.' },
  ], neu: 'Abra ist jetzt im Team' },
};

/* ---------- Erfolge ---------- e: Ergebnis, S: Coup, A: Stand der Aufzeichnungen */
const st = (e, k) => e.stat?.[k] || 0, sieg = f => (e, S, A) => e.sieg && f(e, S, A);
Coup.Erfolge = [
  { id: 'erster', name: 'Frisch gestohlen', text: 'Schaffe deinen ersten Coup.', wenn: sieg(() => true) },
  { id: 'schiff', name: 'Schwein gehabt', text: 'Bring Rosalinde von Bord.', wenn: sieg((e, S) => S.K.id === 'schiff') },
  { id: 'tausch', name: 'Merkt doch keiner', text: 'Tausche die große Beute gegen eine Fälschung.', wenn: sieg(e => e.tausch) },
  { id: 'geist', name: 'War da was?', text: 'Werde bei „Normal“ oder „Profi“ kein einziges Mal gesehen.', wenn: sieg((e, S) => S.o.schicht > 0 && !e.gesichtet && !e.alarm) },
  { id: 'blitz', name: 'Nur kurz rein', text: 'Schaffe einen Coup in unter 4 Minuten.', wenn: sieg(e => e.zeit < 240) },
  { id: 'gierig', name: 'Taschen voll', text: 'Bring Beute für 800.000 € hinaus.', wenn: sieg(e => e.wert >= 800000) },
  { id: 'knapp', name: 'Auf den letzten Drücker', text: 'Entkomme mit höchstens 10 Sekunden auf der Fluchtuhr.', wenn: sieg((e, S) => S.alarm && S.alarm.rest <= 10) },
  { id: 'freunde', name: 'Niemand bleibt hängen', text: 'Befreie jemanden aus dem Netz und schaffe den Coup.', wenn: sieg(e => st(e, 'befreit') > 0) },
  { id: 'laien', name: 'Geht auch ohne Profis', text: 'Schaffe einen Coup ohne Pixel und ohne Klick.', wenn: sieg((e, S) => !S.team.some(m => m.id === 'pixel' || m.id === 'klick')) },
  { id: 'mops', name: 'Wer ist ein Guter?', text: 'Lass Bonbon in einem Coup dreimal streicheln.', wenn: e => st(e, 'wuff') >= 3 },
  { id: 'hase', name: 'Hier. Nein, hier!', text: 'Tausche mit Abra in einem gelungenen Coup dreimal die Plätze.', wenn: sieg(e => st(e, 'tausch') >= 3) },
  { id: 'horn', name: 'Tuuuut', text: 'Übertöne alles mit dem Nebelhorn und schaffe den Coup.', wenn: sieg(e => st(e, 'horn') > 0) },
  { id: 'still', name: 'Kein Pieps', text: 'Schaffe den Schiffs-Coup, ohne dass Papagei oder Saugroboter petzt.', wenn: sieg((e, S) => S.K.id === 'schiff' && !st(e, 'robo') && !st(e, 'petze')) },
  { id: 'profi', name: 'Meister beider Häuser', text: 'Schaffe Museum und Schiff bei „Profi“.', wenn: (e, S, A) => Coup.Orte.every(o => A.rekorde[Coup.rekordFach(o, 2)]?.summe) },
  { id: 'tag', name: 'Heute schon gestohlen?', text: 'Schaffe eine Tagesaufgabe.', wenn: (e, S, A) => (A.tag.anzahl || 0) >= 1 },
  { id: 'serie', name: 'Feste Arbeitszeiten', text: 'Schaffe drei Tagesaufgaben an drei Tagen hintereinander.', wenn: (e, S, A) => (A.tag.beste || 0) >= 3 },
];
/* Das Museum behält die alten Fächer 0, 1, 2. So bleiben frühere Rekorde erhalten */
Coup.rekordFach = (ort, schicht) => ort && ort !== 'museum' ? ort + schicht : schicht;
Coup.gelungen = (A, ort) => [0, 1, 2].some(s => A.rekorde[Coup.rekordFach(ort, s)]?.summe) || !!A.gelungen?.[ort];
/* Trägt neue Erfolge ein und liefert sie zurück */
Coup.pruefeErfolge = (e, S, A) => Coup.Erfolge.filter(x => !A.erfolge[x.id] && x.wenn(e, S, A)).map(x => { A.erfolge[x.id] = 1; return x; });

/* ---------- Tagesaufgabe ---------- */
const min = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const AUFGABEN = [
  { id: 'leise', text: () => 'Schafft es ohne Alarm.', gut: e => !e.alarm },
  { id: 'tempo', wert: z => [300, 330, 360, 420][z(4)], text: w => `Seid in unter ${min(w)} Minuten draußen.`, gut: (e, S, w) => e.zeit < w },
  { id: 'beute', wert: z => [250000, 300000, 350000][z(3)], text: w => `Bringt Beute für mindestens ${w.toLocaleString('de-DE')} € mit.`, gut: (e, S, w) => e.wert >= w },
  { id: 'stueck', wert: (z, K) => { const l = K.beute.filter(b => !['tresor', 'schatz'].includes(K.raumBei(b.x, b.z)?.id)); return l[z(l.length)].id; }, text: (w, K) => `Bringt ein bestimmtes Stück mit: ${K.beute.find(b => b.id === w).name}.`, gut: (e, S, w) => S.team.some(m => m.zustand === 'raus' && m.beute.includes(w)) },
  { id: 'stumm', text: () => 'Pfeift kein einziges Mal und löst keinen Alarm aus.', gut: e => !st(e, 'pfiff') && !e.alarm },
  { id: 'tausch', text: (w, K) => `Tauscht die große Beute gegen ${K.id === 'schiff' ? 'das Marzipanschwein' : 'den Glasdiamanten'}.`, gut: e => e.tausch },
  { id: 'verstecken', text: () => 'Versteckt euch mindestens dreimal.', gut: e => st(e, 'rein') >= 3 },
  { id: 'vollzaehlig', text: () => 'Alle drei müssen hinaus.', gut: (e, S) => S.team.every(m => m.zustand === 'raus') },
];
Coup.tagVon = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/* Gleicher Tag, gleiche Aufgabe, auf jedem Gerät */
Coup.tagesaufgabe = (tag = Coup.tagVon()) => {
  let h = 2166136261; for (const c of 'coup' + tag) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const z = n => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; h = (h ^ (h >>> 16)) >>> 0; return h % n; };
  const ort = Coup.Orte[z(Coup.Orte.length)], K = Coup.karteVon(ort), schicht = [0, 0, 1, 1, 2][z(5)], topf = K.team.map(t => t.id), team = [];
  while (team.length < 3) team.push(topf.splice(z(topf.length), 1)[0]);
  const ein = K.eingaenge.filter(e => !e.nur || team.includes(e.nur)), eingang = ein[z(ein.length)].id, a = AUFGABEN[z(AUFGABEN.length)], wert = a.wert?.(z, K);
  return { tag, ort, schicht, team, eingang, saat: 1 + z(2 ** 30), aufgabe: a.id, wert, text: a.text(wert, K) };
};
Coup.tagGeschafft = (e, S) => { const t = Coup.tagesaufgabe(S.o.tag), a = AUFGABEN.find(a => a.id === t.aufgabe); return !!e.sieg && !!a.gut(e, S, t.wert); };
/* Trägt den Erfolg ein. Eine Serie wächst, wenn der Vortag auch geschafft ist */
Coup.tagEintragen = (T, tag) => {
  if (T.letzter === tag || (T.letzter && T.letzter > tag)) return false; const [j, m, d] = tag.split('-').map(Number), gestern = Coup.tagVon(new Date(j, m - 1, d - 1));
  T.serie = T.letzter === gestern ? (T.serie || 0) + 1 : 1; T.beste = Math.max(T.beste || 0, T.serie); T.anzahl = (T.anzahl || 0) + 1; T.letzter = tag; return true;
};
})();
