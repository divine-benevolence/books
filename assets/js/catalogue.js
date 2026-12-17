/* ==========================================================================
   catalogue.js — the card catalogue: every book, by shelf, with its state.
   ========================================================================== */
import { coverURL } from './covers.js';
import { SHELVES, STATUS_LABEL, progressLabel, pct } from './data.js';
import { flyOpen, flyClose } from './opener.js';

const FILTERS = [
  ['all', 'All'], ['reading', 'Reading'], ['new', 'New'], ['paused', 'Set aside'], ['indexed', 'Indexed'],
];
const SORTS = [['shelf', 'By shelf'], ['title', 'Title'], ['author', 'Author'], ['progress', 'Progress']];

export function createCatalogue(root, ctx) {
  let filter = 'all', sort = 'shelf', flying = null;
  root.innerHTML = `
    <div class="cat-in">
      <header class="cat-head">
        <div>
          <p class="cat-kicker">The catalogue</p>
          <h1 class="cat-title">Everything on the wall</h1>
        </div>
        <div class="cat-ctl">
          <div class="chips" role="radiogroup" aria-label="Filter">${FILTERS.map(([v, l]) => `<button role="radio" data-f="${v}" aria-checked="${v === filter}">${l}</button>`).join('')}</div>
          <label class="cat-sort"><span>Order</span><select id="catSort">${SORTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
        </div>
      </header>
      <div class="cat-body" id="catBody"></div>
    </div>`;
  const body = root.querySelector('#catBody');

  function card(b) {
    const s = b.status === 'new' ? '<b class="badge">new</b>' : '';
    return `<li class="cat-card" data-id="${b.id}">
      <button class="cat-cover" aria-label="Open ${b.title} by ${b.author}" style="--t:${Math.round(b.size.t / b.size.d * 100)}">
        <img alt="" data-cover="${b.id}" loading="lazy">${b.content ? '<span class="cat-ribbon" title="Indexed">indexed</span>' : ''}
      </button>
      <div class="cat-meta">
        <p class="cat-t">${b.title}</p>
        <p class="cat-a">${b.author}</p>
        <p class="cat-p">${s}<span class="cat-bar"><i style="width:${pct(b)}%"></i></span><span>${b.status === 'new' ? '' : progressLabel(b)}${b.status === 'paused' ? ' · ' + STATUS_LABEL.paused.toLowerCase() : ''}</span></p>
      </div></li>`;
  }
  function pass(b) {
    if (filter === 'all') return true;
    if (filter === 'indexed') return !!b.content;
    return b.status === filter;
  }
  function render() {
    let list = ctx.books.filter(pass);
    const by = { title: (a, b) => a.title.localeCompare(b.title), author: (a, b) => a.author.split(' ').pop().localeCompare(b.author.split(' ').pop()), progress: (a, b) => b.progress - a.progress };
    if (sort === 'shelf') {
      body.innerHTML = SHELVES.map(s => {
        const items = list.filter(b => b.shelf === s.id); if (!items.length) return '';
        return `<section class="cat-shelf"><header><h2>${s.label}</h2><p>${s.note}</p><span>${items.length}</span></header><ul class="cat-grid">${items.map(card).join('')}</ul></section>`;
      }).join('') || '<p class="cat-empty">Nothing here yet.</p>';
    } else {
      list = [...list].sort(by[sort]);
      body.innerHTML = `<section class="cat-shelf"><ul class="cat-grid">${list.map(card).join('')}</ul></section>`;
    }
    body.querySelectorAll('img[data-cover]').forEach(async img => {
      const b = ctx.books.find(x => x.id === img.dataset.cover);
      img.src = await coverURL(b, 480, 720);
    });
  }
  root.querySelector('.chips').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    filter = b.dataset.f; root.querySelectorAll('.chips [data-f]').forEach(x => x.setAttribute('aria-checked', String(x === b))); render();
  });
  root.querySelector('#catSort').addEventListener('change', e => { sort = e.target.value; render(); });
  body.addEventListener('click', e => { const c = e.target.closest('.cat-card'); if (c) ctx.open(c.dataset.id, 'catalogue'); });
  render();

  return {
    show() {}, hide() {},
    async open(id) {
      const card = body.querySelector(`.cat-card[data-id="${id}"] .cat-cover`);
      const r = card ? card.getBoundingClientRect() : { left: innerWidth / 2 - 60, top: innerHeight / 2 - 90, width: 120, height: 180 };
      const b = ctx.books.find(x => x.id === id);
      const fly = flyOpen(b, r, { motion: ctx.prefs().motion });
      if (card) card.style.visibility = 'hidden';
      flying = { fly, card };
      return fly.done;
    },
    async close() {
      if (!flying) return;
      const r = flying.card?.getBoundingClientRect();
      await flyClose(flying.fly, r, { motion: ctx.prefs().motion });
      if (flying.card) flying.card.style.visibility = '';
      flying = null;
    },
  };
}
