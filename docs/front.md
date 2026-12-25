# The calm view

Whoever opens the page meets the world, edge to edge: the place and the hour, one field to ask or go anywhere,
a shutter, and one quiet row for what the shelf offers. The instrument (header, rails, deck) is one button away:
`Camera`, top right. The choice is remembered in this browser (`localStorage.lumenFront` is `calm` or `camera`).

## Who gets which view

The decision is a few lines at the start of `<body>` in `dist/index.html`. They run before the first paint, so
nothing moves afterwards.

- **The instrument as the default again: one line.** `const first=true` becomes `const first=false`. Then the
  page is the old one, and the calm view comes with `?front` in the address and for whoever chose it.
- `?instrument` in an address gives the old page for that address, whatever was chosen. Tests of the
  instrument use it, or remember the camera before they open the page (`tests/instrument.py`).
- `?daily` keeps the instrument: the daily challenge is a photography task.
- Only the page of the streets has a calm view. The other pages are as they were.

## How it is made

A skin, not a second page. `html.front` says that the feature is on, `html.calm` that the instrument is put
away. `dist/front.css` hides the instrument under `.calm`; `dist/front.js` (shelf line `front`, always on)
fills the calm controls, and each of them presses a control of the instrument or calls a tool of the page.
A sentence in the field goes to `world.ask` (docs/ask.md). The finder fills the window while `calm` is set and
shows the sensor's frame while a photograph is exposed (`html.framing`).

While the graphics card still connects or compiles, the processor draws, coarser. The dock says
"Getting sharper…" for that time.

Tests: `tests/front.mjs` (fast, no browser), `tests/calm.py` (the real page at six windows, the tasks of a visitor).
