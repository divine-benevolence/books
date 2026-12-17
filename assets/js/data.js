/* ==========================================================================
   The catalogue — every book on the wall.

   One entry per volume. `look` is the book's binding in this library: these
   are original "house editions" drawn by covers.js (the real publishers'
   jackets are not reproduced). To use a photo of your own copy instead, add
   `cover: 'assets/covers/<id>.jpg'` and the generated jacket steps aside.

   `progress` is 0..1 (from Apple Books). `status`: new · reading · paused ·
   finished. `content: true` means books/<id>.js exists — the index, the
   author's gist and your take. Everything else opens with uncut pages.

   `size` is the physical size in metres (height, depth, thickness): the room
   builds each volume at that size, so a fat book looks fat on the shelf.
   ========================================================================== */

export const SHELVES = [
  { id: 'order',     label: 'Order & History',   note: 'how societies hold together' },
  { id: 'machines',  label: 'Machines & Number', note: 'the engines, and the maths under them' },
  { id: 'wealth',    label: 'Wealth',            note: 'money, markets, and what is worth having' },
  { id: 'mind',      label: 'The Mind',          note: 'attention, learning, judgment' },
  { id: 'character', label: 'Character',         note: 'the inner citadel' },
];

export const BOOKS = [
  /* ---------------------------------------------------------------- wealth */
  {
    id: 'almanack-of-naval-ravikant', no: 1,
    title: 'The Almanack of Naval Ravikant', spine: 'The Almanack of Naval Ravikant', short: 'Almanack',
    sub: 'A Guide to Wealth and Happiness', author: 'Eric Jorgenson', credit: 'Foreword by Tim Ferriss',
    year: 2020, pages: 242, progress: 0.55, status: 'paused', shelf: 'wealth', content: true,
    blurb: 'Naval Ravikant’s tweets, talks and interviews on building wealth and learning happiness, gathered and arranged by Eric Jorgenson.',
    look: { design: 'almanack', cloth: '#EFE9DD', ink: '#1F1D1A', accent: '#C2412D', foil: '#B8862E', spineInk: '#1F1D1A' },
    size: { h: 0.229, d: 0.152, t: 0.024 },
  },
  {
    id: 'five-types-of-wealth', no: 2,
    title: 'The 5 Types of Wealth', spine: 'The 5 Types of Wealth', short: '5 Types of Wealth',
    sub: 'A Transformative Guide to Design Your Dream Life', author: 'Sahil Bloom',
    year: 2025, pages: 336, progress: 0.01, status: 'reading', shelf: 'wealth',
    look: { design: 'fiveTypes', cloth: '#F1EADF', ink: '#17202A', accent: '#2C6E7F', foil: '#1E4F5C', spineInk: '#17202A' },
    size: { h: 0.235, d: 0.157, t: 0.031 },
  },
  {
    id: 'making-of-a-permabear', no: 3,
    title: 'The Making of a Permabear', spine: 'The Making of a Permabear', short: 'Permabear',
    sub: 'The Perils of Long-Term Investing in a Short-Term World', author: 'Jeremy Grantham', credit: 'with Edward Chancellor',
    year: 2025, pages: 320, progress: 0.14, status: 'reading', shelf: 'wealth',
    look: { design: 'permabear', cloth: '#E6B43C', ink: '#B3261E', accent: '#1A1A1A', foil: '#B3261E', spineInk: '#B3261E' },
    size: { h: 0.234, d: 0.156, t: 0.030 },
  },

  /* -------------------------------------------------------------- machines */
  {
    id: 'pursuit-of-the-unknown', no: 4,
    title: 'In Pursuit of the Unknown', spine: 'In Pursuit of the Unknown', short: 'Pursuit of the Unknown',
    sub: '17 Equations That Changed the World', author: 'Ian Stewart',
    year: 2012, pages: 342, progress: 0, status: 'new', shelf: 'machines',
    look: { design: 'pursuit', cloth: '#16213A', ink: '#E9D9A8', accent: '#D9A441', foil: '#D4AF5A', spineInk: '#D4AF5A' },
    size: { h: 0.240, d: 0.160, t: 0.032 },
  },
  {
    id: 'the-infinity-machine', no: 5,
    title: 'The Infinity Machine', spine: 'The Infinity Machine', short: 'Infinity Machine',
    sub: 'Demis Hassabis, DeepMind, and the Quest for Superintelligence', author: 'Sebastian Mallaby',
    year: 2026, pages: 432, progress: 0.01, status: 'reading', shelf: 'machines',
    look: { design: 'infinity', cloth: '#1C2152', ink: '#F2ECE0', accent: '#8FB3FF', foil: '#E8D7A8', spineInk: '#E8D7A8' },
    size: { h: 0.240, d: 0.162, t: 0.037 },
  },
  {
    id: 'machines-of-loving-grace', no: 6,
    title: 'Machines of Loving Grace', spine: 'Machines of Loving Grace', short: 'Loving Grace',
    sub: 'How AI Could Transform the World for the Better', author: 'Dario Amodei', kind: 'essay',
    year: 2024, pages: 60, progress: 0.50, status: 'reading', shelf: 'machines',
    look: { design: 'lovingGrace', cloth: '#B4532A', ink: '#FBEFE3', accent: '#6E2410', foil: '#F6DFC6', spineInk: '#FBEFE3' },
    size: { h: 0.210, d: 0.140, t: 0.011 },
  },
  {
    id: 'adolescence-of-technology', no: 7,
    title: 'The Adolescence of Technology', spine: 'The Adolescence of Technology', short: 'Adolescence',
    sub: 'Confronting and Overcoming the Risks of Powerful AI', author: 'Dario Amodei', kind: 'essay',
    year: 2026, pages: 70, progress: 0, status: 'new', shelf: 'machines',
    look: { design: 'adolescence', cloth: '#4B4F57', ink: '#F1F1EE', accent: '#9AA3AE', foil: '#DADDE0', spineInk: '#F1F1EE' },
    size: { h: 0.210, d: 0.140, t: 0.012 },
  },
  {
    id: 'inference-engineering', no: 8,
    title: 'Inference Engineering', spine: 'Inference Engineering', short: 'Inference Engineering',
    sub: 'Serving Models in Production', author: 'Philip Kiely',
    pages: 260, progress: 0.12, status: 'reading', shelf: 'machines',
    look: { design: 'inference', cloth: '#0F3D2E', ink: '#EAFBF1', accent: '#4BE39A', foil: '#7DF0B5', spineInk: '#EAFBF1' },
    size: { h: 0.235, d: 0.178, t: 0.024 },
  },
  {
    id: 'the-technological-republic', no: 9,
    title: 'The Technological Republic', spine: 'The Technological Republic', short: 'Technological Republic',
    sub: 'Hard Power, Soft Belief, and the Future of the West', author: 'Alexander C. Karp', credit: '& Nicholas W. Zamiska',
    year: 2025, pages: 320, progress: 0.04, status: 'reading', shelf: 'order',
    look: { design: 'republic', cloth: '#DCE9F1', ink: '#1B2E4B', accent: '#3E6EA8', foil: '#1B2E4B', spineInk: '#1B2E4B' },
    size: { h: 0.238, d: 0.160, t: 0.030 },
  },

  /* ------------------------------------------------------------------ mind */
  {
    id: 'thinking-fast-and-slow', no: 10,
    title: 'Thinking, Fast and Slow', spine: 'Thinking, Fast and Slow', short: 'Thinking, Fast and Slow',
    author: 'Daniel Kahneman', year: 2011, pages: 499, progress: 0.04, status: 'reading', shelf: 'mind',
    look: { design: 'kahneman', cloth: '#F4F1EA', ink: '#1E1E1E', accent: '#C23B22', foil: '#1E1E1E', spineInk: '#1E1E1E' },
    size: { h: 0.235, d: 0.158, t: 0.040 },
  },
  {
    id: 'make-it-stick', no: 11,
    title: 'Make It Stick', spine: 'Make It Stick', short: 'Make It Stick',
    sub: 'The Science of Successful Learning', author: 'Peter C. Brown', credit: 'Henry L. Roediger III · Mark A. McDaniel',
    year: 2014, pages: 313, progress: 0.01, status: 'reading', shelf: 'mind',
    look: { design: 'stick', cloth: '#BFDDEB', ink: '#1D3557', accent: '#D4A017', foil: '#1D3557', spineInk: '#1D3557' },
    size: { h: 0.216, d: 0.145, t: 0.027 },
  },
  {
    id: 'tiny-experiments', no: 12,
    title: 'Tiny Experiments', spine: 'Tiny Experiments', short: 'Tiny Experiments',
    sub: 'How to Live Freely in a Goal-Obsessed World', author: 'Anne-Laure Le Cunff',
    year: 2025, pages: 272, progress: 0, status: 'new', shelf: 'mind',
    look: { design: 'tiny', cloth: '#FAF6EE', ink: '#1A1A1A', accent: '#E85D3F', foil: '#1A1A1A', spineInk: '#1A1A1A' },
    size: { h: 0.230, d: 0.153, t: 0.026 },
  },
  {
    id: 'deep-work', no: 13,
    title: 'Deep Work', spine: 'Deep Work', short: 'Deep Work',
    sub: 'Rules for Focused Success in a Distracted World', author: 'Cal Newport',
    year: 2016, pages: 296, progress: 0.02, status: 'reading', shelf: 'mind',
    look: { design: 'deepWork', cloth: '#F3F0E8', ink: '#141414', accent: '#F2B705', foil: '#141414', spineInk: '#141414' },
    size: { h: 0.235, d: 0.157, t: 0.028 },
  },

  /* ------------------------------------------------------------- character */
  {
    id: 'the-daily-stoic', no: 14,
    title: 'The Daily Stoic', spine: 'The Daily Stoic', short: 'Daily Stoic',
    sub: '366 Meditations on Wisdom, Perseverance, and the Art of Living', author: 'Ryan Holiday', credit: '& Stephen Hanselman',
    year: 2016, pages: 416, progress: 0, status: 'new', shelf: 'character',
    look: { design: 'stoic', cloth: '#EADFC8', ink: '#5A3A1E', accent: '#8A5A2B', foil: '#7A4E22', spineInk: '#5A3A1E' },
    size: { h: 0.216, d: 0.145, t: 0.036 },
  },
  {
    id: 'ego-is-the-enemy', no: 15,
    title: 'Ego Is the Enemy', spine: 'Ego Is the Enemy', short: 'Ego Is the Enemy',
    author: 'Ryan Holiday', year: 2016, pages: 256, progress: 0.05, status: 'reading', shelf: 'character',
    look: { design: 'ego', cloth: '#163250', ink: '#F4F1EA', accent: '#B8C4CF', foil: '#E6E9EC', spineInk: '#F4F1EA' },
    size: { h: 0.216, d: 0.145, t: 0.025 },
  },
  {
    id: 'cant-hurt-me', no: 16,
    title: 'Can’t Hurt Me', spine: 'Can’t Hurt Me', short: 'Can’t Hurt Me',
    sub: 'Master Your Mind and Defy the Odds', author: 'David Goggins',
    year: 2018, pages: 364, progress: 0, status: 'new', shelf: 'character',
    look: { design: 'goggins', cloth: '#151515', ink: '#EDE6D6', accent: '#D9A441', foil: '#D9A441', spineInk: '#D9A441' },
    size: { h: 0.235, d: 0.157, t: 0.033 },
  },

  /* ----------------------------------------------------------------- order */
  {
    id: 'end-of-history', no: 17,
    title: 'The End of History and the Last Man', spine: 'The End of History and the Last Man', short: 'End of History',
    author: 'Francis Fukuyama', year: 1992, pages: 418, progress: 0.01, status: 'reading', shelf: 'order',
    look: { design: 'endOfHistory', cloth: '#111111', ink: '#C7261C', accent: '#C7261C', foil: '#C7261C', spineInk: '#C7261C' },
    size: { h: 0.232, d: 0.152, t: 0.034 },
  },
  {
    id: 'trust', no: 18,
    title: 'Trust', spine: 'Trust', short: 'Trust',
    sub: 'The Social Virtues and the Creation of Prosperity', author: 'Francis Fukuyama',
    year: 1995, pages: 457, progress: 0.01, status: 'reading', shelf: 'order',
    look: { design: 'trust', cloth: '#7D6B4C', ink: '#F3EAD6', accent: '#D8C49A', foil: '#F0E2BF', spineInk: '#F3EAD6' },
    size: { h: 0.232, d: 0.152, t: 0.038 },
  },
  {
    id: 'identity', no: 19,
    title: 'Identity', spine: 'Identity', short: 'Identity',
    sub: 'Contemporary Identity Politics and the Struggle for Recognition', author: 'Francis Fukuyama',
    year: 2018, pages: 218, progress: 0, status: 'new', shelf: 'order',
    look: { design: 'identity', cloth: '#F5F1E8', ink: '#C8221B', accent: '#1F2D3D', foil: '#C8221B', spineInk: '#1F2D3D' },
    size: { h: 0.216, d: 0.144, t: 0.022 },
  },
];

export const byId = Object.fromEntries(BOOKS.map(b => [b.id, b]));

export const STATUS_LABEL = { new: 'New', reading: 'Reading', paused: 'Set aside', finished: 'Finished' };

export function pct(b) { return Math.round((b.progress || 0) * 100); }
export function progressLabel(b) {
  if (b.status === 'finished') return 'Finished';
  if (!b.progress) return 'Unopened';
  return pct(b) + '% read';
}
