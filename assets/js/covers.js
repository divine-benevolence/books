/* ==========================================================================
   covers.js — the library's own bindings.

   Every volume is re-bound in a "house edition": an original jacket drawn
   here on a 600 × 900 canvas grid (a 2:3 trade page), plus a matching spine,
   back board, marbled endpaper, title page and page-block edges. The same
   canvases feed the 3D wall (as textures), Cover Flow and the catalogue.

   Each design is a small function of the book's `look` (see data.js).
   ========================================================================== */

export const FONTS = {
  display: '"Fraunces", "Iowan Old Style", Georgia, serif',
  classic: '"Cormorant Garamond", "Cormorant", Garamond, "Times New Roman", serif',
  sans: '"Instrument Sans", "Helvetica Neue", Arial, sans-serif',
  cond: '"Oswald", "Arial Narrow", Impact, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, Menlo, monospace',
};

let fontsReady = null;
export function ensureFonts() {
  if (fontsReady) return fontsReady;
  const want = [
    '300 40px "Fraunces"', '600 40px "Fraunces"', 'italic 400 40px "Fraunces"', 'italic 600 40px "Fraunces"', '800 40px "Fraunces"',
    '500 40px "Cormorant Garamond"', '700 40px "Cormorant Garamond"', 'italic 500 40px "Cormorant Garamond"', 'italic 600 40px "Cormorant Garamond"',
    '400 40px "Instrument Sans"', '600 40px "Instrument Sans"', '700 40px "Instrument Sans"',
    '500 40px "Oswald"', '700 40px "Oswald"', '400 40px "JetBrains Mono"',
  ];
  const t = new Promise(res => setTimeout(res, 2500));
  fontsReady = Promise.race([Promise.all(want.map(f => document.fonts.load(f).catch(() => null))), t]).then(() => true);
  return fontsReady;
}

/* ------------------------------------------------------------ colour bits */
export function rgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(hex, a) { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; }
export function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export function lum(hex) { const [r, g, b] = rgb(hex).map(v => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }

/* deterministic randomness per book, so a cover never changes between visits */
function rng(seed) {
  let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ------------------------------------------------------------- type bits */
function font(c, size, family, weight = 400, style = 'normal') { c.font = `${style} ${weight} ${size}px ${family}`; }
function spaced(c, text, x, y, track, align = 'center') {
  const chars = [...text];
  const widths = chars.map(ch => c.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + track * (chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const prev = c.textAlign; c.textAlign = 'left';
  chars.forEach((ch, i) => { c.fillText(ch, cx, y); cx += widths[i] + track; });
  c.textAlign = prev;
  return total;
}
function spacedWidth(c, text, track) { return [...text].reduce((a, ch) => a + c.measureText(ch).width, 0) + track * (text.length - 1); }
function fit(c, text, maxW, size, family, weight = 400, style = 'normal', track = 0) {
  let s = size;
  for (; s > 8; s -= 1) { font(c, s, family, weight, style); if (spacedWidth(c, text, track * s) <= maxW) break; }
  return s;
}
function wrap(c, text, maxW) {
  const words = text.split(/\s+/); const lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); return lines;
}

/* ------------------------------------------------------- surface finishes */
function cloth(c, W, H, col, seed, { weave = .05, grain = .06, vignette = .22 } = {}) {
  c.fillStyle = col; c.fillRect(0, 0, W, H);
  const r = rng(seed + 'cloth');
  const dark = lum(col) < .35;
  // weave: fine cross-hatching
  c.globalAlpha = weave;
  c.strokeStyle = dark ? '#ffffff' : '#000000'; c.lineWidth = .6;
  for (let y = 0; y < H; y += 3) { c.beginPath(); c.moveTo(0, y + r()); c.lineTo(W, y + r()); c.stroke(); }
  c.globalAlpha = weave * .7;
  for (let x = 0; x < W; x += 3) { c.beginPath(); c.moveTo(x + r(), 0); c.lineTo(x + r(), H); c.stroke(); }
  // grain specks
  c.globalAlpha = 1;
  const n = Math.floor(W * H / 90);
  for (let i = 0; i < n; i++) {
    const v = r();
    c.fillStyle = v > .5 ? `rgba(255,255,255,${grain * r()})` : `rgba(0,0,0,${grain * r()})`;
    c.fillRect(r() * W, r() * H, 1 + r() * 1.4, 1 + r() * 1.4);
  }
  // soft edge wear
  const g = c.createRadialGradient(W * .55, H * .42, Math.min(W, H) * .2, W * .5, H * .5, Math.max(W, H) * .75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${vignette})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function hinge(c, W, H, col) {
  // the groove where a hardcover board bends
  const x = W * .052, dark = lum(col) < .35;
  const g = c.createLinearGradient(x - 9, 0, x + 9, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(.42, dark ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.16)');
  g.addColorStop(.55, dark ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - 9, 0, 18, H);
  const s = c.createLinearGradient(0, 0, x, 0);
  s.addColorStop(0, dark ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.12)'); s.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = s; c.fillRect(0, 0, x, H);
}

/* --------------------------------------------------------------- motifs */
const D = {};

D.almanack = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .035, grain: .05, vignette: .16 });
  const cx = 316, cy = 492, r = 136;
  // engraved rings
  c.strokeStyle = rgba(L.ink, .22); c.lineWidth = 1;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(cx, cy, r + 18 + i * 9, 0, Math.PI * 2); c.stroke(); }
  // wealth — a solid half sun
  c.fillStyle = L.accent; c.beginPath(); c.arc(cx, cy, r, Math.PI / 2, Math.PI * 1.5); c.closePath(); c.fill();
  // happiness — the same disc, drawn only in engraved line
  c.save(); c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2); c.closePath(); c.clip();
  c.strokeStyle = rgba(L.ink, .78); c.lineWidth = 1.1;
  for (let x = cx; x < cx + r + 2; x += 6) { c.beginPath(); c.moveTo(x, cy - r); c.lineTo(x, cy + r); c.stroke(); }
  c.restore();
  c.strokeStyle = L.ink; c.lineWidth = 1.6; c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2); c.stroke();
  // the meridian
  c.strokeStyle = L.ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx, cy - r - 70); c.lineTo(cx, cy + r + 70); c.stroke();
  font(c, 13, FONTS.mono, 400); c.fillStyle = rgba(L.ink, .8); c.textBaseline = 'alphabetic';
  spaced(c, 'WEALTH', cx - r * .55, cy + r + 46, 4);
  spaced(c, 'HAPPINESS', cx + r * .55, cy + r + 46, 4);
  // title
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 30, FONTS.display, 400, 'italic'); c.fillText('The Almanack of', 316, 150);
  const s = fit(c, 'Naval Ravikant', 480, 76, FONTS.display, 600); font(c, s, FONTS.display, 600); c.fillText('Naval Ravikant', 316, 226);
  font(c, 13, FONTS.sans, 600); c.fillStyle = rgba(L.ink, .75); spaced(c, 'A GUIDE TO WEALTH AND HAPPINESS', 316, 268, 3.2);
  font(c, 15, FONTS.sans, 600); c.fillStyle = L.ink; spaced(c, 'ERIC JORGENSON', 316, 820, 6);
  font(c, 15, FONTS.display, 400, 'italic'); c.fillStyle = rgba(L.ink, .7); c.fillText('foreword by Tim Ferriss', 316, 846);
};

