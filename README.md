# LumenTrace

An interactive photography simulator for the browser. Walk a mapped city, build a tabletop scene, light a portrait or pluck a sheet of silk over a lake. Lumen simulates camera optics, exposure, reflections and moving subjects.

[Open LumenTrace](https://svetimfm.github.io/LumenTrace/) · [Play Nocturne](https://svetimfm.github.io/LumenTrace/nocturne.html) · [Rendering notes](https://svetimfm.github.io/LumenTrace/research.html)

[![After Rain, crystal glass over Shibuya](dist/cards/after-rain.jpg)](https://svetimfm.github.io/LumenTrace/after-rain.html)

## A first shot

Open [After Rain](https://svetimfm.github.io/LumenTrace/after-rain.html), try the Objects tab, and change the large sphere from Crystal to Chrome. In Light, go from Golden hour to Night and move a lamp. Take a photo to save the scene to the local Gallery. The Share button can copy a reproducible setup without sending private map coordinates, uploaded lens prescriptions or saved photos.

## Start locally

Serve the prebuilt files with `python -m http.server 8080 --directory dist` and open [localhost](http://localhost:8080/). Use HTTPS when hosting remotely. WebGPU availability depends on the browser, adapter and drivers. Select the renderer badge in the viewfinder to inspect the device, run a test or change the sample and bounce limits.

GPU first requests a high-performance WebGPU adapter. Streets can also use a WebGL 2 fragment shader with floating point targets. The fallback uses WebAssembly in workers. The badge shows the actual live backend and resolution. Detail protects resolution during motion, Speed favors response, and Native uses the display's physical pixels within the frame and device limits. Stopping accumulates up to 128 samples per pixel. Capture has a separate ceiling of 4,096 samples per pixel, 32 bounces and a 3,840-pixel long edge.

## Photograph motion

In Nocturne, switch on Sound and pull a fold. Freeze, rewind and choose Trichrome or Strobe. The shutter integrates the interval ending at the selected instant. Try Print to wrap a Gallery photo around the fabric. Local prints and saved photographs stay in your browser. Download a copy to keep it.

## Source

- `dist/` contains the runnable site, JavaScript, WGSL, data, font, credits and prebuilt WebAssembly.
- `optics/` contains the C renderer and shader generation scripts. From the root, install the Python `ziglang` package and run `sh optics/build.sh` after changing the renderer.
- `tests/` contains scene, optics, movement and rendering checks. Run `node tests/nocturne.mjs` or add `--time` for fixed CPU sample timings. Run `python tests/compare-gpu.py` with NumPy, wgpu-py, Node and ImageMagick to compare compute shaders against WebAssembly.

Run `python tests/compare-gl.py` with EGL, PyOpenGL and NumPy for shader comparisons and `node tests/stage.mjs` for lighting, object editing, scene links and renderer selection. The checked-in sample comparisons use software graphics drivers. Run Test speed in your own browser for local measurements.

## Publish

Regenerate previews with `sh optics/cards.sh` if the presets change. Update the HTML and sitemap with `python optics/pages.py`. Stage the Pages site in a fresh directory with `python optics/release.py /tmp/lumen-pages/dist` to pin module, worker and shader requests to one version. Run `python tests/sharing.py /tmp/lumen-pages/dist` to validate the card images, canonical links and asset versions. Both image scripts need ImageMagick.

The Pages site serves the staged output and an empty `.nojekyll` file at the root of the `gh-pages` branch. The main branch retains the source and tests. See [asset and data credits](dist/credits.txt) and the bundled third-party license notices.
