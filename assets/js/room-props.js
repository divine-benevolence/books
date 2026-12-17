/* ==========================================================================
   room-props.js — the things that live between the books.

   Turned ceramics, pillar candles that really light the shelf, a brass
   songbird and a porcelain one, an antique globe, an hourglass, a trailing
   pothos, river stones, a small oil painting, old leather journals, a
   bronze ovoid, a carriage clock, bookends, the library ladder, and lamps.
   Every prop is built at real size (metres) and stands on y = 0.
   ========================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { globeMap, paintingMap } from './room-textures.js';

const V2 = (r, y) => new THREE.Vector2(r, y);
const lathe = (pts, seg = 56) => new THREE.LatheGeometry(pts.map(([r, y]) => V2(r, y)), seg);
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ------------------------------------------------------------ materials */
export const M = {
  brass: () => new THREE.MeshStandardMaterial({ color: '#C9A15A', metalness: 1, roughness: .3 }),
  brassOld: () => new THREE.MeshStandardMaterial({ color: '#A8844A', metalness: 1, roughness: .42 }),
  bronze: () => new THREE.MeshStandardMaterial({ color: '#6E4E32', metalness: 1, roughness: .38 }),
  iron: () => new THREE.MeshStandardMaterial({ color: '#1E1C1A', metalness: .6, roughness: .5 }),
  ceramic: (color, gloss = false) => new THREE.MeshPhysicalMaterial({ color, roughness: gloss ? .22 : .62, clearcoat: gloss ? .9 : .15, clearcoatRoughness: gloss ? .12 : .5 }),
  glass: () => new THREE.MeshPhysicalMaterial({ color: '#E8F0EE', roughness: .04, metalness: 0, transparent: true, opacity: .22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
  wood: (color = '#5B3A22') => new THREE.MeshStandardMaterial({ color, roughness: .55 }),
  stone: color => new THREE.MeshStandardMaterial({ color, roughness: .82 }),
  marble: () => new THREE.MeshPhysicalMaterial({ color: '#E9E3D8', roughness: .25, clearcoat: .5 }),
  linen: () => new THREE.MeshStandardMaterial({ color: '#EDE3CF', roughness: .9, side: THREE.DoubleSide, emissive: '#FFB866', emissiveIntensity: 0 }),
};
function mesh(geo, mat, { cast = true, receive = true } = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; return m; }
function prop(name, w, h) { const g = new THREE.Group(); g.userData = { name, w, h, kind: 'prop' }; return g; }

/* ------------------------------------------------------------ ceramics */
const PROFILES = {
  moon: [[0, 0], [.055, 0], [.075, .008], [.1, .04], [.118, .09], [.12, .13], [.11, .175], [.085, .21], [.05, .232], [.04, .24], [.043, .255], [.038, .257], [.032, .25], [.0, .25]],
  bud: [[0, 0], [.028, 0], [.038, .012], [.044, .034], [.04, .06], [.024, .084], [.012, .108], [.011, .146], [.016, .158], [.012, .16], [0, .152]],
  amphora: [[0, 0], [.038, 0], [.048, .02], [.072, .09], [.082, .15], [.077, .2], [.054, .258], [.034, .298], [.031, .33], [.039, .344], [.034, .347], [0, .34]],
  bottle: [[0, 0], [.048, 0], [.055, .01], [.057, .14], [.05, .17], [.022, .2], [.015, .27], [.019, .288], [.016, .29], [0, .285]],
  bowl: [[0, 0], [.05, 0], [.06, .004], [.09, .024], [.108, .052], [.113, .068], [.104, .07], [.098, .06], [.078, .036], [.05, .017], [0, .014]],
  pot: [[0, 0], [.055, 0], [.06, .006], [.07, .1], [.078, .118], [.08, .124], [.073, .124], [.066, .11], [0, .11]],
};
export function vase(kind = 'moon', color = '#E8E1D2', gloss = true, name) {
  const g = prop(name || { moon: 'Moon jar', bud: 'Bud vase', amphora: 'Tall vase', bottle: 'Bottle vase', bowl: 'Shallow bowl', pot: 'Pot' }[kind], 0, 0);
  const m = mesh(lathe(PROFILES[kind]), M.ceramic(color, gloss));
  g.add(m);
  const box = new THREE.Box3().setFromObject(m); const s = box.getSize(new THREE.Vector3());
  g.userData.w = s.x; g.userData.h = s.y;
  return g;
}

/* ------------------------------------------------------------- candles */
function flameTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 92, 2, 32, 80, 58);
  g.addColorStop(0, 'rgba(255,255,245,1)'); g.addColorStop(.18, 'rgba(255,236,170,.95)'); g.addColorStop(.45, 'rgba(255,160,60,.55)'); g.addColorStop(1, 'rgba(255,100,20,0)');
  x.fillStyle = g; x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(54, 50, 52, 110, 32, 120); x.bezierCurveTo(12, 110, 10, 50, 32, 4); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,110,.55)'); g.addColorStop(.3, 'rgba(255,150,70,.18)'); g.addColorStop(1, 'rgba(255,120,40,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let FLAME = null, GLOW = null;
export function candle(h = .12, r = .032, { holder = true, hurricane = false } = {}) {
  FLAME ||= flameTexture(); GLOW ||= glowTexture();
  const g = prop(hurricane ? 'Candle in a hurricane glass' : 'Pillar candle', r * 2.6, h + .02);
  const wax = new THREE.MeshPhysicalMaterial({ color: '#EFE6D3', roughness: .58, sheen: .4, sheenColor: '#fff3dd', emissive: '#FF9A40', emissiveIntensity: 0 });
  const base = holder ? .012 : 0;
  if (holder) {
    const dish = mesh(lathe([[0, 0], [r * 1.5, 0], [r * 1.6, .004], [r * 1.55, .012], [r * 1.45, .012], [r * 1.38, .006], [0, .006]]), M.brassOld());
    g.add(dish);
  }
  const body = mesh(lathe([[0, 0], [r, 0], [r, h - .008], [r * .96, h - .002], [r * .88, h], [r * .7, h - .006], [r * .3, h - .01], [0, h - .011]]), wax);
  body.position.y = base; g.add(body);
  const wick = mesh(new THREE.CylinderGeometry(.0011, .0013, .012, 6), new THREE.MeshStandardMaterial({ color: '#1a1410', roughness: 1 }), { cast: false });
  wick.position.y = base + h - .005; g.add(wick);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLAME, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: new THREE.Color(1.6, 1.3, 1) }));
  flame.scale.set(.016, .036, 1); flame.position.y = base + h + .012; g.add(flame);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .9 }));
  glow.scale.set(.16, .16, 1); glow.position.y = base + h + .01; g.add(glow);
  if (hurricane) {
    const gl = mesh(lathe([[r * 1.9, 0], [r * 2.1, .06], [r * 2.2, .14], [r * 2, .22], [r * 1.9, .24]], 40), M.glass(), { cast: false });
    g.add(gl); g.userData.w = r * 4.4;
  }
  g.userData.flame = { flame, glow, wax, top: new THREE.Vector3(0, base + h + .02, 0), seed: Math.random() * 100 };
  return g;
}