D.pursuit = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .06, grain: .07, vignette: .35 });
  c.strokeStyle = rgba(L.foil, .85); c.lineWidth = 2; c.strokeRect(34, 34, 532, 832);
  c.lineWidth = .8; c.strokeRect(44, 44, 512, 812);
  c.fillStyle = L.foil; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  font(c, 26, FONTS.classic, 700); spaced(c, 'IN PURSUIT OF', 316, 128, 7);
  const s = fit(c, 'THE UNKNOWN', 470, 60, FONTS.classic, 700, 'normal', .1); font(c, s, FONTS.classic, 700); spaced(c, 'THE UNKNOWN', 316, 190, s * .1);
  const cx = 316, cy = 492;
  c.strokeStyle = rgba(L.foil, .8);
  [96, 150, 226].forEach((rr, i) => { c.lineWidth = i === 1 ? 1.6 : .9; c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.stroke(); });
  const eqs = ['a²+b²=c²', 'log xy', 'df/dt', 'F=Gm₁m₂/r²', 'i²=−1', 'V−E+F=2', 'Φ(x)', '∂²u/∂t²', 'f̂(ω)', 'ρ Dv/Dt', '∇·E=0', 'dS≥0', 'E=mc²', 'iħ∂ψ/∂t', 'H=−Σp log p', 'x→kx(1−x)', '½σ²S²V″'];
  font(c, 15, FONTS.classic, 600, 'italic');
  eqs.forEach((e, i) => {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 17;
    c.save(); c.translate(cx + Math.cos(a) * 188, cy + Math.sin(a) * 188); c.rotate(a + Math.PI / 2);
    c.fillStyle = L.foil; c.fillText(e, 0, 5); c.restore();
    c.beginPath(); c.arc(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150, 3.2, 0, Math.PI * 2); c.fillStyle = L.foil; c.fill();
  });
  font(c, 112, FONTS.display, 300, 'italic'); c.fillStyle = L.foil; c.fillText('17', cx, cy + 38);
  font(c, 22, FONTS.classic, 500, 'italic'); c.fillStyle = rgba(L.ink, .95); c.fillText('Seventeen Equations That Changed the World', 316, 766);
  font(c, 22, FONTS.classic, 700); c.fillStyle = L.foil; spaced(c, 'IAN STEWART', 316, 814, 8);
};

D.goggins = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .02, grain: .12, vignette: .4 });
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const words = [['CAN’T', L.ink], ['HURT', L.accent], ['ME', L.ink]];
  let y = 236;
  words.forEach(([w, col]) => { font(c, 176, FONTS.cond, 700); c.fillStyle = col; c.fillText(w, 66, y); y += 168; });
  // the ridge
  const pts = [[40, 760], [120, 712], [168, 734], [246, 640], [290, 676], [352, 590], [398, 632], [452, 566], [500, 610], [560, 588], [600, 610]];
  c.strokeStyle = L.accent; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, yy], i) => i ? c.lineTo(x, yy) : c.moveTo(x, yy)); c.stroke();
  c.beginPath(); c.moveTo(452, 566); c.lineTo(452, 528); c.stroke();
  c.fillStyle = L.accent; c.beginPath(); c.moveTo(452, 528); c.lineTo(478, 537); c.lineTo(452, 546); c.fill();
  font(c, 14, FONTS.sans, 600); c.fillStyle = rgba(L.ink, .8); spaced(c, 'MASTER YOUR MIND AND DEFY THE ODDS', 66, 808, 3.2, 'left');
  font(c, 24, FONTS.cond, 500); c.fillStyle = L.ink; spaced(c, 'DAVID GOGGINS', 66, 850, 9, 'left');
};

D.infinity = (c, b, L) => {
  const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, '#11163A'); g.addColorStop(.55, L.cloth); g.addColorStop(1, '#2C1D55');
  c.fillStyle = g; c.fillRect(0, 0, 600, 900);
  cloth(c, 600, 900, 'rgba(0,0,0,0)', b.id, { weave: .03, grain: .06, vignette: .3 });
  // a go board, barely there
  c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1;
  for (let i = 0; i < 19; i++) { c.beginPath(); c.moveTo(70 + i * 26, 300); c.lineTo(70 + i * 26, 300 + 18 * 26); c.stroke(); c.beginPath(); c.moveTo(70, 300 + i * 26); c.lineTo(70 + 18 * 26, 300 + i * 26); c.stroke(); }
  const r = rng(b.id);
  for (let i = 0; i < 16; i++) { const x = 70 + Math.floor(r() * 19) * 26, y = 300 + Math.floor(r() * 19) * 26; c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.fillStyle = i % 2 ? 'rgba(240,235,220,.16)' : 'rgba(0,0,0,.3)'; c.fill(); }
  // the lemniscate as a ribbon of strokes
  c.save(); c.translate(312, 534); c.shadowColor = rgba(L.accent, .8); c.shadowBlur = 18;
  for (let k = 0; k < 34; k++) {
    const a = 200 + k * 2.1, tilt = (k - 17) * .006;
    c.beginPath();
    for (let t = 0; t <= Math.PI * 2 + .02; t += .02) {
      const d = 1 + Math.sin(t) ** 2; const x = a * Math.cos(t) / d, y = a * Math.sin(t) * Math.cos(t) / d * (1 + tilt * 8);
      t ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.strokeStyle = k % 6 === 0 ? rgba(L.foil, .7) : rgba(L.accent, .18); c.lineWidth = k % 6 === 0 ? 1.2 : .8; c.stroke();
  }
  c.restore();
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 20, FONTS.sans, 600); spaced(c, 'THE', 316, 132, 12);
  const s = fit(c, 'INFINITY MACHINE', 500, 52, FONTS.sans, 600, 'normal', .16); font(c, s, FONTS.sans, 600); spaced(c, 'INFINITY MACHINE', 316, 196, s * .16);
  font(c, 17, FONTS.display, 400, 'italic'); c.fillStyle = rgba(L.ink, .82);
  wrap(c, 'Demis Hassabis, DeepMind, and the Quest for Superintelligence', 420).forEach((l, i) => c.fillText(l, 316, 760 + i * 24));
  font(c, 18, FONTS.sans, 600); c.fillStyle = L.foil; spaced(c, 'SEBASTIAN MALLABY', 316, 842, 7);
};

