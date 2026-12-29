/* Der große Coup – das Casino-Schiff in 3D: Rumpf, Hafen, Möbel, Rosalinde, Roboter, Papagei */
(() => {
const Coup = globalThis.Coup, F = Coup.Fig, { T, Bau, TINTE, AKZENT } = F, PI = Math.PI, GOLD = '#ffc93c', CREME = '#fff0d2';

/* Umriss des Decks von oben, Mitte bei z = 16. Etwas breiter als die begehbaren Felder */
const HALB = [[.3, 7], [1.3, 9], [2.5, 10.8], [4.2, 13.8], [36.8, 13.8], [38.7, 11.7], [40.6, 9], [42.2, 6.2], [43.6, 3.2], [44.7, 0]];
const UMRISS = [...HALB.map(([x, h]) => [x, 16 + h]), ...HALB.slice(0, -1).reverse().map(([x, h]) => [x, 16 - h])];
const KAI = 33.6;

/* Wasser: Comicwellen aus dem Shader, kostet nur eine Fläche */
function wasser(breite = 190, tiefe = 150) {
  const m = new T.Mesh(new T.PlaneGeometry(breite, tiefe), new T.ShaderMaterial({ uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t; varying vec2 p;
      void main(){ float a = sin(p.x * .55 + sin(p.y * .7 + t * .5) * 1.3 + t * .35), b = sin(p.y * 2.3 + a * 1.1 + t * .8 + sin(p.x * .9) * .8);
        float k = smoothstep(.93, .97, b) * step(.1, a), h = smoothstep(.2, .25, sin(p.x * .13 + p.y * .21 + t * .12));
        vec3 f = mix(vec3(.055, .245, .33), vec3(.07, .29, .38), h); gl_FragColor = vec4(mix(f, vec3(.45, .78, .82), k * .75), 1.); }` }));
  m.rotation.x = -PI / 2; return m;
}

/* Goldenes Sparschwein, Blick nach +x, Höhe etwa 2r */
function schwein(r, farbe = GOLD, nase = '#ff9d3c') {
  const b = new Bau(), k = 1.05 * r;
  b.add('kugel', farbe, 0, 0, 0, 2 * k, 1.6 * k, 1.6 * k, { l: r * .07 }).add('kugel', farbe, .78 * k, .12 * k, 0, 1.05 * k, 1 * k, 1.05 * k, { l: r * .07 }).add('rohr', nase, 1.3 * k, .04 * k, 0, .5 * k, .28 * k, .5 * k, { rz: PI / 2, l: r * .06 });
  for (const z of [-1, 1]) b.add('kugel', TINTE, 1.43 * k, .05 * k, z * .11 * k, .06 * k, .12 * k, .1 * k, { l: 0 }).add('kugel', TINTE, 1.12 * k, .34 * k, z * .28 * k, .14 * k, .19 * k, .14 * k, { l: 0 }).add('kegel', nase, .74 * k, .66 * k, z * .34 * k, .34 * k, .4 * k, .18 * k, { rx: z * .35, l: r * .06 })
    .add('rohr', farbe, .5 * k, -.78 * k, z * .4 * k, .36 * k, .46 * k, .36 * k, { l: r * .06 }).add('rohr', farbe, -.5 * k, -.78 * k, z * .4 * k, .36 * k, .46 * k, .36 * k, { l: r * .06 });
  b.add('box', TINTE, -.05 * k, .79 * k, 0, .52 * k, .06 * k, .1 * k, { l: 0 }).add('ring', nase, -1.08 * k, .2 * k, 0, .36 * k, .36 * k, .4 * k, { l: r * .05 });
  const g = new T.Group(), n = b.netz(); n.position.y = .2 * r; g.add(n); return g;
}

function roboter() {
  const b = new Bau().add('rohr', '#e9eef2', 0, .16, 0, .74, .2, .74).add('rohr', '#31445e', 0, .27, 0, .5, .05, .5, { l: .015 }).add('box', TINTE, .33, .2, 0, .12, .1, .36, { l: .015 }), g = new T.Group();
  for (const z of [-.09, .09]) b.add('kugel', '#6fe3d2', .4, .2, z, .04, .06, .07, { l: 0 });
  g.add(b.netz()); g.licht = new Bau().add('kugel', AKZENT, 0, .34, 0, .16, .14, .16, { l: .015 }).netz(); g.add(g.licht);
  g.kreis = new T.Mesh(new T.RingGeometry(1.2, 1.3, 40), new T.MeshBasicMaterial({ color: AKZENT, transparent: true, opacity: .55, depthWrite: false })); g.kreis.rotation.x = -PI / 2; g.kreis.position.y = .04; g.add(g.kreis); return g;
}
function papagei() {
  const g = new T.Group(), st = new Bau().add('rohr', '#7a4a2b', 0, .5, 0, .08, 1, .08).add('rohr', '#7a4a2b', 0, 1, 0, .06, .7, .06, { rx: PI / 2 }).add('rohr', '#7a4a2b', 0, .04, 0, .5, .08, .5).netz(); g.add(st);
  g.vogel = new Bau().add('kugel', '#2fa84f', 0, .2, 0, .26, .42, .26).add('kugel', '#e8375c', .03, .47, 0, .25, .25, .25).add('kegel', GOLD, .19, .45, 0, .12, .18, .12, { rz: -2, l: .015 }).add('kugel', '#fff', .09, .51, .1, .08, .09, .05, { l: .01 }).add('kugel', '#fff', .09, .51, -.1, .08, .09, .05, { l: .01 }).add('kugel', TINTE, .12, .51, .12, .03, .05, .03, { l: 0 }).add('kugel', TINTE, .12, .51, -.12, .03, .05, .03, { l: 0 }).add('box', '#3f7de0', -.1, -.08, 0, .08, .4, .12, { rz: -.3, l: .02 }).netz(); g.vogel.position.y = 1.02; g.add(g.vogel);
  g.tuch = new Bau().add('glocke', '#7a3f8c', 0, 1.25, 0, .56, .78, .56).add('kugel', '#7a3f8c', 0, 1.62, 0, .38, .26, .38).netz(); g.tuch.visible = false; g.add(g.tuch); g.rotation.y = -.5; return g;
}
function schlauchboot() {
  const b = new Bau().boden(-1.2, -.5, 1.2, .5, .08, '#3b3b45'); for (const z of [-.62, .62]) b.add('rohr', AKZENT, 0, .18, z, .42, 2.6, .42, { rz: PI / 2 }).add('kugel', AKZENT, -1.3, .18, z, .42, .42, .42);
  b.add('rohr', AKZENT, 1.45, .22, .32, .4, .8, .4, { rx: PI / 2, rz: .7 }).add('rohr', AKZENT, 1.45, .22, -.32, .4, .8, .4, { rx: PI / 2, rz: -.7 }).add('box', '#fff0d2', -.2, .25, 0, .34, .1, 1.1).add('box', TINTE, -1.45, .4, 0, .36, .5, .3); return b.netz();
}

/* Möbel, Mitte im Ursprung, w × d Felder */
const moebel = b => ({
  pool: (w, d) => { b.add('box', CREME, 0, .05, 0, w, .1, d).add('box', '#2f9fc4', 0, .08, 0, w - .5, .06, d - .5, { l: 0 }); for (let i = 0; i < 6; i++) b.add('box', '#8fdcf0', (i % 3 - 1) * .6, .115, -2.6 + i, .7, .01, .07, { l: 0, ry: .1 }); b.add('ring', '#ff8fb1', .4, .16, -1.4, .9, .9, .7, { rx: PI / 2 }).add('kugel', GOLD, -.5, .24, 1.4, .3, .24, .22).add('kugel', GOLD, -.38, .4, 1.4, .18, .18, .18).add('kegel', AKZENT, -.27, .4, 1.4, .07, .1, .09, { rz: -PI / 2, l: .01 }); },
  liege: () => b.add('box', CREME, .08, .26, 0, .7, .08, .56).add('box', '#e8375c', -.3, .42, 0, .1, .4, .56, { rz: .5 }).add('box', TINTE, .3, .12, 0, .06, .24, .5, { l: 0 }),
  schirm: () => { b.add('rohr', '#c98b4a', 0, .8, 0, .07, 1.6, .07).add('kegel', '#e8375c', 0, 1.62, 0, 1.5, .5, 1.5).add('kugel', CREME, 0, 1.9, 0, .12, .12, .12).add('rohr', CREME, 0, .4, 0, .6, .06, .6); },
  poolbar: w => { b.add('box', '#c98b4a', 0, .36, 0, w - .1, .72, .7).add('box', CREME, 0, .75, 0, w, .07, .84); ['#e8375c', '#19b5a5', GOLD].forEach((f, i) => b.add('topf', f, -.6 + i * .55, .9, .1, .16, .24, .16, { l: .02 })); },
  luefter: () => b.add('rohr', '#e8e2d2', 0, .55, 0, .46, 1.1, .46).add('kugel', '#e8e2d2', 0, 1.18, 0, .62, .62, .62).add('rohr', '#c23350', 0, 1.2, .26, .52, .16, .52, { rx: PI / 2 }).add('rohr', TINTE, 0, 1.2, .35, .4, .02, .4, { rx: PI / 2, l: 0 }),
  winde: (w, d) => b.add('box', '#5a6675', 0, .16, 0, .84, .32, d - .1).add('rohr', '#e8e2d2', 0, .7, 0, .8, 1.3, .8, { rx: PI / 2 }).add('rohr', '#c23350', 0, .7, .7, 1, .12, 1, { rx: PI / 2 }).add('rohr', '#c23350', 0, .7, -.7, 1, .12, 1, { rx: PI / 2 }),
  seilrolle: () => b.add('ring', '#d9c08a', 0, .1, 0, .9, .9, .9, { rx: PI / 2 }).add('ring', '#d9c08a', 0, .24, 0, .7, .7, .8, { rx: PI / 2 }),
  herd: w => { b.add('box', '#cfd8dc', 0, .38, 0, w - .06, .76, .84).add('box', TINTE, 0, .78, 0, w - .1, .04, .8, { l: 0 }).add('box', TINTE, -.4, .38, .43, .6, .4, .02, { l: 0 }).add('rohr', '#e8375c', -.45, .94, 0, .5, .3, .5).add('rohr', '#aab6c2', .45, .9, 0, .46, .22, .46).add('box', AKZENT, .5, .4, .43, .5, .1, .02, { l: 0 }); },
  kuehlschrank: () => b.add('box', '#e9f3f4', 0, .8, 0, .86, 1.6, .8).add('box', '#9fb4cc', 0, 1, .41, .8, .03, .02, { l: 0 }).add('box', '#5a6675', .28, 1.2, .43, .05, .24, .05, { l: .01 }).add('box', GOLD, -.15, .7, .41, .2, .16, .02, { l: 0 }),
  motor: () => { b.add('box', '#3f8f86', 0, .4, 0, 1.8, .8, 1.5).add('rohr', '#e8375c', -.5, .98, 0, .4, .4, .4).add('rohr', '#e8375c', 0, .98, 0, .4, .4, .4).add('rohr', '#e8375c', .5, .98, 0, .4, .4, .4).add('ring', GOLD, 0, .5, .82, .8, .8, .6).add('rohr', '#aab6c2', .8, 1, -.4, .2, 1.2, .2); },
  funkpult: w => { b.add('box', '#6b3520', 0, .34, 0, w - .06, .68, .84).add('box', '#31445e', -.5, 1, -.2, .86, .62, .4).add('rohr', '#6fe3d2', -.65, 1.05, .02, .34, .04, .34, { rx: PI / 2, l: .015 }).add('box', GOLD, -.25, 1.15, .02, .2, .06, .02, { l: 0 }).add('box', '#e8375c', -.25, .95, .02, .2, .06, .02, { l: 0 }).add('rohr', TINTE, -.8, 1.5, -.25, .03, .8, .03, { l: 0 }).add('box', '#fff', .5, .7, .05, .4, .02, .5, { ry: -.2, l: .012 }).add('box', AKZENT, .5, .715, -.06, .28, .01, .06, { l: 0, ry: -.2 }); },
  steuerrad: () => { b.add('box', '#6b3520', 0, .4, 0, .4, .8, .36).add('ring', '#c98b4a', 0, 1.05, .26, .9, .9, .8); for (let i = 0; i < 4; i++) b.add('box', '#c98b4a', 0, 1.05, .26, 1.06, .07, .07, { rz: i * PI / 4, l: .02 }); b.add('kugel', GOLD, 0, 1.05, .32, .16, .16, .12, { l: .015 }); },
  steuerpult: w => { b.add('box', '#31445e', 0, .36, 0, w - .06, .72, .84).add('box', '#9fb4cc', 0, .75, .02, w, .06, .9).add('box', TINTE, -.45, 1.06, -.22, .8, .52, .1).add('box', '#6fe3d2', -.45, 1.06, -.16, .68, .4, .02, { l: 0 }).add('box', AKZENT, .35, .81, .1, .4, .06, .34, { l: .02 }).add('kugel', '#e01e3c', .35, .87, .1, .18, .14, .18, { l: .015 }).add('rohr', GOLD, .8, .95, 0, .08, .4, .08, { rz: .3, l: .015 }); },
  roulette: w => { b.add('box', '#6b3520', 0, .34, 0, w - .2, .68, .8).add('box', '#1f8a5b', 0, .72, 0, w, .1, .94).add('rohr', '#6b3520', -.5, .8, 0, .72, .1, .72).add('rohr', '#e8375c', -.5, .86, 0, .56, .03, .56, { l: 0 }).add('rohr', TINTE, -.5, .88, 0, .34, .03, .34, { l: 0 }).add('kugel', GOLD, -.5, .92, 0, .12, .12, .12, { l: .01 }); for (let i = 0; i < 4; i++) b.add('box', i % 2 ? '#e8375c' : TINTE, .15 + i * .2, .775, .15, .16, .01, .3, { l: 0 }); b.add('rohr', AKZENT, .3, .82, -.25, .14, .1, .14, { l: .012 }).add('rohr', '#3f7de0', .55, .8, -.22, .14, .06, .14, { l: .012 }); },
  bandit: w => { for (let i = 0; i < w; i++) { const x = i - (w - 1) / 2, f = ['#e8375c', '#3f7de0', '#a24bd1'][i % 3]; b.add('box', f, x, .75, 0, .8, 1.5, .7).add('halb', GOLD, x, 1.5, 0, .78, .4, .6).add('box', '#fff', x, .98, .36, .6, .32, .03, { l: .015 }); for (let k = -1; k < 2; k++) b.add('kugel', ['#e8375c', GOLD, '#7cb518'][(k + 4 + i) % 3], x + k * .19, .98, .385, .13, .15, .02, { l: 0 }); b.add('box', TINTE, x, .5, .37, .5, .12, .02, { l: 0 }).add('rohr', '#cfd8dc', x + .44, 1.05, .1, .05, .5, .05, { l: .01 }).add('kugel', GOLD, x + .44, 1.32, .1, .14, .14, .14, { l: .012 }); } },
  kasse: w => { b.add('box', '#6b3520', 0, .4, 0, w - .08, .8, .8).add('box', GOLD, 0, .83, 0, w, .06, .9); for (let i = 0; i < 4; i++) b.add('box', GOLD, -.75 + i * .5, 1.12, .25, .04, .56, .04, { l: .01 }); b.add('box', GOLD, 0, 1.4, .25, w - .2, .06, .08, { l: .015 }).add('box', '#3f8f86', .3, .98, -.1, .5, .24, .4); },
  sofa: () => b.add('box', '#a3264a', 0, .24, .05, .96, .4, .8).add('box', '#a3264a', 0, .56, .36, .96, .56, .22).add('kugel', GOLD, -.2, .56, .05, .3, .3, .14, { rx: -.3 }),
  buehne: (w, d) => { b.add('box', '#8a4b2a', 0, .16, 0, w, .32, d).add('box', '#b5532f', 0, .34, 0, w - .1, .05, d - .1, { l: 0 }); for (const x of [-.86, .86]) for (let i = 0; i < 3; i++) b.add('rohr', i % 2 ? '#7a2a86' : '#93379f', x, .95, -.8 + i * .22, .2, 1.3, .2); b.add('rohr', '#cfd8dc', 0, .8, .4, .04, .9, .04, { l: .012 }).add('kugel', TINTE, 0, 1.28, .4, .16, .18, .16); for (let i = 0; i < 4; i++) b.add('kugel', '#fff2b8', -.75 + i * .5, .36, .95, .14, .14, .1, { l: .012 }); },
  cafetisch: () => b.add('rohr', '#6b3520', 0, .3, 0, .1, .6, .1).add('rohr', CREME, 0, .62, 0, .86, .06, .86).add('topf', '#e8375c', .1, .74, .08, .12, .18, .12, { l: .012 }).add('glocke', GOLD, -.14, .75, -.1, .2, .2, .2, { l: .015 }),
  bett: (w, d) => b.add('box', '#6b3520', 0, .2, 0, w - .1, .4, d - .1).add('box', '#fff', 0, .46, 0, w - .2, .16, d - .2).add('box', '#27406e', 0, .5, .3, w - .16, .18, d - .8).add('box', '#fff', 0, .62, -.62, 1, .16, .44).add('box', '#6b3520', 0, .6, -d / 2 + .1, w - .05, 1, .12),
});

/* Rumpf, Reling, Hafen und fest verbaute Dinge. b: Gebäude, u: Umgebung */
function umgebung(b, u, K) {
  b.basis = null; u.basis = null;
  // Deckrand als Dreiecksfächer knapp unter den Feldern, dann Schanzkleid und Rumpf
  const rand = '#d9c7a0', c = [22, 16];
  for (let i = 0; i < UMRISS.length; i++) {
    const p = UMRISS[i], q = UMRISS[(i + 1) % UMRISS.length], lg = Math.hypot(q[0] - p[0], q[1] - p[1]), w = -Math.atan2(q[1] - p[1], q[0] - p[0]), k = new T.Color(rand), nx = (q[1] - p[1]) / lg * -1, nz = (q[0] - p[0]) / lg;
    for (const e of [[c[0], -.02, c[1]], [p[0], -.02, p[1]], [q[0], -.02, q[1]]]) { b.p.push(...e); b.n.push(0, 1, 0); b.c.push(k.r, k.g, k.b); }
    const innen = f => [[p[0] + (c[0] - p[0]) * f * .5, p[1] + (c[1] - p[1]) * f], [q[0] + (c[0] - q[0]) * f * .5, q[1] + (c[1] - q[1]) * f]], [a1, a2] = innen(.07), n = [nx, .15, nz];
    u.flaeche([p[0], -.02, p[1]], [q[0], -.02, q[1]], [q[0], -.34, q[1]], [p[0], -.34, p[1]], n, AKZENT); u.flaeche([p[0], -.34, p[1]], [q[0], -.34, q[1]], [a2[0], -2.4, a2[1]], [a1[0], -2.4, a1[1]], n, '#24466f');
    b.ort((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, w); const luecke = i === 3; // Südseite mit Gangway
    if (luecke) { const x0 = -(20.5 - p[0]), stueck = (von, bis) => b.add('box', '#fffaf0', (von + bis) / 2, .12, 0, bis - von, .28, .16).add('rohr', '#fffaf0', (von + bis) / 2, .74, 0, .07, bis - von, .07, { rz: PI / 2, l: .02 }).add('rohr', '#fffaf0', (von + bis) / 2, .46, 0, .04, bis - von, .04, { rz: PI / 2, l: .012 }); stueck(x0, x0 + 3.2); stueck(x0 + 4.4, -x0); }
    else b.add('box', '#fffaf0', 0, .12, 0, lg, .28, .16).add('rohr', '#fffaf0', 0, .74, 0, .07, lg, .07, { rz: PI / 2, l: .02 }).add('rohr', '#fffaf0', 0, .46, 0, .04, lg, .04, { rz: PI / 2, l: .012 });
    const zahl = Math.max(1, Math.round(lg / 1.7)); for (let s = 0; s < zahl; s++) { const x = -lg / 2 + s * lg / zahl; if (!luecke || Math.abs(x + 20.5 - 8 + p[0] - .2) > .6) b.add('rohr', '#fffaf0', x, .46, 0, .07, .62, .07, { l: .015 }); }
    if (luecke) for (let x = -lg / 2 + 2; x < lg / 2; x += 3) { u.ort((p[0] + q[0]) / 2 + x, -1, p[1] - .05); u.add('rohr', GOLD, 0, 0, 0, .7, .12, .7, { rx: PI / 2, l: .025 }).add('rohr', '#bfeaff', 0, 0, .07, .5, .04, .5, { rx: PI / 2, l: 0 }); }
  }
  // Kai
  u.basis = null; u.boden(-60, KAI, 105, 95, -.9, '#8d8478'); u.boden(-60, KAI, 105, KAI + .7, -.88, '#ffc93c'); for (let x = -60; x < 105; x += 1.6) u.boden(x, KAI, x + .8, KAI + .7, -.87, TINTE); u.flaeche([-60, -.9, KAI], [105, -.9, KAI], [105, -2.6, KAI], [-60, -2.6, KAI], [0, .1, -1], '#5f584f'); u.boden(-60, KAI + 7, 105, KAI + 12.5, -.88, '#2b3440'); for (let x = -56; x < 100; x += 5) u.boden(x, KAI + 9.6, x + 2.4, KAI + 9.9, -.86, CREME);
  for (const x of [-6, 3, 20, 31, 42]) { u.ort(x, -.9, KAI + 1.5); u.add('rohr', TINTE, 0, .2, 0, .34, .4, .34).add('rohr', TINTE, 0, .44, 0, .5, .12, .5); }
  for (const x of [-3, 13.5, 25, 37, 49]) { u.ort(x, -.9, KAI + 2.6); u.add('rohr', TINTE, 0, 1.2, 0, .12, 2.4, .12).add('kugel', '#fff2b8', 0, 2.5, 0, .5, .5, .5, { l: .03 }); }
  [[-7, 4.3, '#e8375c'], [22, 4.6, '#3f7de0'], [28.5, 4.4, AKZENT], [28.3, 4.5, '#7cb518', 1.5], [45, 4.5, '#19b5a5'], [51, 4.3, GOLD]].forEach(([x, z, f, y = 0]) => { u.ort(x, -.9 + y, KAI + z); u.add('box', f, 0, .75, 0, 5, 1.5, 2); for (let i = -4; i < 5; i++) u.add('box', new T.Color(f).multiplyScalar(.72).getStyle(), i * .52, .75, 1.01, .12, 1.3, .03, { l: 0 }); });
  // Bojen und Fischkutter
  for (const [x, z, f] of [[-9, 6, '#e8375c'], [12, -8, '#7cb518'], [34, -6, '#e8375c'], [52, 10, '#7cb518'], [51, 25, '#e8375c']]) { u.ort(x, -2.3, z); u.add('glocke', f, 0, .7, 0, 1, 1.3, 1).add('rohr', CREME, 0, .7, 0, .9, .2, .9, { l: 0 }).add('kugel', '#fff2b8', 0, 1.5, 0, .3, .3, .3); }
  u.ort(24, -2.3, -9, .15); u.add('box', '#c23350', 0, .5, 0, 5, 1, 1.9).add('box', CREME, -.8, 1.5, 0, 1.6, 1.1, 1.3).add('box', '#bfeaff', -.8, 1.7, .66, 1.1, .4, .03, { l: 0 }).add('rohr', '#6b3520', 1, 2, 0, .12, 2.4, .12);
  // Dinge an Bord
  b.ort(18, 0, 7); b.add('box', GOLD, 0, .85, -.42, .7, .8, .14).add('box', TINTE, 0, .85, -.34, .1, .34, .02, { l: 0 }).add('box', '#e01e3c', .22, .7, -.3, .1, .22, .1, { l: .015 });
  b.ort(30, 0, 7); b.add('box', '#6b3520', 0, .85, -.4, .7, .6, .14).add('box', '#fff', 0, .87, -.31, .56, .46, .03, { l: .012, rx: -.1 }).add('box', '#e01e3c', 0, .9, -.285, .38, .07, .01, { l: 0 });
  b.ort(31, 0, 21); b.add('box', '#8a5a2c', 0, .85, -.45, .6, .5, .08);
  b.ort(10, 0, 9); b.add('box', '#19b5a5', 0, .28, 0, .7, .56, .7).add('rohr', '#fff', 0, .6, 0, .7, .05, .7);
  b.ort(32, 0, 11); b.add('rohr', '#5a6675', 0, .3, 0, .4, .6, .4).add('kegel', GOLD, 0, 1, -.1, .8, 1, .8, { rx: PI * .62 }).add('rohr', '#e01e3c', 0, .72, .2, .12, .3, .12);
  b.ort(10, 0, 25); b.add('box', '#6b3520', 0, .06, 0, .7, .12, .7).add('rohr', '#6b3520', -.3, .8, 0, .1, 1.5, .1).add('rohr', '#6b3520', .3, .8, 0, .1, 1.5, .1).add('rohr', '#6b3520', 0, 1.5, 0, .1, .8, .1, { rz: PI / 2 }).add('glocke', GOLD, 0, 1.18, 0, .46, .5, .46).add('kugel', TINTE, 0, .9, 0, .12, .14, .12, { l: 0 });
  b.ort(25, 0, 21); b.add('box', TINTE, 0, .6, -.05, .92, 1.2, .5).add('box', TINTE, 0, .6, .26, .92, .14, .4).add('box', '#fff', 0, .685, .3, .84, .03, .26, { l: 0 }); for (let i = 0; i < 6; i++) b.add('box', TINTE, -.34 + i * .135, .71, .25, .05, .03, .16, { l: 0 });
  for (const l of K.laser) if (!l.ab) for (const [x, z] of [[l.x0, l.z0 - .42], [l.x1, l.z1 + .42]]) { b.ort(x, 0, z); b.add('box', '#3b3b45', 0, .5, 0, .16, 1, .16, { l: .02 }).add('kugel', '#ff2e55', 0, 1.03, 0, .16, .16, .16, { l: .015 }); }
  // Rettungsringe und Bullaugen an den Nordwänden
  [[12, 21], [16, 21], [22, 21], [31, 13], [11, 13], [13, 13], [20, 7], [27, 7], [11, 7]].forEach(([x, z], i) => { if (K.fest[z][x] && K.hoch[z][x]) return; b.ort(x, 0, z - .47); if (i % 2) b.add('ring', '#fffaf0', 0, .88, 0, .62, .62, .5).add('box', '#e8375c', .24, .88, .02, .14, .16, .12, { l: 0 }).add('box', '#e8375c', -.24, .88, .02, .14, .16, .12, { l: 0 }); else b.add('rohr', GOLD, 0, .88, 0, .6, .08, .6, { rx: PI / 2, l: .02 }).add('rohr', '#8fd8ef', 0, .88, .03, .44, .06, .44, { rx: PI / 2, l: 0 }); });
  // Lichterkette übers Deck
  const licht = ['#ffc93c', '#ff7a1a', '#8fe3ef', '#ff8fb1']; for (let i = 0; i < 26; i++) { const x = 6.5 + i * 1.18; b.ort(x, 0, 2.55); b.add('kugel', licht[i % 4], 0, .94 - Math.abs(Math.sin(i * .78)) * .14, 0, .13, .15, .13, { l: .012 }); b.ort(x, 0, 29.5); if (Math.abs(x - 8) > .8) b.add('kugel', licht[(i + 2) % 4], 0, .94 - Math.abs(Math.sin(i * .78)) * .14, .1, .13, .15, .13, { l: .012 }); }
  b.basis = u.basis = null;
}
/* Verstecke, die es nur an Bord gibt */
const versteck = {
  tonne: b => b.add('rohr', '#3f7de0', 0, .42, 0, .8, .84, .8).add('rohr', CREME, 0, .6, 0, .82, .1, .82, { l: 0 }).add('rohr', CREME, 0, .24, 0, .82, .1, .82, { l: 0 }).add('rohr', '#28508f', .06, .88, 0, .84, .08, .84, { rz: .08 }),
  rettungsboot: b => b.add('kugel', '#fffaf0', 0, .36, 0, 1.5, .72, .84).add('kugel', AKZENT, 0, .56, 0, 1.36, .44, .76).add('box', TINTE, 0, .02, -.2, .9, .1, .12, { l: 0 }).add('box', TINTE, 0, .02, .2, .9, .1, .12, { l: 0 }),
};
function gangway() {
  const b = new Bau(), z0 = 30.3, z1 = KAI + .8, y1 = -.86, lg = Math.hypot(z1 - z0, y1), n = (z0 + z1) / 2, w = Math.atan2(-y1, z1 - z0);
  b.add('box', '#c98b4a', 8, y1 / 2, n, 1, .08, lg, { rx: w }); for (let i = 0; i < 7; i++) { const u = (i + .5) / 7; b.add('box', '#8d5a2b', 8, y1 * u + .06, z0 + (z1 - z0) * u, .9, .04, .08, { l: 0 }); }
  for (const x of [7.5, 8.5]) { b.add('rohr', CREME, x, y1 / 2 + .66, n, .05, lg, .05, { rx: PI / 2 + w, l: .015 }); for (const u of [0, .5, 1]) b.add('rohr', CREME, x, y1 * u + .34, z0 + (z1 - z0) * u, .05, .66, .05, { l: .012 }); } return b.netz();
}
const boot = { gangway: [14, -.9, KAI + 9, 0, 1], schlauchboot: [7, -2.3, .3, 0], luke: [19, -2.3, .3, 0], anker: [46.3, -2.3, 17.5, PI / 2] };
Coup.Schiffbau = { wasser, schwein, roboter, papagei, schlauchboot, moebel, umgebung, versteck, gangway, boot };
})();
