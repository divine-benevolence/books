/* ==========================================================================
   reader.js — the open book.

   It starts as the first page of a book held open in front of the shelves:
   a clip rectangle exactly over the page that the room / Cover Flow /
   catalogue left on screen. Scrolling grows that rectangle until it is the
   whole window, and the book has become a web page.

   Three tabs:  I · Index        (sepia paper)    — contents, status, ideas A–Z
                II · From the Author (painted wash) — gist, key ideas, emphasis
                III · My Take     (painted wash)  — what I made of it

   Anything with a pin can go to the print tray; the index and the tray both
   print on a single A4 sheet (or as many as the tray needs).
   ========================================================================== */
import { readingRect } from './opener.js';
import { progressLabel, STATUS_LABEL, pct } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = t => t * t * (3 - 2 * t);
const ST = { read: ['Read closely'], skimmed: ['Skimmed'], unread: ['Not read'], skipped: ['Skipped'] };
// status marks are drawn in CSS (a filled, half-filled or empty ring) so no font has to carry ◐
const dot = s => `<i class="dot dot-${ST[s] ? s : 'unread'}" aria-hidden="true"></i>`;
const TABS = [['index', 'I', 'Index'], ['author', 'II', 'From the Author'], ['take', 'III', 'My Take']];

export function createReader({ onClose, prefs, onPrefs }) {
  const bg = $('#readerBg'), rd = $('#reader'), press = $('#press'), printRoot = $('#printRoot');
  const scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.hidden = true; document.body.insertBefore(scrim, bg);
  let book = null, content = null, rect = null, tab = 'index', p = 0, closing = false, raf = 0, pins = new Set();
  const api = { onNavigate: null };

  /* ------------------------------------------------------------ geometry */
  const runway = () => Math.round(innerHeight * .72);
  function apply() {
    const vw = innerWidth, vh = innerHeight, R = rect || readingRect();
    const e = smooth(p), k = 1 - e;
    const t = R.top * k, l = R.left * k, r = (vw - R.left - R.width) * k, b = (vh - R.top - R.height) * k;
    // once the page fills the window, drop the clip altogether: a clipped
    // scroller is a backdrop root and would stop the bar's frosted blur
    const clip = p >= .999 ? 'none' : `inset(${t}px ${r}px ${b}px ${l}px round ${3 * k}px)`;
    bg.style.clipPath = clip; rd.style.clipPath = clip;
    bg.style.setProperty('--gl', l + 'px'); bg.style.setProperty('--gt', t + 'px'); bg.style.setProperty('--gb', b + 'px');
    bg.style.setProperty('--k', k.toFixed(3)); rd.style.setProperty('--k', k.toFixed(3));
    // keep the title page centred on the page while it is small
    const tp = $('.r-tp', rd);
    if (tp) {
      const nat = tp.__nat || (tp.__nat = { w: tp.offsetWidth, h: tp.offsetHeight });
      const s0 = Math.min(1, (R.width * .86) / nat.w, (R.height * .9) / nat.h);
      const s = s0 + (1 - s0) * e;
      const dx = (R.left + R.width / 2 - vw / 2) * k, dy = (R.top + R.height / 2 - vh / 2) * k;
      tp.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;
    }
    document.documentElement.classList.toggle('reader-full', p >= .999);
    rd.classList.toggle('is-full', p >= .999);
  }
  function onScroll() {
    if (closing) return;
    p = clamp(rd.scrollTop / runway());
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; apply(); });
    const body = $('.r-body', rd);
    if (body) rd.classList.toggle('is-in-body', rd.scrollTop > body.offsetTop - 80);
  }
  rd.addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { if (book) { const tp = $('.r-tp', rd); if (tp) tp.__nat = null; apply(); } });

  /* ------------------------------------------------------------- open */
  api.open = async (b, c, r, { tab: t = 'index', anchor = null, instant = false } = {}) => {
    book = b; content = c; rect = r || readingRect(); tab = t; closing = false;
    pins = loadPins(b.id);
    rd.innerHTML = render(b, c); window.GuideFoot?.mount(rd);
    rd.scrollTop = 0; p = 0;
    bg.hidden = false; rd.hidden = false; scrim.hidden = false;
    setBackdrop(t);
    scrimHole(r && r.hole);
    requestAnimationFrame(() => { scrim.classList.add('is-on'); });
    apply();
    wire();
    if (instant) {
      bg.style.opacity = 1; rd.style.opacity = 1;
      if (t !== 'index' || anchor) { rd.scrollTop = runway(); onScroll(); api.go(t, anchor, true, true); }
      else { rd.scrollTop = runway(); onScroll(); }
      return;
    }
    const m = prefs().motion, d = m === 'still' ? 1 : 420;
    await Promise.all([
      bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d, fill: 'forwards' }).finished,
      rd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d * 1.3, fill: 'forwards' }).finished,
    ]);
    bg.style.opacity = 1; rd.style.opacity = 1;
    bg.getAnimations().forEach(a => a.cancel()); rd.getAnimations().forEach(a => a.cancel());
    if (t !== 'index' || anchor) api.go(t, anchor, true);
    rd.focus({ preventScroll: true });
  };

  api.close = async () => {
    if (!book) return;
    closing = true;
    const m = prefs().motion, d = m === 'still' ? 1 : 1;
    await rd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: m === 'still' ? 1 : 220, fill: 'forwards' }).finished;
    const from = p;
    await new Promise(res => {
      const t0 = performance.now(), D = m === 'still' ? 1 : 520 * Math.max(.4, from);
      const step = now => { const t = clamp((now - t0) / D); p = from * (1 - smooth(t)); apply(); t < 1 ? requestAnimationFrame(step) : res(); };
      requestAnimationFrame(step);
    });
    scrim.classList.remove('is-on');
    await bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: m === 'still' ? 1 : 260 * d, fill: 'forwards' }).finished;
    bg.hidden = true; rd.hidden = true; rd.innerHTML = ''; scrim.hidden = true;
    bg.getAnimations().forEach(a => a.cancel()); rd.getAnimations().forEach(a => a.cancel());
    bg.style.opacity = 0; rd.style.opacity = 0;
    document.documentElement.classList.remove('reader-full');
    book = null; content = null; closing = false;
  };

  function scrimHole(h) {
    scrim.classList.toggle('has-hole', !!h);
    if (h) { scrim.style.setProperty('--hx', (h.left + h.width / 2) + 'px'); scrim.style.setProperty('--hy', (h.top + h.height / 2) + 'px'); scrim.style.setProperty('--hw', (h.width * .62) + 'px'); scrim.style.setProperty('--hh', (h.height * .62) + 'px'); }
  }

  /* ------------------------------------------------------------ tabs */
  function setBackdrop(t) { bg.dataset.tab = t; rd.dataset.tab = t; }
  api.go = (t = 'index', anchor = null, fromRoute = false, instant = false) => {
    if (!book) return;
    tab = t; setBackdrop(t);
    rd.querySelectorAll('[data-go]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.go === t)));
    rd.querySelectorAll('.r-panel').forEach(s => s.hidden = s.dataset.tab !== t);
    const body = $('.r-body', rd);
    const target = anchor ? rd.querySelector('#' + CSS.escape(anchor)) : null;
    const navH = $('.r-nav', rd)?.offsetHeight || 58;
    const y = target ? target.getBoundingClientRect().top + rd.scrollTop - navH - 28 : body.offsetTop - navH + 14;
    const smoothScroll = !instant && prefs().motion !== 'still';
    rd.scrollTo({ top: Math.max(runway(), y), behavior: smoothScroll ? 'smooth' : 'auto' });
    if (target) { target.classList.remove('is-flash'); void target.offsetWidth; target.classList.add('is-flash'); }
    api.onNavigate?.(t, anchor);
  };

  /* ---------------------------------------------------------- render */
  function render(b, c) {
    const stopped = c?.index?.stopped;
    return `
    <div class="r-cover">
      <div class="r-title">
        <div class="r-tp">
          <p class="tp-kicker">The reading room · No. ${String(b.no).padStart(2, '0')}</p>
          <h1 class="tp-title">${esc(b.title)}</h1>
          ${b.sub ? `<p class="tp-sub">${esc(b.sub)}</p>` : ''}
          <svg class="tp-orn" viewBox="0 0 120 18" aria-hidden="true"><path d="M2 9h44M74 9h44"/><path d="M60 2c-5 0-8 3.5-8 7s3 7 8 7 8-3.5 8-7-3-7-8-7zM52 9c-3 0-4-2-6-2M68 9c3 0 4 2 6 2"/></svg>
          <p class="tp-author">${esc(b.author)}${b.credit ? `<span>${esc(b.credit)}</span>` : ''}</p>
          <p class="tp-state"><span class="tp-pg"><i style="width:${pct(b)}%"></i></span>${progressLabel(b)}${stopped ? ` · ${esc(stopped.short)}` : b.status === 'new' ? ' · on the to-read shelf' : ''}</p>
          <nav class="tp-tabs" aria-label="Sections of this book">${TABS.map(([k, n, l]) => `<button data-go="${k}" aria-selected="${k === tab}"><b>${n}</b>${l}</button>`).join('')}</nav>
          <p class="tp-cue" aria-hidden="true">scroll to open<i></i></p>
        </div>
      </div>
    </div>
    <nav class="r-nav" aria-label="Book">
      <button class="rn-back" data-close aria-label="Close the book and return to the shelves"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg><span>Shelves</span></button>
      <p class="rn-title"><span>No. ${String(b.no).padStart(2, '0')}</span>${esc(b.short || b.title)}</p>
      <div class="rn-tabs" role="tablist">${TABS.map(([k, n, l]) => `<button role="tab" data-go="${k}" aria-selected="${k === tab}"><b>${n}</b><span>${l}</span></button>`).join('')}</div>
      <button class="rn-tray" data-press aria-label="Print tray"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 9V3.5h10V9M7 17H4.5V9.5h15V17H17M7 14h10v6.5H7z"/></svg><span>Print</span><b class="tray-n" data-tray>${pins.size || ''}</b></button>
    </nav>
    <main class="r-body">
      <section class="r-panel" data-tab="index" ${tab === 'index' ? '' : 'hidden'}>${c ? renderIndex(b, c) : uncut(b, 'index')}</section>
      <section class="r-panel" data-tab="author" ${tab === 'author' ? '' : 'hidden'}>${c ? renderAuthor(b, c) : uncut(b, 'author')}</section>
      <section class="r-panel" data-tab="take" ${tab === 'take' ? '' : 'hidden'}>${c ? renderTake(b, c) : uncut(b, 'take')}</section>
    </main>
    <footer class="r-foot"><p>No. ${String(b.no).padStart(2, '0')} · ${esc(b.title)} · <a href="#/" data-close>back to the shelves</a> · <a href="https://github.com/divine-benevolence/books/issues/new?title=${encodeURIComponent('Feedback: ' + b.title)}&amp;body=${encodeURIComponent('Page: ' + location.href + '\n\nWhat is wrong, unclear or missing?\n\n')}" target="_blank" rel="noopener">give feedback on this book</a></p></footer>`;
  }

  function uncut(b, t) {
    const lines = {
      index: ['The pages of this copy are still uncut.', 'Its chapters, the gist of each, and the ideas worth finding again will be indexed here.'],
      author: ['Nothing gathered from the author yet.', 'Each chapter will get its gist, its key ideas, and the passages the author set apart.'],
      take: ['No verdict yet.', b.progress ? `${progressLabel(b)} so far. The take gets written when the book is done — or abandoned.` : 'Still on the to-read shelf.'],
    }[t];
    return `<div class="uncut"><svg viewBox="0 0 64 40" aria-hidden="true"><path d="M4 8c9-4 18-3 28 4 10-7 19-8 28-4v26c-9-4-18-3-28 4-10-7-19-8-28-4z"/><path d="M32 12v26"/></svg><h2>${lines[0]}</h2><p>${lines[1]}</p>
      <dl><div><dt>Author</dt><dd>${esc(b.author)}</dd></div>${b.year ? `<div><dt>Published</dt><dd>${b.year}</dd></div>` : ''}<div><dt>State</dt><dd>${progressLabel(b)}</dd></div></dl>
      ${b.blurb ? `<p class="uncut-blurb">${esc(b.blurb)}</p>` : ''}</div>`;
  }

  const allChapters = c => c.parts.flatMap(pt => pt.sections.flatMap(s => s.chapters.map(ch => ({ ...ch, part: pt, section: s }))));
  const pinBtn = (id, label = 'Pin to print tray') => `<button class="pin" data-pin="${id}" aria-pressed="${pins.has(id)}" title="${label}"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M9 3.5h6l-1 6 3.5 3.5h-11L10 9.5zM12 13v7.5"/></svg></button>`;
  const href = (slug) => `#/b/${book.id}/author/${slug}`;

  function counts(ch) {
    const e = (ch.emphasis || []).length, h = (ch.highlights || []).length, n = (ch.notes || []).length, m = (ch.bookmarks || []).length;
    return `${e ? `<i class="mk mk-e" title="${e} passage${e > 1 ? 's' : ''} the author set apart">✦${e}</i>` : ''}${h ? `<i class="mk mk-h" title="${h} highlight${h > 1 ? 's' : ''}">▍${h}</i>` : ''}${n ? `<i class="mk mk-n" title="${n} note${n > 1 ? 's' : ''}">✎${n}</i>` : ''}${m ? `<i class="mk mk-b" title="bookmarked">❘</i>` : ''}`;
  }

  function renderIndex(b, c) {
    const ix = c.index, chs = allChapters(c);
    const nRead = chs.filter(x => x.status === 'read').length, nSkim = chs.filter(x => x.status === 'skimmed').length;
    const nEmph = chs.reduce((a, x) => a + (x.emphasis || []).length, 0), nHl = chs.reduce((a, x) => a + (x.highlights || []).length, 0);
    let toc = '';
    for (const pt of c.parts) {
      toc += `<h3 class="ix-part"><span>${esc(pt.label)}</span>${esc(pt.title)}</h3>`;
      for (const s of pt.sections) {
        toc += `<h4 class="ix-sec"><span>${esc(s.title)}</span><i></i><b>${s.page ?? ''}</b></h4><ol class="ix-list">`;
        for (const ch of s.chapters) {
          toc += `<li class="ix-row st-${ch.status}"><a href="${href(ch.slug)}" data-anchor="${ch.slug}">
            <span class="ix-st" title="${ST[ch.status]?.[0] || ''}">${dot(ch.status)}</span>
            <span class="ix-t">${esc(ch.title)}</span><span class="ix-dots" aria-hidden="true"></span><span class="ix-pg">${ch.pages?.[0] ?? ''}</span>
            <span class="ix-gist">${esc(ch.line || '')}</span><span class="ix-mk">${counts(ch)}</span></a></li>`;
          if (ix.stopped && ix.stopped.after === ch.slug) toc += `<li class="ix-ribbon" role="presentation"><span>${esc(ix.stopped.label)}</span></li>`;
        }
        toc += `</ol>`;
      }
    }
    if (c.extras?.length) {
      toc += `<h3 class="ix-part"><span>Bonus</span>At the back</h3><ol class="ix-list">` + c.extras.map(x => `<li class="ix-row st-${x.status || 'unread'}"><a href="${href(x.slug)}" data-anchor="${x.slug}"><span class="ix-st">${dot(x.status || 'unread')}</span><span class="ix-t">${esc(x.title)}</span><span class="ix-dots"></span><span class="ix-pg">${x.page ?? ''}</span><span class="ix-gist">${esc(x.line || '')}</span><span class="ix-mk"></span></a></li>`).join('') + '</ol>';
    }
    // ideas A–Z
    const ideas = [...c.ideas].sort((a, b2) => a.term.localeCompare(b2.term));
    let letter = '', az = '';
    for (const it of ideas) {
      const L = it.term[0].toUpperCase();
      if (L !== letter) { if (letter) az += '</dl>'; letter = L; az += `<h4 class="az-l">${L}</h4><dl class="az">`; }
      az += `<div class="az-row"><dt>${esc(it.term)}</dt><dd>${it.refs.map(r => `<a href="${href(r.slug)}" data-anchor="${r.slug}" title="${esc(chs.find(x => x.slug === r.slug)?.title || '')}">${r.page}${r.note ? ` <em>${esc(r.note)}</em>` : ''}</a>`).join(', ')}</dd></div>`;
    }
    az += '</dl>';
    return `
      <header class="pn-head ix-head">
        <p class="pn-kicker"><b>I</b> Index</p>
        <h2 class="pn-title">Contents, and where the ideas live</h2>
        <p class="pn-lede">${ix.lede}</p>
        <dl class="ix-facts">
          <div><dt>Read</dt><dd>${pct(b)}%${ix.stopped ? ` <small>to p. ${ix.stopped.page}</small>` : ''}</dd></div>
          <div><dt>Chapters</dt><dd>${nRead} read · ${nSkim} skimmed · ${chs.length - nRead - nSkim} not read</dd></div>
          <div><dt>Marked</dt><dd>${nEmph} set apart by the author${nHl ? ` · ${nHl} mine` : ''}</dd></div>
          <div><dt>State</dt><dd>${STATUS_LABEL[b.status] || ''}${ix.format ? ` · ${esc(ix.format)}` : ''}</dd></div>
        </dl>
        <div class="pn-actions"><button class="btn" data-press="index"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M7 9V3.5h10V9M7 17H4.5V9.5h15V17H17M7 14h10v6.5H7z"/></svg>Print this index · A4</button>
          <span class="legend">${dot('read')} read ${dot('skimmed')} skimmed ${dot('unread')} not read <i class="mk-e">✦</i> author’s emphasis <i class="mk-h">▍</i> my highlight <i class="mk-n">✎</i> note</span></div>
      </header>
      <div class="ix-grid">
        <section class="ix-toc" aria-label="Contents">${toc}</section>
        <section class="ix-az" aria-label="Index of ideas"><h3 class="ix-part"><span>A–Z</span>Index of ideas</h3><p class="az-hint">Numbers are the book’s page numbers; each one opens the chapter.</p>${az}</section>
      </div>`;
  }

  function renderAuthor(b, c) {
    let out = `
      <header class="pn-head">
        <p class="pn-kicker"><b>II</b> From the Author</p>
        <h2 class="pn-title">${esc(c.author?.title || 'The gist, chapter by chapter')}</h2>
        <p class="pn-lede">${c.author?.lede || ''}</p>
        <p class="pn-note">In the margins: <span class="mk-e">✦</span> what the author set apart in the book — pull-quotes and tweets, mostly paraphrased here — and <span class="mk-h">▍</span> my own highlights. Pin <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M9 3.5h6l-1 6 3.5 3.5h-11L10 9.5zM12 13v7.5"/></svg> anything to send it to the print tray.</p>
      </header>`;
    let n = 0;
    for (const pt of c.parts) {
      out += `<section class="pt" id="part-${pt.id}"><header class="pt-head"><p class="pt-label">${esc(pt.label)}</p><h2 class="pt-title">${esc(pt.title)}</h2><p class="pt-gist">${pt.gist || ''}</p></header>`;
      for (const s of pt.sections) {
        out += `<h3 class="sec-title"><span>${esc(s.title)}</span><i></i><b>p. ${s.page ?? ''}</b></h3>`;
        for (const ch of s.chapters) {
          n++;
          const keys = (ch.keys || []).map((k, i) => `<li>${k}${pinBtn(`${ch.slug}:k${i}`)}</li>`).join('');
          const emph = (ch.emphasis || []).map((e, i) => `<figure class="em ${e.quote ? 'em-q' : 'em-p'}"><blockquote>${e.quote ? `“${esc(e.text)}”` : esc(e.text)}</blockquote><figcaption>${e.quote ? 'set apart in the book' : 'the author’s point, paraphrased'}${e.page ? ` · p. ${e.page}` : ''}</figcaption>${pinBtn(`${ch.slug}:e${i}`)}</figure>`).join('');
          const hls = (ch.highlights || []).map((h, i) => `<p class="hl hl-${h.colour || 'yellow'}"><mark>${esc(h.text)}</mark>${h.note ? `<span class="hl-note">${esc(h.note)}</span>` : ''}${pinBtn(`${ch.slug}:h${i}`)}</p>`).join('');
          const notes = (ch.notes || []).map((x, i) => `<p class="note">✎ ${esc(x)}${pinBtn(`${ch.slug}:n${i}`)}</p>`).join('');
          out += `<article class="ch st-${ch.status}" id="${ch.slug}">
            <div class="ch-side">
              <span class="ch-n" aria-hidden="true">${String(n).padStart(2, '0')}</span>
              <h4 class="ch-title">${esc(ch.title)}</h4>
              <p class="ch-pg">pp. ${ch.pages?.[0]}–${ch.pages?.[1]}</p>
              <p class="ch-st">${dot(ch.status)}${ST[ch.status]?.[0]}</p>
            </div>
            <div class="ch-main">
              <p class="ch-gist">${ch.gist || ''}</p>
              ${keys ? `<ol class="ch-keys">${keys}</ol>` : ''}
              <div class="ch-mine">${hls || notes ? hls + notes : `<p class="ch-empty">No highlights of mine here yet.</p>`}</div>
            </div>
            <aside class="ch-margin">${emph ? `<p class="mg-k"><span class="mk-e">✦</span> The author’s emphasis</p>${emph}` : ''}</aside>
          </article>`;
        }
      }
      out += `</section>`;
    }
    if (c.extras?.length) {
      out += `<section class="pt" id="part-bonus"><header class="pt-head"><p class="pt-label">Bonus</p><h2 class="pt-title">At the back of the book</h2></header>`;
      for (const x of c.extras) out += `<article class="ch st-${x.status || 'unread'}" id="${x.slug}"><div class="ch-side"><span class="ch-n">✳</span><h4 class="ch-title">${esc(x.title)}</h4><p class="ch-pg">p. ${x.page}</p></div><div class="ch-main"><p class="ch-gist">${x.gist || ''}</p>${x.list ? `<ul class="ch-list">${x.list.map(l => `<li>${l}</li>`).join('')}</ul>` : ''}</div><aside class="ch-margin"></aside></article>`;
      out += `</section>`;
    }
    return out;
  }

  function renderTake(b, c) {
    const t = c.take; if (!t) return uncut(b, 'take');
    const stars = n => `<span class="stars" aria-label="${n} of 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
    return `
      <header class="pn-head tk-head">
        <p class="pn-kicker"><b>III</b> My Take</p>
        <h2 class="pn-title tk-title">${t.headline}</h2>
        <p class="pn-lede">${t.lede || ''}</p>
      </header>
      <div class="tk-verdicts">${t.verdicts.map(v => `<a class="vd" href="${v.slug ? '#/b/' + book.id + '/author/' + v.slug : '#'}" data-anchor="${v.slug || ''}"><p class="vd-k">${esc(v.label)}</p>${stars(v.score)}<p class="vd-w">${esc(v.word)}</p><p class="vd-n">${esc(v.note)}</p></a>`).join('')}</div>
      <div class="tk-body">
        ${t.body.map((para, i) => i === t.pullAfter ? `<p>${para}</p><figure class="tk-pull"><blockquote>${t.pull}</blockquote>${pinBtn('take:pull', 'Pin this to the print tray')}</figure>` : `<p>${para}</p>`).join('')}
      </div>
      ${t.stuck ? `<aside class="tk-stuck"><p class="mg-k">The one idea that stuck</p><blockquote>${t.stuck.text}</blockquote><p>${t.stuck.why}</p><a class="btn btn-ghost" href="${href(t.stuck.slug)}" data-anchor="${t.stuck.slug}" data-tab="author">Read the chapter gist →</a>${pinBtn('take:stuck')}</aside>` : ''}
      ${t.forWhom ? `<aside class="tk-who"><p class="mg-k">Who should read it</p><p>${t.forWhom}</p></aside>` : ''}
      <p class="tk-sig">— written ${esc(t.written || '')}${t.placeholder ? ` · <em>${esc(t.placeholder)}</em>` : ''}</p>`;
  }

  /* ----------------------------------------------------------- wiring */
  function wire() {
    rd.onclick = e => {
      const close = e.target.closest('[data-close]'); if (close) { e.preventDefault(); onClose(); return; }
      const go = e.target.closest('[data-go]'); if (go) { api.go(go.dataset.go); return; }
      const pin = e.target.closest('[data-pin]'); if (pin) { togglePin(pin.dataset.pin, pin); return; }
      const pr = e.target.closest('[data-press]'); if (pr) { api.openPress(pr.dataset.press || (pins.size ? 'pins' : 'index')); return; }
      const a = e.target.closest('a[data-anchor]');
      if (a && a.dataset.anchor) { e.preventDefault(); api.go('author', a.dataset.anchor); return; }
      if (a && a.getAttribute('href') === '#') e.preventDefault();
    };
  }

  /* ------------------------------------------------------------- pins */
  function loadPins(id) { try { return new Set(JSON.parse(localStorage.getItem('bk-pins-' + id) || '[]')); } catch (e) { return new Set(); } }
  function savePins() { try { localStorage.setItem('bk-pins-' + book.id, JSON.stringify([...pins])); } catch (e) {} }
  function togglePin(id, btn) {
    pins.has(id) ? pins.delete(id) : pins.add(id); savePins();
    rd.querySelectorAll(`[data-pin="${CSS.escape(id)}"]`).forEach(b => b.setAttribute('aria-pressed', String(pins.has(id))));
    const n = $('[data-tray]', rd); n.textContent = pins.size || '';
    n.parentElement.classList.remove('is-bump'); void n.offsetWidth; n.parentElement.classList.add('is-bump');
  }
  function pinnedItems() {
    if (!content) return [];
    const out = [];
    for (const ch of allChapters(content)) {
      (ch.emphasis || []).forEach((e, i) => pins.has(`${ch.slug}:e${i}`) && out.push({ kind: 'Author', text: e.quote ? `“${e.text}”` : e.text, src: ch.title, page: e.page || ch.pages?.[0] }));
      (ch.keys || []).forEach((k, i) => pins.has(`${ch.slug}:k${i}`) && out.push({ kind: 'Key idea', text: strip(k), src: ch.title, page: ch.pages?.[0] }));
      (ch.highlights || []).forEach((h, i) => pins.has(`${ch.slug}:h${i}`) && out.push({ kind: 'Highlight', text: h.text, src: ch.title, page: h.page || ch.pages?.[0] }));
      (ch.notes || []).forEach((n, i) => pins.has(`${ch.slug}:n${i}`) && out.push({ kind: 'Note', text: n, src: ch.title, page: ch.pages?.[0] }));
    }
    if (pins.has('take:pull') && content.take) out.push({ kind: 'My take', text: strip(content.take.pull), src: 'My take' });
    if (pins.has('take:stuck') && content.take?.stuck) out.push({ kind: 'My take', text: strip(content.take.stuck.text), src: 'The idea that stuck' });
    return out;
  }
  function allEmphasis() {
    return content ? allChapters(content).flatMap(ch => (ch.emphasis || []).map(e => ({ kind: 'Author', text: e.quote ? `“${e.text}”` : e.text, src: ch.title, page: e.page || ch.pages?.[0] }))) : [];
  }
  const strip = h => String(h).replace(/<[^>]+>/g, '');

  /* ------------------------------------------------------ the press */
  function sheetIndex() {
    const c = content, b = book, chs = allChapters(c);
    let toc = '';
    for (const pt of c.parts) {
      // front matter goes on one run-in line; the sheet has no room to spare
      if (pt.compact || pt.id === 'front') {
        toc += `<p class="a4-fm"><b>${esc(pt.label)}</b> ${pt.sections.flatMap(s => s.chapters).map(ch => `${esc(ch.title)} <span>${ch.pages?.[0] ?? ''}</span>`).join(' · ')}</p>`;
        continue;
      }
      toc += `<h3>${esc(pt.label)} · ${esc(pt.title)}</h3>`;
      for (const s of pt.sections) {
        toc += `<h4><span>${esc(s.title)}</span><b>${s.page ?? ''}</b></h4><ol>`;
        for (const ch of s.chapters) {
          // a one-line gist only where I have actually read; unread chapters are just a title and a page
          const g = ch.status !== 'unread' && ch.line ? `<span class="g">${esc(ch.line)}</span>` : '';
          toc += `<li class="st-${ch.status}"><span class="s">${dot(ch.status)}</span><span class="t">${esc(ch.title)}</span><span class="d"></span><span class="p">${ch.pages?.[0]}</span>${g}</li>`;
          if (c.index.stopped?.after === ch.slug) toc += `<li class="rib">${esc(c.index.stopped.label)}</li>`;
        }
        toc += `</ol>`;
      }
    }
    const ideas = [...c.ideas].sort((a, x) => a.term.localeCompare(x.term));
    const az = ideas.map(it => `<p><b>${esc(it.term)}</b> ${it.refs.map(r => r.page + (r.note ? ` (${esc(r.note)})` : '')).join(', ')}</p>`).join('');
    return `<article class="a4 a4-index">
      <header class="a4-h"><p class="a4-k">The reading room · No. ${String(b.no).padStart(2, '0')} · Index</p><h1>${esc(b.title)}</h1><p class="a4-a">${esc(b.author)}${b.year ? ` · ${b.year}` : ''} · ${pct(b)}% read${c.index.stopped ? ` (to p. ${c.index.stopped.page})` : ''}</p></header>
      <div class="a4-cols"><section class="a4-toc"><h2>Contents</h2>${toc}<p class="a4-key">${dot('read')} read closely · ${dot('skimmed')} skimmed · ${dot('unread')} not read${c.extras?.length ? ` · at the back: ${c.extras.map(x => `${esc(x.title)} ${x.page}`).join(' · ')}` : ''}</p></section>
      <section class="a4-az"><h2>Ideas, A–Z</h2>${az}${c.take ? `<div class="a4-take"><h2>My take, in a line</h2><p>${esc(strip(c.take.oneLine || c.take.headline))}</p></div>` : ''}</section></div>
      <footer class="a4-f"><span>Library — the reading room</span><span>divine-benevolence.github.io/books</span><span>${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</span></footer>
    </article>`;
  }
  function sheetItems(items, title) {
    const b = book;
    return `<article class="a4 a4-hl">
      <header class="a4-h"><p class="a4-k">The reading room · No. ${String(b.no).padStart(2, '0')} · ${esc(title)}</p><h1>${esc(b.title)}</h1><p class="a4-a">${esc(b.author)} · ${items.length} passage${items.length === 1 ? '' : 's'}</p></header>
      <div class="a4-items">${items.map(x => `<figure class="a4-q k-${x.kind.replace(/\s/g, '').toLowerCase()}"><blockquote>${esc(x.text)}</blockquote><figcaption><b>${esc(x.kind)}</b> · ${esc(x.src)}${x.page ? ` · p. ${x.page}` : ''}</figcaption></figure>`).join('') || '<p class="a4-none">Nothing pinned yet. Use the pin beside any passage in “From the Author” or “My Take”.</p>'}</div>
      <footer class="a4-f"><span>Library — the reading room</span><span>divine-benevolence.github.io/books</span><span>${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</span></footer>
    </article>`;
  }
  function sheet(kind) {
    if (!content) return sheetItems([], 'Highlights');
    if (kind === 'index') return sheetIndex();
    if (kind === 'emphasis') return sheetItems(allEmphasis(), 'The author’s emphasis');
    return sheetItems(pinnedItems(), 'Pinned passages');
  }
  api.openPress = (kind = 'index') => {
    if (!book) return;
    const opts = [['index', 'The index', 'contents, status and ideas A–Z on one sheet'], ['pins', `Pinned passages`, `${pinnedItems().length} in the tray`], ['emphasis', 'Everything the author set apart', `${allEmphasis().length} passages`]];
    press.innerHTML = `<div class="press-box">
      <div class="press-preview"><div class="press-paper" id="pressPaper">${sheet(kind)}</div></div>
      <div class="press-side">
        <p class="pn-kicker">Print · A4</p><h2>What goes on the sheet?</h2>
        <div class="press-opts" role="radiogroup">${opts.map(([v, l, n]) => `<button role="radio" data-sheet="${v}" aria-checked="${v === kind}"><b>${l}</b><span>${n}</span></button>`).join('')}</div>
        <p class="press-note">Sized for A4 portrait with 12 mm margins. In the print dialog choose “Save as PDF” to keep a copy.</p>
        <div class="press-act"><button class="btn" data-print>Print</button><button class="btn btn-ghost" data-press-close>Close</button></div>
      </div></div>`;
    press.hidden = false; press.dataset.kind = kind;
    fitPaper();
    press.onclick = e => {
      if (e.target === press || e.target.closest('[data-press-close]')) return api.closePress();
      const s = e.target.closest('[data-sheet]');
      if (s) { press.dataset.kind = s.dataset.sheet; press.querySelectorAll('[data-sheet]').forEach(x => x.setAttribute('aria-checked', String(x === s))); $('#pressPaper').innerHTML = sheet(s.dataset.sheet); fitPaper(); }
      if (e.target.closest('[data-print]')) doPrint(press.dataset.kind);
    };
  };
  // The index must stay on one A4 sheet whatever the book: if it runs long,
  // step the type down (everything in the sheet is sized in em) until it fits.
  const A4H = 297 / 25.4 * 96;
  function fitSheet(paper) {
    const a = paper.querySelector('.a4-index'); if (!a) return;
    let fs = 1; a.style.setProperty('--fs', fs);
    while (a.scrollHeight > A4H + 1 && fs > .66) { fs = +(fs - .02).toFixed(2); a.style.setProperty('--fs', fs); }
    a.classList.toggle('is-tight', fs < .8);
  }
  function fitPaper() {
    const wrap = $('.press-preview', press), paper = $('#pressPaper');
    if (!wrap || !paper) return;
    paper.style.transform = 'none';
    fitSheet(paper);
    const pw = paper.scrollWidth, ph = paper.querySelector('.a4')?.scrollHeight || paper.scrollHeight;
    const s = Math.min(wrap.clientWidth / pw, (wrap.clientHeight) / Math.min(ph, pw * 1.414) * .98, 1);
    paper.style.transform = `scale(${s})`;
    wrap.style.setProperty('--pages', Math.ceil(ph / (pw * 1.4142)));
  }
  addEventListener('resize', () => { if (!press.hidden) fitPaper(); });
  api.closePress = () => { press.hidden = true; press.innerHTML = ''; };
  function doPrint(kind) {
    // print exactly what the preview shows (including the fitted type size)
    const paper = $('#pressPaper');
    printRoot.innerHTML = paper && press.dataset.kind === kind ? paper.innerHTML : sheet(kind);
    document.documentElement.classList.add('printing');
    const done = () => { document.documentElement.classList.remove('printing'); printRoot.innerHTML = ''; removeEventListener('afterprint', done); };
    addEventListener('afterprint', done);
    setTimeout(() => window.print(), 60);
  }
  api.sheet = sheet; // exposed for tests

  onPrefs?.((k) => { if (book && (k === 'size' || k === 'prose')) { const tp = $('.r-tp', rd); if (tp) tp.__nat = null; apply(); } });
  return api;
}
