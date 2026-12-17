/* ==========================================================================
   opener.js — a book lifted off the page and opened, in the DOM.

   Used by Cover Flow and the Catalogue (the room does the same thing in
   WebGL). The volume flies from where it sat to the reading position, its
   board swings open on the hinge to show a marbled endpaper, and the first
   page is left exactly where the reader will take over.
   ========================================================================== */
import { coverURL, drawEndpaper, drawTitlePage, drawPageEdge } from './covers.js';

export function readingRect() {
  const vw = innerWidth, vh = innerHeight;
  const h = Math.min(vh * .78, 780, (vw * .86) * 1.5), w = h * 2 / 3;
  return { left: (vw - w) / 2 + Math.min(w * .18, vw * .05), top: (vh - h) / 2 + vh * .015, width: w, height: h };
}

const ease = 'cubic-bezier(.22,.8,.2,1)';
const dur = (m, ms) => m === 'still' ? 1 : m === 'calm' ? ms * .7 : ms;

export function flyOpen(book, from, { motion = 'full' } = {}) {
  const el = document.createElement('div');
  el.className = 'fly';
  el.innerHTML = `<div class="fly-book">
      <div class="fly-block"><i class="fly-edge"></i></div>
      <img class="fly-page" alt="">
      <div class="fly-cover"><img class="fly-front" alt=""><img class="fly-inside" alt=""></div>
    </div>`;
  Object.assign(el.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
  document.body.appendChild(el);
  coverURL(book, 600, 900).then(u => el.querySelector('.fly-front').src = u);
  el.querySelector('.fly-inside').src = drawEndpaper(book, 512, 768).toDataURL('image/jpeg', .88);
  el.querySelector('.fly-page').src = drawTitlePage(book, 600, 900).toDataURL('image/jpeg', .88);
  el.querySelector('.fly-edge').style.backgroundImage = `url(${drawPageEdge(128, 32).toDataURL()})`;
  el.style.setProperty('--t', Math.max(8, from.width * book.size.t / book.size.d) + 'px');

  const to = readingRect();
  const fly = { el, to };
  fly.done = (async () => {
    const a = el.animate([
      { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px', transform: 'rotateZ(0deg)' },
      { offset: .6, transform: 'rotateZ(-1.2deg)' },
      { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px', transform: 'rotateZ(0deg)' },
    ], { duration: dur(motion, 720), easing: ease, fill: 'forwards' });
    await a.finished;
    Object.assign(el.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' });
    const c = el.querySelector('.fly-cover').animate([
      { transform: 'rotateY(0deg)' }, { transform: 'rotateY(-166deg)' },
    ], { duration: dur(motion, 900), easing: 'cubic-bezier(.5,.05,.2,1)', fill: 'forwards' });
    el.classList.add('is-opening');
    await c.finished;
    return to;
  })();
  return fly;
}

export async function flyClose(fly, back, { motion = 'full' } = {}) {
  if (!fly) return;
  const { el, to } = fly;
  el.classList.remove('is-opening');
  await el.querySelector('.fly-cover').animate([{ transform: 'rotateY(-166deg)' }, { transform: 'rotateY(0deg)' }],
    { duration: dur(motion, 650), easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished;
  if (back && back.width) {
    await el.animate([
      { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' },
      { left: back.left + 'px', top: back.top + 'px', width: back.width + 'px', height: back.height + 'px' },
    ], { duration: dur(motion, 560), easing: ease, fill: 'forwards' }).finished;
  } else {
    await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur(motion, 300), fill: 'forwards' }).finished;
  }
  el.remove();
}