D.fiveTypes = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .03, grain: .05, vignette: .14 });
  const labels = ['FINANCIAL', 'PHYSICAL', 'MENTAL', 'SOCIAL', 'TIME'];
  const cols = ['#1E4F5C', '#2C6E7F', '#5A9AA8', '#8DBEC6', '#C3DDDF'];
  labels.forEach((lab, i) => {
    const w = 380 - i * 58, h = 56, x = 316 - w / 2, y = 700 - i * 66;
    c.fillStyle = cols[i]; c.beginPath(); c.roundRect(x, y, w, h, 28); c.fill();
    font(c, 13, FONTS.sans, 700); c.fillStyle = i < 3 ? '#F4F1EA' : '#17323A'; c.textAlign = 'center'; spaced(c, lab, 316, y + 33, 4);
  });
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 150, FONTS.display, 300, 'italic'); c.fillStyle = L.accent; c.fillText('5', 316, 250);
  font(c, 26, FONTS.display, 600); c.fillStyle = L.ink; spaced(c, 'THE', 316, 112, 9);
  font(c, 44, FONTS.display, 600); c.fillText('Types of Wealth', 316, 312);
  font(c, 16, FONTS.display, 400, 'italic'); c.fillStyle = rgba(L.ink, .75); c.fillText('a transformative guide to design your dream life', 316, 350);
  font(c, 30, FONTS.display, 400, 'italic'); c.fillStyle = L.ink; c.fillText('Sahil Bloom', 316, 830);
};

D.lovingGrace = (c, b, L) => {
  const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, mix(L.cloth, '#F0A56C', .25)); g.addColorStop(.6, L.cloth); g.addColorStop(1, L.accent);
  c.fillStyle = g; c.fillRect(0, 0, 600, 900);
  const s = c.createRadialGradient(316, 330, 10, 316, 330, 230); s.addColorStop(0, 'rgba(255,236,205,.85)'); s.addColorStop(.35, 'rgba(255,214,170,.35)'); s.addColorStop(1, 'rgba(255,200,150,0)');
  c.fillStyle = s; c.fillRect(0, 0, 600, 900);
  c.strokeStyle = 'rgba(255,240,225,.35)'; c.lineWidth = 1;
  for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(316, 560 + i * 26, 420 - i * 6, 40 + i * 9, 0, Math.PI, 0); c.stroke(); }
  cloth(c, 600, 900, 'rgba(0,0,0,0)', b.id, { weave: .02, grain: .05, vignette: .3 });
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 12, FONTS.sans, 600); spaced(c, 'AN ESSAY', 316, 96, 6);
  font(c, 62, FONTS.display, 300); c.fillText('Machines of', 316, 420); c.fillText('Loving Grace', 316, 488);
  font(c, 17, FONTS.display, 400, 'italic'); c.fillStyle = rgba(L.ink, .85);
  wrap(c, 'How AI could transform the world for the better', 380).forEach((l, i) => c.fillText(l, 316, 540 + i * 24));
  font(c, 17, FONTS.sans, 600); c.fillStyle = L.ink; spaced(c, 'DARIO AMODEI', 316, 836, 7);
};

D.adolescence = (c, b, L) => {
  const g = c.createLinearGradient(0, 0, 600, 900); g.addColorStop(0, '#6B7078'); g.addColorStop(.5, L.cloth); g.addColorStop(1, '#1F2226');
  c.fillStyle = g; c.fillRect(0, 0, 600, 900);
  cloth(c, 600, 900, 'rgba(0,0,0,0)', b.id, { weave: .02, grain: .05, vignette: .35 });
  // a sapling, branching
  const r = rng(b.id + 'tree');
  c.strokeStyle = rgba(L.ink, .55); c.lineCap = 'round';
  const branch = (x, y, len, ang, w, d) => {
    if (d === 0 || len < 6) return;
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
    branch(x2, y2, len * (.68 + r() * .1), ang - .35 - r() * .25, w * .7, d - 1);
    branch(x2, y2, len * (.66 + r() * .1), ang + .3 + r() * .25, w * .7, d - 1);
  };
  branch(316, 720, 120, -Math.PI / 2, 4, 8);
  c.strokeStyle = rgba(L.ink, .3); c.lineWidth = 1; c.beginPath(); c.moveTo(120, 720); c.lineTo(512, 720); c.stroke();
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 12, FONTS.sans, 600); spaced(c, 'AN ESSAY', 316, 96, 6);
  font(c, 50, FONTS.display, 300); c.fillText('The Adolescence', 316, 176); c.fillText('of Technology', 316, 234);
  font(c, 16, FONTS.display, 400, 'italic'); c.fillStyle = rgba(L.ink, .8);
  c.fillText('confronting and overcoming the risks of powerful AI', 316, 276);
  font(c, 17, FONTS.sans, 600); c.fillStyle = L.ink; spaced(c, 'DARIO AMODEI', 316, 836, 7);
};

D.permabear = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .03, grain: .07, vignette: .2 });
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 34, FONTS.cond, 700); spaced(c, 'THE MAKING', 316, 108, 4);
  font(c, 34, FONTS.cond, 700); spaced(c, 'OF A', 316, 150, 4);
  const s = fit(c, 'PERMABEAR', 520, 128, FONTS.cond, 700); font(c, s, FONTS.cond, 700); c.fillText('PERMABEAR', 316, 270);
  // a bubble, and what happens after
  c.strokeStyle = rgba('#1A1A1A', .25); c.lineWidth = 1;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(70, 380 + i * 52); c.lineTo(560, 380 + i * 52); c.stroke(); }
  const pts = []; const r = rng(b.id);
  for (let x = 70; x <= 560; x += 7) {
    const t = (x - 70) / 490;
    let y = 620 - t * 120 - Math.exp((t - .62) * 9) * 18;
    if (t > .7) y = 410 + (t - .7) * 900; if (t > .78) y = 540 + Math.sin(t * 40) * 6 + (t - .78) * 120;
    pts.push([x, Math.min(y + (r() - .5) * 8, 640)]);
  }
  c.strokeStyle = L.accent; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  const peak = pts.reduce((a, p) => p[1] < a[1] ? p : a);
  c.fillStyle = L.ink; c.beginPath(); c.arc(peak[0], peak[1], 8, 0, Math.PI * 2); c.fill();
  font(c, 13, FONTS.mono, 400); c.fillStyle = L.accent; c.fillText('mean reversion', peak[0] + 4, peak[1] - 20);
  font(c, 16, FONTS.sans, 600); c.fillStyle = L.accent;
  wrap(c, 'The Perils of Long-Term Investing in a Short-Term World', 420).forEach((l, i) => c.fillText(l, 316, 712 + i * 22));
  font(c, 30, FONTS.cond, 700); c.fillStyle = L.ink; spaced(c, 'JEREMY GRANTHAM', 316, 812, 3);
  font(c, 16, FONTS.cond, 500); spaced(c, 'WITH EDWARD CHANCELLOR', 316, 842, 3);
};

