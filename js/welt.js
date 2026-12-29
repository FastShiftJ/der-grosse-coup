/* Der große Coup – 3D-Darstellung: Museum, Lichtkegel, Laser, Effekte, Titelbild */
(() => {
const Coup = globalThis.Coup, { Fig: F, Schiffbau: SB, SICHT, KSICHT } = Coup, { T, Bau, TINTE, AKZENT } = F, { B, H, team: TEAM } = Coup.Karte, PI = Math.PI;
const WH = 1.35, hell = (f, v) => new T.Color(f).offsetHSL(0, 0, v).getStyle(), NACHT = '#0d3f49';

/* ---------- Festes Gebäude eines Orts ---------- */
function baueOrt(K) {
  const schiff = K.id === 'schiff', offen = (x, z) => schiff && (x < 0 || z < 0 || x >= B || z >= H || K.frei(x, z) && !K.art[z][x]);
  const nacht = f => new T.Color(f).multiply(new T.Color('#a9a4cf')).getStyle();
  const b = new Bau(), boden = new Bau(), wandArt = (x, z) => x < 0 || z < 0 || x >= B || z >= H || !K.art[z][x], raumFarbe = (x, z) => { const r = K.raum[z]?.[x]; return r >= 0 ? K.raeume[r] : null; };
  for (let z = 0; z < H; z++) for (let x = 0; x < B; x++) {
    if (K.art[z][x]) {
      let r = raumFarbe(x, z); if (!r) r = raumFarbe(x, z + 1) || raumFarbe(x, z - 1) || raumFarbe(x + 1, z) || raumFarbe(x - 1, z);
      let f = nacht(r.boden); const holz = ['galerie', 'antik', 'shop', 'direktion', 'variete', 'kajuete', 'bruecke'].includes(r.id);
      if (r.deck) { const morsch = K.belag[z][x] === 4; for (let i = 0; i < 3; i++) { const z0 = z - .5 + i / 3, sch = Math.sin((z * 3 + i) * 12.9 + Math.floor((x + (i * 2 + z) % 5) / 5) * 4.1) * .022; boden.boden(x - .5, z0, x + .5, z0 + 1 / 3, 0, hell(f, sch - (morsch ? .1 : 0))); boden.boden(x - .5, z0, x + .5, z0 + (morsch ? .07 : .03), .004, morsch ? '#2c1c22' : hell(f, -.1)); } if (morsch) boden.boden(x - .3 + (z % 2) * .4, z - .36, x - .16 + (z % 2) * .4, z + .3, .006, '#4a2f2a'); }
      else if (holz) { f = hell(f, ((x * 7 + z * 3) % 4 - 1.5) * .012); boden.boden(x - .5, z - .5, x + .5, z, 0, hell(f, .018)); boden.boden(x - .5, z, x + .5, z + .5, 0, f); }
      else boden.boden(x - .5, z - .5, x + .5, z + .5, 0, hell(f, (x + z) % 2 ? .03 : -.03));
      const be = K.belag[z][x], gl = (a, c) => (K.belag[c]?.[a] || 0) === be;
      if (be === 1) { boden.boden(x - .5, z - .5, x + .5, z + .5, .012, '#a3264a'); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!gl(x + dx, z + dz)) boden.boden(x + (dx > 0 ? .34 : -.5), z + (dz > 0 ? .34 : -.5), x + (dx < 0 ? -.34 : .5), z + (dz < 0 ? -.34 : .5), .016, '#d9a447'); }
      if (be === 3) { boden.boden(x - .5, z - .32, x + .5, z + .32, .014, '#5c4a35'); boden.boden(x - .5, z - .24, x + .5, z + .24, .018, '#8a6f4d'); }
      for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (wandArt(x + dx, z + dz) && !offen(x + dx, z + dz)) {
        const nx = -dx, nz = -dz, s = .5, q = dz ? 1 : 0, c = r.wand, y1 = .42;
        const ecke = (t, y, v = 0) => q ? [x + t, y, z + dz * s + nz * v] : [x + dx * s + nx * v, y, z + t], von = (dz < 0 || dx > 0) ? -.5 : .5, bis = -von;
        b.flaeche(ecke(von, y1), ecke(bis, y1), ecke(bis, WH), ecke(von, WH), [nx, .25, nz], c); b.flaeche(ecke(von, 0), ecke(bis, 0), ecke(bis, y1), ecke(von, y1), [nx, .25, nz], hell(c, -.13)); b.flaeche(ecke(von, y1 - .03, .012), ecke(bis, y1 - .03, .012), ecke(bis, y1 + .05, .012), ecke(von, y1 + .05, .012), [nx, .3, nz], '#fff0d2');
      }
    } else if (!offen(x, z)) {
      b.boden(x - .5, z - .5, x + .5, z + .5, WH, schiff ? '#1f3f63' : '#20303f');
      for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (!wandArt(x + dx, z + dz)) b.boden(x + (dx > 0 ? .38 : -.5), z + (dz > 0 ? .38 : -.5), x + (dx < 0 ? -.38 : .5), z + (dz < 0 ? -.38 : .5), WH + .012, '#fff0d2');
    }
  }
  // Außenwände
  if (!schiff) { const aus = '#d9a066'; for (const [p, n] of [[[[-.5, H - .5], [B - .5, H - .5]], [0, .2, 1]], [[[B - .5, -.5], [-.5, -.5]], [0, .2, -1]], [[[-.5, -.5], [-.5, H - .5]], [-1, .2, 0]], [[[B - .5, H - .5], [B - .5, -.5]], [1, .2, 0]]]) { const [a, c] = p; b.flaeche([a[0], -.2, a[1]], [c[0], -.2, c[1]], [c[0], WH, c[1]], [a[0], WH, a[1]], n, aus); } }
  // Nasse Stellen
  const nass = new T.Group(); for (let z = 0; z < H; z++) for (let x = 0; x < B; x++) if (K.belag[z][x] === 2) { const m = new T.Mesh(new T.CircleGeometry(.52, 18), new T.MeshBasicMaterial({ color: '#58b9d8', transparent: true, opacity: .75, depthWrite: false })); m.rotation.x = -PI / 2; m.scale.y = 1.15; m.position.set(x, .02, z); nass.add(m); }
  // Möbel
  const M = {
    theke: (w, d) => b.add('box', '#8a4b2a', 0, .36, 0, w - .1, .72, d - .3).add('box', '#fff0d2', 0, .76, 0, w, .08, d - .15),
    saeule: () => b.add('box', '#fff0d2', 0, .08, 0, .84, .16, .84).add('rohr', '#ffe3b0', 0, .8, 0, .58, 1.35, .58).add('box', '#fff0d2', 0, 1.52, 0, .8, .14, .8),
    automat: () => b.add('box', '#e8375c', 0, .8, 0, .84, 1.6, .74).add('box', '#8fe3ef', -.1, .98, .37, .5, .8, .04, { l: .02 }).add('box', '#fff', .28, 1, .38, .14, .5, .04, { l: .01 }).add('box', '#ffc93c', -.22, .8, .4, .14, .16, .03, { l: 0 }).add('box', '#7cb518', .02, 1.15, .4, .14, .16, .03, { l: 0 }).add('box', AKZENT, -.18, 1.15, .4, .14, .16, .03, { l: 0 }).add('box', '#1c1526', -.1, .3, .38, .5, .16, .03, { l: 0 }),
    bank: (w, d) => b.add('box', '#b5532f', 0, .38, 0, w - .15, .14, .56).add('box', TINTE, -w / 2 + .3, .16, 0, .1, .32, .46, { l: 0 }).add('box', TINTE, w / 2 - .3, .16, 0, .1, .32, .46, { l: 0 }),
    pflanze: () => { b.add('topf', '#d8622f', 0, .24, 0, .54, .48, .54); for (let i = 0; i < 7; i++) { const a = i * 2.4; b.add('kugel', i % 2 ? '#3f9a4f' : '#2c7d46', Math.cos(a) * .2, .72 + i * .11, Math.sin(a) * .2, .44, .3, .44, { l: .025 }); } },
    windfang: (w, d) => b.add('box', '#7fc9cf', 0, .72, 0, .12, 1.44, d).add('box', '#fff0d2', 0, 1.46, 0, .2, .09, d).add('box', '#fff0d2', 0, .06, 0, .2, .12, d),
    regal: (w, d) => { b.add('box', '#7a4a2b', 0, .72, -.05, w - .06, 1.44, .56); const f = ['#e8375c', '#19b5a5', '#ffc93c', '#3f7de0', '#fff0d2', AKZENT]; for (let e = 0; e < 3; e++) for (let i = 0; i < w * 3; i++) b.add(i % 3 ? 'box' : 'kugel', f[(i * 5 + e * 2) % 6], -w / 2 + .22 + i * (w - .4) / (w * 3 - 1), .28 + e * .44, .27, .2, .26, .12, { l: .014 }); },
    statue: () => b.add('box', '#c9b79a', 0, .22, 0, .8, .44, .8).add('glocke', '#fbf3e0', 0, .82, 0, .46, .76, .4).add('kugel', '#fbf3e0', 0, 1.36, 0, .34, .4, .34).add('rohr', '#fbf3e0', .26, 1.2, .04, .12, .56, .12, { rz: -.9 }).add('rohr', '#fbf3e0', -.24, .98, .06, .12, .36, .12, { rz: -.5 }),
    truemmer: (w, d) => b.add('rohr', '#fbf3e0', 0, .27, -.1, .5, 1.3, .5, { rx: PI / 2, rz: .1 }).add('box', '#e8d9b8', .02, .2, .72, .56, .36, .4, { ry: .4 }),
    brunnen: () => { b.add('rohr', '#fbf3e0', 0, .2, 0, 2.86, .4, 2.86).add('rohr', '#4cb8dc', 0, .41, 0, 2.5, .04, 2.5, { l: 0 }).add('glocke', '#fbf3e0', 0, .75, 0, .7, .8, .7).add('topf', '#fbf3e0', 0, 1.2, 0, 1.3, .22, 1.3).add('rohr', '#7fd6ee', 0, 1.32, 0, 1.1, .03, 1.1, { l: 0 }).add('kugel', '#19b5a5', 0, 1.62, 0, .7, .46, .36).add('kegel', '#19b5a5', -.42, 1.72, 0, .3, .32, .1, { rz: 1 }).add('kugel', '#fff', .2, 1.7, .15, .12, .12, .08, { l: .015 }).add('kugel', TINTE, .22, 1.7, .2, .05, .06, .03, { l: 0 }); },
    stellwand: (w, d) => { b.add('box', '#fff0d2', 0, .74, 0, Math.max(.24, w - .1), 1.48, Math.max(.24, d - .1)); if (w > d) { [['#e8375c', '#ffc93c'], ['#3f7de0', '#fff0d2'], ['#7cb518', '#e8375c']].forEach((c, i) => b.add('box', '#ffc93c', i - 1, .85, .52, .7, .6, .05, { l: .02 }).add('box', c[0], i - 1, .85, .55, .56, .46, .02, { l: 0 }).add('kugel', c[1], i - 1, .85, .56, .26, .26, .02, { l: 0 })); } else for (const s of [-1, 1]) b.add('box', '#ffc93c', s * .5, .85, 0, .05, .7, 1, { l: .02 }).add('box', s > 0 ? '#19b5a5' : '#a24bd1', s * .53, .85, 0, .02, .54, .84, { l: 0 }); },
    kisten: (w, d) => { const k = (x, y, z, s, r) => b.add('box', '#c98b4a', x, y + s / 2, z, s, s, s, { ry: r }).add('box', '#8d5a2b', x, y + s / 2, z, s + .02, .1, s + .02, { ry: r, l: 0 }); if (w > d) { k(-.5, 0, 0, .86, .05); k(.48, 0, 0, .8, -.08); k(-.1, .86, 0, .66, .3); } else { k(0, 0, -.5, .86, .05); k(0, 0, .48, .8, -.08); k(0, .82, .1, .66, .3); } },
    palette: () => b.add('box', '#b27a42', 0, .1, 0, 1.8, .14, .84).add('box', '#e9dfc6', -.36, .36, 0, .7, .38, .6).add('box', '#e9dfc6', .45, .3, .05, .5, .28, .5, { ry: .3 }),
    pult: () => { b.add('box', '#31445e', 0, .36, .05, 3.9, .72, .7).add('box', '#9fb4cc', 0, .74, .1, 3.96, .06, .8); for (let i = 0; i < 4; i++) b.add('box', TINTE, -1.45 + i * .8, 1.06, -.2, .7, .5, .1).add('box', ['#6fe3d2', '#8fd0ff', '#6fe3d2', '#ffd36b'][i], -1.45 + i * .8, 1.06, -.14, .58, .38, .02, { l: 0 }); b.add('box', AKZENT, 1.6, .8, .15, .36, .06, .3, { l: .02 }).add('kugel', '#e01e3c', 1.6, .86, .15, .16, .12, .16, { l: .015 }); },
    schreibtisch: () => b.add('box', '#6b3520', 0, .34, 0, 1.8, .68, .76).add('box', '#8f4a2c', 0, .71, 0, 1.96, .08, .9).add('box', '#fff', -.45, .77, .1, .36, .02, .46, { ry: .2, l: .012 }).add('box', '#e01e3c', .5, .82, 0, .3, .13, .26, { l: .02 }).add('rohr', '#e01e3c', .5, .93, 0, .09, .42, .09, { rx: PI / 2, l: .02 }).add('glocke', '#3f9a4f', -.05, 1.02, -.25, .36, .2, .36).add('rohr', '#ffc93c', -.05, .86, -.25, .06, .26, .06, { l: .012 }),
    kessel: () => { b.add('rohr', '#c04a2b', 0, .8, 0, 1.5, 1.6, 1.5).add('halb', '#c04a2b', 0, 1.6, 0, 1.5, .7, 1.5).add('rohr', '#ffb02e', 0, .55, .74, .5, .1, .5, { rx: PI / 2 }).add('box', TINTE, 0, .55, .81, .34, .05, .02, { l: 0 }).add('rohr', '#d9b38c', -.95, 1.1, -.4, .2, 2, .2).add('rohr', '#fff', .3, 1.2, .72, .26, .08, .26, { rx: PI / 2 }); },
    schaltschrank: () => { b.add('box', '#9fb4a8', 0, .75, 0, .8, 1.5, 1.86); for (let i = 0; i < 6; i++) b.add('box', ['#7dffcf', AKZENT, '#ffe08a'][i % 3], (i % 2 ? .41 : -.41), .5 + (i % 3) * .3, -.5 + i * .2, .03, .1, .1, { l: 0 }); },
    putzwagen: () => b.add('box', '#ffc93c', 0, .34, 0, .74, .4, .5).add('topf', '#3f7de0', -.12, .66, 0, .36, .3, .36).add('rohr', '#c98b4a', .2, .85, 0, .06, 1.1, .06, { rz: -.2, l: .015 }).add('kugel', TINTE, -.26, .08, .2, .16, .16, .08, { l: 0 }).add('kugel', TINTE, .26, .08, .2, .16, .16, .08, { l: 0 }),
    podest: () => b.add('rohr', '#fff0d2', 0, .16, 0, .96, .32, .96).add('rohr', AKZENT, 0, .35, 0, .84, .07, .84, { l: .02 }).add('rohr', '#fff0d2', 0, .4, 0, .66, .05, .66, { l: 0 }),
  };
  if (schiff) Object.assign(M, SB.moebel(b));
  for (const m of K.moebel) { b.ort(m.x + (m.b - 1) / 2, 0, m.z + (m.t - 1) / 2); M[m.art]?.(m.b, m.t); }
  // Sockel für Beute
  for (const s of K.beute) if (!s.wand) { b.ort(s.x, 0, s.z); if (s.art === 'staffelei') b.add('rohr', '#8a4b2a', -.2, .5, .05, .06, 1, .06, { rz: -.15, l: .015 }).add('rohr', '#8a4b2a', .2, .5, .05, .06, 1, .06, { rz: .15, l: .015 }); else b.add('box', '#fff0d2', 0, .28, 0, .7, .56, .7).add('box', ['juwel', 'tresor', 'salon', 'schatz'].includes(K.raumBei(s.x, s.z).id) ? '#5b2a6e' : '#c23350', 0, .58, 0, .74, .06, .74, { l: .02 }); }
  // Verstecke
  for (const v of K.verstecke) { b.ort(v.x, 0, v.z); SB.versteck[v.art]?.(b);
    if (v.art === 'schrank') b.add('box', '#3f8f86', 0, .8, -.02, .86, 1.6, .74).add('box', '#2f6f69', 0, .8, .37, .04, 1.4, .03, { l: 0 }).add('kugel', '#ffc93c', .1, .8, .4, .08, .08, .06, { l: .01 }).add('kugel', '#ffc93c', -.1, .8, .4, .08, .08, .06, { l: .01 });
    if (v.art === 'vorhang') { b.add('rohr', '#ffc93c', 0, 1.62, 0, .07, 1, .07, { rz: PI / 2, l: .02 }); for (let i = 0; i < 5; i++) b.add('rohr', i % 2 ? '#7a2a86' : '#93379f', -.36 + i * .18, .8, i % 2 ? .05 : -.05, .22, 1.56, .3); }
    if (v.art === 'sarkophag') b.add('box', '#d9a13c', 0, .3, 0, .8, .6, .92).add('kugel', '#2d6fb0', 0, .66, -.22, .46, .2, .4).add('kugel', '#f0c060', 0, .7, -.2, .3, .2, .28, { l: .015 }).add('box', '#2d6fb0', 0, .62, .22, .5, .06, .3, { l: .02 });
    if (v.art === 'kiste') b.add('box', '#c98b4a', 0, .32, 0, .84, .64, .78).add('box', '#8d5a2b', 0, .68, -.03, .9, .09, .84, { rx: -.06 });
    if (v.art === 'staender') { b.add('rohr', TINTE, 0, 1.3, 0, .06, .95, .06, { rz: PI / 2, l: .015 }); ['#e8375c', '#ffc93c', '#19b5a5', '#3f7de0'].forEach((f, i) => b.add('box', f, -.33 + i * .22, .8, 0, .17, .95, .6)); } }
  for (const s of K.schaechte) { b.ort(s.x, 0, s.z); b.add('box', '#aab6c2', 0, .04, 0, .74, .08, .74); for (let i = -2; i < 3; i++) b.add('box', '#2a3440', 0, .085, i * .13, .56, .02, .06, { l: 0 }); }
  const u = new Bau();
  if (schiff) SB.umgebung(b, u, K); else {
  // Wandtafeln und Kleinkram
  b.ort(1, 0, 5); b.add('box', '#8a5a2c', -.44, .85, 0, .08, .5, .6); b.ort(32, 0, 1); b.add('box', '#fff0d2', 0, .95, -.46, .84, .62, .06).add('box', '#fff', 0, .95, -.42, .72, .5, .02, { l: 0 }); for (let i = 0; i < 4; i++) b.add('box', '#e01e3c', -.24 + i * .16, .97, -.405, .09, .2, .01, { l: 0 });
  b.ort(10, 0, 1); b.add('box', '#ffc93c', 0, .85, -.42, .7, .8, .14).add('box', TINTE, 0, .85, -.34, .1, .34, .02, { l: 0 }).add('box', '#e01e3c', .22, .7, -.3, .1, .22, .1, { l: .015 });
  b.ort(1, 0, 27); b.add('box', '#19b5a5', 0, .28, 0, .7, .56, .7); b.ort(1, 0, 22); b.add('box', '#7a4a2b', 0, .28, 0, .7, .56, .6).add('kegel', '#ffc93c', .1, .9, 0, .6, .66, .6, { rz: 2.2 }).add('rohr', TINTE, -.08, .6, 0, .44, .05, .44, { l: 0 });
  b.ort(2, 0, 2); b.add('rohr', '#3c434d', 0, .03, 0, 1, .06, 1).add('ring', '#ffc93c', 0, .06, 0, .9, .9, .3, { rx: PI / 2, l: 0 }); b.ort(42, 0, 2); b.add('rohr', '#d9c08a', 0, 1.6, 0, .07, 3.2, .07, { l: .02 }); // Seil unterm Oberlicht
  b.ort(18, 0, 7); for (const [x, z] of [[0, -.42], [0, 4.42], [8, -.42], [8, 4.42], [-.18, 2], [8.18, 2]]) b.add('box', '#3b3b45', x, .5, z, .16, 1, .16, { l: .02 }).add('kugel', '#ff2e55', x, 1.03, z, .16, .16, .16, { l: .015 }); b.ort(41, 0, 13); for (const z of [-.42, 8.42]) b.add('box', '#3b3b45', 0, .5, z, .16, 1, .16, { l: .02 }).add('kugel', '#ff2e55', 0, 1.03, z, .16, .16, .16, { l: .015 });
  // Bilder an Nordwänden als Dekor
  [[33, 13, '#e8375c'], [40, 13, '#7cb518'], [2, 13, AKZENT], [5, 13, '#3f7de0'], [16, 24, '#19b5a5'], [18, 24, '#ffc93c'], [27, 24, '#a24bd1'], [19, 13, '#e8375c'], [40, 9, '#ffc93c'], [6, 9, '#a24bd1'], [17, 7, '#ffc93c'], [27, 7, '#19b5a5'], [2, 24, '#ffc93c'], [10, 24, '#e8375c'], [35, 23, '#3f7de0']].forEach(([x, z, f], i) => { b.ort(x, 0, z - .46); b.add('box', i % 2 ? '#ffc93c' : '#fff0d2', 0, .84, 0, .62, .56, .06, { l: .02 }).add('box', f, 0, .84, .035, .48, .42, .01, { l: 0 }).add(i % 3 ? 'kugel' : 'stein', i % 2 ? '#fff0d2' : TINTE, i % 2 ? .06 : -.05, .82, .04, .22, .22, .01, { l: 0 }); });
  b.basis = null;
  // Umgebung
  u.boden(-60, -50, 105, 85, -.22, NACHT); u.boden(-60, H + 4.5, 105, H + 10.5, -.2, '#22303d'); for (let x = -56; x < 100; x += 5) u.boden(x, H + 7.3, x + 2.4, H + 7.6, -.18, '#fff0d2'); u.boden(19.5, H - .5, 24.5, H + 4.5, -.19, '#e0b67c'); u.boden(B - .5, 26, 105, 31, -.2, '#22303d'); u.boden(-2.4, -2.4, B + 1.4, H + 1.4, -.205, '#17535c');
  const baum = (x, z, s) => { u.ort(x, -.2, z); u.add('rohr', '#7a4a2b', 0, .5 * s, 0, .3 * s, s, .3 * s).add('kugel', '#1d7a68', 0, 1.7 * s, 0, 1.9 * s, 1.8 * s, 1.9 * s, { l: .05 }).add('kugel', '#2a9680', -.25 * s, 2.2 * s, -.2 * s, 1.1 * s, .9 * s, 1.1 * s, { l: 0 }); };
  for (let i = 0; i < 60; i++) { const a = i * 2.399, r = 6 + (i * 37 % 100) / 10, k = i % 4; const x = k < 2 ? -4 + (i * 53 % 100) / 100 * (B + 8) : k === 2 ? -r : B - 1 + r, z = k === 0 ? -3 - r * .7 : k === 1 ? H + 12 + r * .8 : -4 + (i * 71 % 100) / 100 * (H + 6); if (z > H + 2.5 && z < H + 12.5 || (x > B && z > 23 && z < 33.5)) continue; baum(x, z, .8 + (i * 13 % 10) / 14); }
  for (const x of [10, 17, 27, 34]) { u.ort(x, -.2, H + 3); u.add('rohr', TINTE, 0, 1, 0, .12, 2, .12).add('kugel', '#fff2b8', 0, 2.1, 0, .5, .5, .5, { l: .03 }); } u.basis = null; }
  const g = new T.Group(), bo = boden.netz({ schatten: false }), al = b.netz({ mat: F.matFlach }), um = u.netz({ mat: F.matFlach }); g.add(bo, al, um, nass); if (schiff) { g.wasser = SB.wasser(); g.wasser.position.set(22, -2.3, -8); g.add(g.wasser); } return g;
}
function baueWagen() {
  const b = new Bau(); b.add('box', AKZENT, -.35, .85, 0, 2.5, 1.2, 1.4).add('box', AKZENT, 1.25, .62, 0, .9, .74, 1.36).add('box', '#bfeaff', 1.02, 1.12, 0, .3, .5, 1.2, { rz: .3 }).add('box', '#fff0d2', -.35, .9, .705, 2.1, .5, .02, { l: 0 }).add('box', '#fff0d2', -.35, .9, -.705, 2.1, .5, .02, { l: 0 }).add('kugel', '#fff2b8', 1.72, .6, .45, .12, .24, .24, { l: .02 }).add('kugel', '#fff2b8', 1.72, .6, -.45, .12, .24, .24, { l: .02 });
  for (const [x, z] of [[-1, .68], [-1, -.68], [1, .68], [1, -.68]]) b.add('rohr', TINTE, x, .3, z, .6, .2, .6, { rx: PI / 2, l: .02 }).add('rohr', '#fff0d2', x, .3, z * 1.12, .26, .08, .26, { rx: PI / 2, l: 0 }); return b.netz();
}

/* ---------- Lichtkegel ---------- */
const kegelMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { f: { value: new T.Color() }, nah: { value: 4 }, weit: { value: 7 }, m: { value: 0 }, mitte: { value: new T.Vector2() } },
  vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform vec3 f; uniform float nah, weit, m; uniform vec2 mitte; varying vec2 p;
    void main(){ float d = distance(p, mitte); vec2 r = mat2(.7071,-.7071,.7071,.7071) * p * 4.2; float punkt = step(length(fract(r) - .5), mix(.42, .2, smoothstep(nah, weit, d)));
      float a = d < nah ? .5 : .62 * punkt; if (abs(d - nah) < .05) a = .85; if (d < m * weit) a = max(a, .74); gl_FragColor = vec4(f, a); }` });
class Kegel {
  constructor(sz) { this.n = 30; const g = this.g = new T.BufferGeometry(); this.p = new Float32Array((this.n + 2) * 3); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); const i = []; for (let k = 1; k <= this.n; k++) i.push(0, k + 1, k); g.setIndex(i); this.netz = new T.Mesh(g, kegelMat()); this.netz.frustumCulled = false; this.netz.renderOrder = 2; sz.add(this.netz); }
  setze(sim, x, z, w, breite, weit, nah, farbe, meter) {
    const p = this.p, u = this.netz.material.uniforms; p[0] = x; p[1] = .035; p[2] = z;
    for (let k = 0; k <= this.n; k++) { const a = w - breite + 2 * breite * k / this.n, dx = Math.cos(a), dz = Math.sin(a), d = Math.min(weit, sim.strahl(x, z, dx, dz, weit) + .04), q = (k + 1) * 3; p[q] = x + dx * d; p[q + 1] = .035; p[q + 2] = z + dz * d; }
    this.g.attributes.position.needsUpdate = true; u.mitte.value.set(x, z); u.nah.value = nah; u.weit.value = weit; u.m.value = meter; u.f.value.set(farbe); this.netz.visible = true;
  }
}

/* ---------- Welt ---------- */
class Welt {
  constructor(leinwand, einst) {
    this.leinwand = leinwand; this.r = new T.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.kam = new T.PerspectiveCamera(36, 1, .5, 160); this.zoom = 1; this.ziel = new T.Vector3(22, 0, 26); this.versatz = new T.Vector3(); this.wackel = 0; this.figuren = {}; this.qualitaet(einst.grafik); this.titelBauen(); this.uhr = 0; this.ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  qualitaet(q) { this.sparsam = q === 'sparsam'; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.sparsam ? 1 : 2)); F.raster.value = 4.6 * this.r.getPixelRatio(); for (const s of [this.sonne, this.tSonne]) if (s) { s.shadow.mapSize.setScalar(this.sparsam ? 1024 : 2048); s.shadow.map?.dispose(); s.shadow.map = null; } this.groesse(); }
  /* Ruckelt es länger, wird die Auflösung in kleinen Schritten gesenkt */
  fluessig(dt) {
    if (dt <= 0 || dt >= .1) return; this.mittel = (this.mittel || dt) * .97 + dt * .03; this.ruckel = this.mittel > 1 / 40 ? (this.ruckel || 0) + dt : 0;
    if (this.ruckel > 2.5 && this.r.getPixelRatio() > .75) { this.ruckel = 0; this.mittel = 1 / 60; this.r.setPixelRatio(Math.max(.75, this.r.getPixelRatio() * .8)); F.raster.value = Math.max(3.6, 4.6 * this.r.getPixelRatio()); this.groesse(); }
  }
  groesse() { const w = this.leinwand.clientWidth || innerWidth, h = this.leinwand.clientHeight || innerHeight; this.b = w; this.h = h; this.r.setSize(w, h, false); this.kam.aspect = w / h; this.kam.updateProjectionMatrix(); }
  licht(sz, weit) { sz.add(new T.HemisphereLight('#fff1dc', '#3a6f86', 1.75)); const s = new T.DirectionalLight('#fff4e0', 2.3); s.castShadow = true; Object.assign(s.shadow.camera, { left: -weit, right: weit, top: weit, bottom: -weit, near: 1, far: 70 }); s.shadow.mapSize.setScalar(this.sparsam ? 1024 : 2048); s.shadow.bias = -.0012; s.shadow.normalBias = .03; sz.add(s, s.target); return s; }

  /* Titelbild: orange Scheibe, Riesendiamant, das Team schleicht vorbei */
  titelBauen() {
    const s = this.tSz = new T.Scene(); s.background = new T.Color('#0f4a55'); this.tKam = new T.PerspectiveCamera(30, 1, .1, 80); this.tSonne = this.licht(s, 12); this.tSonne.position.set(-6, 11, 9);
    this.sonnenScheibe = new T.Mesh(new T.CircleGeometry(4.5, 72), new T.MeshBasicMaterial({ color: AKZENT })); this.sonnenScheibe.position.set(0, 3.1, -5); s.add(this.sonnenScheibe);
    const b = new Bau(); b.boden(-40, -4.9, 40, 24, 0, '#1a6a72'); for (let i = -20; i < 20; i++) for (let k = -2; k < 14; k++) if ((i + k) % 2) b.boden(i * 1.6, k * 1.6, i * 1.6 + 1.6, k * 1.6 + 1.6, .004, '#1e7780');
    b.add('box', '#fff0d2', 0, .3, -2, 2.6, .6, 1.9).add('box', '#c23350', 0, .68, -2, 2.2, .18, 1.6).add('rohr', '#ffc93c', 0, .86, -2, 1.3, .2, 1.3);
    for (const x of [7.2]) b.add('box', '#fff0d2', x, .2, -3, 1.5, .4, 1.5).add('rohr', '#ffe3b0', x, 3.4, -3, 1.05, 6.4, 1.05); for (const x of [-1.9, 1.9]) b.add('rohr', '#ffc93c', x, .5, -.7, .14, 1, .14).add('kugel', '#ffc93c', x, 1.05, -.7, .24, .24, .24); b.add('rohr', '#c23350', 0, .86, -.7, .1, 3.7, .1, { rz: PI / 2 }); s.add(b.netz());
    this.tDia = F.brillant(1.5); this.tDia.position.set(0, 2.5, -2); s.add(this.tDia);
    this.tTeam = TEAM.map((t, i) => { const f = F.figur(t); f.x0 = i * 9.6 / TEAM.length; f.position.z = 1.1 + (i % 2) * .5; f.scale.setScalar(1.15); s.add(f); return f; });
    this.tWache = F.figur({ ...Coup.Karten.museum.wachen[0], art: 'wache' }); this.tWache.scale.setScalar(1.25); this.tWache.position.set(4.7, 0, -1.8); s.add(this.tWache);
    this.funkeln = []; const st = new T.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, r = i % 2 ? .1 : .5; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } this.sternGeo = new T.ShapeGeometry(st);
    for (const [x, y] of [[-1.25, 3.3], [1.35, 2.8], [.5, 3.55]]) { const m = new T.Mesh(this.sternGeo, new T.MeshBasicMaterial({ color: '#fff' })); m.position.set(x, y, -.6); s.add(m); this.funkeln.push(m); }
  }
  zeigeTitel(dt) {
    this.uhr += dt; const t = this.ruhig ? 1.2 : this.uhr, hoch = this.b / this.h < .95; this.tDia.rotation.y = t * .5; const breit = 9.6;
    this.tTeam.forEach((f, i) => { const x = ((f.x0 + t * .55) % breit) - breit / 2; f.position.x = x; F.bewegeFigur(f, this.ruhig ? 0 : 1, dt, { schleich: true }); const r = Math.min(1, (breit / 2 - Math.abs(x)) * 2.2); f.scale.setScalar(1.15 * Math.max(.001, r)); });
    this.tWache.rotation.y = -(PI * .5 + Math.sin(t * .6) * .7) + PI; F.bewegeFigur(this.tWache, 0, dt); this.funkeln.forEach((m, i) => { m.scale.setScalar(Math.max(0, Math.sin(t * 2 + i * 2.1)) * 1.1); m.rotation.z = t * .4; });
    const a = this.b / this.h; this.tKam.aspect = a; if (hoch) { const h = Math.min(28, 13.6 / a), y = 7.1 - h / 2; this.tKam.position.set(0, 3.2, 25); this.tKam.lookAt(0, y, 0); this.tKam.fov = 2 * Math.atan(h / 2 / 25) * 180 / PI; } else { this.tKam.fov = 30; const v = a > 1.9 ? -4.6 : -3.1 * a / 1.7; this.tKam.position.set(v, 3.3, 16); this.tKam.lookAt(v, 2.75, 0); } this.tKam.updateProjectionMatrix(); this.r.render(this.tSz, this.tKam);
  }
  /* Porträts fürs Menü aus den 3D-Figuren */
  portraets() {
    const c = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new T.Scene(), k = new T.PerspectiveCamera(24, 1, .1, 20), aus = {}, pr = F.raster.value; r.setSize(220, 220, false); F.raster.value = 5;
    s.add(new T.HemisphereLight('#fff1dc', '#5a7f96', 1.9)); const l = new T.DirectionalLight('#fff4e0', 2.2); l.position.set(3, 4, 3); s.add(l); k.position.set(3.1, 1.75, 1.15); k.lookAt(0, 1.07, 0);
    for (const t of [...TEAM, ...Coup.Orte.flatMap(o => Coup.Karten[o].wachen), ...Coup.Nebenrollen]) { const f = F.figur(t.rolle || t.zivil ? t : { ...t, art: 'wache' }); F.bewegeFigur(f, 0, 0); if (f.mops) { f.scale.setScalar(1.45); f.position.set(-.15, .42, .1); } s.add(f); r.render(s, k); aus[t.id] = c.toDataURL('image/png'); s.remove(f); }
    k.position.set(3.4, 1.3, 2.6); k.lookAt(0, 0, 0); for (const [id, n] of [['dia', F.brillant(.72)], ['schwein', SB.schwein(.52)]]) { s.add(n); r.render(s, k); aus[id] = c.toDataURL('image/png'); s.remove(n); } F.raster.value = pr; r.dispose(); r.forceContextLoss(); return aus;
  }

  /* Neue Mission aufbauen */
  starte(sim) {
    this.sim = sim; if (this.sz) { this.sz.remove(this.bau); this.sz.traverse(o => { if (o.geometry && o.geometry !== this.sternGeo && o.geometry !== this.staubGeo) o.geometry.dispose(); }); this.sonne.shadow.map?.dispose(); }
    const K = sim.K, schiff = K.id === 'schiff', s = this.sz = new T.Scene(); s.background = new T.Color(schiff ? '#0e3f55' : NACHT); this.sonne = this.licht(s, 15); this.bau = (this.bauten ||= {})[K.id] ||= baueOrt(K); s.add(this.bau);
    this.wagen = schiff && !SB.boot[sim.o.eingang][4] ? SB.schlauchboot() : baueWagen(); const wp = schiff ? null : { haupt: [26, H + 5.8, 0], rampe: [B + 4, 28.6, 0], kanal: [-4.5, 3, PI / 2], dach: [B + 3.4, 4, PI / 2] }[sim.o.eingang]; if (wp) { this.wagen.position.set(wp[0], -.2, wp[1]); this.wagen.rotation.y = wp[2]; } else { const p = SB.boot[sim.o.eingang]; this.wagen.position.set(p[0], p[1], p[2]); this.wagen.rotation.y = p[3]; } s.add(this.wagen);
    this.team = sim.team.map(m => { const f = F.figur(m); s.add(f); const o = m.id === 'maske' ? F.figur({ art: 'wache', id: 'hilde', farbe: '#2b5c8a', haar: m.haar, haut: m.haut }) : null; if (o) { o.visible = false; s.add(o); } f.kostuem = o;
      const r = new T.Mesh(new T.RingGeometry(.36, .47, 28), new T.MeshBasicMaterial({ color: m.farbe, transparent: true, opacity: .95, depthWrite: false })); r.rotation.x = -PI / 2; r.renderOrder = 3; s.add(r); f.ring = r; const n = new Bau(); for (let i = 0; i < 4; i++) n.add('ring', '#fff', 0, .2 + i * .33, 0, 1.15 - i * .2, 1.15 - i * .2, .4, { rx: PI / 2, l: .015 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; n.add('rohr', '#fff', Math.cos(a) * .36, .72, Math.sin(a) * .36, .04, 1.42, .04, { rz: Math.cos(a) * .26, rx: -Math.sin(a) * .26, l: .012 }); } f.netz = n.netz(); f.netz.visible = false; s.add(f.netz);
      f.dia = schiff ? SB.schwein(.24) : F.brillant(.34); f.dia.visible = false; s.add(f.dia); return f; });
    this.wachen = sim.wachen.map(g => { const f = F.figur({ ...g, art: 'wache', haar: { bruno: '#4a2c1a', hilde: '#d9a13c', knut: '#c8b8a0', elfie: '#1c1526', jost: '#b5532f', wanda: '#7a3b1d' }[g.id] || g.haar, haut: { hilde: '#8d5a3b', jost: '#c98a5e' }[g.id] || g.haut }); s.add(f); f.kegel = new Kegel(s); return f; });
    for (const e of sim.wachen) if (e.sitzt) { const st = new Bau().add('box', '#c23350', 0, .3, 0, .5, .12, .5).add('box', '#c23350', -.24, .6, 0, .1, .6, .5).add('rohr', TINTE, 0, .13, 0, .1, .26, .1, { l: 0 }).netz(); st.position.set(e.weg[0][0], 0, e.weg[0][1]); st.rotation.y = -e.basis; s.add(st); }
    this.kameras = sim.kameras.map(k => { const g = new T.Group(), b = new Bau().add('box', '#fff0d2', .1, 0, 0, .44, .24, .26).add('rohr', '#1c1526', .36, 0, 0, .18, .12, .18, { rz: PI / 2, l: .015 }).add('kugel', '#e01e3c', .06, .15, 0, .08, .08, .08, { l: .01 }); g.add(b.netz()); g.position.set(k.x, 1.72, k.z); s.add(g); g.kegel = new Kegel(s); return g; });
    this.laser = sim.laser.map(l => { const g = new T.Group(), lg = Math.hypot(l.x1 - l.x0, l.z1 - l.z0) + .8, quer = l.x0 === l.x1; for (const y of [.35, .7, 1]) { const m = new T.Mesh(new T.BoxGeometry(quer ? .055 : lg, .055, quer ? lg : .055), new T.MeshBasicMaterial({ color: '#ff2e55' })); m.position.y = y; g.add(m); } const gl = new T.Mesh(new T.PlaneGeometry(quer ? .5 : lg, quer ? lg : .5), new T.MeshBasicMaterial({ color: '#ff2e55', transparent: true, opacity: .4, depthWrite: false })); gl.rotation.x = -PI / 2; gl.position.y = .03; g.add(gl); g.glanz = gl; g.position.set((l.x0 + l.x1) / 2, 0, (l.z0 + l.z1) / 2); s.add(g); return g; });
    this.tueren = {}; for (const t of sim.tueren) if (t.art !== 'bogen' && !(schiff && t.art === 'aussen')) this.tueren[t.id] = this.baueTuer(t, s);
    this.beute = sim.beute.map(b => { const n = F.beuteStueck(new Bau(), b.art === 'staffelei' ? 'bild' : b.art), g = n.netz(); g.position.set(b.x, b.wand ? 0 : b.art === 'staffelei' ? .1 : .6, b.art === 'staffelei' ? b.z + .45 : b.z); s.add(g); if (b.glas) { const q = new T.Mesh(new T.BoxGeometry(.62, .62, .62), new T.MeshBasicMaterial({ color: '#cdf4ff', transparent: true, opacity: .28, depthWrite: false })); q.position.y = .32; g.add(q); g.add(Object.assign(new T.LineSegments(new T.EdgesGeometry(q.geometry), new T.LineBasicMaterial({ color: '#ffffff' })), {})); g.children.at(-1).position.y = .32; } return g; });
    this.dia = schiff ? SB.schwein(.42) : F.brillant(.62); this.dia.position.set(K.schatz.x, 1.05, K.schatz.z); s.add(this.dia); this.falsch = schiff ? SB.schwein(.42, '#ffb8c9', '#ff8fa8') : F.brillant(.62, '#d8f0e0'); this.falsch.position.copy(this.dia.position); this.falsch.visible = false; s.add(this.falsch);
    const rp = K.dinge.find(d => d.id === 'replik'), sp = K.dinge.find(d => d.id === 'schluessel'); this.replik = schiff ? SB.schwein(.24, '#ffb8c9', '#ff8fa8') : F.brillant(.3, '#d8f0e0'); this.replik.position.set(rp.x, .92, rp.z); s.add(this.replik); this.schl = new Bau().add('ring', '#ffc93c', -.3, .92, -.08, .26, .26, .2, { ry: PI / 2, l: .015 }).add('box', '#ffc93c', -.3, .72, -.08, .06, .26, .06, { l: .015 }).netz(); this.schl.position.set(sp.x, 0, sp.z); if (schiff) this.schl.rotation.y = -PI / 2; s.add(this.schl);
    this.robos = sim.roboter.map(() => { const g = SB.roboter(); s.add(g); return g; }); const pz = sim.dinge.find(d => d.art === 'petze'); this.petze = pz ? SB.papagei() : null; if (pz) { this.petze.position.set(pz.x, 0, pz.z); this.petze.ding = pz; s.add(this.petze); }
    this.staub = Array.from({ length: 14 }, () => { const m = new T.Mesh(this.staubGeo ||= new T.CircleGeometry(.16, 12), new T.MeshBasicMaterial({ color: '#fff0d2', transparent: true, depthWrite: false })); m.visible = false; m.rotation.x = -PI / 2; s.add(m); return m; });
    this.affen = []; const tr = new T.CircleGeometry(.11, 10); tr.rotateX(-PI / 2); tr.scale(1.5, 1, .85); this.tritte = new T.InstancedMesh(tr, new T.MeshBasicMaterial({ color: '#2f86a8', transparent: true, opacity: .8, depthWrite: false }), 160); this.tritte.frustumCulled = false; s.add(this.tritte);
    const hw = new T.OctahedronGeometry(.12); hw.scale(1, 1.4, 1); this.hinweise = new T.InstancedMesh(hw, new T.MeshBasicMaterial({ color: AKZENT }), 24); this.hinweise.frustumCulled = false; s.add(this.hinweise); this.hinweisL = new T.InstancedMesh(hw, F.matLinie, 24); this.hinweisL.frustumCulled = false; s.add(this.hinweisL);
    this.pfeil = new Bau().add('kegel', AKZENT, 0, 0, 0, .34, .34, .34, { rx: PI }).netz({ schatten: false }); s.add(this.pfeil); this.zielRing = new T.Mesh(new T.RingGeometry(.2, .3, 24), new T.MeshBasicMaterial({ color: AKZENT, transparent: true, depthWrite: false })); this.zielRing.rotation.x = -PI / 2; this.zielRing.visible = false; s.add(this.zielRing);
    this.wurf = new T.Mesh(new T.RingGeometry(.42, .6, 28), new T.MeshBasicMaterial({ color: AKZENT, transparent: true, depthWrite: false })); this.wurf.rotation.x = -PI / 2; this.wurf.visible = false; s.add(this.wurf);
    this.ringe = Array.from({ length: 14 }, () => { const m = new T.Mesh(new T.RingGeometry(.93, 1, 48), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.visible = false; m.position.y = .05; s.add(m); return m; });
    this.sterne = Array.from({ length: 24 }, () => { const m = new T.Mesh(this.sternGeo, new T.MeshBasicMaterial({ color: '#ffc93c', side: T.DoubleSide, depthTest: false })); m.visible = false; m.renderOrder = 8; s.add(m); return m; });
    if (schiff) this.gitter = SB.gangway(); else { this.gitter = new Bau(); for (let i = 0; i < 6; i++) this.gitter.add('rohr', '#3b3b45', 21.6 + i * .16, .7, 31.75, .06, 1.4, .06, { l: .015 }); for (const y of [.35, .8, 1.25]) this.gitter.add('box', '#3b3b45', 22, y, 31.75, .96, .06, .06, { l: .015 }); this.gitter = this.gitter.netz(); } this.gitter.visible = schiff; this.gitterAn = !schiff; s.add(this.gitter);
    // Lichter-Tupfen
    this.tupfen = new T.Mesh(new T.CircleGeometry(1.6, 32), new T.MeshBasicMaterial({ color: '#fff6c9', transparent: true, opacity: .35, depthWrite: false })); this.tupfen.rotation.x = -PI / 2; this.tupfen.position.set(K.schatz.x, .02, K.schatz.z); s.add(this.tupfen);
    const a = sim.aktiv; this.ziel.set(a.x, 0, a.z); this.versatz.set(0, 0, 0); this.wackel = 0;
  }
  baueTuer(t, s) {
    const g = new T.Group(); g.position.set(t.x, 0, t.z); if (t.art === 'tresor' && t.dreh) g.rotation.y = t.dreh * PI / 180; else if (!t.quer) g.rotation.y = PI / 2; const r = new Bau(); if (t.art !== 'tresor') r.add('box', '#fff0d2', -.47, .7, 0, .1, 1.42, .34, { l: .02 }).add('box', '#fff0d2', .47, .7, 0, .1, 1.42, .34, { l: .02 }); if (r.p.length) g.add(r.netz());
    const fl = new Bau(), f = { tuer: '#c98643', schloss: '#b0352f', code: '#3f6fae', aussen: '#7a3b1d' }[t.art];
    if (t.art === 'tresor') { fl.add('rohr', '#aebccb', 1, .95, 0, 1.9, .24, 1.9, { rx: PI / 2 }).add('rohr', '#7f90a5', 1, .95, .13, 1.5, .06, 1.5, { rx: PI / 2 }).add('ring', '#ffc93c', 1, .95, .24, .8, .8, .5, { l: .02 }); for (let i = 0; i < 3; i++) fl.add('box', '#ffc93c', 1, .95, .24, .72, .07, .07, { rz: i * PI / 3, l: .015 }); for (let i = 0; i < 8; i++) fl.add('kugel', '#e6edf5', 1 + Math.cos(i * PI / 4) * .84, .95 + Math.sin(i * PI / 4) * .84, .14, .11, .11, .08, { l: .012 }); }
    else fl.add('box', f, .42, .62, 0, .84, 1.22, .12).add('kugel', '#ffc93c', .72, .6, .09, .1, .1, .08, { l: .012 }).add('kugel', '#ffc93c', .72, .6, -.09, .1, .1, .08, { l: .012 });
    if (t.art === 'schloss') fl.add('box', '#ffc93c', .42, .75, 0, .26, .26, .18, { l: .02 }).add('box', TINTE, .42, .74, 0, .06, .12, .2, { l: 0 });
    if (t.art === 'code') fl.add('box', '#bfeaff', .42, .78, 0, .3, .34, .17, { l: .02 }).add('box', '#e01e3c', .42, .9, 0, .2, .05, .19, { l: 0 });
    const bl = fl.netz(); bl.position.set(t.art === 'tresor' ? -1 : -.42, 0, t.art === 'tresor' ? .56 : 0); g.add(bl); const k = new Bau().add('kegel', AKZENT, 0, .12, .3, .3, .5, .4, { rx: PI / 2 }).add('kegel', AKZENT, 0, .12, -.3, .3, .5, .4, { rx: -PI / 2 }).netz(); k.visible = false; g.add(k);
    s.add(g); return { g, bl, k, t };
  }
  effekt(x, z, r, farbe) { const m = this.ringe.find(m => !m.visible) || this.ringe[0]; m.visible = true; m.position.x = x; m.position.z = z; m.r = r; m.t = 0; m.material.color.set(farbe); }
  sterneSpruehen(x, y, z, n, farbe = '#ffc93c') { if (this.ruhig) n = 3; for (const m of this.sterne) { if (m.visible) continue; if (n-- <= 0) break; m.visible = true; m.position.set(x, y, z); m.v = [Math.random() * 4 - 2, 2 + Math.random() * 2.5, Math.random() * 4 - 2]; m.t = 0; m.material.color.set(farbe); } }
  staube(x, z) { const m = this.staub.find(m => !m.visible); if (!m) return; m.visible = true; m.t = 0; m.position.set(x, .06, z); }
  aufBild(x, y, z) { const v = (this.v ||= new T.Vector3()).set(x, y, z).project(this.kam); return [(v.x + 1) / 2 * this.b, (1 - v.y) / 2 * this.h, v.z < 1]; }
  /* Bildschirmpunkt auf den Boden */
  boden(px, py, hoehe = 0) { const v = new T.Vector3(px / this.b * 2 - 1, 1 - py / this.h * 2, .5).unproject(this.kam).sub(this.kam.position); const t = (hoehe - this.kam.position.y) / v.y; return t > 0 ? [this.kam.position.x + v.x * t, this.kam.position.z + v.z * t] : null; }

  zeige(dt, pausiert) {
    const S = this.sim, a = S.schau, t = this.uhr += dt, warn = S.alarm;
    S.team.forEach((m, i) => {
      const f = this.team[i], da = m.zustand !== 'raus' && m.zustand !== 'schacht' && m.zustand !== 'versteckt', uni = m.id === 'maske' && m.wirkt > 0; f.visible = da && !uni; f.netz.visible = m.zustand === 'gefangen'; f.netz.position.set(m.x, 0, m.z); f.ring.visible = m.zustand !== 'raus' && m.zustand !== 'schacht';
      const y = m.zustand === 'decke' ? 1.5 : 0; f.hy = (f.hy || 0) + (y - (f.hy || 0)) * Math.min(1, dt * 12); const o = { schleich: m.schleich && !m.renn, renn: m.tempo > 3.4, werkelt: !!m.tut, decke: m.zustand === 'decke', rutscht: m.id === 'turbo' && m.wirkt > 0 && m.tempo > 1, sitzt: m.zustand === 'gefangen' };
      f.position.set(m.x, f.hy, m.z); f.rotation.y = -m.blick; o.freut = m.klein && S.wachen.some(g => g.zustand === 'kuschel' && g.kuschelZu === m.nr); if (!pausiert) { F.bewegeFigur(f, m.tempo, dt, o); if (o.renn && da && !this.sparsam) { f.puff = (f.puff || 0) - dt; if (f.puff <= 0) { f.puff = .16; this.staube(m.x - Math.cos(m.blick) * .25, m.z - Math.sin(m.blick) * .25); } } } if (f.kostuem) { f.kostuem.visible = da && uni; if (uni) { f.kostuem.position.copy(f.position); f.kostuem.rotation.y = -m.blick; if (!pausiert) F.bewegeFigur(f.kostuem, m.tempo, dt); } }
      f.ring.position.set(m.x, .045, m.z); f.ring.scale.setScalar(m === a ? 1.12 + Math.sin(t * 4) * .05 : .85); f.ring.material.color.set(m.entdeckt > .05 && Math.sin(t * 16) > 0 ? '#ff2e55' : m === a ? AKZENT : m.farbe); f.ring.material.opacity = m === a ? 1 : .7;
      f.dia.visible = m.diamant && da; if (m.diamant) { f.dia.position.set(m.x, f.hy + 1.85 + Math.sin(t * 5) * .04, m.z); f.dia.rotation.y = t * 1.5; }
    });
    this.pfeil.visible = a.zustand !== 'raus' && a.zustand !== 'schacht'; this.pfeil.position.set(a.x, (a.diamant ? 2.7 : a.zustand === 'decke' ? 3.3 : 1.95) + Math.sin(t * 4) * .06, a.z);
    S.wachen.forEach((g, i) => { const f = this.wachen[i]; f.position.set(g.x, 0, g.z); f.rotation.y = -g.blick; const sitz = g.sitzt && (g.zustand === 'runde' || g.zustand === 'schlaf') && g.tempo < .1, schlaf = g.zustand === 'schlaf', kusch = g.zustand === 'kuschel'; if (!pausiert) F.bewegeFigur(f, g.tempo, dt, { renn: g.tempo > 2.5, jagd: g.zustand === 'jagd' && g.tempo > 1, sitzt: sitz && (g.schlaeft || Math.abs(Coup.winkelDiff(g.blick, g.weg && g.weg.length === 1 ? g.basis : g.blick)) < .8), schlaeft: schlaf, winkt: kusch && g.tempo < .3 }); if (schlaf || kusch) { f.kegel.netz.visible = false; return; } const farbe = g.zustand === 'jagd' || warn ? '#ff3b4e' : g.zustand !== 'runde' || g.meter > .4 ? '#ff9d1f' : '#fff27a'; f.kegel.setze(S, g.x, g.z, g.blick, SICHT.breite, SICHT.weit, SICHT.nah, farbe, g.meter); });
    S.kameras.forEach((k, i) => { const g = this.kameras[i]; g.rotation.y = -k.blick; if (k.an) g.kegel.setze(S, k.x, k.z, k.blick, KSICHT.breite, KSICHT.weit, KSICHT.weit, k.meter > 0 ? '#ff3b4e' : '#5fe0ff', k.meter); else g.kegel.netz.visible = false; });
    S.laser.forEach((l, i) => { const an = S.laserAn(l), g = this.laser[i], c = l.blinkt && !an ? S.laserPause(l) : 9; g.visible = an || c < .7; g.scale.y = 1; for (const m of g.children) if (m !== g.glanz) { m.visible = an || (c < .7 && Math.sin(t * 40) > 0); } g.glanz.material.opacity = an ? .3 + Math.sin(t * 9) * .08 : .12; });
    for (const id in this.tueren) { const d = this.tueren[id]; if (d.t.art === 'tresor') d.bl.rotation.y = -d.t.auf * 1.9; else d.bl.rotation.y = d.t.auf * 1.45; d.k.visible = d.t.keil > 0; }
    S.beute.forEach((b, i) => this.beute[i].visible = !b.weg); this.dia.visible = !S.diamantWeg; this.falsch.visible = S.diamantWeg && S.tauschOk; this.dia.rotation.y = t * .5; this.dia.position.y = 1.08 + Math.sin(t * 1.6) * .04; this.tupfen.material.opacity = S.diamantWeg ? 0 : .3 + Math.sin(t * 2) * .08;
    this.replik.visible = !S.hatReplik; this.replik.rotation.y = t; this.schl.visible = !S.hatSchluessel; this.gitter.visible = S.gitterZu === this.gitterAn;
    this.robos.forEach((g, i) => { const q = S.roboter[i]; g.position.set(q.x, q.warte > 0 && q.aus <= 0 ? Math.abs(Math.sin(t * 22)) * .05 : 0, q.z); g.rotation.y = -q.blick; g.licht.visible = q.aus <= 0 && (q.ruf <= 0 || Math.sin(t * 24) > 0); g.kreis.visible = q.aus <= 0; g.kreis.material.color.set(q.ruf > 5 ? '#ff3b4e' : AKZENT); g.kreis.material.opacity = .4 + Math.sin(t * 3) * .12; });
    if (this.petze) { const d = this.petze.ding = S.dinge.find(d => d.art === 'petze'), v = this.petze.vogel; this.petze.tuch.visible = !!d.weg; v.visible = !d.weg; const laut = d.cd > 5; v.rotation.z = laut ? Math.sin(t * 30) * .25 : Math.sin(t * 1.7) * .07; v.position.y = 1.02 + (laut ? Math.abs(Math.sin(t * 20)) * .12 : 0); }
    if (this.bau.wasser) { this.bau.wasser.material.uniforms.t.value = this.ruhig ? 1 : t; if (!this.ruhig && this.wagen && !SB.boot[S.o.eingang][4]) { this.wagen.position.y = -2.3 + Math.sin(t * 1.3) * .08; this.wagen.rotation.z = Math.sin(t * 1.1) * .05; } }
    for (const m of this.staub) if (m.visible) { m.t += dt * 2.2; m.position.y += dt * .35; m.scale.setScalar(.5 + m.t * 1.1); m.material.opacity = Math.max(0, .6 * (1 - m.t)); if (m.t >= 1) m.visible = false; }
    while (this.affen.length < S.affen.length) { const n = new Bau().add('kugel', '#a8652f', 0, .3, 0, .34, .4, .3).add('kugel', '#a8652f', .02, .6, 0, .34, .32, .34).add('kugel', '#ffd9a8', .13, .58, 0, .16, .2, .24, { l: 0 }).add('rohr', '#e8375c', 0, .8, 0, .2, .14, .2).add('rohr', '#ffc93c', .24, .34, .13, .3, .04, .3, { rx: PI / 2, l: .015 }).add('rohr', '#ffc93c', .24, .34, -.13, .3, .04, .3, { rx: PI / 2, l: .015 }).netz(); this.sz.add(n); this.affen.push(n); }
    this.affen.forEach((n, i) => { const q = S.affen[i]; n.visible = !!q; if (!q) return; const u = Math.max(0, q.flug) / .6; n.position.set(q.x + (q.vx - q.x) * u, Math.sin(u * PI) * 1.6 + (u ? 0 : Math.abs(Math.sin(t * 14)) * .1), q.z + (q.vz - q.z) * u); n.rotation.y = u ? u * 14 : Math.sin(t * 10) * .4; });
    const M = this.m4 ||= new T.Matrix4(), q = this.q4 ||= new T.Quaternion(), v = this.v3 ||= new T.Vector3(), e = this.e3 ||= new T.Vector3(), oben = this.o3 ||= new T.Vector3(0, 1, 0); let n = 0;
    for (const p of S.tritte.slice(-160)) { const s = Math.min(1, (28 - p.t) / 8), sx = Math.sin(p.w) * .11 * (p.links ? 1 : -1), sz = -Math.cos(p.w) * .11 * (p.links ? 1 : -1); M.compose(v.set(p.x + sx, .028, p.z + sz), q.setFromAxisAngle(oben, -p.w), e.setScalar(s)); this.tritte.setMatrixAt(n++, M); } this.tritte.count = n; this.tritte.instanceMatrix.needsUpdate = true;
    n = 0; if (a.zustand === 'frei' && a === S.aktiv) for (const h of S.aktionen(a, false)) { if (n >= 24 || h.key === 'raus') continue; const d = Math.hypot(h.x - a.x, h.z - a.z); if (d > 6.5 || (h.key[0] === 'h' && d > 3)) continue; const b = S.beute.find(b => b.id === h.key), y = (b ? 1.35 : 1.62) + (h.key === 'diamant' ? .5 : 0) + Math.sin(t * 3 + n) * .07; q.setFromAxisAngle(oben, t * 2); M.compose(v.set(h.x, y, h.z), q, e.setScalar(h.key[0] === 'h' ? .6 : 1)); this.hinweise.setMatrixAt(n, M); M.compose(v, q, e.multiplyScalar(1.35)); this.hinweisL.setMatrixAt(n++, M); } this.hinweise.count = this.hinweisL.count = n; this.hinweise.instanceMatrix.needsUpdate = this.hinweisL.instanceMatrix.needsUpdate = true;
    const p = a.pfad?.at(-1); this.zielRing.visible = !!p; if (p) { this.zielRing.position.set(p[0], .05, p[1]); this.zielRing.scale.setScalar(1 + Math.sin(t * 8) * .15); }
    for (const m of this.ringe) if (m.visible) { m.t += dt * 1.7; const k = Math.min(1, m.t); m.scale.setScalar(.2 + m.r * (1 - (1 - k) ** 2)); m.material.opacity = (1 - k) * .85; if (k >= 1) m.visible = false; }
    for (const m of this.sterne) if (m.visible) { m.t += dt; m.v[1] -= dt * 7; m.position.x += m.v[0] * dt; m.position.y += m.v[1] * dt; m.position.z += m.v[2] * dt; m.rotation.z += dt * 5; m.scale.setScalar(Math.max(.01, .75 - m.t * .8)); if (m.t > .9) m.visible = false; }
    // Kamera
    const schmal = this.b / this.h < .8, d = (schmal ? 23 : 20) * this.zoom, nick = .98; const zx = a.zustand === 'schacht' ? a.schachtVon.x + (a.schachtZiel.x - a.schachtVon.x) * (1 - a.schachtT / a.schachtD) : a.x, zz = a.zustand === 'schacht' ? a.schachtVon.z + (a.schachtZiel.z - a.schachtVon.z) * (1 - a.schachtT / a.schachtD) : a.z, k = 1 - Math.exp(-dt * 6);
    this.ziel.x += (zx + this.versatz.x - this.ziel.x) * k; this.ziel.z += (zz + this.versatz.z - this.ziel.z) * k; if (a.tempo > .2) this.versatz.multiplyScalar(Math.exp(-dt * 3)); this.wackel = Math.max(0, this.wackel - dt * 1.6); const w = this.ruhig ? 0 : this.wackel * .22;
    this.kam.position.set(this.ziel.x + Math.sin(t * 43) * w, Math.sin(nick) * d, this.ziel.z + Math.cos(nick) * d + Math.cos(t * 37) * w); this.kam.lookAt(this.ziel.x, .4, this.ziel.z); const g = 1.5; this.sonne.target.position.set(Math.round(this.ziel.x / g) * g, 0, Math.round(this.ziel.z / g) * g); this.sonne.position.copy(this.sonne.target.position).add(v.set(-9, 22, 7));
    const rot = warn && !this.ruhig ? .5 + .5 * Math.sin(t * 3.4) : warn ? .5 : 0; this.sonne.color.setRGB(1, .96 - rot * .42, .88 - rot * .42); this.r.render(this.sz, this.kam);
  }
}
Coup.Welt = Welt;
})();
