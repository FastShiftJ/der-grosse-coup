/* Der große Coup – zweiter Ort: Casino-Schiff „MS Raffke“ (reine Daten). Bug im Osten, Heck mit Pool im Westen, der Kai liegt im Süden.
   Neu gegenüber dem Museum: morsche Planken, Papagei, Saugroboter, schlafender Kapitän, Nebelhorn, Walzenschloss */
(() => {
const Coup = globalThis.Coup;
/* Halbe Breite des Rumpfs vorn und hinten, damit Bug und Heck rund werden */
const BUG = { 36: 9, 37: 9, 38: 8, 39: 7, 40: 6, 41: 5, 42: 3, 43: 1 }, HECK = { 1: 6, 2: 8 };

const raeume = [
  { id: 'pool',     name: 'Pooldeck',      x0: 1,  z0: 7,  x1: 8,  z1: 25, boden: '#c08a55', wand: '#e8e2d2', deck: 1, info: 'Rund um den Pool ist es nass. Wer hier läuft, hinterlässt Spuren. Der Schacht führt in den Salon.' },
  { id: 'nord',     name: 'Promenade Nord', x0: 5,  z0: 3,  x1: 36, z1: 5,  boden: '#b98552', wand: '#e8e2d2', deck: 1, info: 'In der Mitte sind die Planken morsch. Die knarzen, auch wenn man schleicht.' },
  { id: 'sued',     name: 'Promenade Süd', x0: 5,  z0: 27, x1: 36, z1: 29, boden: '#b98552', wand: '#e8e2d2', deck: 1, info: 'Hier legt die Gangway an. Ole passt auf, und ein Stück Planken knarzt.' },
  { id: 'bug',      name: 'Vordeck',       x0: 36, z0: 7,  x1: 43, z1: 25, boden: '#c08a55', wand: '#e8e2d2', deck: 1, info: 'Ganz vorn hängt die Ankerkette. Von hier geht es zur Brücke und zur Kajüte.' },
  { id: 'kombuese', name: 'Kombüse',       x0: 10, z0: 7,  x1: 15, z1: 11, boden: '#c9d3cf', wand: '#5aa3a0', info: 'Hier steht das Marzipanschwein in Originalgröße: perfekt zum Tauschen.' },
  { id: 'maschine', name: 'Maschinenraum', x0: 17, z0: 7,  x1: 22, z1: 11, boden: '#7b7f86', wand: '#c2643c', info: 'Hinter der Taucherluke. Der Sicherungskasten macht das halbe Schiff dunkel.' },
  { id: 'funk',     name: 'Funkraum',      x0: 24, z0: 7,  x1: 28, z1: 11, boden: '#8391a5', wand: '#476f9c', info: 'Der Türcode klebt am Funkgerät. Ruth sitzt davor und hört Hafenradio.' },
  { id: 'bruecke',  name: 'Brücke',        x0: 30, z0: 7,  x1: 34, z1: 11, boden: '#a9744f', wand: '#3f7f8f', info: 'Schaltpult für Laser und Kameras, Logbuch mit Türcode und das Nebelhorn. Tutet es, hört euch 15 Sekunden niemand.' },
  { id: 'casino',   name: 'Casino',        x0: 10, z0: 13, x1: 20, z1: 19, boden: '#8a2f4e', wand: '#d9a13c', info: 'Spielautomaten geben Deckung. Sauger Kuno surrt umher: Kommst du ihm zu nah, piept er los.' },
  { id: 'salon',    name: 'Goldener Salon', x0: 22, z0: 13, x1: 28, z1: 19, boden: '#5d4a86', wand: '#a3476f', info: 'Zwei blinkende Laser vor dem Walzenschloss.' },
  { id: 'schatz',   name: 'Schatzkammer',  x0: 30, z0: 13, x1: 34, z1: 19, boden: '#8d99b5', wand: '#6a7bb0', info: 'Hier steht Rosalinde, das goldene Sparschwein, auf einer Alarmplatte.' },
  { id: 'empfang',  name: 'Empfang',       x0: 10, z0: 21, x1: 17, z1: 25, boden: '#e3c79a', wand: '#c8553f', info: 'Roter Teppich, Garderobe und eine Schiffsglocke, die man wunderbar läuten kann.' },
  { id: 'variete',  name: 'Varieté',       x0: 19, z0: 21, x1: 27, z1: 25, boden: '#8c5a4a', wand: '#7a3f8c', info: 'Hinter der Bühne führt eine Codetür in den Salon. Das Klavier spielt auf Knopfdruck.' },
  { id: 'kajuete',  name: 'Kapitänskajüte', x0: 29, z0: 21, x1: 34, z1: 25, boden: '#9a6242', wand: '#4f8a6a', info: 'Kapitän Butt schläft. Der Generalschlüssel hängt neben ihm, und Papagei Petze verrät jeden, der nicht schleicht.' },
];

const tueren = [
  { id: 'b1', x: 7, z: 6, art: 'bogen' }, { id: 'b2', x: 6, z: 6, art: 'bogen' }, { id: 'b3', x: 7, z: 26, art: 'bogen' }, { id: 'b4', x: 6, z: 26, art: 'bogen' },
  { id: 'b5', x: 36, z: 6, art: 'bogen' }, { id: 'b6', x: 36, z: 26, art: 'bogen' },
  { id: 'b7', x: 9, z: 16, art: 'bogen' }, { id: 'b8', x: 9, z: 17, art: 'bogen' }, { id: 'b9', x: 13, z: 20, art: 'bogen' }, { id: 'b10', x: 14, z: 20, art: 'bogen' },
  { id: 't1', x: 12, z: 6, art: 'tuer' }, { id: 't2', x: 13, z: 12, art: 'tuer' }, { id: 't3', x: 27, z: 6, art: 'tuer' }, { id: 't4', x: 29, z: 9, art: 'tuer' },
  { id: 't5', x: 35, z: 9, art: 'tuer' }, { id: 't6', x: 14, z: 26, art: 'tuer' }, { id: 't7', x: 18, z: 23, art: 'tuer' }, { id: 't8', x: 23, z: 26, art: 'tuer' },
  { id: 't9', x: 28, z: 24, art: 'tuer' }, { id: 't10', x: 35, z: 23, art: 'tuer' },
  { id: 's1', x: 19, z: 12, art: 'schloss', frei: 'maschine' }, { id: 's2', x: 27, z: 12, art: 'schloss', frei: 'salon' },
  { id: 'c1', x: 21, z: 16, art: 'code', frei: 'salon' }, { id: 'c2', x: 23, z: 20, art: 'code', frei: 'salon' },
  { id: 'v1', x: 29, z: 16, art: 'tresor', dreh: -90 },
  { id: 'a1', x: 8, z: 30, art: 'aussen' }, { id: 'b11', x: 5, z: 6, art: 'bogen' }, { id: 'b12', x: 5, z: 26, art: 'bogen' },
];

const moebel = [
  // Pooldeck
  { art: 'pool', x: 4, z: 12, b: 3, t: 7, flach: 1 }, { art: 'liege', x: 2, z: 11 }, { art: 'liege', x: 2, z: 14 }, { art: 'liege', x: 2, z: 17 }, { art: 'liege', x: 2, z: 20 }, { art: 'schirm', x: 8, z: 9, hoch: 1 }, { art: 'schirm', x: 8, z: 22, hoch: 1 }, { art: 'poolbar', x: 4, z: 23, b: 2, t: 1 },
  // Promenaden
  { art: 'kisten', x: 9, z: 3, t: 2, hoch: 1 }, { art: 'luefter', x: 16, z: 3, hoch: 1 }, { art: 'luefter', x: 29, z: 3, hoch: 1 }, { art: 'bank', x: 23, z: 3, b: 2 }, { art: 'kisten', x: 11, z: 28, t: 2, hoch: 1 }, { art: 'bank', x: 18, z: 29, b: 2 }, { art: 'luefter', x: 28, z: 29, hoch: 1 }, { art: 'kisten', x: 32, z: 29, b: 2, hoch: 1 },
  // Vordeck
  { art: 'winde', x: 40, z: 15, b: 1, t: 2, hoch: 1 }, { art: 'kisten', x: 40, z: 13, t: 2, hoch: 1 }, { art: 'kisten', x: 40, z: 17, t: 2, hoch: 1 }, { art: 'luefter', x: 38, z: 12, hoch: 1 }, { art: 'luefter', x: 38, z: 20, hoch: 1 }, { art: 'seilrolle', x: 41, z: 11 },
  // Kombüse
  { art: 'herd', x: 10, z: 7, b: 2 }, { art: 'kuehlschrank', x: 15, z: 7, hoch: 1 }, { art: 'theke', x: 12, z: 9, b: 2 },
  // Maschinenraum
  { art: 'motor', x: 19, z: 9, b: 2, t: 2 }, { art: 'kessel', x: 22, z: 7, hoch: 1 },
  // Funkraum, Brücke
  { art: 'funkpult', x: 24, z: 7, b: 2 }, { art: 'regal', x: 28, z: 11, hoch: 1 }, { art: 'steuerrad', x: 32, z: 7 }, { art: 'steuerpult', x: 33, z: 7, b: 2 },
  // Casino
  { art: 'roulette', x: 12, z: 15, b: 2 }, { art: 'roulette', x: 17, z: 17, b: 2 }, { art: 'bandit', x: 16, z: 13, b: 3, hoch: 1 }, { art: 'bandit', x: 10, z: 13, b: 2, hoch: 1 }, { art: 'kasse', x: 10, z: 19, b: 2 }, { art: 'saeule', x: 15, z: 16, hoch: 1 }, { art: 'saeule', x: 20, z: 19, hoch: 1 },
  // Goldener Salon
  { art: 'sofa', x: 25, z: 19, b: 1 }, { art: 'saeule', x: 22, z: 13, hoch: 1 }, { art: 'pflanze', x: 28, z: 19, hoch: 1 },
  // Schatzkammer
  { art: 'podest', x: 32, z: 16 },
  // Empfang
  { art: 'theke', x: 10, z: 23, b: 1, t: 2 }, { art: 'pflanze', x: 17, z: 25, hoch: 1 }, { art: 'saeule', x: 11, z: 21, hoch: 1 },
  // Varieté
  { art: 'buehne', x: 26, z: 21, b: 2, t: 2 }, { art: 'cafetisch', x: 21, z: 22 }, { art: 'cafetisch', x: 21, z: 24 }, { art: 'cafetisch', x: 25, z: 24 },
  // Kajüte
  { art: 'bett', x: 33, z: 21, b: 2, t: 2 }, { art: 'schreibtisch', x: 29, z: 21, b: 2 },
];

const beute = [
  { id: 'ring',     name: 'Goldener Rettungsring', wert: 60000,  x: 36, z: 29, art: 'rettungsring' },
  { id: 'chips',    name: 'Platinchips',      wert: 90000,  x: 20, z: 13, art: 'chips' },
  { id: 'wuerfel',  name: 'Rubinwürfel',      wert: 120000, x: 14, z: 18, art: 'wuerfel', glas: 1 },
  { id: 'kuebel',   name: 'Silberner Eiskübel', wert: 50000, x: 7, z: 24, art: 'kuebel' },
  { id: 'fisch',    name: 'Goldfisch (echt Gold)', wert: 70000, x: 15, z: 11, art: 'fisch' },
  { id: 'schraube', name: 'Vergoldete Schraube', wert: 50000, x: 17, z: 11, art: 'schraube' },
  { id: 'welle',    name: '„Welle, vermutlich“', wert: 80000, x: 23, z: 13, art: 'bild', wand: 1 },
  { id: 'faecher',  name: 'Brillantfächer',   wert: 140000, x: 22, z: 19, art: 'faecher', glas: 1 },
  { id: 'mikro',    name: 'Diamantmikrofon',  wert: 110000, x: 27, z: 25, art: 'mikro' },
  { id: 'schiffchen', name: 'Flaschenschiff', wert: 60000,  x: 31, z: 25, art: 'flasche' },
  { id: 'kompass',  name: 'Kompass mit Smaragd', wert: 100000, x: 34, z: 11, art: 'kompass' },
  { id: 'perlen',   name: 'Perlen der Baronin', wert: 150000, x: 30, z: 13, art: 'perlen', glas: 1 },
  { id: 'jeton',    name: 'Goldjeton, tellergroß', wert: 100000, x: 34, z: 19, art: 'jeton' },
];

const verstecke = [
  { id: 'h1', x: 1, z: 13, art: 'tonne', name: 'Handtuchtonne' }, { id: 'h2', x: 8, z: 14, art: 'kiste', name: 'Auflagenbox' },
  { id: 'h3', x: 20, z: 3, art: 'rettungsboot', name: 'Rettungsboot' }, { id: 'h4', x: 33, z: 3, art: 'rettungsboot', name: 'Rettungsboot' },
  { id: 'h5', x: 24, z: 29, art: 'rettungsboot', name: 'Rettungsboot' }, { id: 'h6', x: 13, z: 7, art: 'schrank', name: 'Vorratsschrank' },
  { id: 'h7', x: 22, z: 11, art: 'tonne', name: 'Öltonne' }, { id: 'h8', x: 20, z: 15, art: 'vorhang', name: 'Vorhang' },
  { id: 'h9', x: 28, z: 13, art: 'vorhang', name: 'Vorhang' }, { id: 'h10', x: 17, z: 21, art: 'staender', name: 'Garderobe' },
  { id: 'h11', x: 19, z: 21, art: 'vorhang', name: 'Bühnenvorhang' }, { id: 'h12', x: 29, z: 25, art: 'schrank', name: 'Kleiderschrank' }, { id: 'h13', x: 37, z: 17, art: 'tonne', name: 'Regentonne' }, { id: 'h14', x: 30, z: 11, art: 'schrank', name: 'Kartenschrank' },
];

const schaechte = [
  { id: 'l1', x: 1, z: 19, ziel: 'l2' }, { id: 'l2', x: 22, z: 14, ziel: 'l1' },
  { id: 'l3', x: 17, z: 9, ziel: 'l4' }, { id: 'l4', x: 19, z: 25, ziel: 'l3' },
  { id: 'l5', x: 10, z: 11, ziel: 'l6' }, { id: 'l6', x: 34, z: 24, ziel: 'l5' },
];

const dinge = [
  { id: 'replik',  art: 'replik',   x: 10, z: 9,  name: 'Marzipanschwein einstecken', dauer: 1 },
  { id: 'schluessel', art: 'schluessel', x: 31, z: 21, name: 'Generalschlüssel nehmen', dauer: .8, wand: 1 },
  { id: 'zettel',  art: 'zettel',   x: 25, z: 7,  name: 'Zettel mit Türcode lesen', dauer: .8, tisch: 1 },
  { id: 'tafel',   art: 'tafel',    x: 30, z: 7,  name: 'Türcode im Logbuch lesen', dauer: .8, wand: 1 },
  { id: 'pult',    art: 'pult',     x: 34, z: 7,  name: 'Laser und Kameras abschalten', dauer: 2.4, tisch: 1 },
  { id: 'kasten',  art: 'kasten',   x: 18, z: 7,  name: 'Sicherung ziehen', dauer: 1.6, wand: 1 },
  { id: 'nebelhorn', art: 'nebelhorn', x: 32, z: 11, name: 'Nebelhorn tuten', dauer: 1, ruf: 'TUUUUT' },
  { id: 'glocke',  art: 'laerm',    x: 10, z: 25, name: 'Schiffsglocke läuten', dauer: .6, ruf: 'BIMMEL', stimme: 'glocke', los: 'Die Glocke bimmelt' },
  { id: 'klavier', art: 'laerm',    x: 25, z: 21, name: 'Klavier aufziehen', dauer: .8, ruf: 'KLIMPER', stimme: 'klavier', los: 'Das Klavier klimpert' },
  { id: 'papagei', art: 'petze',    x: 29, z: 22, name: 'Tuch über Petze werfen', dauer: 1.2, reich: 3.1 },
];

const kameras = [
  { id: 'k1', x: 20.4, z: 13.1, winkel: 140, schwenk: 28, takt: 9 },
  { id: 'k2', x: 27.4, z: 23.1, winkel: 160, schwenk: 28, takt: 9 },
  { id: 'k3', x: 36.4, z: 27.1, winkel: 172, schwenk: 9, takt: 7, ab: 1 },
  { id: 'k4', x: 36.4, z: 3.1,  winkel: 172, schwenk: 9, takt: 8, ab: 1 },
  { id: 'k5', x: 36.2, z: 8.1,  winkel: 70,  schwenk: 22, takt: 9, ab: 2 },
  { id: 'k6', x: 28.4, z: 13.1, winkel: 156, schwenk: 24, takt: 10, ab: 2 },
];

const laser = [
  { id: 'z1', x0: 24, z0: 13, x1: 24, z1: 19, an: 2.6, aus: 2.3, versatz: 0 },
  { id: 'z2', x0: 26, z0: 13, x1: 26, z1: 19, an: 2.6, aus: 2.3, versatz: 2.4 },
  { id: 'z3', x0: 19, z0: 24, x1: 27, z1: 24, an: 3, aus: 3, versatz: 1, ab: 2 },
];

/* schlaeft: döst, bis ihn ein Geräusch weckt */
const wachen = [
  { id: 'ole',    name: 'Ole',    farbe: '#7d2342', haar: '#d9a13c', bart: 1, weg: [[33,28,2],[23,28,1],[23,24,0],[22,23,1.5],[16,23,0],[13,22,2],[14,24,0],[14,27.5,0],[17,28,1],[26,28,0]] },
  { id: 'grete',  name: 'Grete',  farbe: '#7d2342', haar: '#b5532f', haut: '#f0b98d', weg: [[12,14,1.5],[15,14,0],[19,15,2],[19,16,0],[16,18,1.5],[13,17,0],[8,16.5,0],[8,19,1.5],[8,16.5,0],[11,17,0]] },
  { id: 'hannes', name: 'Hannes', farbe: '#7d2342', haar: '#1c1526', haut: '#8d5a3b', bart: 1, weg: [[32,4,2.5],[27,5,0],[21,4,1],[16.5,5,1.5],[21,5,0],[27,4,.8]] },
  { id: 'ruth',   name: 'Ruth',   farbe: '#3b6a7d', haar: '#c8b8a0', sitzt: 1, weg: [[24.5,8.3,0]], blick: -130, dreh: 45 },
  { id: 'butt',   name: 'Kapitän Butt', farbe: '#27406e', haar: '#f4f0e6', bart: 1, sitzt: 1, schlaeft: 1, weg: [[32,22,0]], blick: 100, dreh: 170 },
  { id: 'piet',   name: 'Piet',   farbe: '#7d2342', haar: '#7a3b1d', haut: '#c98a5e', bart: 1, ab: 1, weg: [[37,23,1.5],[37,15,1],[37,9,0],[33,9,2],[37,9,0],[39,10,1.5],[38,14,0]] },
  { id: 'svenja', name: 'Svenja', farbe: '#7d2342', haar: '#e8c05a', ab: 2, weg: [[20,23,1],[23,23,0],[25,23,2],[23,25,0],[20,25,.8]] },
];
/* Saugroboter: fahren stur ihre Runde und piepen, wenn jemand im Weg steht. Wischen nasse Spuren weg */
const roboter = [
  { id: 'kuno', name: 'Kuno', weg: [[11, 16.5], [16, 15], [19, 16], [16, 19], [12.5, 19], [11, 18]] },
  { id: 'berta', name: 'Berta', ab: 1, weg: [[11, 22], [16, 22], [16, 24.5], [12, 24.5]] },
];

const eingaenge = [
  { id: 'gangway', name: 'Gangway', x: 8, z: 29, start: [[8, 28], [7, 29], [9, 29], [6, 28]], raum: 'Promenade Süd', gitter: 1,
    plus: 'Über das Pooldeck geht es direkt ins Casino.', minus: 'Der Kai ist hell und Ole nicht weit. Bei Alarm wird die Gangway nach 25 Sekunden eingezogen.' },
  { id: 'schlauchboot', name: 'Schlauchboot', x: 6, z: 3, start: [[6, 3], [5, 3], [7, 3], [6, 4]], raum: 'Promenade Nord',
    plus: 'Gleich neben der Kombüse mit dem Marzipanschwein.', minus: 'Hannes geht hier auf und ab, und die Planken knarzen.' },
  { id: 'luke', name: 'Taucherluke', x: 18, z: 8, start: [[18, 8], [18, 9], [18, 10], [20, 8]], raum: 'Maschinenraum', nass: 1,
    plus: 'Der Sicherungskasten hängt direkt daneben, die Tür ins Casino geht von innen auf.', minus: 'Nasse Flossen: Das Team hinterlässt anfangs Spuren.' },
  { id: 'anker', name: 'Ankerkette', x: 42, z: 16, start: [[42, 16], [41, 16], [42, 15], [42, 17]], raum: 'Vordeck', nur: 'gecko',
    plus: 'Nah an Brücke und Kajüte, also an Code, Schlüssel und Nebelhorn.', minus: 'Nur mit Kletterer.' },
];

Coup.baueKarte({
  id: 'schiff', name: 'MS Raffke', im: 'auf der MS Raffke', kurz: 'Casino-Schiff', nach: 'museum', raeume, tueren, moebel, beute, verstecke, schaechte, dinge, kameras, laser, wachen, roboter, eingaenge,
  schnitt: (x, z, r) => { const w = r.id === 'bug' ? BUG[x] : r.id === 'pool' ? HECK[x] : 0; return !!w && Math.abs(z - 16) > w; },
  /* Wasser und Reling verdecken keine Sicht */
  frei: (x, z) => z < 3 || z > 29 || x < 1 || x > 43 || (x < 5 && (z < 7 || z > 25)) || (x > 36 && (z < 7 || z > 25)) || (x > 35 && Math.abs(z - 16) > (BUG[x] ?? 0)) || (x < 3 && Math.abs(z - 16) > HECK[x]),
  schatz: { x: 32, z: 16, wert: 6000000, art: 'schwein', name: 'Rosalinde', den: 'Rosalinde' }, tresor: { x: 29, z: 16, vor: [28, 16], raum: 'salon', schloss: 'walzen' },
  belaege: [[2, 11, 3, 19, 2], [7, 11, 7, 19, 2], [23, 3, 25, 5, 4], [18, 27, 20, 29, 4], [38, 15, 39, 17, 4], [13, 21, 14, 25, 1], [10, 16, 20, 17, 1], [22, 15, 28, 17, 1], [20, 21, 24, 25, 1], [30, 23, 34, 24, 1], [8, 15, 8, 18, 3], [12, 7, 12, 8, 3], [19, 11, 20, 11, 3], [8, 27, 8, 28, 3]],
  schichtText: ['4 Wachen, ein müder Kapitän, 2 Kameras, 1 Sauger', '5 Wachen, 4 Kameras, 2 Sauger', '6 Wachen, 6 Kameras, 3 Laser, scharfe Augen'],
  text: {
    nimm: 'Rosalinde nehmen', tausche: 'Schwein tauschen', replik: 'Marzipanschwein', replikFund: 'Marzipanschwein dabei! Jetzt bloß nicht naschen. Damit gelingt der Tausch ohne Alarm.', schloss: 'Abgeschlossen. Der Schlüssel hängt beim Kapitän, Klick knackt das Schloss auch so.',
    ziel: 'Hol Rosalinde aus der Schatzkammer', vor: 'Vorbei an den Lasern zum Walzenschloss', weg: 'Finde einen Weg in den Goldenen Salon', wegFrei: 'In den Goldenen Salon, der Weg ist frei', hinaus: 'Mit Rosalinde unbemerkt von Bord', alarm: 'Rosalinde holen oder abhauen',
    getauscht: 'Getauscht! Das Marzipanschwein grinst genauso. Jetzt leise von Bord.', geholt: 'Rosalinde gehört wieder Valpurna. Leise von Bord!', alarmLeer: 'Alarm! Schnapp dir noch Rosalinde oder hau ab!',
    gitter: 'Die Gangway ist eingezogen! Nimm einen anderen Ausgang.', gitterZu: 'Gangway ist weg', gitterBald: 'Gangway wird eingezogen in', code: 'Der Code klebt am Funkgerät und steht im Logbuch auf der Brücke.', ohne: 'Ohne Schwein von Bord',
  },
});
})();
