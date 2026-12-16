#!/bin/sh
# Render the travel picker and social covers using the actual ray tracer.
# Run from lumen after sh optics/build.sh. Pass one or more scene IDs to update a subset.
set -eu
mkdir -p dist/cards
if [ "$#" -eq 0 ]; then
 node optics/slides.mjs
 node optics/viewpoints.mjs
 set -- drop grove blossom alpine canyon estuary orbit quay chamonix geiranger fuji flowers streets nocturne portrait macro glass after-rain rain-glass pavilion
fi
for scene in "$@"; do
  echo "Exposing $scene"
  small=$scene
  case "$scene" in
    grove|blossom)
      if [ "$scene" = grove ]; then
        TUNE='{"target":[-0.25,1.55,-9.35],"yaw":-0.484,"pitch":-0.225,"focus":12,"lens":25,"stop":4,"date":"2026-10-18","hour":13.5}'
      else
        TUNE='{"target":[-5,1.63,-9.5],"yaw":-1.18,"pitch":-0.23,"focus":9.5,"lens":21,"stop":4,"date":"2026-04-02","hour":14.5}'
      fi
      TUNE="$TUNE" node optics/expedition.mjs alpine 0 800 700 6
      convert -size 800x700 -depth 8 rgba:/tmp/alpine.rgba -strip -quality 93 "dist/$scene.jpg"
      continue ;;
    chamonix|geiranger|fuji)
      node optics/expedition.mjs "$scene" 0 640 360 4
      convert -size 640x360 -depth 8 "rgba:/tmp/$scene.rgba" -strip -quality 92 "dist/$scene.jpg"
      continue ;;
    rain-glass) node optics/rain-frame.mjs 1200 48 '{"lightField":5}' | convert ppm:- -quality 95 dist/cards/rain-glass.jpg; continue ;;
    after-rain) node optics/rain-card.mjs 96; continue ;;
    pavilion) node optics/pavilion.mjs 1200 12; raw=pavilion ;;
    nocturne) node optics/frame.mjs 10 14032 1200 630 12; raw=view10; small=scene10 ;;
    portrait) node optics/frame.mjs 8 8808 1200 630 10; raw=view8; small=scene8 ;;
    macro) node optics/frame.mjs 9 9909 1200 630 10; raw=view9; small=scene9 ;;
    glass) node optics/frame.mjs 0 48713 1200 630 8; raw=view0; small=scene0 ;;
    flowers) node optics/frame.mjs 7 7707 1200 630 12; raw=view7; small=scene7 ;;
    streets) node optics/street.mjs 0 1200 630 16; raw=c0; small=city0 ;;
    alpine|canyon|orbit|estuary|quay|drop) node optics/expedition.mjs "$scene" 0 1200 630 16; raw=$scene ;;
    *) echo "Unknown scene $scene" >&2; exit 1 ;;
  esac
  convert -size 1200x630 -depth 8 "rgba:/tmp/$raw.rgba" -strip -quality 92 "dist/cards/$scene.jpg"
  convert "dist/cards/$scene.jpg" -resize 640x -quality 92 "dist/$small.jpg"
done
