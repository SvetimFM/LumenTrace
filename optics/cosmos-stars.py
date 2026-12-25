#!/usr/bin/env python3
"""Bakes what stands behind the planets: python -I optics/cosmos-stars.py CACHE OUT [stars milkyway galaxies firstlight group]

CACHE holds the raw downloads (never in the tree), OUT is dist/cosmos/. Needs numpy and PIL, and ffmpeg for the EXR.

stars       -> stars3d.bin     Yale Bright Star Catalogue, 5th rev. (Hoffleit & Warren 1991, public domain), CACHE/bsc.gz
                               from ftp/cats/V/50/catalog.gz of a VizieR mirror; names from the IAU Catalog of Star Names
                               (CACHE/csn.txt, IAU-CSN.txt, CC BY). Hipparcos and Gaia are CC BY-NC 3.0 IGO: not used.
milkyway    -> milkyway.jpg    NASA SVS Deep Star Maps 2020 (svs.gsfc.nasa.gov/4851), milkyway_2020_4k_gal.exr, public domain.
galaxies    -> galaxies.bin    2MASS Redshift Survey (Huchra et al. 2012, ApJS 199, 26), table3 as CACHE/2mrs.tsv
                               (columns RAJ2000 DEJ2000 Ktmag type cz CAT, tab separated).
firstlight  -> firstlight.jpg  WMAP nine year ILC map (NASA / WMAP Science Team, lambda.gsfc.nasa.gov), wmap_ilc_9yr_v5.fits.
group       prints the table of the Local Group for dist/cosmos-deep.js from McConnachie 2012 (AJ 144, 4), CACHE/mcc.tsv.

stars3d.bin, little endian:
  0  'LTS3'   4  uint32 count   8  uint32 bytes of names   12  uint32 0
  16 count records of 16 bytes: float32 x, y, z in parsec (equatorial J2000, the Sun at 0),
     int16 absolute magnitude V times 100, uint8 (B-V + 0.5) times 100, uint8 flags
     flags: 1 distance from a trigonometric parallax of the catalogue, 2 from a dynamical parallax,
            4 filled: from the spectral type (parallax missing or below 0.025 arcsec), 8 filled: default distance,
            16 typed from the literature (the nearest stars that the catalogue lacks), 32 the Sun
  then names, UTF-8, one line each: index TAB name. Record 0 is the Sun.
galaxies.bin, little endian:
  0  'LTG1'   4  uint32 count   8  float32 megaparsec per unit   12  float32 H0
  16 count records of 8 bytes: int16 x, y, z (equatorial J2000, units as said), uint8 (absolute K magnitude + 28) times 10,
     uint8 kind: 0 elliptical or lenticular, 1 spiral, 2 late or irregular, 3 unknown
"""
import gzip,hashlib,math,re,struct,subprocess,sys
from pathlib import Path
import numpy as np

DEFAULT_PC=150.0     # where a star without any hint of distance is put: the median of the others
TRIG=0.025           # arcsec: below this a ground based parallax of +-0.008 says little
H0=70.0
# IAU 1958 galactic system in J2000 (pole 192.85948, 27.12825, node 32.93192). Rows: galactic axes in equatorial.
def galactic():
    a,d,t=(math.radians(v) for v in (192.85948,27.12825,122.93192))
    pole=np.array([math.cos(d)*math.cos(a),math.cos(d)*math.sin(a),math.sin(d)])
    # n: from the galactic pole towards the celestial pole, which lies at galactic longitude t.
    n=np.cross(np.cross(pole,[0,0,1.0]),pole);n/=np.linalg.norm(n);m=np.cross(pole,n)
    x=math.cos(t)*n-math.sin(t)*m
    return np.array([x,np.cross(pole,x),pole])
G=galactic()

