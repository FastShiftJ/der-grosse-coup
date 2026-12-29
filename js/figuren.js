/* Der große Coup – Comic-Baukasten: Formen mit Umrisslinie, Figuren, Möbel, Beute */
(() => {
const Coup = globalThis.Coup, T = globalThis.THREE;
const TINTE = '#1c1526', AKZENT = '#ff7a1a';

const verlauf = new T.DataTexture(new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1); verlauf.minFilter = verlauf.magFilter = T.NearestFilter; verlauf.needsUpdate = true;
const raster = { value: 5 };   // Punktabstand in Bildpunkten
const comic = m => { m.onBeforeCompile = s => {
  s.uniforms.uRaster = raster;
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uRaster;\nvoid main() {').replace('#include <opaque_fragment>', `
    float licht = dot(reflectedLight.directDiffuse, vec3(.333)) / max(.001, dot(diffuseColor.rgb, vec3(.333)));
    vec2 rp = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / uRaster;
    outgoingLight *= 1. - .2 * (1. - smoothstep(.12, .4, licht)) * step(length(fract(rp) - .5), .34);
    #include <opaque_fragment>`); }; return m; };
const matComic = comic(new T.MeshToonMaterial({ vertexColors: true, gradientMap: verlauf }));
const matFlach = comic(new T.MeshToonMaterial({ vertexColors: true, gradientMap: verlauf, side: T.DoubleSide }));
const matLinie = new T.MeshBasicMaterial({ color: TINTE, side: T.BackSide });

const G = {};   // Grundformen mit Größe 1
const form = (n, f) => G[n] || (G[n] = (g => g.index ? g.toNonIndexed() : g)(f()));
const FORM = {
  box: () => form('box', () => new T.BoxGeometry(1, 1, 1)),
  kugel: () => form('kugel', () => new T.SphereGeometry(.5, 14, 10)),
  rohr: () => form('rohr', () => new T.CylinderGeometry(.5, .5, 1, 14)),
  kegel: () => form('kegel', () => new T.ConeGeometry(.5, 1, 14)),
  topf: () => form('topf', () => new T.CylinderGeometry(.5, .36, 1, 14)),
  glocke: () => form('glocke', () => new T.CylinderGeometry(.34, .5, 1, 14)),
  halb: () => form('halb', () => new T.SphereGeometry(.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)),
  ring: () => form('ring', () => new T.TorusGeometry(.4, .1, 8, 18)),
  stein: () => form('stein', () => new T.IcosahedronGeometry(.5, 0)),
};
/* Sammelt viele Formen und verschmilzt sie zu einem Netz plus Umriss */
class Bau {
  constructor() { this.p = []; this.n = []; this.c = []; this.lp = []; this.fl = []; }
  add(f, farbe, x, y, z, sx = 1, sy = 1, sz = 1, o = {}) {
    const g = FORM[f](), P = g.attributes.position, N = g.attributes.normal, q = new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0));
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(sx, sy, sz)), nm = new T.Matrix3().getNormalMatrix(m), v = new T.Vector3(), k = new T.Color(farbe);
    if (this.basis) { m.premultiply(this.basis); nm.getNormalMatrix(m); }
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(k.r, k.g, k.b); }
    const l = o.l ?? .035;
    if (l) { const m2 = new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(sx + 2 * l, sy + 2 * l, sz + 2 * l)); if (this.basis) m2.premultiply(this.basis); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m2); this.lp.push(v.x, v.y, v.z); } }
    return this;
  }
  /* Rechteck aus vier Ecken, ohne Umriss */
  flaeche(a, b, c, d, n, farbe) { const k = new T.Color(farbe); for (const e of [a, b, c, a, c, d]) { this.p.push(...e); this.n.push(...n); this.c.push(k.r, k.g, k.b); } return this; }
  boden(x0, z0, x1, z1, y, farbe) { return this.flaeche([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], farbe); }
  ort(x, y, z, ry = 0) { this.basis = new T.Matrix4().makeRotationY(ry).setPosition(x, y, z); return this; }
  netz(o = {}) {
    const g = new T.BufferGeometry(), gr = new T.Group();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    const m = new T.Mesh(g, o.mat || matComic); m.castShadow = o.schatten !== false; m.receiveShadow = true; gr.add(m); gr.haupt = m;
    if (this.lp.length) { const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(this.lp, 3)); const l = new T.Mesh(h, matLinie); gr.add(l); }
    return gr;
  }
}

