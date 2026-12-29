/* Der große Coup – Kartenbaukasten, Museum, Team (reine Daten, ohne Grafik). Das Schiff steht in schiff.js.
   Koordinaten: x nach Osten, z nach Süden, eine Kachel = ein Meter. */
(() => {
const Coup = globalThis.Coup = globalThis.Coup || {};
const B = 45, H = 33;

/* ---------- Museum Valpurna ----------
   Reihenfolge nicht ändern: Spielstände und der Mehrspieler zählen Türen, Beute und Dinge der Reihe nach. Neues hinten anhängen. */
const raeume = [
  { id: 'heiz',     name: 'Heizkeller',      x0: 1,  z0: 1,  x1: 6,  z1: 7,  boden: '#7d6a63', wand: '#b5705a', info: 'Hier endet der Kanal. Am Brett hängt der Generalschlüssel.' },
  { id: 'technik',  name: 'Technik',         x0: 8,  z0: 1,  x1: 12, z1: 7,  boden: '#6f7f86', wand: '#5b93a0', info: 'Der Sicherungskasten legt für 25 Sekunden Laser, Kameras und Alarmplatte lahm.' },
  { id: 'flurw',    name: 'Westflur',        x0: 1,  z0: 9,  x1: 12, z1: 11, boden: '#c9b48c', wand: '#4f9a8b', info: 'Ruhiger Weg zum Juwelensaal. Die Tür dorthin ist nur abgeschlossen.' },
  { id: 'antik',    name: 'Antikensaal',     x0: 1,  z0: 13, x1: 12, z1: 22, boden: '#e2c48d', wand: '#c8603f', info: 'Statuen geben Deckung, im Sarkophag ist noch Platz.' },
  { id: 'shop',     name: 'Museumsshop',     x0: 1,  z0: 24, x1: 12, z1: 31, boden: '#d99a86', wand: '#8c4a7d', info: 'Hier steht der Glasdiamant in Originalgröße: perfekt zum Tauschen.' },
  { id: 'tresor',   name: 'Tresor',          x0: 17, z0: 1,  x1: 27, z1: 5,  boden: '#8d99b5', wand: '#6a7bb0', info: 'Der Mondbrocken liegt auf einer Alarmplatte. Ohne Tausch geht der Alarm los.' },
  { id: 'juwel',    name: 'Juwelensaal',     x0: 14, z0: 7,  x1: 30, z1: 11, boden: '#7f5a8c', wand: '#a3476f', info: 'Laser vor der Tresortür. Die äußeren blinken, der mittlere bleibt an.' },
  { id: 'halle',    name: 'Große Halle',     x0: 14, z0: 13, x1: 30, z1: 22, boden: '#ecdcb9', wand: '#2f8f94', info: 'Der Brunnen spritzt. Nasse Schuhe hinterlassen Spuren.' },
  { id: 'foyer',    name: 'Foyer',           x0: 14, z0: 24, x1: 30, z1: 31, boden: '#f0d9a8', wand: '#d4573f', info: 'Der Snackautomat rumpelt herrlich laut, wenn man ihn anstößt.' },
  { id: 'zentrale', name: 'Wachzentrale',    x0: 32, z0: 1,  x1: 37, z1: 7,  boden: '#7e8fa6', wand: '#476f9c', info: 'Türcode an der Tafel, Schaltpult für Laser und Kameras. Leider sitzt hier jemand.' },
  { id: 'direktion',name: 'Direktion',       x0: 39, z0: 1,  x1: 43, z1: 7,  boden: '#a9654a', wand: '#5d7f4f', info: 'Auf dem Schreibtisch liegt ein Zettel mit dem Türcode. Das Telefon lässt sich stellen.' },
  { id: 'fluro',    name: 'Ostflur',         x0: 32, z0: 9,  x1: 43, z1: 11, boden: '#c9b48c', wand: '#4f7f9a', info: 'Führt zur Codetür des Juwelensaals.' },
  { id: 'galerie',  name: 'Gemäldegalerie',  x0: 32, z0: 13, x1: 43, z1: 21, boden: '#b9744d', wand: '#3f8069', info: 'Drei teure Bilder, zwei davon hinter einem blinkenden Laser.' },
  { id: 'lager',    name: 'Lager',           x0: 32, z0: 23, x1: 43, z1: 31, boden: '#a89a86', wand: '#a87b3d', info: 'Kisten, Regale, wenig Licht. Der Schacht führt in die Direktion.' },
];

/* art: bogen (offen), tuer, schloss (Schlüssel/Dietrich), code, tresor, aussen
   frei: von diesem Raum aus geht die Tür ohne Hilfe auf */
const tueren = [
  { id: 'b1', x: 21, z: 23, art: 'bogen' }, { id: 'b2', x: 22, z: 23, art: 'bogen' }, { id: 'b3', x: 23, z: 23, art: 'bogen' },
  { id: 'b4', x: 13, z: 17, art: 'bogen' }, { id: 'b5', x: 13, z: 18, art: 'bogen' },
  { id: 'b6', x: 31, z: 17, art: 'bogen' }, { id: 'b7', x: 31, z: 18, art: 'bogen' },
  { id: 't1', x: 13, z: 28, art: 'tuer' }, { id: 't2', x: 6,  z: 23, art: 'tuer' }, { id: 't3', x: 9, z: 12, art: 'tuer' },
  { id: 't4', x: 4,  z: 8,  art: 'tuer' }, { id: 't5', x: 37, z: 22, art: 'tuer' }, { id: 't6', x: 35, z: 12, art: 'tuer' },
  { id: 't7', x: 34, z: 8,  art: 'tuer' },
  { id: 's1', x: 10, z: 8,  art: 'schloss', frei: 'technik' },
  { id: 's2', x: 31, z: 27, art: 'schloss', frei: 'lager' },
  { id: 's3', x: 13, z: 10, art: 'schloss', frei: 'juwel' },
  { id: 's4', x: 41, z: 8,  art: 'schloss', frei: 'direktion' },
  { id: 'c1', x: 22, z: 12, art: 'code', frei: 'juwel' },
  { id: 'c2', x: 31, z: 10, art: 'code', frei: 'juwel' },
  { id: 'v1', x: 22, z: 6,  art: 'tresor' },
  { id: 'a1', x: 22, z: 32, art: 'aussen' }, { id: 'a2', x: 44, z: 28, art: 'aussen' },
];

/* hoch: verdeckt die Sicht. Niedrige Möbel verdecken nur, wer schleicht. */
const moebel = [
  // Foyer
  { art: 'theke', x: 17, z: 27, b: 3, t: 1 }, { art: 'saeule', x: 16, z: 25, hoch: 1 }, { art: 'saeule', x: 28, z: 25, hoch: 1 },
  { art: 'saeule', x: 25, z: 28, hoch: 1 }, { art: 'automat', x: 30, z: 24, hoch: 1 }, { art: 'bank', x: 27, z: 30, b: 2, t: 1 }, { art: 'pflanze', x: 14, z: 24, hoch: 1 },
  { art: 'windfang', x: 19, z: 29, b: 1, t: 3, hoch: 1 }, { art: 'windfang', x: 25, z: 29, b: 1, t: 3, hoch: 1 },
  // Shop
  { art: 'regal', x: 3, z: 26, b: 3, t: 1, hoch: 1 }, { art: 'regal', x: 3, z: 29, b: 3, t: 1, hoch: 1 }, { art: 'regal', x: 8, z: 26, b: 3, t: 1, hoch: 1 }, { art: 'theke', x: 8, z: 30, b: 2, t: 1 },
  // Antikensaal
  { art: 'statue', x: 6, z: 15, hoch: 1 }, { art: 'statue', x: 6, z: 20, hoch: 1 }, { art: 'statue', x: 10, z: 15, hoch: 1 }, { art: 'statue', x: 10, z: 20, hoch: 1 },
  { art: 'truemmer', x: 8, z: 17, b: 1, t: 2 },
  // Halle
  { art: 'brunnen', x: 21, z: 17, b: 3, t: 3 }, { art: 'saeule', x: 17, z: 15, hoch: 1 }, { art: 'saeule', x: 27, z: 15, hoch: 1 }, { art: 'saeule', x: 17, z: 20, hoch: 1 }, { art: 'saeule', x: 27, z: 20, hoch: 1 },
  { art: 'bank', x: 19, z: 22, b: 2, t: 1 }, { art: 'bank', x: 24, z: 22, b: 2, t: 1 },
  // Galerie
  { art: 'stellwand', x: 35, z: 15, b: 1, t: 2, hoch: 1 }, { art: 'stellwand', x: 35, z: 19, b: 1, t: 2, hoch: 1 }, { art: 'stellwand', x: 38, z: 17, b: 3, t: 1, hoch: 1 },
  // Lager
  { art: 'regal', x: 34, z: 25, b: 3, t: 1, hoch: 1 }, { art: 'regal', x: 39, z: 25, b: 3, t: 1, hoch: 1 }, { art: 'kisten', x: 35, z: 28, b: 2, t: 1, hoch: 1 }, { art: 'kisten', x: 40, z: 28, b: 1, t: 2, hoch: 1 }, { art: 'palette', x: 37, z: 31, b: 2, t: 1 },
  // Ostflur, Zentrale, Direktion
  { art: 'pflanze', x: 38, z: 9, hoch: 1 }, { art: 'pult', x: 33, z: 1, b: 4, t: 1 }, { art: 'schreibtisch', x: 40, z: 4, b: 2, t: 1 },
  // Heizkeller, Technik, Westflur
  { art: 'kessel', x: 5, z: 1, b: 2, t: 2, hoch: 1 }, { art: 'schaltschrank', x: 8, z: 3, b: 1, t: 2, hoch: 1 }, { art: 'schaltschrank', x: 12, z: 4, b: 1, t: 2, hoch: 1 }, { art: 'putzwagen', x: 6, z: 9 },
  // Tresor
  { art: 'podest', x: 22, z: 3 },
];

const beute = [
  { id: 'maske',    name: 'Goldmaske',        wert: 120000, x: 3,  z: 20, art: 'maske',   glas: 1 },
  { id: 'krug',     name: 'Bemalter Krug',    wert: 60000,  x: 1,  z: 14, art: 'krug' },
  { id: 'krone',    name: 'Krone von Valpurna', wert: 140000, x: 25, z: 14, art: 'krone', glas: 1 },
  { id: 'bild1',    name: '„Kuh im Nebel“',   wert: 80000,  x: 38, z: 13, art: 'bild', wand: 1 },
  { id: 'bild2',    name: '„Selbstbild mit Gurke“', wert: 110000, x: 42, z: 13, art: 'bild', wand: 1 },
  { id: 'bild3',    name: '„Komposition Senf“', wert: 130000, x: 43, z: 20, art: 'staffelei' },
  { id: 'banane',   name: 'Goldene Banane',   wert: 50000,  x: 32, z: 31, art: 'banane' },
  { id: 'globus',   name: 'Silberglobus',     wert: 70000,  x: 43, z: 7,  art: 'globus' },
  { id: 'meteorit', name: 'Meteorit',         wert: 60000,  x: 1,  z: 11, art: 'meteorit' },
  { id: 'kette',    name: 'Rubinkette',       wert: 150000, x: 15, z: 7,  art: 'kette', glas: 1 },
  { id: 'ringe',    name: 'Sieben Ringe',     wert: 90000,  x: 28, z: 11, art: 'ringe' },
  { id: 'gold',     name: 'Goldbarren',       wert: 100000, x: 18, z: 2,  art: 'gold' },
  { id: 'ei',       name: 'Perlenei',         wert: 120000, x: 26, z: 2,  art: 'ei' },
];
const DIAMANT = 5000000;

const verstecke = [
  { id: 'h1', x: 14, z: 31, art: 'schrank', name: 'Garderobe' }, { id: 'h2', x: 12, z: 31, art: 'staender', name: 'Kleiderständer' },
  { id: 'h3', x: 3,  z: 16, art: 'sarkophag', name: 'Sarkophag' }, { id: 'h4', x: 30, z: 13, art: 'vorhang', name: 'Vorhang' },
  { id: 'h5', x: 14, z: 22, art: 'vorhang', name: 'Vorhang' }, { id: 'h6', x: 32, z: 21, art: 'vorhang', name: 'Vorhang' },
  { id: 'h7', x: 43, z: 31, art: 'kiste', name: 'Kiste' }, { id: 'h8', x: 43, z: 11, art: 'schrank', name: 'Putzschrank' },
  { id: 'h9', x: 37, z: 7,  art: 'schrank', name: 'Spind' }, { id: 'h10', x: 6, z: 6, art: 'kiste', name: 'Kohlenkiste' },
  { id: 'h11', x: 1, z: 9,  art: 'schrank', name: 'Besenschrank' }, { id: 'h12', x: 30, z: 11, art: 'vorhang', name: 'Vorhang' },
];

const schaechte = [
  { id: 'l1', x: 43, z: 23, ziel: 'l2' }, { id: 'l2', x: 39, z: 1, ziel: 'l1' },
  { id: 'l3', x: 12, z: 1,  ziel: 'l4' }, { id: 'l4', x: 14, z: 11, ziel: 'l3' },
  { id: 'l5', x: 1,  z: 31, ziel: 'l6' }, { id: 'l6', x: 6,  z: 4, ziel: 'l5' },
];

/* dx/dz: Seite, von der man das Ding bedient */
const dinge = [
  { id: 'replik',  art: 'replik',   x: 1,  z: 27, name: 'Glasdiamant einstecken', dauer: 1 },
  { id: 'schluessel', art: 'schluessel', x: 1, z: 5, name: 'Generalschlüssel nehmen', dauer: .8, wand: 1 },
  { id: 'zettel',  art: 'zettel',   x: 40, z: 4,  name: 'Zettel mit Türcode lesen', dauer: .8, tisch: 1 },
  { id: 'tafel',   art: 'tafel',    x: 32, z: 1,  name: 'Türcode an der Tafel lesen', dauer: .8, wand: 1 },
  { id: 'pult',    art: 'pult',     x: 36, z: 1,  name: 'Laser und Kameras abschalten', dauer: 2.4, tisch: 1 },
  { id: 'kasten',  art: 'kasten',   x: 10, z: 1,  name: 'Sicherung ziehen', dauer: 1.6, wand: 1 },
  { id: 'automat', art: 'laerm',    x: 30, z: 24, name: 'Automat anstoßen', dauer: .6, tisch: 1, ruf: 'RUMPEL' },
  { id: 'grammo',  art: 'laerm',    x: 1,  z: 22, name: 'Grammophon aufziehen', dauer: .8, ruf: 'TRÖÖÖT', modell: 1 },
  { id: 'telefon', art: 'laerm',    x: 41, z: 4,  name: 'Telefonwecker stellen', dauer: .8, tisch: 1, ruf: 'RIIING' },
];

const kameras = [
  { id: 'k1', x: 14.1, z: 13.1, winkel: 45,  schwenk: 34, takt: 9 },
  { id: 'k2', x: 43.4, z: 13.1, winkel: 135, schwenk: 30, takt: 8, ab: 1 },
  { id: 'k3', x: 30.4, z: 31.4, winkel: 222, schwenk: 30, takt: 10, ab: 1 },
  { id: 'k4', x: 30.4, z: 7.1,  winkel: 158, schwenk: 16, takt: 7 },
  { id: 'k5', x: 43.4, z: 9.1,  winkel: 160, schwenk: 28, takt: 9, ab: 2 },
];

const laser = [
  { id: 'z1', x0: 18, z0: 7,  x1: 18, z1: 11, an: 2.6, aus: 2.2, versatz: 0 },
  { id: 'z2', x0: 26, z0: 7,  x1: 26, z1: 11, an: 2.6, aus: 2.2, versatz: 2.4 },
  { id: 'z3', x0: 18, z0: 9,  x1: 26, z1: 9 },
  { id: 'z4', x0: 41, z0: 13, x1: 41, z1: 21, an: 3, aus: 2.6, versatz: 1 },
];

/* Wachen: weg = [x, z, Pause in s]. ab = Schicht, ab der sie Dienst haben */
const wachen = [
  { id: 'bruno', name: 'Bruno', farbe: '#2b5c8a', weg: [[24,25.4,1],[29,26,0],[29,28.4,1.5],[27,26,0],[15,26,0],[15,28.6,0],[11,28,1],[7,27.5,2.5],[11,28,0],[15,26,1]] },
  { id: 'hilde', name: 'Hilde', farbe: '#2b5c8a', weg: [[19,14,2],[25,15,0],[29,17,2],[29,21,0],[24,21,1.5],[19,21,0],[15,19,1],[12,17.5,2.5],[15,16,0]] },
  { id: 'knut',  name: 'Knut',  farbe: '#2b5c8a', weg: [[33,14,1],[37,15,2],[40,19,1.5],[37,20,0],[33,19,2],[33,14,0],[35,11,0],[41,10,2.5],[33,10,1.5],[35,11,0]] },
  { id: 'elfie', name: 'Elfie', farbe: '#7a3f6e', sitzt: 1, weg: [[35,3,0]], blick: -90, dreh: 90 },
  { id: 'jost',  name: 'Jost',  farbe: '#2b5c8a', ab: 1, weg: [[9,10,1],[3,10,2.5],[9,10,0],[9,14,1],[4,14,2],[4,18,0],[4,21,2],[8,21,1],[8,14,0]] },
  { id: 'wanda', name: 'Wanda', farbe: '#2b5c8a', ab: 2, weg: [[38,26.8,.8],[33,27,1.5],[33,29.6,1.5],[33,24,0],[37.4,23.6,2],[38,25.5,0]] },
];

const eingaenge = [
  { id: 'haupt', name: 'Haupteingang', x: 22, z: 31, start: [[22,30],[21,31],[23,31],[20,31]], raum: 'Foyer',
    plus: 'Kurzer Weg zum Glasdiamanten im Shop.', minus: 'Bruno dreht hier Runden. Bei Alarm fällt nach 25 Sekunden das Gitter.', gitter: 1 },
  { id: 'rampe', name: 'Lieferrampe', x: 43, z: 28, start: [[42,28],[42,29],[43,30],[43,29]], raum: 'Lager',
    plus: 'Viel Deckung, nah an Galerie und Wachzentrale.', minus: 'Schlüssel und Glasdiamant liegen am anderen Ende.' },
  { id: 'kanal', name: 'Kanal', x: 2, z: 2, start: [[2,2],[3,3],[2,4],[1,3]], raum: 'Heizkeller',
    plus: 'Der Generalschlüssel hängt direkt am Brett.', minus: 'Nasse Schuhe: Das Team hinterlässt anfangs Spuren.', nass: 1 },
  { id: 'dach', name: 'Oberlicht', x: 42, z: 2, start: [[42,2],[42,3],[41,2],[43,2]], raum: 'Direktion', nur: 'gecko',
    plus: 'Direkt neben dem Zettel mit dem Türcode.', minus: 'Nur mit Kletterer. Elfie sitzt eine Wand weiter.' },
];

const team = [
  { id: 'pixel', name: 'Pixel', rolle: 'Hackerin', farbe: '#19b5a5', haut: '#8d5a3b', haar: '#2a1a3a',
    kann: 'Hacken', kurz: 'Schaltet die nächste Kamera, den nächsten Laser oder die Alarmplatte 15 Sekunden aus.', extra: 'Öffnet Codetüren ohne Code.', pause: 11 },
  { id: 'gecko', name: 'Gecko', rolle: 'Kletterer', farbe: '#7cb518', haut: '#f0b98d', haar: '#7a3b1d',
    kann: 'Deckenhang', kurz: 'Hängt bis zu 7 Sekunden unsichtbar unter der Decke.', extra: 'Kriecht durch Lüftungsschächte und öffnet das Oberlicht.', pause: 9 },
  { id: 'tamtam', name: 'Tamtam', rolle: 'Ablenker', farbe: '#e8375c', haut: '#ffd0a6', haar: '#f4f0e6',
    kann: 'Blechaffe', kurz: 'Wirft einen Trommelaffen, der Wachen 6 Sekunden anlockt.', extra: 'Pfeift fast doppelt so weit.', pause: 9 },
  { id: 'maske', name: 'Madame Fard', rolle: 'Verkleidung', farbe: '#a24bd1', haut: '#c98a5e', haar: '#d8362f',
    kann: 'Uniform', kurz: 'Geht 15 Sekunden als Wache durch, solange niemand ganz nah steht.', extra: 'Wachen brauchen länger, um sie zu erkennen.', pause: 18 },
  { id: 'klick', name: 'Klick', rolle: 'Tresorknacker', farbe: '#3f7de0', haut: '#5d3a26', haar: '#d9d4cc',
    kann: 'Türkeil', kurz: 'Blockiert die nächste Tür 20 Sekunden für Wachen.', extra: 'Knackt Schlösser und Vitrinen leise. Tresorringe drehen einzeln.', pause: 12 },
  { id: 'turbo', name: 'Turbo', rolle: 'Sprinterin', farbe: '#f2b705', haut: '#e9a37c', haar: '#161616',
    kann: 'Sockenrutsch', kurz: 'Rutscht 2 Sekunden blitzschnell und lautlos.', extra: 'Rennt leise und trägt fünf statt drei Beutestücke.', pause: 7 },
  /* nach: Ort, der dafür einmal gelungen sein muss. klein: niedrige Figur */
  { id: 'mops', name: 'Bonbon', rolle: 'Mops', farbe: '#ff8fb1', haut: '#e8c08d', haar: '#4a3428', klein: 1, nach: 'museum',
    kann: 'Hundeblick', kurz: 'Die nächste Wache in Sicht streichelt ihn 7 Sekunden lang und vergisst alles andere.', extra: 'Passt durch Lüftungsschächte und fällt Wachen kaum auf. Trägt nur ein Beutestück.', pause: 13 },
  { id: 'abra', name: 'Abra', rolle: 'Zauberin', farbe: '#4b4fc9', haut: '#b9794f', haar: '#efe6ff', nach: 'schiff',
    kann: 'Platztausch', kurz: 'Tauscht blitzschnell den Platz mit dem Teammitglied, das am weitesten weg ist.', extra: 'Zaubert sich einmal pro Coup aus dem Netz. Vitrinen öffnet sie lautlos.', pause: 14 },
];

const schichten = [
  { id: 0, name: 'Ruhige Schicht', kurz: '4 Wachen, 2 Kameras, träge Augen', sehen: .62, pfeife: 3.4, flucht: 80, laserAlarm: false },
  { id: 1, name: 'Normale Schicht', kurz: '5 Wachen, 4 Kameras', sehen: 1, pfeife: 2.2, flucht: 65, laserAlarm: true },
  { id: 2, name: 'Profi-Schicht', kurz: '6 Wachen, 5 Kameras, scharfe Augen', sehen: 1.4, pfeife: 1.5, flucht: 50, laserAlarm: true },
];

/* ---------- Baukasten: aus den Listen eines Orts werden Raster ---------- */
const NIEDRIG = new Set(['kiste', 'sarkophag', 'tonne', 'rettungsboot']);
function baue(d) {
  const { raeume, tueren, moebel, beute, verstecke, dinge } = d;
  const raum = [], art = [];           // raum[z][x] = Index oder -1; art: 0 Wand, 1 Boden, 2 Tür, 3 Bogen
  for (let z = 0; z < H; z++) { raum.push(new Int8Array(B).fill(-1)); art.push(new Uint8Array(B)); }
  raeume.forEach((r, i) => { for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (!d.schnitt?.(x, z, r)) { raum[z][x] = i; art[z][x] = 1; } });
  tueren.forEach(t => { art[t.z][t.x] = t.art === 'bogen' ? 3 : 2; t.quer = t.x > 0 && art[t.z][t.x - 1] !== 1 && !(raum[t.z][t.x + 1] >= 0); });
  const fest = art.map(z => Uint8Array.from(z, a => a ? 0 : 1));   // 1 = blockiert Bewegung
  const hoch = art.map((r, z) => Uint8Array.from(r, (a, x) => a || d.frei?.(x, z) ? 0 : 1));   // 1 = blockiert Sicht
  const nieder = art.map(z => Uint8Array.from(z, () => 0));        // 1 = blockiert Sicht auf Schleichende
  const setze = (x, z, h) => { fest[z][x] = 1; if (h) hoch[z][x] = 1; else nieder[z][x] = 1; };
  moebel.forEach(m => { m.b = m.b || 1; m.t = m.t || 1; for (let z = m.z; z < m.z + m.t; z++) for (let x = m.x; x < m.x + m.b; x++) if (m.flach) fest[z][x] = 1; else setze(x, z, m.hoch); });
  beute.forEach(b => { if (!b.wand) setze(b.x, b.z); });
  verstecke.forEach(v => setze(v.x, v.z, !NIEDRIG.has(v.art)));
  dinge.forEach(g => { if (!g.wand && !g.tisch) setze(g.x, g.z); });
  /* Beläge: 1 Teppich dämpft, 2 nass macht Spuren, 3 Matte trocknet, 4 morsche Planken knarzen */
  const belag = Array.from({ length: H }, () => new Uint8Array(B));
  for (const [x0, z0, x1, z1, w] of d.belaege) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (art[z][x]) belag[z][x] = w;
  return { roboter: [], frei: null, ...d, B, H, raum, art, fest, hoch, nieder, belag, raumBei: (x, z) => { const r = raum[Math.round(z)]?.[Math.round(x)]; return r >= 0 ? raeume[r] : null; } };
}

const museum = baue({
  id: 'museum', name: 'Museum Valpurna', im: 'im Museum Valpurna', kurz: 'Museum', raeume, tueren, moebel, beute, verstecke, schaechte, dinge, kameras, laser, wachen, eingaenge,
  schatz: { x: 22, z: 3, wert: DIAMANT, art: 'brillant', name: 'Mondbrocken', den: 'den Mondbrocken' }, tresor: { x: 22, z: 6, vor: [22, 7], raum: 'juwel', schloss: 'ringe' },
  belaege: [[21, 24, 23, 31, 1], [21, 13, 23, 16, 1], [21, 20, 23, 23, 1], [2, 10, 11, 10, 1], [33, 10, 42, 10, 1], [39, 1, 43, 7, 1], [33, 14, 34, 20, 1], [20, 17, 20, 19, 2], [24, 17, 24, 19, 2], [3, 7, 5, 7, 3], [8, 13, 10, 13, 3]],
  schichtText: schichten.map(s => s.kurz),
  text: {
    nimm: 'Mondbrocken nehmen', tausche: 'Diamant tauschen', replik: 'Glasdiamant', replikFund: 'Glasdiamant dabei! Damit gelingt der Tausch ohne Alarm.', schloss: 'Abgeschlossen. Der Schlüssel hängt im Heizkeller, Klick knackt das Schloss auch so.',
    ziel: 'Hol den Mondbrocken aus dem Tresor', vor: 'Vorbei an den Lasern zur Tresortür', weg: 'Finde einen Weg in den Juwelensaal', wegFrei: 'In den Juwelensaal, der Weg ist frei', hinaus: 'Mit dem Diamanten unbemerkt nach draußen', alarm: 'Diamant holen oder abhauen',
    getauscht: 'Getauscht! Niemand merkt etwas. Jetzt leise zum Ausgang.', geholt: 'Der Mondbrocken gehört euch. Leise zum Ausgang!', alarmLeer: 'Alarm! Schnapp dir noch den Diamanten oder hau ab!',
    gitter: 'Das Gitter am Haupteingang ist zu! Nimm einen anderen Ausgang.', gitterZu: 'Haupteingang ist zu', gitterBald: 'Haupteingang schließt in', code: 'Der Code steht in der Direktion und in der Wachzentrale.', ohne: 'Ohne Diamant abhauen',
  },
});

Coup.Karten = { museum };
Coup.Orte = ['museum'];
Coup.karteVon = id => Coup.Karten[id] || museum;
/* Gemeinsame Daten aller Orte plus der Grundriss des Museums */
Coup.Karte = Object.assign(museum, { DIAMANT, team, schichten });
Coup.baueKarte = d => { const k = baue(d); Coup.Karten[k.id] = Object.assign(k, { team, schichten }); Coup.Orte.push(k.id); return k; };
})();
