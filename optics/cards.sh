#!/bin/sh
# Produce the social previews directly through Lumen's WebAssembly renderer.
set -eu
mkdir -p dist/cards
for spec in '10 14032 nocturne 12' '6 0 streets 16' '7 7707 flowers 10' '8 8808 portrait 10' '9 9909 macro 10' '0 48713 glass 8'
do
 set -- $spec
 if [ "$1" = 6 ];then
   node optics/street.mjs "$2" 1200 630 "$4"
   frame=/tmp/c$2.rgba
 else
   node optics/frame.mjs "$1" "$2" 1200 630 "$4"
   frame=/tmp/view$1.rgba
 fi
 convert -size 1200x630 -depth 8 "rgba:$frame" -strip -quality 91 "dist/cards/$3.jpg"
done
node optics/rain-card.mjs 96