# Absolute magnitude from the MK type (Schmidt-Kaler 1982, rounded). Key: O0=0, B0=10, A0=20, F0=30, G0=40, K0=50, M0=60.
MK={'V':[(5,-5.7),(9,-4.5),(10,-4.0),(12,-2.45),(15,-1.2),(18,-.25),(20,.65),(22,1.3),(25,1.95),(30,2.7),(32,3.0),(35,3.5),(38,4.0),(40,4.4),(42,4.7),(45,5.1),(48,5.5),(50,5.9),(52,6.4),(55,7.35),(60,8.8),(62,9.9),(65,12.3)],
 'IV':[(10,-4.7),(15,-1.8),(20,.3),(25,1.3),(30,2.0),(35,2.4),(40,3.0),(45,3.1),(50,3.1),(60,3.1)],
 'III':[(9,-5.6),(10,-5.1),(15,-2.2),(20,0.0),(25,.7),(30,1.5),(35,1.6),(40,1.0),(45,.9),(50,.7),(52,.5),(55,-.2),(60,-.4),(62,-.6),(65,-.3)],
 'II':[(10,-5.4),(15,-4.2),(20,-3.0),(30,-2.5),(40,-2.3),(50,-2.3),(60,-2.5),(65,-2.6)],
 'Ib':[(9,-6.1),(15,-5.4),(20,-5.2),(30,-5.1),(40,-4.8),(45,-4.6),(50,-4.3),(55,-4.4),(60,-4.5),(65,-4.8)],
 'Iab':[(9,-6.5),(15,-6.2),(20,-6.3),(30,-6.6),(40,-6.4),(50,-6.0),(60,-5.6),(65,-5.6)],
 'Ia':[(9,-7.0),(15,-7.0),(18,-7.1),(20,-7.1),(25,-7.7),(30,-8.2),(40,-8.0),(50,-7.7),(60,-7.5),(65,-7.0)]}
def spectral(sp):
    """Absolute magnitude from a spectral type, or None."""
    m=re.search(r'([OBAFGKM])(\d(?:\.\d)?)?',sp)
    if not m:
        return -.5 if re.search(r'[CSNR]\d',sp) else -4.5 if 'W' in sp else None
    key='OBAFGKM'.index(m.group(1))*10+float(m.group(2) or 5)
    rest=sp[m.end():]
    cls=re.findall(r'Iab|Ia|Ib|III|II|IV|V',rest)[:2] or ['V']
    if len(cls)==2 and not re.search(re.escape(cls[0])+r'\s*[-/]\s*'+re.escape(cls[1]),rest):cls=cls[:1]
    out=[]
    for c in cls:
        t=MK[c];out.append(float(np.interp(key,[a for a,_ in t],[b for _,b in t])))
    return sum(out)/len(out)

# The nearest stars that a catalogue of bright stars lacks. RA, Dec (deg, J2000), parallax (mas), V, B-V.
# From the RECONS list of the hundred nearest systems (Henry et al. 2006, 2018) and the papers named there.
NEAR=[('Proxima Centauri',217.4289,-62.6795,768.5,11.13,1.82),("Barnard's Star",269.4521,4.6934,547.0,9.51,1.71),
 ('Wolf 359',164.1203,7.0147,415.2,13.51,2.03),('Lalande 21185',165.8341,35.9699,392.6,7.52,1.44),
 ('Luyten 726-8',24.7563,-17.9503,373.7,12.54,1.87),('Ross 154',282.4557,-23.8362,336.0,10.43,1.76),
 ('Ross 248',355.4792,44.1750,316.4,12.29,1.92),('Lacaille 9352',346.4667,-35.8531,304.1,7.34,1.50),
 ('Ross 128',176.9349,0.8044,296.3,11.13,1.76),('EZ Aquarii',339.6392,-15.2992,293.6,12.3,1.96),
 ('Struve 2398',280.6946,59.6303,283.8,8.90,1.53),('Groombridge 34',4.5954,44.0231,280.7,8.08,1.56),
 ('DX Cancri',127.4554,26.7761,279.3,14.78,2.08),('GJ 1061',53.9988,-44.5125,272.2,13.03,1.90),
 ('YZ Ceti',18.1275,-16.9989,269.1,12.02,1.81),("Luyten's Star",111.8521,5.2258,264.1,9.86,1.57),
 ("Teegarden's Star",43.2538,16.8814,261.0,15.14,2.1),("Kapteyn's Star",77.9192,-45.0183,254.2,8.85,1.57),
 ('Lacaille 8760',319.3138,-38.8675,251.9,6.67,1.40),('Kruger 60',336.9979,57.6958,249.4,9.79,1.61),
 ('Wolf 1061',247.5754,-12.6625,232.2,10.07,1.60),("van Maanen's Star",12.2913,5.3886,231.8,12.37,.55)]