/* --------------------------------------------------------------- birds */
export function bird(style = 'brass', { perch = true } = {}) {
  const name = { brass: 'Brass songbird', porcelain: 'Porcelain wren', walnut: 'Carved walnut bird' }[style];
  const g = prop(name, .14, .12);
  const mat = style === 'brass' ? M.brass() : style === 'porcelain' ? M.ceramic('#F2EEE6', true) : M.wood('#5A3A22');
  const b = new THREE.Group();
  const body = mesh(lathe([[0, 0], [.016, .008], [.027, .028], [.031, .05], [.029, .072], [.022, .092], [.012, .106], [0, .112]], 32), mat);
  body.rotation.z = -Math.PI / 2 - .32; body.scale.set(1, 1, .86); body.position.set(-.05, .045, 0);
  const head = mesh(new THREE.SphereGeometry(.021, 28, 20), mat); head.position.set(.05, .086, 0); head.scale.set(1.05, 1, .92);
  const beak = mesh(new THREE.ConeGeometry(.0055, .022, 12), style === 'porcelain' ? M.ceramic('#D9A441', true) : mat); beak.rotation.z = -Math.PI / 2 - .05; beak.position.set(.078, .084, 0);
  const tail = mesh(new RoundedBoxGeometry(.06, .006, .03, 2, .003), mat); tail.position.set(-.085, .055, 0); tail.rotation.z = .5;
  b.add(body, head, beak, tail);
  if (style === 'porcelain') {
    const eyeM = new THREE.MeshStandardMaterial({ color: '#111', roughness: .3 });
    [-1, 1].forEach(s => { const e = mesh(new THREE.SphereGeometry(.0028, 10, 8), eyeM); e.position.set(.062, .092, s * .017); b.add(e); });
  }
  const legM = style === 'brass' ? mat : M.brassOld();
  [-1, 1].forEach(s => { const l = mesh(new THREE.CylinderGeometry(.0018, .0018, .03, 6), legM); l.position.set(.002, .018, s * .008); b.add(l); });
  g.add(b);
  if (perch) {
    const base = mesh(new RoundedBoxGeometry(.11, .012, .05, 2, .004), style === 'brass' ? M.marble() : M.wood('#3E2817'));
    base.position.y = .006; b.position.y = .012; g.add(base);
  }
  return g;
}

