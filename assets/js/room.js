/* ==========================================================================
   room.js — the reading room, in WebGL.

   A plaster room with a beamed ceiling, a parquet floor and a casement
   window in each side wall. Against the back wall stands a floor-to-ceiling
   bookcase: five bays, panelled cupboards below, a cornice above, a brass
   rail with a rolling ladder. The books are built at their real sizes from
   the generated bindings; between them sit the things one keeps on shelves.

   The light is the point of it. Sun through a window (morning, noon or the
   golden hour; left, right or a skylight) throws the mullions across the
   shelves, with shafts and drifting dust; or a reading lamp; or candles.

   The camera is a shift lens: verticals stay vertical, like an interior
   photograph. Drag to slide along the wall, scroll to step closer. Click a
   book and it is drawn from the shelf, brought to you and opened; the page
   rectangle is handed to the reader, which grows it into the web page.
   ========================================================================== */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SHELVES, byId, progressLabel, pct } from './data.js';
import { drawCover, drawSpine, drawBack, drawEndpaper, drawTitlePage, drawPageEdge, lum } from './covers.js';
import { woodMaps, WALLS, plasterMaps, floorMaps, rugMap, skyMap, blobMap } from './room-textures.js';
import * as P from './room-props.js';
import { readingRect } from './opener.js';

/* ------------------------------------------------------------ the plan */
const RW = 3.2, RH = 3.4, RD = 7.0, WT = .26;                  // room half-width, height, depth; wall thickness
const CW = 2.95, STILE = .05, BAY = 1.12, NB = 5;              // bookcase half-width, stiles, bays
const BASE = .9, PITCH = .446, CLEAR = .414, BOARD = .032, NR = 5, DEPTH = .38, LOW = .5;
const TOP = BASE + NR * PITCH;                                  // 3.13
const WIN = { z0: .55, z1: 1.75, y0: .8, y1: 2.8 };
const SKY = { x0: -1, x1: 1, z0: 1.0, z1: 2.4 };
const LADDER_X = -CW + STILE / 2 + (BAY + STILE);               // on the first stile
const bayX = b => -CW + STILE + BAY / 2 + b * (BAY + STILE);
const rowY = r => BASE + r * PITCH;
const HOME = { x: 0, y: 1.45, z: 5.8 };
const ZMIN = 1.45;
const SHIFT = .12;                                              // vertical lens shift
const Y = new THREE.Vector3(0, 1, 0);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

/* boxes whose texture is projected in metres, with the grain along an axis */
function box(w, h, d, x, y, z, { grain = null, tw = .4, th = 1.15, seed = 0 } = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  const size = [w, h, d], R = rng(seed * 7919 + Math.round((x + y * 3 + z * 7) * 1000));
  const off = [R() * 4, R() * 4];
  for (let i = 0; i < pos.count; i++) {
    const n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
    const ax = n[0] > .5 ? 0 : n[1] > .5 ? 1 : 2;
    const o = [0, 1, 2].filter(k => k !== ax);
    const along = grain !== null && o.includes(grain) ? grain : grain === null && o.includes(1) ? 1 : (size[o[0]] >= size[o[1]] ? o[0] : o[1]);
    const across = o.find(k => k !== along);
    const p = [pos.getX(i) + x, pos.getY(i) + y, pos.getZ(i) + z];
    uv.setXY(i, (p[across] + off[0]) / tw, (p[along] + off[1]) / th);
  }
  g.translate(x, y, z);
  return g;
}
const span = (a, b) => [b - a, (a + b) / 2];
function boxAB(x0, x1, y0, y1, z0, z1, o) { const [w, x] = span(x0, x1), [h, y] = span(y0, y1), [d, z] = span(z0, z1); return box(w, h, d, x, y, z, o); }
function mesh(geo, mat, cast = true, receive = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; return m; }

/* panes of a window: frame width fw, mullions mw */
function panes(a0, a1, b0, b1, na, nb, fw = .06, mw = .04) {
  const A = (a1 - a0 - 2 * fw - (na - 1) * mw) / na, B = (b1 - b0 - 2 * fw - (nb - 1) * mw) / nb, out = [];
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) {
    const pa = a0 + fw + i * (A + mw), pb = b0 + fw + j * (B + mw);
    out.push({ a0: pa, a1: pa + A, b0: pb, b1: pb + B });
  }
  return out;
}