GREEK=dict(Alp='α',Bet='β',Gam='γ',Del='δ',Eps='ε',Zet='ζ',Eta='η',The='θ',Iot='ι',Kap='κ',Lam='λ',Mu='μ',Nu='ν',Xi='ξ',Omi='ο',Pi='π',Rho='ρ',Sig='σ',Tau='τ',Ups='υ',Phi='φ',Chi='χ',Psi='ψ',Ome='ω')

def unit(ra,dec):
    ra,dec=np.radians(ra),np.radians(dec);return np.array([np.cos(dec)*np.cos(ra),np.cos(dec)*np.sin(ra),np.sin(dec)])
def said(path):
    b=Path(path).read_bytes();print(f'{path}  {len(b)} bytes  sha256 {hashlib.sha256(b).hexdigest()[:16]}')

def stars(cache,out):
    names={}
    for l in open(cache/'csn.txt',encoding='utf8'):
        if l[0] in '#$':continue
        t=l.split();i=next((i for i,v in enumerate(t) if re.fullmatch(r'\d{4}-\d\d-\d\d',v)),None)
        if i and t[i-3]!='_':names[int(t[i-3])]=l[18:36].strip()
    rows=[(0,0,0,4.83,.656,32,'Sun')];count=dict(trig=0,dynamical=0,spectral=0,default=0,near=len(NEAR))
    for l in gzip.open(cache/'bsc.gz','rt',encoding='latin1'):
        if len(l)<114 or not l[102:107].strip() or not l[75:77].strip():continue
        v=float(l[102:107])
        if v>6.5:continue
        ra=15*(int(l[75:77])+int(l[77:79])/60+float(l[79:83])/3600)
        dec=(int(l[84:86])+int(l[86:88])/60+int(l[88:90])/3600)*(-1 if l[83]=='-' else 1)
        bv=float(l[109:114]) if l[109:114].strip() else .6
        plx=float(l[161:166]) if l[161:166].strip() else 0
        if plx>=TRIG:
            d=1/plx;flag=2 if l[160]=='D' else 1;count['dynamical' if flag==2 else 'trig']+=1
        else:
            m=spectral(l[127:147])
            if m is None:d=DEFAULT_PC;flag=8;count['default']+=1
            else:d=10**((v-m+5)/5);flag=4;count['spectral']+=1
        hd=int(l[25:31]) if l[25:31].strip() else 0
        name=names.get(hd)
        if not name:
            raw=l[4:14];m=re.match(r'\s*(\d+)?\s*([A-Z][a-z]{1,2})?\s*(\d)?\s*([A-Z][A-Za-z]{2})\s*$',raw)
            if m and (m.group(2) in GREEK or m.group(1)):
                name=(GREEK[m.group(2)]+({'1':'¹','2':'²','3':'³'}.get(m.group(3),m.group(3) or '')) if m.group(2) in GREEK else m.group(1))+' '+m.group(4)
        p=unit(ra,dec)*d
        rows.append((p[0],p[1],p[2],v-5*math.log10(d/10),bv,flag,name or ''))
    for name,ra,dec,plx,v,bv in NEAR:
        d=1000/plx;p=unit(ra,dec)*d;rows.append((p[0],p[1],p[2],v-5*math.log10(d/10),bv,16,name))
    body=b''.join(struct.pack('<fffhBB',x,y,z,round(max(-327,min(327,m))*100),max(0,min(255,round((bv+.5)*100))),f) for x,y,z,m,bv,f,_ in rows)
    text=''.join(f'{i}\t{r[6]}\n' for i,r in enumerate(rows) if r[6]).encode()
    (out/'stars3d.bin').write_bytes(b'LTS3'+struct.pack('<III',len(rows),len(text),0)+body+text)
    print('stars',len(rows),count,'named',sum(1 for r in rows if r[6] and r[6][0].isupper() and ' ' not in r[6][:3]));said(out/'stars3d.bin')

