#!/usr/bin/env python3
"""Bakes the face of the Moon: dist/moon.bin.

 moon.py lroc_color_2k.jpg

Source: NASA's Scientific Visualization Studio, CGI Moon Kit (svs.gsfc.nasa.gov/4720), the colour map from the
wide-angle camera of the Lunar Reconnaissance Orbiter, public domain. It is sRGB, longitude 0 in the middle, north at the top.
moon.bin: 256 x 128 bytes, the same view, linear luminance; 255 is the brightest cell.
Averaged as light and not as code values: craters with rays would else come out too dark."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
if len(sys.argv)!=2:sys.exit(__doc__)
a=np.asarray(Image.open(sys.argv[1]).convert('RGB'),float)/255
light=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)@[.2126,.7152,.0722]
h,w=light.shape
small=light.reshape(128,h//128,256,w//256).mean((1,3))
(Path(__file__).resolve().parent.parent/'dist/moon.bin').write_bytes(np.rint(small/small.max()*255).astype(np.uint8).tobytes())
print('brightest cell',small.max(),'mean',small.mean()/small.max())
