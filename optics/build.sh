#!/bin/sh
set -e
python optics/nocturne.py
python optics/interior.py
python optics/street_gl.py
python optics/habitat.py
python optics/motion.py
python optics/matter.py
cp optics/skyline.h dist/skyline.txt
# Keep both binaries on the same camera ABI. The loader requests the
# scalar fallback only when the browser cannot compile SIMD128.
python -m ziglang cc -target wasm32-wasi -O3 -ffast-math $(cat optics/wasm.flags) -Wl,--strip-all optics/render.c -o dist/lens-scalar.wasm
python -m ziglang cc -target wasm32-wasi -O3 -ffast-math -msimd128 -fno-vectorize -fno-slp-vectorize $(cat optics/wasm.flags) -Wl,--strip-all optics/render.c -o dist/lens.wasm
