/* ==========================================================================
   room-textures.js — every surface in the room is painted here, in code:
   wood grain (flat-sawn, with pores and a little figure), lime plaster,
   chevron parquet, wide planks, limestone, a faded wool rug, an antique
   globe, a small oil painting. Nothing is downloaded.
   ========================================================================== */
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const simplex = new SimplexNoise({ random: rng(7) });
const n2 = (x, y) => simplex.noise(x, y);
function fbm(x, y, o = 4) { let a = 0, f = 1, amp = .5; for (let i = 0; i < o; i++) { a += amp * n2(x * f, y * f); f *= 2.03; amp *= .5; } return a; }
const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, { srgb = true, repeat = [1, 1], aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = aniso;
  return t;
}

/* ------------------------------------------------------------------ wood */
export const WOODS = {
  walnut: { light: '#82593A', dark: '#3B2416', rough: .48, coat: .55, figure: 1 },
  oak: { light: '#CDA06A', dark: '#8E6437', rough: .55, coat: .35, figure: .8 },
  cherry: { light: '#A85A3A', dark: '#5C2616', rough: .45, coat: .6, figure: .9 },
  ebony: { light: '#45403A', dark: '#151311', rough: .42, coat: .7, figure: .6 },
  sage: { paint: '#7F8C77', rough: .72, coat: .1, figure: .25 },
  chalk: { paint: '#E4DED2', rough: .78, coat: .05, figure: .2 },
};

const woodCache = new Map();
export function woodMaps(kind) {
  if (woodCache.has(kind)) return woodCache.get(kind);
  const W = 512, H = 1024, spec = WOODS[kind];
  const c = canvas(W, H), r = canvas(W, H), b = canvas(W, H);
  const cx = c.getContext('2d'), rx = r.getContext('2d'), bx = b.getContext('2d');
  const ci = cx.createImageData(W, H), ri = rx.createImageData(W, H), bi = bx.createImageData(W, H);
  const L = hex(spec.light || spec.paint), D = hex(spec.dark || spec.paint);
  const paint = !!spec.paint;
  const rand = rng(kind.length * 977);
  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      // grain runs along v (the canvas height); figure comes from a slow warp
      const warp = fbm(u * 2.2, v * .35, 3) * 1.6 + fbm(u * .6 + 3, v * .12, 2) * 2.4;
      const ring = u * 9 + warp * spec.figure * 1.3;
      const f = ring - Math.floor(ring);
      const late = Math.pow(1 - Math.abs(f - .5) * 2, 6);             // dark latewood bands
      const streak = fbm(u * 60, v * 2.5, 2) * .5 + .5;                 // long fibres
      const pore = n2(u * 280, v * 14) > .62 ? 1 : 0;                   // open pores
      let t = clamp(.32 + late * .55 + (streak - .5) * .35 + fbm(u * 4, v * .8, 2) * .25);
      let col;
      if (paint) {
        const brush = fbm(u * 3, v * 40, 2) * .04 + late * .025 + streak * .02;
        col = L.map(c0 => c0 * (1 - brush) - 4 * pore * .3);
      } else {
        col = [lerp(L[0], D[0], t), lerp(L[1], D[1], t), lerp(L[2], D[2], t)];
        col = col.map(c0 => c0 * (1 - pore * .22));
      }
      const i = (y * W + x) * 4;
      ci.data[i] = col[0]; ci.data[i + 1] = col[1]; ci.data[i + 2] = col[2]; ci.data[i + 3] = 255;
      const rr = clamp(spec.rough + (late - .3) * .12 + pore * .2 + (rand() - .5) * .04);
      ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = rr * 255; ri.data[i + 3] = 255;
      const bb = clamp(.5 + late * (paint ? .08 : .25) - pore * .35 + streak * .08);
      bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = bb * 255; bi.data[i + 3] = 255;
    }
  }
  cx.putImageData(ci, 0, 0); rx.putImageData(ri, 0, 0); bx.putImageData(bi, 0, 0);
  const out = { map: tex(c), roughnessMap: tex(r, { srgb: false }), bumpMap: tex(b, { srgb: false }), spec };
  woodCache.set(kind, out);
  return out;
}