/* --------------------------------------------------------------- globe */
export function globe() {
  const g = prop('Antique globe', .26, .36);
  const map = globeMap();
  const sphere = mesh(new THREE.SphereGeometry(.105, 64, 40), new THREE.MeshPhysicalMaterial({ map, roughness: .45, clearcoat: .6, clearcoatRoughness: .3 }));
  const tilt = new THREE.Group(); tilt.rotation.z = .41; tilt.position.y = .215;
  sphere.rotation.y = 1.2; tilt.add(sphere);
  const mer = mesh(new THREE.TorusGeometry(.116, .0035, 8, 96, Math.PI * 1.25), M.brass()); mer.rotation.z = -Math.PI * .125 + Math.PI / 2; mer.rotation.y = Math.PI / 2; tilt.add(mer);
  const axis = mesh(new THREE.CylinderGeometry(.0025, .0025, .25, 8), M.brass()); tilt.add(axis);
  const stand = mesh(lathe([[0, 0], [.075, 0], [.078, .012], [.06, .02], [.022, .03], [.016, .07], [.024, .09], [.012, .1], [0, .1]]), M.wood('#3B2414'));
  const yoke = mesh(new THREE.CylinderGeometry(.006, .006, .03, 8), M.brass()); yoke.position.y = .105;
  g.add(stand, yoke, tilt); g.userData.spin = sphere;
  return g;
}

/* ------------------------------------------------------------ hourglass */
export function hourglass() {
  const g = prop('Hourglass', .1, .2);
  const wood = M.wood('#4A2F1C');
  const cap = new RoundedBoxGeometry(.1, .014, .1, 2, .004);
  const lo = mesh(cap, wood); lo.position.y = .007; const hi = mesh(cap, wood); hi.position.y = .193;
  const glass = mesh(lathe([[.0, .014], [.03, .016], [.038, .04], [.032, .075], [.008, .1], [.032, .125], [.038, .16], [.03, .184], [.0, .186]], 40), M.glass(), { cast: false });
  const sand = new THREE.MeshStandardMaterial({ color: '#D2AE72', roughness: .95 });
  const pile = mesh(lathe([[0, .014], [.033, .016], [.02, .03], [0, .045]], 24), sand);
  const top = mesh(lathe([[0, .118], [.012, .118], [.03, .14], [.032, .148], [0, .148]], 24), sand);
  g.add(lo, hi, glass, pile, top);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + .4; const p = mesh(new THREE.CylinderGeometry(.004, .004, .172, 8), wood); p.position.set(Math.cos(a) * .042, .1, Math.sin(a) * .042); g.add(p); }
  return g;
}

