#!/bin/bash
make_preview () {
 node optics/frame.mjs "$1" "$2" 420 258 18 && ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgba -s 420x258 -i "/tmp/view$1.rgba" -frames:v 1 -q:v 2 "dist/scene$1.jpg"
}
make_preview 0 48713 &
make_preview 1 2919 &
make_preview 2 4200 &
make_preview 3 7878 &
make_preview 4 1558 &
make_preview 5 7107 &
wait
