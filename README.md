# LumenTrace

An interactive photography simulator for the browser. Walk a mapped city or a generated landscape, build a tabletop scene, light a portrait or pluck a sheet of silk over a lake. Lumen simulates camera optics, exposure, reflections and moving subjects.

[Open LumenTrace](https://svetimfm.github.io/LumenTrace/) · [Play Nocturne](https://svetimfm.github.io/LumenTrace/nocturne.html) · [Rendering notes](https://svetimfm.github.io/LumenTrace/research.html)

## Light Transport · v16

[Open the camera](https://svetimfm.github.io/LumenTrace/?continuum=1&v=46610664ed1b) and land anywhere. Seattle has a flower bed in view from the waterfront. Get close or use a long lens. When the plant projects enough detail onto the sensor, the camera resolves the individual petals. Open **Performance & quality** to see when the district and planting are both in the frame.

![A worker bee on the central orange flower, with the Seattle buildings and trees visible behind the petals](docs/transport/waterfront.jpg)

*Seattle, seed 8322. A 50 mm lens at ƒ/16, 0.65 m focus and 64 samples per pixel. This is the [reproducible camera test](tests/light-field.mjs), developed with the application's film pipeline.*

### What a ray can see

- A street camera and a flower camera share the [same local geometry](dist/light-field.js). The lens centre is converted to local metres before packing single-precision values. The renderer tests the plant and the district at each bounce. A petal can block a street lamp, and reflected light from the district can reach a petal. The closest visible bed gets the fine mesh. Other beds retain their coarser geometry.
- The [WebAssembly](optics/transport.h) and [WebGPU](dist/rays.wgsl) path loops use a common scattering model. Each hit contributes light and can launch one weighted continuation. Sampling the reflected or transmitted side of a thin sheet lets indirect light cross it. After four scattering events, low-weight paths can terminate early with compensation for the surviving paths.
- Earth and nine microscopic specimens use the WebAssembly integrator for refined views and photographs. Select a point on a worker's forewing to carry its surface coordinates into the microscope. Fast motion previews use cheaper approximations. Earth uses mapped coastlines and one cloud shell. The microscope traces procedural relief, and the developing wing is an illustration.
- Geometry still changes representation at a landing and on entering the microscope. A single ray can cross the street and the plant. It cannot continue through a planet, a building and a cell in one traversal. Lighting includes approximate fill, cloud transmission and tissue scattering. No server traces the image.

### Repeatable checks

| Test | Result |
| --- | --- |
| [Seattle, two camera origins](tests/light-field.mjs) | Identical linear RGB buffers at 72 × 48, 4 samples per pixel on each of WebAssembly and software WebGPU. Mean absolute error between backends was 0.000040. |
| [Off-camera shadow](tests/ground-shadow.py) | The flower reduced green light on the central strip of a bare floor by 41.6% under the sun and 34.7% under a placed lamp. Moving the lamp in front of the flower removed that shadow. |
| [Convergence](tests/transport-reference.mjs) | At 72 × 48, increasing from 1 to 8 samples per pixel reduced RMS log-radiance error by 67.0% on the Seattle test, 55.1% on the macro test and 52.6% on the glass test, relative to separate 32-sample frames. |

Run `node tests/light-field.mjs` and `python tests/ground-shadow.py` from the checkout. The latter uses NumPy and wgpu-py. To reproduce the image above, point `PROOFS` to an existing directory and set `SAMPLES=64` before running the Node test. The tests used software adapters. Physical GPU frame rates remain unmeasured.

## Open-world controls

![Seattle under the clouds in LumenTrace](docs/convergence/orbit.jpg)

**[Open the globe](https://svetimfm.github.io/LumenTrace/?continuum=1&v=46610664ed1b)** and choose your own starting point. Drag to rotate, scroll or pinch to change altitude, and tap to pin a location. **Places** lists Seattle, Tokyo, New York, Paris, London and Venice and accepts coordinates up to 85° north or south. **Land here** opens the ground camera.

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
- **Scale.** Natural Earth coastlines and bundled city maps supply geographic context. Orbit, streets and specimens use scale-specific geometry. A selected bed shares its district with the close-up camera. The [forewing](dist/wing.js) shows adult membrane and microtrichia. At 64× it switches to a pupal illustration of the cells that form the cuticle.
- **Coverage.** Six city starts include local map extracts. Custom pins outside those areas and extended walks can request map and elevation tiles from OpenFreeMap and AWS, which receive the requested area. If neither source is available for a new Earth landing, the camera labels the replacement landscape as generated. Plants, buildings and interior details are simulated. The walkable foreground is level.
- **Persistence.** Shared setups reconstruct bounded addresses, camera parameters and supported edits. Gallery photos stay in the browser. The share panel omits setup links for private pins. Custom map coordinates, live traffic state and detailed contact histories are outside the shared model.

### Rendering in the browser

GitHub Pages serves static files. WebGPU, WebGL 2 and WebAssembly workers run on the device. The adaptive renderer spends more samples on areas that still vary. The moving view reprojects useful samples and rejects stale ones when a surface disappears. Choose **Performance & quality → Viewfinder → Fine**, **Smooth** or **Off**. Fine protects fine alternating detail. The edge filter fades out by eight accumulated samples and never runs on saved film.

| Rendering check | What to look for |
| --- | --- |
| [Natural materials, previous build on the left](docs/convergence/nature.png) | Procedural normal maps resolve turf, bark fissures, broken stone and leaf veins. The shader filters detail below the pixel footprint. |
| [Light through tissue, previous build on the left](docs/convergence/transmission.jpg) | Thin petals and leaves transmit light. Portrait stills approximate subsurface scattering with thickness-dependent RGB attenuation and sampled spatial diffusion. The interactive preview uses a cheaper approximation. |
| [Window studies](docs/convergence/rooms.jpg) | Eight seeded room layouts include kitchens, lounges, bedrooms, workspaces, galleries, bookshops, cafés and diners. Adjacent panes share furniture, lighting and parallax. The rooms are visible through the glass and cannot be entered. |

### Photograph and build

**Sequences** combines 3–25 frames in scene-linear radiance. Choose a **Focus stack** to hold the subject still, **Long exposure** for a sampled 0.1–30 s interval, or **Camera path** to set midpoint and final pan, tilt, push and focus. Develop with white balance, exposure, tone and film controls. Export JPEG, a floating-point PFM of the simulated light, or a ZIP of JPEG frames with the camera program. PFM stores simulated RGB radiance before tone mapping.

In a street or landscape, choose **Objects → +**. Add an arcade, truss, tower, atrium or canopy. Change the seed, module count, rise and finish. **Model** fits the structure in the frame. **Ground** builds at architectural scale. Add lettering or lamps, then share the setup to reproduce the scene.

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
- The world picker groups Worlds, Earth, Micro and Studio. **Link seed** keeps a common seed as you travel. **Return** retraces your path. The ideal lens spans 6–2,400 mm.
- Run `node tests/drop.mjs`, `node tests/follow.mjs`, `node tests/slide-links.mjs`, `node tests/viewpoints.mjs` and `node tests/meridian.mjs` to check the habitat, focus tracking, links, cameras and station geometry.

## A walk through the prints

[![The Pavilion reflected in a shallow pool under a ringed planet](dist/cards/pavilion.jpg)](https://svetimfm.github.io/LumenTrace/pavilion.html)

[The Pavilion](https://svetimfm.github.io/LumenTrace/pavilion.html) is a circular gallery and a camera location. In free shoot press J to visit. Click a print or walk into it with WASD. Take a shot with Space. Use J again to retrace a passage. The six latest shots on this browser and origin hang opposite the entrance. Reloading the page restores the roll from IndexedDB when storage is available. Download anything irreplaceable. The plates are sampled by the ray tracer, so they also appear in reflections. Photos of the hall record what was on display at the time. A new visit uses your current roll.

- Z and a surface open a material study. Magnify the surface, then use the destination in the header to continue into a scene seeded by the hit. Z and the open sky lead to Far Meridian. These are visual connections across scales.
- Objects → + in a street, landscape or the Pavilion opens the sculpture bench. T adds lettering or edits selected lettering in Objects. The font supports up to 16 uppercase Latin or Cyrillic characters, digits and selected punctuation. Dedicated lamps take priority over glowing finishes for the eight direct lighting samples. Shared setups include the lettering. A link to the Pavilion opens the public exhibition only.
- Street → Wildlife adjusts flying life on terrestrial sets. Nearby cars and pedestrians share a signal clock. Junctions, timing, plants and flocks are inferred or invented. Routes recirculate locally. Bridge segments and signed one-way directions inform lane choice where available. Aerial views use camera-dependent terrain refinement up to 21,600 triangles. The walkable patch stays level.
- Performance & quality → Test walk measures presentation in the current scene, including median resolution and p95 frame interval. 60 fps is an adaptive target. Test on your own hardware. The upload regression test compares bytes written to one static geometry buffer, not FPS. GPU first skips recognized software WebGL rasterizers unless you select WebGL 2.

Run `node tests/pavilion.mjs` for print picking, orientation, atlas and gate checks. `node tests/lettering.mjs`, `node tests/junctions.mjs`, `node tests/traffic.mjs`, `node tests/ecology.mjs`, `node tests/pollinator.mjs`, `node tests/terrain.mjs` and `node tests/residency.mjs` cover the supporting simulation and renderer. Supplying DAWN_MODULE also exercises the real GPU pipeline factory in the residency test.

## Field guide

- [Daily frame](https://lumen-raylab-7pa.sorason.chatgpt.site/?daily=1) gives everyone the same starting scene, time and weather. The UTC day sets the assignment. Shoot privately, then sign in and choose one image to publish. One slot per account per UTC day. Withdrawing during the day clears the image and leaves the slot closed. Shared links remain public until removal. Only the resized frame, thumbnail and four exposure settings are shown. Browser storage is origin-specific. A Pages gallery stays on Pages.
- [Tidal City](https://svetimfm.github.io/LumenTrace/estuary.html) combines neighbourhood, block and parcel seeds. V switches between ground and aerial views. Walk for the next district. [Far Meridian](https://svetimfm.github.io/LumenTrace/orbit.html) is an invented lunar station with a ray-intersected ring system. The sky is artistic. Mapped city facades, roof details, street life and lighting are procedural approximations.
- Open the camera badge for a preview through each sensor and lens, including the Helios-44M family model. The preview is a smaller independent exposure of the same scene.
- Z arms a surface pick in free shoot. Choose a visible point, zoom with the wheel, pinch or +/−, and drag the material to pan. Capture saves an image and its exact position. Under the lens is an artistic extension of surface data with relative magnification, not a measurement or scientific microscope. Each octave blends two new scales. BigInt retains the high bits of the pan coordinate.
- Startup shows a previous frame of the scene until the first real preview arrives. A worker prepares bundled districts. The camera defers Gallery reads until after that first frame.

### Compatibility checks

After `sh optics/build.sh`, run `npm install --prefix /tmp/lumen-dawn webgpu@0.6.2` and `DAWN_MODULE=/tmp/lumen-dawn/node_modules/webgpu/index.js node tests/dawn.mjs`. Dawn checks all eight pipeline entry points and makes sure a deliberate WGSL grammar error is attributed to the right source line. This uses a validation backend. It cannot measure GPU speed. The Mesa comparison tests execute the shader paths.

`node tests/surfaces.mjs` checks surface picking, 4,096 doublings, the lens preview data and new scenes. `node tests/daily.mjs` checks the D1 handler against in-memory SQLite, including racing submissions, removal and rollover. Use Node 24. The optional server directory contains the daily endpoint, Drizzle schema, SQL and a route adapter for the hosted edition. Supply a trusted signed-in viewer identity and a D1 binding named DB. Static Pages links to the hosted challenge. The service validates JPEG structure, size and numeric metadata. It does not attest that images were created by an unmodified camera.

## A first shot

Open [After Rain](https://svetimfm.github.io/LumenTrace/after-rain.html), try the Objects tab, and change the large sphere from Crystal to Chrome. In Light, go from Golden hour to Night and move a lamp. Take a photo to save the scene to the local Gallery. The Share button can copy a reproducible setup without sending private map coordinates, uploaded lens prescriptions or saved photos.

## Glass, mountains and streamed walks

[Glass Quay](https://svetimfm.github.io/LumenTrace/quay.html) · [Mirror Lake](https://svetimfm.github.io/LumenTrace/alpine.html) · [Red Narrows](https://svetimfm.github.io/LumenTrace/canyon.html)

![A glass shopping street at blue hour](dist/cards/quay.jpg)

Walk past a shop at an angle in Glass Quay. Adjust the polarizer and watch the balance between indoor light and the reflected city. The pane uses two Fresnel responses for a parallel air–glass–air slab. A ray intersects the walls, ceiling and floor of a virtual room behind each pane. Furnishings and lighting are procedural. Rooms are visible from outside only.

Choose **Map** and try [Chamonix](https://svetimfm.github.io/LumenTrace/?view=chamonix), [Lake Kawaguchi](https://svetimfm.github.io/LumenTrace/?view=fuji) or [Geiranger](https://svetimfm.github.io/LumenTrace/?view=geiranger). These pins have bundled height fields. Custom pins can load OpenFreeMap geometry and AWS Terrarium elevation between 85° S and 85° N. Requests for map tiles disclose the viewed area to their providers. The six bundled city starts require no map service until you walk beyond the initial area.

A worker prepares the next patch once the camera passes 132 m on either axis. If it is ready, the local origin shifts by 192 m after crossing 196 m. Camera and props retain their world positions. Traffic is local and can repopulate at a boundary. If a tile fails, walking may pause at the 310 m edge. The near field stays level, with terrain blending in between 290 and 770 m and extending to about 36 km. The topography uses up to 13,824 triangles. Land cover, snow and room contents are interpretations. The generated worlds use local seeds and require no map requests.

Architecture switches among oriented shells, polygonal façades and individually modeled details. The selection depends on projected size, available primitive budget and a 48 m camera grid. Zoom, switch sensors or walk, then open **Performance & quality** to inspect the current counts. This is a custom procedural LOD implementation. Rebuild the three elevation snapshots using `python optics/overlooks.py` with NumPy, Pillow and Node.

## Start locally

Serve the prebuilt files with `python -m http.server 8080 --directory dist` and open [localhost](http://localhost:8080/). Use HTTPS when hosting remotely. WebGPU availability depends on the browser, adapter and drivers. Select the renderer badge in the viewfinder to inspect the device, run a test or change the sample and bounce limits.

GPU first requests a high-performance WebGPU adapter. Streets can also use a WebGL 2 fragment shader with floating point targets. The fallback uses WebAssembly in workers. The badge shows the actual live backend and resolution. Detail protects resolution during motion, Speed favors response, and Native uses the display's physical pixels within the frame and device limits. Stopping accumulates up to 128 samples per pixel. Capture has a separate ceiling of 4,096 samples per pixel, 32 bounces and a 3,840-pixel long edge.

## Walking and live quality

[Compare Shibuya mid-stride](https://svetimfm.github.io/LumenTrace/research.html#motion). The slider shows a single frame or a 16-sample reference against the same view in motion. The frames are generated by the shipping shaders and the WASM renderer.

For the 60 fps target, start with **GPU first → Detail → Temporal** and the Ideal zoom. Click the processor badge and **Test walk**. The camera moves through a repeatable route in the current scene. After warmup, the test records five seconds of completed frames, p95 frame time and median tracing dimensions, then restores the original composition. Compare Temporal and Single frame with Native selected for equal resolution. WebGPU supports temporal filtering across all 11 scenes, including physical and imported lenses. Street views also support it on WebGL 2. The WebAssembly fallback uses single frames while moving.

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

Run `python tests/compare-gl.py` with EGL, PyOpenGL and NumPy for shader comparisons and `node tests/stage.mjs` for lighting, object editing, scene links and renderer selection. The checked-in sample comparisons use software graphics drivers. Run Test speed in your own browser for local measurements.

## Publish

Regenerate previews with `sh optics/cards.sh` if the presets change. Update the HTML and sitemap with `python optics/pages.py`. Stage the Pages site in a fresh directory with `python optics/release.py /tmp/lumen-pages/dist` to pin module, worker and shader requests to one version. Run `python tests/sharing.py /tmp/lumen-pages/dist` to validate the card images, canonical links and asset versions. Both image scripts need ImageMagick.

The Pages site serves the staged output and an empty `.nojekyll` file at the root of the `gh-pages` branch. The main branch retains the source and tests. See [asset and data credits](dist/credits.txt) and the bundled third-party license notices.