/* ----------------------------------------------------------- lime plaster */
export const WALLS = { plaster: '#E2D6C3', clay: '#C0957A', sage: '#9FAA93', ink: '#27344A', oxblood: '#5A211B' };
export function plasterMaps(colour) {
  const S = 512, c = canvas(S, S), b = canvas(S, S);
  const cx = c.getContext('2d'), bx = b.getContext('2d');
  const ci = cx.createImageData(S, S), bi = bx.createImageData(S, S); const C = hex(colour);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S * 4, v = y / S * 4;
    // tileable: sample on a torus
    const a = u / 4 * Math.PI * 2, bb = v / 4 * Math.PI * 2;
    const nx = Math.cos(a) * .8, ny = Math.sin(a) * .8, nz = Math.cos(bb) * .8, nw = Math.sin(bb) * .8;
    const cloud = simplex.noise4d(nx, ny, nz, nw) * .6 + simplex.noise4d(nx * 3, ny * 3, nz * 3, nw * 3) * .3 + simplex.noise4d(nx * 9, ny * 9, nz * 9, nw * 9) * .1;
    const m = 1 + cloud * .07;
    const i = (y * S + x) * 4;
    ci.data[i] = C[0] * m; ci.data[i + 1] = C[1] * m; ci.data[i + 2] = C[2] * m; ci.data[i + 3] = 255;
    const h = 128 + cloud * 60 + simplex.noise4d(nx * 22, ny * 22, nz * 22, nw * 22) * 20;
    bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = h; bi.data[i + 3] = 255;
  }
  cx.putImageData(ci, 0, 0); bx.putImageData(bi, 0, 0);
  return { map: tex(c, { repeat: [3, 2] }), bumpMap: tex(b, { srgb: false, repeat: [3, 2] }) };
}

/* ---------------------------------------------------------------- floors */
export function floorMaps(kind) {
  const S = 1024, c = canvas(S, S), r = canvas(S, S);
  const cx = c.getContext('2d'), rx = r.getContext('2d');
  const ci = cx.createImageData(S, S), ri = rx.createImageData(S, S);
  const R = rng(kind === 'stone' ? 11 : kind === 'planks' ? 23 : 37);
  const tone = []; for (let i = 0; i < 4096; i++) tone.push(R());
  const oakL = hex('#B98A58'), oakD = hex('#6E4A2A');
  const stone = hex('#CFC6B6'), stoneD = hex('#A79C8A');
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S;
    let col, rough = .5, gap = 0;
    if (kind === 'herringbone') {
      // chevron parquet ("point de Hongrie"): columns of planks meeting at 45°
      const cols = 4, cw = 1 / cols, colI = Math.floor(u / cw), lx = (u - colI * cw) / cw; // 0..1 across column
      const left = lx < .5; const sx = left ? lx : 1 - lx;
      const pitch = .0625;                                   // plank width measured along v
      const along = v + sx * cw * (left ? 1 : 1);
      const k = Math.floor(along / pitch); const fk = along / pitch - k;
      gap = (fk < .03 || fk > .97 || Math.abs(lx - .5) < .004 || lx < .004 || lx > .996) ? 1 : 0;
      const id = (colI * 131 + k * 7 + (left ? 3 : 0)) & 4095;
      const t0 = tone[id];
      const g = fbm(sx * 3 + id, fk * 18 + id * .1, 2);           // grain along the plank
      const t = clamp(.35 + (t0 - .5) * .55 + g * .35);
      col = [lerp(oakL[0], oakD[0], t), lerp(oakL[1], oakD[1], t), lerp(oakL[2], oakD[2], t)];
      rough = .38 + t0 * .15 + g * .1;
    } else if (kind === 'planks') {
      const n = 5, pw = 1 / n, i0 = Math.floor(u / pw), lx = (u - i0 * pw) / pw;
      const off = tone[i0 * 17 & 4095] * 1; const len = .5;
      const along = (v + off) / len, k = Math.floor(along), fk = along - k;
      gap = (lx < .006 || lx > .994 || fk < .004) ? 1 : 0;
      const id = (i0 * 53 + k * 11) & 4095; const t0 = tone[id];
      const g = fbm(lx * 2 + id, v * 9, 3);
      const t = clamp(.4 + (t0 - .5) * .5 + g * .4 + Math.pow(Math.abs(Math.sin((lx * 6 + g * 2) * Math.PI)), 12) * .25);
      col = [lerp(oakL[0], oakD[0], t), lerp(oakL[1], oakD[1], t), lerp(oakL[2], oakD[2], t)];
      rough = .45 + t0 * .1;
    } else {
      const n = 3, s = 1 / n, i0 = Math.floor(u / s), j0 = Math.floor(v / s);
      const lx = (u - i0 * s) / s, ly = (v - j0 * s) / s;
      gap = (lx < .004 || lx > .996 || ly < .004 || ly > .996) ? 1 : 0;
      const id = (i0 * 31 + j0 * 7) & 4095; const t0 = tone[id];
      const vein = Math.pow(1 - Math.abs(fbm(u * 3 + id, v * 3, 4)) * 2.2, 8);
      const t = clamp(.3 + (t0 - .5) * .3 + fbm(u * 8, v * 8, 3) * .2 + vein * .3);
      col = [lerp(stone[0], stoneD[0], t), lerp(stone[1], stoneD[1], t), lerp(stone[2], stoneD[2], t)];
      rough = .55 + t0 * .1;
    }
    if (gap) { col = col.map(c0 => c0 * .45); rough = .9; }
    const i = (y * S + x) * 4;
    ci.data[i] = col[0]; ci.data[i + 1] = col[1]; ci.data[i + 2] = col[2]; ci.data[i + 3] = 255;
    ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = clamp(rough) * 255; ri.data[i + 3] = 255;
  }
  cx.putImageData(ci, 0, 0); rx.putImageData(ri, 0, 0);
  const rep = kind === 'stone' ? [2.4, 2.4] : kind === 'planks' ? [2, 2] : [2.2, 2.2];
  return { map: tex(c, { repeat: rep, aniso: 16 }), roughnessMap: tex(r, { srgb: false, repeat: rep, aniso: 16 }) };
}