/* ----------------------------------------------------------- the plant */
function leafGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.bezierCurveTo(.5, .1, .62, .62, 0, 1.05); s.bezierCurveTo(-.62, .62, -.5, .1, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 10);
  const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, -Math.abs(x) * .28 + Math.sin(y * 3) * .03); }
  geo.computeVertexNormals(); return geo;
}
export function trailingPlant({ seed = 3, drop = .55, pot = '#B5653F' } = {}) {
  const g = prop('Trailing pothos', .2, .2);
  const R = rng(seed);
  const p = mesh(lathe(PROFILES.pot), M.ceramic(pot, false)); p.scale.set(1.05, 1.05, 1.05); g.add(p);
  const soil = mesh(new THREE.CircleGeometry(.07, 24), new THREE.MeshStandardMaterial({ color: '#2B2018', roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.position.y = .108; g.add(soil);
  const leaf = leafGeometry();
  const mats = new THREE.MeshStandardMaterial({ roughness: .55, side: THREE.DoubleSide, vertexColors: false });
  const vines = 9, leaves = [];
  const stemMat = new THREE.MeshStandardMaterial({ color: '#4C6B33', roughness: .7 });
  for (let v = 0; v < vines; v++) {
    const a = (v / vines) * Math.PI * 1.4 - Math.PI * .2 + (R() - .5) * .3;     // mostly toward the front (+z)
    const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const len = drop * (.35 + R() * .75);
    const pts = [new THREE.Vector3(out.x * .06, .12, out.z * .06), new THREE.Vector3(out.x * .14, .16 + R() * .03, out.z * .14),
      new THREE.Vector3(out.x * .22, .06, out.z * .24 + .04), new THREE.Vector3(out.x * .25, -len * .5, out.z * .26 + .1), new THREE.Vector3(out.x * (.24 + R() * .1), -len, out.z * .24 + .12)];
    const curve = new THREE.CatmullRomCurve3(pts);
    g.add(mesh(new THREE.TubeGeometry(curve, 40, .0022, 5), stemMat, { receive: false }));
    const n = Math.round(len * 26 + 5);
    for (let i = 1; i <= n; i++) leaves.push({ curve, t: i / (n + 1), size: .03 + R() * .028 * (1 - i / n * .4), rot: R() * Math.PI * 2, tilt: R() });
  }
  for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2; leaves.push({ center: new THREE.Vector3(Math.cos(a) * .05, .14 + R() * .06, Math.sin(a) * .05), size: .04 + R() * .02, rot: a, tilt: R() }); }
  const inst = new THREE.InstancedMesh(leaf, mats, leaves.length);
  inst.castShadow = true; inst.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  leaves.forEach((L, i) => {
    const pos = L.center || L.curve.getPoint(L.t);
    const tan = L.curve ? L.curve.getTangent(L.t) : new THREE.Vector3(0, 1, 0);
    e.set(-Math.PI / 2 + .9 + L.tilt * .8, Math.atan2(tan.x, tan.z) + (L.rot - Math.PI) * .6, (L.tilt - .5) * 1.2); q.setFromEuler(e);
    m4.compose(pos, q, new THREE.Vector3(L.size, L.size, L.size)); inst.setMatrixAt(i, m4);
    col.setHSL(.25 + R() * .06, .45 + R() * .2, .22 + R() * .12); if (R() > .7) col.lerp(new THREE.Color('#C9D27A'), .35);
    inst.setColorAt(i, col);
  });
  g.add(inst);
  return g;
}
export function uprightPlant({ seed = 9 } = {}) {
  const g = prop('Snake plant', .16, .5);
  const R = rng(seed);
  g.add(mesh(lathe(PROFILES.pot), M.ceramic('#E9E4DA', false)));
  const s = new THREE.Shape(); s.moveTo(-.5, 0); s.quadraticCurveTo(-.6, .6, 0, 1); s.quadraticCurveTo(.6, .6, .5, 0);
  const geo = new THREE.ShapeGeometry(s, 8);
  for (let i = 0; i < 11; i++) {
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(.27 + R() * .04, .35, .22 + R() * .08), roughness: .45, side: THREE.DoubleSide });
    const l = mesh(geo, m); const h = .22 + R() * .28; l.scale.set(.045, h, 1);
    const a = R() * Math.PI * 2; l.position.set(Math.cos(a) * .03, .11, Math.sin(a) * .03); l.rotation.set((R() - .5) * .3, a, (R() - .5) * .35);
    g.add(l);
  }
  return g;
}

