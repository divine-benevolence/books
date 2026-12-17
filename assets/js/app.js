/* ==========================================================================
   app.js — the reading room's conductor.

   Owns the preferences (the palette button), the three ways of seeing the
   library (Room · Cover Flow · Catalogue), the URL, and the hand-off when a
   book is opened: whichever view holds the book animates it open and returns
   the on-screen rectangle of its first page; the reader takes over from that
   rectangle and, as you scroll, grows it into a full web page.
   ========================================================================== */
import { BOOKS, byId, progressLabel } from './data.js';
import { ensureFonts } from './covers.js';
import { createFlow } from './flow.js';
import { createCatalogue } from './catalogue.js';
import { createReader } from './reader.js';
import { createSearch } from './search.js';

const html = document.documentElement;
const $ = s => document.querySelector(s);

/* ---------------------------------------------------------- preferences */
export const DEFAULTS = {
  view: 'room', light: 'sun', side: 'left', hour: 'golden', dust: 'on', wood: 'walnut', wall: 'plaster', floor: 'herringbone',
  objects: 'many', paper: 'sepia', backdrop: 'prism', size: 'm', prose: 'serif', quality: 'cinematic', motion: 'full',
};
const prefs = {};
for (const k in DEFAULTS) prefs[k] = html.getAttribute('data-' + k) || DEFAULTS[k];
const listeners = new Set();
export function onPrefs(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function getPrefs() { return { ...prefs }; }
function savePrefs() {
  const out = {}; for (const k in prefs) if (prefs[k] !== DEFAULTS[k]) out[k] = prefs[k];
  try { localStorage.setItem('bk-prefs', JSON.stringify(out)); } catch (e) {}
}
export function setPref(k, v) {
  if (prefs[k] === v) return;
  prefs[k] = v; html.setAttribute('data-' + k, v); savePrefs(); syncPrefsUI();
  listeners.forEach(fn => fn(k, v, getPrefs()));
}
function syncPrefsUI() {
  document.querySelectorAll('[data-pref]').forEach(g => {
    const k = g.dataset.pref;
    g.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === prefs[k])));
  });
  document.querySelectorAll('.views [data-view]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.view === prefs.view)));
}

/* the paint-palette panel */
const prefsBtn = $('#prefsOpen'), prefsPanel = $('#prefs');
function togglePrefs(open) {
  const show = open ?? prefsPanel.hidden;
  prefsPanel.hidden = !show; prefsBtn.setAttribute('aria-expanded', String(show));
}
prefsBtn.addEventListener('click', e => { e.stopPropagation(); togglePrefs(); });
document.addEventListener('pointerdown', e => { if (!prefsPanel.hidden && !prefsPanel.contains(e.target) && !prefsBtn.contains(e.target)) togglePrefs(false); });
prefsPanel.addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); const g = e.target.closest('[data-pref]');
  if (b && g) setPref(g.dataset.pref, b.dataset.v);
});
$('#pfDefaults').addEventListener('click', () => { for (const k in DEFAULTS) if (k !== 'view') setPref(k, DEFAULTS[k]); });
$('#lightCycle').addEventListener('click', () => { const o = ['sun', 'lamp', 'candle']; setPref('light', o[(o.indexOf(prefs.light) + 1) % 3]); });
syncPrefsUI();

/* -------------------------------------------------------------- the views */
const views = {};
const ctx = { open: (id, from) => openBook(id, { from }), prefs: getPrefs, onPrefs, books: BOOKS };
views.flow = createFlow($('#flow'), ctx);
views.catalogue = createCatalogue($('#catalogue'), ctx);
let roomPromise = null;
function room() {
  if (!roomPromise) roomPromise = import('./room.js').then(m => {
    const r = m.createRoom($('#room'), ctx);
    r.ready.catch(err => { console.error(err); if (views.room === r) { views.room = null; roomFailed(); } });
    return (views.room = r);
  }).catch(err => {
    console.error(err);
    roomFailed();
    return null;
  });
  return roomPromise;
}
function roomFailed() {
  // no WebGL: fall back to Cover Flow, quietly
  $('.views [data-view="room"]').disabled = true;
  $('.views [data-view="room"]').title = 'The room needs WebGL, which this browser has turned off';
  if (prefs.view === 'room') setPref('view', 'flow');
}

const HINTS = {
  room: 'drag to look along the wall · scroll to step closer · click a book to open it',
  flow: 'scroll, swipe or ← → to browse · click the centre cover to open it',
  catalogue: 'filter by status or shelf · click a cover to open it',
};
async function showView(v, first = false) {
  for (const k of ['room', 'flow', 'catalogue']) {
    const el = $('#' + k); const on = k === v;
    if (on) el.hidden = false;
    el.classList.toggle('is-on', on);
  }
  setTimeout(() => { for (const k of ['room', 'flow', 'catalogue']) if (k !== prefs.view) $('#' + k).hidden = true; }, first ? 0 : 450);
  $('#footHint').textContent = HINTS[v];
  if (v === 'room') { const r = await room(); r?.show(); } else views.room?.hide();
  views[v]?.show?.();
  for (const k of ['flow', 'catalogue']) if (k !== v) views[k]?.hide?.();
}
document.querySelector('.views').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b && !b.disabled) setPref('view', b.dataset.view); });
onPrefs((k, v) => { if (k === 'view') showView(v); });

