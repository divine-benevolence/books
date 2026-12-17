# Library — the reading room

A library of the books I have read, and what each one holds.

The home page is a room: a walnut wall of shelves with the books on it, between candles, vases, birds and other things that end up on a shelf, lit by the sun from a window. Click a book and it comes off the shelf and opens. Keep scrolling and the open book grows into a full page.

Every book opens to three tabs:

| Tab | What it holds | Background |
| --- | --- | --- |
| **I · Index** | Every chapter with its page, a one-line gist and whether I read it, skimmed it or left it, plus an A–Z index of ideas. Each entry links to that chapter in tab II. | Sepia paper (configurable) |
| **II · From the Author** | The gist of each chapter, its key ideas, and the passages the author set apart. My own highlights and notes go here too. | Painted colour wash |
| **III · My Take** | What I made of the book. | Painted colour wash |

**Print** puts the index on one A4 sheet (the type shrinks to fit if a book has a long index). It can also print the passages you pin, or everything the author set apart..

## Three ways to see the wall

- **Room**: the 3D room (WebGL). Drag to look along the wall, scroll to step closer, double-click to step back. Hover over a book to see its label.
- **Cover Flow**: the iPod album-art browser, with books instead of records. Scroll, swipe or use ← →.
- **Catalogue**: a plain grid you can filter (reading, new, set aside, indexed) and sort.

The palette button (top right) sets the light (window sun, lamplight or candles; left, right or overhead; morning, noon or golden hour; dust in the beam), the wood, walls and floor, how many objects are on the shelves, the reading paper and backdrop, text size, rendering quality and motion. Settings are saved in the browser.

Keyboard: `1` `2` `3` switch views, `L` cycles the light, `/` or `Ctrl K` searches every indexed page, `Esc` closes things.

## Running it

It is a static site with no build step. Serve the folder with any web server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from the file system won't work, because the browser blocks ES modules loaded from `file://`.

To publish, turn on GitHub Pages for the branch (root folder). The empty `.nojekyll` file stops Jekyll from processing the site.

## Adding a book

1. **Catalogue entry**: add the book to `BOOKS` in `assets/js/data.js`. Give it a `look` (cloth, ink, accent and foil colours). `covers.js` draws an original "house edition" jacket from it, because the publishers' jackets are not reproduced. To use a photo of your own copy instead, add `cover: 'assets/covers/<id>.jpg'`. Set `size` to the real height, depth and thickness in metres; the room builds each book at that size.
2. **A place on the wall**: add `B('<id>')` to a shelf cell in `LAYOUT` in `assets/js/room.js`. A book with no place there still shows in Cover Flow and the Catalogue, and the console lists it as "not on the wall yet".
3. **Its pages** (optional): create `books/<id>.js` and set `content: true` in its catalogue entry. Use `books/almanack-of-naval-ravikant.js` as the template; the comment at its top describes every field. Books without a content file open with "uncut" pages.

Highlights, notes and bookmarks go on each chapter (`highlights: [{ text, colour, note, page }]`, `notes`, `bookmarks`). They show in tab II, in the index markers and in search, and you can print them.

## How it is made

- `index.html` is the shell. `assets/css/library.css` holds all the styles.
- `assets/js/app.js` handles views, preferences, routing (`#/b/<id>/<tab>/<chapter>`), opening books and keyboard shortcuts.
- `assets/js/room.js`, `room-props.js` and `room-textures.js` build the room: procedural wood, plaster, parquet, rug, books and objects; shadows, ambient occlusion, bloom, god rays and dust. The room only renders when something changes.
- `assets/js/flow.js` is Cover Flow, `catalogue.js` the grid, `opener.js` the 2D book-opening animation, `reader.js` the open book and the print sheets, and `search.js` the search palette.
- `assets/js/covers.js` draws the jackets, spines, marbled endpapers and title pages.
- Three.js r187 is vendored in `assets/vendor/three/` (MIT licence included), so nothing loads from a CDN.

## About the content

The Almanack of Naval Ravikant is given away free by its author ([navalmanack.com](https://www.navalmanack.com)). Its chapter gists here are summaries in my own words. The few lines in quotation marks are short, are ones the book itself sets apart, and carry their page numbers from the free PDF edition. Reading progress comes from Apple Books.