D.inference = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .03, grain: .06, vignette: .35 });
  // a causal attention map: what each token may look at
  const n = 14, s = 26, x0 = 316 - n * s / 2, y0 = 300, r = rng(b.id);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    let a = j <= i ? .18 + .7 * Math.exp(-(i - j) * .35) * (.6 + r() * .4) : .05;
    if (j === 0 && i > 0) a = .55;
    c.fillStyle = rgba(L.accent, a); c.fillRect(x0 + j * s + 2, y0 + i * s + 2, s - 4, s - 4);
  }
  c.strokeStyle = rgba(L.ink, .25); c.lineWidth = 1; c.strokeRect(x0 - 6, y0 - 6, n * s + 12, n * s + 12);
  font(c, 12, FONTS.mono, 400); c.fillStyle = rgba(L.ink, .6); c.textAlign = 'left'; c.fillText('q · kᵀ / √d', x0 - 4, y0 + n * s + 32);
  c.textAlign = 'right'; c.fillText('tokens / s ↑', x0 + n * s + 6, y0 + n * s + 32);
  c.textAlign = 'center'; c.fillStyle = L.ink;
  const t = fit(c, 'ENGINEERING', 470, 64, FONTS.sans, 700); font(c, t, FONTS.sans, 700);
  c.fillText('INFERENCE', 316, 160); c.fillText('ENGINEERING', 316, 160 + t * 1.02);
  font(c, 18, FONTS.mono, 400); c.fillStyle = L.foil; spaced(c, 'PHILIP KIELY', 316, 836, 5);
};

D.republic = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .03, grain: .04, vignette: .14 });
  c.strokeStyle = L.ink; c.lineWidth = 1.2;
  const cx = 316, base = 640;
  // steps
  [0, 1, 2].forEach(i => c.strokeRect(cx - 190 - i * 14, base + i * 12, 380 + i * 28, 12));
  // columns
  for (let i = 0; i < 6; i++) { const x = cx - 160 + i * 64; c.strokeRect(x - 12, base - 200, 24, 200); c.beginPath(); c.moveTo(x - 4, base - 196); c.lineTo(x - 4, base - 4); c.moveTo(x + 4, base - 196); c.lineTo(x + 4, base - 4); c.stroke(); c.strokeRect(x - 17, base - 210, 34, 10); }
  // entablature and pediment
  c.strokeRect(cx - 196, base - 232, 392, 22);
  c.beginPath(); c.moveTo(cx - 206, base - 232); c.lineTo(cx, base - 330); c.lineTo(cx + 206, base - 232); c.closePath(); c.stroke();
  // a circuit trace running through it
  c.strokeStyle = L.accent; c.lineWidth = 2; c.beginPath();
  c.moveTo(60, base - 120); c.lineTo(cx - 100, base - 120); c.lineTo(cx - 70, base - 150); c.lineTo(cx + 60, base - 150); c.lineTo(cx + 90, base - 100); c.lineTo(560, base - 100); c.stroke();
  [[60, base - 120], [cx - 70, base - 150], [cx + 90, base - 100], [560, base - 100]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 4.5, 0, Math.PI * 2); c.fillStyle = L.accent; c.fill(); });
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 50, FONTS.classic, 500); c.fillText('The Technological', 316, 140); c.fillText('Republic', 316, 196);
  font(c, 19, FONTS.classic, 500, 'italic'); c.fillText('Hard Power, Soft Belief, and the Future of the West', 316, 244);
  font(c, 22, FONTS.classic, 600); c.fillText('Alexander C. Karp', 316, 790);
  font(c, 17, FONTS.classic, 500, 'italic'); c.fillText('and Nicholas W. Zamiska', 316, 820);
};

D.kahneman = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .03, grain: .04, vignette: .12 });
  // system 1: quick, jagged
  const r = rng(b.id);
  c.strokeStyle = L.accent; c.lineWidth = 2.2; c.lineJoin = 'miter'; c.beginPath();
  for (let x = 60; x <= 560; x += 16) { const y = 430 + (r() - .5) * 70; x === 60 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
  // system 2: slow, deliberate
  c.strokeStyle = L.ink; c.lineWidth = 1.6; c.beginPath();
  for (let x = 60; x <= 560; x += 2) { const y = 560 + Math.sin((x - 60) / 500 * Math.PI) * -60; x === 60 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
  font(c, 11, FONTS.mono, 400); c.fillStyle = rgba(L.ink, .65); c.textAlign = 'left';
  c.fillText('SYSTEM 1', 60, 390); c.fillText('SYSTEM 2', 60, 600);
  c.textAlign = 'center'; c.fillStyle = L.ink;
  font(c, 46, FONTS.classic, 500); spaced(c, 'THINKING,', 316, 170, 10);
  font(c, 46, FONTS.classic, 500); spaced(c, 'FAST AND SLOW', 316, 232, 8);
  font(c, 26, FONTS.classic, 600); spaced(c, 'DANIEL', 316, 770, 12); spaced(c, 'KAHNEMAN', 316, 812, 12);
};

D.stick = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .03, grain: .04, vignette: .16 });
  // the forgetting curve, interrupted by retrieval
  c.strokeStyle = L.ink; c.lineWidth = 2; c.beginPath();
  let x = 70, y = 380; c.moveTo(x, y);
  const resets = [140, 230, 350, 500];
  let last = 70, level = 380, k = .028;
  for (x = 70; x <= 550; x += 2) {
    if (resets.includes(x)) { c.lineTo(x, 380); last = x; level = 380; k *= .55; }
    y = 380 + (1 - Math.exp(-(x - last) * k)) * 200; c.lineTo(x, y);
  }
  c.stroke();
  resets.forEach(rx => { c.fillStyle = L.accent; star(c, rx, 380, 9, 4); });
  c.strokeStyle = rgba(L.ink, .4); c.lineWidth = 1; c.beginPath(); c.moveTo(70, 360); c.lineTo(70, 600); c.lineTo(560, 600); c.stroke();
  font(c, 11, FONTS.mono, 400); c.fillStyle = rgba(L.ink, .7); c.textAlign = 'left'; c.fillText('recall', 78, 356); c.textAlign = 'right'; c.fillText('time →', 560, 620);
  c.textAlign = 'center'; c.fillStyle = L.ink;
  font(c, 78, FONTS.classic, 600, 'italic'); c.fillText('make it stick', 316, 220);
  font(c, 20, FONTS.classic, 500, 'italic'); c.fillText('The Science of Successful Learning', 316, 264);
  font(c, 19, FONTS.classic, 600); ['Peter C. Brown', 'Henry L. Roediger III', 'Mark A. McDaniel'].forEach((n, i) => c.fillText(n, 316, 740 + i * 30));
};
function star(c, x, y, R, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }

D.tiny = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .025, grain: .04, vignette: .12 });
  const pal = ['#E85D3F', '#2A9D8F', '#E9C46A', '#264653', '#F4A3B5', '#6C8EBF'];
  const r = rng(b.id);
  for (let i = 0; i < 58; i++) {
    const t = i / 58, a = t * Math.PI * 5.2, rad = 30 + t * 200;
    const x = 300 + Math.cos(a) * rad * 1.05, y = 520 + Math.sin(a) * rad * .82;
    c.fillStyle = pal[Math.floor(r() * pal.length)]; c.beginPath(); c.arc(x, y, 3 + t * 11, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = L.ink; c.textAlign = 'left';
  font(c, 70, FONTS.display, 800); c.fillText('tiny', 64, 150); c.fillText('experiments', 64, 222);
  font(c, 17, FONTS.display, 400, 'italic'); c.fillStyle = rgba(L.ink, .8); c.fillText('How to live freely in a goal-obsessed world', 66, 262);
  font(c, 28, FONTS.display, 600); c.fillStyle = L.ink; c.textAlign = 'right'; c.fillText('Anne-Laure', 548, 802); c.fillText('Le Cunff', 548, 838);
};

D.deepWork = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .025, grain: .04, vignette: .14 });
  // a corridor of frames, each one smaller, all falling toward a single lit point
  const fx = 316, fy = 540, FW = 470, FH = 330, vx = 404, vy = 560;
  c.strokeStyle = L.ink;
  for (let i = 0; i < 15; i++) {
    const s = Math.pow(.78, i), cx = vx + (fx - vx) * s, cy = vy + (fy - vy) * s;
    c.lineWidth = .7 + s * 1.6; c.strokeRect(cx - FW * s / 2, cy - FH * s / 2, FW * s, FH * s);
  }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { c.lineWidth = .7; c.beginPath(); c.moveTo(fx + sx * FW / 2, fy + sy * FH / 2); c.lineTo(vx, vy); c.stroke(); });
  const g = c.createRadialGradient(vx, vy, 0, vx, vy, 46); g.addColorStop(0, rgba(L.accent, 1)); g.addColorStop(.18, rgba(L.accent, .7)); g.addColorStop(1, rgba(L.accent, 0));
  c.fillStyle = g; c.fillRect(vx - 50, vy - 50, 100, 100);
  c.fillStyle = L.ink; c.textAlign = 'left';
  font(c, 132, FONTS.cond, 700); c.fillText('DEEP', 60, 196); c.fillText('WORK', 60, 326);
  font(c, 14, FONTS.sans, 600); spaced(c, 'RULES FOR FOCUSED SUCCESS', 62, 770, 3, 'left'); spaced(c, 'IN A DISTRACTED WORLD', 62, 792, 3, 'left');
  font(c, 30, FONTS.cond, 500); spaced(c, 'CAL NEWPORT', 62, 846, 6, 'left');
};

D.stoic = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .035, grain: .06, vignette: .26 });
  c.strokeStyle = L.accent; c.lineWidth = 3; c.strokeRect(40, 40, 520, 820); c.lineWidth = 1; c.strokeRect(52, 52, 496, 796);
  [[52, 52], [548, 52], [52, 848], [548, 848]].forEach(([x, y]) => { c.fillStyle = L.accent; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-6, -6, 12, 12); c.restore(); });
  // laurel
  const cx = 316, cy = 470;
  for (const side of [-1, 1]) {
    c.strokeStyle = L.foil; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 150, side < 0 ? Math.PI * .58 : Math.PI * .42, side < 0 ? Math.PI * 1.32 : -Math.PI * .32, side > 0); c.stroke();
    for (let i = 0; i < 13; i++) {
      const a = side < 0 ? Math.PI * .6 + i * .055 * Math.PI : Math.PI * .4 - i * .055 * Math.PI;
      const x = cx + Math.cos(a) * 150, y = cy + Math.sin(a) * 150;
      c.save(); c.translate(x, y); c.rotate(a + (side < 0 ? -.6 : .6) + Math.PI / 2);
      c.fillStyle = L.foil; c.beginPath(); c.ellipse(0, -14, 6, 15, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
  }
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 104, FONTS.classic, 600); c.fillText('366', cx, cy + 34);
  font(c, 36, FONTS.classic, 700); spaced(c, 'THE DAILY STOIC', 316, 172, 6);
  font(c, 18, FONTS.classic, 500, 'italic'); wrap(c, 'Meditations on Wisdom, Perseverance, and the Art of Living', 380).forEach((l, i) => c.fillText(l, 316, 214 + i * 24));
  font(c, 22, FONTS.classic, 700); spaced(c, 'RYAN HOLIDAY', 316, 750, 6);
  font(c, 17, FONTS.classic, 500, 'italic'); c.fillText('and Stephen Hanselman', 316, 782);
};

D.ego = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .03, grain: .06, vignette: .35 });
  // a cracked mirror
  const cx = 316, cy = 560;
  c.strokeStyle = rgba(L.accent, .9); c.lineWidth = 2.2; c.beginPath(); c.ellipse(cx, cy, 130, 180, 0, 0, Math.PI * 2); c.stroke();
  c.lineWidth = .8; c.beginPath(); c.ellipse(cx, cy, 120, 170, 0, 0, Math.PI * 2); c.stroke();
  const r = rng(b.id), px = cx + 34, py = cy - 46;
  c.strokeStyle = rgba(L.accent, .7);
  for (let i = 0; i < 9; i++) {
    let a = i / 9 * Math.PI * 2 + r() * .3, x = px, y = py; c.beginPath(); c.moveTo(x, y);
    for (let s = 0; s < 5; s++) { a += (r() - .5) * .5; x += Math.cos(a) * 24; y += Math.sin(a) * 24; if (((x - cx) / 120) ** 2 + ((y - cy) / 170) ** 2 > 1) break; c.lineTo(x, y); }
    c.stroke();
  }
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 120, FONTS.cond, 700); c.fillText('EGO', 316, 196);
  font(c, 46, FONTS.cond, 500); spaced(c, 'IS THE', 316, 250, 10);
  font(c, 120, FONTS.cond, 700); c.fillText('ENEMY', 316, 360);
  font(c, 24, FONTS.cond, 500); spaced(c, 'RYAN HOLIDAY', 316, 830, 9);
};