def milkyway(cache,out):
    w,h=2048,1024;raw=cache/'milkyway.raw'
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(cache/'milkyway_2020_4k_gal.exr'),'-vf',f'scale={w}:{h}:flags=area','-pix_fmt','gbrpf32le','-f','rawvideo',str(raw)],check=True)
    a=np.fromfile(raw,'<f4').reshape(3,h,w);raw.unlink();g,b,r=a
    y=.2126*r+.7152*g+.0722*b
    # The brightest parts at a scale of one degree: 21.0 mag per square arcsecond in V (the Sagittarius clouds).
    k=6;s=y[:h//k*k,:w//k*k].reshape(h//k,k,w//k,k).mean((1,3))
    bright=np.percentile(s,99.9);top=np.percentile(y,99.99)
    from PIL import Image
    rgb=np.clip(np.stack([r,g,b],-1)/top,0,1)**(1/2.2)
    Image.fromarray((rgb*255+.5).astype('u1')).save(out/'milkyway.jpg',quality=86,optimize=True)
    white=1.08e5*10**(-.4*21.0)*top/bright
    print(f'milkyway: code 255 is {white:.4e} cd/m2 (MILKY_WHITE in dist/cosmos-deep.js), value = white * (code/255)^2.2; brightest degree {bright:.4g}, top {top:.4g}, median {np.median(y):.4g}')
    said(out/'milkyway.jpg')

def galaxies(cache,out):
    rows=[];left=dict(near=0,far=0,blank=0)
    for l in open(cache/'2mrs.tsv',encoding='latin1'):
        t=l.rstrip('\n').split('\t')
        if len(t)<6 or not re.match(r'\s*\d',t[0]):continue
        if not t[4].strip():left['blank']+=1;continue
        ra,dec,k,cz=float(t[0]),float(t[1]),float(t[2]),float(t[4])
        p=unit(ra,dec);g=G@p
        # To the frame of the Local Group (IAU: 300 km/s towards l 90, b 0), then Hubble's law.
        d=(cz+300*g[1])/H0
        if d<10:left['near']+=1;continue
        if d>400:left['far']+=1;continue
        m=re.match(r'\s*(-?\d+)',t[3]);kind=3
        if m:
            T=int(m.group(1));kind=0 if T<=0 else 1 if T<=6 else 2 if T<=20 else 3
        rows.append((*(p*d),k-5*math.log10(d*1e5),kind))
    scale=400/32000
    body=b''.join(struct.pack('<hhhBB',round(x/scale),round(y/scale),round(z/scale),max(0,min(255,round((m+28)*10))),kind) for x,y,z,m,kind in rows)
    (out/'galaxies.bin').write_bytes(b'LTG1'+struct.pack('<Iff',len(rows),scale,H0)+body)
    print('galaxies',len(rows),'left out',left);said(out/'galaxies.bin')

def pixel_nest(nside,theta,phi):
    """HEALPix ang2pix in the nested scheme (Gorski et al. 2005), for arrays."""
    z=np.cos(theta);za=np.abs(z);tt=(phi%(2*np.pi))/(np.pi/2)
    jp=np.floor(nside*(.5+tt)-nside*z*.75).astype('i8');jm=np.floor(nside*(.5+tt)+nside*z*.75).astype('i8')
    ifp=jp//nside;ifm=jm//nside
    face=np.where(ifp==ifm,(ifp&3)+4,np.where(ifp<ifm,ifp&3,(ifm&3)+8))
    ix=jm&(nside-1);iy=nside-(jp&(nside-1))-1
    ntt=np.minimum(tt.astype('i8'),3);tp=tt-ntt;tmp=nside*np.sqrt(3*(1-za))
    jp2=np.minimum((tp*tmp).astype('i8'),nside-1);jm2=np.minimum(((1-tp)*tmp).astype('i8'),nside-1)
    cap=za>2/3;north=z>=0
    face=np.where(cap,np.where(north,ntt,ntt+8),face)
    ix=np.where(cap,np.where(north,nside-jm2-1,jp2),ix);iy=np.where(cap,np.where(north,nside-jp2-1,jm2),iy)
    def spread(v):
        o=np.zeros_like(v)
        for i in range(13):o|=((v>>i)&1)<<(2*i)
        return o
    return face*nside*nside+spread(ix)+2*spread(iy)

def firstlight(cache,out):
    b=(cache/'wmap_ilc_9yr_v5.fits').read_bytes();at=0;head={}
    def header(at):
        h={}
        while True:
            block=b[at:at+2880].decode('latin1');at+=2880
            for i in range(0,2880,80):
                c=block[i:i+80]
                if '=' in c[:10]:h[c[:8].strip()]=c[10:].split('/')[0].strip().strip("'").strip()
            if any(block[i:i+3]=='END' for i in range(0,2880,80)):return h,at
    _,at=header(0);h,at=header(at)
    n=int(h['NAXIS2']);row=int(h['NAXIS1']);nside=int(h['NSIDE'])
    assert h['ORDERING'].startswith('NEST') and h['TFORM1'].strip()=='E',h
    t=np.frombuffer(b,'>f4',n*row//4,at).reshape(n,row//4)[:,0].astype('f8')   # mK
    W,H=1024,512
    # The centre of the picture is the galactic centre, longitude grows to the left, as in milkyway.jpg.
    lon=(.5-(np.arange(W)+.5)/W)*2*np.pi;lat=(.5-(np.arange(H)+.5)/H)*np.pi
    L,B=np.meshgrid(lon,lat);v=t[pixel_nest(nside,np.pi/2-B,L)]/.2      # -1..1 is -200..200 microkelvin
    stops=np.array([[-1,0,.05,.45],[-.5,.1,.45,.9],[0,.92,.9,.8],[.5,.95,.55,.15],[1,.6,.05,.05]])
    v=np.clip(v,-1,1);rgb=np.stack([np.interp(v,stops[:,0],stops[:,i]) for i in (1,2,3)],-1)
    from PIL import Image
    Image.fromarray((rgb*255+.5).astype('u1')).save(out/'firstlight.jpg',quality=80,optimize=True)
    print(f'firstlight: nside {nside}, {h.get("TUNIT1")}, rms {t.std()*1000:.1f} microkelvin, coldest {t.min()*1000:.0f}, hottest {t.max()*1000:.0f}');said(out/'firstlight.jpg')

def group(cache,out):
    rows=[]
    for l in open(cache/'mcc.tsv',encoding='latin1'):
        t=l.rstrip('\n').split('\t')
        if len(t)<10 or t[0].strip() not in 'GALN' or not t[0].strip() or not t[6].strip():continue
        h,m,s=(float(v) for v in t[4].split());ra=15*(h+m/60+s/3600)
        d,mi,se=t[5].split();dec=(abs(float(d))+float(mi)/60+float(se)/3600)*(-1 if d.startswith('-') else 1)
        D=float(t[6]);V=float(t[7]) if t[7].strip() else None;R=float(t[8]) if t[8].strip() else None
        M=round(V-5*math.log10(D*100),1) if V is not None else None
        half=round(math.radians(R/60)*D,3) if R else None
        rows.append([t[1].strip(),round(ra,3),round(dec,3),D,M,half,t[3].strip(),t[2].strip()])
    import json
    for r in rows:print(' '+json.dumps(r,ensure_ascii=False,separators=(',',':'))+',')
    print(len(rows),'galaxies')

if __name__=='__main__':
    cache,out=Path(sys.argv[1]),Path(sys.argv[2]);out.mkdir(exist_ok=True)
    for name in sys.argv[3:] or ['stars','milkyway','galaxies','firstlight']:globals()[name](cache,out)