/* --------------------------------------------------------------- the rug */
export function rugMap() {
  const W = 1024, H = 680, c = canvas(W, H), x = c.getContext('2d');
  const madder = '#7C3A2E', indigo = '#33405A', ivory = '#D8CBB0', ochre = '#A98A52', rose = '#A2746A', ink = '#2E2620';
  x.fillStyle = madder; x.fillRect(0, 0, W, H);
  const band = (i, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.strokeRect(i, i, W - i * 2, H - i * 2); };
  band(10, ink, 14); band(26, ivory, 6); band(54, indigo, 44); band(80, ivory, 4); band(90, ochre, 6);
  // border motifs
  x.fillStyle = ochre;
  for (let i = 70; i < W - 70; i += 34) { x.beginPath(); x.moveTo(i, 54); x.lineTo(i + 10, 44); x.lineTo(i + 20, 54); x.lineTo(i + 10, 64); x.fill(); x.beginPath(); x.moveTo(i, H - 54); x.lineTo(i + 10, H - 44); x.lineTo(i + 20, H - 54); x.lineTo(i + 10, H - 64); x.fill(); }
  for (let j = 70; j < H - 70; j += 34) { x.beginPath(); x.moveTo(54, j); x.lineTo(44, j + 10); x.lineTo(54, j + 20); x.lineTo(64, j + 10); x.fill(); x.beginPath(); x.moveTo(W - 54, j); x.lineTo(W - 44, j + 10); x.lineTo(W - 54, j + 20); x.lineTo(W - 64, j + 10); x.fill(); }
  // field: lattice of small guls
  x.save(); x.beginPath(); x.rect(100, 100, W - 200, H - 200); x.clip();
  for (let j = 120; j < H - 100; j += 64) for (let i = 130 + ((j / 64) % 2) * 40; i < W - 100; i += 80) {
    x.fillStyle = (i + j) % 3 ? rose : indigo; x.beginPath(); x.ellipse(i, j, 20, 13, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = ivory; x.beginPath(); x.ellipse(i, j, 7, 4, 0, 0, Math.PI * 2); x.fill();
  }
  // medallion
  x.fillStyle = indigo; x.beginPath(); x.ellipse(W / 2, H / 2, 170, 120, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = ivory; x.lineWidth = 5; x.beginPath(); x.ellipse(W / 2, H / 2, 150, 102, 0, 0, Math.PI * 2); x.stroke();
  x.fillStyle = ochre; x.beginPath(); x.ellipse(W / 2, H / 2, 70, 46, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = madder; for (let a = 0; a < 8; a++) { x.beginPath(); x.ellipse(W / 2 + Math.cos(a * Math.PI / 4) * 108, H / 2 + Math.sin(a * Math.PI / 4) * 74, 16, 10, a * Math.PI / 4, 0, Math.PI * 2); x.fill(); }
  x.restore();
  // wear: abrash (dye variation), fading, pile noise
  const img = x.getImageData(0, 0, W, H), d = img.data, R = rng(3);
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = (y * W + xx) * 4; const ab = 1 + fbm(xx / W * 2, y / H * 14, 2) * .12; const pile = .9 + R() * .14;
    const wear = 1 + Math.max(0, fbm(xx / W * 3 + 5, y / H * 3, 3)) * .35;
    // faded: pulled toward a warm grey, then worn paler in the traffic lanes
    const L0 = (d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15);
    for (let k = 0; k < 3; k++) { const c = d[i + k] * .72 + L0 * .28; d[i + k] = Math.min(255, c * ab * pile * .86 + (wear - 1) * 80); }
  }
  x.putImageData(img, 0, 0);
  // fringe is drawn as geometry; this is just the field
  return tex(c);
}

/* -------------------------------------------------------- an old globe */
export function globeMap() {
  const W = 1024, H = 512, c = canvas(W, H), x = c.getContext('2d');
  const img = x.createImageData(W, H), d = img.data;
  const sea = hex('#C9B58C'), seaD = hex('#A88F62'), land = hex('#8E6B3E'), landL = hex('#B99464');
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const lon = xx / W * Math.PI * 2, lat = (y / H - .5) * Math.PI;
    const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
    const h = simplex.noise3d(px * 1.6, py * 1.6, pz * 1.6) * .7 + simplex.noise3d(px * 4, py * 4, pz * 4) * .25 + simplex.noise3d(px * 10, py * 10, pz * 10) * .08;
    const i = (y * W + xx) * 4; let col;
    if (h > .12) { const t = clamp((h - .12) * 2.5); col = [lerp(landL[0], land[0], t), lerp(landL[1], land[1], t), lerp(landL[2], land[2], t)]; }
    else { const t = clamp(-h * 1.2); col = [lerp(sea[0], seaD[0], t), lerp(sea[1], seaD[1], t), lerp(sea[2], seaD[2], t)]; if (h > .08) col = col.map(v => v * .8); }
    const age = 1 - Math.max(0, simplex.noise3d(px * 3 + 9, py * 3, pz * 3)) * .18;
    d[i] = col[0] * age; d[i + 1] = col[1] * age; d[i + 2] = col[2] * age; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  x.strokeStyle = 'rgba(60,40,20,.35)'; x.lineWidth = 1;
  for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(0, i * H / 12); x.lineTo(W, i * H / 12); x.stroke(); }
  for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(i * W / 24, 0); x.lineTo(i * W / 24, H); x.stroke(); }
  x.strokeStyle = 'rgba(120,30,20,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke();
  return tex(c);
}

