"""Bake the measured Earth from public satellite and elevation data.

python3 optics/earth-survey.py CACHE

CACHE holds the downloads (about 700 MB) and is reused. Needs numpy, ffmpeg,
cwebp and node. Writes dist/earth-surface-{2,4}k.webp and dist/earth-fields-{2,4}k.webp.

Surface   Land has the surface reflectance that MODIS measured in five Junes
          (MCD43A4), with the vegetation index of VIIRS, in the colours of
          Sentinel-2 (optics/marble.mjs). Where it has none, as in the polar
          night, and in shallow seas and lakes, the Blue Marble Next Generation
          of June 2004 tells the colour. The open sea has the colour of its
          plankton (optics/sea.py), from the chlorophyll that VIIRS saw between
          6 and 22 June 2026. Sea ice concentration comes from the GHRSST MUR
          analysis of 14 June 2026. The upper half is the land, the lower half the
          water. Each goes on under the other, because the compression would smear
          the two into each other on every coast. A cell shows the one that covers
          more of it. By the sea a quarter of land is enough, so that small islands
          have a colour.
Fields    Six monochrome planes, stacked from the top.
  cloud   Scaled optical depth from the median of three VIIRS overpasses on
          14 June 2026. The median rejects sun glint and swath gaps. The last
          degrees before the date line show the day after, which goes on there.
  light   VIIRS Black Marble 2016, without its moonlit background.
  east    Surface slope towards the east, signed square root code.
  north   Surface slope towards the north. Terrain Tiles (Terrarium), zoom 5.
  water   White where the cell has the colour of its water, otherwise black.
  lake    Share of water in the MODIS mask at 250 m where the vector coast
          (optics/earth-masks.py) has land. The sea and wide lakes have their shore
          from there.

Every plane is equirectangular with its first row at 90 N and its first
column at 180 W. The kernels decode them in optics/planet-path.h.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import re
import subprocess
import sys
import urllib.request

import numpy as np

import sea

DAY, NEXT = '2026-06-14', '2026-06-15'
GIBS = 'https://gibs.earthdata.nasa.gov/'
TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/5/{}/{}.png'
W, H = 4096, 2048
# A slope of 0.25 fills the signed code. Averaging terrain over a 10 km cell
# removes most of its slope. SLOPE_GAIN restores the variance of the source.
SLOPE_LIMIT, SLOPE_GAIN = .25, 2.4
DEPTH_LIMIT = 4.
# How many degrees before the date line the clouds begin to change over to the next day.
DATE_LINE = 16


def fetch(url, path):
    for attempt in range(4):
        if path.is_file() and path.stat().st_size:
            return path
        try:
            with urllib.request.urlopen(url, timeout=180) as r:
                data = r.read()
            if path.suffix == '.png' and data[:4] != b'\x89PNG':
                raise OSError('Not an image: ' + url)
            path.write_bytes(data)
        except OSError:
            if attempt == 3:
                raise
    return path


def read(path, channels=3):
    size = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries',
                                    'stream=width,height', '-of', 'csv=p=0', path]).decode()
    w, h = map(int, size.strip().split(','))
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt',
                                   'rgb24' if channels == 3 else 'rgba', '-'])
    return np.frombuffer(raw, np.uint8).reshape(h, w, channels)


def layer(cache, name, day, side, channels=3, columns=range(4)):
    """One global layer as eight 90 degree squares, or some of their columns."""
    def square(ij):
        i, j = ij
        x, y = 90*i-180, 90*j-90
        url = (GIBS+'wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&SRS=EPSG:4326'
               f'&STYLES=&FORMAT=image/png&LAYERS={name}&TIME={day}&BBOX={x},{y},{x+90},{y+90}&WIDTH={side}&HEIGHT={side}')
        return read(fetch(url, cache/f'{name}_{day}_{side}_{i}{j}.png'), channels)
    with ThreadPoolExecutor(4) as pool:
        tiles = list(pool.map(square, [(i, j) for j in (1, 0) for i in columns]))
    return np.vstack([np.hstack(tiles[:len(columns)]), np.hstack(tiles[len(columns):])])


def half(a):
    return (a[::2, ::2]+a[1::2, ::2]+a[::2, 1::2]+a[1::2, 1::2])/4


def box(a, r):
    """Mean over a (2r+1) square. Longitude wraps, latitude clamps."""
    p = np.pad(np.pad(a, ((r, r), (0, 0)), 'edge'), ((0, 0), (r, r)), 'wrap').astype(np.float64)
    c = np.pad(p, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    n = 2*r+1
    return ((c[n:, n:]-c[:-n, n:]-c[n:, :-n]+c[:-n, :-n])/(n*n)).astype(np.float32)


def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def linear(a):
    return (a.astype(np.float32)/255)**2.2


def decode(cache, name, url, a, middle):
    """The numbers behind the colours of a layer, and where it has any."""
    table = {}
    for r, g, b, span in re.findall(r'rgb="(\d+),(\d+),(\d+)" transparent="false"[^>]*? value="([^"]+)"',
                                    fetch(url, cache/(name+'.xml')).read_text()):
        # The last bin of the published scale is a single value or open ended.
        limits = [float(x) for x in re.findall(r'\d+(?:\.\d+)?(?:[eE]-?\d+)?', span)]
        table[int(r) << 16 | int(g) << 8 | int(b)] = middle(limits)
    keys = np.array(sorted(table))
    values = np.array([table[k] for k in keys], np.float32)
    a = a.astype(np.int64)
    code = a[..., 0] << 16 | a[..., 1] << 8 | a[..., 2]
    i = np.clip(np.searchsorted(keys, code), 0, len(keys)-1)
    return values[i], (keys[i] == code) & (a[..., 3] > 0), values.max()


def sea_ice(cache):
    caps = fetch(GIBS+'wmts/epsg4326/best/1.0.0/WMTSCapabilities.xml', cache/'wmts.xml').read_text()
    url = next(u for u in sorted(set(re.findall(r"https?://[^\"'<> ]*colormaps/v1\.0/[^\"'<> ]*\.xml", caps)))
               if 'MUR_Sea_Ice' in u or 'GHRSST_Sea_Ice' in u)
    a = layer(cache, 'GHRSST_L4_MUR_Sea_Ice_Concentration', DAY, 1024, 4)
    ice, known, most = decode(cache, 'sea-ice', url, a, lambda x: sum(x)/len(x))
    ice = np.where(known, ice/most, 0).astype(np.float32)
    assert ice[60:300].mean() > .1, 'No Arctic sea ice was decoded'
    return ice


def plankton(cache):
    """Median of clear days, as a power of ten of mg/m3."""
    seen = []
    for day in range(6, 23, 2):
        for satellite in ('NOAA20', 'NOAA21'):
            a = layer(cache, f'VIIRS_{satellite}_Chlorophyll_a', f'2026-06-{day:02d}', 1024, 4)
            c, known, _ = decode(cache, 'chlorophyll', GIBS+'colormaps/v1.0/VIIRS_Chlorophyll.xml', a,
                                 lambda x: np.log10((x[0]*x[-1])**.5))
            seen.append(np.where(known, c, np.nan).astype(np.float32))
    seen = np.stack(seen)
    known = np.isfinite(seen).any(0)
    tone = np.zeros(known.shape, np.float32)
    tone[known] = np.nanmedian(seen[:, known], 0)
    # The polar night and seas that stayed cloudy continue their neighbours.
    return np.where(known, tone, box(grown(tone, known, (2, 6, 20, 60, 180)), 2))


def grown(a, known, rings):
    """Continue the known pixels over the others, from the nearest ones outwards."""
    amount = known.astype(np.float32)
    fill = np.where(known, a, 0)
    for r in rings:
        near = box(amount, r)
        fill = np.where(known, a, np.where(amount > 0, fill, box(fill*amount, r)/np.maximum(near, 1e-4)))
        amount = np.maximum(amount, (near > 1e-4).astype(np.float32))
    # A lake far from any open water keeps what it has.
    return np.where(amount > 0, fill, a)


def shared():
    """The numbers of dist/ground-colour.js. The squares around a place have the same colours."""
    names = 'unlifted likeSentinel bareBlue leafBlue greenLike greenest onLand inGrass inLeaf overLand overWater'.split()
    script = (Path(__file__).resolve().parents[1]/'dist/ground-colour.js').as_uri()
    out = subprocess.check_output(['node', '--input-type=module', '-e',
        f'import * as m from {json.dumps(script)};console.log(JSON.stringify({json.dumps(names)}.map(k=>m[k].length?Array.from(m[k]):m[k])))'])
    return dict(zip(names, (np.array(x, np.float32) for x in json.loads(out))))


def marble(codes, water, known):
    """marbleColour() of dist/ground-colour.js"""
    r, g, b = (np.log(codes[..., i]/255+.02) for i in range(3))
    red, blue = r-g, b-g
    x = [1, g, red, blue] if water else [1, g, red, blue, g*g, g*red, g*blue]
    rows, rest = known['overWater' if water else 'overLand'], .006 if water else .012
    seen = np.stack([np.clip(np.exp(sum(k*q for k, q in zip(row, x)))-rest, 0, .95) for row in rows], -1).astype(np.float32)
    if water:
        # wetHue()
        seen[..., 1] = np.maximum(seen[..., 1], known['greenest']*np.sqrt(seen[..., 0]*seen[..., 2]))
    return seen


def land_colour(red, green, blue, near, known):
    """landColour() of dist/ground-colour.js"""
    index = (near-red)/np.maximum(1e-4, near+red)
    grass, leaf = np.clip((index-.2)/.3, 0, 1), np.clip((index-.5)/.3, 0, 1)
    seen = np.stack([red, green, blue], -1)
    mix = [(known['onLand'], 1-grass), (known['inGrass'], grass-leaf), (known['inLeaf'], leaf)]
    return sum((seen@m.T)*w[..., None] for m, w in mix)


def reflectance(cache, known, codes):
    """wideLand() of dist/ground-colour.js, where a June had a clear day."""
    days = np.stack([layer(cache, 'MODIS_Combined_L3_Nadir-BRDF_Daily', f'{year}-06-14', 2048) for year in range(2022, 2027)])
    seen = []
    for year in (2024, 2025, 2026):
        a = layer(cache, 'VIIRS_NOAA20_L3_NDVI_Monthly', f'{year}-06-01', 2048, 4)
        n, there, _ = decode(cache, 'ndvi', GIBS+'colormaps/v1.0/MODIS_L3_NDVI.xml', a, lambda x: sum(x)/len(x))
        seen.append(np.where(there, n, 0).astype(np.float32))
    index = np.median(np.stack(seen), 0)
    colour = marble(codes, False, known)
    for y in range(0, len(index), 256):
        part = days[:, y:y+256]
        dark = known['unlifted'][part[..., 2]]+.5*known['unlifted'][part[..., 0]]
        dark[(np.abs(part.astype(np.int16)-128) < 3).all(-1)] = 9
        order = np.argsort(dark, 0, 'stable')
        dark = np.take_along_axis(dark, order, 0)
        bands = known['unlifted'][np.take_along_axis(part, order[..., None], 0)]
        count = (dark < 9).sum(0)
        # clearest(): what three days agree on, or two that are far darker, or else the second darkest.
        top = dark+.012+.15*np.maximum(0, dark)
        group = []
        for n in (2, 3):
            same = np.stack([(k+n <= count) & (dark[k+n-1] <= top[k]) for k in range(len(days)-n+1)])
            group.append((same.any(0), same.argmax(0)))
        (two, a), (three, b) = group
        value = [np.take_along_axis(dark, k[None], 0)[0] for k in (a, b)]
        first = np.where(three & ~(value[1]-value[0] > .05), b, a)
        first = np.where(two, first, np.minimum(1, np.maximum(0, count-1)))
        limit = np.where(two, np.take_along_axis(top, first[None], 0)[0], -9)
        use = (np.arange(len(days))[:, None, None] >= first) & (dark <= limit)
        use |= np.arange(len(days))[:, None, None] == first
        code = (bands*use[..., None]).sum(0)/use.sum(0)[..., None]
        red, green = (np.maximum(.002, a*code[..., i]+b) for i, (a, b) in enumerate(known['likeSentinel']))
        n = np.clip(known['greenLike'][0]*index[y:y+256]+known['greenLike'][1], -.5, .95)
        leaf = smooth(.4, .6, n)
        bare, (a, b) = code[..., 1:]@known['bareBlue'][:2]+known['bareBlue'][2], known['leafBlue']
        blue = np.maximum(.002, bare+(a*code[..., 1]+b-bare)*leaf)
        # In the wettest tropics a veil stays in all five Junes. No forest sends that much blue back.
        veil = np.where(count > 0, smooth(.046, .077, code[..., 2])*leaf, 1)[..., None]
        own = colour[y:y+256]
        own[..., 2] = np.where(count > 0, np.minimum(own[..., 2], .48*own[..., 1]), own[..., 2])
        colour[y:y+256] = land_colour(red, green, blue, red*(1+n)/(1-n), known)*(1-veil)+own*veil
    return np.clip(colour, 0, .97)


def surface(cache, ice):
    """Colour of the land, colour of the water and share of water for every pixel of the source."""
    known = shared()
    codes = layer(cache, 'BlueMarble_NextGeneration', '2004-06-01', 2048).astype(np.float32)
    codes[:24] = codes[24]
    mask = layer(cache, 'MODIS_Water_Mask', '2009-01-01', 4096, 4)[..., 3] > 0
    wet = half(mask.astype(np.float32))
    # Where a tide or a dam has moved the bank, believe the picture. Shelves
    # of ice are land here, whatever is below them.
    wet = np.where(codes.min(-1) > 150, 0, np.maximum(wet, codes[..., 2] > codes[..., 0]+8))
    land = reflectance(cache, known, codes)
    tones = np.linspace(-2, 1.5, 71)
    clear = np.array([sea.colour(10**x) for x in tones], np.float32)
    tone = plankton(cache).repeat(2, 0).repeat(2, 1)
    open_sea = np.stack([np.interp(tone, tones, clear[:, i]) for i in range(3)], -1).astype(np.float32)
    # The picture is painted in one blue where the sea is deep. Next to that it has
    # dark water of any hue. Banks of sand and mud are bright.
    seen = smooth(12, 28, codes[..., :2].max(-1))[..., None]
    water = open_sea*(1-seen)+marble(codes, True, known)*seen
    # Pixels at a bank show land as well, and flats that fall dry show mud. The
    # water there continues the next open one.
    whole = box((wet >= .5).astype(np.float32), 1) > .999
    muddy = (codes[..., 0] >= codes[..., 1]) & (codes.max(-1) > 8) & (codes.max(-1) < 60)
    sure = whole & ~muddy
    water = np.stack([np.maximum(0, grown(water[..., i], sure, (1, 3, 9, 27))) for i in range(3)], -1)
    # So does the land there. An island too narrow for a dry neighbourhood has at least
    # its driest pixels.
    for dry, rings in ((wet < .1, (1, 3, 9)), (box(wet, 1) < .1, (1, 3))):
        land = np.stack([grown(land[..., i], dry, rings) for i in range(3)], -1)
    # Old floes are brighter than the leads between them. The pattern
    # follows the measured concentration without inventing an ice edge.
    ice[:12] = ice[12]
    floes = smooth(.12, .95, box(ice, 1)).repeat(2, 0).repeat(2, 1)[..., None]
    water = water*(1-floes)+np.array([.62, .70, .76], np.float32)*floes
    return land, water, wet


def coast(h, w):
    """How much of each point is land for the vector coast, as landShare() in dist/earth-coast.js."""
    root = Path(__file__).resolve().parents[1]
    script = 'const {unpackMasks,earthMasks}=await import(process.argv[1]);process.stdout.write(unpackMasks(earthMasks()))'
    packed = subprocess.run(['node', '--input-type=module', '-e', script, (root/'dist/earth-coast.js').as_uri()], capture_output=True, check=True).stdout
    bits = np.unpackbits(np.frombuffer(packed, np.uint8), bitorder='little').astype(np.float32)

    def layer_at(start, wide, high, u, v):
        x, y = np.clip(u*wide-.5, 0, wide-1.001), np.clip(v*high-.5, 0, high-1.001)
        i, fx, fy = np.floor(x).astype(np.int64)+wide*np.floor(y).astype(np.int64), x % 1, y % 1
        i += 8*start
        top, low = (1-fx)*bits[i]+fx*bits[i+1], (1-fx)*bits[i+wide]+fx*bits[i+wide+1]
        return smooth(0, 1, ((1-fy)*top+fy*low-.27)/.46)

    def inset(x, y):
        return smooth(0, .08, np.minimum(np.minimum(x, y), np.minimum(1-x, 1-y)))

    out = np.empty((h, w), np.float32)
    lon = ((np.arange(w)+.5)*360/w-180)[None, :]
    for row in range(0, h, 128):
        lat = (90-(np.arange(row, min(h, row+128))+.5)*180/h)[:, None]
        value = layer_at(0, 4096, 2048, (180+lon)/360, np.broadcast_to((90-lat)/180, (len(lat), w)))
        a, b = (lon+132)/16, (54-lat)/12
        t = inset(a, b)
        if t.max() > 0:
            value = value*(1-t)+t*layer_at(1048576, 2048, 1536, a, np.broadcast_to(b, (len(lat), w)))
            x, y = lon+123, 48-lat
            k = inset(x, y)
            value = value*(1-k)+k*layer_at(1441792, 1024, 1536, x, np.broadcast_to(y, (len(lat), w)))
        out[row:row+128] = value
    return out


def continued(a, known):
    """Carry the known cells on over the others, so that no edge is left to compress."""
    h, w = known.shape
    if h < 2 or known.all():
        return a
    weight = known.astype(np.float32)
    near = half(weight)
    wide = continued(np.stack([half(a[..., i]*weight) for i in range(3)], -1)/np.maximum(near, 1e-6)[..., None], near > 0)
    wide = np.stack([box(wide[..., i].repeat(2, 0).repeat(2, 1), 1) for i in range(3)], -1)
    return np.where(known[..., None], a, wide).astype(np.float32)


def cells(land, water, wet, shore, n):
    """The colours of land and of water, each a mean over its own part of n by n pixels.

    Which of the two a cell shows, and the share of lakes. A lake that the coast knows
    gets its shore from there: a share on top of that draws lakes a twentieth too wide.
    """
    h, w = wet.shape
    def mean(a):
        return a.reshape(h//n, n, w//n, n).mean((1, 3))
    lake = (wet >= .5).astype(np.float32)
    share, inland = mean(lake), mean(lake*(shore > .5))
    dry = share < np.where(inland < .5*share, .75, .5)
    soil = np.stack([mean(land[..., i]*(1-lake))/np.maximum(1-share, 1e-6) for i in range(3)], -1)
    sea = np.stack([mean(water[..., i]*lake)/np.maximum(share, 1e-6) for i in range(3)], -1)
    return continued(soil, dry), continued(sea, ~dry), 1-dry, inland


def picture(cache, ice):
    """The Blue Marble as it is published, with floes. The pictures of a cloudy day have its contrast."""
    rgb = linear(layer(cache, 'BlueMarble_NextGeneration', '2004-06-01', 2048))
    rgb = np.stack([half(rgb[..., i]) for i in range(3)], -1)
    ice = np.where(np.arange(len(ice))[:, None] < 12, ice[12], ice)
    ocean = (rgb[..., 2] > 1.35*rgb[..., 0]) & (rgb.sum(-1) < .16)
    t = (smooth(.12, .95, box(ice, 1))*ocean)[..., None]
    rgb = rgb*(1-t)+np.array([.62, .70, .76], np.float32)*t
    rgb[:12] = rgb[12]
    return rgb


def white(cache, day, columns=range(4)):
    """The median of three overpasses, and where there was any."""
    passes = np.stack([layer(cache, f'VIIRS_{s}_CorrectedReflectance_TrueColor', day, 1024, columns=columns)
                       for s in ('SNPP', 'NOAA20', 'NOAA21')])
    # Clouds are neutral. The darkest channel separates them from sand,
    # forest and turquoise water.
    valid = passes.max(-1) > 0
    seen = valid.any(0)
    median = np.zeros(seen.shape, np.float32)
    median[seen] = np.nanmedian(np.where(valid, linear(passes.min(-1)), np.nan)[:, seen], 0)
    return median, seen


def cloud(cache, ground, ice):
    median, seen = white(cache, DAY)
    # The satellites begin a day at the date line and come back to it 24 hours later.
    # Towards that line the picture changes over to the next day, which goes on there.
    after, there = white(cache, NEXT, (3,))
    h, w = median.shape
    t = np.where(there, smooth(180-DATE_LINE, 180, (np.arange(3*w//4, w)+.5)*360/w-180), 0)
    east = median[:, 3*w//4:]
    median[:, 3*w//4:] = np.where(seen[:, 3*w//4:], east+(after-east)*t, after)
    seen[:, 3*w//4:] |= there
    clear = box(ground.min(-1), 2)
    reflect = np.clip((median-clear)/np.maximum(.2, 1-clear), 0, .985)
    reflect = np.maximum(0, reflect-.012)/.988
    depth = -np.log(1-reflect)
    # Cloud over ice and snow has little contrast. Keep only the brightest
    # structure there and let the ice remain visible.
    bright = np.maximum(smooth(.25, .75, clear), smooth(.2, .8, box(ice, 3)))
    depth *= 1-.72*bright
    # The satellites cannot see the polar night. Continue each meridian
    # with increasingly smooth weather and no visible swath edge.
    edge = seen.astype(np.float32)
    fill, known = depth*edge, edge
    for _ in range(14):
        near, amount = box(box(fill*known, 40), 24), box(box(known, 40), 24)
        fresh = near/np.maximum(amount, 1e-3)
        fill = np.where(edge > 0, fill, fresh)
        known = np.maximum(known, (amount > .01).astype(np.float32))
    fill = np.where(edge > 0, fill, box(fill, 30))
    blend = smooth(.55, .99, box(edge, 9))*edge
    # Box sums can leave a rounding error below zero.
    depth = np.maximum(0, depth*blend+box(fill, 10)*(1-blend))
    # The first scan lines at the pole are empty in every pass.
    depth[:8] = depth[8]
    return depth


def light(cache):
    a = layer(cache, 'VIIRS_Black_Marble', '2016-01-01', 2048).astype(np.float32)
    # The published composite has a blue moonlit background. City light is
    # what exceeds its neighbourhood.
    luma = a@np.array([.42, .5, .08], np.float32)
    base = np.minimum(box(luma, 40), 40)
    signal = np.clip((luma-base-14)/200, 0, 1)
    signal *= smooth(-12, 12, a[..., 0]-.80*a[..., 2])
    return half(signal**1.5)


def slopes(cache):
    folder = cache/'terrarium'
    folder.mkdir(exist_ok=True)
    def tile(xy):
        x, y = xy
        return read(fetch(TILES.format(x, y), folder/f'{x}_{y}.png')).astype(np.float32)
    with ThreadPoolExecutor(16) as pool:
        t = list(pool.map(tile, [(x, y) for y in range(32) for x in range(32)]))
    t = np.vstack([np.hstack(t[32*y:32*y+32]) for y in range(32)])
    height = np.maximum(0, t[..., 0]*256+t[..., 1]+t[..., 2]/256-32768)
    # Web Mercator rows to latitude, two samples per output row.
    lat = np.pi/2-(np.arange(2*H)+.5)*np.pi/(2*H)
    row = (1-np.arcsinh(np.tan(np.clip(lat, -1.4844, 1.4844)))/np.pi)*4096-.5
    i = np.clip(np.floor(row).astype(int), 0, 8190)
    f = np.clip(row-i, 0, 1)[:, None]
    height = half(height[i]*(1-f)+height[i+1]*f)
    cell = np.pi*6371000/H
    phi = np.pi/2-(np.arange(H)+.5)*np.pi/H
    east = (np.roll(height, -1, 1)-np.roll(height, 1, 1))/(2*cell*np.maximum(.08, np.cos(phi))[:, None])
    up = np.pad(height, ((1, 1), (0, 0)), 'edge')
    # The tiles end at 85 degrees. Flatten the ground before their border.
    gain = SLOPE_GAIN*(1-smooth(83, 84.6, np.abs(np.degrees(phi))))[:, None]
    return east*gain, (up[:-2]-up[2:])/(2*cell)*gain


def signed(slope):
    return 128+127*np.sign(slope)*np.sqrt(np.minimum(1, np.abs(slope)/SLOPE_LIMIT))


def save(path, a, quality):
    a = np.clip(np.rint(a), 0, 255).astype(np.uint8)
    if a.ndim == 2:
        a = np.repeat(a[..., None], 3, 2)
    ppm = f'P6\n{a.shape[1]} {a.shape[0]}\n255\n'.encode()+a.tobytes()
    subprocess.run(['cwebp', '-quiet', '-m', '6', '-sharp_yuv', '-q', str(quality), '-o', path, '--', '-'],
                   input=ppm, check=True)
    print(path.name, a.shape[1], a.shape[0], path.stat().st_size)


if __name__ == '__main__':
    cache = Path(sys.argv[1])
    cache.mkdir(parents=True, exist_ok=True)
    root = Path(__file__).resolve().parents[1]/'dist'
    ice = sea_ice(cache)
    planes = [cloud(cache, picture(cache, ice), ice), light(cache), *slopes(cache)]
    ground = surface(cache, ice)
    shore = coast(*ground[2].shape)
    jobs = []
    for name, reduce, n, q in (('4k', lambda a: a, 2, (93, 72)), ('2k', half, 4, (95, 78))):
        soil, deep, water, lake = cells(*ground, shore, n)
        depth, lamps, east, north = map(reduce, planes)
        # A square root code spends more levels on dark water and thin cloud. Below a
        # quality of 93 the compression shifts dark colours more than satellites err.
        jobs.append((root/f'earth-surface-{name}.webp', 255*np.sqrt(np.vstack([soil, deep])), q[0]))
        jobs.append((root/f'earth-fields-{name}.webp', np.vstack([
            255*np.sqrt(np.minimum(1, depth/DEPTH_LIMIT)), 255*np.sqrt(lamps), signed(east), signed(north), 255*water, 255*lake]), q[1]))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda job: save(*job), jobs))
