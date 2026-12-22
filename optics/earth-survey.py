"""Bake the measured Earth from public satellite and elevation data.

python3 optics/earth-survey.py CACHE

CACHE holds the downloads (about 150 MB) and is reused. Needs numpy, ffmpeg
and cwebp. Writes dist/earth-surface-{2,4}k.webp and dist/earth-fields-{2,4}k.webp.

Surface   NASA Blue Marble Next Generation, June 2004 (MODIS, Terra), with sea
          ice concentration from the GHRSST MUR analysis of 14 June 2026.
Fields    Four monochrome planes, stacked from the top.
  cloud   Scaled optical depth from the median of three VIIRS overpasses on
          14 June 2026. The median rejects sun glint and swath gaps.
  light   VIIRS Black Marble 2016, without its moonlit background.
  east    Surface slope towards the east, signed square root code.
  north   Surface slope towards the north. Terrain Tiles (Terrarium), zoom 5.

Every plane is equirectangular with its first row at 90 N and its first
column at 180 W. The kernels decode them in optics/planet-path.h.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import subprocess
import sys
import urllib.request

import numpy as np

DAY = '2026-06-14'
GIBS = 'https://gibs.earthdata.nasa.gov/'
TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/5/{}/{}.png'
W, H = 4096, 2048
# A slope of 0.25 fills the signed code. Averaging terrain over a 10 km cell
# removes most of its slope. SLOPE_GAIN restores the variance of the source.
SLOPE_LIMIT, SLOPE_GAIN = .25, 2.4
DEPTH_LIMIT = 4.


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


def layer(cache, name, day, side, channels=3):
    """One global layer as eight 90 degree squares."""
    def square(ij):
        i, j = ij
        x, y = 90*i-180, 90*j-90
        url = (GIBS+'wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&SRS=EPSG:4326'
               f'&STYLES=&FORMAT=image/png&LAYERS={name}&TIME={day}&BBOX={x},{y},{x+90},{y+90}&WIDTH={side}&HEIGHT={side}')
        return read(fetch(url, cache/f'{name}_{day}_{side}_{i}{j}.png'), channels)
    with ThreadPoolExecutor(4) as pool:
        tiles = list(pool.map(square, [(i, j) for j in (1, 0) for i in range(4)]))
    return np.vstack([np.hstack(tiles[:4]), np.hstack(tiles[4:])])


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


def sea_ice(cache):
    name = 'GHRSST_L4_MUR_Sea_Ice_Concentration'
    caps = fetch(GIBS+'wmts/epsg4326/best/1.0.0/WMTSCapabilities.xml', cache/'wmts.xml').read_text()
    url = next(u for u in sorted(set(re.findall(r"https?://[^\"'<> ]*colormaps/v1\.0/[^\"'<> ]*\.xml", caps)))
               if 'MUR_Sea_Ice' in u or 'GHRSST_Sea_Ice' in u)
    table = {}
    # The last bin of the published scale is a single value or open ended.
    for r, g, b, span in re.findall(r'rgb="(\d+),(\d+),(\d+)" transparent="false"[^>]*? value="([^"]+)"',
                                    fetch(url, cache/'sea-ice.xml').read_text()):
        limits = [float(x) for x in re.findall(r'\d+(?:\.\d+)?', span)]
        table[int(r) << 16 | int(g) << 8 | int(b)] = sum(limits)/len(limits)
    keys = np.array(sorted(table))
    values = np.array([table[k] for k in keys], np.float32)
    a = layer(cache, name, DAY, 1024, 4).astype(np.int64)
    code = a[..., 0] << 16 | a[..., 1] << 8 | a[..., 2]
    i = np.clip(np.searchsorted(keys, code), 0, len(keys)-1)
    ice = np.where((keys[i] == code) & (a[..., 3] > 0), values[i]/values.max(), 0).astype(np.float32)
    assert ice[60:300].mean() > .1, 'No Arctic sea ice was decoded'
    return ice


def surface(cache, ice):
    rgb = linear(layer(cache, 'BlueMarble_NextGeneration', '2004-06-01', 2048))
    rgb = np.stack([half(rgb[..., i]) for i in range(3)], -1)
    ice[:12] = ice[12]
    # Old floes are brighter than the leads between them. The pattern
    # follows the measured concentration without inventing an ice edge.
    ocean = (rgb[..., 2] > 1.35*rgb[..., 0]) & (rgb.sum(-1) < .16)
    t = (smooth(.12, .95, box(ice, 1))*ocean)[..., None]
    rgb = rgb*(1-t)+np.array([.62, .70, .76], np.float32)*t
    rgb[:12] = rgb[12]
    return rgb


def cloud(cache, ground, ice):
    passes = np.stack([layer(cache, f'VIIRS_{s}_CorrectedReflectance_TrueColor', DAY, 1024)
                       for s in ('SNPP', 'NOAA20', 'NOAA21')])
    # Clouds are neutral. The darkest channel separates them from sand,
    # forest and turquoise water.
    white = linear(passes.min(-1))
    valid = passes.max(-1) > 0
    seen = valid.any(0)
    median = np.zeros(seen.shape, np.float32)
    median[seen] = np.nanmedian(np.where(valid, white, np.nan)[:, seen], 0)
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
    ground = surface(cache, ice)
    planes = [cloud(cache, ground, ice), light(cache), *slopes(cache)]
    jobs = []
    for name, reduce, q in (('4k', lambda a: a, (80, 72)), ('2k', half, (82, 78))):
        rgb = np.stack([reduce(ground[..., i]) for i in range(3)], -1)
        depth, lamps, east, north = map(reduce, planes)
        # A square root code spends more levels on dark water and thin cloud.
        jobs.append((root/f'earth-surface-{name}.webp', 255*np.sqrt(rgb), q[0]))
        jobs.append((root/f'earth-fields-{name}.webp', np.vstack([
            255*np.sqrt(np.minimum(1, depth/DEPTH_LIMIT)), 255*np.sqrt(lamps), signed(east), signed(north)]), q[1]))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda job: save(*job), jobs))
