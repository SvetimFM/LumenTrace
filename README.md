# LumenTrace

A world in the browser, and the camera to look at it. Fly from orbit into a mapped city, say what should be there, get into a car, go into a house, or zoom from a street into a leaf and on to a proton. Lumen traces the light through real optics, on your own device.

[Open LumenTrace](https://svetimfm.github.io/LumenTrace/?continuum=1&v=0e2865b371bb) · [Play Nocturne](https://svetimfm.github.io/LumenTrace/nocturne.html) · [Rendering notes](https://svetimfm.github.io/LumenTrace/research.html)

## A world to step into · v30

[![Shibuya at half past eight in the evening, in the rain](docs/v30/shibuya.jpg)](https://svetimfm.github.io/LumenTrace/?city=tokyo&date=2026-06-14&hour=20.5&v=0e2865b371bb)

The page opens on the world itself, with one field and one row of things to do. Write where you want to be and what should be there: *Paris in 1900 at noon*, *London in the snow at dusk*, *put a red convertible in front of the arch*. The page understands plain English by itself. Only the name of a place that it does not know goes to [Nominatim](https://nominatim.org), and only when you ask for it. The microphone uses the speech recognition of your browser. **Camera** at the top right brings the whole instrument with its bodies, lenses and dials, which the rest of this guide is about. The page remembers which of the two you chose.

| | |
|---|---|
| ![Seats near the Arc de Triomphe: taxi, bus, bicycle, drone, glider, balloon](docs/v30/get-in.jpg) | ![London seen with X-rays](docs/v30/x-ray.jpg) |
| **Get in** beside the Arc de Triomphe | **Ways to see**: Westminster in X-rays |
| ![A green train at the platform of a tiled station](docs/v30/metro.jpg) | ![Green and red northern lights above the houses of Paris](docs/v30/northern-lights.jpg) |
| **Down to the metro** at Charles de Gaulle - Étoile | **Sky**: the northern lights of 10 May 2024 over Paris |

- **Get in.** Ride along in what passes, take the wheel, or be driven to an address. In Venice the taxi is a boat. Or go up as a gull, a drone, a glider, a small plane or a balloon.
- **Go inside.** The hall, the stairs, a flat and the roof of a house near you, where the house has them.
- **Down to the metro.** From the street to the ticket hall and on to the platform, by the stairs or in one step, in Paris, London, New York, Tokyo and Seattle. The entrances and names come from the map. What lies below, and the timetable, are made up from the dimensions that such stations have.
- **Meet somebody.** Tap a person to learn who it is, then follow or talk. Everybody is made up from the statistics of the place, and nobody real is meant.
- **Any year** between 1850 and 2100. A house appears in the year it was built, if the map knows it. What stood there before is assumed. Vehicles, lamps and clothes go along.
- **Make** and **Throw.** Draw a house on the ground, ask for ten boxes in a ring, take a thing in your hand and let it fall. What falls has the weight, the bounce and the sound of what it is made of.
- **Weather** and **Sky.** Rain leaves puddles and snow keeps the tracks of tyres. The Sun, the Moon, the planets and the stars stand where they are at that place and moment. Ask for the Milky Way, shooting stars or the northern lights, and the clock goes to a night that has them. [How the weather works](docs/weather.md)
- **Ways to see.** Heat, infrared, the eyes of a bee, a dog, a bat or an eagle, a flash of light on its way, X-rays, night vision, radio and polarised light.
- **Sound** comes from what is around you. It starts when you switch it on.
- **Made of.** Touch a thing to see its substance, down to the atoms.
- **Animals.** 117 species. Each city has those that live there in that month and at that hour. [More about them](docs/animals.md)
- **The city as it stands.** 114 famous buildings, and houses, roofs and trees that a laser measured from the air in Paris, Seattle, New York, London and Tokyo. [What is mapped, measured, estimated and invented](docs/city.md)

A place shows at once and gets better while you use it. On a first visit a browser has to compile the light for the graphics card, which takes from some seconds to a few minutes. Until then you can already look around and walk. The way of each picture to the screen is told in [docs/moving.md](docs/moving.md), the crowd and the traffic in [docs/life.md](docs/life.md), and what a sentence turns into in [docs/ask.md](docs/ask.md).

## A camera that behaves like one · v30

The viewfinder shows the whole sensor in its own shape: 3:2 for full frame, APS-C, 1-inch and Monochrome, 4:3 for Micro 4/3 and medium format. Photos, negatives, sequences, scale films and agent captures record that same frame. It stands upright in a tall window, and **C** turns the camera. In a wide window the controls stand beside the picture.

- **Focus.** Tap what should be sharp. The camera remembers that point in the scene and keeps it in focus while you zoom, orbit or walk, and all the way into macro. When the point leaves the frame, focus goes to what the focus square covers. **AF** stands beside the Focus value. Turn the dial and it shows **MF** until your next tap. Through a window the camera focuses on the view behind it. Hold **Alt** and tap for the glass itself.
- **Fixed lenses** focus where the middle of the frame is sharpest at the aperture you chose, instead of on the paraxial plane. For the Telephoto at ƒ/5.6 and 50 m the spot shrinks from 53 to 11 µm.
- **Native.** In **Performance & quality** the photo’s long edge can match the photosites of the body, up to 8256 × 6192. It is exposed in tiles. A device without room for it names the largest size it can hold.
- **Fill window** shows the middle of the sensor from edge to edge. Photos still record the whole sensor.

### Reproduce the camera checks

Run from the repository root. The browser checks use Playwright with Chromium and start their own server. `sensor-frame.py` also needs NumPy and Pillow. `focus.py` opens every destination and computes the blur of its subject from the thin-lens formula, with depths traced by the kernel. Its docstring lists the parts that can run alone. The browser traces on the processor. On a Mac, `GPU='--use-angle=metal --ignore-gpu-blocklist'` runs the finder and the photographs on WebGPU instead.

```sh
node tests/native-frame.mjs && node tests/glyphs.mjs
node tests/autofocus.mjs && node tests/subject-depth.mjs && node tests/focus-frame.mjs
node tests/approach-gesture.mjs && node tests/far-focus.mjs
node tests/lens-focus.mjs && node tests/dials.mjs
python tests/viewfinder.py
python tests/sensor-frame.py
python tests/focus.py
```

## [The measured Earth](https://svetimfm.github.io/LumenTrace/?continuum=1&v=0e2865b371bb) · v29

[![Clouds, coastlines and city lights over the Pacific and North America](dist/cards/earth.jpg)](https://svetimfm.github.io/LumenTrace/?continuum=1&v=0e2865b371bb)

The globe is path traced from measurements. The colours of land and sea, coasts, night lights and the clouds of 14 June 2026 come from satellites of NASA and Copernicus, and the relief comes from elevation tiles. [How it fits together, and what checks it](docs/earth.md) Press **Land here** to fly from orbit to eye level without a cut. **Escape** stops the descent where you are, and **Skip flight** goes straight to the ground. Devices that ask for reduced motion skip it too.

- The sky over a city follows the satellite clouds above it. One model of the air carries the view from the street to orbit, and it is checked against a full simulation of scattered light.
- Every place on Earth has its measured ground: 1.2 km everywhere, 10 m around the built-in places and around any pin that you choose. Finer grain, streets at night and slicks on the sea are invented and keep the measured mean.
- The survey adds 1.3 to 4.2 MB, and the land under a view some more. The camera starts without it, and keeps the earlier globe if it cannot load. A chosen pin fetches some 30 MB of Sentinel-2 pictures from a public archive, but not with a data saver, on a mobile plan or on a slow line. [What it asks and when](docs/earth.md#a-pin-that-you-choose)
- The first landing on a new device compiles the street shader, which can take more than a minute. Later visits usually reuse it.

[Data sources and processing](dist/credits.txt) · [Rebuild the survey](optics/earth-survey.py)

## The probe at every scale · v30

Zoom in on anything, and the picture always comes from a probe that could form it. Light works down to a field of about 40 µm, and like in a real microscope its detail ends at a quarter of a micrometre. There the colour drains away and an electron microscope takes over. Below 300 nm its beam crosses a thin foil and finds single columns of atoms. No lens forms an image inside an atom, so from half a nanometre on the view shows the density of charge that scattering experiments measure, down to the nucleus and its protons. Inside a proton it follows quarks and gluons as they split, to a field of 0.5 am. Nobody has seen further, and the zoom ends there.

| Insect wing · 100 µm · light | The same hair · 50 µm · light gives way | Bark · 20 µm · 5 keV electrons |
| --- | --- | --- |
| ![A hair on a wing in colour, soft at the limit of light](docs/probe/wing-100um.jpg) | ![Pale colour under a crisp grey hair with a bright edge](docs/probe/wing-50um.jpg) | ![Bundled fibres cross in a grey relief](docs/probe/bark-20um.jpg) |
| **Gold · 2 µm · 5 keV electrons** | **Gold · 3 nm · 300 keV electrons** | **Carbon atom · 0.3 nm · X-rays** |
| ![Rounded grains of gold with bright edges](docs/probe/gold-2um.jpg) | ![Columns of gold atoms in a close-packed net](docs/probe/gold-3nm.jpg) | ![A cloud of electrons around a bright nucleus](docs/probe/carbon-300pm.jpg) |
| **Gold nucleus · 29 fm · 2 GeV electrons** | **Inside a proton · 1.2 fm · deep inelastic scattering** | **The end of the zoom · 0.5 am** |
| ![A cluster of protons, some nearer than others](docs/probe/nucleus-29fm.jpg) | ![Points and clusters of quarks and gluons in an uneven glow](docs/probe/proton-1200am.jpg) | ![One quark and a softer neighbour in the dark](docs/probe/limit-500zm.jpg) |

- The line under the picture names the probe, its wavelength or energy, the smallest detail it resolves here and the particles in each pixel. It is there in orbit too. Click it for the whole table. It says which parts were measured, which come from a map and which this program infers.
- Between 70 µm and the lattice a surface has the nominal form of its material: fibres, grains or ice. Nobody has looked at that very spot. The address seeds the form, so a place always looks the same.
- Twenty-two materials have atoms of their own. Calcite, gypsum, hematite, silicon, polyethylene and the metals repeat published crystals atom for atom, and a test measures their bonds and densities. Fibres, glass, ice and bitumen have realistic bonds in an arrangement that is made up. [The list, and how to open each one](docs/materials.md#model-catalogue)
- **Model** brings the coloured drawings of earlier versions back. A shared link keeps your choice.

[What forms the picture, with every number and source](docs/materials.md#what-forms-the-picture)

## One camera from orbit to quarks · v27

[Open Seattle Gold](https://svetimfm.github.io/LumenTrace/?city=seattle&date=2026-06-14&hour=20.18&linkSeed=8322&at=WzEsODMyMixbWzEsNDA3MDQ1MTIwMiwwLCIwIiwiMCIsIjAiXV0sIjIwMjYtMDYtMTQiLDIwLjE4LDMuNjQsMC4wMjUsMC4xOCwwXQ&v=0e2865b371bb#v=WzEsWzM0LDgsMS4yNiwwLjAwOCwxMDAsNTQwMCwwLjE4LC0xLDAsLTEuMDY5Nzk5LDAuMDE1NDk5LDAsbnVsbCwwLDAsMCwtMS4xMDUyODgsMC4xMjk2NjgsMSwwLjE4LDAuMDI1LDAuNywwLjY0LDMuNjQsMCwxLDEsbnVsbCxudWxsLG51bGwsbnVsbCxudWxsLG51bGwsbnVsbCxudWxsLG51bGwsbnVsbCwwLjI3LDAsMS4zMzMsMCxudWxsLG51bGwsMSwxLDAsMC44XSxbLTEyNC45MTYxNDksMS42MiwtMjMzLjIxMjU4NV0sW1stMTI2LjE2MTU3MywxLjYwNDI3NiwtMjMyLjUzMDU5MywwLjE2LDAsMywtMS4wNjk3OTksMC4wMTMsMCw0LDIuNV1dLFtdLDEsbnVsbF0) and press **F**. The sphere over the waterfront is already in the centre of the frame. Choose **Earth → Quarks**, set **12 seconds** at **24 fps** and press **Render film**. Try **Loop to Earth** to make the last frame match the first.

### Pick your own subject

1. In free shoot, choose **Macro** and tap a surface, or zoom in over it with the wheel or a pinch. Try bark in the [grove](https://svetimfm.github.io/LumenTrace/?field=alpine&spot=grove&seed=8322&v=0e2865b371bb), silk in [Nocturne](https://svetimfm.github.io/LumenTrace/nocturne.html?v=0e2865b371bb), or an object you placed in a city. A sky ray has no surface to follow.
2. Keep zooming to pass from the lens to the microscope. Pan to pick a different site. Zoom back out through the microscope to resume the camera. In a mapped district with a zoom lens, pull back past 6 mm to lift off.
3. Choose **Film** on the surface or in the microscope. **F** and **Sequences → Scale film** use the centre of the frame when there is no locked selection. Choose any two available stops, in either order. **Return trip** retraces the same path. **Current view** preserves the microscope framing.
4. Preview and save a silent MP4 or WebM. The browser renders each frame locally and holds the scene at one instant. Use a small draft to try the route before rendering a long take. Available encoders depend on WebCodecs support. The controls offer 1–60 seconds, 12/24/30 fps and up to 1920 pixels on the long edge.

**Where the model begins.** The camera picks actual scene geometry. A procedural transition connects the last resolvable surface to representative optical and material models. A gold finish leads to a lattice and gold-197, bark leads to cellulose and carbon-12. Some finishes use labelled proxies. The last field is 0.5 am across. **Loop to Earth** is an artistic transition from a luminous quark to the globe. Choose it there to begin another exploration, or enable it on an Earth-to-quarks film.

Earth starts are available for mapped ground cameras and linked gardens. Standalone studios and generated landscapes start at the camera, standalone slides at the microscope. Private textures and live cloth simulation history stay out of shared links. The [WebMCP camera guide](docs/webmcp.md#film-one-surface-across-scales) includes a reproducible Seattle shot.

<details>
<summary>Check the camera, transitions and decoded video</summary>

Use the checked-in WASM builds or rebuild with `bash optics/build.sh`. The browser tests use Playwright, Chromium and FFmpeg. Set `CHROMIUM` to your browser executable if needed.

```sh
node tests/observation.mjs
node tests/slide-observation.mjs
node tests/orbit-observation.mjs
node tests/ground-zoom.mjs
node tests/scale-film.mjs
node tests/journey-film.mjs
node tests/scale-path.mjs
python tests/webmcp.py
```

</details>

## [From a leaf to a proton](https://svetimfm.github.io/LumenTrace/drop.html?slide=6&seed=8322&scale=molecule&v=0e2865b371bb) · v26

Start in [Maple grove](https://svetimfm.github.io/LumenTrace/?field=alpine&spot=grove&seed=8322&v=0e2865b371bb). Double-click the trunk just left of centre, choose **Micro**, then scroll or pinch. Follow a strand of cellulose down to a single carbon site. Keep going through the glowing centre of the atom. Inside the nucleus, one proton in the centre marks the rest of the trip.

| Cellulose fibres · 180 nm | Cellulose chain · 2.4 nm | Carbon orbital · 310 pm |
| --- | --- | --- |
| [![Bundles of cellulose](docs/depth/nano.jpg)](https://svetimfm.github.io/LumenTrace/drop.html?slide=6&seed=8322&scale=nano&view=model&v=0e2865b371bb) | [![The selected carbon in a sugar ring](docs/depth/molecule.jpg)](https://svetimfm.github.io/LumenTrace/drop.html?slide=6&seed=8322&scale=molecule&view=model&v=0e2865b371bb) | [![Section through a selected orbital](docs/depth/atom.jpg)](https://svetimfm.github.io/LumenTrace/drop.html?slide=6&seed=8322&scale=atom&view=model&v=0e2865b371bb) |
| **Carbon-12 nucleus · 13 fm** | **Proton · 2.6 fm** | **Quarks and gluons · 0.65 fm** |
| [![Nucleus with the selected proton highlighted](docs/depth/nucleus.jpg)](https://svetimfm.github.io/LumenTrace/drop.html?slide=6&seed=8322&scale=nucleus&view=model&v=0e2865b371bb) | [![Proton cutaway](docs/depth/proton.jpg)](https://svetimfm.github.io/LumenTrace/drop.html?slide=6&seed=8322&scale=proton&view=model&v=0e2865b371bb) | [![Two amber and one blue valence markers](docs/depth/quarks.jpg)](https://svetimfm.github.io/LumenTrace/drop.html?slide=6&seed=8322&scale=quarks&view=model&v=0e2865b371bb) |

Click any frame to open that view. These six are drawings, which now open with **Model**. They follow one [leaf slide](https://svetimfm.github.io/LumenTrace/drop.html?slide=6&seed=8322&v=0e2865b371bb) through the shipping WASM renderer. Each printed distance is the modelled width along the long edge. Try [water and oxygen](https://svetimfm.github.io/LumenTrace/drop.html?slide=4&seed=8322&scale=molecule&v=0e2865b371bb), [silica and silicon](https://svetimfm.github.io/LumenTrace/drop.html?slide=2&seed=8322&scale=molecule&v=0e2865b371bb), [chitin](https://svetimfm.github.io/LumenTrace/drop.html?slide=8&seed=8322&scale=nano&v=0e2865b371bb), [silk](https://svetimfm.github.io/LumenTrace/drop.html?slide=1&seed=8322&scale=molecule&v=0e2865b371bb) or a [gold lattice](https://svetimfm.github.io/LumenTrace/drop.html?slide=2&material=5&seed=8322&scale=molecule&v=0e2865b371bb).

- Scroll, pinch, use **+ / −** or drag the scale slider. Select a named stop to centre its subject. **End** goes to the last field, **Home** resets the slide and **Esc** returns to the camera.
- The slide keeps its original structure as it enlarges. The surface address seeds a representative model for that material. Below optical resolution, drag to reframe the model. The slide underneath stays put. **Share** preserves both positions. **Capture** saves a 1,920-pixel long edge to Gallery, including the local return camera when available.
- Optical relief uses the microscope path tracer. The deeper drawings use procedural relief, ray intersections, orbital functions and analytical cutaways. They share the worker, lamp controls, progressive linear film and export pipeline. Only overlapping scales render two representations. The last stop holds its frame instead of generating another layer.

### How to read the drawings

This is what **Model** shows: false-colour models with nominal scales. The selected material and site determine which representation appears. The smaller structures are illustrative examples, without a measured chemical map of the larger object. Atom radii and bond thicknesses are chosen for legibility. The molecular drawings omit bond order and most hydrogens. Water includes its hydrogens.

Brightness in the atomic view represents slices through selected screened orbitals, with an enlarged marker for the unresolved nucleus. The curved tracks show classical positive probes at two illustrative energies. Each isotope uses its own proton and neutron counts. Their packing is schematic. Inside the proton, two amber markers and one blue marker stand for the net up, up and down valence content. The surrounding patterns suggest gluons and quark–antiquark pairs. Their shapes and positions carry no quantitative meaning. From a field of 0.65 fm on, the drawing stays the same. That is a framing choice and gives no estimate of a quark’s size.

Background reading includes [orbital probability](https://openstax.org/books/university-physics-volume-3/pages/8-1-the-hydrogen-atom), [Rutherford scattering](https://www.ub.edu/hcub/hfq/sites/default/files/RUTH1911.pdf#page=4), [isotopes](https://www.ciaaw.org/isotopic-abundances.htm), [nuclei](https://www.energy.gov/science/doe-explainsnuclei) and [quarks and gluons](https://www.energy.gov/science/doe-explainsquarks-and-gluons).

### Reproduce the scale checks

Run from the repository root. Pass an existing directory to the first command to write the six 640 × 380 RGBA frames above. The browser test uses Playwright and Chromium.

```sh
node tests/depth.mjs
node tests/slide-links.mjs && node tests/micro-progression.mjs
python tests/depth-browser.py
```

## [Into the bark](https://svetimfm.github.io/LumenTrace/?field=alpine&spot=grove&seed=8322&v=0e2865b371bb) · v25

Try the trunk just left of centre in Maple grove. Double-click or double-tap, or choose **Macro** and tap the bark. The readout gives the field size along the long edge at the selected point. Scroll, pinch or tap **+** to look closer. **Back** or **Esc** restores the camera you came from.

| 86 mm lens at eye level | 407 mm across | 36 mm across | 4 mm across |
| --- | --- | --- | --- |
| ![Conifer in a clearing](docs/inspection/Bark0.jpg) | ![Bark in shade](docs/inspection/Bark1.jpg) | ![Bark plates](docs/inspection/Bark2.jpg) | ![Fine fissures](docs/inspection/Bark3.jpg) |
| ![Branches of the same tree](docs/inspection/Foliage0.jpg) | ![Blade in front of the trunk](docs/inspection/Foliage1.jpg) | ![Light through a blade](docs/inspection/Foliage2.jpg) | ![Veins on its surface](docs/inspection/Foliage3.jpg) |

Each row follows a single world-space hit through a generated conifer stand, seed 8322, at 16:48 on 15 June. The two starting rays aim a metre apart vertically at the tree. These are eight-sample renders from the shipping WASM engine. The [fixture](tests/inspection-fixture.mjs) is independent of the Maple grove preset.

- **Travel.** In the ground camera on Earth and in the 3D worlds, the ideal zoom follows the pointer through 135 mm, then moves the eye along the selected ray. A lens already set longer starts its approach there. A fixed lens walks towards the pointer up to its shortest focusing distance. From there, as with the Macro tool, its iris closes and an ideal pinhole camera takes over. The lens dial retains its full 6–2,400 mm range. Aerial descent and swimming keep their own controls.
- **Optics.** The camera stops short of the surface and traces a progressively narrower field. Every pixel gets its own ray. Closer than 8 cm, deep focus looks through a macro lens and then through microscope objectives, with the aperture and the diffraction of real ones. From farther away it is an ideal pinhole. Choose **Lens DOF** or adjust the aperture or focus dial to restore lens blur. Auto exposure uses a bounded spot reading from the selected patch where available. Manual exposure keeps the photographer’s settings.
- **Scale.** Bark, mineral grain and foliage gain procedural detail as the projected footprint shrinks. At the local precision limit, typically a 4 mm field near the district origin, zoom in again or choose **Micro**. The microscope generates a specimen from the material and location. Its internal structure is a simulation. Returning puts you back on the same surface. Gallery keeps the return camera locally. Public links retain the close-up and return to the destination’s start.
- **Preview.** During movement the renderer still budgets fewer rays. Once stationary, the CPU can reveal higher-resolution centre rows while WebGPU compiles. A sufficiently equipped desktop can use up to 2,073,600 pixels on that path. A draft never contributes to the finished photograph.

### Reproduce the inspection checks

Run from the repository root. Supply an existing directory to the first command to write the eight 700 × 360 RGBA frames. The browser test uses Playwright and Chromium. Device parity uses Dawn with a Vulkan adapter.

```sh
node tests/inspection.mjs
node tests/canopy-inspection.mjs && node tests/nature.mjs
node tests/focus-preview.mjs && node tests/inspect-output.mjs
python tests/inspection.py
node tests/device-parity.mjs pin-macro pin-forest pin-night pin-road pin-window pin-sea pin-arid pin-tundra
```

## [WebMCP camera](docs/webmcp.md)

An agent can scout [Glass Tide](https://svetimfm.github.io/LumenTrace/glass.html?v=0e2865b371bb), stage lights and props, pull focus, or film a descent from orbit. Ten browser tools expose the camera, clean preview frames, JPEG, PNG, DNG and silent WebM or MP4 capture. The renderer samples a fixed timeline even when frames take seconds to develop. [Try a four-second tracking shot](docs/webmcp.md#a-reproducible-camera-move) or [connect a desktop MCP client](tools/README.md).

## [Earth at eye level](https://svetimfm.github.io/LumenTrace/?continuum=1&v=0e2865b371bb) · v24

Pick a point on Earth, descend and press **V** to land from the aerial camera. On undeveloped ground, **Shuffle** scouts nearby positions. It tests sightlines against the slopes and trees, looking for side light, a visible shore, a grove or a reflection on the sea. It keeps your lens and the landscape. Use **Undo** to return to the last composition. Press **K** to pick up June’s letters at any time.

| Before | After |
| --- | --- |
| ![A distant track triggers a paved plaza with scattered planters](docs/earth-ground/track-before.jpg) | ![The same dawn light passes between trees over uneven soil](docs/earth-ground/track-after.jpg) |

Both photographs use the built-in camera at 04:15 on 15 June, 6 mm, f/4, heading 069°, 1.62 m above the surface. This controlled test combines the bundled Lake Kawaguchi elevation field with a single invented 3 m track 400 m east of the camera. The trees are simulated. In the preceding release, 13,022 of 13,312 lower-frame test rays hit generic pavement and the scene contained 14 planters. In v24 the same rays hit terrain and vegetation, with zero planters. Removing the track gave the same counts.

- **One surface.** [The terrain builder](dist/earth-ground.js) samples local elevation on a 16 m grid, then joins the perimeter to coarser rings reaching about 36 km. The grid spacing describes the mesh. Source elevation can be much coarser. Ground movement and autofocus use the same triangle diagonals. Roads, water and buildings keep local level foundations. The open ocean uses a curved surface and animated swell normals.
- **One place.** Low flight and landing share an in-memory map request. The six city starts are bundled. For other selected pins, flying below 2 km or landing can send tile requests to OpenFreeMap and AWS, and requests for satellite pictures to Element 84 and AWS. Elevation, vegetation and architecture can be inferred where coverage is partial. If both providers fail, a labelled generated landscape stays explorable. A private Gallery replay can reuse cached tiles. After a reload it can show generated terrain until you explicitly select the point again or land.
- **One budget.** [Local cover](dist/land-cover.js) limits trees and street furniture to suitable patches. Custom pins keep their terrain when turning. The renderer reuses split buffers when building the ray traversal tree. With identical input primitives, an alternating Node benchmark on one host reduced median construction time from 119 to 81 ms on a 24,783-primitive landscape and from 50 to 38 ms on Seattle. The resulting trees were byte-identical. These timings exclude rendering and network requests.

### Reproduce the ground checks

Run from the repository root. Python browser checks need Playwright and Chromium. For CPU and GPU comparison, the `pin-` cases is in [device-parity.mjs](tests/device-parity.mjs).

```sh
node tests/earth-ground.mjs && node tests/land-cover.mjs
node tests/scout.mjs && node tests/walk-ground.mjs && node tests/pin-flight.mjs
python tests/pin-flight.py
# With Dawn and a Vulkan adapter
node tests/device-parity.mjs pin-road pin-night pin-forest pin-window pin-arid pin-tundra pin-sea
baseline=$(mktemp -d)
git archive 86eeace dist | tar x -C "$baseline"
node tests/ground-bvh-benchmark.mjs "$baseline/dist"
```

## [Six frames for June](https://svetimfm.github.io/LumenTrace/?story=june&v=0e2865b371bb) · v23

Your sister has been living at a lunar observatory for eleven years. This morning she sent six requests. One asks you to photograph a bell that your father insisted was at the bottom of a lake.

Open **Story** or press **K** from Earth or the camera. Visit in any order, follow the light, and take a photograph. A matching frame unlocks June’s reply. You can hide the hints, leave the story or come across the installations on your own under **Explore → Worlds**. Choose your favourite of the six to hang in the centre of the Pavilion. Walk through a print to step back into that moment.

| [The second bell · Mirror Lake](https://svetimfm.github.io/LumenTrace/alpine.html?field=alpine&seed=8322&installation=june&date=2026-06-14&hour=20.45&v=0e2865b371bb) | [A private eclipse · Red Narrows](https://svetimfm.github.io/LumenTrace/canyon.html?field=canyon&seed=7396&installation=june&date=2026-06-14&hour=18.92&v=0e2865b371bb) |
| --- | --- |
| ![Three lamps reflected in rippled water](dist/june-lake.jpg) | ![A lamp seen through a brass ring](dist/june-canyon.jpg) |

**Explore → Above and below** puts the same district on two scales. Fly over the waterfront in Seattle, then find a railing that follows the line of the piers. Try the other five cities in either order. A flyover counts from 350 to 1,000 m, a street shot below 10 m. Keep the camera within 320 m of the district centre along both map axes. A custom pin stays out of the assignment.

Both contact sheets come from this browser’s Gallery. A retake replaces the previous selection. Deleting it brings back the previous matching frame if one survives. Clearing site storage also clears the collection. Shared setup links for the installations include the editable lights and objects. They carry no personal photographs.

### What changes while you move

- **Earth** divides one film into strips across up to five WebAssembly workers. Compact devices stay on one worker. The coordinator builds each district once per geometry change, tracks the cost of orbit, atmosphere and ground separately, and retraces unfinished strips if a helper fails.
- **The WebGPU viewfinder** concentrates rays near the optical axis when reconstructing a lower-resolution moving frame. At a nominal 1,440 × 810 grid the detail profile can trace 1,268 × 714, saving 22.4% of the rays. Edge detail can soften during movement. Native, progressive stills and saved exposures use their regular grids.
- **The CPU viewfinder** starts with a lighter worker and can preview alternating pixels on the first draft. It drops unfinished drafts from a previous destination. No draft samples enter the developed photograph.

In two alternating Chromium runs per build, a 2.5-second drag at 1,040 × 730 produced the following mean canvas update rates. The test used an eight-core, 8 GB browser profile on a shared host. It counts visible canvas writes and traced pixel area. It excludes scanout and compositor time. Hardware frame rates will vary.

| Earth view | v22 updates/s | v23 updates/s | v22 MP/s | v23 MP/s |
| --- | ---: | ---: | ---: | ---: |
| Orbit | 19.35 | 24.75 | 0.684 | 1.534 |
| Seattle at 520 m | 18.90 | 24.90 | 0.124 | 0.316 |

### Reproduce the checks

Run from the repository root with Node and Playwright for Python. Set `CHROMIUM` to a local executable when needed. For a paired comparison, put the published v22 distribution in `../v22/dist`.

```sh
node tests/letters.mjs && node tests/city-pairs.mjs
node tests/cpu-preview.mjs && node tests/motion-grid.mjs
python tests/letters.py dist
python tests/earth-pool.py dist --rounds 5
python tests/earth-drag.py ../v22/dist dist
```

The CPU preview check also switches between Quay and Alpine during a wet draft and compares each settled film with a cold WASM render. The pool test compares image hashes and raw DNG bytes between one and five workers. It also interrupts an exposure and simulates helper failure. To compare moving frames against Native on Vulkan, set `DAWN_MODULE` to the installed webgpu package’s index.js and run `FULL=1 node tests/motion-grid.mjs`. The full run also compares spectral photographs through the pane before and after direct city and terrain motion. The wet preview itself does not use temporal reprojection.

The two installation photographs above were rendered through Lumen’s WebAssembly camera. These commands write 8-bit RGBA frames to `/tmp/alpine.rgba` and `/tmp/canyon.rgba`.

```sh
JUNE=1 TUNE='{"hour":20.45,"pitch":0.1}' node optics/expedition.mjs alpine 0 720 432 16
JUNE=1 TUNE='{"hour":18.92,"target":[0,1.62,-3],"yaw":0}' node optics/expedition.mjs canyon 0 720 432 12
```

## [Scene controls and city weather](https://svetimfm.github.io/LumenTrace/quay.html?v=0e2865b371bb)

At [Glass Quay](https://svetimfm.github.io/LumenTrace/quay.html?v=0e2865b371bb), try **World → Weather → Snow**. Add a light in **Objects** and drag it along the street. Open **Explore → Studio → Rain Glass** to photograph the scene through a wet window. Press **J** to return.

Both WebAssembly and WebGPU now follow reflections back through the pane, trace a finite solar disk in district stills, and resolve overlapping drops as connected liquid. Direct sunlight focused by curved drops remains a separate native experiment.

- In **Objects**, drag the red **X**, green **Y** or blue **Z** handle to move the selection along one world axis. An axis pointing into the camera gets a diagonal handle. A minus sign indicates a reversed handle near the edge. Drag elsewhere to move freely. Undo restores the whole gesture.
- In a mapped city, choose **Street → Weather**. In Glass Quay and Tidal City, use **World → Weather**. Choose Mist, Rain, Snow or Showers, then set Intensity and Wind. Press **P** to play or freeze, or scrub Moment. Wetness and Haze set the underlying conditions even with weather off.
- Press **3** in a street for the weather. Tap a picture to change the sky. **Now** brings the weather that is there at this moment, with its date and hour. **The day you were born** brings any day since January 1940, and its 24 hours stand below as a ribbon on which you drag the hour. Both come from [Open-Meteo](https://open-meteo.com) (CC BY 4.0) and nothing is asked before you press. Only the day and the coordinates rounded to a tenth of a degree are sent. A shared link carries the hours with it, so whoever opens it sees the same rain. Run `node tests/weather-now.mjs` to check it against the weather station of Tokyo.
- Select **Shuffle** beside Explore or press **N** for a new camera position in a mapped street, a new seed in a generated world, or a new studio composition. Use **J** to return. The loading screen stays up until the first destination frame. A worker preview can appear while WebGPU compiles.
- The renderer samples wind-driven precipitation on intersecting vertical planes within 10 metres of the camera. The first visible surface clips it. This approximates nearby rain and snow without simulating shelter, accumulation or individual impacts. Showers vary with the seed and scene clock. Direct camera rays and saved exposures use the same model.
- Crown lobes, limb attachments and twig lengths vary by seed. Procedural normal maps on bark follow branch tilt, with separate relief for birch lenticels. Paving joints, aggregate and timber fibres use the projected pixel size to filter surface detail.

Run `node tests/weather.mjs`, `node tests/canopy.mjs` and `CHROMIUM=/path/to/chromium python tests/scene-controls.py` from the checkout. With Dawn and Vulkan configured, `node tests/device-parity.mjs weather quay alpine` compares small WASM and WebGPU exposures.

## Through the window · v22

Frame a city or landscape and press **X → Studio → Rain Glass**. A wet pane appears 21 cm in front of the camera. The direction, time of day, lights and objects you placed stay with that view. Focus on a bead and look for the skyline upside down. Press **J** to return to the original camera.

Each pair below uses the same district and direction. Select a photograph to open that view. The right column uses the 100 mm macro lens at ƒ/11.

| District camera | Rain Glass |
| --- | --- |
| [![Red Narrows](dist/cards/canyon.jpg)](https://svetimfm.github.io/LumenTrace/canyon.html?v=0e2865b371bb) | [![Red Narrows through wet glass](dist/cards/rain-glass.jpg)](https://svetimfm.github.io/LumenTrace/rain-glass.html?through=canyon&v=0e2865b371bb) |
| [![Glass Quay](dist/cards/quay.jpg)](https://svetimfm.github.io/LumenTrace/quay.html?v=0e2865b371bb) | [![Glass Quay through wet glass](docs/windows/quay.jpg)](https://svetimfm.github.io/LumenTrace/rain-glass.html?through=quay&v=0e2865b371bb) |
| [![Mirror Lake](dist/cards/alpine.jpg)](https://svetimfm.github.io/LumenTrace/alpine.html?v=0e2865b371bb) | [![Mirror Lake through wet glass](docs/windows/alpine.jpg)](https://svetimfm.github.io/LumenTrace/rain-glass.html?through=alpine&v=0e2865b371bb) |
| [![Tidal City](dist/cards/estuary.jpg)](https://svetimfm.github.io/LumenTrace/estuary.html?v=0e2865b371bb) | [![Tidal City through wet glass](docs/windows/estuary.jpg)](https://svetimfm.github.io/LumenTrace/rain-glass.html?through=estuary&v=0e2865b371bb) |

### Where to look

- **Red Narrows and Mirror Lake.** Follow the broken ledges, drainage channels and rock layers across the canyon. At the lake, compare scree, reeds and layered trees along the near shore with the ridges across the water. Terrain detail follows the viewing direction. Imported height samples remain intact.
- **Glass Quay and Tidal City.** Walk a side street toward the water. The seed shapes blocks, canal crossings, docks and moorings. Look up for rooflines, balcony rails and sunshades, then down for the reflection of a street lamp in uneven water on the road. The façade and lighting changes also apply to mapped streets.
- **Rain Glass.** Under **Light → View**, choose **Here** for the location you entered from, or try one of the four generated views. A direct [Rain Glass](https://svetimfm.github.io/LumenTrace/rain-glass.html?v=0e2865b371bb) start looks into Red Narrows. Blue hour, Sunrise and Studio retain the v21 angular light maps for controlled comparisons.

### Photograph a bead

- **Liquid** lets you place a drop and scrub a repeatable 20-second timeline. Press **P** to play or freeze. Set Rain and Wet film to zero, add a 0.5 mm drop and a 3 mm drop, then compare water and glycerol. Lower Tilt to keep the large bead pinned.
- **Camera** lets you tap the curved surface to focus. Compare the tip of the drop with the pane next to it. Try 1/1000 s for a sharp rim and 1/30 s for a trail. A frame uses linear cap motion over at most 0.2 s. Sequences advance the simulation between exposures.
- **Light** controls the view. Live districts sample the lens for each photographic path. Tiny bright lights can take many samples to resolve. The low-sample preview smooths noise in areas of strong defocus. This filter leaves photographs and negatives untouched. In the three studio presets, Pupil → Auto can average direct background light across the iris when the pane is nearly face-on and in focus.
- **Share** preserves settings, time, seed and up to 32 placed drops. A mounted public view includes the parent camera recipe. Custom map pins stay local. The shutter and Gallery support 12-band exposures and DNG export.

### What the model resolves

[The liquid simulation](dist/meniscus.js) advances at 80 Hz. It balances downslope force against contact-line pinning and empirical drag. Mergers conserve cap volume, and a sliding drop loses volume when it sheds a satellite. The contact solver uses elliptical footprints. Two volume-preserving shears bend each larger cap for rendering. A separate draining wetness field records recent tracks. Quadratic B-splines supply the film height and slope along a trail. The wetness field is independent of cap mass, and the prescribed waves, contact angles, drag, absorption and dispersion are approximate. This is a photographic model with no calibrated free-surface fluid solver.

[Window assembly](dist/window-frame.js) gives the tracer a swept index of the wet surface and the district’s full static tree, moving geometry and lights. A path traverses air, liquid and a finite glass slab with Fresnel reflection, total internal reflection, dispersion and Beer–Lambert attenuation. On either side of the pane, it continues through the district using the same shutter sample, wavelength, throughput and remaining bounce budget. The [WASM adapter](optics/rain-glass.h) and [WebGPU assembly](optics/rain-district.py) use the existing [CPU](optics/transport.h) and [GPU](dist/rays.wgsl) transport loops. No street photograph or light probe is baked into the live view.

The live attachment spans a 128 mm square. On either side, each continuation ray takes the nearer district or pane hit. Rays can return through glass and liquid after a district reflection. Within overlapping drops the ray follows the connected liquid to the exposed surface or glass. Buried boundaries spend no bounce and the full distance in liquid determines absorption. The rim absorbs internal paths that leave the square.

District stills sample direct sunlight across a uniform disk with a 0.00465 radian angular radius. A bead can hide part of the sun and cast a soft shadow on a distant wall. Each camera sample shares one solar direction across wavelengths, bounces and shadow segments. Motion uses the centre direction. Sky, weather and some material highlights retain their existing central direction models.

With Wet film at zero, stills trace direct sunlight and lamp connections through the dry regions of the pane using Snell’s law. A sun ray emerges parallel to its original direction with a lateral shift. Lamps are sampled at their centres with a correction for the change in apparent size. Both connections check each air segment for blockers, account for Fresnel loss and absorption, and spend two interface events. These direct terms omit internal reflection orders. The renderer tests each connection against the swept bead geometry at the path’s shutter time. An isolated bead no longer changes illumination across the whole pane. A path touching a bead loses this dry contribution. Direct lighting through the curved liquid surface is still missing, so those regions can look too dark. During motion or with Wet film above zero, direct shadows still use district geometry alone.

The moving preview follows the stronger Fresnel branch. Stationary rendering samples both outcomes across paths. City architecture and vegetation are procedural, the bundled city starts use level ground and moored boats stay still. Atmospheric scattering, surface water and materials are approximations. A v21 seed can frame different scenery in v22.

### Reproduce the checks

- Run `node tests/window.mjs` to move an emitter behind a single drop, check inversion and exhaust the shared bounce budget. The reflector test requires identical films when adding a completely buried drop in either record order. Run `cc -O2 tests/window-return.c -lm -o /tmp/window-return && /tmp/window-return` for rear Fresnel sampling, occlusion, close and distant returns, connected drops across grid cells and grazing air gaps. Run `node tests/window-visibility.mjs` to test foreground occlusion and compare accelerated WASM with full traversal. Set `BASE` to an earlier SIMD binary for matched timing and exact film comparisons. Run `node tests/window-preview.mjs` to compare 8-sample previews to independent 240-sample references.
- Run `cc -O2 tests/window-lamp.c -lm -o /tmp/window-lamp && /tmp/window-lamp` for analytic dry-slab lamp checks. Run `cc -O2 tests/window-sun.c -lm -o /tmp/window-sun && /tmp/window-sun` for directional transmission, rim clipping, near-exit occlusion and terrain self-shadowing. Run `cc -O2 tests/window-cap-light.c -lm -o /tmp/cap-light && /tmp/cap-light` for moving bead clearance and grazing rays. The window and device-parity tests render lamp and sun fixtures, including displaced shadows on a wall and a rock face, remote beads and a bead moving during the shutter interval.
- Run `node tests/window-disk.mjs` and repeat with `SCALAR=1` for a fixed wall behind a bead against 256 independent angular samples. Run `cc -O2 tests/window-footprint.c -lm -o /tmp/foot && /tmp/foot` to compare transmitted solar irradiance with a clear annulus integral and test the experimental curved paths separately.
- Run `cc -O2 tests/window-candidates.c -lm -o /tmp/candidates && node tests/window-candidates.mjs | /tmp/candidates` to test which drops can send sunlight toward a receiver. This native experiment checks the swept index, verifies buried entries against the outer surface in double precision and compares sampling one drop with summing the recovered paths over 2,905 drops. The renderer still omits curved direct light.
- Run `cc -O2 tests/window-power.c -lm -o /tmp/power && node tests/window-candidates.mjs --pair | /tmp/power` to compare forward sunlight and a mixture of two rear-aperture samplers against an independent double-precision integral. Each exposed exit must agree within 0.5% when lit and yield zero in full shadow across seven moving-pane cases. Also checks reversed traversal, duplicate guides, a shared liquid path and an oblique exterior shadow. This native experiment excludes district geometry.
- Run `cc -O2 tests/window-fold.c -lm -o /tmp/fold && /tmp/fold` for the extended native finite-sun check. Six concentric detectors at 4 mm behind an isolated bead compare incoming rays, multiple inverse paths with a complementary aperture integral, and sampling the rear glass. The 16-ray statistics describe noise at individual points. This test can take several minutes.
- Run `cc -O2 tests/window-sectors.c -lm -o /tmp/sectors && /tmp/sectors` to compare point estimates under an equal rear-ray budget, including pilot rays. This native experiment checks 54 pairs of overlapping or disjoint sampling disks against analytic union area, then seven spherical-cap cases against an independent projected-solid-angle integral. Run `/tmp/sectors --require-warp` for 24 known solar paths through a moving, deformed drop. Check the differential map, sampling density and point irradiance against double integration over the contact. Keep assertions enabled (add `-UNDEBUG` for Zig with `-O3`).
- Run `cc -O2 tests/window-lobes.c -lm -o /tmp/lobes && /tmp/lobes` for disconnected solar images. Four stress points must pass 0.5% relative error on each of two shifted sequences and keep the per-ray coefficient of variation below 8. The moving-cap sweeps report paths outside the local ellipses separately from failures of full aperture support. Only actual reverse interface crossings contribute power.
- Run `cc -O2 tests/window-caustic.c -lm -o /tmp/caustic && /tmp/caustic > /tmp/caustic.pgm` to compare red irradiance on a 2.4 × 1.6 mm receiver. Left to right, the images show diameter sampling, 2D sampling with the same evaluation budget, and an independently sampled forward reference. Only the displayed strip compresses highlights. The sector, lobe and caustic tests isolate one bare bead and omit exterior shadows. They can take several minutes.
- Run `cc -O2 tests/window-flux.c -lm -o /tmp/window-flux && /tmp/window-flux` for reciprocal transmission, bead contact and a double-precision solar beam reference across five receiver planes. It also prints the missing curved direct power. The additional `/tmp/window-flux --require-direct` acceptance check **currently fails** because direct lighting omits that contribution. The window and device tests use a narrow synthetic beam near the bead edge to check actual sampled paths.
- Run `cc -O2 tests/district-ellipsoid.c -lm -o /tmp/ell && /tmp/ell` for distant wing intersections, shadow cutoffs and a million-ray sweep against double precision. Run `node tests/wing-distance.mjs` for stationary and moving silhouettes in both WASM builds. The additional `--require-convergence` target of 0.002 mean absolute coverage error at 64 samples **currently fails** for motion at 4 m/s. The measured error was 0.00344 at 64 samples and 0.00136 at 256.
- Run `node tests/landforms.mjs`, `node tests/understory.mjs`, `node tests/harbour.mjs` and `FULL=1 node tests/facades.mjs` for geometry. Use `node tests/meniscus.mjs`, `node tests/rain-light.mjs` and `node tests/rain-optics.mjs` for the liquid model and controlled lighting.
- Run `CHROMIUM=/path/to/chromium python tests/rain-glass.py` for mobile and desktop controls, Return, sharing, capture and DNG. Run `node tests/device-parity.mjs` with Dawn and Vulkan for film comparisons. Across 109 comparisons at 48 × 32 and one to four samples per pixel, the worst clipped linear RGB mean absolute error was 0.000060 on Mesa software Vulkan versus WASM. This measures implementation agreement. It does not establish physical accuracy or hardware performance.
- Use `sh optics/cards.sh` to rebuild the picker and social covers. For the other window photographs, run `node optics/rain-frame.mjs 900 80 '{"lightField":3}' | convert ppm:- -quality 94 docs/windows/quay.jpg`. Use 4 for alpine and 6 for estuary.

In the 64 × 36 opening view, four samples per pixel gave mean absolute linear RGB error of **0.0137 with Auto** and **0.1230 with Sampled** against a 512-sample reference. This small comparison uses a shared sample sequence. It measures low-sample error on one image. It does not establish general accuracy of the aperture approximation. In four separate 48 × 32 tests at four samples per pixel, the largest mean absolute difference between WebAssembly and software WebGPU was below 0.00007 after clipping linear RGB to [0, 1].

## LumenTrace v20 · Mobile and CPU rendering

Drag to look around, pinch to zoom and release to refine. Open the processor badge to see the live resolution and run **Test walk** on your device. **Speed** favors quicker movement. **Native** requests physical screen resolution within the device limits. The main camera’s photo dimensions and samples are controlled separately, so you can keep a fast preview and take a 3840 px photo.

- The [device profile](dist/device.js) uses screen, touch, core and memory hints locally. On a small phone or constrained device it starts at most two or three camera workers. Tablets and machines reporting four cores or 4 GB use up to four. A worker now reserves 56 MiB of WebAssembly memory, down from 71 MiB. The motion grid follows measured frame time.
- The [camera](dist/darkroom.js) keeps the newest pending pose and reuses buffers. Each worker times its strips to aim for about 12 ms of work between opportunities to switch views. During motion CPU geometry previews can trace alternating pixels and reconstruct the gaps along edges. Refinement and photo capture trace every pixel. Studio scenes use the same precomputed lighting values with less repeated math.
- Automatic WASM Detail previews have a ceiling of 0.32–0.42 MP on compact devices, 0.64 MP on the balanced profile and 1.2 MP on larger machines. Compact devices refine to 4 or 6 samples per pixel on Auto, balanced devices up to 8. Choose a fixed sample count for longer refinement. WebGPU allocates film as needed and releases it under a slide or orbit. Automatic WebGPU previews use up to 1.05 MP on compact devices and 2.10 MP on the balanced profile.
- Earth loads packed land and city masks and builds local maps off the UI thread where supported. The microscope can reuse the traced light from a wing while adjusting focus or aperture. A shutter press always starts a new exposure.

### CPU performance check

Run `python tests/mobile-performance.py ../v19/dist dist --rounds 2` with a separate v19 checkout. The test repeats the same 3.5-second Seattle drag in both orders with WebGPU and WebGL off. It counts writes to the visible canvas. First refinement runs from pointer release to the first complete full-grid sample, before the remaining samples accumulate.

Two-run means in Chromium with WebGPU and WebGL disabled. Each cell shows v19 → v20.

| Profile | Canvas fps during drag | First motion | First refinement | Refinement grid |
| --- | ---: | ---: | ---: | ---: |
| Phone · 390×844 at 3×, 4 cores, 2 GB | 15.0 → 31.2 | 364 → 79 ms | 4.97 → 1.42 s | 1170×1674 → 472×676 |
| Tablet · 1024×768 at 2×, 6 cores, 4 GB | 26.2 → 43.9 | 693 → 164 ms | 4.00 → 1.60 s | 1920×951 → 1136×562 |
| Laptop · 1280×800 at 1×, 4 cores, 4 GB | 22.5 → 54.1 | 221 → 60 ms | 2.31 → 1.72 s | 1280×535 → 1237×517 |

In the drag trials, the tablet’s first image took 1.01 → 1.69 s after navigation. Six additional alternating startup pairs (`--startup-only --profiles tablet --rounds 6`) gave medians of 968 → 895 ms with overlapping ranges. Startup performance was inconclusive.

These are browser profiles on a shared host. They emulate geometry, touch, core count and reported memory. Actual processors, thermals, battery drain, compositor timing and Safari performance require hardware tests. Preview resolution and the rays traced per moving frame differ across versions.

## Path tracing across scales

Drag Earth under the lens, fly down to a city or pull the silk in Nocturne. Motion spends fewer rays per frame. Hold the view still and the same instrument accumulates more samples. At the 350 m transition the camera keeps its heading, optical axis and projection scale. Macro approaches a planting from your side, and a wing pick retains the hit coordinates on the selected insect.

- [World coordinates](dist/spatial.js) convert orbital kilometres, rebased district metres and planting coordinates. The [world address](dist/continuum.js) retains seed, ancestry, time and weather. [Scene assembly](dist/scene-frame.js) supplies the district in orbital views and the geometry, lights and camera for the viewfinder, shutter and multi-frame sequences.
- [Film scheduling](dist/transport.js) allocates an adaptive motion grid and continuous sample indices for progressive and tiled exposures. An open microscope or Earth view pauses the covered camera and releases its extra workers.
- [WebAssembly](optics/render.c) and [WebGPU](dist/rays.wgsl) each implement the same path integration contract. The camera supplies rays and a sample budget. Geometry supplies the next intersection and scattering event. [Interface optics](optics/material.h) handle transmission, polarization, water, coated wings and rough facets.
- WebGPU accelerates supported main-camera views. Earth and the nine microscope slides run in WebAssembly, using the same compiled module as the CPU camera. Older WebGL preferences migrate to GPU first. On devices without WebGPU, moving images can be coarse while the CPU adapts to a complex view. Orbit uses an atlas at long range. A selected wing receives a sampled light field from the district. Other slides use a microscope lamp.

### Check the renderer

Run these from the repository root. The browser checks use Playwright with Chromium. Set `CHROMIUM` to a system browser if needed.

| Check | Coverage |
| --- | --- |
| `node tests/device.mjs` and `node tests/worker-lifecycle.mjs` | High-DPI budgets, motion reconstruction, latest-pose recovery, transferable buffers and pixel equality with the reference. |
| `python tests/touch-input.py` and `node tests/steering.mjs` | Touch and wheel input bursts, pointer capture, undo and joystick work per display frame. |
| `node tests/gpu-memory.mjs` | Persistent WebGPU buffers and history during motion, resize, cover, Native and capture. Requires the npm webgpu package. |
| `python tests/micro-device.py` | Phone capture, tablet refocus, inactive tabs and local rendering if the worker is unavailable. |
| `node tests/micro-residency.mjs` and `node tests/studio-setup.mjs` | Microscope reuse, invalidation, fresh exposures and studio tables. For byte comparisons set `LUMEN_REFERENCE` to v19’s dist folder. |
| `node tests/measured-earth.mjs && node tests/descent-air.mjs && node tests/landing-flight.mjs && node tests/orbit-photo.mjs` | Check the measured globe at known places, the air on the way down, the continuous landing and the buttons of a finished orbital photo. The first two need `@napi-rs/canvas`. |
| `python optics/earth-masks.py --check` | Rebuild and compare the packaged Earth masks in Chromium. |
| `python tests/unified.py` | Worker calls and visible motion and settled images on glass, a street, silk, Earth, cells and a wing. Also checks that covered views stop tracing. |
| `node tests/spatial.mjs` | 48 orbital and local camera matches, origin shifts, adjacent beds and wing coordinates. |
| `node tests/film-schedule.mjs` and `node tests/earth-motion.mjs` | Batch boundaries, frame budgets, cancellation, rapid drags and map residency. |
| `node tests/film-batches.mjs` and `node tests/micro-progression.mjs` | Linear sample sums and microscope preview, shutter and scalar/SIMD agreement. |
| `cc -std=c11 -O1 tests/material.c -lm -o /tmp/material && /tmp/material` and `python tests/material-gpu.py` | Independent checks on the CPU and GPU scattering laws. The Python check needs NumPy and wgpu-py. |
| `node tests/dawn.mjs` and `node tests/device-parity.mjs` | Compile all pipelines and compare linear exposures through the actual WebGPU and WASM camera APIs. Install the npm webgpu package and set `DAWN_MODULE` to its index.js. Image comparisons require a working Vulkan adapter or another backend selected through `DAWN_BACKEND`. |

## Explore

Press **X** or choose **Explore** in Earth orbit, the camera or the microscope. Search all destinations by name, subject or location. **Earth map** positions a geographic pin. **Explore** also reaches generated worlds, slides, studio subjects and the Pavilion. **Resume** closes the browser without moving your viewpoint.

The **•••** menu groups camera actions, sharing, the field guide and the daily challenge. **Escape** backs out of a nested panel or dismisses the active tool. **J** returns from a slide or retraces a camera move when Return is available. Discover remembers up to eight camera stops in this session. Selecting an older stop discards the later steps. A slide and the orbital view each sit over a camera stop and do not create their own history entries.

Run `node tests/navigation.mjs` for state checks and `python tests/navigation.py` for the desktop and touch journeys. Set `CHROMIUM` to your Chromium executable if needed.

## Field Light · v18

[Start in orbit](https://svetimfm.github.io/LumenTrace/?continuum=1&v=0e2865b371bb) · [Fly over Seattle](https://svetimfm.github.io/LumenTrace/?continuum=1&flyover=seattle&altitude=420&heading=32&v=0e2865b371bb) · [Walk into Pier Café](https://svetimfm.github.io/LumenTrace/?continuum=1&cafe=entrance&v=0e2865b371bb) · [Photograph the bee](https://svetimfm.github.io/LumenTrace/?continuum=1&cafe=bee&v=0e2865b371bb)

| Seattle waterfront from 420 m | The wing seen from the café |
| --- | --- |
| ![Aerial photograph of the Seattle waterfront in LumenTrace](docs/field-light/seattle.jpg) | ![The surface of a worker bee's left forewing under the simulated microscope](docs/field-light/wing.jpg) |

Hold **Q** to descend and **E** to climb. Try a low pass over [Paris](https://svetimfm.github.io/LumenTrace/?continuum=1&flyover=paris&altitude=430&heading=35&v=0e2865b371bb) or [Tokyo](https://svetimfm.github.io/LumenTrace/?continuum=1&flyover=tokyo&altitude=480&heading=80&v=0e2865b371bb). At low altitude, orbital photographs can see the same roofs, traffic and placed objects as the street camera. The Earth shutter downloads a JPEG and saves the frame in the local Gallery. **Reopen** recovers the pin, eye, clock, weather, heading and altitude. Private coordinates stay in the local recipe. Neither downloaded image contains the pin.

### What changed at each scale

- **Orbit.** [A local geometry query](optics/descent.h) converts a planetary ray into the district’s tangent frame in metres. An intersection can send another ray through the same integration loop. The top cloud deck, low clouds, local haze, lighting and surface reflections contribute to an exposure. The district takes over from the atlas below 4 km, with a blend at the map boundary. At 350 m the controls switch from the overhead globe to free flight.
- **Streets.** The six bundled maps build [what the map has](docs/city.md) of walls, roofs, ground and street furniture, and estimate the rest. [Whoever walks or drives there](docs/life.md) has a measured body or a published size, and a way that comes from the map. Generated terrain can stand in for locations outside the maps. Approaching the district brings the local geometry into the planetary path tracer.
- **Wings.** The camera and microscope share a vein layout. [The optical model](optics/wing-film.h) computes two-interface interference as the view angle and wavelength change. The thickness field and effective refractive index of 1.55 are illustrative. The [microscope](dist/wing-field.js) samples the installed scene above and below the selected point. A nearby roof can block the key light, and a flower can tint light coming through the membrane.
- **Performance.** The browser selects a SIMD128 WebAssembly kernel when available and downloads the scalar build otherwise. In one Node run, ten rows of a 1,280 × 582 café exposure at four samples per pixel took 3.72 CPU seconds with the scalar kernel and 1.72 with SIMD. This compares one worker on 51,200 samples. The browser can also dispatch compatible views directly to WebGPU.

### Photographing the waterfront

| Front door · 11 mm | Window seat · 18 mm | Through the glass · 1,050 mm |
| --- | --- | --- |
| ![The open entrance of Pier Café](dist/cards/cafe-entrance.jpg) | ![Flowers beyond the writing shelf](dist/cards/cafe-window.jpg) | ![A worker on the orange bloom](dist/cards/cafe-bee.jpg) |

These photographs show the same Seattle planting from different camera positions. Use **Views** on the waterfront to try the compositions or walk in through the door. Press **Space** to take a picture. Press **Z**, then click a wing through the window. On a phone, tap the microscope icon and then the wing. Change the numerical aperture or focus, compare the adult membrane with the illustrative pupal cells and press **J** or **Return** to recover your camera.

### What a ray can see

- The [planting hierarchy](dist/instances.js) groups up to eight fine meshes. The street, glass, plants, insects and furnishings share shadows, reflections and secondary light paths. The renderer selects beds by projected size and proximity. Distant beds keep coarse geometry. **Performance & quality** offers 5, 12 or 24 MiB for active plant buffers. These limits exclude the district, caches and worker memory.
- The [WebAssembly](optics/transport.h) and [WebGPU](dist/rays.wgsl) integrators sample scattering events and follow reflected or transmitted light. Curved leaves change silhouettes. Anisotropic highlights follow the grain of brushed metal. Enter Pier Café and selected shops in Glass Quay and Tidal City. The parallel-pane glass model omits lateral displacement.
- **Photo · light transport → 12 bands** samples wavelengths from 410 to 685 nm over four samples. Spectra and glass dispersion are estimated from RGB materials and lens data. The caustic map uses a reference wavelength. A simulated detector applies diffraction, coating flare, shot and read noise, saturation and quantization. **JPEG + DNG** keeps a 14-bit Bayer or monochrome negative in a 16-bit container. The profiles are uncalibrated. PFM preserves scene radiance before the detector and film processing.
- The orbital camera integrates a cloud layer between 3.3 and 7.5 km. A ray can cross from this layer to 3D district geometry. For a wing study, the microscope traces relief illuminated by a cached angular field at its centre. The probe uses 2,312 rays, two bounces and separate direct shadow tests. It is a local lighting approximation. There is no end-to-end ray from orbit to the microscopic relief. Isolated slides and the developmental comparison use bench lighting. All rendering runs on the device.

### Repeatable checks

| Test | Result |
| --- | --- |
| [District intersections](tests/descent.mjs) | Six city maps, synthetic terrain, five rotated views of a rebased light, object removal and strip replay. At 350 m the projected light centre stayed within 0.8 pixel of its analytical position at 112 × 80. |
| [Orbital Gallery](tests/earth-gallery.py) | [144 pose and clock checks](tests/earth-record.mjs). Reopening the camera in a new document reproduced identical JPEG and DNG bytes with 1,400 px and 1,920 px long edges. |
| [Wing lighting](tests/wing-field.mjs) | Adding a roof above the same wing blocked five of six direct sources in the test scene and changed the displayed microscope image by about 33 levels on a 0–255 scale. |
| [WASM fallback](tests/lens-kernel.mjs) | Identical linear RGB and 520 matching picks in five scenes. Set `LUMEN_SIMD_BENCH=1` to time the same interleaved strips. |
| [Orbit and return](tests/flight.py) | Keyboard and wheel round trips passed in Chromium. [60 camera poses](tests/earth-flight.mjs) matched across the 350 m transition. |
| [Pier Café and shops](tests/cafe.mjs) | 40 selectable wing points through glass. Entry and collision tests passed at nine generated storefronts. [Desktop and touch tests](tests/cafe.py) selected both forewings and restored the original camera. |
| [Wing coordinates](tests/micro-transport.mjs) | 541 mesh picks across all four wings. [512 slide links](tests/wing.mjs) survived encoding and decoding. |
| [Seattle, two camera origins](tests/light-field.mjs) | Identical linear RGB samples at 72 × 48 and four samples per pixel within each backend. Mean absolute difference between software WebGPU and WebAssembly was 0.0000294. |
| [Eight beds](tests/instances.mjs) | The test scene fit 2, 4 and 8 beds in 5, 12 and 24 MiB. The largest used 20,624,768 bytes for 135,888 primitives. Mean absolute RGB difference was 0.0000025 between backends and below 0.0000002 after a 192 m origin shift in WebAssembly. |
| [Off-camera shadows](tests/ground-shadow.py) | The plant reduced green light on a central strip by 41.6% under the sun and 34.7% under a placed lamp. Putting the lamp in front of the plant removed the shadow. |
| [Convergence](tests/transport-reference.mjs) | Increasing from one to eight samples per pixel reduced RMS log-radiance error by 68.4% on the Seattle test, 55.1% on the macro test and 52.6% on the glass test, relative to independent 32-sample frames. |
| [Negatives](tests/dng.py) | LibRaw and tifffile decoded files from all six simulated sensors. |

Run `node tests/instances.mjs`, `python tests/ground-shadow.py` and `python tests/spectrum.py` from the checkout. The Python comparisons use NumPy and wgpu-py. Browser checks use Playwright with Chromium. The DNG test also uses rawpy and tifffile. The orbital Gallery test uses Pillow. Run `python tests/earth-gallery.py` and repeat with `LUMEN_FULL_CAPTURE=1` to check both sensor sizes. One full-size replay crashed while other render tests were running. Both sizes passed in isolation.

**On an RTX 3070 Ti**, open the processor badge, apply the 8 GB preset, run **Test walk** and choose **Save report · JSON**. The report includes presentation times and resolution, plus GPU timings when supported. The 60 fps setting is a target. These checks used software adapters, so physical GPU performance remains unmeasured.

## Open-world controls

![Seattle under the clouds in LumenTrace](docs/convergence/orbit.jpg)

**[Open the globe](https://svetimfm.github.io/LumenTrace/?continuum=1&v=0e2865b371bb)** and choose your own starting point. Drag to rotate, scroll or pinch to change altitude, and tap to pin a location. **Earth map** lists Seattle, Tokyo, New York, Paris, London and Venice and accepts coordinates up to 85° north or south. Hold **Q** or scroll to descend from orbit. Use **E** to climb. **Land here** goes straight to the ground camera.

| Action | Camera controls |
| --- | --- |
| Move and look | WASD, Shift for speed, drag to look. On a phone tap Walk and steer with the left thumb. |
| Fly or return | E and Q adjust altitude, V toggles aerial view, O or the compass reopens Earth. J returns to the previous view. |
| Get closer | Select a visible flower or use **Macro** near a planting. **Track bee** follows a visiting worker. **Wing** opens the microscope. Press Z and tap a surface for more studies. |
| Photograph | Space or the shutter captures a frame. Use the layers button for sequences and the processor badge for quality and timing. |

**Run locally.** Extract the entire source archive. With Python 3.8 or newer, run `python launch.py` from the extracted folder (`py launch.py` on Windows). The launcher serves the prebuilt camera only on this computer and opens a browser. Close it with Ctrl+C. No package installation or compilation is needed.

| Waterfront | Worker bee | Forewing | Pupal model |
| --- | --- | --- | --- |
| ![Seattle promenade](docs/convergence/waterfront.jpg) | ![Bee on a flower](docs/convergence/bee.jpg) | ![Adult wing](docs/convergence/wing.jpg) | ![Developing wing at 128×](docs/convergence/cells.jpg) |

### What stays connected

- **Location.** [World addresses](dist/continuum.js) combine a root seed with a path of local frames. A signed integer offset and a power of two describe each step. This preserves tiny displacements when the street renderer moves its origin. Generators derive local seeds from the address. A change to the weather leaves the address intact.
- **Time and motion.** The views carry the date, hour, animation time, rain, wind and cloud setting. [Street flowers](dist/seasons.js) pass their positions and velocities to the 90 Hz [garden solver](dist/garden.js). The two views sample [one bee flight](dist/bee.js). The camera and detailed geometry follow the same moving subject. Returning keeps the current environment and restores the earlier camera.
- **Scale.** The globe is [measured](dist/earth-survey.js): the colours of land and sea, night lights and the clouds of 14 June 2026, with relief from elevation tiles. [Land tiles](docs/earth.md) and bundled city maps supply finer geographic context. Orbit, streets and specimens use scale-specific geometry. A selected bed shares its district with the close-up camera. The [wing model](dist/wing.js) shows adult membrane and microtrichia. Select **Pupal cells** for a separate illustration of the developing tissue.
- **Coverage.** Six city starts include local map extracts. Custom pins outside those areas and extended walks can request map and elevation tiles from OpenFreeMap and AWS, and custom pins satellite pictures through Element 84 and AWS. These services receive the requested area. If neither source is available for a new Earth landing, the camera labels the replacement landscape as generated. In mapped cities, building heights, shapes, materials, colours, street surfaces, shops, trees and street furniture follow OpenStreetMap as far as somebody has mapped them. The rest is estimated from mapped buildings nearby or from what is usual in the region. Tap a building and choose **Details** to see which is which. Interiors, traffic and people are simulated. Custom pins follow the ground underfoot. Buildings and roads use locally level foundations.
- **Persistence.** Shared setups reconstruct bounded addresses, camera parameters and supported edits. Gallery photos stay in the browser. The share panel omits setup links for private pins. Custom map coordinates, live traffic state and detailed contact histories are outside the shared model.

### Rendering in the browser

GitHub Pages serves static files. WebGPU and WebAssembly workers run on the device. The adaptive renderer spends more samples on areas that still vary. The moving view reprojects useful samples and rejects stale ones when a surface disappears. [How a moving view gets close to a still in 16 ms](docs/moving.md). Choose **Performance & quality → Viewfinder → Fine**, **Smooth** or **Off**. Fine protects fine alternating detail. The edge filter fades out by eight accumulated samples and never runs on saved film.

| Rendering check | What to look for |
| --- | --- |
| [Natural materials, previous build on the left](docs/convergence/nature.png) | Procedural normal maps resolve turf, bark fissures, broken stone and leaf veins. The shader filters detail below the pixel footprint. |
| [Light through tissue, previous build on the left](docs/convergence/transmission.jpg) | Thin petals and leaves transmit light. Portrait stills approximate subsurface scattering with thickness-dependent RGB attenuation and sampled spatial diffusion. The interactive preview uses a cheaper approximation. |
| [Window studies](docs/convergence/rooms.jpg) | Eight seeded room layouts include kitchens, lounges, bedrooms, workspaces, galleries, bookshops, cafés and diners. Adjacent panes share furniture, lighting and parallax. Background rooms are window studies. One can walk into Pier Café, into selected shops of generated streets and, in the mapped cities, through the door of every shop, church, station and office that is open. |

### Photograph and build

**Sequences** combines 3–25 frames in scene-linear radiance. Choose a **Focus stack** to hold the subject still, **Long exposure** for a sampled 0.1–30 s interval, or **Camera path** to set midpoint and final pan, tilt, push and focus. Develop with white balance, exposure, tone and film controls. Export JPEG, DNG, a floating-point PFM of the simulated light, or a ZIP of JPEG frames with the camera program. PFM stores simulated RGB radiance before tone mapping.

In a street or landscape, choose **Objects → +**. Add an arcade, truss, tower, atrium or canopy. Change the seed, module count, rise and finish. **Model** fits the structure in the frame. **Ground** builds at architectural scale. Or choose one of the 351 things of the catalogue, from a tulip chair to a market stall, at its real size. Add lettering or lamps, then share the setup to reproduce the scene.

Wind bends foliage, cloud layers move, gulls respond to the camera and apartment and shop lights follow daily schedules. Mirror Lake and Red Narrows reconstruct water levels from a seeded daily precipitation, snowmelt and drainage model. These are local simulations. Time advances during playback and sampled exposures.

### Verify the build

- `node tests/continuum.mjs` exercises deep address arithmetic, origin shifts, sharing and return. Run `node tests/seasons.mjs` to check water balance, walkability and the street-to-macro handoff.
- `python tests/convergence.py` uses Playwright and Chromium to land, enter a nearby planting and inspect a worker bee at desktop and phone viewport sizes, reopen a linked wing and save a focus stack. Pass a staged site directory as its argument. Set `PREVIEWS` to a directory to record screenshots.
- `python tests/explore.py` checks free flight, a city change, a pin without a map provider, privacy and return. `node tests/roam.mjs` and `node tests/beds.mjs` check city and field ancestry, clocks, tile continuity and flower picking.
- `python tests/creator.py` starts the local launcher, places a generated truss, reopens its setup in the same tab and a fresh document, and verifies the linear image and frame downloads for both long exposures and camera paths.
- `python tests/fidelity.py` compares the adaptive WebGPU Auto preview with a fixed 16-pass reference. On one 128 × 80 alpine frame, Mesa llvmpipe averaged 11.91 primary samples per pixel, a 25.5% reduction. Mean absolute error in clipped linear RGB was 0.000256. This measures sample count and image error. For frame rate on your hardware, use **Performance & quality → Test walk**. The target is 60 fps.

## Living Drop · v14

[![Diatoms, algae and a radiolarian suspended in Living Drop](dist/cards/drop.jpg)](https://svetimfm.github.io/LumenTrace/drop.html)

Choose **Micro → Living Drop → Swim**. On a touchscreen, steer with the thumbstick, drag to look and hold the arrows to change depth. On a keyboard use WASD, E to rise and Q to descend. Tap a moving organism and choose **Track** to follow a point and refocus. Drag to release it. **Slide** opens a living-water study.

- **Views** frames the [diatom disc](https://svetimfm.github.io/LumenTrace/drop.html?viewpoint=1), [silica shell](https://svetimfm.github.io/LumenTrace/drop.html?viewpoint=2), [Far Meridian transfer tube](https://svetimfm.github.io/LumenTrace/orbit.html?viewpoint=1) and nine other compositions. Undo restores the previous camera.
- **Micro** also opens eight procedural slides, including [living water](https://svetimfm.github.io/LumenTrace/drop.html?slide=4) and [pollen](https://svetimfm.github.io/LumenTrace/drop.html?slide=7). Share carries the slide position, angle, magnification, seed and motion phase. These studies are artistic interpretations. Living Drop distances use relative units.
- Explore groups Discover, Earth, Worlds, Micro and Studio. **Link seed** keeps a common seed as you travel. **Return** retraces your path. The ideal lens spans 6–2,400 mm.
- Run `node tests/drop.mjs`, `node tests/follow.mjs`, `node tests/slide-links.mjs`, `node tests/viewpoints.mjs` and `node tests/meridian.mjs` to check the habitat, focus tracking, links, cameras and station geometry.

## A walk through the prints

[![The Pavilion reflected in a shallow pool under a ringed planet](dist/cards/pavilion.jpg)](https://svetimfm.github.io/LumenTrace/pavilion.html)

[The Pavilion](https://svetimfm.github.io/LumenTrace/pavilion.html) is a circular gallery and a camera location. Press X and choose The Pavilion under Discover. Click a print or walk into it with WASD. Take a shot with Space. Use J to retrace a passage. The six latest shots on this browser and origin hang opposite the entrance. Reloading the page restores the roll from IndexedDB when storage is available. Download anything irreplaceable. The plates are sampled by the ray tracer, so they also appear in reflections. Photos of the hall record what was on display at the time. A new visit uses your current roll.

- Z and a surface open a material study. Magnify the surface, then use the destination in the header to continue into a scene seeded by the hit. Z and the open sky lead to Far Meridian. These are visual connections across scales.
- Objects → + in a street, landscape or the Pavilion opens the sculpture bench. T adds lettering or edits selected lettering in Objects. The font supports up to 16 uppercase Latin or Cyrillic characters, digits and selected punctuation. Dedicated lamps take priority over glowing finishes for the eight direct lighting samples. Shared setups include the lettering. A link to the Pavilion opens the public exhibition only.
- Street → Wildlife adjusts flying life on terrestrial sets. Nearby cars and pedestrians share a signal clock. Junctions, timing, plants and flocks are inferred or invented. Routes recirculate locally. Bridge segments and signed one-way directions inform lane choice where available. Aerial views use camera-dependent terrain refinement up to 21,600 triangles. The walkable patch stays level.
- Performance & quality → Test walk measures presentation in the current scene, including median resolution and p95 frame interval. 60 fps is an adaptive target. Test on your own hardware. The upload regression test compares bytes written to one static geometry buffer, not FPS.

Run `node tests/pavilion.mjs` for print picking, orientation, atlas and gate checks. `node tests/lettering.mjs`, `node tests/junctions.mjs`, `node tests/traffic.mjs`, `node tests/ecology.mjs`, `node tests/pollinator.mjs`, `node tests/terrain.mjs` and `node tests/residency.mjs` cover the supporting simulation and renderer. Supplying DAWN_MODULE also exercises the real GPU pipeline factory in the residency test.

## Field guide

- [Daily frame](https://lumen-raylab-7pa.sorason.chatgpt.site/?daily=1) gives everyone the same starting scene, time and weather. The UTC day sets the assignment. Shoot privately, then sign in and choose one image to publish. One slot per account per UTC day. Withdrawing during the day clears the image and leaves the slot closed. Shared links remain public until removal. Only the resized frame, thumbnail and four exposure settings are shown. Browser storage is origin-specific. A Pages gallery stays on Pages.
- [Tidal City](https://svetimfm.github.io/LumenTrace/estuary.html) combines neighbourhood, block and parcel seeds. V switches between ground and aerial views. Walk for the next district. [Far Meridian](https://svetimfm.github.io/LumenTrace/orbit.html) is an invented lunar station with a ray-intersected ring system. The sky is artistic. Mapped city facades, roof details, street life and lighting are procedural approximations.
- Open the camera badge for a preview through each sensor and lens, including the Helios-44M family model. The preview is a smaller independent exposure of the same scene.
- Z arms a surface pick in free shoot. Choose a visible point, zoom with the wheel, pinch or +/−, and drag the material to pan. Capture saves an image and its exact position. The simulated slide leads to eight more stops. The zoom ends at 0.5 am, inside a proton. BigInt retains the high bits of the slide position.
- Startup shows a previous frame of the scene until the first real preview arrives. A worker prepares bundled districts. The camera defers Gallery reads until after that first frame.

### Compatibility checks

After `sh optics/build.sh`, run `npm install --prefix /tmp/lumen-dawn webgpu@0.6.2` and `DAWN_MODULE=/tmp/lumen-dawn/node_modules/webgpu/index.js node tests/dawn.mjs`. Dawn checks all seven shader variants and makes sure a deliberate WGSL grammar error is attributed to the right source line. This uses a validation backend. Names after the command choose kernels, and with `DAWN_BACKEND` set to `metal`, `vulkan` or `d3d12` a real driver compiles them just as a page asks for them. It cannot measure GPU speed. The Mesa comparison tests execute the shader paths.

`node tests/surfaces.mjs` checks surface picking, 4,096 doublings, the lens preview data and new scenes. `node tests/daily.mjs` checks the D1 handler against in-memory SQLite, including racing submissions, removal and rollover. Use Node 24. The optional server directory contains the daily endpoint, Drizzle schema, SQL and a route adapter for the hosted edition. Supply a trusted signed-in viewer identity and a D1 binding named DB. Static Pages links to the hosted challenge. The service validates JPEG structure, size and numeric metadata. It does not attest that images were created by an unmodified camera.

## A first shot

Open [After Rain](https://svetimfm.github.io/LumenTrace/after-rain.html), try the Objects tab, and change the large sphere from Crystal to Chrome. In Light, go from Golden hour to Night and move a lamp. Take a photo to save the scene to the local Gallery. The Share button can copy a reproducible setup without sending private map coordinates, uploaded lens prescriptions or saved photos.

## Glass, mountains and streamed walks

[Glass Quay](https://svetimfm.github.io/LumenTrace/quay.html) · [Mirror Lake](https://svetimfm.github.io/LumenTrace/alpine.html) · [Red Narrows](https://svetimfm.github.io/LumenTrace/canyon.html)

![A glass shopping street at blue hour](dist/cards/quay.jpg)

Walk past a shop at an angle in Glass Quay. Adjust the polarizer and watch the balance between indoor light and the reflected city. The pane uses two Fresnel responses for a parallel air–glass–air slab. Background façades use a virtual room behind the pane. Open storefronts have modeled walls, a ceiling, a floor and furniture. Furnishings and lighting are procedural. Rooms are visible from outside only.

Choose **Map** and try [Chamonix](https://svetimfm.github.io/LumenTrace/?view=chamonix), [Lake Kawaguchi](https://svetimfm.github.io/LumenTrace/?view=fuji) or [Geiranger](https://svetimfm.github.io/LumenTrace/?view=geiranger). These pins have bundled height fields. Custom pins can load OpenFreeMap geometry and AWS Terrarium elevation between 85° S and 85° N. Requests for map tiles disclose the viewed area to their providers. The six bundled city starts require no map service until you walk beyond the initial area.

A worker prepares the next patch once the camera passes 132 m on either axis. If it is ready, the local origin shifts by 192 m after crossing 196 m. Camera and props retain their world positions. Traffic is local and can repopulate at a boundary. If a tile fails, walking may pause at the 310 m edge. The near field follows sampled elevation with procedural detail and a ±108 m local height limit. Coarser rings extend to about 36 km. At the highest tier the custom terrain uses 14,720 triangles. Land cover, snow and room contents are interpretations. The generated worlds use local seeds and require no map requests.

Architecture switches among oriented shells, polygonal façades and individually modeled details. The selection depends on projected size, available primitive budget and a 48 m camera grid. Zoom, switch sensors or walk, then open **Performance & quality** to inspect the current counts. This is a custom procedural LOD implementation. Rebuild the three elevation snapshots using `python optics/overlooks.py` with NumPy, Pillow and Node.

## Start locally

Serve the prebuilt files with `python -m http.server 8080 --directory dist` and open [localhost](http://localhost:8080/). Use HTTPS when hosting remotely. WebGPU availability depends on the browser, adapter and drivers. Select the renderer badge in the viewfinder to inspect the device, run a test or change the sample and bounce limits.

GPU first requests a high-performance WebGPU adapter. The fallback uses WebAssembly in workers. The badge shows the actual live backend and resolution. Detail protects resolution during motion, Speed favors response, and Native uses the display's physical pixels within the frame and device limits. Stopping accumulates up to 4,096 samples per pixel. Capture has a separate ceiling of 4,096 samples per pixel, 32 bounces and a 3,840-pixel long edge.

## Walking and live quality

[Compare Shibuya mid-stride](https://svetimfm.github.io/LumenTrace/research.html#motion). The slider shows a single frame or a 16-sample reference against the same view in motion. The frames are generated by the shipping shaders and the WASM renderer.

For the 60 fps target, start with **GPU first → Detail → Temporal** and the Ideal zoom. Click the processor badge and **Test walk**. The camera moves through a repeatable route in the current scene. After warmup, the test records five seconds of completed frames, p95 frame time and median tracing dimensions, then restores the original composition. Compare Temporal and Single frame with Native selected for equal resolution. WebGPU supports temporal filtering across all 11 scenes, including physical and imported lenses. The WebAssembly fallback uses single frames while moving.

The GPU reprojects jittered camera rays using camera pose, surface velocity, depth and a surface tag. It rejects hidden samples, limits history against a spatial neighborhood, filters wet asphalt and approximates live defocus. For multi-element lenses a 16-point chief-ray curve approximates the sensor projection. Pool previews use WebGPU to trace 147,456 light paths per frame. Captures start fresh with the higher-density light map. The frame target is a controller setting. Achieved rates depend on the GPU, driver, browser, resolution and scene.

- `node tests/world.mjs` checks terrain seams, failed providers, optical detail, rebasings over 1.34 km, link privacy and stale work.
- `node tests/live.mjs` checks conservative visibility, renderer scheduling, resolution, timing and cancellation.
- `node tests/temporal.mjs` checks reprojected camera parameters, reset conditions, actor bounds and projected levels of detail.
- `node tests/motion-cost.mjs` measures the CPU cost of rebuilding moving geometry in four cities.
- `python tests/temporal.py` renders a sequence with wgpu-py and compares to reference exposures. Use `WIDTH=768 COMPARE=dist/motion python tests/temporal.py` with ImageMagick to regenerate the published comparison.
- `node tests/garden.mjs` checks flower contacts, fixed stepping, root constraints, motion vectors and frozen poses.
- `node tests/traffic.mjs` exercises dense crossings, braking, camera and prop collisions, and replay.
- `python tests/compare-gpu.py` checks both live reconstruction and the still tracer, including the light map.

## Photograph motion

In [Flowers](https://svetimfm.github.io/LumenTrace/flowers.html), drag a bloom against its neighbor and release. Try **Gust** (B), **Breeze / Freeze** (P), wind, stiffness, speed and damping. The stems run at 90 simulation steps per second. Each bloom has a spherical contact volume and each stem uses capsules. Individual petals can still intersect. Scene links encode the held pose with a precision of 0.01 mm and restart the stems from rest.

In Streets, cars follow the road geometry and brake for traffic, signals, pedestrians and the walking camera. Pedestrians make room using disc contacts, including a larger footprint for umbrellas. The simulation is local and approximate. Local Gallery captures preserve solved positions. Jumping through time or reopening a shared link starts traffic from its seeded routes.


In Nocturne, switch on Sound and pull a fold. Freeze, rewind and choose Trichrome or Strobe. The shutter integrates the interval ending at the selected instant. Try Print to wrap a Gallery photo around the fabric. Local prints and saved photographs stay in your browser. Download a copy to keep it.

## Source

- `dist/` contains the runnable site, JavaScript, WGSL, data, font, credits and prebuilt WebAssembly.
- `optics/` contains the C renderer and shader generation scripts. From the root, install the Python `ziglang` package and run `sh optics/build.sh` after changing the renderer.
- `tests/` contains scene, optics, movement and rendering checks. Run `node tests/nocturne.mjs` or add `--time` for fixed CPU sample timings. Run `python tests/compare-gpu.py` with NumPy, wgpu-py, Node and ImageMagick to compare compute shaders against WebAssembly.

Run `node tests/stage.mjs` for lighting, object editing, scene links and renderer selection. The checked-in sample comparisons use software graphics drivers. Run Test speed in your own browser for local measurements.

## Publish

Regenerate previews with `sh optics/cards.sh` if the presets change. Update the HTML and sitemap with `python optics/pages.py`. On a Mac run `DAWN_BACKEND=metal node tests/dawn.mjs`, which compiles every kernel with Apple's driver and notes that in `optics/compiled.json`. A validator accepts code that this driver fails on, so staging refuses a kernel that is not in there. Stage the Pages site in a fresh directory with `python optics/release.py /tmp/lumen-pages/dist` to pin module, worker and shader requests to one version. Run `python tests/sharing.py /tmp/lumen-pages/dist` to validate the card images, canonical links and asset versions. Both image scripts need ImageMagick.

The Pages site serves the staged output and an empty `.nojekyll` file at the root of the `gh-pages` branch. The main branch retains the source and tests. See [asset and data credits](dist/credits.txt) and the bundled third-party license notices.