/* ---------- Figuren: Blick nach +x ---------- */
const PI2 = Math.PI * 2;
function mops(s) {
  const g = new T.Group(), fell = s.haut, dunkel = s.haar, b = new Bau();
  b.add('kugel', fell, -.02, .34, 0, .74, .44, .46).add('kugel', fell, .3, .54, 0, .42, .42, .46).add('kugel', dunkel, .46, .47, 0, .2, .22, .28, { l: .02 }).add('kugel', TINTE, .56, .53, 0, .06, .07, .1, { l: 0 }).add('kugel', '#ff8fb1', .54, .39, .02, .1, .05, .1, { l: .01 });
  for (const z of [-1, 1]) b.add('kugel', '#fff', .46, .62, z * .12, .1, .15, .13, { l: .012 }).add('kugel', TINTE, .505, .61, z * .125, .05, .1, .08, { l: 0 }).add('kegel', dunkel, .24, .74, z * .19, .16, .2, .1, { rx: z * 2.4, l: .02 });
  b.add('rohr', s.farbe, .14, .47, 0, .42, .09, .44, { rz: PI2 * -.16, l: .02 }).add('kegel', s.farbe, .3, .3, 0, .22, .24, .3, { rz: 2.6, l: .02 });
  const koerper = b.netz(); g.add(koerper); const bein = (x, z) => { const n = new Bau().add('rohr', fell, 0, -.09, 0, .13, .2, .13).add('kugel', dunkel, .03, -.19, 0, .17, .09, .15, { l: .02 }).netz(); n.position.set(x, .23, z); g.add(n); return n; };
  const schwanz = new Bau().add('ring', fell, 0, .06, 0, .2, .2, .3, { l: .02 }).netz(); schwanz.position.set(-.38, .48, 0); g.add(schwanz);
  g.teile = { koerper, bl: bein(-.22, .13), br: bein(-.22, -.13), al: bein(.2, .13), ar: bein(.2, -.13), schwanz }; g.gang = Math.random() * 6; g.mops = true; return g;
}
function figur(s) {
  if (s.id === 'mops') return mops(s);
  const g = new T.Group(), rumpf = new Bau(), wache = s.art === 'wache', f = s.farbe, dunkel = new T.Color(f).multiplyScalar(.62).getStyle(), haut = s.haut || '#f0b98d', haar = s.haar || '#4a2c1a';
  const by = wache ? .62 : .6;
  if (wache) {
    rumpf.add('kugel', f, 0, by, 0, .62, .66, .66).add('box', '#f5d36b', .28, by - .02, 0, .08, .1, .13, { l: .015 }).add('rohr', '#1f2b3d', 0, by - .06, 0, .64, .07, .68, { l: 0 })
      .add('kugel', '#f5d36b', .25, by + .18, -.12, .07, .1, .1, { l: .012 });
  } else {
    rumpf.add('glocke', f, 0, by, 0, .46, .5, .48).add('rohr', dunkel, 0, by - .2, 0, .48, .1, .5, { l: 0 });
    if (s.id === 'pixel') rumpf.add('ring', '#ffffff', .02, by + .22, 0, .46, .46, .5, { rx: Math.PI / 2, l: 0 }).add('box', '#123', -.24, by + .02, 0, .12, .3, .32);
    if (s.id === 'gecko') rumpf.add('ring', '#d9c08a', 0, by - .02, 0, .66, .6, .7, { rx: 1.1, l: .015 });
    if (s.id === 'tamtam') rumpf.add('box', '#fff3d6', .2, by + .05, 0, .08, .34, .16, { l: 0 }).add('kegel', '#1c1526', .27, by + .2, .07, .1, .14, .1, { rx: -Math.PI / 2, l: 0 }).add('kegel', '#1c1526', .27, by + .2, -.07, .1, .14, .1, { rx: Math.PI / 2, l: 0 });
    if (s.id === 'maske') rumpf.add('glocke', dunkel, 0, by - .14, 0, .6, .26, .62).add('ring', '#ffd54a', 0, by + .24, 0, .4, .4, .3, { rx: Math.PI / 2, l: 0 });
    if (s.id === 'klick') rumpf.add('box', '#e7dcc3', .19, by + .02, 0, .1, .38, .14, { l: 0 }).add('box', '#8a5a2c', -.02, by - .2, .27, .22, .18, .12);
    if (s.id === 'abra') { rumpf.add('glocke', dunkel, 0, by - .16, 0, .66, .3, .68).add('ring', '#ffc93c', 0, by + .24, 0, .42, .42, .3, { rx: Math.PI / 2, l: 0 }); for (let i = 0; i < 5; i++) { const a = i * 1.3 - 2.4; rumpf.add('stein', '#ffe08a', Math.cos(a) * .27, by - .1 + (i % 2) * .17, Math.sin(a) * .28, .08, .08, .08, { l: 0 }); } }
    if (s.id === 'turbo') rumpf.add('box', '#ffffff', 0, by, .235, .1, .48, .04, { l: 0 }).add('box', '#ffffff', 0, by, -.235, .1, .48, .04, { l: 0 });
  }
  const ky = 1.14; // Kopf
  rumpf.add('kugel', haut, .02, ky, 0, .56, .52, .54).add('kugel', haut, .3, ky - .04, 0, .12, .11, .12, { l: .015 });
  if (!wache && !s.zivil) rumpf.add('rohr', '#1c1526', .03, ky + .06, 0, .57, .15, .555, { l: 0 });
  for (const z of [-.1, .1]) rumpf.add('kugel', '#ffffff', .235, ky + .07, z, .12, .17, .13, { l: wache ? .012 : 0 }).add('kugel', '#1c1526', .292, ky + .06, z * .94, .045, .08, .06, { l: 0 });
  if (wache) {
    rumpf.add('rohr', f, 0, ky + .27, 0, .56, .14, .56).add('topf', f, -.02, ky + .38, 0, .7, .12, .7).add('kugel', '#1f2b3d', .27, ky + .22, 0, .3, .05, .44, { l: .015 }).add('kugel', '#f5d36b', .3, ky + .33, 0, .06, .12, .12, { l: .012 });
    if (s.bart || ['bruno', 'knut', 'jost'].includes(s.id)) rumpf.add('kugel', haar, .29, ky - .11, .08, .1, .09, .2, { l: .015, rx: .35 }).add('kugel', haar, .29, ky - .11, -.08, .1, .09, .2, { l: .015, rx: -.35 }); else if (s.id) rumpf.add('kugel', haar, -.26, ky + .02, 0, .26, .28, .28).add('kugel', haar, -.06, ky, .25, .3, .34, .1, { l: .02 }).add('kugel', haar, -.06, ky, -.25, .3, .34, .1, { l: .02 });
  }
  const w = { pixel: () => { rumpf.add('kugel', haar, -.07, ky + .1, 0, .56, .56, .62).add('kugel', haar, -.12, ky + .32, .26, .3, .3, .3).add('kugel', haar, -.12, ky + .32, -.26, .3, .3, .3).add('rohr', AKZENT, 0, ky, .3, .17, .08, .17, { rx: Math.PI / 2, l: .02 }).add('rohr', AKZENT, 0, ky, -.3, .17, .08, .17, { rx: Math.PI / 2, l: .02 }); },
    gecko: () => { rumpf.add('halb', '#4d7a08', -.01, ky + .05, 0, .62, .62, .62).add('kugel', '#e8f5c8', -.01, ky + .38, 0, .15, .15, .15, { l: .02 }).add('rohr', '#4d7a08', -.01, ky + .11, 0, .63, .09, .63, { l: .02 }); },
    tamtam: () => { rumpf.add('kegel', haar, .29, ky - .11, .13, .09, .3, .09, { rx: 1.95, l: .015 }).add('kegel', haar, .29, ky - .11, -.13, .09, .3, .09, { rx: -1.95, l: .015 }).add('rohr', '#a31536', 0, ky + .2, 0, .74, .05, .74, { l: .02 }).add('halb', '#e8375c', 0, ky + .22, 0, .54, .62, .54).add('rohr', '#fff3d6', 0, ky + .26, 0, .555, .07, .555, { l: 0 }); },
    maske: () => { rumpf.add('kugel', haar, -.1, ky + .03, 0, .56, .6, .64).add('rohr', '#4b1f66', -.04, ky + .24, 0, .98, .04, .98, { rz: .16, l: .02 }).add('halb', '#4b1f66', -.06, ky + .25, 0, .52, .5, .52, { rz: .16 }).add('kugel', '#e01e3c', .3, ky - .14, 0, .05, .05, .1, { l: 0 }); },
    klick: () => { rumpf.add('kugel', haar, -.13, ky - .02, 0, .42, .4, .6).add('kugel', '#28508f', -.02, ky + .25, 0, .64, .2, .62).add('kugel', '#28508f', .24, ky + .2, 0, .34, .07, .44, { l: .02 }).add('ring', '#ffe08a', .32, ky + .06, .11, .2, .2, .12, { ry: Math.PI / 2, l: 0 }).add('ring', '#ffe08a', .32, ky + .06, -.11, .2, .2, .12, { ry: Math.PI / 2, l: 0 }); },
    raffke: () => { rumpf.add('kugel', f, .06, by - .04, 0, .66, .56, .66).add('box', '#fff', .33, by + .02, 0, .06, .26, .14, { l: 0 }).add('kegel', '#e8375c', .38, by + .14, .07, .1, .13, .09, { rx: -Math.PI / 2, l: .012 }).add('kegel', '#e8375c', .38, by + .14, -.07, .1, .13, .09, { rx: Math.PI / 2, l: .012 }).add('kegel', haar, .3, ky - .1, .15, .1, .32, .1, { rx: 1.8, l: .015 }).add('kegel', haar, .3, ky - .1, -.15, .1, .32, .1, { rx: -1.8, l: .015 }).add('rohr', '#1c1526', 0, ky + .24, 0, .8, .05, .8, { l: .02 }).add('rohr', '#1c1526', 0, ky + .5, 0, .5, .5, .5).add('rohr', '#ffc93c', 0, ky + .32, 0, .52, .1, .52, { l: 0 }).add('ring', '#ffc93c', .31, ky + .07, .11, .24, .24, .12, { ry: Math.PI / 2, l: 0 }); },
    valpurna: () => { rumpf.add('kugel', haar, -.08, ky + .1, 0, .56, .56, .62).add('kugel', haar, -.14, ky + .42, 0, .32, .3, .32).add('ring', '#1c1526', .31, ky + .06, .11, .22, .22, .12, { ry: Math.PI / 2, l: 0 }).add('ring', '#1c1526', .31, ky + .06, -.11, .22, .22, .12, { ry: Math.PI / 2, l: 0 }).add('glocke', '#e8375c', -.02, by + .1, 0, .54, .3, .56).add('kugel', '#fff6ee', .2, by + .24, 0, .1, .1, .1, { l: .012 }); },
    abra: () => { rumpf.add('kugel', haar, -.12, ky - .08, 0, .54, .78, .66).add('rohr', f, 0, ky + .24, 0, .94, .05, .94, { rz: .08, l: .02 }).add('kegel', f, -.05, ky + .56, 0, .54, .72, .54, { rz: .18 }).add('rohr', '#ffc93c', -.01, ky + .3, 0, .53, .08, .53, { rz: .08, l: 0 }).add('stein', '#ffe08a', .2, ky + .46, .05, .12, .12, .12, { l: .012 }); },
    turbo: () => { rumpf.add('halb', haar, -.03, ky + .03, 0, .62, .62, .6).add('rohr', '#ffffff', .01, ky + .15, 0, .61, .08, .6, { l: .015 }).add('kugel', haar, -.38, ky + .2, 0, .3, .22, .2).add('kugel', haar, -.52, ky + .04, 0, .16, .34, .15); } };
  if (!wache) w[s.id]?.();
  const koerper = rumpf.netz(); g.add(koerper);
  const glied = (farbe, ende, x, y, z, l, dick, extra) => { const b = new Bau().add('rohr', farbe, 0, -l / 2, 0, dick, l, dick).add('kugel', ende, ende === haut || ende === '#fff' ? 0 : .04, -l, 0, dick * (ende === haut || ende === '#fff' ? 1.25 : 1.9), dick * 1.15, dick * 1.35); extra?.(b); const n = b.netz(); n.position.set(x, y, z); g.add(n); return n; };
  const bein = wache ? '#22344f' : dunkel, schuh = wache ? '#1c1526' : '#fff3d6';
  const bl = glied(bein, schuh, 0, .36, .13, .27, .15), br = glied(bein, schuh, 0, .36, -.13, .27, .15);
  const stab = s.id === 'abra' ? b => b.add('rohr', TINTE, .14, -.32, 0, .05, .34, .05, { rz: Math.PI / 2, l: .012 }).add('stein', '#ffe08a', .34, -.32, 0, .13, .13, .13, { l: .015 }) : null;
  const hand = s.id === 'maske' || s.id === 'tamtam' ? '#fff' : haut;
  const al = glied(f, hand, 0, .8, wache ? .33 : .27, .3, .12), ar = glied(f, hand, 0, .8, wache ? -.33 : -.27, .3, .12, wache ? b => b.add('rohr', '#3b3b45', .1, -.32, 0, .1, .28, .1, { rz: Math.PI / 2, l: .015 }).add('glocke', '#ffe9a0', .27, -.32, 0, .17, .1, .17, { rz: Math.PI / 2, l: .015 }) : stab);
  g.teile = { koerper, bl, br, al, ar }; g.gang = Math.random() * 6; g.wache = wache; return g;
}
/* Gehbewegung und Haltung */
function bewegeFigur(g, tempo, dt, o = {}) {
  if (g.mops) {
    const t = g.teile, s = Math.min(1, tempo / 1.2); g.gang += dt * (5 + tempo * 4.2) * (tempo > .1 ? 1 : 0); g.zeit = (g.zeit || 0) + dt; const w = Math.sin(g.gang) * .75 * s, sitz = o.sitzt || o.werkelt;
    t.bl.rotation.z = t.ar.rotation.z = w; t.br.rotation.z = t.al.rotation.z = -w; if (sitz) t.bl.rotation.z = t.br.rotation.z = 1.2; t.koerper.rotation.z = sitz ? .3 : o.schleich ? -.08 : Math.sin(g.gang * 2) * .04 * s; t.koerper.position.y = (o.schleich ? -.07 : 0) + Math.abs(Math.cos(g.gang)) * .05 * s + Math.sin(g.zeit * 3) * .006;
    t.schwanz.rotation.x = Math.sin(g.zeit * (o.freut ? 26 : 9)) * (o.freut ? .7 : .3); return;
  }
  const t = g.teile, s = Math.min(1, tempo / 1.2), a = Math.min(1.05, .35 + tempo * .16) * s; g.gang += dt * (4 + tempo * 3.1) * (tempo > .1 ? 1 : 0); g.zeit = (g.zeit || 0) + dt;
  const w = Math.sin(g.gang) * a; t.bl.rotation.z = w; t.br.rotation.z = -w; let al = -w * .8, ar = w * .8, neig = 0, y = Math.abs(Math.cos(g.gang)) * .06 * s + Math.sin(g.zeit * 2.2) * .008, sy = 1;
  if (g.wache) ar = .9 + Math.sin(g.gang) * .08;
  if (o.schleich) { neig = -.3; sy = .86; al = .95 + Math.sin(g.gang * .5) * .25; ar = .95 - Math.sin(g.gang * .5) * .25; y -= .03; }
  if (o.renn) { neig = -.25; al *= 1.3; ar = g.wache ? 1.5 : ar * 1.3; }
  if (o.jagd) { al = 2.4 + Math.sin(g.zeit * 18) * .25; }
  if (o.werkelt) { al = 1.35 + Math.sin(g.zeit * 14) * .25; ar = 1.35 - Math.sin(g.zeit * 14) * .25; }
  if (o.decke) { al = 2.9; ar = 2.9; t.bl.rotation.z = -1.1; t.br.rotation.z = -1.1; }
  if (o.winkt) { al = .5 + Math.sin(g.zeit * 9) * .3; ar = .5; neig = -.55; sy = .8; }
  if (o.schlaeft) { neig = -.32 + Math.sin(g.zeit * 1.3) * .05; }
  if (o.sitzt) { t.bl.rotation.z = t.br.rotation.z = 1.4; y = -.12; al = ar = 1.1; }
  if (o.rutscht) { neig = .3; t.bl.rotation.z = 1; t.br.rotation.z = .7; al = 2; ar = 2; }
  t.koerper.rotation.z = neig; t.koerper.position.set(neig ? -neig * .12 : 0, y, 0); t.koerper.scale.y = sy; t.al.position.y = t.ar.position.y = .8 * sy + y; t.al.position.x = t.ar.position.x = -neig * .75; t.al.rotation.z = al; t.ar.rotation.z = ar;
}

