#!/bin/sh
set -e
python optics/nocturne.py
python optics/interior.py
python optics/habitat.py
python optics/rain-district.py
python optics/motion.py
cp optics/skyline.h dist/skyline.txt
# Keep both binaries on the same camera ABI. The loader requests the
# scalar fallback only when the browser cannot compile SIMD128.
# Reserve a 1 MiB stack per worker. The largest frame (initWave) uses
# about 223 KiB, well below the 16 MiB default in Zig 0.17.1.
python -m ziglang cc -target wasm32-wasi -O3 -ffast-math $(cat optics/wasm.flags) -Wl,--strip-all optics/render.c -o dist/lens-scalar.wasm
python -m ziglang cc -target wasm32-wasi -O3 -ffast-math -msimd128 -fno-vectorize -fno-slp-vectorize $(cat optics/wasm.flags) -Wl,--strip-all optics/render.c -o dist/lens.wasm
