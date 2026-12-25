"""The forms of the roofs of a city from planes through its raw points, for
tests/lidar.mjs.

  python3 -I -B optics/planes.py paris POINTS

A witness for housesOf() in dist/laser.js, and written without it: no grid of
cells and no idea what forms a roof can have. At every metre of a roof lies a
plane through the points within a metre of it, where one fits to 12 cm. Where
there are less than six points on a square metre it takes a metre and a half.

Slopes gather around two values, level ones below 3 degrees and pitched ones
around 14 in Paris. Between them, at 7, are the fewest. That is the line here.

Writes tests/reference/planes-<city>.i16.gz: a line of JSON, then numbers of 16
bits. For each building of the map over 40 m2 that has planes on at least a third
of its floor: its number, its middle in decimetres, how many planes, how many in
a hundred are pitched, the slope in the middle of them all in tenths of a degree,
the direction of the ridge in degrees, east to north, and how clearly it is one:
100 where every pitched plane falls to one of its two sides.
"""
from pathlib import Path
import gzip
import json
import sys

import numpy as np

root = Path(__file__).resolve().parent.parent
REACH, SINK, EDGE, LEVEL = 1., .12, .75, 7


def inside(x, z, ring):
    """Which of the places lie in a ring."""
    a, b, odd = ring, np.roll(ring, -1, 0), np.zeros(len(x), bool)
    for (x0, z0), (x1, z1) in zip(a, b):
        if z0 != z1:
            odd ^= ((z0 > z) != (z1 > z)) & (x < (x1-x0)*(z-z0)/(z1-z0)+x0)
    return odd


def away(x, z, ring):
    """How far the places are from the walls of a ring."""
    best = np.full(len(x), np.inf)
    for (x0, z0), (x1, z1) in zip(ring, np.roll(ring, -1, 0)):
        dx, dz = x1-x0, z1-z0
        t = np.clip(((x-x0)*dx+(z-z0)*dz)/max(1e-9, dx*dx+dz*dz), 0, 1)
        best = np.minimum(best, np.hypot(x-x0-t*dx, z-z0-t*dz))
    return best


def planes(p, spots):
    """The slopes east and north of the plane around each spot, where one fits."""
    cells = {}
    for i, k in enumerate(map(tuple, np.floor(p[:, :2]/REACH).astype(int))):
        cells.setdefault(k, []).append(i)
    out = []
    for x, z in spots:
        i, j = int(np.floor(x/REACH)), int(np.floor(z/REACH))
        near = [q for a in (-1, 0, 1) for b in (-1, 0, 1) for q in cells.get((i+a, j+b), ())]
        q = p[near]-(x, z, 0) if near else np.zeros((0, 3))
        q = q[np.hypot(q[:, 0], q[:, 1]) < REACH]
        if len(q) < 8:
            continue
        A = np.column_stack([q[:, :2], np.ones(len(q))])
        s, _, rank, _ = np.linalg.lstsq(A, q[:, 2], rcond=None)
        if rank == 3 and np.sqrt(np.mean((A@s-q[:, 2])**2)) < SINK:
            out.append(s[:2])
    return np.array(out).reshape(-1, 2)


def main(args):
    if len(args) != 2:
        raise SystemExit(__doc__)
    global REACH, EDGE
    city, file = args
    g = json.loads((root/f'dist/locations/{city}.json').read_text())
    with open(file, 'rb') as f:
        head = json.loads(f.readline())
        p = np.frombuffer(f.read(), dtype=[('x', '<i2'), ('z', '<i2'), ('y', '<i2'), ('k', 'u1'), ('r', 'u1')])
    if len(p) < 6*(2*head['half'])**2:
        REACH, EDGE = 1.5, 1.25
    kind, last = p['k'], (p['r'] & 15) == (p['r'] >> 4)
    # A survey that nobody has sorted: the last echo of a roof is the roof.
    p = p[kind == 6] if (kind == 6).mean() > .02 else p[last & ~np.isin(kind, (2, 7, 9, 18))]
    p = np.column_stack([p['x']*head['unit'], p['z']*head['unit'], p['y']*head['up']])
    p = p[np.argsort(p[:, 0], kind='stable')]
    rings = [np.cumsum(np.array(b[1], float).reshape(-1, 2), 0)*g.get('unit', .1) for b in g['buildings']]
    area = [abs(np.sum(r[:, 0]*np.roll(r[:, 1], -1)-np.roll(r[:, 0], -1)*r[:, 1]))/2 for r in rings]
    out, hist = [], []
    for n, (ring, size) in enumerate(zip(rings, area)):
        if size < 40:
            continue
        lo, hi = ring.min(0), ring.max(0)
        x, z = [q.ravel() for q in np.meshgrid(np.arange(np.ceil(lo[0]), hi[0]), np.arange(np.ceil(lo[1]), hi[1]))]
        own = inside(x, z, ring)
        x, z = x[own], z[own]
        own = away(x, z, ring) > EDGE
        # A part of another house that stands in this one has its own roof.
        for m, r in enumerate(rings):
            if m != n and area[m] < size and (r.min(0) < hi).all() and (r.max(0) > lo).all():
                own &= ~inside(x, z, r) & (away(x, z, r) > EDGE)
        x, z = x[own], z[own]
        a, b = np.searchsorted(p[:, 0], (lo[0], hi[0]))
        q = p[a:b]
        q = q[(q[:, 1] > lo[1]) & (q[:, 1] < hi[1])]
        s = planes(q, np.column_stack([x, z]))
        if len(s) < max(8, size/3):
            continue
        lean, way = np.degrees(np.arctan(np.hypot(s[:, 0], s[:, 1]))), 2*np.arctan2(s[:, 1], s[:, 0])
        steep = lean > LEVEL
        c, d = np.cos(way[steep]).sum(), np.sin(way[steep]).sum()
        ridge = (np.degrees(np.arctan2(d, c))/2+90) % 180 if steep.any() else 0
        clear = np.hypot(c, d)/max(1, steep.sum())
        middle = (lo+hi)/2
        out.append([n, *np.round(middle*10), min(32767, len(s)), 100*steep.mean(), 10*np.median(lean), ridge, 100*clear])
        hist.append(lean)
    out = np.round(np.array(out)).astype('<i2')
    line = dict(city=city, source=head['source'], flown=head['flown'], houses=len(out))
    text = json.dumps(line)
    packed = gzip.compress((text+' '*(1-len(text) & 1)+'\n').encode()+out.tobytes(), 9, mtime=0)
    (root/f'tests/reference/planes-{city}.i16.gz').write_bytes(packed)
    print(city, len(out), 'houses over 40 m2,', int((out[:, 4] > 50).sum()), 'pitched,', len(packed), 'bytes')
    return hist


if __name__ == '__main__':
    main(sys.argv[1:])
