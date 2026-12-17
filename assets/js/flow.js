/* ==========================================================================
   flow.js — Cover Flow.

   The album-art browser, with books instead of records: each cover is a
   shallow box, so the volumes angled away on the left show their spines and
   the ones on the right show their page edges. The centre book casts its
   colour into the room. Scroll, swipe, drag, ← →, or click.
   ========================================================================== */
import { coverURL, drawSpine, drawPageEdge } from './covers.js';
import { progressLabel, STATUS_LABEL, SHELVES } from './data.js';
import { flyOpen, flyClose } from './opener.js';

export function createFlow(root, ctx) {
  const books = ctx.books;
  let pos = Math.max(0, books.findIndex(b => b.content)), target = pos, raf = 0, shown = false;
  const shelfLabel = Object.fromEntries(SHELVES.map(s => [s.id, s.label]));

  root.innerHTML = `
    <div class="cf-sky" aria-hidden="true"></div>
    <div class="cf-floor" aria-hidden="true"></div>
    <div class="cf-ring" id="cfRing" role="listbox" aria-label="Books" tabindex="0"></div>
    <div class="cf-caption" aria-live="polite">
      <p class="cf-shelf" id="cfShelf"></p>
      <h2 class="cf-title" id="cfTitle"></h2>
      <p class="cf-author" id="cfAuthor"></p>
      <p class="cf-meta" id="cfMeta"></p>
    </div>
    <div class="cf-scrub"><input type="range" id="cfScrub" min="0" max="${books.length - 1}" step="1" value="${pos}" aria-label="Scroll through the books"></div>`;
  const ring = root.querySelector('#cfRing');
  const items = books.map((b, i) => {
    const el = document.createElement('div');
    el.className = 'cf-item'; el.setAttribute('role', 'option'); el.dataset.i = i;
    el.setAttribute('aria-label', `${b.title}, ${b.author}`);
    el.innerHTML = `<div class="cf-book"><img class="cf-front" alt="" draggable="false"><i class="cf-spine"></i><i class="cf-edge"></i><img class="cf-refl" alt="" aria-hidden="true" draggable="false"></div>`;
    ring.appendChild(el);
    return el;
  });

  // jackets, spines, page edges
  const glow = new Array(books.length).fill('40,30,20');
  books.forEach(async (b, i) => {
    const url = await coverURL(b, 480, 720);
    const front = items[i].querySelector('.cf-front'), refl = items[i].querySelector('.cf-refl');
    front.src = url; refl.src = url;
    const sp = drawSpine(b, Math.max(24, Math.round(720 * b.size.t / b.size.h)), 720);
    items[i].querySelector('.cf-spine').style.backgroundImage = `url(${sp.toDataURL('image/jpeg', .85)})`;
    front.addEventListener('load', () => { glow[i] = avgColour(front); if (i === Math.round(pos)) caption(); }, { once: true });
  });
  const edgeURL = drawPageEdge(128, 32).toDataURL();
  items.forEach(el => el.querySelector('.cf-edge').style.backgroundImage = `url(${edgeURL})`);

  function avgColour(img) {
    try {
      const c = document.createElement('canvas'); c.width = 6; c.height = 9; const g = c.getContext('2d');
      g.drawImage(img, 0, 0, 6, 9); const d = g.getImageData(0, 0, 6, 9).data; let r = 0, gg = 0, bb = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; bb += d[i + 2]; }
      const n = d.length / 4; return `${r / n | 0},${gg / n | 0},${bb / n | 0}`;
    } catch (e) { return '40,30,20'; }
  }

  /* --------------------------------------------------------- layout */
  let W = 0, H = 0, cw = 0, ch = 0;
  function measure() {
    W = root.clientWidth; H = root.clientHeight;
    ch = Math.min(H * (W < 760 ? .44 : .5), 470, W * .62 * 1.5); cw = ch * 2 / 3;
    root.style.setProperty('--cf-w', cw + 'px'); root.style.setProperty('--cf-h', ch + 'px');
    books.forEach((b, i) => items[i].style.setProperty('--t', Math.max(8, cw * b.size.t / b.size.d) + 'px'));
  }
  function layout() {
    const gapC = cw * .78, gapS = cw * .22, depth = cw * .9;
    items.forEach((el, i) => {
      const o = i - pos, s = Math.max(-1, Math.min(1, o));
      const x = s * gapC + (o - s) * gapS;
      const rot = -s * 68, z = -Math.abs(s) * depth - Math.max(0, Math.abs(o) - 1) * 4;
      el.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${rot}deg)`;
      el.style.zIndex = String(1000 - Math.round(Math.abs(o) * 10));
      el.style.opacity = Math.abs(o) > 9 ? '0' : '1';
      el.classList.toggle('is-centre', Math.abs(o) < .5);
    });
  }
  function caption() {
    const i = Math.round(pos), b = books[i];
    root.querySelector('#cfShelf').textContent = (shelfLabel[b.shelf] || '') + (b.kind === 'essay' ? ' · essay' : '');
    root.querySelector('#cfTitle').textContent = b.title;
    root.querySelector('#cfAuthor').textContent = b.author + (b.credit ? ' ' + b.credit : '');
    root.querySelector('#cfMeta').innerHTML = `<span class="cf-pg"><i style="--p:${(b.progress || 0) * 100}%"></i></span>${progressLabel(b)}${b.status === 'new' ? ' · <b class="badge">new</b>' : b.status === 'paused' ? ' · ' + STATUS_LABEL.paused.toLowerCase() : ''}${b.content ? ' · <b class="badge badge-ix">indexed</b>' : ''}`;
    root.style.setProperty('--cf-glow', glow[i]);
    root.querySelector('#cfScrub').value = i;
    items.forEach((el, k) => el.setAttribute('aria-selected', String(k === i)));
  }

  /* ------------------------------------------------------- motion */
  let lastCap = -1;
  function tick() {
    const d = target - pos;
    const still = ctx.prefs().motion === 'still';
    pos = Math.abs(d) < .001 || still ? target : pos + d * .16;
    layout();
    const r = Math.round(pos); if (r !== lastCap) { lastCap = r; caption(); }
    raf = pos !== target ? requestAnimationFrame(tick) : 0;
  }
  function go(t) { target = Math.max(0, Math.min(books.length - 1, t)); if (!raf) raf = requestAnimationFrame(tick); }

  let wheelAcc = 0, wheelT = 0;
  root.addEventListener('wheel', e => {
    if (document.documentElement.classList.contains('book-open')) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    wheelAcc += d; clearTimeout(wheelT);
    const step = e.deltaMode === 1 ? 3 : 90;
    while (Math.abs(wheelAcc) >= step) { go(Math.round(target) + Math.sign(wheelAcc)); wheelAcc -= Math.sign(wheelAcc) * step; }
    wheelT = setTimeout(() => wheelAcc = 0, 180);
  }, { passive: false });

  let drag = null;
  ring.addEventListener('pointerdown', e => { drag = { x: e.clientX, p: target, moved: false }; ring.setPointerCapture(e.pointerId); });
  ring.addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (drag.moved) { target = Math.max(0, Math.min(books.length - 1, drag.p - dx / (cw * .32))); if (!raf) raf = requestAnimationFrame(tick); }
  });
  ring.addEventListener('pointerup', e => {
    if (!drag) return; const moved = drag.moved; drag = null;
    if (moved) { go(Math.round(target)); return; }
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cf-item'); if (!el) return;
    const i = +el.dataset.i;
    if (i === Math.round(pos)) ctx.open(books[i].id, 'flow'); else go(i);
  });
  ring.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { go(Math.round(target) + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(Math.round(target) - 1); e.preventDefault(); }
    if (e.key === 'Enter' || e.key === ' ') { ctx.open(books[Math.round(pos)].id, 'flow'); e.preventDefault(); }
  });
  document.addEventListener('keydown', e => {
    if (!shown || document.documentElement.classList.contains('book-open') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (e.key === 'ArrowRight') go(Math.round(target) + 1);
    if (e.key === 'ArrowLeft') go(Math.round(target) - 1);
    if (e.key === 'Enter' && document.activeElement === document.body) ctx.open(books[Math.round(pos)].id, 'flow');
  });
  root.querySelector('#cfScrub').addEventListener('input', e => go(+e.target.value));
  addEventListener('resize', () => { measure(); layout(); });
  measure(); layout(); caption();

  let flying = null;
  return {
    show() { shown = true; measure(); layout(); },
    hide() { shown = false; },
    async open(id) {
      const i = books.findIndex(b => b.id === id);
      if (Math.round(target) !== i) { go(i); await new Promise(r => setTimeout(r, ctx.prefs().motion === 'still' ? 0 : 520)); }
      const el = items[i], front = el.querySelector('.cf-front');
      const r = front.getBoundingClientRect();
      flying = { el, fly: null };
      const fly = flyOpen(books[i], r, { motion: ctx.prefs().motion });
      el.style.visibility = 'hidden';
      flying.fly = fly;
      return fly.done;
    },
    async close(id) {
      if (!flying) return;
      const i = books.findIndex(b => b.id === id);
      const r = items[i].querySelector('.cf-front').getBoundingClientRect();
      await flyClose(flying.fly, r, { motion: ctx.prefs().motion });
      flying.el.style.visibility = ''; flying = null;
    },
  };
}