D.trust = (c, b, L) => {
  const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, mix(L.cloth, '#000', .2)); g.addColorStop(.5, L.cloth); g.addColorStop(1, mix(L.cloth, '#000', .35));
  c.fillStyle = g; c.fillRect(0, 0, 600, 900);
  cloth(c, 600, 900, 'rgba(0,0,0,0)', b.id, { weave: .02, grain: .1, vignette: .4 });
  // two rings, linked — drawn over/under
  const A = [262, 520], B = [370, 520], R = 92;
  c.lineWidth = 11; c.strokeStyle = L.accent;
  c.beginPath(); c.arc(...A, R, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(...B, R, Math.PI * .62, Math.PI * 2.38); c.stroke();
  c.strokeStyle = L.cloth; c.lineWidth = 3; c.beginPath(); c.arc(...A, R, -.55, -.2); c.stroke();
  c.strokeStyle = L.accent; c.lineWidth = 11; c.beginPath(); c.arc(...A, R, -.62, -.12); c.stroke();
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 120, FONTS.classic, 600); spaced(c, 'TRUST', 316, 230, 18);
  font(c, 15, FONTS.sans, 600); c.fillStyle = rgba(L.ink, .85); spaced(c, 'THE SOCIAL VIRTUES AND THE', 316, 290, 3.5); spaced(c, 'CREATION OF PROSPERITY', 316, 314, 3.5);
  font(c, 26, FONTS.classic, 600); c.fillStyle = L.ink; spaced(c, 'FRANCIS FUKUYAMA', 316, 820, 5);
};

D.endOfHistory = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .03, grain: .08, vignette: .4 });
  const hy = 640;
  const g = c.createRadialGradient(316, hy, 0, 316, hy, 260); g.addColorStop(0, rgba(L.accent, .35)); g.addColorStop(1, rgba(L.accent, 0));
  c.fillStyle = g; c.fillRect(0, hy - 260, 600, 260);
  c.fillStyle = L.accent; c.beginPath(); c.arc(316, hy, 84, Math.PI, 0); c.fill();
  c.strokeStyle = rgba(L.accent, .5); c.lineWidth = 1;
  for (let i = 0; i < 19; i++) { const a = Math.PI + i * Math.PI / 18; c.beginPath(); c.moveTo(316 + Math.cos(a) * 100, hy + Math.sin(a) * 100); c.lineTo(316 + Math.cos(a) * 190, hy + Math.sin(a) * 190); c.stroke(); }
  c.strokeStyle = L.accent; c.lineWidth = 1.6; c.beginPath(); c.moveTo(60, hy); c.lineTo(572, hy); c.stroke();
  c.fillStyle = L.accent; c.textAlign = 'center';
  ['THE END', 'OF HISTORY', 'AND THE', 'LAST MAN'].forEach((w, i) => { const big = i % 2 === 0 ? 0 : 1; font(c, big ? 60 : 44, FONTS.classic, 600); spaced(c, w, 316, 140 + i * 76, big ? 6 : 10); });
  font(c, 24, FONTS.classic, 600); c.fillStyle = '#EDE3CF'; spaced(c, 'FRANCIS FUKUYAMA', 316, 790, 6);
};

D.identity = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id, { weave: .03, grain: .04, vignette: .14 });
  const cx = 316, cy = 450;
  c.save(); c.beginPath(); c.arc(cx, cy, 170, 0, Math.PI * 2); c.clip();
  c.fillStyle = L.ink; c.fillRect(cx - 170, cy - 170, 340, 340);
  c.strokeStyle = L.cloth; c.lineWidth = 2.4;
  for (let i = 0; i < 26; i++) {
    const rx = 10 + i * 9, ry = 14 + i * 10.5; c.beginPath();
    for (let a = 0; a <= Math.PI * 2 + .01; a += .03) {
      const w = Math.sin(a * 3 + i * .4) * 2.5 + Math.sin(a * 7 - i) * 1.2;
      const x = cx + Math.cos(a) * (rx + w), y = cy + 20 + Math.sin(a) * (ry + w);
      a ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  }
  c.restore();
  c.fillStyle = L.accent; c.textAlign = 'center';
  font(c, 58, FONTS.sans, 600); spaced(c, 'IDENTITY', 316, 176, 14);
  font(c, 19, FONTS.display, 400, 'italic'); c.fillStyle = L.accent;
  wrap(c, 'Contemporary Identity Politics and the Struggle for Recognition', 400).forEach((l, i) => c.fillText(l, 316, 700 + i * 26));
  font(c, 24, FONTS.sans, 600); c.fillStyle = L.ink; spaced(c, 'FRANCIS FUKUYAMA', 316, 820, 6);
};

D.generic = (c, b, L) => {
  cloth(c, 600, 900, L.cloth, b.id);
  c.fillStyle = L.ink; c.textAlign = 'center';
  font(c, 54, FONTS.display, 600); wrap(c, b.title, 460).forEach((l, i) => c.fillText(l, 316, 260 + i * 62));
  font(c, 24, FONTS.sans, 600); spaced(c, b.author.toUpperCase(), 316, 800, 5);
};

/* ------------------------------------------------------------ the jacket */
const cache = new Map();
function key(kind, b, w, h) { return kind + '|' + b.id + '|' + w + 'x' + h; }

export function drawCover(b, pxW = 600, pxH = 900) {
  const k = key('cover', b, pxW, pxH); if (cache.has(k)) return cache.get(k);
  const cv = document.createElement('canvas'); cv.width = pxW; cv.height = pxH;
  const c = cv.getContext('2d'); c.scale(pxW / 600, pxH / 900); c.textBaseline = 'alphabetic';
  (D[b.look.design] || D.generic)(c, b, b.look);
  c.setTransform(1, 0, 0, 1, 0, 0); c.scale(pxW / 600, pxH / 900);
  if (b.kind !== 'essay') hinge(c, 600, 900, b.look.cloth.startsWith('#') ? b.look.cloth : '#888888');
  cache.set(k, cv); return cv;
}

