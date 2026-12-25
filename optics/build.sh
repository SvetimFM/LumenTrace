#!/bin/sh
set -eu
PYTHON=${PYTHON:-python3}
zigcc() {
  if "$PYTHON" -c 'import ziglang' 2>/dev/null; then
    "$PYTHON" -m ziglang cc "$@"
  else
    zig cc "$@"
  fi
}
"$PYTHON" -B optics/beyond.py
"$PYTHON" -B optics/substance.py
"$PYTHON" -B optics/weight.py
"$PYTHON" -B optics/hull.py
"$PYTHON" -B optics/waters.py
"$PYTHON" -B optics/detail.py
"$PYTHON" -B optics/relief.py
"$PYTHON" optics/water.py
"$PYTHON" optics/nocturne.py
"$PYTHON" optics/interior.py
"$PYTHON" optics/habitat.py
"$PYTHON" optics/rain-district.py
"$PYTHON" -B optics/motion.py
"$PYTHON" -B optics/recall.py
"$PYTHON" -B optics/sight.py
# dist/places.bin comes from optics/places.mjs. Its sources are too large for the repository.
cp optics/skyline.h dist/skyline.txt
# Keep both binaries on the same camera ABI. The loader requests the
# scalar fallback only when the browser cannot compile SIMD128.
# Keep the scalar arithmetic graph identical in both kernels. Explicit
# SIMD is for independent lanes. Reassociating dot products can move a
# crossing to the other side of a thin leaf on one build only.
arithmetic="-ffast-math -fno-associative-math -fno-vectorize -fno-slp-vectorize"
# Reserve a 1 MiB stack per worker for the optical query and film.
zigcc -target wasm32-wasi -O3 $arithmetic $(cat optics/wasm.flags) -Wl,--strip-all optics/render.c -o dist/lens-scalar.wasm
zigcc -target wasm32-wasi -O3 $arithmetic -msimd128 $(cat optics/wasm.flags) -Wl,--strip-all optics/render.c -o dist/lens.wasm