/* -------------------------------------------------------------- stones */
export function cairn(seed = 5) {
  const g = prop('River stones', .16, .12);
  const R = rng(seed); let y = 0;
  const sizes = [[.075, .026, .06], [.062, .022, .052], [.05, .02, .042], [.038, .018, .032]];
  sizes.forEach(([a, b, c], i) => {
    const m = mesh(new THREE.SphereGeometry(1, 32, 20), M.stone(['#8F8A80', '#B8B0A2', '#6E6A64', '#CFC7B8'][i]));
    m.scale.set(a, b, c); y += b * (i ? 1.75 : 1); m.position.set((R() - .5) * .012, y, (R() - .5) * .01); m.rotation.y = R() * 3; y += b * .1;
    g.add(m);
  });
  return g;
}

/* -------------------------------------------------- a framed painting */
export function frame({ w = .3, h = .24, seed = 1, gilt = true, palette } = {}) {
  const g = prop('A small oil painting', w, h);
  const fm = gilt ? new THREE.MeshStandardMaterial({ color: '#B08A4A', metalness: .9, roughness: .35 }) : new THREE.MeshStandardMaterial({ color: '#141210', roughness: .5 });
  const t = .022, d = .025;
  const parts = [[w, t, 0, h / 2 - t / 2], [w, t, 0, -h / 2 + t / 2], [t, h, -w / 2 + t / 2, 0], [t, h, w / 2 - t / 2, 0]];
  parts.forEach(([pw, ph, x, y]) => { const m = mesh(new RoundedBoxGeometry(pw, ph, d, 2, .006), fm); m.position.set(x, y, 0); g.add(m); });
  const mat = mesh(new THREE.PlaneGeometry(w - t * 2, h - t * 2), new THREE.MeshStandardMaterial({ color: '#EFE8D9', roughness: .9 }));
  mat.position.z = -.004; g.add(mat);
  const art = mesh(new THREE.PlaneGeometry(w - t * 2 - .03, h - t * 2 - .03), new THREE.MeshStandardMaterial({ map: paintingMap(seed, palette), roughness: .7 }));
  art.position.z = -.003; g.add(art);
  const inner = new THREE.Group(); g.children.forEach(c => inner.add(c.clone())); g.clear();
  inner.position.y = h / 2; inner.rotation.x = -.11; inner.position.z = -.01; g.add(inner);
  return g;
}