/* ---------- Beute und Diamant ---------- */
function brillant(r, farbe = '#bfeaff') {
  const p = [], c = [], n = 8, k = new T.Color(farbe), oben = r * .42, krone = r, unten = -r * .95, tisch = r * .58;
  const pt = (rad, y, i, v = 0) => { const a = (i + v) / n * Math.PI * 2; return [Math.cos(a) * rad, y, Math.sin(a) * rad]; };
  const tri = (a, b, d, h) => { p.push(...a, ...b, ...d); const q = k.clone().offsetHSL(0, 0, h); for (let i = 0; i < 3; i++) c.push(q.r, q.g, q.b); };
  const ton = [.12, -.12, .05, -.2, .16, -.06, .09, -.16];
  for (let i = 0; i < n; i++) {
    tri([0, oben, 0], pt(tisch, oben, i + 1), pt(tisch, oben, i), .1 + ton[i] * .3); tri(pt(tisch, oben, i), pt(tisch, oben, i + 1), pt(krone, 0, i, .5), ton[(i + 3) % 8]);
    tri(pt(tisch, oben, i + 1), pt(krone, 0, i + 1, .5), pt(krone, 0, i, .5), ton[(i + 5) % 8]); tri(pt(krone, 0, i, .5), pt(krone, 0, i + 1, .5), [0, unten, 0], ton[i] - .08);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const gr = new T.Group(), m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); m.castShadow = true; gr.add(m);
  const l = new T.Mesh(g, matLinie); l.scale.setScalar(1.07); gr.add(l); gr.add(new T.LineSegments(new T.EdgesGeometry(g, 8), new T.LineBasicMaterial({ color: '#2d5b86' }))); return gr;
}
function beuteStueck(b, art) {
  const g = '#ffc93c';
  ({ maske: () => b.add('kugel', g, 0, .22, 0, .3, .42, .2).add('box', '#2d6fb0', 0, .4, -.02, .36, .1, .16, { l: .02 }).add('kugel', '#1c1526', -.06, .26, .1, .06, .04, .04, { l: 0 }).add('kugel', '#1c1526', .06, .26, .1, .06, .04, .04, { l: 0 }),
    krug: () => b.add('kugel', '#d8622f', 0, .2, 0, .34, .36, .34).add('topf', '#1c1526', 0, .42, 0, .22, .14, .22, { l: .02 }).add('rohr', '#fff0d2', 0, .2, 0, .345, .06, .345, { l: 0 }),
    krone: () => { b.add('rohr', g, 0, .12, 0, .36, .16, .36); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.add('kegel', g, Math.cos(a) * .15, .27, Math.sin(a) * .15, .1, .2, .1, { l: .015 }).add('kugel', '#e8375c', Math.cos(a) * .18, .13, Math.sin(a) * .18, .07, .07, .07, { l: 0 }); } },
    banane: () => b.add('kugel', g, 0, .14, 0, .5, .15, .17, { rz: .25 }).add('kugel', g, .2, .24, 0, .25, .13, .14, { rz: .95 }).add('box', '#7a4b1c', .27, .36, 0, .05, .1, .05, { l: .012 }),
    globus: () => b.add('kugel', '#c9d6e2', 0, .3, 0, .34, .34, .34).add('ring', '#8c98a8', 0, .3, 0, .5, .5, .5, { rx: .5, l: .015 }).add('glocke', '#8c98a8', 0, .06, 0, .24, .12, .24),
    meteorit: () => b.add('stein', '#6a5a78', 0, .2, 0, .46, .4, .42).add('stein', '#7dffcf', .1, .32, .08, .14, .14, .14, { l: 0 }),
    kette: () => b.add('glocke', '#2b2438', 0, .16, 0, .3, .32, .3).add('ring', g, 0, .26, .04, .36, .36, .3, { rx: 1.1, l: .012 }).add('stein', '#ff2e55', 0, .16, .17, .15, .17, .12, { l: .015 }),
    ringe: () => { b.add('box', '#5b2a6e', 0, .06, 0, .5, .1, .3); for (let i = 0; i < 4; i++) b.add('ring', g, -.17 + i * .115, .17, 0, .15, .15, .15, { l: .01, ry: .4 }); },
    gold: () => { for (const [x, y, z] of [[-.12, .07, 0], [.12, .07, 0], [0, .19, 0]]) b.add('box', g, x, y, z, .2, .11, .36, { l: .02 }); },
    ei: () => b.add('kugel', '#ff9db5', 0, .26, 0, .3, .42, .3).add('rohr', g, 0, .26, 0, .305, .05, .305, { l: 0 }).add('topf', g, 0, .05, 0, .2, .1, .2),
    rettungsring: () => { b.add('ring', g, 0, .3, 0, .62, .62, .6); for (let i = 0; i < 4; i++) b.add('box', '#fff', Math.cos(i * Math.PI / 2 + .78) * .25, .3 + Math.sin(i * Math.PI / 2 + .78) * .25, 0, .12, .12, .16, { rz: i * Math.PI / 2 + .78, l: 0 }); },
    chips: () => { for (const [x, z, n] of [[-.13, 0, 5], [.13, .06, 3], [.02, -.14, 4]]) for (let i = 0; i < n; i++) b.add('rohr', i % 2 ? '#e6edf5' : '#3f7de0', x, .04 + i * .06, z, .22, .05, .22, { l: .01 }); },
    wuerfel: () => { for (const [x, y, z, w] of [[-.09, .13, 0, .3], [.13, .11, .08, .9]]) b.add('box', '#d8143f', x, y, z, .22, .22, .22, { ry: w, l: .018 }).add('kugel', '#fff', x, y + .115, z, .06, .02, .06, { l: 0 }).add('kugel', '#fff', x + Math.sin(w) * .115, y, z + Math.cos(w) * .115, .05, .05, .05, { l: 0 }); },
    kuebel: () => { b.add('topf', '#dfe9f2', 0, .17, 0, .38, .34, .38).add('ring', '#dfe9f2', 0, .34, 0, .5, .5, .3, { rx: Math.PI / 2, l: .015 }).add('rohr', '#2c7d46', .05, .42, 0, .12, .4, .12, { rz: -.4, l: .02 }).add('stein', '#bfeaff', -.08, .36, .05, .13, .13, .13, { l: .01 }); },
    fisch: () => b.add('kugel', g, 0, .24, 0, .42, .28, .16).add('kegel', g, -.26, .24, 0, .26, .2, .08, { rz: -Math.PI / 2 }).add('kugel', '#1c1526', .13, .28, .075, .05, .06, .03, { l: 0 }).add('kegel', '#ff9d1f', -.02, .4, 0, .18, .12, .05, { l: .015 }),
    schraube: () => { b.add('rohr', g, 0, .28, 0, .16, .14, .16, { rx: Math.PI / 2 }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; b.add('kugel', g, Math.cos(a) * .17, .28 + Math.sin(a) * .17, 0, .28, .17, .06, { rz: a }); } },
    faecher: () => { for (let i = 0; i < 7; i++) { const a = .5 + i * .36; b.add('kugel', i % 2 ? '#bfeaff' : '#ff8fb1', Math.cos(a) * .16, .1 + Math.sin(a) * .22, 0, .4, .1, .05, { rz: a, l: .015 }); } b.add('kugel', g, 0, .1, .02, .1, .1, .08, { l: .012 }); },
    mikro: () => b.add('rohr', '#1c1526', 0, .16, 0, .09, .32, .09, { l: .015 }).add('stein', '#d6f4ff', 0, .4, 0, .24, .26, .24).add('rohr', g, 0, .3, 0, .15, .04, .15, { l: .012 }),
    flasche: () => b.add('rohr', '#a8e0d0', -.03, .16, 0, .24, .42, .24, { rz: Math.PI / 2 }).add('rohr', '#a8e0d0', .25, .16, 0, .1, .16, .1, { rz: Math.PI / 2, l: .02 }).add('rohr', '#b5532f', .34, .16, 0, .09, .06, .09, { rz: Math.PI / 2, l: .015 }).add('box', '#6b3520', -.03, .27, .02, .2, .04, .06, { l: .01 }).add('kegel', '#fff', -.03, .38, .02, .14, .16, .03, { l: .01 }),
    kompass: () => b.add('rohr', g, 0, .09, 0, .42, .12, .42).add('rohr', '#fff', 0, .155, 0, .34, .02, .34, { l: 0 }).add('box', '#e01e3c', .06, .175, 0, .13, .02, .05, { l: 0, ry: .5 }).add('stein', '#2fc46a', 0, .2, 0, .12, .12, .12, { l: .012 }),
    perlen: () => { b.add('glocke', '#5b2a6e', 0, .16, 0, .28, .32, .28); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add('kugel', '#fff6ee', Math.cos(a) * .17, .24 + Math.sin(a) * .05, Math.sin(a) * .17, .085, .085, .085, { l: .01 }); } },
    jeton: () => { b.add('rohr', g, 0, .28, 0, .52, .08, .52, { rx: Math.PI / 2 - .25 }).add('rohr', '#e8375c', 0, .29, .04, .34, .05, .34, { rx: Math.PI / 2 - .25, l: 0 }).add('stein', '#fff', 0, .3, .08, .14, .14, .06, { l: 0 }); },
    bild: () => b.add('box', '#ffc93c', 0, .75, -.45, .95, .68, .07).add('box', '#8ec3a7', 0, .75, -.405, .78, .52, .02, { l: 0 }),
  }[art] || (() => {}))(); return b;
}
Object.assign(Coup, { Fig: { T, TINTE, AKZENT, Bau, matComic, matFlach, matLinie, comic, raster, figur, bewegeFigur, brillant, beuteStueck } });
})();