const read = BOOKS.filter(b => b.progress > 0).length, indexed = BOOKS.filter(b => b.content).length;
$('#footCount').innerHTML = `<b>${BOOKS.length}</b> books on the wall · <b>${read}</b> opened · <b>${indexed}</b> indexed`;

/* ---------------------------------------------------- opening a book */
const reader = createReader({ onClose: () => closeBook(), prefs: getPrefs, onPrefs, setPref });
const contentCache = new Map();
export function loadContent(id) {
  const b = byId[id]; if (!b?.content) return Promise.resolve(null);
  if (!contentCache.has(id)) contentCache.set(id, import(`../../books/${id}.js`).then(m => m.default).catch(e => { console.error(e); return null; }));
  return contentCache.get(id);
}
let current = null; // { id, from }
let busy = false;

async function openBook(id, { from = prefs.view, tab = 'index', anchor = null, instant = false } = {}) {
  const b = byId[id]; if (!b || busy) return;
  if (current?.id === id) { reader.go(tab, anchor); return; }
  busy = true;
  const contentP = loadContent(id);
  let rect = null;
  try {
    if (!instant) {
      if (from === 'room' && views.room) rect = await views.room.open(id);
      else if (views[from]) rect = await views[from].open(id);
    }
  } catch (e) { console.error(e); }
  current = { id, from };
  const content = await contentP;
  const hash = `#/b/${id}${tab !== 'index' ? '/' + tab : ''}${anchor ? '/' + anchor : ''}`;
  if (location.hash !== hash) history.pushState({ book: id }, '', hash);
  document.title = `${b.title} — Library`;
  html.classList.add('book-open');
  await reader.open(b, content, rect, { tab, anchor, instant: instant || !rect });
  busy = false;
}

async function closeBook(fromHistory = false) {
  if (!current || busy) return;
  busy = true;
  const { id, from } = current;
  await reader.close();
  html.classList.remove('book-open');
  try { if (from === 'room' && views.room) await views.room.close(id); else await views[from]?.close?.(id); } catch (e) { console.error(e); }
  current = null; busy = false;
  document.title = 'Library — The Reading Room';
  if (!fromHistory && location.hash.startsWith('#/b/')) history.pushState({}, '', location.pathname + location.search);
}

function route(initial = false) {
  const m = location.hash.match(/^#\/b\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?/);
  if (m && byId[m[1]]) {
    const [, id, tab = 'index', anchor = null] = m;
    if (current?.id === id) reader.go(tab, anchor, true);
    else openBook(id, { tab, anchor, instant: initial, from: prefs.view });
  } else if (current) closeBook(true);
}
window.addEventListener('popstate', () => route());
reader.onNavigate = (tab, anchor) => {
  if (!current) return;
  const hash = `#/b/${current.id}${tab !== 'index' ? '/' + tab : ''}${anchor ? '/' + anchor : ''}`;
  if (location.hash !== hash) history.replaceState({ book: current.id }, '', hash);
};

/* ---------------------------------------------------------------- search */
const search = createSearch({ books: BOOKS, loadContent, open: (id, tab, anchor) => openBook(id, { tab, anchor, from: prefs.view }) });
$('#searchOpen').addEventListener('click', () => search.open());

/* ------------------------------------------------------------- keyboard */
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); search.open(); return; }
  if (e.key === 'Escape') {
    if (!$('#search').hidden) return search.close();
    if (!$('#press').hidden) return reader.closePress();
    if (!prefsPanel.hidden) return togglePrefs(false);
    if (current) return closeBook();
  }
  if (typing || current || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === '1') setPref('view', 'room');
  if (e.key === '2') setPref('view', 'flow');
  if (e.key === '3') setPref('view', 'catalogue');
  if (e.key.toLowerCase() === 'l') $('#lightCycle').click();
});

/* a handle for the console and for tests */
window.__books = { views, openBook, closeBook, setPref };

/* ------------------------------------------------------------------ boot */
const veil = $('#veil');
function lift() { veil.classList.add('is-gone'); setTimeout(() => veil.remove(), 1200); }
(async () => {
  await ensureFonts();
  await showView(prefs.view, true);
  if (prefs.view === 'room') {
    const r = await room();
    if (r) { try { await r.ready; } catch (e) { console.error(e); views.room = null; roomFailed(); await showView('flow', true); } }
  }
  lift();
  route(true);
})();

// screen-reader & keyboard list of the wall
$('#roomList').innerHTML = BOOKS.map(b => `<li><button type="button" data-id="${b.id}">${b.title} — ${b.author} (${progressLabel(b)})</button></li>`).join('');
$('#roomList').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) openBook(b.dataset.id, { from: prefs.view }); });
