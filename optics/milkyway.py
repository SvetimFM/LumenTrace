#!/usr/bin/env python3
"""Bakes the Milky Way over a street: python -I optics/milkyway.py milkyway_2020_4k_gal.exr dist/milkyway.bin

Source: NASA's Scientific Visualization Studio, Deep Star Maps 2020 (svs.gsfc.nasa.gov/4851), the map of
the stars too faint to see one by one, from Gaia, in galactic coordinates. Public domain.
Out: WIDE x HIGH pixels, longitude 180 at the left edge falling to the right, latitude EDGE at the top to -EDGE. Three bytes a
pixel, red green blue: luminance = TOP * (byte/255)^2 in cd/m2. TOP is printed and stands in dist/night.js."""
import subprocess,sys
from pathlib import Path
import numpy as np
WIDE,HIGH,EDGE=256,64,32
source,out=map(Path,sys.argv[1:3]);w,h=2048,1024
raw=subprocess.run(['ffmpeg','-v','error','-i',str(source),'-vf',f'scale={w}:{h}:flags=area','-pix_fmt','gbrpf32le','-f','rawvideo','-'],check=True,capture_output=True).stdout
g,b,r=np.frombuffer(raw,'<f4').reshape(3,h,w);a=np.stack([r,g,b],-1).astype('f8')
y=a@[.2126,.7152,.0722]
# The brightest square degrees, the clouds of Sagittarius, shine like a star of 21.0 mag on every square second of arc.
bright=np.percentile(y[:h//6*6,:w//6*6].reshape(h//6,6,w//6,6).mean((1,3)),99.9)
a*=1.08e5*10**(-.4*21.0)/bright
top=(h-round(h*2*EDGE/180))//2;band=a[top:h-top]
rows=np.linspace(0,band.shape[0],HIGH+1).round().astype(int)
small=np.stack([band[p:q].mean(0) for p,q in zip(rows,rows[1:])]).reshape(HIGH,WIDE,w//WIDE,3).mean(2)
# What lies outside of the band has one brightness: the edges run out into it.
rest=small[[0,-1]].mean((0,1));lat=np.abs(np.linspace(1,-1,HIGH));fade=np.clip((1-lat)/.2,0,1)[:,None,None]
small=np.maximum(0,small-rest)*fade
most=small.max()
code=(255*np.sqrt(small/most)+.5).astype('u1')
out.write_bytes(code.tobytes())
print(f'TOP {most:.4e} cd/m2, outside {rest@[.2126,.7152,.0722]:.3e}, {out.stat().st_size} bytes')