/* ---------------------------------------------------- leather journals */
function leatherTexture(colour, seed) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = colour; x.fillRect(0, 0, 64, 256);
  const R = rng(seed);
  for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${R() > .5 ? '255,240,220' : '0,0,0'},${R() * .08})`; x.fillRect(R() * 64, R() * 256, 2, 2); }
  x.fillStyle = '#C9A15A'; [26, 34, 222, 230].forEach(y => x.fillRect(4, y, 56, 3));
  x.fillStyle = 'rgba(0,0,0,.25)'; [60, 110, 160].forEach(y => x.fillRect(0, y, 64, 5));
  x.fillStyle = 'rgba(255,255,255,.08)'; [58, 108, 158].forEach(y => x.fillRect(0, y, 64, 2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function journals(n = 3, seed = 2, { flat = true } = {}) {
  const g = prop('Old leather journals', .2, .1);
  const R = rng(seed); const cols = ['#5A1E16', '#6B4A2A', '#2E3B2A', '#3B2A20', '#7A2E1F'];
  let y = 0;
  for (let i = 0; i < n; i++) {
    const L = .16 + R() * .06, D = .11 + R() * .04, T = .022 + R() * .02;
    const leather = new THREE.MeshStandardMaterial({ color: cols[(i + seed) % cols.length], roughness: .62 });
    const spine = new THREE.MeshStandardMaterial({ map: leatherTexture(cols[(i + seed) % cols.length], seed * 10 + i), roughness: .55 });
    const page = new THREE.MeshStandardMaterial({ color: '#D9CBAE', roughness: .9 });
    const mats = flat ? [leather, leather, leather, leather, spine, page] : [leather, leather, page, page, spine, page];
    const geo = flat ? new RoundedBoxGeometry(L, T, D, 2, .003) : new RoundedBoxGeometry(T, L, D, 2, .003);
    const b = mesh(geo, flat ? leather : leather);
    if (!flat) b.material = leather;
    // a separate spine plate so the gilt bands show
    const sp = mesh(new THREE.PlaneGeometry(flat ? L * .98 : T * .9, flat ? T * .9 : L * .98), spine);
    if (flat) { sp.rotation.z = Math.PI / 2; sp.rotation.z = 0; const tt = spine.map; tt.center.set(.5, .5); tt.rotation = Math.PI / 2; }
    sp.position.z = D / 2 + .0005;
    const one = new THREE.Group(); one.add(b, sp);
    if (flat) { one.position.set((R() - .5) * .02, y + T / 2, (R() - .5) * .01); one.rotation.y = (R() - .5) * .12; y += T; }
    else { one.position.set(i * (T + .002), L / 2, 0); }
    g.add(one);
    void mats;
  }
  g.userData.h = flat ? y : .2;
  return g;
}

/* ------------------------------------------------------ bronze ovoid */
export function ovoid() {
  const g = prop('Bronze ovoid', .1, .22);
  const plinth = mesh(new RoundedBoxGeometry(.095, .06, .095, 2, .004), M.stone('#D8CDB8')); plinth.position.y = .03;
  const egg = mesh(lathe([[0, 0], [.02, .004], [.042, .03], [.05, .07], [.045, .11], [.028, .14], [0, .152]], 48), M.bronze());
  egg.position.y = .06; egg.rotation.z = .12;
  g.add(plinth, egg); return g;
}

/* ------------------------------------------------------ carriage clock */
function clockFace() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#F1E9D8'; x.beginPath(); x.arc(128, 128, 126, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#2A221A'; x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 112, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#2A221A'; x.font = '600 22px "Cormorant Garamond", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i * Math.PI / 6 - Math.PI / 2; x.fillText(n, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); });
  x.lineCap = 'round'; x.lineWidth = 5; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 44, 128 - 30); x.stroke();
  x.lineWidth = 3; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 - 10, 128 - 80); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function clock() {
  const g = prop('Carriage clock', .11, .13);
  const body = mesh(new RoundedBoxGeometry(.1, .11, .07, 3, .008), M.brass()); body.position.y = .065;
  const face = mesh(new THREE.CircleGeometry(.036, 40), new THREE.MeshStandardMaterial({ map: clockFace(), roughness: .4 })); face.position.set(0, .068, .0355);
  const handle = mesh(new THREE.TorusGeometry(.03, .003, 8, 24, Math.PI), M.brass()); handle.position.y = .122;
  g.add(body, face, handle); return g;
}

/* ------------------------------------------------------------ bookend */
export function bookend(kind = 'marble') {
  const g = prop(kind === 'marble' ? 'Marble bookend' : 'Brass bookend', .05, .16);
  if (kind === 'marble') { const b = mesh(new RoundedBoxGeometry(.05, .15, .12, 3, .006), M.marble()); b.position.y = .075; g.add(b); }
  else {
    const m = M.brass(); const base = mesh(new RoundedBoxGeometry(.11, .006, .12, 2, .002), m); base.position.y = .003;
    const up = mesh(new RoundedBoxGeometry(.006, .16, .12, 2, .002), m); up.position.set(-.052, .08, 0); g.add(base, up);
  }
  return g;
}

/* ----------------------------------------------------- the ladder */
export function ladder(height = 3.02, foot = .8, woodMat) {
  const g = prop('Library ladder', .5, height);
  const len = Math.hypot(height, foot), ang = Math.atan2(foot, height);
  const w = woodMat || M.wood('#4A2F1C');
  const inner = new THREE.Group(); inner.rotation.x = -ang;
  [-.22, .22].forEach(x => { const r = mesh(new RoundedBoxGeometry(.045, len, .028, 2, .006), w); r.position.set(x, len / 2, 0); inner.add(r); });
  const n = Math.floor(len / .3);
  for (let i = 1; i < n; i++) { const r = mesh(new RoundedBoxGeometry(.44, .022, .09, 2, .006), w); r.position.set(0, i * len / n, .02); inner.add(r); }
  const brass = M.brass();
  [-.22, .22].forEach(x => {
    const hook = mesh(new THREE.TorusGeometry(.022, .006, 8, 16, Math.PI), brass); hook.position.set(x, len - .01, -.02); hook.rotation.y = Math.PI / 2; inner.add(hook);
    const wheel = mesh(new THREE.CylinderGeometry(.03, .03, .018, 20), brass); wheel.rotation.z = Math.PI / 2; wheel.position.set(x, .03, 0); inner.add(wheel);
  });
  g.add(inner);
  return g;
}

/* ------------------------------------------------------------- lamps */
export function floorLamp() {
  const g = prop('Reading lamp', .4, 1.75);
  const metal = M.brassOld();
  const base = mesh(lathe([[0, 0], [.15, 0], [.152, .012], [.13, .022], [.02, .028], [0, .028]]), metal);
  const pole = mesh(new THREE.CylinderGeometry(.011, .011, 1.42, 12), metal); pole.position.y = .74;
  const shadeMat = M.linen();
  const shade = mesh(new THREE.CylinderGeometry(.17, .21, .27, 48, 1, true), shadeMat); shade.position.y = 1.52;
  const bulb = mesh(new THREE.SphereGeometry(.03, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#FFD9A0', emissiveIntensity: 0 }), { cast: false }); bulb.position.y = 1.47;
  const spider = mesh(new THREE.TorusGeometry(.17, .003, 6, 40), metal); spider.rotation.x = Math.PI / 2; spider.position.y = 1.655;
  g.add(base, pole, shade, bulb, spider);
  g.userData.lamp = { shadeMat, bulb, light: new THREE.Vector3(0, 1.5, 0) };
  return g;
}
export function pendant() {
  const g = prop('Pendant lamp', .4, .8);
  const metal = M.brass();
  const cord = mesh(new THREE.CylinderGeometry(.004, .004, .6, 6), M.iron()); cord.position.y = .3 + .16;
  const dome = mesh(lathe([[.02, .17], [.06, .165], [.14, .11], [.19, .03], [.2, 0], [.195, 0], [.185, .03], [.135, .105], [.058, .158], [.02, .163]], 48), metal);
  const bulb = mesh(new THREE.SphereGeometry(.04, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#FFD9A0', emissiveIntensity: 0 }), { cast: false }); bulb.position.y = .06;
  g.add(cord, dome, bulb);
  g.userData.lamp = { shadeMat: null, bulb, light: new THREE.Vector3(0, .05, 0) };
  return g;
}
