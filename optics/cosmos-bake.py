"""Bake the measured surfaces of the Moon, the planets and their moons.

python -I optics/cosmos-bake.py CACHE [name ...]

CACHE holds the raw downloads and is reused; what is missing is fetched with curl.
Needs numpy and Pillow. Without names everything is made: moon, moon-height,
site-hadley and so on, as the files in dist/cosmos/ are called.

Colour    Equirectangular, 2:1, north up, longitude -180 at the left edge, 0 in the
          middle, east positive. sRGB JPEG.
Height    The same map, or a window around a landing site. An 8 bit PNG carries 16 bits:
          (R*256+G)/65535 runs from low to high, in metres.
Site      512 x 512 cells of equal size around lat, lon. Cell centres lie at
          x=(i+.5-256)*metresPerPixel to the east and y=(256-j-.5)*metresPerPixel to the
          north, lon=lon0+x/(R cos lat0) and lat=lat0+y/R in radians, on the sphere of
          the body (Moon 1737400 m, Mars 3396000 m).
facts.json   says where each file is from, what was measured and what was filled in.
checks.json  holds samples at known places, for tests/cosmos-bake.mjs: is north up, is
             anything mirrored, and does the ground stand where the laser found it.
"""
from pathlib import Path
import hashlib
import io
import json
import math
import re
import subprocess
import sys
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS=None
root=Path(__file__).resolve().parent.parent
out=root/'dist/cosmos'
cache=Path(sys.argv[1] if len(sys.argv)>1 else sys.exit(__doc__))
wanted=sys.argv[2:]
agent='Mozilla/5.0 (map bake)'
moon,mars=1737400.,3396000.
nasa='public domain (NASA)'
usgs='public domain (NASA/USGS)'
luma=np.array([.2126,.7152,.0722])

# --- Downloads ---
def told(url,path):
 print(f'  {url}\n  {path.stat().st_size} bytes, sha256 {hashlib.sha256(path.read_bytes()).hexdigest()[:16]}')
def curl(url,path,*more):
 part=path.with_suffix(path.suffix+'.part')
 subprocess.run(['curl','-fsSL','--retry','3','-A',agent,'-o',part,*more,url],check=True)
 part.rename(path)
def get(url,name=None):
 path=cache/(name or url.rsplit('/',1)[1])
 if not path.exists():curl(url,path)
 told(url,path)
 return path
def rows(url,name,spans):
 """The spans (first byte, length) of a file too large to fetch, one after the other."""
 path=cache/name
 if not path.exists():
  whole=[]
  for k in range(0,len(spans),80):
   some=spans[k:k+80]
   raw=cache/(name+'.raw')
   curl(url,raw,'-r',','.join(f'{a}-{a+n-1}' for a,n in some))
   data=raw.read_bytes();raw.unlink()
   if len(some)==1:whole.append(data);continue
   # A multipart answer: each part names its range.
   at=0
   for a,n in some:
    head=re.compile(rb'Content-Range: *bytes %d-%d/\d+.*?\r\n\r\n'%(a,a+n-1),re.S|re.I).search(data,at)
    if not head:raise RuntimeError(f'{url} did not answer with the span {a}')
    whole.append(data[head.end():head.end()+n]);at=head.end()+n
  path.write_bytes(b''.join(whole))
 if path.stat().st_size!=sum(n for _,n in spans):raise RuntimeError(f'{path} is incomplete')
 told(url,path)
 return path.read_bytes()

# --- Pictures ---
def linear(a):
 a=np.asarray(a,np.float32)/255
 return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def coded(a):
 a=np.clip(a,0,1)
 return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
def shrink(a,w,h):
 """Mean over the area of each cell, of light and not of its code."""
 one=lambda p:np.asarray(Image.fromarray(p.astype(np.float32),mode='F').resize((w,h),Image.BOX))
 return one(a) if a.ndim==2 else np.stack([one(a[...,c]) for c in range(a.shape[2])],2)