/* -------------------------------------------------------------- the spine */
const SPINE = {
  almanack: { f: FONTS.sans, w: 600, caps: true, tr: .16, mark: 'halfsun' },
  pursuit: { f: FONTS.classic, w: 700, caps: true, tr: .1, bands: 'gilt', mark: 'ring' },
  goggins: { f: FONTS.cond, w: 700, caps: true, tr: .04, mark: 'bar' },
  infinity: { f: FONTS.sans, w: 600, caps: true, tr: .14, mark: 'inf' },
  fiveTypes: { f: FONTS.display, w: 600, caps: false, tr: 0, mark: 'bars' },
  lovingGrace: { f: FONTS.display, w: 300, caps: false, tr: 0, mark: 'dot' },
  adolescence: { f: FONTS.display, w: 300, caps: false, tr: 0, mark: 'dot' },
  permabear: { f: FONTS.cond, w: 700, caps: true, tr: .03, mark: 'bar' },
  inference: { f: FONTS.sans, w: 700, caps: true, tr: .06, mark: 'grid' },
  republic: { f: FONTS.classic, w: 600, caps: false, tr: .02, mark: 'ring' },
  kahneman: { f: FONTS.classic, w: 600, caps: true, tr: .12, mark: 'bar' },
  stick: { f: FONTS.classic, w: 600, caps: false, style: 'italic', tr: 0, mark: 'star' },
  tiny: { f: FONTS.display, w: 800, caps: false, tr: 0, mark: 'dots' },
  deepWork: { f: FONTS.cond, w: 700, caps: true, tr: .05, mark: 'dot' },
  stoic: { f: FONTS.classic, w: 700, caps: true, tr: .1, bands: 'gilt', mark: 'diamond' },
  ego: { f: FONTS.cond, w: 700, caps: true, tr: .05, mark: 'bar' },
  trust: { f: FONTS.classic, w: 600, caps: true, tr: .18, bands: 'gilt', mark: 'ring' },
  endOfHistory: { f: FONTS.classic, w: 600, caps: true, tr: .1, bands: 'rule', mark: 'halfsun' },
  identity: { f: FONTS.sans, w: 600, caps: true, tr: .18, mark: 'dot' },
};

export function drawSpine(b, pxW = 120, pxH = 1100) {
  const k = key('spine', b, pxW, pxH); if (cache.has(k)) return cache.get(k);
  const L = b.look, S = SPINE[L.design] || { f: FONTS.sans, w: 600, caps: true, tr: .1, mark: 'dot' };
  const cv = document.createElement('canvas'); cv.width = pxW; cv.height = pxH;
  const c = cv.getContext('2d');
  // cloth, darker at the rounded edges of the spine
  cloth(c, pxW, pxH, L.cloth, b.id + 's', { weave: .05, grain: .07, vignette: 0 });
  const e = c.createLinearGradient(0, 0, pxW, 0);
  e.addColorStop(0, 'rgba(0,0,0,.38)'); e.addColorStop(.16, 'rgba(0,0,0,.06)'); e.addColorStop(.5, 'rgba(255,255,255,.05)'); e.addColorStop(.84, 'rgba(0,0,0,.06)'); e.addColorStop(1, 'rgba(0,0,0,.38)');
  c.fillStyle = e; c.fillRect(0, 0, pxW, pxH);
  const ink = L.spineInk || L.ink;
  // head & tail bands
  if (S.bands === 'gilt') {
    c.fillStyle = L.foil;
    [pxH * .04, pxH * .055, pxH * .925, pxH * .94].forEach(y => c.fillRect(pxW * .08, y, pxW * .84, Math.max(2, pxH * .004)));
  } else if (S.bands === 'rule') {
    c.fillStyle = L.foil; [pxH * .05, pxH * .93].forEach(y => c.fillRect(pxW * .12, y, pxW * .76, Math.max(1.5, pxH * .0025)));
  }
  // title runs head to tail, letter-tops toward the front board
  const title = S.caps ? b.spine.toUpperCase() : b.spine;
  const author = b.author.split(' ').slice(-1)[0];
  const style = S.style || 'normal';
  const x0 = pxH * .09, xEnd = pxH * .875;
  let af = Math.min(pxW * .3, 30);
  font(c, af, FONTS.sans, 600);
  const aw = spacedWidth(c, author.toUpperCase(), af * .14);
  const maxLen = Math.min(pxH * .66, xEnd - aw - pxH * .05 - x0);
  let fs = Math.min(pxW * .44, 64);
  for (; fs > 8; fs -= 1) { font(c, fs, S.f, S.w, style); if (spacedWidth(c, title, fs * S.tr) <= maxLen) break; }
  af = Math.min(af, Math.max(fs * .8, af * .8));
  c.save(); c.translate(pxW / 2, 0); c.rotate(Math.PI / 2);
  c.fillStyle = ink; c.textBaseline = 'middle';
  font(c, fs, S.f, S.w, style); spaced(c, title, x0, 0, fs * S.tr, 'left');
  font(c, af, FONTS.sans, 600); c.fillStyle = rgba(ink, .85);
  spaced(c, author.toUpperCase(), xEnd, 0, af * .14, 'right');
  c.restore();
  // the library's colophon at the tail
  const my = pxH * .965, mr = pxW * .14;
  c.fillStyle = L.foil; c.strokeStyle = L.foil; c.lineWidth = Math.max(1, pxW * .025);
  if (S.mark === 'halfsun') { c.beginPath(); c.arc(pxW / 2, my, mr, Math.PI / 2, Math.PI * 1.5); c.fill(); c.beginPath(); c.arc(pxW / 2, my, mr, -Math.PI / 2, Math.PI / 2); c.stroke(); }
  else if (S.mark === 'ring' || S.mark === 'inf') { c.beginPath(); c.arc(pxW / 2, my, mr, 0, Math.PI * 2); c.stroke(); }
  else if (S.mark === 'diamond') { c.save(); c.translate(pxW / 2, my); c.rotate(Math.PI / 4); c.fillRect(-mr * .7, -mr * .7, mr * 1.4, mr * 1.4); c.restore(); }
  else if (S.mark === 'star') star(c, pxW / 2, my, mr * 1.1, mr * .45);
  else if (S.mark === 'bar') c.fillRect(pxW * .3, my - pxH * .004, pxW * .4, pxH * .008);
  else { c.beginPath(); c.arc(pxW / 2, my, mr * .6, 0, Math.PI * 2); c.fill(); }
  cache.set(k, cv); return cv;
}

/* ------------------------------------------------------- the back board */
export function drawBack(b, pxW = 300, pxH = 450) {
  const k = key('back', b, pxW, pxH); if (cache.has(k)) return cache.get(k);
  const cv = document.createElement('canvas'); cv.width = pxW; cv.height = pxH;
  const c = cv.getContext('2d'); c.scale(pxW / 600, pxH / 900);
  cloth(c, 600, 900, b.look.cloth, b.id + 'b', { vignette: .25 });
  c.fillStyle = rgba(b.look.ink, .85); c.textAlign = 'center';
  font(c, 24, FONTS.display, 400, 'italic');
  wrap(c, b.blurb || b.sub || b.title, 420).slice(0, 6).forEach((l, i) => c.fillText(l, 300, 300 + i * 36));
  font(c, 14, FONTS.mono, 400); c.fillText('No. ' + String(b.no).padStart(2, '0') + ' · the reading room', 300, 800);
  cache.set(k, cv); return cv;
}

