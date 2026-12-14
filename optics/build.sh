#!/bin/sh
set -e
python optics/nocturne.py
python optics/interior.py
python optics/street_gl.py
python optics/motion.py
cp optics/skyline.h dist/skyline.txt
python -m ziglang cc -target wasm32-wasi -O3 -ffast-math -Wl,--export=portrait -Wl,--export=actors -Wl,--export=blocks -Wl,--export=letters -Wl,--export=input -Wl,--export=output -Wl,--export=setup -Wl,--export=render -Wl,--export=pick -Wl,--export=renderBatch -Wl,--export=prepare -Wl,--export=getFlux -Wl,--export=getWave -Wl,--export=getSky -Wl,--strip-all optics/render.c -o dist/lens.wasm