/* ------------------------------------------------- a small oil painting */
export function paintingMap(seed = 1, palette = ['#2F4858', '#86BBD8', '#F6AE2D', '#F26419', '#E8DCC2']) {
  const W = 512, H = 400, c = canvas(W, H), x = c.getContext('2d'), R = rng(seed);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, palette[1]); g.addColorStop(.55, palette[4]); g.addColorStop(1, palette[2]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = palette[3]; x.globalAlpha = .85; x.beginPath(); x.arc(W * .68, H * .42, 34, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1;
  for (let k = 0; k < 4; k++) {
    x.fillStyle = [palette[0], '#3E5B4F', '#5E7A63', '#A4B494'][k];
    x.beginPath(); x.moveTo(0, H);
    for (let i = 0; i <= W; i += 8) x.lineTo(i, H * (.55 + k * .1) + Math.sin(i * .012 + k * 2 + seed) * 24 + fbm(i * .01, k, 2) * 30);
    x.lineTo(W, H); x.fill();
  }
  // brush strokes
  for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${R() > .5 ? '255,250,240' : '20,15,10'},${R() * .05})`; x.save(); x.translate(R() * W, R() * H); x.rotate(R() * .5 - .25); x.fillRect(0, 0, 6 + R() * 14, 2); x.restore(); }
  return tex(c);
}

/* -------------------------------------------- a soft round contact shadow */
let blob = null;
export function blobMap() {
  if (blob) return blob;
  const S = 128, c = canvas(S, S), x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(.45, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  blob = new THREE.CanvasTexture(c); return blob;
}

/* -------------------------------------------- a sky seen through glass */
export function skyMap(kind) {
  const W = 256, H = 512, c = canvas(W, H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  const s = { morning: ['#9EC3E8', '#DDEAF2', '#F6EFE0'], noon: ['#7FB2E5', '#CFE3F3', '#F2F5F2'], golden: ['#E9B98A', '#F6D39E', '#FBE7C4'], night: ['#0B1626', '#1B2A44', '#2B3550'] }[kind];
  g.addColorStop(0, s[0]); g.addColorStop(.6, s[1]); g.addColorStop(1, s[2]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // a far line of trees, soft
  x.fillStyle = kind === 'night' ? 'rgba(5,10,18,.9)' : 'rgba(70,90,70,.45)';
  x.beginPath(); x.moveTo(0, H);
  for (let i = 0; i <= W; i += 4) x.lineTo(i, H * .78 + fbm(i * .02, 1, 3) * 40);
  x.lineTo(W, H); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