/* ------------------------------------------- marbled endpaper (inside) */
// smooth 2-D value noise and a few octaves of it, for the marbling
function valueNoise(seed) {
  const r = rng(seed), P = new Float32Array(1024); for (let i = 0; i < 1024; i++) P[i] = r();
  const h = (x, y) => P[((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) & 1023];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const smoothstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function drawEndpaper(b, pxW = 256, pxH = 384) {
  const k = key('end', b, pxW, pxH); if (cache.has(k)) return cache.get(k);
  const cv = document.createElement('canvas'); cv.width = pxW; cv.height = pxH;
  const c = cv.getContext('2d'); const img = c.createImageData(pxW, pxH);
  // A combed marble: fine stripes dragged through a slow, swirling flow —
  // muted colours from the book's own cloth and ink on a laid cream paper.
  const L = b.look, paper = '#EFE5D1';
  const pal = [mix(paper, L.cloth, .22), mix(paper, L.accent, .36), paper, mix(paper, L.ink, .26), mix(paper, L.cloth, .48), mix(paper, L.accent, .2), mix(paper, L.cloth, .12)].map(rgb);
  const vein = rgb(mix(L.ink, L.cloth, .35)), n = pal.length;
  const r = rng(b.id + 'marble'), N = valueNoise(b.id + 'flow'), ph = r() * 6.28;
  const fbm = (x, y) => N(x, y) * .55 + N(x * 2.1 + 3.7, y * 2.1 + 1.9) * .3 + N(x * 4.3 + 7.1, y * 4.3 + 5.3) * .15;
  const BAND = 5.4;                                       // stripe width, in 256-wide reference units
  const bandPx = BAND * pxW / 256, soft = Math.min(.45, Math.max(.16, 1.4 / bandPx));
  for (let y = 0; y < pxH; y++) for (let x = 0; x < pxW; x++) {
    const X = x / pxW * 256, Y = y / pxH * 384;
    const wx = fbm(X * .011, Y * .011) * 2 - 1, wy = fbm(X * .011 + 9.2, Y * .011 + 4.1) * 2 - 1;
    // the comb: a regular sway along the stripes, bent by the flow
    const s = (X + 44 * wx + 7 * Math.sin(Y * .075 + 3.2 * wy + ph) + 2.2 * Math.sin(Y * .31 + X * .02)) / BAND;
    const fi = Math.floor(s), f = s - fi, i0 = ((fi % n) + n) % n, i1 = (i0 + 1) % n;
    const t = smoothstep(1 - soft, 1, f), A = pal[i0], B = pal[i1];
    let R = A[0] + (B[0] - A[0]) * t, G = A[1] + (B[1] - A[1]) * t, Bl = A[2] + (B[2] - A[2]) * t;
    // a hair of darker colour where some stripes meet
    if (i0 % 3 === 0) { const d = (1 - f) * bandPx, v = .38 * (1 - smoothstep(0, 1.1, d)) * smoothstep(-.2, .6, wy); R += (vein[0] - R) * v; G += (vein[1] - G) * v; Bl += (vein[2] - Bl) * v; }
    const o = (y * pxW + x) * 4, g = (r() - .5) * 6;
    img.data[o] = R + g; img.data[o + 1] = G + g; img.data[o + 2] = Bl + g; img.data[o + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  cache.set(k, cv); return cv;
}

/* ------------------------------------------------------ the title page */
export function drawTitlePage(b, pxW = 600, pxH = 900, paper = '#F1E6CF') {
  const k = key('title', b, pxW, pxH) + paper; if (cache.has(k)) return cache.get(k);
  const cv = document.createElement('canvas'); cv.width = pxW; cv.height = pxH;
  const c = cv.getContext('2d'); c.scale(pxW / 600, pxH / 900);
  c.fillStyle = paper; c.fillRect(0, 0, 600, 900);
  const r = rng(b.id + 'paper');
  for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(90,60,20,${r() * .05})`; c.fillRect(r() * 600, r() * 900, 1.2, 1.2); }
  const g = c.createLinearGradient(0, 0, 70, 0); g.addColorStop(0, 'rgba(80,50,20,.28)'); g.addColorStop(1, 'rgba(80,50,20,0)'); c.fillStyle = g; c.fillRect(0, 0, 70, 900);
  c.fillStyle = '#3B2E20'; c.textAlign = 'center';
  font(c, 13, FONTS.sans, 600); spaced(c, 'THE READING ROOM · NO. ' + String(b.no).padStart(2, '0'), 300, 210, 4);
  font(c, 44, FONTS.classic, 600); wrap(c, b.title, 440).forEach((l, i) => c.fillText(l, 300, 330 + i * 50));
  font(c, 22, FONTS.classic, 500, 'italic'); c.fillStyle = '#6B5640'; if (b.sub) wrap(c, b.sub, 420).forEach((l, i) => c.fillText(l, 300, 470 + i * 28));
  c.strokeStyle = '#8A6A44'; c.lineWidth = 1; c.beginPath(); c.moveTo(250, 560); c.lineTo(350, 560); c.stroke();
  font(c, 22, FONTS.classic, 700); c.fillStyle = '#3B2E20'; spaced(c, b.author.toUpperCase(), 300, 610, 4);
  return cache.set(k, cv), cv;
}

/* --------------------------------------------- the page block, edge on */
export function drawPageEdge(pxW = 256, pxH = 64, tone = '#EFE6D2') {
  const k = 'edge|' + pxW + 'x' + pxH + tone; if (cache.has(k)) return cache.get(k);
  const cv = document.createElement('canvas'); cv.width = pxW; cv.height = pxH;
  const c = cv.getContext('2d'); c.fillStyle = tone; c.fillRect(0, 0, pxW, pxH);
  const r = rng('edge' + tone);
  for (let x = 0; x < pxW; x += 1) { c.fillStyle = `rgba(70,50,25,${.04 + r() * .12})`; c.fillRect(x, 0, .6, pxH); }
  const g = c.createLinearGradient(0, 0, pxW, 0);
  g.addColorStop(0, 'rgba(60,40,20,.25)'); g.addColorStop(.1, 'rgba(0,0,0,0)'); g.addColorStop(.9, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,40,20,.25)');
  c.fillStyle = g; c.fillRect(0, 0, pxW, pxH);
  cache.set(k, cv); return cv;
}

/* -------------------------------------------------- URLs for the DOM */
const urls = new Map();
export async function coverURL(b, pxW = 600, pxH = 900) {
  if (b.cover) return b.cover;
  const k = b.id + pxW; if (urls.has(k)) return urls.get(k);
  const p = ensureFonts().then(() => new Promise(res => drawCover(b, pxW, pxH).toBlob(bl => res(URL.createObjectURL(bl)), 'image/jpeg', .9)));
  urls.set(k, p); return p;
}
