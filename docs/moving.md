# The moving picture

How a view that moves gets close to a finished exposure in 16 ms, which files do it, and which test holds each part. Read this before you add a solid, a material or a new kind of view.

A still sends dozens of rays through every pixel. A moving view can afford about one ray for every fifty pixels. So it never asks a ray for what is known without one.

## Five layers

| Layer | File | What it does |
| --- | --- | --- |
| First surfaces | `optics/sight.wgsl` | Draws the solids of the camera's tree as faces. Every pixel then knows exactly which surface it shows, and how far away. |
| Look | `optics/sight.py` cuts it out of `dist/viewfinder.wgsl` | Paints all that is a formula: colour, sun and its shadow, lamps, air, sky, clouds, and what level water and panes mirror |
| Light | `optics/recall.py` | Remembers the rest as light, which is radiance divided by look. Plans the few rays, and sends them where the memory knows least. |
| Kept picture | `optics/persist.wgsl` | Paints fewer points than it shows, at slightly other places each time, and moves the last picture along with the surfaces |
| Lens | `dist/iris.js`, `optics/motion.py` | Blurs near and far in layers |

The painter is cut from the ray kernel by a script, line by line. There is one text for both, so a change of a material changes the moving view and the still alike. If the text no longer fits, the script stops.

## Which view takes which way

| View | Way |
| --- | --- |
| Streets, landscapes, tables, and a place seen from the air | all five layers |
| The Earth without a place | painted, not a single ray |
| Studios, silk, flowers, macro, portrait | a coarse grid of rays, outlines and shadows from `dist/outline.wgsl` |
| A wet pane | the grid behind, the drops painted |
| Slides, and surfaces below 70 µm | the light or beam of the probe, moved along with the window |

`plans()` in `dist/gpu.js` decides. While the ray kernel still compiles, the painter shows the place with assumed light, so a first visit does not wait. `forward()` there keeps the order for the driver: what paints, then the kernel of the view that somebody has, then the guesses.

## From the air

Four things are different above the ground.

- **Lengths** are counted in units of 512 m. The memory holds half floats, and they end at 65,504.
- **The memory stands still with the Earth**, not with the horizon under the eye, which turns as one flies. A place keeps a frame of its own when the camera pulls back from one of its surfaces. The lens of the globe is shifted, and the last frame is read with the shift it had.
- **Clouds** move against the ground. High clouds and the ground under them share one point, so its distance is the one whose movement both have on average. The low clouds of a place have a map of their own, as fine as the eye can see them. Where they explain what a point shows, the picture moves with them, and else with the ground.
- **Water of a dry place** needs the mirrored view only where some of it is in sight.

Here the last frame of a flight is held against the finished exposure of the same view, at 768 × 512, of which 399 × 266 points are painted:

| View | Likeness |
| --- | --- |
| Whole Earth | 34 dB |
| Alps from 1,000 km | 45 dB |
| Lombardy from 20 km | 49 dB |
| Coast of Amalfi from 5 km, under clouds | 41 dB |
| Paris from 600 m | 30 dB |

Paris is lower because its windows and blades of grass are finer than a painted point. The still shows them one by one, the flight shows their mean.

## Rounding

Some graphics cards cut a number off when they store it as a half float. A mean over many frames then sinks a little with each one, by about 1 % in the end. `asHalf()` in `optics/halves.wgsl` rounds up or down by chance instead, and the mean stays where it is. Use it wherever a pass writes what it has read from the last frame.

## When you add something

- **A new type of solid** needs a shape in `shapeOf`, both in `optics/sight.wgsl` and in `dist/draw-lists.js`. Without one it is traced, but not painted.
- **A look must not depend on chance.** What a ray decides by a random number belongs to the light.
- **Do not trace in the painter.** Every further copy of the traversal costs a tenth of the compile time. `tests/pipeline.mjs` counts them.
- **Name what moves.** A surface has a name and a velocity. Without them the memory takes it for the ground behind.

## Check it

| Test | Holds |
| --- | --- |
| `frames` `world-frames` `slide-frames` `tracked-frames` | which passes run for each kind of view, and that nothing is dropped on the way |
| `first-visit` | a picture before the ray kernel is ready |
| `compile-order` | the painters first, the kernel of the place next, guesses last |
| `kernel-size` | no kernel larger than a first visit can wait for |
| `aerial-frames` | the passes from the air. With `DAWN_BACKEND=metal` also the pictures: likeness, place and light |
| `aerial-memory` | points of the round Earth are found again within .005 pixels, from orbit to a town |
| `kept` | on a graphics card: streets in motion against the still |
| `mirror` | the mirrored view holds every solid that level ground or water can show |
| `gpu-memory` | the bytes on the card |
| `device-parity` | the card against the processor, at rest and in motion |
