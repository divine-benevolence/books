/* ==========================================================================
   search.js — find anything you have read: a book, a chapter, an idea from
   the A–Z index, a passage the author set apart, a highlight or a note.
   ========================================================================== */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = s => String(s ?? '').replace(/<[^>]+>/g, '');
const norm = s => strip(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

export function createSearch({ books, loadContent, open }) {
  const box = document.getElementById('search'), input = document.getElementById('searchInput'), list = document.getElementById('searchResults');
  let docs = null, sel = 0, results = [];

  async function build() {
    const out = books.map(b => ({ kind: 'Book', title: b.title, sub: `${b.author}${b.year ? ' · ' + b.year : ''}`, text: `${b.title} ${b.sub || ''} ${b.author} ${b.credit || ''}`, id: b.id, tab: 'index' }));
    const contents = await Promise.all(books.filter(b => b.content).map(b => loadContent(b.id).then(c => [b, c])));
    for (const [b, c] of contents) {
      if (!c) continue;
      for (const pt of c.parts) for (const s of pt.sections) for (const ch of s.chapters) {
        out.push({ kind: 'Chapter', title: ch.title, sub: `${b.short || b.title} · p. ${ch.pages?.[0]}`, text: `${ch.title} ${ch.line || ''} ${ch.gist || ''} ${(ch.keys || []).join(' ')}`, id: b.id, tab: 'author', anchor: ch.slug });
        (ch.emphasis || []).forEach(e => out.push({ kind: 'Author', title: strip(e.text), sub: `${b.short} · ${ch.title}`, text: e.text, id: b.id, tab: 'author', anchor: ch.slug }));
        (ch.highlights || []).forEach(h => out.push({ kind: 'Highlight', title: h.text, sub: `${b.short} · ${ch.title}`, text: h.text + ' ' + (h.note || ''), id: b.id, tab: 'author', anchor: ch.slug }));
        (ch.notes || []).forEach(n => out.push({ kind: 'Note', title: n, sub: `${b.short} · ${ch.title}`, text: n, id: b.id, tab: 'author', anchor: ch.slug }));
      }
      for (const it of c.ideas || []) out.push({ kind: 'Idea', title: it.term, sub: `${b.short} · pp. ${it.refs.map(r => r.page).join(', ')}`, text: it.term, id: b.id, tab: 'author', anchor: it.refs[0]?.slug });
      if (c.take) out.push({ kind: 'My take', title: strip(c.take.headline), sub: b.short, text: `${c.take.headline} ${c.take.body.join(' ')}`, id: b.id, tab: 'take' });
    }
    return out.map(d => ({ ...d, n: norm(d.text), nt: norm(d.title) }));
  }

  function score(d, terms) {
    let s = 0;
    for (const t of terms) {
      const it = d.nt.indexOf(t), ib = d.n.indexOf(t);
      if (it < 0 && ib < 0) return 0;
      s += it === 0 ? 6 : it > 0 ? 4 : 1;
      if (new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(d.nt)) s += 2;
    }
    return s + ({ Book: 2, Chapter: 1.5, Idea: 1.2 }[d.kind] || 0);
  }
  function draw() {
    const q = norm(input.value).trim();
    if (!q) results = docs.filter(d => d.kind === 'Book').slice(0, 9);
    else { const terms = q.split(/\s+/); results = docs.map(d => [score(d, terms), d]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 14).map(x => x[1]); }
    sel = 0;
    const hi = s => { if (!q) return esc(s); let h = esc(s); for (const t of q.split(/\s+/)) if (t.length > 1) h = h.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); return h; };
    list.innerHTML = results.map((d, i) => `<li role="option" aria-selected="${i === sel}" data-i="${i}"><span class="sr-k k-${d.kind.replace(/\s/g, '').toLowerCase()}">${d.kind}</span><span class="sr-t">${hi(d.title.length > 140 ? d.title.slice(0, 137) + '…' : d.title)}</span><span class="sr-s">${esc(d.sub)}</span></li>`).join('') || `<li class="sr-none">Nothing on these shelves matches “${esc(input.value)}”.</li>`;
  }
  function move(d) { if (!results.length) return; sel = (sel + d + results.length) % results.length; list.querySelectorAll('[data-i]').forEach(li => li.setAttribute('aria-selected', String(+li.dataset.i === sel))); list.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' }); }
  function choose(i) { const d = results[i]; if (!d) return; api.close(); open(d.id, d.tab, d.anchor || null); }

  input.addEventListener('input', draw);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) choose(+li.dataset.i); });
  box.addEventListener('click', e => { if (e.target === box) api.close(); });

  const api = {
    async open() { box.hidden = false; input.value = ''; input.focus(); if (!docs) { list.innerHTML = '<li class="sr-none">Reading the spines…</li>'; docs = await build(); } draw(); },
    close() { box.hidden = true; },
  };
  return api;
}