def roll(a):
 """From longitudes 0..360 to -180..180."""
 return np.roll(a,a.shape[1]//2,1)
def trek(body,layer,kind,z=2):
 """A global mosaic from the tiles of NASA Solar System Treks, 512<<z wide."""
 path=cache/f'{layer}-{z}.png';base=f'https://trek.nasa.gov/tiles/{body}/EQ/{layer}/1.0.0/default/default028mm/{z}/'
 if not path.exists():
  whole=Image.new('RGBA',(512<<z,256<<z));there=cache/('tiles-'+layer);there.mkdir(exist_ok=True)
  subprocess.run(['curl','-fsSL','--retry','3','--parallel','-A',agent,'-o',there/'#1-#2',f'{base}[0-{(1<<z)-1}]/[0-{(2<<z)-1}].{kind}'],check=True)
  for tile in there.iterdir():
   j,i=map(int,tile.name.split('-'))
   with Image.open(tile) as t:whole.paste(t.convert('RGBA'),(256*i,256*j))
   tile.unlink()
  there.rmdir();whole.save(path)
 told(base,path)
 a=np.asarray(Image.open(path)).astype(np.float32)
 return a[...,:3],a[...,3]>127
def strips(file,w,h,first,name,W,H,each):
 """A plain TIFF of the USGS with one row in each strip, thinned: every so many rows, averaged along them."""
 url='https://planetarymaps.usgs.gov/mosaic/'+file;path=cache/(name+'.npy')
 if not path.exists():
  lines=np.unique(np.linspace(0,h-1,H*each).round().astype(int));there=cache/('rows-'+name);there.mkdir(exist_ok=True)
  # The server gives one range for one question, so the questions share a few connections.
  ask=cache/(name+'.ask')
  ask.write_text('next\n'.join(f'fail\nsilent\nlocation\nretry=3\nuser-agent="{agent}"\nurl="{url}"\nrange={first+j*w}-{first+j*w+w-1}\noutput="{there/str(j)}"\n' for j in lines))
  subprocess.run(['curl','--parallel','--parallel-max','24','-K',ask],check=True)
  np.save(path,np.stack([np.frombuffer((there/str(j)).read_bytes(),np.uint8) for j in lines]))
  for j in lines:(there/str(j)).unlink()
  there.rmdir();ask.unlink()
 told(url,path)
 return np.load(path).astype(np.float32)
def fits(url):
 """The one picture of a simple FITS file as it is stored; these have the north first."""
 raw=get(url).read_bytes();at=0;card={}
 while True:
  for k in range(0,2880,80):
   line=raw[at+k:at+k+80].decode('latin1')
   if line[8:10]=='= ':card[line[:8].strip()]=line[10:].split('/')[0].strip()
   if line.startswith('END     '):break
  else:at+=2880;continue
  at+=2880;break
 w,h=int(card['NAXIS1']),int(card['NAXIS2'])
 return np.frombuffer(raw,'>f4',w*h,at).reshape(h,w).astype(np.float32)
def fill(a,seen):
 """What was not seen gets a smooth guess from its surroundings, coarser with the distance."""
 if seen.all():return a
 v=a*seen[...,None];w=seen.astype(np.float32);levels=[]
 while min(w.shape)>2:
  levels.append((v,w));h,l=w.shape[0]//2*2,w.shape[1]//2*2
  four=lambda q:q[:h:2,:l:2]+q[1:h:2,:l:2]+q[:h:2,1:l:2]+q[1:h:2,1:l:2]
  v,w=four(v),four(w);most=np.maximum(w,1);v,w=v/most[...,None],np.minimum(w,1)
 guess=v/np.maximum(w,1e-6)[...,None]
 for v,w in reversed(levels):
  h,l=w.shape
  up=np.stack([np.asarray(Image.fromarray(guess[...,c].astype(np.float32),mode='F').resize((l,h),Image.BILINEAR)) for c in range(a.shape[2])],2)
  guess=v+up*(1-w[...,None])
 return np.where(seen[...,None],a,guess)
def area(a):
 """Weights of the cells on the sphere."""
 h,w=a.shape[:2]
 return np.repeat(np.cos(np.radians(90-(np.arange(h)+.5)*180/h))[:,None],w,1)
def mean(a):
 w=area(a);return (a*w[...,None]).sum((0,1))/w.sum()
def balance(a,blue,green,red):
 """The disc as a whole gets the albedo that was measured from Earth."""
 return a*(np.array([red,green,blue])/mean(a))
def ramp(a,picture,inside,region=None):
 """Colour for a map without colour: the hue that equally bright ground has in a colour picture.
 Bright counts against the mean of the picture, and of the region of the map that it shows."""
 q=picture[inside];q=q[np.argsort(q@luma)]
 parts=[part.mean(0) for part in np.array_split(q,64)];light=np.array([v@luma for v in parts])
 hue=np.stack(parts)/light[:,None];y=a[...,0]
 w=area(a)*(1 if region is None else region);usual=(y*w).sum()/w.sum()
 return np.stack([np.interp(y/usual,light/light.mean(),hue[:,c])*y for c in range(3)],2)
def disc(a,x,y,r):
 h,w=a.shape[:2];return np.hypot((np.arange(w)+.5-x)[None],(np.arange(h)+.5-y)[:,None])<r
def lit(a,top=.8):
 """Exposure: the brightest hundredth of the ground reaches top."""
 return a*(top/np.quantile(a@luma,.99))
def jpeg(name,light,quality=88):
 path=out/(name+'.jpg')
 picture=Image.fromarray(np.uint8(np.round(coded(light)*255)))
 picture.save(path,quality=quality,optimize=True,progressive=True,subsampling=0 if light.shape[1]<=512 else 2)
 return path
def heights(name,metres,step=None):
 """step: the finest difference worth keeping; coarser codes make a smaller file."""
 low,high=math.floor(metres.min()),math.ceil(metres.max())
 code=(metres-low)/(high-low)*65535
 if step:
  each=max(1,round(step/(high-low)*65535));code=np.round(code/each)*each
 code=np.clip(np.round(code),0,65535).astype(np.uint16)
 rgb=np.stack([code>>8,code&255,code*0],2).astype(np.uint8)
 path=out/(name+'.png')
 Image.fromarray(rgb).save(path,optimize=True)
 return path,low,high
def decoded(path,low,high):
 a=np.asarray(Image.open(path).convert('RGB')).astype(np.float64)
 return low+(a[...,0]*256+a[...,1])/65535*(high-low)

# --- What is known about each file ---
def table(name,key):
 path=out/name
 return {r[key]:r for r in (json.loads(path.read_text()) if path.exists() else [])}
def keep(name,key,record):
 all_=table(name,key);all_[record[key]]=record
 (out/name).write_text('[\n'+',\n'.join(json.dumps(all_[k],ensure_ascii=False,separators=(',',':')) for k in sorted(all_))+'\n]\n')
def fact(path,body,what,source,licence,measured,filled,**more):
 with Image.open(path) as p:w,h=p.size
 r=dict(file=path.name,body=body,what=what,source=source,licence=licence,measured=measured,filled=filled,
  low=None,high=None,metresPerPixel=None,lat=None,lon=None,width=w,height=h,bytes=path.stat().st_size)
 r.update(more);keep('facts.json','file',r)
 print(f'  -> {path.name} {w}x{h} {r["bytes"]} bytes, sha256 {hashlib.sha256(path.read_bytes()).hexdigest()[:16]}')
def near(a,lat,lon,radius):
 """The codes (0..255) of the finished picture within radius degrees of a place."""
 h,w=a.shape[:2]
 la=np.radians(90-(np.arange(h)+.5)*180/h)[:,None];lo=np.radians((np.arange(w)+.5)*360/w-180)[None]
 p,l=math.radians(lat),math.radians(lon)
 return a[np.sin(la)*math.sin(p)+np.cos(la)*math.cos(p)*np.cos(lo-l)>math.cos(math.radians(radius))]
def look(path,places):
 """Samples of a colour map at known places and at their mirror images: the mean colour, or for
 rough ground how far the grey strays. against: the mirror images that must differ."""
 a=np.asarray(Image.open(path).convert('RGB')).astype(np.float64);sha=hashlib.sha256(path.read_bytes()).hexdigest()
 for name,lat,lon,radius,sort,*against in places:
  def at(y,x):
   q=near(a,y,x,radius);return [round(float(v),1) for v in ([(q@luma).std()] if sort=='rough' else q.mean(0))]
  keep('checks.json','name',dict(name=name,kind='light',file=path.name,sha256=sha,lat=lat,lon=lon,radius=radius,sort=sort,against=against or ['east','south','half'],
   here=at(lat,lon),east=at(lat,-lon),south=at(-lat,lon),half=at(lat,(lon+360)%360-180)))

def colour(name,a,albedo,source,licence,measured,filled,places=(),said='NASA fact sheet',**more):
 """albedo: how much of the light the whole disc sends back at full phase. mean: the mean light
 (linear, weighted by area, without the black that nobody saw) of the finished file, so that
 reflectance = light*albedo/mean."""
 path=jpeg(name,a);b=linear(Image.open(path).convert('RGB'));w=area(b)*(b.max(2)>.002)
 fact(path,name,'colour',source,licence,measured,filled,albedo=albedo,albedoFrom=said,mean=round(float((b@luma*w).sum()/w.sum()),4),**more)
 look(path,places)

# --- The bakes ---
bakes={}
def bake(f):
 bakes[f.__name__.replace('_','-')]=f
 return f

kit='https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/'
@bake
def moon_():
 a=linear(Image.open(get(kit+'lroc_color_poles_4k.tif')).convert('RGB'))
 colour('moon',shrink(a,2048,1024),.12,'Lunar Reconnaissance Orbiter, LROC wide angle camera, Hapke normalised mosaic (Arizona State University), as the CGI Moon Kit of the NASA Scientific Visualization Studio, https://svs.gsfc.nasa.gov/4720/',nasa,
  ['colour from the wide angle camera of the Lunar Reconnaissance Orbiter, in light of 643, 566 and 415 nm','the brightness of the ground itself, without the shadows of the hills'],
  ['beyond 70° north and south the camera saw too much shadow: there the grey comes from the laser altimeter, which measured how much light came back','exposure and white balance were set for the eye'],
  [('Tycho',-43.31,-11.36,1.5,'bright'),('Mare Crisium',17,59,5,'dark','south','half'),('Aristarchus',23.7,-47.4,.8,'bright')])
bakes['moon']=bakes.pop('moon-')

@bake
def moon_height():
 km=np.asarray(Image.open(get(kit+'ldem_16.tif')),np.float32)
 path,low,high=heights('moon-height',shrink(km*1000,1024,512),1)
 fact(path,'moon','height','Lunar Reconnaissance Orbiter, LOLA laser altimeter, global map at 16 cells per degree, as the CGI Moon Kit of the NASA Scientific Visualization Studio, https://svs.gsfc.nasa.gov/4720/',nasa,
  ['height above a sphere of 1737.4 km, timed with laser pulses from orbit','each cell is a mean over about 11 km'],['between the tracks of the laser the height is interpolated'],low=low,high=high,metresPerPixel=round(2*math.pi*moon/1024,1))

# --- Landing sites ---
def window(lat,lon,metres,R,cells=512):
 """Latitude and longitude, in degrees, of the cells of a site (see the head of this file)."""
 off=(np.arange(cells)+.5-cells/2)*metres
 la=np.degrees(-off/R)+lat
 lo=np.degrees(off/(R*math.cos(math.radians(lat))))+lon
 return np.meshgrid(la,lo,indexing='ij')
def between(grid,y,x):
 """Bilinear; y and x count cells from the centre of the first one."""
 j=np.floor(y).astype(int);i=np.floor(x).astype(int);v,u=y-j,x-i
 return (grid[j,i]*(1-u)+grid[j,i+1]*u)*(1-v)+(grid[j+1,i]*(1-u)+grid[j+1,i+1]*u)*v
def cut(url,name,y,x,line,kind,skip=0):
 """The heights at the cells y, x of a flat raster on a server, from only the bytes around them."""
 a,b,c,d=int(y.min())-1,int(y.max())+3,int(x.min())-1,int(x.max())+3
 size=np.dtype(kind).itemsize
 raw=rows(url,name,[(skip+(j*line+c)*size,(d-c)*size) for j in range(a,b)])
 return between(np.frombuffer(raw,kind).reshape(b-a,d-c).astype(np.float64),y-a,x-c)
def site(name,body,lat,lon,metres,z,source,licence,measured,filled,step):
 path,low,high=heights('site-'+name,z,step)
 fact(path,body,'site',source,licence,measured,filled,low=low,high=high,metresPerPixel=metres,lat=lat,lon=lon)

lola='https://imbrium.mit.edu/DATA/'
pia='https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/'
def merged(lat,lon,metres=60.):
 """SLDEM2015: 512 cells per degree, tiles of 30 by 45 degrees, km above the sphere."""
 la,lo=window(lat,lon,metres,moon)
 top=30*math.ceil(lat/30);west=45*math.floor(lon%360/45)
 deg=lambda v:f"{abs(v):02d}{'N' if v>=0 else 'S'}"
 file=f"SLDEM2015_512_{deg(top-30)}_{deg(top) if top else '00S'}_{west:03d}_{west+45:03d}_FLOAT.IMG"
 return file,la,lo,(top-la)*512-.5,(lo%360-west)*512-.5
def lunar(name,lat,lon,named):
 def f():
  file,la,lo,y,x=merged(lat,lon)
  z=1000*cut(lola+'SLDEM2015/TILES/FLOAT_IMG/'+file,f'sldem-{name}.bin',y,x,23040,'<f4')
  site(name,'moon',lat,lon,60.,z,f'SLDEM2015: LOLA laser altimeter of the Lunar Reconnaissance Orbiter with the Terrain Camera of Kaguya (NASA, JAXA; Barker et al. 2016), {file}, {lola}SLDEM2015/',usgs,
   [f'the ground around {named}, 59 m from cell to cell in the source','heights from laser pulses, joined by pairs of pictures that were fitted to them; they agree to about 3 to 4 m'],
   ['what is smaller than 60 m is not in the data: boulders and small craters are not measured'],.1)
 bakes['site-'+name]=f
lunar('tranquility',.67416,23.47314,'the landing place of Apollo 11')
lunar('hadley',26.13224,3.634,'the landing place of Apollo 15, with Hadley Rille and Mount Hadley Delta')
lunar('taurus-littrow',20.1908,30.77168,'the landing place of Apollo 17')
lunar('tycho',-43.31,-11.36,'the central peak of the crater Tycho')
lunar('smythii',1.3,87.5,'the edge of the sea of Smyth, where the Earth stands low over the horizon')
@bake
def site_shackleton():
 lat,lon,metres=-89.44,-141.8,60.
 la,lo=window(lat,lon,metres,moon)
 # Polar stereographic, 20 m cells, the pole in the middle, 0 E upwards.
 r=2*moon*np.tan(np.radians(90+la)/2)/20
 y,x=3791.5-r*np.cos(np.radians(lo)),3791.5+r*np.sin(np.radians(lo))
 z=.5*cut(lola+'LOLA_GDR/POLAR/IMG/LDEM_875S_20M.IMG','ldem-shackleton.bin',y,x,7584,'<i2')
 site('shackleton','moon',lat,lon,metres,z,'Lunar Reconnaissance Orbiter, LOLA laser altimeter, polar map LDEM_875S_20M, '+lola+'LOLA_GDR/POLAR/',nasa,
  ['the rim of the crater Shackleton at the south pole, from laser pulses alone, 20 m from cell to cell in the source'],
  ['between the tracks of the laser the height is interpolated','so near to the pole a step in longitude gets shorter towards the south: the cells are 60 m wide only in the middle row'],.1)

# --- Mars ---
mallama='Mallama, Krobusek and Pavlov 2017, arXiv:1609.05048'
@bake
def mars_():
 a,seen=trek('Mars','Mars_Viking_MDIM21_ClrMosaic_global_232m','jpg',3)
 # The codes of the mosaic grow with the light, not with its root. In violet a haze lies over
 # everything; without more contrast there the ice at the poles would come out yellow.
 a=shrink(a/255,2048,1024);a[...,2]=a[...,2]**1.65;a=balance(a,.088,.170,.250)
 colour('mars',a*1.5,.170,'Viking Orbiter 1 and 2, colour mosaic on MDIM 2.1 (USGS), tiles of NASA Mars Trek, layer Mars_Viking_MDIM21_ClrMosaic_global_232m, https://trek.nasa.gov/mars/',usgs,
  ['pictures of the two Viking orbiters through red, green and violet filters, 1976 to 1980'],
  ['red, green and blue were balanced so that the whole disc has the colour measured from Earth ('+mallama+')','a haze lies over the violet pictures: they were given more contrast, so that the ice is white','the polar caps are of the season of each picture','some thin cloud and haze is in the pictures'],
  [('Syrtis Major',8,69,4,'dark'),('Hellas',-42,70,4,'bright'),('Acidalia',45,-30,4,'dark')],mallama)
bakes['mars']=bakes.pop('mars-')
mola='https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/'
@bake
def mars_height():
 z=np.frombuffer(get(mola+'meg004/megt90n000cb.img').read_bytes(),'>i2').reshape(720,1440).astype(np.float32)
 path,low,high=heights('mars-height',shrink(roll(z),1024,512),1)
 fact(path,'mars','height','Mars Global Surveyor, MOLA laser altimeter, MEGDR megt90n000cb, '+mola,nasa,
  ['height above the areoid, the level that a sea would have, timed with laser pulses from orbit','each cell is a mean over about 21 km'],['between the tracks of the laser the height is interpolated','the areoid is taken as a sphere of 3396 km here'],low=low,high=high,metresPerPixel=round(2*math.pi*mars/1024,1))
def martian(name,lat,lon,named):
 def f():
  la,lo=window(lat,lon,463.,mars);east=lo%360
  top=44*math.ceil(lat/44);west=90*math.floor(lon%360/90)
  file=f"megt{top:02d}n{west:03d}hb.img"
  z=cut(mola+'meg128/'+file,f'mola-{name}.bin',(top-la)*128-.5,(east-west)*128-.5,11520,'>i2')
  site(name,'mars',lat,lon,463.,z,f'Mars Global Surveyor, MOLA laser altimeter, MEGDR {file}, {mola}meg128/',nasa,
   [f'the ground around {named}, 463 m from cell to cell','height above the areoid, from laser pulses'],
   ['this is coarse: hills and craters under a kilometre are not in the data','between the tracks of the laser, up to a few kilometres apart, the height is interpolated'],.1)
 bakes['site-'+name]=f
martian('gale',-4.5895,137.4417,'the landing place of Curiosity in the crater Gale')
martian('jezero',18.4447,77.4508,'the landing place of Perseverance in the crater Jezero')
martian('olympus',18.65,-133.8,'the summit caldera of Olympus Mons')
martian('marineris',-10.4,-72.,'Melas Chasma in Valles Marineris')

# --- The planets ---
@bake
def mercury():
 a,seen=trek('Mercury','Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_166m','jpg')
 a=fill(shrink(a/255,1024,512),shrink((a.max(2)>3).astype(np.float32),1024,512)>.99)
 colour('mercury',lit(balance(np.repeat(a[...,:1],3,2),.105,.142,.158)),.142,'MESSENGER, Mercury Dual Imaging System, basemap BDR (Johns Hopkins APL), tiles of NASA Mercury Trek, layer Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_166m, https://trek.nasa.gov/mercury/',nasa,
  ['how much light of 750 nm the ground sends back, from the cameras of MESSENGER','the shadows of hills and craters are in the pictures'],
  ['one tint for all: the grey with a touch of brown that the whole disc has from Earth ('+mallama+')','a rim of a degree at both poles is a smooth guess from the ground around it'],[('Caloris',31,162,8,'bright')],mallama)
@bake
def jupiter():
 a=linear(Image.open(get(pia+'pia07/pia07782/PIA07782.tif')).convert('RGB'))
 colour('jupiter',lit(shrink(a,1024,512)),.538,'Cassini, narrow angle camera, 11 and 12 December 2000, PIA07782, https://photojournal.jpl.nasa.gov/catalog/PIA07782',nasa+', credit NASA/JPL/Space Science Institute',
  ['the clouds as Cassini saw them in ten hours of December 2000, in blue light and in infrared of 750 nm'],
  ['green was made from the two','the balance of the colours is that of the Cassini team, near to what the eye would see','the poles were seen at a slant and are stretched','the clouds move: today the storms stand elsewhere'],
  [('Great Red Spot',-21,-48,3,'red')],mallama)
def hubble(name,cycle,run,bands):
 base=f'https://archive.stsci.edu/hlsps/opal/cycle{cycle}/{name}/hlsp_opal_hst_wfc3-uvis_{name}-{run}_'
 a=[fits(base+f'{f}_v1_globalmap.fits') for f in bands]
 seen=np.all([np.isfinite(b)&(b>0) for b in a],0)
 return np.stack([np.nan_to_num(b) for b in a],2),seen
opal='https://archive.stsci.edu/hlsp/opal'
work='CC BY 4.0, credit NASA, ESA, A. Simon (GSFC), OPAL program, STScI, doi:10.17909/T9G593'
def level(a,seen):
 """Along each parallel the mean: what is left of a planet of bands where nothing was seen."""
 w=seen.astype(np.float32)[...,None];s=(a*w).sum(1,keepdims=True);n=w.sum(1,keepdims=True)
 return s/np.maximum(n,1),n[...,0]
def centric(a,flat):
 """From planetographic to planetocentric latitude."""
 h=a.shape[0];c=np.radians(90-(np.arange(h)+.5)*180/h)
 y=(90-np.degrees(np.arctan(np.tan(c)/(1-flat)**2)))*h/180-.5
 j=np.clip(np.floor(y).astype(int),0,h-2);v=np.clip(y-j,0,1)[:,None,None]
 return a[j]*(1-v)+a[j+1]*v
def banded(name,cycle,run,bands,north,south,flat,w,h,rgb,balanced,gap=(0,0)):
 """A planet of bands from Hubble. Beyond the latitudes north and south (as stored) the planet
 was seen too much aslant, or not at all: there the last good parallel goes on. In a gap the
 parallels on both sides are joined."""
 a,seen=hubble(name,cycle,run,bands);H=a.shape[0];lat=90-(np.arange(H)+.5)*180/H
 seen&=((lat<north)&(lat>south)&((lat>gap[0])|(lat<gap[1])))[:,None]
 flatly,share=level(a,seen);good=np.flatnonzero(share[:,0]>.5);bad=np.flatnonzero(share[:,0]<=.5)
 # The light along a parallel should not know which side the picture was taken from: keep only what is finer than a sixth of the round.
 a=np.where(seen[...,None],a,flatly);n=a.shape[1]
 turn=2*np.pi*np.arange(1,7)[:,None]*np.arange(n)/n;wave=np.concatenate([np.cos(turn),np.sin(turn)])
 a=a/np.maximum(flatly,1e-6);a=(a-np.einsum('jkc,ki->jic',np.einsum('jic,ki->jkc',a,wave)*2/n,wave))*flatly
 a[bad]=np.stack([np.interp(bad,good,flatly[good,0,c]) for c in range(a.shape[2])],1)[:,None]
 return balance(rgb(shrink(centric(a,flat),w,h)),*balanced)
@bake
def saturn():
 # Blue lies between 395 and 502 nm, green between 502 and 631 nm; each band counts against its own mean.
 # The map in 467 nm would be nearer, but its light falls off to the poles unlike that of all the others.
 def rgb(a):
  b=a/mean(a);return np.stack([b[...,2],.7*b[...,1]+.3*b[...,2],.5*b[...,0]+.5*b[...,1]],2)
 a=banded('saturn',32,'2025a',('f395n','f502n','f631n'),75,-80,.098,1024,512,rgb,(.339,.499,.646),(5,-2))
 colour('saturn',lit(a),.499,'Hubble Space Telescope, WFC3, OPAL program, global maps of 2025 (saturn-2025a in 395, 502 and 631 nm), '+opal,work,
  ['the bands of cloud as Hubble saw them in 2025, in violet, green and red light, with the rings edge on'],
  ['blue was taken halfway between the violet and the green that were measured','red, green and blue were balanced so that the whole disc has the colour measured from Earth ('+mallama+')','within 15 degrees of the north pole and 10 of the south pole the last parallel that was seen goes on: the hexagon in the north is not shown','at the equator the rings stood before a strip of 7 degrees: there the parallels on both sides are joined','slow changes of light along the parallels were taken out as traces of the pictures','the clouds move: today the storms stand elsewhere'],
  [],mallama)
@bake
def uranus():
 a=banded('uranus',31,'2023a',('f467m','f547m','f657n'),91,-6,.023,256,128,lambda a:a[...,::-1],(.561,.488,.264))
 colour('uranus',lit(a,.7),.488,'Hubble Space Telescope, WFC3, OPAL program, global maps of 2023 (uranus-2023a in 467, 547 and 657 nm), '+opal,work,
  ['the haze as Hubble saw it in 2023, in blue, green and red light: nearly the same everywhere, brighter around the north pole'],
  ['south of 6 degrees south nothing could be seen from Earth in 2023: there the last parallel goes on','red, green and blue were balanced so that the whole disc has the colour measured from Earth ('+mallama+')'],[],mallama)
@bake
def neptune():
 a=banded('neptune',31,'2025a',('f467m','f547m','f657n'),36,-91,.017,256,128,lambda a:a[...,::-1],(.562,.442,.226))
 colour('neptune',lit(a,.7),.442,'Hubble Space Telescope, WFC3, OPAL program, global maps of 2025 (neptune-2025a in 467, 547 and 657 nm), '+opal,work,
  ['the haze as Hubble saw it in 2025, in blue, green and red light: nearly the same everywhere'],
  ['north of 36 degrees north nothing could be seen well from Earth in 2025: there the last parallel goes on','red, green and blue were balanced so that the whole disc has the colour measured from Earth ('+mallama+'): paler than the old pictures of Voyager, in which the blue was made stronger'],[],mallama)

# Known edges and gaps in the rings of Saturn, km from its centre, and where they are in PIA11142.
marks=[(1681,77870),(3300,87510),(8108,117570),(10579,133589),(11060,136770)]
@bake
def saturn_rings():
 inner,outer,n=74500,140220,1024
 # How much light gets through: a star seen through the rings, one value every 10 km.
 lines=[l.split(',') for l in get('https://pds-rings.seti.org/holdings/volumes/COUVIS_8xxx/COUVIS_8001/data/UVIS_HSP_2008_231_BETCEN_I_TAU10KM.TAB').read_text().splitlines()]
 km=np.array([float(l[0]) for l in lines]);tau=np.array([float(l[4]) for l in lines]);ok=tau>-.9
 through=np.interp(km,km[ok],np.exp(-np.maximum(tau[ok],0)))
 # How the ice looks: a natural colour picture of the lit side, from edge to edge.
 a=linear(Image.open(get(pia+'pia11/pia11142/PIA11142.jpg')).convert('RGB'))[690:751].mean(0)
 x=np.arange(len(a));y=a@luma;fine=lambda v,k:np.convolve(v,np.ones(k)/k,'same')
 to=np.polyfit(*np.array(marks,float).T,2)
 for turn in range(3):
  # Where does each stretch of the picture fit best? The dark gaps in it are the clear gaps in the star's light.
  at=[]
  for c in range(1600,11100,300):
   k=np.arange(c-300,c+300);k=k[(k>0)&(k<len(a))];p=fine(y,7)[k];p=p-p.mean();best=[]
   for d in range(-160,161,5):
    q=np.interp(np.polyval(to,k)+d,km,1-through**9);q=q-q.mean();best.append((p@q)/math.sqrt((p@p)*(q@q)+1e-9))
   b=int(np.argmax(best))
   if best[b]>.6 and 0<b<64:at.append((c,np.polyval(to,c)+b*5-160))
  print(f'  {len(at)} stretches fitted, mean step {np.mean([abs(np.polyval(to,c)-v) for c,v in at]):.0f} km');to=np.polyfit(*np.array(at).T,3)
 edges=np.linspace(inner,outer,n+1);which=lambda r:np.searchsorted(edges,r)-1
 def bins(r,v):
  k=which(r);k,v=k[(k>=0)&(k<n)],v[(k>=0)&(k<n)];return np.bincount(k,v,n)/np.maximum(np.bincount(k,minlength=n),1)
 light=np.stack([bins(np.polyval(to,x),a[:,c]) for c in range(3)],1);dense=1-bins(km,through)
 light=np.clip(light*(.85/np.quantile(light@luma,.99)),0,1)
 path=out/'saturn-rings.png'
 Image.fromarray(np.uint8(np.round(np.concatenate([coded(light),dense[:,None]],1)*255))[None]).save(path,optimize=True)
 fact(path,'saturn','rings','colour: Cassini, narrow angle camera, 26 November 2008, PIA11142, https://photojournal.jpl.nasa.gov/catalog/PIA11142; opacity: Cassini UVIS, occultation of beta Centauri, 2008 day 231, volume COUVIS_8001 of the PDS Ring-Moon Systems Node, https://pds-rings.seti.org/',nasa+', credit NASA/JPL/Space Science Institute, NASA/JPL/University of Colorado',
  ['how much light the rings let through, measured on a star that went behind them, every 10 km','the natural colour of the lit side, from a picture of Cassini'],
  ['the picture was laid over the measurement by its gaps and edges, to about 200 km','the light came in so low that hardly any went through: the colour is that of the ice, as bright as the sun made it against the brightest ring, and the opacity stands apart from it','left to right is from the inner edge to the outer: the rings are taken to be the same all the way round','the F ring beyond 140 180 km is cut off'],
  innerKm=inner,outerKm=outer,opacity='seen from straight above; aslant it is 1-(1-opacity)^(1/sin of the elevation)')

def usgsmap(name,body,layer,kind,albedo,about,measured,filled,places=(),top=.8,w=1024,how=None,z=2,middle=0):
 """A mosaic of the USGS from Treks. Its codes grow with the light, not with its root."""
 a,seen=trek(body,layer,kind,z);seen&=a.max(2)>3
 if middle:a,seen=roll(a),roll(seen)
 a=fill(a/255,seen)
 a=how(a) if how else a
 colour(name,lit(shrink(a,w,w//2),top),albedo,about+f', tiles of NASA Solar System Treks, layer {layer}, https://trek.nasa.gov/{body.lower()}/',usgs,measured,filled,places)
@bake
def io():
 q=linear(Image.open(get(pia+'pia02/pia02308/PIA02308.jpg')).convert('RGB').resize((1398,1398),Image.BOX))
 def how(a):
  # Each colour gets the spread of light that the natural picture has, darkest to brightest.
  inside=q[disc(q,699,699,560)];w=area(a);t=np.linspace(0,1,257);b=[]
  for c in range(3):
   v=a[...,c].ravel();k=np.argsort(v);r=np.cumsum(w.ravel()[k]);rank=np.empty(v.size);rank[k]=r/r[-1]
   b.append(np.interp(rank,t,np.quantile(inside[:,c],t)).reshape(w.shape))
  return np.stack(b,2)
 usgsmap('io','Io','Io_GalileoSSI_Voyager_Global_Mosaic_ClrMerge_1km','png',.62,'Galileo and Voyager 1, colour merged mosaic (USGS)',
  ['shapes from the best pictures of Voyager 1 (1979) and Galileo (1995 to 1999)','colour from Galileo, in violet, green and near infrared light'],
  ['the infrared was turned into red with the help of the natural colour picture PIA02308 of Galileo','volcanoes have changed the ground since, and will again','near the poles and in a few places the pictures are 10 km coarse'],
  [('Loki',13,51.2,2,'dark')],how=how)
@bake
def europa():
 q=linear(Image.open(get(pia+'pia00/pia00502/PIA00502.jpg')).convert('RGB'))
 def how(a):
  h,w=a.shape[:2];lo=np.abs((np.arange(w)+.5)*360/w-180-70)<55;la=np.abs(90-(np.arange(h)+.5)*180/h)<55
  return ramp(a,q,disc(q,496,500,360),la[:,None]&lo[None])
 usgsmap('europa','Europa','Europa_Voyager_GalileoSSI_global_mosaic_500m','png',.68,'Galileo and Voyager, controlled mosaic (USGS)',
  ['how bright the ice is, from pictures of Voyager 1 and 2 and Galileo'],
  ['the mosaic is grey: the hue is that of equally bright ground in the natural colour picture PIA00502 of Galileo','the region around the south pole and small gaps were never seen well: a smooth guess from the ground around them','some regions were seen ten times sharper than others'],
  [('Pwyll',-25.2,88.6,2,'bright')],how=how)
@bake
def ganymede():
 def how(a):
  # One column of the mosaic, at longitude 0, was left empty.
  m=a.shape[1]//2;b=a.copy()
  for i in range(-3,3):t=(i+4)/7;b[:,m+i]=a[:,m-4]*(1-t)+a[:,m+3]*t
  return b
 usgsmap('ganymede','Ganymede','Ganymede_Voyager_GalileoSSI_Global_ClrMosaic_1435m','png',.44,'Voyager 1 and 2 and Galileo, colour mosaic (USGS)',
  ['pictures and colours of Voyager 1 and 2 and Galileo'],['around the poles nothing was seen: a smooth guess from the ground around them','the pieces were seen in different light, so colour and sharpness jump at their seams'],
  [('Galileo Regio',35,-145,10,'dark'),('Osiris',-38,-166,1.5,'bright')],how=how)
@bake
def callisto():
 a=roll(strips('Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif',15138,7569,61195,'callisto',1024,512,4))
 seen=a>3;a=shrink(np.where(seen,a,0),1024,512)/np.maximum(shrink(seen.astype(np.float32),1024,512),.01);few=shrink(seen.astype(np.float32),1024,512)>.5
 q=linear(Image.open(get(pia+'pia03/pia03456/PIA03456.jpg')).convert('RGB'))
 a=ramp(fill(a[...,None]/255,few),q,disc(q,370,376,260))
 colour('callisto',lit(a),.19,'Galileo and Voyager, controlled mosaic, 1 km (USGS), https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km',usgs,
  ['how bright the ground is, from pictures of Voyager 1 and 2 and Galileo'],
  ['the mosaic is grey: the hue is that of equally bright ground in the colour picture PIA03456 of Galileo','what was never seen is a smooth guess from the ground around it','a visitor would find it darker: only a fifth of the light comes back'],
  [('Valhalla',14.7,-56,4,'bright')])
@bake
def titan():
 usgsmap('titan','Titan','Titan_ISS_P19658_Mosaic_Global_4km','png',.22,'Cassini, Imaging Science Subsystem, PIA19658 (USGS edition)',
  ['how bright the ground is in near infrared of 938 nm, which gets through the haze, from pictures of Cassini up to 2014'],
  ['nobody ever saw this: the eye sees only orange haze from above','the map has no colour, and the seams between the pictures are still in it'],[('Xanadu',-12,-100,7,'bright'),('Shangri-La',-8,-165,5,'dark')],w=512,z=1,middle=180)
@bake
def enceladus():
 usgsmap('enceladus','Enceladus','Enceladus_Cassini_mosaic_global_110m','jpg',1.0,'Cassini, Imaging Science Subsystem, global mosaic of 2010 (USGS edition)',
  ['the relief and the cracks of the ice, from pictures of Cassini'],['the map has no colour: the ice is white, the whitest ground we know','the north was seen less sharply than the south'],[('Aladdin',60.7,-26.7,8,'rough'),('Dunyazad',41.9,159.4,6,'rough','east','south')],w=512,z=1,top=.95,middle=180)
@bake
def phobos():
 usgsmap('phobos','Phobos','Phobos_Viking_Mosaic_40ppd_DLRcontrol','jpg',.07,'Viking Orbiter, mosaic of P. Stooke on the control network of DLR (USGS edition)',
  ['craters and grooves, from pictures of Viking Orbiter 1 and 2 and other spacecraft'],['the map has no colour and its brightness was evened out by hand','the ground is as dark as coal: seven hundredths of the light come back','Phobos is no ball: the map is drawn on a sphere'],[('Stickney',1,-49,12,'rough','east','half')],w=512,z=1)
@bake
def pluto():
 a=roll(linear(Image.open(get(pia+'pia11/pia11707/PIA11707.jpg')).convert('RGB')))
 colour('pluto',shrink(a,1024,512),.52,'New Horizons, Ralph/MVIC colour camera, PIA11707, https://photojournal.jpl.nasa.gov/catalog/PIA11707',nasa+', credit NASA/JHUAPL/SwRI',
  ['colour from the flight past Pluto on 14 July 2015, in blue, red and near infrared light'],['the black south was in its long winter night: nobody has ever seen it','the side that faced away was seen only from far, much less sharply','the colours are stronger than the eye would see them'],
  [('Sputnik Planitia',22,178,6,'bright','south','half'),('Belton Regio',-8,115,8,'dark')])
@bake
def charon():
 a=strips('Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif',12693,6347,51419,'charon',512,256,6)
 a=np.repeat(shrink(a/255,512,256)[...,None],3,2)
 colour('charon',lit(a),.42,'New Horizons, LORRI and MVIC, global mosaic of July 2017 (USGS), https://astrogeology.usgs.gov/search/map/charon_new_horizons_lorri_mvic_global_mosaic_300m',usgs,
  ['how bright the ground is, from the flight past Charon on 14 July 2015'],['the black south was in its long winter night: nobody has ever seen it','the side that faced away was seen only from far','the map has no colour: Charon is grey, with a dark red cap in the north'],[])

# --- Does the ground stand where the laser found it? ---
points=[('tranquility','the landing place of Apollo 11',.67416,23.47314),('hadley','the landing place of Apollo 15',26.13224,3.634),
 ('taurus-littrow','the landing place of Apollo 17',20.1908,30.77168),('tycho','the central peak of Tycho',-43.31,-11.36),
 ('smythii','the middle of the window at 1.3 N 87.5 E',1.3,87.5),('shackleton','the rim of Shackleton at 89.44 S 141.8 W',-89.44,-141.8)]
@bake
def laser():
 """Single shots of LOLA from the archive of its raw data, which no bake above has read. The
 finished tile is asked for the height at the very coordinate of the shot nearest to the point."""
 # A second spot, 9 km east and 6 km north of the middle, would betray a tile that is mirrored.
 far=[(n,'9 km east and 6 km north of '+w,a+math.degrees(6000/moon),b+math.degrees(9000/moon/math.cos(math.radians(a)))) for n,w,a,b in points]
 for name,point,lat,lon in points+far:
  second=point.startswith('9 km');tag=name+('-ne' if second else '')
  dy=.03;dx=min(3,dy/math.cos(math.radians(lat)));path=cache/f'shots-{tag}.csv'
  if not path.exists():
   ask=cache/f'shots-{tag}.xml'
   curl(f'https://oderest.rsl.wustl.edu/livegds/?query=lolardr&results=v&maxlat={lat+dy:.4f}&minlat={lat-dy:.4f}&westernlon={(lon-dx)%360:.4f}&easternlon={(lon+dx)%360:.4f}',ask)
   curl(re.search(r'https?://[^<]*_pts_csv\.csv',ask.read_text())[0],path);ask.unlink()
  told('https://oderest.rsl.wustl.edu/livegds/ query=lolardr',path)
  head,*lines=[[v.strip() for v in l.split(',')] for l in path.read_text().splitlines() if l.strip()]
  col=lambda t:np.array([float(l[head.index(t)]) for l in lines if l[head.index('Flg')]=='0'])
  lo,la,z=col('Pt_Longitude'),col('Pt_Latitude'),col('Pt_Radius')*1000-moon
  f=table('facts.json','file')[f'site-{name}.png'];tile=decoded(out/f['file'],f['low'],f['high']);m=f['metresPerPixel']
  east=lambda a:(a-f['lon']+180)%360-180
  x=255.5+np.radians(east(lo))*moon*math.cos(math.radians(f['lat']))/m;y=255.5-np.radians(la-f['lat'])*moon/m
  ours=between(tile,y,x);away=np.hypot(np.radians((lo-lon+180)%360-180)*np.cos(np.radians(la)),np.radians(la-lat))*moon
  k=int(np.argmin(away));off=np.abs(ours-z);some=np.linspace(0,len(z)-1,14).round().astype(int)[1:-1]
  keep('checks.json','name',dict(name='site-'+tag,kind='shot',file=f['file'],point=point,lat=round(lat,5),lon=round(lon,5),shotLat=round(float(la[k]),7),shotLon=round(float((lo[k]+180)%360-180),7),
   away=round(float(away[k]),1),lola=round(float(z[k]),2),ours=round(float(ours[k]),2),shots=len(z),median=round(float(np.median(off)),2),most=round(float(off.max()),2),some=[[round(float(la[i]),6),round(float((lo[i]+180)%360-180),6),round(float(z[i]),1)] for i in some],
   source='LOLA RDR, single laser shot, height above 1737.4 km, https://oderest.rsl.wustl.edu/livegds/'))
  print(f'  {tag}: shot {away[k]:.0f} m away, laser {z[k]:.1f}, ours {ours[k]:.1f}, off {ours[k]-z[k]:+.1f}; {len(z)} shots, median {np.median(off):.1f}, most {off.max():.1f}')

@bake
def published():
 """Heights that others have published, for the test to compare with the finished files."""
 def put(name,file,lat,lon,height,within,source):
  keep('checks.json','name',dict(name=name,kind='height',file=file,lat=lat,lon=lon,published=height,within=within,source=source))
  print(f'  {name}: {height} m at {lat}, {lon}')
 put('the highest place of the Moon','moon-height.png',5.4125,-158.6335,10786,1500,'LROC, Highest Point on the Moon, https://www.lroc.asu.edu/images/249; our cells are means over 11 km')
 put('the summit of Olympus Mons','mars-height.png',18.65,-133.8,21200,2500,'the usual figure of about 21.2 km above the areoid; our cells are means over 21 km')
 for rover,tile,first,last in (('MSL','gale','where Curiosity landed','where Curiosity stood when this was baked'),('M20','jezero','where Perseverance landed','where Perseverance stood when this was baked')):
  for name,file in ((first,rover+'_waypoints.json'),(last,rover+'_waypoints_current.json')):
   path=cache/file
   if not path.exists():curl(f'https://mars.nasa.gov/mmgis-maps/{rover}/Layers/json/{file}',path,*(() if 'current' in file else ('-r','0-1499')))
   told(f'https://mars.nasa.gov/mmgis-maps/{rover}/Layers/json/{file}',path);text=path.read_text()
   v=lambda key:float(re.search(rf'"{key}": *(-?[\d.]+)',text)[1])
   put(name,f'site-{tile}.png',round(v('lat'),6),round(v('lon'),6),v('elev_geoid'),150,f'NASA/JPL, way of the rover, sol {v("sol"):.0f}, height above the areoid, https://mars.nasa.gov/mmgis-maps/{rover}/Layers/json/{file}; our cells are 463 m wide')

# --- Run ---
out.mkdir(exist_ok=True)
for name in wanted or list(bakes):
 print(name);bakes[name]()
