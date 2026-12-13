# LumenTrace

An interactive photography simulator for the browser. Walk a mapped city, build a tabletop scene, light a portrait or pluck a sheet of silk over a lake. Lumen simulates camera optics, exposure, reflections and moving subjects.

[Open LumenTrace](https://svetimfm.github.io/LumenTrace/) · [Play Nocturne](https://svetimfm.github.io/LumenTrace/?scene=nocturne) · [Rendering notes](https://svetimfm.github.io/LumenTrace/research.html)

## Start locally

Serve the prebuilt files with `python -m http.server 8080 --directory dist` and open [localhost](http://localhost:8080/). Use HTTPS when hosting remotely. WebGPU availability depends on the browser, adapter and drivers. Select the renderer badge in the viewfinder to inspect the device, run a test or change the sample and bounce limits.

## Photograph motion

In Nocturne, switch on Sound and pull a fold. Freeze, rewind and choose Trichrome or Strobe. The shutter integrates the interval ending at the selected instant. Try Print to wrap a Gallery photo around the fabric. Local prints and saved photographs stay in your browser. Download a copy to keep it.

## Source

- `dist/` contains the runnable site, JavaScript, WGSL, data, font, credits and prebuilt WebAssembly.
- `optics/` contains the C renderer and shader generation scripts. From the root, install the Python `ziglang` package and run `sh optics/build.sh` after changing the renderer.
- `tests/` contains scene, optics, movement and rendering checks. Run `node tests/nocturne.mjs` or add `--time` for fixed CPU sample timings. Run `python tests/compare-gpu.py` with NumPy, wgpu-py, Node and ImageMagick to compare compute shaders against WebAssembly.

The Pages site serves the contents of `dist/` at the root of the `gh-pages` branch. The main branch retains the source and tests. See [asset and data credits](dist/credits.txt) and the bundled third-party license notices.
