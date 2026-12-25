"""Open laser points over a city, for optics/lidar.mjs.

  python3 -I -B optics/lidar.py paris POINTS [--half 540]
  python3 -I -B optics/lidar.py paris POINTS --far [--half 2350]

Reads only what lies in the square, straight from where a survey has put its
points, and writes them in metres east and north of the start of the city: a
line of JSON, then eight bytes a point. x, z and height count in `unit` and
`up` metres, heights from `datum`, then the class of the survey, then the number
of the echo and how many there were. With --far it takes a thin layer of the
cloud, about a point every two metres, out to the end of the far city. --at DIR
reads whole archives that lie there already, as 2020-TQ3075.zip, instead of
asking for them again.

Every source has an open licence, see dist/credits.txt. Needs laspy, lazrs,
pyproj and numpy, here and nowhere else: the page never sees a point.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import http.client
import io
import json
import math
import re
import sys
import time
import urllib.request
import zipfile

import laspy
import numpy as np
import pyproj
from laspy.copc import Bounds, CopcReader

root = Path(__file__).resolve().parent.parent
IGN = 'https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_KE_2025-06-06/LHD_FXX_{:04d}_{:04d}_PTS_LAMB93_IGN69.copc.laz'
USGS = 'https://usgs-lidar-public.s3.us-west-2.amazonaws.com/'
NOAA = 'https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/entwine/geoid18/'
EA = 'https://environment.data.gov.uk/tiles/collections/survey/national_lidar_programme_point_cloud/'
TOKYO = 'https://gic-tokyo.s3.ap-northeast-1.amazonaws.com/2024/dig/lp/'


def ask(url, first=None, last=None, tries=5):
    head = {'User-Agent': 'curl/8'}
    if first is not None:
        head['Range'] = f'bytes={first}-{last}'
    for n in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=head), timeout=90).read()
        except OSError:
            if n == tries-1:
                raise
            time.sleep(2*n+1)


class Far(io.RawIOBase):
    """A file that lies elsewhere. Every read asks for just these bytes."""

    def __init__(self, url):
        q = urllib.request.Request(url, method='HEAD', headers={'User-Agent': 'curl/8'})
        self.url, self.at, self.size = url, 0, int(urllib.request.urlopen(q, timeout=60).headers['Content-Length'])

    def seekable(self):
        return True

    def readable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, n, whence=0):
        self.at = [0, self.at, self.size][whence]+n
        return self.at

    def read(self, n=-1):
        n = self.size-self.at if n is None or n < 0 else min(n, self.size-self.at)
        if n <= 0:
            return b''
        data = ask(self.url, self.at, self.at+n-1)
        self.at += len(data)
        return data

    def readinto(self, room):
        data = self.read(len(room))
        room[:len(data)] = data
        return len(data)


def columns(p):
    """What is kept of a point: place, class, echo and time."""
    return [np.asarray(p.x), np.asarray(p.y), np.asarray(p.z), np.asarray(p.classification), np.asarray(p.return_number),
            np.asarray(p.number_of_returns), np.asarray(p.gps_time) if 'gps_time' in p.point_format.dimension_names else np.zeros(len(p.x))]


def kilometres(name, box, fine):
    """Tiles of a kilometre, named by their west and north edge, as octrees."""
    x0, y0, x1, y1 = box
    for i in range(math.floor(x0/1000), math.floor(x1/1000)+1):
        for j in range(math.floor(y0/1000)+1, math.floor(y1/1000)+2):
            r = CopcReader(Far(name.format(i, j)))
            p = r.query(Bounds(mins=np.array([max(x0, 1000*i), max(y0, 1000*j-1000)]), maxs=np.array([min(x1, 1000*i+1000), min(y1, 1000*j)])), resolution=fine)
            print('  tile', i, j, len(p), 'points', flush=True)
            yield columns(p)


def octree(name, box, fine):
    """A cloud as an octree of small files, with a list of them in pages."""
    x0, y0, x1, y1 = box
    e = json.loads(ask(f'{name}/ept.json'))
    west, south, size, todo, nodes = *e['bounds'][:2], e['bounds'][3]-e['bounds'][0], ['0-0-0-0'], []
    while todo:
        page = todo.pop()
        for key, many in json.loads(ask(f'{name}/ept-hierarchy/{page}.json')).items():
            d, i, j, _ = map(int, key.split('-'))
            s = size/2**d
            # The spacing of a layer halves with every step down, and all layers
            # above it come on top.
            if west+i*s > x1 or west+(i+1)*s < x0 or south+j*s > y1 or south+(j+1)*s < y0 or fine and s/e['span'] < fine:
                continue
            if many >= 0:
                nodes.append((d, key))
            elif key != page:
                todo.append(key)
    nodes.sort()
    with ThreadPoolExecutor(6) as some:
        for n in range(0, len(nodes), 48):
            print('  file', n, 'of', len(nodes), flush=True)
            for data in some.map(ask, [f'{name}/ept-data/{key}.laz' for _, key in nodes[n:n+48]]):
                yield columns(laspy.read(io.BytesIO(data)))


def archives(names, box, fine, at=None):
    """Sheets that come zipped and in one piece. Those of an older survey carry
    the number of years that it lies back in the list."""
    x0, y0, x1, y1 = box
    for flight, name, url in names(box, bool(fine)):
        near = at and Path(at)/name
        for n in range(5):
            # The server can break off without a word. A whole archive has the
            # list of its files at the end.
            try:
                z = zipfile.ZipFile(near if near and near.exists() else io.BytesIO(ask(url)))
                break
            except (OSError, zipfile.BadZipFile, http.client.HTTPException):
                if n == 4:
                    raise
                print('  once more', name, flush=True)
        for member in z.namelist():
            if not member.lower().endswith(('.las', '.laz')):
                continue
            r = laspy.open(io.BytesIO(z.read(member)))
            wide = np.prod(np.maximum(1, (r.header.maxs-r.header.mins)[:2]))
            step, many = max(1, round(r.header.point_count/wide*fine*fine/2)) if fine else 1, 0
            for p in r.chunk_iterator(2_000_000):
                p = p[::step]
                p = p[(p.x > x0) & (p.x < x1) & (p.y > y0) & (p.y < y1)]
                many += len(p)
                if len(p):
                    yield [*columns(p), flight]
            print('  sheet', name, many, 'points', flush=True)


def ordnance(box, far):
    """The sheets of five kilometres of England. Two flights a few winters apart
    tell more of a roof than one, but not where a sheet is a strip at the rim."""
    e, n = (range(math.floor(a/5000)*5, math.floor(b/5000)*5+1, 5) for a, b in ((box[0], box[2]), (box[1], box[3])))
    for flight, year in enumerate((2020,) if far else (2020, 2018)):
        for i in e:
            for j in n:
                if flight and min(box[2]-1000*i, 1000*i+5000-box[0], box[3]-1000*j, 1000*j+5000-box[1]) < 100:
                    continue
                tile = f'TQ{i % 100:02d}{j % 100:02d}'
                yield flight, f'{year}-{tile}.zip', f'{EA}{year}/1/{tile}'


def wards(box, far):
    """The sheets of 400 by 300 m of Tokyo, in zone 9 of the Japanese grid."""
    for i in range(math.floor((box[0]+160000)/400), math.floor((box[2]+160000)/400)+1):
        for j in range(math.floor((300000-box[3])/300), math.floor((300000-box[1])/300)+1):
            name = f'09{chr(65+j//100)}{chr(65+i//100)}{j//10 % 10}{i//10 % 10}{j % 10}{i % 10}.zip'
            yield 0, name, TOKYO+name


def unchanged(x, z, y, flight, half, cell=4, room=1.5):
    """What an older survey may add to the newest. A point is still true if the
    newest has one beside it that is as high to a metre, or none at all. Where
    fewer than 6 of 10 are, something was built or taken down, and none stays.
    Where nearly all are, the others stay too: a chimney that was missed."""
    n, high, old = math.ceil(2*half/room)+2, 4000., flight > 0
    i, j = (np.floor((v+half)/room).astype(int)+1 for v in (x, z))
    # The square and the height in one number, so that a sorted list finds both.
    y = y-y.min()
    new = np.sort(((j*n+i)*high+y)[~old])
    true, alone = np.zeros(old.sum(), bool), np.ones(old.sum(), bool)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            here = ((j[old]+a)*n+i[old]+b)*high+y[old]
            at = np.searchsorted(new, here)
            for near in (new[np.minimum(at, len(new)-1)], new[np.maximum(at-1, 0)]):
                true |= abs(near-here) < 1
                alone &= np.floor(near/high) != np.floor(here/high)
    side = math.ceil(2*half/cell)+1
    at = np.floor((z[old]+half)/cell).astype(int)*side+np.floor((x[old]+half)/cell).astype(int)
    share = (np.bincount(at, true | alone)/np.maximum(1, np.bincount(at)))[at]
    ok = ~old
    ok[old] = (share > .85) | (share > .6) & (true | alone)
    return ok


# `shift` is what brings a cloud onto the walls of the map, in metres east and
# north. optics/lidar.mjs measures how far it lies beside them, and stops where
# that is more than .4 m. In London it is what the grid file of the Ordnance
# Survey says and the plain formula leaves out. `fine` leaves out the layers of a
# cloud whose points lie closer than that: over New York there are 30 on a square
# metre, and 19 do. Over Tokyo there are 52, and `every` third does. The points of
# Tokyo know the day of the week and no date: `flown` is what its page says. Nor
# has anybody told plants from walls there: its class 3 is ground left aside.
SOURCES = {
    'paris': dict(source='IGN LiDAR HD', crs=2154, read=kilometres, tiles=IGN),
    'seattle': dict(source='USGS 3DEP, King County', crs=3857, read=octree, tiles=USGS+'WA_KingCo_1_2021', shift=(-.68, .2)),
    'nyc': dict(source='NYC Topobathymetric LiDAR, NOAA', crs=6347, read=octree, tiles=NOAA+'9306', fine=.5),
    'london': dict(source='Environment Agency, National LIDAR Programme', crs=27700, read=archives, tiles=ordnance, shift=(1.74, .14)),
    'tokyo': dict(source='Tokyo Digital Twin, 23 wards', crs=6677, read=archives, tiles=wards, every=3, flown='2023-03', aside=3),
}


def day(seconds):
    """The date of a GPS time that counts from September 2011."""
    return time.strftime('%Y-%m-%d', time.gmtime(315964800+1e9+float(seconds)))


def reach(city):
    """Half the side of the square with all houses that begin in it. A station
    may go on for 200 m beyond."""
    houses = json.loads((root/f'dist/locations/{city}.json').read_text())
    most = max(np.abs(np.cumsum(np.array(b[1], float).reshape(-1, 2), 0)).max() for b in houses['buildings'])*houses['unit']
    return max(540, 10*math.ceil((most+5)/10))


def main(args):
    if len(args) < 2:
        raise SystemExit(__doc__)
    city, out, far = args[0], Path(args[1]), '--far' in args
    half = float(args[args.index('--half')+1]) if '--half' in args else 2350 if far else reach(city)
    m = re.search(r"\['[^']*','"+re.escape(city)+r"',(-?[\d.]+),(-?[\d.]+)", (root/'dist/cities.js').read_text())
    lat, lon, q = float(m[1]), float(m[2]), SOURCES[city]
    there, back = (pyproj.Transformer.from_crs(a, b, always_xy=True) for a, b in ((4326, q['crs']), (q['crs'], 4326)))
    # The square of the city, a little turned in the grid of the survey.
    k, scale = math.degrees(half/6378137), math.cos(math.radians(lat))
    ring = [there.transform(lon+u*k/scale, lat+v*k) for u in (-1, 0, 1) for v in (-1, 0, 1)]
    box = [min(p[0] for p in ring), min(p[1] for p in ring), max(p[0] for p in ring), max(p[1] for p in ring)]
    R = 40075016.69/2/math.pi*scale
    north = lambda v: np.log(np.tan(np.pi/4+np.radians(v)/2))
    parts, times, sx, sz = [], [], *q.get('shift', (0, 0))
    here = {'at': args[args.index('--at')+1]} if '--at' in args else {}
    for x, y, z, kind, echo, of, when, *flight in q['read'](q['tiles'], box, 2 if far else q.get('fine'), **here):
        if not len(x):
            continue
        a, b = back.transform(x, y)
        x, z0 = R*np.radians(a-lon)+sx, R*(north(b)-north(lat))+sz
        ok = (abs(x) < half) & (abs(z0) < half) & np.isfinite(z)
        if not ok.any():
            continue
        # The year on the card is that of the newest survey.
        if flight in ([], [0]):
            times.append(np.percentile(when[ok], [1, 50, 99]))
        parts.append((x[ok], z0[ok], z[ok]*q.get('up', 1), kind[ok], echo[ok], of[ok], np.full(int(ok.sum()), flight[0] if flight else 0, 'u1')))
    x, z, y, kind, echo, of, flight = (np.concatenate(c) for c in zip(*parts))
    if flight.any():
        ok = unchanged(x, z, y, flight, half)
        print(city, round(100*ok[flight > 0].mean()), '% of the older points are still true')
        x, z, y, kind, echo, of = (v[ok] for v in (x, z, y, kind, echo, of))
    # Sixteen bits reach 655 m in steps of 2 cm.
    unit = .1 if far else .02 if half <= 650 else .025
    datum = float(np.floor(np.percentile(y[kind == 2] if (kind == 2).any() else y, .1))-5)
    ok = (y > datum-20) & (y < datum+600)
    p = np.zeros(int(ok.sum()), dtype=[('x', '<i2'), ('z', '<i2'), ('y', '<i2'), ('k', 'u1'), ('r', 'u1')])
    p['x'], p['z'], p['y'] = (np.round(v[ok]/u) for v, u in ((x, unit), (z, unit), (y-datum, .02)))
    p['k'], p['r'] = kind[ok], np.minimum(echo[ok], 15) | np.minimum(of[ok], 15) << 4
    # The same points in the same order, whichever answer came first.
    p = p[np.lexsort((p['r'], p['k'], p['y'], p['x'], p['z']))][::1 if far else q.get('every', 1)]
    p['k'][p['k'] == q.get('aside')] = 1
    n, flown = len(p), q.get('flown') or day(np.median([t[1] for t in times]))
    head = dict(city=city, source=q['source'], year=int(flown[:4]), flown=flown, shift=[sx, sz], half=half, unit=unit, up=.02, datum=datum, count=n)
    with open(out, 'wb') as f:
        f.write((json.dumps(head)+'\n').encode())
        p.tofile(f)
    print(city, n, 'points', round(n/(2*half)**2, 2), 'a square metre, measured', *([flown] if 'flown' in q else sorted({day(v) for t in times for v in t})), 'classes', dict(zip(*(v.tolist() for v in np.unique(p['k'], return_counts=True)))))


if __name__ == '__main__':
    main(sys.argv[1:])