/* ------------------------------------------------------------ shaders */
const ShaftMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 0 }, uTime: { value: 0 } },
  vertexShader: /* glsl */`
    attribute float aS; varying float vS; varying vec3 vN; varying vec3 vW;
    void main() { vS = aS; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
    uniform vec3 uColor; uniform float uOpacity; uniform float uTime; varying float vS; varying vec3 vN; varying vec3 vW;
    void main() {
      vec3 V = normalize(cameraPosition - vW);
      float facing = pow(abs(dot(normalize(vN), V)), 1.7);
      float a = uOpacity * facing * smoothstep(0.0, 0.07, vS) * pow(1.0 - vS, 1.5);
      float n = sin(vW.x * 2.1 + uTime * 0.21) * sin(vW.y * 1.7 - uTime * 0.13) * sin(vW.z * 2.3 + uTime * 0.17);
      a *= 0.78 + 0.22 * n;
      gl_FragColor = vec4(uColor * a, 1.0);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const DustMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 0 }, uTime: { value: 0 }, uSize: { value: 15 }, uPR: { value: 1 } },
  vertexShader: /* glsl */`
    attribute vec4 aRnd; uniform float uTime; uniform float uSize; uniform float uPR; varying float vA;
    void main() {
      vec3 p = position;
      float t = uTime;
      p.x += sin(t * 0.11 * (0.5 + aRnd.x) + aRnd.y * 6.28) * 0.05;
      p.y += sin(t * 0.07 * (0.5 + aRnd.z) + aRnd.w * 6.28) * 0.07 - mod(t * 0.006 * (0.3 + aRnd.x) + aRnd.z, 1.0) * 0.12;
      p.z += cos(t * 0.09 * (0.5 + aRnd.w) + aRnd.x * 6.28) * 0.05;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uSize * uPR * (0.35 + aRnd.z * 0.9) / -mv.z;
      vA = (0.3 + 0.7 * aRnd.y) * (0.65 + 0.35 * sin(t * (0.6 + aRnd.w) + aRnd.x * 20.0));
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uColor; uniform float uOpacity; varying float vA;
    void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(uColor * a * a * vA * uOpacity, 1.0); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: .34 }, uGrain: { value: .028 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uVig; uniform float uGrain; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
      c.rgb *= mix(1.0 - uVig, 1.0, smoothstep(1.0, 0.2, length(q)));
      c.rgb += (h(vUv * uRes + uTime) - 0.5) * uGrain * (1.0 - dot(c.rgb, vec3(0.3, 0.5, 0.2)) * 0.7);
      gl_FragColor = c;
    }`,
};

/* ------------------------------------------------------------- lighting */
const ELEV = { morning: .6, noon: 1.3, golden: .3 };
const SUN = {
  morning: { col: '#FFE4C4', i: 5.0, sky: '#C9DDF0', fill: 2.2, exp: 1.0 },
  noon: { col: '#FFF4E4', i: 5.6, sky: '#DCE8F3', fill: 2.6, exp: .92 },
  golden: { col: '#FFAE5C', i: 5.4, sky: '#E9C9A6', fill: 1.8, exp: 1.02 },
};
function sunDir(side, hour) {
  if (side === 'top') return new THREE.Vector3({ morning: -.4, noon: .06, golden: .45 }[hour], -1, { morning: -.5, noon: -.32, golden: -.55 }[hour]).normalize();
  const sx = side === 'left' ? 1 : -1;
  return new THREE.Vector3(sx, -ELEV[hour], hour === 'noon' ? -.5 : -.36).normalize();
}

/* ------------------------------------------------- the house set of volumes
   Muted cloth and leather bindings with gilt bands, no titles: the library
   the room came with. They are scenery (the Objects setting hides them) and
   are drawn in two draw calls per run: bodies, and spines from one atlas. */
const FILL_COLS = ['#5A1E16', '#2E3B2A', '#1F2A3A', '#6B4A2A', '#3B2A20', '#7A2E1F', '#BFAF8E', '#8C7A5B', '#2C2C2A', '#4A3B5A', '#6E5A3A', '#D8CDB5', '#304A44', '#8A3A2A', '#5B5040', '#1E1C1A'];
const FILL = { body: null, spine: null };
function fillerAtlas() {
  const N = FILL_COLS.length, cw = 128, ch = 1024, c = document.createElement('canvas'); c.width = cw * N; c.height = ch;
  const x = c.getContext('2d'), R = rng(77);
  FILL_COLS.forEach((col, i) => {
    const x0 = i * cw, light = lum(col) > .45, gold = light ? '#6E5226' : '#C9A15A', style = i % 4;
    x.fillStyle = col; x.fillRect(x0, 0, cw, ch);
    for (let k = 0; k < 1400; k++) { x.fillStyle = `rgba(${R() > .5 ? '255,240,220' : '0,0,0'},${R() * .07})`; x.fillRect(x0 + R() * cw, R() * ch, 2, 3); }
    const g = x.createLinearGradient(x0, 0, x0 + cw, 0);
    g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(.22, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(255,255,255,.06)'); g.addColorStop(.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
    x.fillStyle = g; x.fillRect(x0, 0, cw, ch);
    if (style === 0 || style === 2) for (const y of [.18, .34, .5, .66, .82]) {
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(x0, y * ch + 7, cw, 7);
      x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(x0, y * ch, cw, 6);
      x.fillStyle = gold; x.fillRect(x0 + 10, y * ch - 16, cw - 20, 2); x.fillRect(x0 + 10, y * ch + 20, cw - 20, 2);
    }
    if (style !== 3) {
      const ly = style === 1 ? .1 : .2;
      x.fillStyle = style === 2 ? '#5E1A12' : light ? '#2A2420' : '#16110D'; x.fillRect(x0 + 12, ly * ch, cw - 24, ch * .1);
      x.fillStyle = gold; for (let l = 0; l < 2; l++) x.fillRect(x0 + 26 + l * 8, ly * ch + 32 + l * 34, cw - 52 - l * 16, 6);
    } else { x.fillStyle = gold; x.fillRect(x0 + 18, .42 * ch, cw - 36, 5); x.fillRect(x0 + 40, .47 * ch, cw - 80, 4); }
    x.fillStyle = gold; x.fillRect(x0 + 6, .035 * ch, cw - 12, 4); x.fillRect(x0 + 6, .955 * ch, cw - 12, 4);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function fillerRun(n, seed, { flat = false } = {}) {
  const R = rng(seed * 131 + 7), N = FILL_COLS.length;
  const bodies = [], spines = [], paper = new THREE.Color('#D6C8AA');
  const hBase = .19 + R() * .05;
  let x = 0, y = 0;
  for (let i = 0; i < n; i++) {
    const k = Math.floor(R() * N), col = new THREE.Color(FILL_COLS[k]);
    const h = clamp(hBase + (R() - .5) * .05, .16, .29), t = .017 + R() * .03, d = .13 + R() * .05;
    const bx = flat ? new THREE.BoxGeometry(h, t, d) : new THREE.BoxGeometry(t, h, d);
    const jx = (R() - .5) * .02;
    if (flat) bx.translate(jx, y + t / 2, -d / 2); else bx.translate(x + t / 2, h / 2, -d / 2);
    const nor = bx.attributes.normal, colors = new Float32Array(nor.count * 3);
    for (let v = 0; v < nor.count; v++) { const edge = flat ? Math.abs(nor.getX(v)) > .5 || nor.getZ(v) < -.5 : nor.getY(v) > .5 || nor.getZ(v) < -.5; const c = edge ? paper : col; colors.set([c.r, c.g, c.b], v * 3); }
    bx.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    bodies.push(bx);
    const sp = flat ? new THREE.PlaneGeometry(h, t) : new THREE.PlaneGeometry(t, h);
    const uv = sp.attributes.uv;
    for (let v = 0; v < uv.count; v++) { const u0 = uv.getX(v), v0 = uv.getY(v); if (flat) uv.setXY(v, (k + v0) / N, u0); else uv.setX(v, (k + u0) / N); }
    if (flat) sp.translate(jx, y + t / 2, .0007); else sp.translate(x + t / 2, h / 2, .0007);
    spines.push(sp);
    x += t + .0008; y += t + .0004;
  }
  const g = new THREE.Group();
  g.add(mesh(mergeGeometries(bodies), FILL.body), mesh(mergeGeometries(spines), FILL.spine, false, true));
  g.userData = { name: 'Antique volumes — the house set', kind: 'prop' };
  return g;
}

/* ------------------------------------------------------------- the wall */
const B = (id, o = {}) => ({ book: id, ...o });
const F = (id, o = {}) => ({ book: id, face: true, ...o });
const S = (...ids) => ({ stack: ids });
const X = (make, o = {}) => ({ prop: make, tier: 'core', ...o });
const XX = (make, o = {}) => ({ prop: make, tier: 'extra', ...o });
const V = (n, seed) => XX(() => fillerRun(n, seed), { z: DEPTH - .013 });
const VS = (n, seed) => XX(() => fillerRun(n, seed, { flat: true }), { z: DEPTH - .016 });
const G = w => ({ gap: w });
const C = (align, ...items) => ({ align, items });
const journalsWithBird = () => {
  const g = new THREE.Group(); const j = P.journals(2, 6); const b = P.bird('brass'); b.position.y = j.userData.h; b.rotation.y = -.5;
  g.add(j, b); g.userData = { name: 'Brass songbird on old journals', kind: 'prop' }; return g;
};

// rows 0 (on the counter) → 4 (top), bays 0 → 4 (left → right)
const LAYOUT = [
  [
    C('c', X(() => P.vase('amphora', '#3D5148', true, 'Celadon amphora'), { s: 1.15 }), G(.07), V(9, 1), G(.06), XX(() => P.vase('bud', '#CDBB9E', false))),
    C('c', XX(() => P.journals(3, 11)), G(.05), X(() => P.candle(.1, .03, { holder: false, hurricane: true }), { light: 2 }), G(.06), V(7, 3)),
    C('c', X(() => P.vase('bowl', '#DCD2C3', false, 'Stoneware bowl'), { s: 1.35 }), G(.07), XX(() => P.cairn(3), { s: 1.2 })),
    C('c', V(8, 4), G(.07), X(() => P.vase('bottle', '#7A4B32', false, 'Bottle vase'), { s: 1.15 }), G(.05), XX(() => P.vase('bud', '#EDE6D9', true))),
    C('c', X(() => P.trailingPlant({ seed: 5, drop: .4, pot: '#C9BBA6' }), { w: .2, z: .17 }), G(.06), V(6, 5), G(.02), VS(3, 6)),
  ],
  [
    C('c', S('thinking-fast-and-slow', 'make-it-stick'), G(.03), V(10, 7), G(.07), XX(() => P.bird('walnut'))),
    C('c', X(() => P.clock(), { s: 1.15 }), G(.07), X(() => P.vase('bud', '#5D7A73', true, 'Bud vase')), G(.06), V(9, 8)),
    C('c', VS(3, 9), G(.08), B('deep-work'), B('tiny-experiments', { lean: .09 }), G(.001), X(() => P.bookend('marble'))),
    C('c', X(() => P.frame({ w: .3, h: .24, seed: 4, gilt: false, palette: ['#3A3F4A', '#B8C4C9', '#D9C9A3', '#8A5A44', '#EDE4D3'] }), { z: .1 }), G(.03), XX(() => P.candle(.085, .026)), G(.06), V(7, 10)),
    C('c', V(6, 11), G(.002), B('the-daily-stoic'), B('ego-is-the-enemy'), B('cant-hurt-me'), G(.004), X(() => P.bookend('brass'))),
  ],
  [
    C('c', X(() => P.cairn(5), { s: 1.2 }), G(.06), XX(() => P.vase('bud', '#B5653F', false, 'Terracotta bud vase')), G(.07), V(12, 12)),
    C('c', V(5, 13), G(.002), B('five-types-of-wealth'), B('making-of-a-permabear'), G(.002), V(5, 14), G(.05), VS(3, 15)),
    C('c', X(() => P.candle(.16, .034), { light: 0 }), G(.06), F('almanack-of-naval-ravikant'), G(.06), X(() => P.candle(.11, .034))),
    C('c', X(() => P.ovoid(), { s: 1.25 }), G(.09), V(10, 16)),
    C('c', B('the-technological-republic'), G(.002), V(11, 17), G(.004), X(() => P.bookend('brass'))),
  ],
  [
    C('c', F('inference-engineering'), G(.02), B('pursuit-of-the-unknown'), G(.002), V(8, 18), G(.003), X(() => P.bookend('marble'))),
    C('c', X(() => P.hourglass(), { s: 1.2 }), G(.07), VS(3, 19), G(.05), V(7, 20)),
    C('c', X(() => P.frame({ w: .36, h: .28, seed: 1, gilt: true }), { z: .1 }), G(.04), X(() => P.candle(.13, .03), { light: 1 }), G(.02), XX(() => P.candle(.075, .03))),
    C('c', V(4, 21), G(.002), B('the-infinity-machine'), B('machines-of-loving-grace'), B('adolescence-of-technology'), G(.002), V(5, 22), G(.07), X(() => P.bird('porcelain', { perch: false }))),
    C('c', X(journalsWithBird), G(.07), XX(() => P.vase('bowl', '#2E3C4A', true, 'Glazed bowl')), G(.06), V(6, 23)),
  ],
  [
    C('c', V(16, 24), G(.07), XX(() => P.vase('bud', '#8FA3A0', true))),
    C('c', X(() => P.globe(), { s: 1.1 }), G(.08), V(8, 25)),
    C('c', B('end-of-history'), B('trust'), B('identity'), G(.002), V(6, 26), G(.003), X(() => P.bookend('brass'))),
    C('c', X(() => P.vase('moon', '#EEE7DA', true, 'Moon jar'), { s: 1.25 }), G(.06), XX(() => P.vase('bottle', '#3E4B5B', true, 'Indigo bottle')), G(.06), V(6, 27)),
    C('c', X(() => P.trailingPlant({ seed: 3, drop: .62 }), { w: .2, z: .17 }), G(.06), V(8, 28)),
  ],
];
// small brass plates on the shelf edges, one per subject
const PLATES = [
  { shelf: 'wealth', r: 2, b: 2 }, { shelf: 'machines', r: 3, b: 3 }, { shelf: 'order', r: 4, b: 2 }, { shelf: 'mind', r: 1, b: 2 }, { shelf: 'character', r: 1, b: 4 },
];

/* ======================================================================== */
export function createRoom(root, ctx) {
  const canvas = root.querySelector('#roomCanvas');
  const tag = root.querySelector('#roomTag');
  const veilT = document.getElementById('veilT');
  let prefs = ctx.prefs();
  const say = t => { if (veilT && document.getElementById('veil')) veilT.textContent = t; };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const ANISO = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c0907');
  const camera = new THREE.PerspectiveCamera(50, 1, .03, 40);
  const raycaster = new THREE.Raycaster();

  const proxies = [];          // invisible pick boxes
  const noAO = [];             // things the AO pass must not see
  const books = new Map();     // id → record
  const props = [];            // { obj, tier }
  const candles = [];          // candle prop records
  const lightCandles = [];     // the three that actually light the room
  const shadowLights = [];
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  let composer = null, passes = {};
  let W = 1, H = 1, aspect = 1, tanV = Math.tan(THREE.MathUtils.degToRad(25));
  let shown = false, running = false, raf = 0, dirty = true, shadowsDirty = true, lastT = performance.now(), clock = 0;
  let locked = false, hovered = null, focusRec = null;

  const mats = {};
  const lights = {};
  const sides = {};           // window parts per side
  let shafts = null, dust = null;

  const canvasTex = (cv, srgb = true) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; };

  /* ------------------------------------------------------- materials */
  function woodMaterial(kind, tint = 1) {
    const m = woodMaps(kind);
    return new THREE.MeshPhysicalMaterial({
      map: m.map, roughnessMap: m.roughnessMap, bumpMap: m.bumpMap, bumpScale: 1.1, roughness: 1,
      clearcoat: m.spec.coat, clearcoatRoughness: .34, color: new THREE.Color(tint, tint, tint),
    });
  }
  function setWood(kind) {
    const m = woodMaps(kind);
    for (const mat of [mats.wood, mats.woodBack, mats.woodDark]) {
      mat.map = m.map; mat.roughnessMap = m.roughnessMap; mat.bumpMap = m.bumpMap; mat.clearcoat = Math.max(.04, m.spec.coat); mat.needsUpdate = true;
    }
    dirty = true;
  }
  function setWall(kind) {
    const m = plasterMaps(WALLS[kind] || WALLS.plaster);
    m.map.repeat.set(1, 1); m.bumpMap.repeat.set(1, 1);
    const old = [mats.wall.map, mats.wall.bumpMap];
    mats.wall.map = m.map; mats.wall.bumpMap = m.bumpMap; mats.wall.needsUpdate = true;
    old.forEach(t => t && t !== m.map && t !== m.bumpMap && t.dispose());
    const dark = kind === 'ink' || kind === 'oxblood';
    mats.trim.color.set(dark ? '#E3DCCD' : '#EFE9DD');
    dirty = true;
  }
  function setFloor(kind) {
    const m = floorMaps(kind);
    m.map.repeat.set(1, 1); m.roughnessMap.repeat.set(1, 1);
    const old = [mats.floor.map, mats.floor.roughnessMap];
    mats.floor.map = m.map; mats.floor.roughnessMap = m.roughnessMap;
    mats.floor.clearcoat = kind === 'stone' ? .12 : .42; mats.floor.needsUpdate = true;
    old.forEach(t => t && t.dispose());
    // the parquet is drawn at 1.7 m per tile, planks and stone a little larger
    floorMesh.userData.tile = kind === 'herringbone' ? 1.7 : 2.2;
    const uv = floorMesh.geometry.attributes.uv, pos = floorMesh.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / floorMesh.userData.tile, -pos.getY(i) / floorMesh.userData.tile);
    uv.needsUpdate = true;
    dirty = true;
  }
  let floorMesh = null;

  /* ------------------------------------------------------------ room */
  function buildRoom() {
    const g = new THREE.Group(); g.name = 'room';
    const wall = [], ceil = [];
    const PT = { tw: 2.3, th: 2.3 };
    // back wall (mostly hidden by the bookcase) and the front wall
    wall.push(boxAB(-RW - WT, RW + WT, 0, RH, -WT, 0, PT));
    wall.push(boxAB(-RW - WT, RW + WT, 0, RH, RD, RD + WT, PT));
    // side walls with their window openings
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -RW - WT : RW, x1 = s < 0 ? -RW : RW + WT;
      wall.push(boxAB(x0, x1, 0, WIN.y0, 0, RD, PT));
      wall.push(boxAB(x0, x1, WIN.y1, RH, 0, RD, PT));
      wall.push(boxAB(x0, x1, WIN.y0, WIN.y1, 0, WIN.z0, PT));
      wall.push(boxAB(x0, x1, WIN.y0, WIN.y1, WIN.z1, RD, PT));
    }
    g.add(mesh(mergeGeometries(wall), mats.wall));
    // ceiling with the skylight well
    const CT = { tw: 2.6, th: 2.6 };
    ceil.push(boxAB(-RW - WT, RW + WT, RH, RH + .3, -WT, SKY.z0, CT));
    ceil.push(boxAB(-RW - WT, RW + WT, RH, RH + .3, SKY.z1, RD + WT, CT));
    ceil.push(boxAB(-RW - WT, SKY.x0, RH, RH + .3, SKY.z0, SKY.z1, CT));
    ceil.push(boxAB(SKY.x1, RW + WT, RH, RH + .3, SKY.z0, SKY.z1, CT));
    const holed = mesh(mergeGeometries(ceil), mats.ceiling);
    const solid = mesh(boxAB(-RW - WT, RW + WT, RH, RH + .3, -WT, RD + WT, CT), mats.ceiling);
    g.add(holed, solid); sides.top = { holed, solid };
    // beams across the ceiling, front to back
    const beams = [];
    for (const x of [-2.1, 0, 2.1]) {
      if (x === 0) { beams.push(boxAB(-.09, .09, RH - .2, RH, .5, SKY.z0 - .02, { grain: 2 })); beams.push(boxAB(-.09, .09, RH - .2, RH, SKY.z1 + .02, RD, { grain: 2 })); }
      else beams.push(boxAB(x - .09, x + .09, RH - .2, RH, .5, RD, { grain: 2 }));
    }
    beams.push(boxAB(-RW, RW, RH - .2, RH, SKY.z0 - .2, SKY.z0 - .02, { grain: 0 }));
    beams.push(boxAB(-RW, RW, RH - .2, RH, SKY.z1 + .02, SKY.z1 + .2, { grain: 0 }));
    g.add(mesh(mergeGeometries(beams), mats.woodDark));
    // trim: skirting and a cornice on the side and front walls
    const trim = [];
    for (const s of [-1, 1]) {
      const xi = s * RW;
      trim.push(boxAB(Math.min(xi, xi - s * .022), Math.max(xi, xi - s * .022), 0, .16, LOW, RD));
      trim.push(boxAB(Math.min(xi, xi - s * .05), Math.max(xi, xi - s * .05), RH - .09, RH, .4, RD));
    }
    trim.push(boxAB(-RW, RW, 0, .16, RD - .022, RD));
    g.add(mesh(mergeGeometries(trim), mats.trim));
    // floor
    floorMesh = mesh(new THREE.PlaneGeometry(RW * 2, RD, 1, 1), mats.floor, false, true);
    floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.set(0, 0, RD / 2);
    g.add(floorMesh);
    // windows
    for (const s of [-1, 1]) g.add(buildWindow(s));
    g.add(buildSkylight());
    // the rug
    const rug = mesh(new THREE.PlaneGeometry(2.7, 1.75), new THREE.MeshStandardMaterial({ map: rugMap(), roughness: 1 }), false, true);
    rug.rotation.x = -Math.PI / 2; rug.position.set(.25, .007, 1.75); rug.rotation.z = .02;
    const fringe = new THREE.InstancedMesh(new THREE.BoxGeometry(.004, .002, .05), new THREE.MeshStandardMaterial({ color: '#E3D6BD', roughness: 1 }), 2 * 70);
    let k = 0; const m4 = new THREE.Matrix4();
    for (const e of [-1, 1]) for (let i = 0; i < 70; i++) { m4.makeTranslation(-.84 + i * (1.68 / 69), 0, e * (1.375 + .02)); fringe.setMatrixAt(k++, m4); }
    const fr = new THREE.Group(); fr.add(fringe); fr.rotation.y = Math.PI / 2 + .02; fr.position.set(.25, .006, 1.75);
    g.add(rug, fr);
    return g;
  }

  function buildWindow(s) {
    const g = new THREE.Group();
    const xi = s * RW, xm = s * (RW + WT * .55);
    const fr = [], fw = .06, mw = .04, depth = .07;
    const xa = Math.min(xm - depth / 2 * s, xm + depth / 2 * s), xb = Math.max(xm - depth / 2 * s, xm + depth / 2 * s);
    fr.push(boxAB(xa, xb, WIN.y0, WIN.y0 + fw, WIN.z0, WIN.z1), boxAB(xa, xb, WIN.y1 - fw, WIN.y1, WIN.z0, WIN.z1));
    fr.push(boxAB(xa, xb, WIN.y0, WIN.y1, WIN.z0, WIN.z0 + fw), boxAB(xa, xb, WIN.y0, WIN.y1, WIN.z1 - fw, WIN.z1));
    const zm = (WIN.z0 + WIN.z1) / 2;
    fr.push(boxAB(xa, xb, WIN.y0, WIN.y1, zm - mw / 2, zm + mw / 2));
    const hh = (WIN.y1 - WIN.y0 - 2 * fw - 2 * mw) / 3;
    for (let j = 1; j < 3; j++) { const y = WIN.y0 + fw + j * hh + (j - .5) * mw; fr.push(boxAB(xa, xb, y - mw / 2, y + mw / 2, WIN.z0, WIN.z1)); }
    // sill
    const sx0 = Math.min(xi - s * .05, xm), sx1 = Math.max(xi - s * .05, xm);
    fr.push(boxAB(sx0, sx1, WIN.y0 - .035, WIN.y0, WIN.z0 - .05, WIN.z1 + .05));
    g.add(mesh(mergeGeometries(fr), mats.trim));
    // glass
    const glass = mesh(new THREE.PlaneGeometry(WIN.z1 - WIN.z0, WIN.y1 - WIN.y0), mats.glass, false, false);
    glass.position.set(xm, (WIN.y0 + WIN.y1) / 2, zm); glass.rotation.y = -s * Math.PI / 2;
    noAO.push(glass); g.add(glass);
    // the sky beyond
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.MeshBasicMaterial({ map: skyMap('golden'), color: new THREE.Color(1.5, 1.5, 1.5) }));
    sky.position.set(s * (RW + 3.2), 1.8, 1.2); sky.rotation.y = -s * Math.PI / 2;
    noAO.push(sky); g.add(sky);
    // curtains, gathered either side, on a brass rod
    const rod = mesh(new THREE.CylinderGeometry(.012, .012, 2.3, 12), P.M.brassOld());
    rod.rotation.x = Math.PI / 2; rod.position.set(s * (RW - .09), WIN.y1 + .2, zm); g.add(rod);
    for (const [z0, w] of [[WIN.z0 - .42, .46], [WIN.z1 - .02, .46]]) {
      const geo = new THREE.PlaneGeometry(w, WIN.y1 + .14, 40, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) { const u = pos.getX(i); pos.setZ(i, Math.sin((u / w) * Math.PI * 9) * .028 + Math.sin((u / w) * Math.PI * 3.3) * .012); }
      geo.computeVertexNormals();
      const c = mesh(geo, mats.curtain);
      c.rotation.y = -s * Math.PI / 2; c.position.set(s * (RW - .1), (WIN.y1 + .14) / 2 + .03, z0 + w / 2);
      g.add(c);
    }
    sides[s < 0 ? 'left' : 'right'] = { sky, glass };
    return g;
  }

  function buildSkylight() {
    const g = new THREE.Group();
    const fr = [], y0 = RH + .18, y1 = RH + .24;
    const xm = (SKY.x0 + SKY.x1) / 2, zm = (SKY.z0 + SKY.z1) / 2;
    fr.push(boxAB(SKY.x0, SKY.x1, y0, y1, SKY.z0, SKY.z0 + .06), boxAB(SKY.x0, SKY.x1, y0, y1, SKY.z1 - .06, SKY.z1));
    fr.push(boxAB(SKY.x0, SKY.x0 + .06, y0, y1, SKY.z0, SKY.z1), boxAB(SKY.x1 - .06, SKY.x1, y0, y1, SKY.z0, SKY.z1));
    fr.push(boxAB(xm - .02, xm + .02, y0, y1, SKY.z0, SKY.z1), boxAB(SKY.x0, SKY.x1, y0, y1, zm - .02, zm + .02));
    const frame = mesh(mergeGeometries(fr), mats.trim);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: skyMap('noon'), color: new THREE.Color(1.6, 1.6, 1.6) }));
    sky.rotation.x = Math.PI / 2; sky.position.set(0, RH + 2.5, 1.7);
    noAO.push(sky);
    g.add(frame, sky);
    sides.top = { ...sides.top, sky, frame };
    return g;
  }

  /* -------------------------------------------------------- bookcase */
  function buildCase() {
    const g = new THREE.Group(); g.name = 'bookcase';
    const wood = [], back = [], brass = [];
    let seed = 1;
    const W_ = o => ({ seed: seed++, ...o });
    // plinth, cupboards, counter
    wood.push(boxAB(-CW + .02, CW - .02, 0, .1, 0, LOW - .03, W_({ grain: 0 })));
    wood.push(boxAB(-CW, CW, .1, BASE - .04, 0, LOW - .02, W_({ grain: 0 })));
    wood.push(boxAB(-CW - .03, CW + .03, BASE - .04, BASE, 0, LOW + .03, W_({ grain: 0 })));
    // counter edge moulding
    wood.push(boxAB(-CW - .03, CW + .03, BASE - .055, BASE - .04, 0, LOW + .015, W_({ grain: 0 })));
    for (let b = 0; b < NB; b++) {
      const cx = bayX(b), dw = (BAY - .01) / 2;
      for (const side of [-1, 1]) {
        const x = cx + side * (dw / 2 + .0025);
        wood.push(box(dw, .68, .022, x, .48, LOW - .02 + .011, W_({ grain: 1 })));
        wood.push(box(dw - .13, .68 - .13, .014, x, .48, LOW + .009, W_({ grain: 1 })));
        const knob = new THREE.SphereGeometry(.013, 16, 12); knob.translate(cx + side * .035, .66, LOW + .018); brass.push(knob);
        const stem = new THREE.CylinderGeometry(.005, .005, .02, 8); stem.rotateX(Math.PI / 2); stem.translate(cx + side * .035, .66, LOW + .005); brass.push(stem);
      }
    }
    // the upper case: back, stiles, shelves, top
    back.push(boxAB(-CW, CW, BASE, TOP, 0, .012, W_({ grain: 1, tw: .55, th: 2.4 })));
    for (let k = 0; k <= NB; k++) {
      const x = -CW + STILE / 2 + k * (BAY + STILE);
      wood.push(box(STILE, TOP - BASE, DEPTH, x, (BASE + TOP) / 2, DEPTH / 2, W_({ grain: 1 })));
      wood.push(box(STILE + .012, TOP - BASE, .018, x, (BASE + TOP) / 2, DEPTH + .009, W_({ grain: 1 })));        // face frame
    }
    for (let r = 1; r <= NR; r++) {
      const y = rowY(r);
      for (let b = 0; b < NB; b++) {
        wood.push(box(BAY, BOARD, DEPTH - .012, bayX(b), y - BOARD / 2 - (r === NR ? 0 : 0), .012 + (DEPTH - .012) / 2, W_({ grain: 0 })));
        if (r < NR) wood.push(box(BAY, .046, .02, bayX(b), y - .023, DEPTH + .008, W_({ grain: 0 })));             // thick front lip
      }
    }
    // frieze and cornice
    wood.push(boxAB(-CW, CW, TOP, TOP + .1, 0, DEPTH + .02, W_({ grain: 0 })));
    wood.push(boxAB(-CW - .015, CW + .015, TOP + .1, TOP + .14, 0, DEPTH + .05, W_({ grain: 0 })));
    wood.push(boxAB(-CW - .03, CW + .03, TOP + .14, TOP + .2, 0, DEPTH + .08, W_({ grain: 0 })));
    wood.push(boxAB(-CW - .045, CW + .045, TOP + .2, RH, 0, DEPTH + .11, W_({ grain: 0 })));
    // the bookcase is flanked by narrow pilasters that meet the side walls
    for (const s of [-1, 1]) wood.push(boxAB(Math.min(s * CW, s * RW), Math.max(s * CW, s * RW), 0, RH, 0, .06, W_({ grain: 1 })));
    // brass rail for the ladder, with brackets on each stile
    const rail = new THREE.CylinderGeometry(.012, .012, CW * 2 - .1, 16); rail.rotateZ(Math.PI / 2); rail.translate(0, 2.95, DEPTH + .1); brass.push(rail);
    for (let k = 0; k <= NB; k++) {
      const x = -CW + STILE / 2 + k * (BAY + STILE);
      const br = new THREE.CylinderGeometry(.008, .008, .1, 8); br.rotateX(Math.PI / 2); br.translate(x, 2.95, DEPTH + .05); brass.push(br);
    }
    g.add(mesh(mergeGeometries(wood), mats.wood));
    g.add(mesh(mergeGeometries(back), mats.woodBack));
    g.add(mesh(mergeGeometries(brass), mats.brass));
    // the ladder
    const ladder = P.ladder(2.95, .78, mats.wood);
    ladder.position.set(LADDER_X, 0, DEPTH + .1 + .78);
    g.add(ladder); addProxy(ladder, { kind: 'prop', name: 'Library ladder', obj: ladder });
    return g;
  }

  /* ------------------------------------------------------------ books */
  let edgeMat, paperMat, paperTex;
  function bookModel(b) {
    const { h, d, t } = b.size, essay = b.kind === 'essay';
    const bt = essay ? .0011 : .0026;
    const model = new THREE.Group();
    const spineW = Math.max(48, Math.round(1024 * t / h));
    const cover = new THREE.MeshStandardMaterial({ map: canvasTex(drawCover(b, 512, 768)), roughness: essay ? .4 : .58 });
    const spine = new THREE.MeshStandardMaterial({ map: canvasTex(drawSpine(b, spineW, 1024)), roughness: essay ? .45 : .66 });
    const backM = new THREE.MeshStandardMaterial({ map: canvasTex(drawBack(b, 256, 384)), roughness: .62 });
    const cloth = new THREE.MeshStandardMaterial({ color: b.look.cloth, roughness: .7 });
    const end = new THREE.MeshStandardMaterial({ map: paperTex, roughness: .85 });
    const title = new THREE.MeshStandardMaterial({ map: paperTex, roughness: .85 });
    // page block
    const z0 = -d / 2 + .003, z1 = d / 2 - .004, bw = t - 2 * bt - .0008;
    const block = mesh(new THREE.BoxGeometry(bw, h - .008, z1 - z0), [title, paperMat, edgeMat, edgeMat, paperMat, edgeMat]);
    block.position.set(0, h / 2, (z0 + z1) / 2);
    // the boards
    const db = d - .004;
    const pivot = new THREE.Group(); pivot.position.set(t / 2 - bt / 2, 0, d / 2 - .004);
    const front = mesh(new THREE.BoxGeometry(bt, h, db), [cover, end, cloth, cloth, cloth, cloth]);
    front.position.set(0, h / 2, -db / 2); pivot.add(front);
    const backB = mesh(new THREE.BoxGeometry(bt, h, db), [paperMat, backM, cloth, cloth, cloth, cloth]);
    backB.position.set(-t / 2 + bt / 2, h / 2, d / 2 - .004 - db / 2);
    // a gently rounded spine
    const sg = new THREE.PlaneGeometry(t, h, 8, 1); const sp = sg.attributes.position; const sag = t * (essay ? .05 : .16);
    for (let i = 0; i < sp.count; i++) { const x = sp.getX(i); sp.setZ(i, sag * (1 - Math.pow(2 * x / t, 2))); }
    sg.computeVertexNormals(); sg.translate(0, h / 2, d / 2 - .0035);
    const spineM = mesh(sg, spine);
    model.add(block, pivot, backB, spineM);
    return { model, pivot, front, block, faceX: bw / 2, pageZ: (z0 + z1) / 2, pageH: h - .008, pageW: z1 - z0, mats: { cover, end, title } };
  }

  function makeBookItem(id, o) {
    const b = byId[id]; if (!b) return null;
    const { h, d, t } = b.size;
    const bm = bookModel(b);
    const holder = new THREE.Group(); holder.add(bm.model);
    const rec = { id, b, holder, ...bm, kind: 'book', slide: 0, slideT: 0, base: new THREE.Vector3() };
    let w, zc;
    if (o.face) {
      // shown face out, leaning back against the shelf (Euler XYZ: turn, then tilt)
      holder.rotation.set(-.09, -Math.PI / 2, 0);
      w = d + .012; zc = .012 + t / 2 + h * Math.sin(.09) + .006; rec.slideAmt = .03;
    } else if (o.flat) {
      holder.rotation.set(0, o.yaw || 0, Math.PI / 2);
      w = h; zc = DEPTH - .018 - d / 2; rec.slideAmt = .035;
    } else {
      w = t + .0015; zc = DEPTH - .014 - d / 2 - Math.random() * .006; rec.slideAmt = .045;
      if (o.lean) { holder.rotation.z = -o.lean; w = t + h * Math.sin(o.lean) + .002; }
    }
    rec.zc = zc; rec.w = w; rec.face = !!o.face; rec.lean = o.lean || 0;
    books.set(id, rec);
    return rec;
  }

  /* the extent of an object's meshes (not its sprites), in its parent's frame */
  function meshBox(obj) {
    obj.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(obj.parent ? obj.parent.matrixWorld : new THREE.Matrix4()).invert();
    const bb = new THREE.Box3(), m = new THREE.Matrix4();
    obj.traverse(o => {
      if (!o.isMesh || o.material === proxyMat) return;
      let b2;
      if (o.isInstancedMesh) { o.computeBoundingBox(); b2 = o.boundingBox.clone(); }
      else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b2 = o.geometry.boundingBox.clone(); }
      bb.union(b2.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)));
    });
    return bb;
  }

  /* ------------------------------------------------------ fill a cell */
  function fillCell(r, b, spec, root) {
    const y0 = rowY(r);
    const items = [];
    let gapNext = null;
    for (const it of spec.items) {
      if (!it.book && !it.prop && !it.stack) { gapNext = it.gap; continue; }
      let entry = null;
      if (it.book) {
        const rec = makeBookItem(it.book, it); if (!rec) continue;
        const { t } = rec.b.size;
        entry = { obj: rec.holder, w: rec.w, recs: [rec], place: x => {
          if (it.lean) rec.holder.position.set(x - rec.w / 2 + t / 2 + .001, y0 + (t / 2) * Math.sin(it.lean), rec.zc);
          else rec.holder.position.set(x, y0, rec.zc);
          rec.base.copy(rec.holder.position);
        } };
      } else if (it.stack) {
        const grp = new THREE.Group(); let yy = 0, wmax = 0; const recs = [];
        it.stack.forEach((id, i) => {
          const rec = makeBookItem(id, { flat: true, yaw: i % 2 ? -.035 : .025 }); if (!rec) return;
          const { h, t } = rec.b.size;
          rec.holder.position.set(i % 2 ? .006 : -.004, yy + t / 2, rec.zc);
          yy += t + .0005; wmax = Math.max(wmax, h);
          grp.add(rec.holder); recs.push(rec);
        });
        // a lying book's model runs from x = -h to 0 once turned; centre it
        recs.forEach(rc => { rc.holder.position.x += rc.b.size.h / 2; });
        entry = { obj: grp, w: wmax + .01, recs, place: x => { grp.position.set(x, y0, 0); recs.forEach(rc => rc.base.copy(rc.holder.position)); } };
      } else if (it.prop) {
        const obj = it.prop();
        if (it.s) obj.scale.setScalar(it.s);
        const wrap = new THREE.Group(); wrap.add(obj);
        const bb = meshBox(obj); const c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
        obj.position.x -= c.x;
        wrap.userData = { ...obj.userData, kind: 'prop', tier: it.tier };
        const w = it.w ?? sz.x, zc = it.z ?? .19;
        entry = { obj: wrap, w, place: x => wrap.position.set(x, y0, zc) };
        props.push({ obj: wrap, tier: it.tier, name: obj.userData.name });
        obj.traverse(o => { if (o.userData.flame) { const rec = { obj: o, ...o.userData.flame, wrap }; candles.push(rec); if (it.light !== undefined && o === obj) lightCandles[it.light] = rec; } });
      }
      if (entry) { entry.gapBefore = gapNext; items.push(entry); }
      gapNext = null;
    }
    // pack left to right
    const gaps = items.map((e, i) => i === 0 ? 0 : (e.gapBefore ?? (e.recs && items[i - 1].recs ? .0012 : .04)));
    const total = items.reduce((s2, e) => s2 + e.w, 0) + gaps.reduce((s2, g) => s2 + g, 0);
    let x = spec.align === 'l' ? bayX(b) - BAY / 2 + .05 : spec.align === 'r' ? bayX(b) + BAY / 2 - .05 - total : bayX(b) - total / 2;
    items.forEach((e, i) => { x += gaps[i]; e.place(x + e.w / 2); x += e.w; root.add(e.obj); });
    // pick boxes
    for (const e of items) {
      if (e.recs) e.recs.forEach(rec => addProxy(rec.holder, { kind: 'book', rec, box: bookBox(rec) }));
      else addProxy(e.obj, { kind: 'prop', name: e.obj.userData.name, obj: e.obj });
    }
  }
  function bookBox(rec) { const { h, d, t } = rec.b.size; return { w: t + .004, h, d, cy: h / 2 }; }

  function addProxy(obj, info) {
    if (info.box) {
      // a box in the book model's own frame, so it travels with the book
      const m = mesh(new THREE.BoxGeometry(info.box.w, info.box.h, info.box.d), proxyMat, false, false);
      m.visible = false; m.position.set(0, info.box.cy, 0);
      m.userData.pick = info; info.rec.model.add(m); proxies.push(m); return;
    }
    obj.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(), bb = new THREE.Box3(), m4 = new THREE.Matrix4();
    obj.traverse(o => {
      if (!o.isMesh || o.material === proxyMat) return;
      let b2; if (o.isInstancedMesh) { o.computeBoundingBox(); b2 = o.boundingBox.clone(); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b2 = o.geometry.boundingBox.clone(); }
      bb.union(b2.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)));
    });
    if (bb.isEmpty()) return;
    const sz = bb.getSize(new THREE.Vector3()), pos = bb.getCenter(new THREE.Vector3());
    const m = mesh(new THREE.BoxGeometry(Math.max(sz.x, .02), Math.max(sz.y, .02), Math.max(sz.z, .02)), proxyMat, false, false);
    m.visible = false; m.position.copy(pos); m.userData.pick = info; obj.add(m); proxies.push(m);
  }

  function plate(text) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 112); g.addColorStop(0, '#E7CB8C'); g.addColorStop(.5, '#C9A45E'); g.addColorStop(1, '#A9843F');
    x.fillStyle = g; x.fillRect(0, 0, 512, 112);
    x.strokeStyle = 'rgba(60,40,10,.6)'; x.lineWidth = 3; x.strokeRect(8, 8, 496, 96);
    x.fillStyle = '#3A2810'; x.font = '600 46px "Cormorant Garamond", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const s = text.toUpperCase().split('').join(String.fromCharCode(8202));
    x.fillText(s, 256, 60, 470);
    const t = canvasTex(cv);
    const m = mesh(new THREE.PlaneGeometry(.15, .033), new THREE.MeshStandardMaterial({ map: t, metalness: .55, roughness: .5, color: '#BFB2A0', envMapIntensity: .6 }), false, true);
    return m;
  }

  /* ---------------------------------------------------- the reading nook */
  function buildNook() {
    const g = new THREE.Group(); g.name = 'nook';
    const leather = new THREE.MeshPhysicalMaterial({ color: '#6E3820', roughness: .48, clearcoat: .35, clearcoatRoughness: .4, sheen: .4, sheenColor: '#C98A5A', sheenRoughness: .6 });
    const chair = new THREE.Group();
    const add = (geo, x, y, z, rx = 0) => { const m = mesh(geo, leather); m.position.set(x, y, z); m.rotation.x = rx; chair.add(m); return m; };
    add(new RoundedBoxGeometry(.82, .26, .8, 4, .05), 0, .27, 0);
    add(new RoundedBoxGeometry(.6, .13, .62, 4, .05), 0, .45, .05);
    add(new RoundedBoxGeometry(.84, .66, .18, 4, .07), 0, .74, -.33, -.13);
    for (const s of [-1, 1]) add(new RoundedBoxGeometry(.14, .3, .8, 4, .06), s * .35, .53, 0);
    for (const [x, z] of [[-.34, -.32], [.34, -.32], [-.34, .32], [.34, .32]]) { const l = mesh(new THREE.CylinderGeometry(.018, .012, .14, 10), mats.woodDark); l.position.set(x, .07, z); chair.add(l); }
    // a linen cushion, a little crushed
    const cushion = mesh(new RoundedBoxGeometry(.42, .36, .13, 5, .06), new THREE.MeshStandardMaterial({ color: '#B9A98A', roughness: .97 }));
    cushion.position.set(.06, .64, -.2); cushion.rotation.set(-.32, .12, .1); cushion.scale.set(.85, .8, .8); chair.add(cushion);
    chair.userData = { name: 'A leather reading chair', kind: 'prop' };
    g.add(chair);
    // a stack of books on the floor beside it
    const st = P.journals(4, 17); st.scale.setScalar(1.25); g.add(st);
    const lamp = P.floorLamp(); g.add(lamp);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: blobMap(), transparent: true, depthWrite: false, opacity: .55 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .003; g.add(blob);
    g.userData.parts = { chair, st, lamp, blob };
    addProxy(chair, { kind: 'prop', name: 'A leather reading chair', obj: chair });
    addProxy(lamp, { kind: 'prop', name: 'Reading lamp', obj: lamp });
    return g;
  }
  let nook = null, pendant = null;
  function placeNook(side) {
    const s = side === 'right' ? 1 : -1;
    const { chair, st, lamp, blob } = nook.userData.parts;
    chair.position.set(s * 2.42, 0, 2.05); chair.rotation.y = -s * .62;
    blob.position.set(s * 2.42, .003, 2.05);
    st.position.set(s * 1.82, 0, 2.18); st.rotation.y = s * .4;
    lamp.position.set(s * 2.78, 0, 1.38);
    shadowsDirty = true;
  }

  /* --------------------------------------------------------- lights */
  function buildLights() {
    lights.hemi = new THREE.HemisphereLight('#DCE6F0', '#6B5038', .5);
    lights.sun = new THREE.DirectionalLight('#FFB060', 5);
    lights.sun.castShadow = true;
    const sc = lights.sun.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = .5; sc.far = 30;
    lights.sun.shadow.bias = -.00025; lights.sun.shadow.normalBias = .012; lights.sun.shadow.radius = 2.5;
    lights.sun.target.position.set(0, 1.4, 2);
    lights.bounce = new THREE.PointLight('#FFB070', 0, 0, 2);
    lights.fill = new THREE.PointLight('#CFE0F0', 0, 0, 2);
    lights.lamp = new THREE.SpotLight('#FFC487', 0, 0, .95, .85, 2);
    lights.lamp.castShadow = true; lights.lamp.shadow.bias = -.0004; lights.lamp.shadow.normalBias = .01; lights.lamp.shadow.radius = 3;
    lights.lamp.shadow.camera.near = .1; lights.lamp.shadow.camera.far = 12;
    lights.glow = new THREE.PointLight('#FFC487', 0, 0, 2);
    lights.candles = [0, 1, 2].map(i => {
      const l = new THREE.PointLight('#FF9A48', 0, 3.5, 2);
      if (i === 0) { l.castShadow = true; l.shadow.bias = -.002; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = .02; l.shadow.radius = 4; }
      return l;
    });
    shadowLights.push(lights.sun, lights.lamp, lights.candles[0]);
    scene.add(lights.hemi, lights.sun, lights.sun.target, lights.bounce, lights.fill, lights.lamp, lights.lamp.target, lights.glow, ...lights.candles);
  }

  /* shafts of light and the dust in them */
  function rebuildShafts(side, dir) {
    if (shafts) { scene.remove(shafts); shafts.geometry.dispose(); const i = noAO.indexOf(shafts); if (i >= 0) noAO.splice(i, 1); }
    if (dust) { scene.remove(dust); dust.geometry.dispose(); }
    const ps = [];
    if (side === 'top') {
      for (const p of panes(SKY.x0, SKY.x1, SKY.z0, SKY.z1, 2, 2, .06, .04)) ps.push([
        new THREE.Vector3(p.a0, RH, p.b0), new THREE.Vector3(p.a1, RH, p.b0), new THREE.Vector3(p.a1, RH, p.b1), new THREE.Vector3(p.a0, RH, p.b1)]);
    } else {
      const s = side === 'left' ? -1 : 1, x = s * RW;
      for (const p of panes(WIN.z0, WIN.z1, WIN.y0, WIN.y1, 2, 3)) ps.push([
        new THREE.Vector3(x, p.b0, p.a0), new THREE.Vector3(x, p.b0, p.a1), new THREE.Vector3(x, p.b1, p.a1), new THREE.Vector3(x, p.b1, p.a0)]);
    }
    const L = 7.5;
    const pos = [], nor = [], aS = [];
    for (const q of ps) {
      const e = q.map(v => v.clone().addScaledVector(dir, L));
      for (let i = 0; i < 4; i++) {
        const a = q[i], b = q[(i + 1) % 4], c = e[(i + 1) % 4], d = e[i];
        const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
        for (const [v, s] of [[a, 0], [b, 0], [c, 1], [a, 0], [c, 1], [d, 1]]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); aS.push(s); }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
    shafts = new THREE.Mesh(geo, mats.shaft); shafts.frustumCulled = false; shafts.renderOrder = 5;
    noAO.push(shafts);
    scene.add(shafts);
    // dust: only where the light is
    const N = prefs.quality === 'light' ? 320 : 650, R = rng(9);
    const dp = new Float32Array(N * 3), dr = new Float32Array(N * 4);
    for (let i = 0, guard = 0; i < N && guard < N * 20; i++, guard++) {
      const q = ps[Math.floor(R() * ps.length)];
      const u = R(), v = R(), s = Math.pow(R(), 1.3) * .55;
      const p0 = q[0].clone().lerp(q[1], u), p1 = q[3].clone().lerp(q[2], u), p = p0.lerp(p1, v).addScaledVector(dir, s * L);
      if (p.y < .05 || p.z < DEPTH + .05 && p.y < TOP) { i--; continue; }
      dp.set([p.x, p.y, p.z], i * 3); dr.set([R(), R(), R(), R()], i * 4);
    }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aRnd', new THREE.BufferAttribute(dr, 4));
    dust = new THREE.Points(dg, mats.dust); dust.frustumCulled = false; dust.renderOrder = 6;
    scene.add(dust);
  }

  /* ------------------------------------------------------- apply prefs */
  const lightTarget = {}; const lightNow = {};
  function applyLight(instant = false) {
    const { light, side, hour, dust: dustOn } = prefs;
    const sunSide = side;
    const dir = sunDir(sunSide, hour);
    const sun = SUN[hour];
    const night = light !== 'sun';
    // the sun (or the moon)
    lights.sun.position.copy(lights.sun.target.position).addScaledVector(dir, -14);
    lights.sun.target.updateMatrixWorld();
    rebuildShafts(sunSide, dir);
    // skies
    const skyKind = { left: night ? 'night' : hour, right: night ? 'night' : hour, top: night ? 'night' : hour === 'golden' ? 'golden' : 'noon' };
    for (const k of ['left', 'right', 'top']) {
      const m = sides[k].sky.material;
      if (m.userData.kind !== skyKind[k]) { m.map?.dispose(); m.map = skyMap(skyKind[k]); m.userData.kind = skyKind[k]; }
    }
    for (const k of ['left', 'right', 'top']) { const m = sides[k].sky.material; m.color.setScalar(night ? .55 : k === sunSide ? (hour === 'golden' ? 2.0 : 1.6) : 1.25); m.needsUpdate = true; }
    sides.top.solid.visible = sunSide !== 'top'; sides.top.holed.visible = sunSide === 'top';
    // window-side fill and the bounce off the sunlit floor
    const s = sunSide === 'left' ? -1 : sunSide === 'right' ? 1 : 0;
    if (s) lights.fill.position.set(s * (RW - .45), 1.9, (WIN.z0 + WIN.z1) / 2); else lights.fill.position.set(0, RH - .45, (SKY.z0 + SKY.z1) / 2);
    const from = s ? new THREE.Vector3(s * RW, (WIN.y0 + WIN.y1) / 2, (WIN.z0 + WIN.z1) / 2) : new THREE.Vector3(0, RH, (SKY.z0 + SKY.z1) / 2);
    const tHit = Math.min((from.y - .05) / -dir.y, dir.z < 0 ? (from.z - DEPTH - .1) / -dir.z : 99);
    const hit = from.clone().addScaledVector(dir, tHit);
    lights.bounce.position.set(hit.x, Math.max(.35, hit.y + .35), Math.max(.7, hit.z + .35));
    // lamp: a floor lamp in the nook, or a pendant from the ceiling for "top"
    placeNook(sunSide === 'top' ? 'left' : sunSide);
    const lampOnTop = sunSide === 'top';
    pendant.visible = light === 'lamp' && lampOnTop;
    const lampObj = lampOnTop ? pendant : nook.userData.parts.lamp;
    lampObj.updateMatrixWorld(true);
    const lp = lampObj.localToWorld(lampObj.userData.lamp.light.clone());
    lights.lamp.position.copy(lp); lights.glow.position.copy(lp).add(new THREE.Vector3(0, lampOnTop ? -.05 : .02, 0));
    if (lampOnTop) lights.lamp.target.position.set(0, 1.25, .3); else lights.lamp.target.position.set((s || -1) * .35, 1.05, .2);
    lights.lamp.target.updateMatrixWorld();
    lights.lamp.angle = lampOnTop ? .8 : 1.0; lights.lamp.penumbra = 1;
    // candles
    lightCandles.forEach((c, i) => { if (!c) return; c.obj.updateMatrixWorld(true); lights.candles[i].position.copy(c.obj.localToWorld(c.top.clone()).add(new THREE.Vector3(0, .02, .03))); });
    // targets for the fade
    const T = lightTarget;
    T.sun = light === 'sun' ? sun.i : .45; T.sunCol = new THREE.Color(light === 'sun' ? sun.col : '#8FA6D6');
    T.hemi = light === 'sun' ? .42 : light === 'lamp' ? .07 : .045; T.hemiSky = new THREE.Color(light === 'sun' ? sun.sky : '#3A4A6A');
    T.env = light === 'sun' ? .32 : light === 'lamp' ? .09 : .04;
    T.fill = light === 'sun' ? sun.fill : 0; T.fillCol = new THREE.Color(light === 'sun' ? sun.sky : '#000000');
    T.bounce = light === 'sun' ? (sunSide === 'top' ? 2.2 : 3.2) * (hour === 'noon' ? 1.1 : 1) : 0; T.bounceCol = new THREE.Color(sun.col).lerp(new THREE.Color('#C78B55'), .45);
    T.lamp = light === 'lamp' ? (lampOnTop ? 60 : 70) : 0; T.glow = light === 'lamp' ? 3.2 : 0;
    T.candle = light === 'candle' ? 1 : light === 'lamp' ? .35 : 0;
    T.flames = light === 'sun' ? 0 : 1;
    T.exp = light === 'sun' ? sun.exp : light === 'lamp' ? 1.15 : 1.7;
    T.shaft = light === 'sun' && dustOn === 'on' ? (hour === 'noon' ? .03 : hour === 'golden' ? .065 : .038) : 0;
    T.dust = light === 'sun' && dustOn === 'on' ? 1 : 0;
    T.shaftCol = new THREE.Color(light === 'sun' ? sun.col : '#000');
    T.bloom = light === 'sun' ? .22 : light === 'lamp' ? .32 : .42;
    shadowFlags();
    shadowsDirty = true;
    if (instant) for (const k in T) lightNow[k] = T[k] instanceof THREE.Color ? T[k].clone() : T[k];
    lightFade = instant ? .9999 : 0;
    dirty = true;
  }
  let lightFade = 1;
  function stepLight(dt) {
    if (lightFade >= 1) return false;
    lightFade = Math.min(1, lightFade + dt / .7);
    const k = lightFade >= 1 ? 1 : 1 - Math.exp(-dt * 7);
    for (const key in lightTarget) {
      const t = lightTarget[key];
      if (t instanceof THREE.Color) { lightNow[key] ||= t.clone(); lightNow[key].lerp(t, k); }
      else lightNow[key] = lightNow[key] === undefined ? t : lightNow[key] + (t - lightNow[key]) * k;
    }
    const N = lightNow;
    lights.sun.intensity = N.sun; lights.sun.color.copy(N.sunCol);
    lights.hemi.intensity = N.hemi; lights.hemi.color.copy(N.hemiSky);
    scene.environmentIntensity = N.env;
    lights.fill.intensity = N.fill; lights.fill.color.copy(N.fillCol);
    lights.bounce.intensity = N.bounce; lights.bounce.color.copy(N.bounceCol);
    lights.lamp.intensity = N.lamp; lights.glow.intensity = N.glow;
    renderer.toneMappingExposure = N.exp;
    mats.shaft.uniforms.uOpacity.value = N.shaft; mats.shaft.uniforms.uColor.value.copy(N.shaftCol);
    mats.dust.uniforms.uOpacity.value = N.dust * .9; mats.dust.uniforms.uColor.value.copy(N.shaftCol);
    shafts.visible = N.shaft > .001; dust.visible = N.dust > .01;
    if (passes.bloom) { passes.bloom.strength = N.bloom; passes.bloom.threshold = prefs.light === 'sun' ? 1.35 : .95; }
    // lamp shade glows when lit
    const lampOn = N.lamp > .5;
    for (const l of [nook.userData.parts.lamp, pendant]) { const u = l.userData.lamp; u.bulb.material.emissiveIntensity = lampOn ? 6 : 0; if (u.shadeMat) { u.shadeMat.emissiveIntensity = N.glow * .55; } }
    curtainGlow();
    stepFlames(clock);
    return true;
  }
  // only the lights that are on keep their shadow maps fresh
  function shadowFlags(all = false) {
    lights.sun.shadow.autoUpdate = true;
    lights.lamp.shadow.autoUpdate = all || prefs.light === 'lamp';
    lights.candles[0].shadow.autoUpdate = all || prefs.light === 'candle';
  }
  function curtainGlow() { mats.curtain.emissiveIntensity = prefs.light === 'sun' ? .08 : 0; }

  /* --------------------------------------------------------- flames */
  function stepFlames(t) {
    const on = lightNow.flames ?? 0;
    for (const c of candles) {
      const f = .82 + .1 * Math.sin(t * 9.1 + c.seed) + .06 * Math.sin(t * 23.7 + c.seed * 2) + .04 * Math.sin(t * 3.3 + c.seed * 3);
      c.flame.visible = on > .05; c.glow.visible = on > .05;
      c.flame.scale.set(.016 * (.9 + .1 * f), .036 * f, 1);
      c.flame.material.opacity = on; c.glow.material.opacity = .9 * on * f;
      c.wax.emissiveIntensity = .25 * on * f;
    }
    lightCandles.forEach((c, i) => { if (!c) return; const f = .8 + .12 * Math.sin(t * 8.3 + i) + .08 * Math.sin(t * 19.1 + i * 3); lights.candles[i].intensity = (lightNow.candle || 0) * [1.4, 1.05, .55][i] * f; });
  }

  /* --------------------------------------------------------- composer */
  function buildComposer() {
    if (composer) { composer.dispose?.(); Object.values(passes).forEach(p => p.dispose?.()); }
    const q = prefs.quality;
    const pr = Math.min(devicePixelRatio || 1, q === 'cinematic' ? 2 : q === 'balanced' ? 1.5 : 1);
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    const rt = new THREE.WebGLRenderTarget(Math.round(W * pr), Math.round(H * pr), { type: THREE.HalfFloatType, samples: q === 'light' ? 0 : 4 });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(pr); composer.setSize(W, H);
    passes = {};
    passes.render = new RenderPass(scene, camera); composer.addPass(passes.render);
    if (q === 'cinematic') {
      const g = new GTAOPass(scene, camera, Math.round(W * pr), Math.round(H * pr));
      g.updateGtaoMaterial({ radius: .32, distanceExponent: 1.4, thickness: 1.2, scale: 1.05, samples: 16 });
      g.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
      g.blendIntensity = .85;
      const ov = g._overrideVisibility.bind(g);
      g._overrideVisibility = function () { ov(); for (const o of noAO) if (o.visible) { o.visible = false; this._visibilityCache.push(o); } for (const c of candles) for (const s of [c.flame, c.glow]) if (s.visible) { s.visible = false; this._visibilityCache.push(s); } };
      passes.gtao = g; composer.addPass(g);
    }
    passes.bloom = new UnrealBloomPass(new THREE.Vector2(W, H), lightNow.bloom ?? .25, .55, 1.05); composer.addPass(passes.bloom);
    passes.out = new OutputPass(); composer.addPass(passes.out);
    passes.grade = new ShaderPass(GradeShader); passes.grade.uniforms.uRes.value.set(W * pr, H * pr); composer.addPass(passes.grade);
    // shadow resolution follows quality
    const sz = q === 'cinematic' ? 4096 : q === 'balanced' ? 2048 : 1024;
    for (const l of [lights.sun, lights.lamp]) {
      const s2 = l === lights.lamp ? sz / 2 : sz;
      if (l.shadow.mapSize.x !== s2) { l.shadow.mapSize.set(s2, s2); l.shadow.map?.dispose(); l.shadow.map = null; }
    }
    if (mats.dust) mats.dust.uniforms.uPR.value = pr;
    shadowsDirty = true; dirty = true;
  }

  /* --------------------------------------------------------- camera */
  const cam = { x: HOME.x, y: HOME.y, z: HOME.z + .9 }, tgt = { ...HOME }, par = { x: 0, y: 0, tx: 0, ty: 0 };
  let introK = 1.1;
  function fov() { return aspect >= 1.25 ? 50 : 50 + (1.25 - aspect) * 18; }
  function limits(z) {
    const D = z - DEPTH, f = clamp((HOME.z - z) / (HOME.z - ZMIN), 0, 1);
    const xMax = Math.max(.22, RW + .15 - D * tanV * aspect);
    return { xMax, yMin: HOME.y - .5 * f, yMax: HOME.y + 1.0 * f };
  }
  function clampTarget() {
    tgt.z = clamp(tgt.z, ZMIN, HOME.z);
    const L = limits(tgt.z);
    tgt.x = clamp(tgt.x, -L.xMax, L.xMax); tgt.y = clamp(tgt.y, L.yMin, L.yMax);
  }
  function updateProjection() {
    camera.fov = fov(); camera.aspect = aspect; camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = SHIFT;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  }
  function stepCamera(dt) {
    const k = 1 - Math.exp(-dt * (locked ? 9 : introK > 0 ? 1.4 : 5.5));
    if (introK > 0) introK -= dt;
    const m = prefs.motion === 'full' && !locked;
    par.x += ((m ? par.tx : 0) - par.x) * (1 - Math.exp(-dt * 3));
    par.y += ((m ? par.ty : 0) - par.y) * (1 - Math.exp(-dt * 3));
    const before = cam.x + cam.y + cam.z + par.x + par.y;
    cam.x += (tgt.x - cam.x) * k; cam.y += (tgt.y - cam.y) * k; cam.z += (tgt.z - cam.z) * k;
    camera.position.set(cam.x + par.x * .07, cam.y + par.y * .04, cam.z);
    camera.updateMatrixWorld();
    return Math.abs(cam.x + cam.y + cam.z + par.x + par.y - before) > 1e-5;
  }

  /* ----------------------------------------------------- interaction */
  const pointers = new Map();
  let drag = null, pinch = null;
  function ndcOf(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }; }
  function pick(e) {
    const n = ndcOf(e); raycaster.setFromCamera(n, camera);
    const hits = raycaster.intersectObjects(proxies, false);
    for (const h of hits) {
      const info = h.object.userData.pick; if (!info) continue;
      let o = h.object, vis = true; while (o) { if (!o.visible && o !== h.object) { vis = false; break; } o = o.parent; }
      if (!vis) continue;
      return info;
    }
    return null;
  }
  function setHover(info) {
    if (hovered === info) return;
    if (hovered?.rec) hovered.rec.slideT = 0;
    hovered = info;
    if (info?.rec) info.rec.slideT = 1;
    canvas.classList.toggle('is-over', !!info && (info.kind === 'book' || !!info.obj?.userData?.spin));
    if (!info) { tag.hidden = true; return; }
    if (info.kind === 'book') {
      const b = info.rec.b, sh = SHELVES.find(s => s.id === b.shelf);
      tag.className = 'room-tag';
      tag.innerHTML = `<p class="rt-shelf">${sh ? sh.label : ''}${b.content ? ' · indexed' : ''}</p><p class="rt-t">${b.title}</p><p class="rt-a">${b.author}</p><p class="rt-p" style="--p:${pct(b)}%"><i></i><span>${progressLabel(b)}</span></p>`;
    } else {
      tag.className = 'room-tag is-thing';
      tag.innerHTML = `<p class="rt-t">${info.name || info.obj?.userData?.name || ''}</p>`;
    }
    tag.hidden = false; placeTag();
    dirty = true;
  }
  const _v = new THREE.Vector3(), _b = new THREE.Box3();
  function placeTag() {
    if (!hovered || tag.hidden) return;
    const o = hovered.rec ? hovered.rec.holder : hovered.obj;
    _b.setFromObject(hovered.rec ? hovered.rec.model : o);
    _v.set((_b.min.x + _b.max.x) / 2, _b.max.y + .01, (_b.min.z + _b.max.z) / 2).project(camera);
    const r = canvas.getBoundingClientRect();
    const x = (_v.x + 1) / 2 * r.width, y = (1 - _v.y) / 2 * r.height;
    tag.style.left = clamp(x, 110, r.width - 110) + 'px'; tag.style.top = Math.max(y, 120) + 'px';
  }

  canvas.addEventListener('pointerdown', e => {
    if (locked) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) drag = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: tgt.z }; drag = null; }
  });
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    par.tx = ((e.clientX - r.left) / r.width - .5) * 2; par.ty = -((e.clientY - r.top) / r.height - .5) * 2;
    if (locked) return;
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      tgt.z = DEPTH + (pinch.z - DEPTH) * (pinch.d / Math.max(20, d)); clampTarget(); wake();
      return;
    }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved > 5) { canvas.classList.add('is-dragging'); setHover(null); }
      const perPx = 2 * (cam.z - DEPTH) * tanV / r.height;
      tgt.x -= dx * perPx; tgt.y += dy * perPx; clampTarget(); wake();
      return;
    }
    setHover(pick(e)); wake();
  });
  const endPointer = e => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag && pointers.size === 0) {
      const click = drag.moved < 6;
      drag = null; canvas.classList.remove('is-dragging');
      if (click && !locked && e.type === 'pointerup') {
        const info = pick(e);
        if (info?.kind === 'book') ctx.open(info.rec.id, 'room');
        else if (info?.obj?.userData?.spin) { spinV += 6; wake(); }
        else setHover(info);
      }
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => { if (!drag) setHover(null); par.tx = par.ty = 0; });
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); if (locked) return;
    const r = canvas.getBoundingClientRect(), n = ndcOf(e);
    const D0 = tgt.z - DEPTH, dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    const D1 = clamp(D0 * Math.exp(dy * .0011), ZMIN - DEPTH, HOME.z - DEPTH);
    const wx = tgt.x + n.x * tanV * aspect * D0, wy = tgt.y + (n.y + SHIFT) * tanV * D0;
    const k = 1 - D1 / D0;
    tgt.z = D1 + DEPTH; tgt.x += (wx - tgt.x) * k; tgt.y += (wy - tgt.y) * k * .8;
    clampTarget(); setHover(null); wake();
    void r;
  }, { passive: false });
  canvas.addEventListener('dblclick', () => { if (!locked) { Object.assign(tgt, HOME); wake(); } });
  // keyboard: the hidden list of the wall mirrors the books
  const list = root.querySelector('#roomList');
  list?.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) ctx.open(b.dataset.id, 'room'); });
  list?.addEventListener('focusin', e => { const b = e.target.closest('[data-id]'); const rec = b && books.get(b.dataset.id); if (rec) { const p = proxies.find(x => x.userData.pick?.rec === rec); setHover(p ? p.userData.pick : null); wake(); } });
  list?.addEventListener('focusout', () => setHover(null));

  /* ------------------------------------------------------------ loop */
  let spinV = 0;
  const tweens = new Set();
  function tween(ms, fn, e = ease) {
    const m = prefs.motion; ms = m === 'still' ? 1 : m === 'calm' ? ms * .8 : ms;
    return new Promise(res => { tweens.add({ t0: performance.now(), ms, fn, e, res }); wake(); });
  }
  function wake() { dirty = true; if (shown && api.built && !running) { running = true; lastT = performance.now(); raf = requestAnimationFrame(loop); } }
  let lastRender = 0;
  function loop(now) {
    raf = 0;
    if (!shown || !api.built) { running = false; return; }
    const dt = clamp((now - lastT) / 1000, 0, .1); lastT = Math.max(lastT, now); clock += dt;
    const covered = document.documentElement.classList.contains('reader-full');
    let active = false;
    if (stepCamera(dt)) active = true;
    if (stepLight(dt)) active = true;
    for (const tw of tweens) { const k = clamp((now - tw.t0) / tw.ms, 0, 1); tw.fn(tw.e(k), k); active = true; shadowsDirty = true; if (k >= 1) { tweens.delete(tw); tw.res(); } }
    for (const rec of books.values()) {
      if (rec.slide !== rec.slideT && !rec.flying) {
        rec.slide += (rec.slideT - rec.slide) * (1 - Math.exp(-dt * 12)); if (Math.abs(rec.slide - rec.slideT) < .002) rec.slide = rec.slideT;
        rec.holder.position.z = rec.base.z + rec.slide * rec.slideAmt; shadowsDirty = true; active = true;
      }
    }
    if (spinV > .01) { const g = props.find(p => p.obj.userData.spin)?.obj.userData.spin; if (g) g.rotation.y += spinV * dt; spinV *= Math.exp(-dt * .9); active = true; }
    const ambient = prefs.motion !== 'still' && ((lightNow.flames ?? 0) > .05 || (lightNow.dust ?? 0) > .05);
    if (ambient || active) { stepFlames(clock); mats.shaft.uniforms.uTime.value = clock; mats.dust.uniforms.uTime.value = clock; }
    if (hovered) placeTag();
    const due = active || dirty || (ambient && now - lastRender > 32);
    if (due && !covered) {
      if (shadowsDirty) { renderer.shadowMap.needsUpdate = true; shadowsDirty = false; }
      passes.grade.uniforms.uTime.value = (clock * 7.31) % 100;
      composer.render(dt);
      lastRender = now; dirty = false;
    }
    if ((!covered && (active || ambient || dirty)) || tweens.size) { running = true; raf = requestAnimationFrame(loop); }
    else running = false;
  }

  function resize() {
    const r = root.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width || innerWidth)); H = Math.max(1, Math.round(r.height || innerHeight)); aspect = W / H;
    updateProjection(); clampTarget();
    if (composer) {
      renderer.setSize(W, H, false); composer.setSize(W, H);
      passes.grade.uniforms.uRes.value.set(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
    }
    wake();
  }
  addEventListener('resize', () => { if (shown) resize(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  new MutationObserver(() => wake()).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  /* ------------------------------------------------------- open/close */
  const ONE = new THREE.Vector3(1, 1, 1);
  function upgrade(rec) {
    if (rec.hi) return;
    rec.hi = true;
    const b = rec.b;
    const swap = (mat, cv) => { const old = mat.map; mat.map = canvasTex(cv); mat.needsUpdate = true; if (old && old !== paperTex) old.dispose(); };
    swap(rec.mats.cover, drawCover(b, 1024, 1536));
    swap(rec.mats.title, drawTitlePage(b, 900, 1350));
    swap(rec.mats.end, drawEndpaper(b, 384, 576));
  }
  function readingPose(rec) {
    const R = readingRect(), r = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    const dist = rec.pageH * r.height / (2 * tanV * R.height);
    const cx = R.left + R.width / 2 - r.left, cy = R.top + R.height / 2 - r.top;
    const pt = new THREE.Vector3(cx / r.width * 2 - 1, -(cy / r.height) * 2 + 1, .5).unproject(camera);
    const dir = pt.sub(camera.position).normalize();
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const P0 = camera.position.clone().addScaledVector(dir, dist / dir.dot(fwd));
    const q = camera.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Y, -Math.PI / 2));
    const off = new THREE.Vector3(rec.faceX + .0003, rec.b.size.h / 2, rec.pageZ).applyQuaternion(q);
    return { pos: P0.sub(off), quat: q };
  }
  function screenBox(points) {
    const r = canvas.getBoundingClientRect(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of points) { const v = p.clone().project(camera); const x = (v.x + 1) / 2 * r.width + r.left, y = (1 - v.y) / 2 * r.height + r.top; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
  }
  function rects(rec) {
    rec.holder.updateMatrixWorld(true);
    const { h } = rec.b.size, z0 = rec.pageZ - rec.pageW / 2, z1 = rec.pageZ + rec.pageW / 2;
    const page = [[.004, z0], [.004, z1], [h - .004, z0], [h - .004, z1]].map(([y, z]) => rec.model.localToWorld(new THREE.Vector3(rec.faceX, y, z)));
    rec.front.geometry.computeBoundingBox(); const bb = rec.front.geometry.boundingBox;
    const board = [];
    for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) board.push(rec.front.localToWorld(new THREE.Vector3(x, y, z)));
    const out = screenBox(page);
    out.hole = screenBox(page.concat(board));
    return out;
  }
  let opened = null;
  async function open(id) {
    await api.ready;
    const rec = books.get(id); if (!rec) return null;
    if (opened && opened !== rec) await close(opened.id);
    locked = true; opened = rec; setHover(null);
    upgrade(rec);
    // let the camera settle where it is
    tgt.x = cam.x; tgt.y = cam.y; tgt.z = cam.z; par.tx = par.ty = 0;
    await tween(260, () => {});
    rec.flying = true;
    const parent = rec.holder.parent;
    rec.home = { parent, pos: rec.base.clone(), quat: rec.holder.quaternion.clone() };
    scene.attach(rec.holder);
    const p0 = rec.holder.position.clone(), q0 = rec.holder.quaternion.clone();
    const pull = p0.clone().add(new THREE.Vector3(0, rec.face ? .02 : .006, Math.max(.11, rec.b.size.d * .75)));
    await tween(420, e => rec.holder.position.lerpVectors(p0, pull, e), easeOut);
    const { pos, quat } = readingPose(rec);
    const mid = pull.clone().lerp(pos, .45); mid.y += .16; mid.z += .1;
    const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), .25);
    await tween(1000, e => {
      const a = (1 - e) * (1 - e), b2 = 2 * (1 - e) * e, c = e * e;
      rec.holder.position.set(a * pull.x + b2 * mid.x + c * pos.x, a * pull.y + b2 * mid.y + c * pos.y, a * pull.z + b2 * mid.z + c * pos.z);
      rec.holder.quaternion.slerpQuaternions(q0, quat, e).multiply(new THREE.Quaternion().slerp(tilt, Math.sin(e * Math.PI) * .6));
    });
    rec.holder.position.copy(pos); rec.holder.quaternion.copy(quat);
    await tween(950, e => { rec.pivot.rotation.y = -Math.PI * .965 * e; }, t => 1 - Math.pow(1 - t, 2.4));
    return rects(rec);
  }
  async function close(id) {
    const rec = books.get(id); if (!rec || !rec.home) { locked = false; return; }
    wake();
    await tween(700, e => { rec.pivot.rotation.y = -Math.PI * .965 * (1 - e); });
    const { parent } = rec.home;
    parent.updateMatrixWorld(true);
    const hm = new THREE.Matrix4().compose(rec.home.pos, rec.home.quat, ONE).premultiply(parent.matrixWorld);
    const pH = new THREE.Vector3(), qH = new THREE.Quaternion(); hm.decompose(pH, qH, new THREE.Vector3());
    const p2 = rec.holder.position.clone(), q2 = rec.holder.quaternion.clone();
    const pull = pH.clone().add(new THREE.Vector3(0, rec.face ? .02 : .006, Math.max(.11, rec.b.size.d * .75)));
    const mid = p2.clone().lerp(pull, .55); mid.y += .14;
    await tween(900, e => {
      const a = (1 - e) * (1 - e), b2 = 2 * (1 - e) * e, c = e * e;
      rec.holder.position.set(a * p2.x + b2 * mid.x + c * pull.x, a * p2.y + b2 * mid.y + c * pull.y, a * p2.z + b2 * mid.z + c * pull.z);
      rec.holder.quaternion.slerpQuaternions(q2, qH, e);
    });
    await tween(420, e => rec.holder.position.lerpVectors(pull, pH, e), easeOut);
    parent.attach(rec.holder);
    rec.holder.position.copy(rec.home.pos); rec.holder.quaternion.copy(rec.home.quat);
    rec.slide = rec.slideT = 0; rec.flying = false; rec.home = null;
    opened = null; locked = false; shadowsDirty = true; wake();
  }

  /* ------------------------------------------------------------ build */
  async function build() {
    resize();
    say('Planing the walnut…'); await frame();
    mats.wood = woodMaterial(prefs.wood);
    mats.woodBack = woodMaterial(prefs.wood, .62); mats.woodBack.bumpScale = .45;
    mats.woodDark = woodMaterial(prefs.wood, .8);
    mats.brass = P.M.brass();
    mats.trim = new THREE.MeshStandardMaterial({ color: '#EFE9DD', roughness: .5 });
    mats.glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .1, roughness: .03, metalness: 0, depthWrite: false });
    mats.curtain = new THREE.MeshStandardMaterial({ color: '#EAE1CF', roughness: .96, side: THREE.DoubleSide, emissive: '#7A5A36', emissiveIntensity: 0 });
    mats.shaft = ShaftMaterial(); mats.dust = DustMaterial();
    say('Laying the parquet…'); await frame();
    mats.floor = new THREE.MeshPhysicalMaterial({ roughness: 1, clearcoat: .4, clearcoatRoughness: .24 });
    say('Plastering the walls…'); await frame();
    mats.wall = new THREE.MeshStandardMaterial({ roughness: .94, bumpScale: .7 });
    mats.ceiling = new THREE.MeshStandardMaterial({ roughness: .96, bumpScale: .5 });
    const cm = plasterMaps('#F0EBE2'); cm.map.repeat.set(1, 1); cm.bumpMap.repeat.set(1, 1); mats.ceiling.map = cm.map; mats.ceiling.bumpMap = cm.bumpMap;
    scene.add(buildRoom());
    setFloor(prefs.floor); setWall(prefs.wall);
    scene.add(buildCase());
    say('Shelving the books…'); await frame();
    paperTex = canvasTex((() => { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#EFE6D2'; x.fillRect(0, 0, 4, 4); return c; })());
    edgeMat = new THREE.MeshStandardMaterial({ map: canvasTex(drawPageEdge(256, 64)), roughness: .92 });
    paperMat = new THREE.MeshStandardMaterial({ color: '#EFE6D2', roughness: .9 });
    FILL.body = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
    FILL.spine = new THREE.MeshStandardMaterial({ map: fillerAtlas(), roughness: .6 });
    const shelf = new THREE.Group(); shelf.name = 'shelf';
    LAYOUT.forEach((row, r) => row.forEach((spec, b) => fillCell(r, b, spec, shelf)));
    // a book added to data.js needs a place in LAYOUT above before it appears on the wall
    const unplaced = ctx.books.filter(b => !books.has(b.id)).map(b => b.id);
    if (unplaced.length) console.warn('Not on the wall yet (add them to LAYOUT in room.js):', unplaced.join(', '));
    for (const p of PLATES) {
      const sh = SHELVES.find(s => s.id === p.shelf); const m = plate(sh.label);
      m.position.set(bayX(p.b), rowY(p.r) - .023, DEPTH + .0185 + .0005);
      const info = { kind: 'prop', name: `${sh.label} — ${sh.note}`, obj: m };
      shelf.add(m); m.userData.name = info.name; addProxy(m, info);
    }
    scene.add(shelf);
    say('Lighting the room…'); await frame();
    nook = buildNook(); scene.add(nook);
    pendant = P.pendant(); pendant.position.set(0, RH - .78, 1.45); scene.add(pendant);
    buildLights();
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    buildComposer();
    applyObjects(prefs.objects);
    applyLight(true); stepLight(1);
    camera.position.set(cam.x, cam.y, cam.z); camera.updateMatrixWorld();
    if (renderer.compileAsync) { try { await renderer.compileAsync(scene, camera); } catch (e) { /* older drivers */ } }
    shadowFlags(true); renderer.shadowMap.needsUpdate = true;
    composer.render(0);
    shadowFlags();
    if (prefs.motion !== 'full') { cam.z = HOME.z; introK = 0; }
  }

  function applyObjects(v) {
    for (const p of props) p.obj.visible = v === 'many' || (v === 'few' && p.tier === 'core');
    shadowsDirty = true; dirty = true;
  }

  ctx.onPrefs((k, v, all) => {
    prefs = all;
    if (!api.built) return;
    if (k === 'light' || k === 'side' || k === 'hour' || k === 'dust') applyLight();
    else if (k === 'wood') setWood(v);
    else if (k === 'wall') setWall(v);
    else if (k === 'floor') setFloor(v);
    else if (k === 'objects') applyObjects(v);
    else if (k === 'quality') { buildComposer(); applyLight(true); stepLight(1); }
    else if (k === 'motion') { if (v !== 'full') { par.tx = par.ty = 0; } }
    wake();
  });

  /* -------------------------------------------------------------- api */
  function show() { shown = true; resize(); wake(); }
  function hide() { shown = false; setHover(null); }
  function where(id) {
    const rec = books.get(id); if (!rec) return null;
    const b = new THREE.Box3().setFromObject(rec.model), r = canvas.getBoundingClientRect();
    const v = b.getCenter(new THREE.Vector3()).project(camera);
    return { x: (v.x + 1) / 2 * r.width + r.left, y: (1 - v.y) / 2 * r.height + r.top };
  }
  const api = { show, hide, open, close, where, built: false };
  api.ready = build().then(() => { api.built = true; shown && wake(); return true; });
  return api;
}
