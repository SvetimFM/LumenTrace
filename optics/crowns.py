"""The crowns of a city as published methods find them, for tests/lidar.mjs.

  python3 -I -B optics/crowns.py paris POINTS

A witness for treesIn() in dist/laser.js, and written without it: other rules,
other words, other smoothing. Summits come from a window that widens with height
(Popescu and Wynne 2004, broadleaf trees), crowns grow from them cell by cell
(Dalponte and Coomes 2016). The window is a third wider than published: of 1, 1.3
and 1.6 times that finds one crown for one mapped trunk most often in Paris.
Where boughs touch, the number of crowns is a matter of the window and of chance.
So a crown is marked that comes out alike, within a cell and a half, with all
three and from either half of the points. A cell is half a metre wide, or a metre
where there are less than six points on a square metre.

Where nobody has told plants from the rest, lamps, wires and scaffolds stand in the
streets too. Their echoes lie in thin levels, those of a crown all over its height:
a mark with more than half of them in the fullest fifth of its quarter metres is
none. Professionals mapped the canopy of New York and of Seattle from the same
flights. Of the crowns that are marked 93 % and 98 % stand in it, without this
rule 71 % and 98 %.

Writes tests/reference/crowns-<city>.i16.gz: a line of JSON, then numbers of 16
bits. For each crown x, z, height, radius in decimetres and whether it is marked.
Then a map of bits, a square of 2 m each: does anything but a house stand there
more than 2 m above the ground, on at least three of its sixteen cells of half a
metre? Where the points are thin, one cell is enough.
"""
from pathlib import Path
import gzip
import json
import sys

import numpy as np

root = Path(__file__).resolve().parent.parent
HALF, CELL, WIDE, THIN = 460., .5, (1.3, 1., 1.6), 6
NOISE = 7, 18, 65, 66
# Their roofs are glass, and a survey takes that for leaves.
HALLS = 'train_station', 'transportation', 'greenhouse', 'stadium'


def grid(x, z, y, size, rank):
    """The height of a given rank in every cell, rows from the south."""
    m = int(2*HALF/size)
    c = ((z+HALF)/size).astype(int).clip(0, m-1)*m+((x+HALF)/size).astype(int).clip(0, m-1)
    o = np.lexsort((y, c))
    at, first, many = np.unique(c[o], return_index=True, return_counts=True)
    g = np.full(m*m, np.nan)
    g[at] = y[o][first+((many-1)*rank).astype(int)]
    return g.reshape(m, m)


def around(g, wide=1):
    """Every cell with its neighbours: a stack of shifted copies."""
    q, n = np.pad(g, wide), len(g)
    return np.stack([q[wide+a:n+wide+a, wide+b:n+wide+b] for a in range(-wide, wide+1) for b in range(-wide, wide+1)])


def built(city, n, uses=None):
    """The cells inside a building of the map, or inside those of some uses."""
    g, own = json.loads((root/f'dist/locations/{city}.json').read_text()), np.zeros((n, n), bool)
    at = (np.arange(n)+.5)*CELL-HALF
    for b in g['buildings']:
        if uses and not (len(b) > 5 and (b[5] or {}).get('use') in uses):
            continue
        r = np.cumsum(np.array(b[1], float).reshape(-1, 2), 0)*g.get('unit', .1)
        (i, j), (a, c) = (np.maximum(0, np.floor((r.min(0)+HALF)/CELL)).astype(int), np.minimum(n, np.ceil((r.max(0)+HALF)/CELL)).astype(int))
        x, z = np.meshgrid(at[i:a], at[j:c])
        odd = np.zeros(x.shape, bool)
        for (x0, z0), (x1, z1) in zip(r, np.roll(r, -1, 0)):
            if z0 != z1:
                odd ^= ((z0 > z) != (z1 > z)) & (x < (x1-x0)*(z-z0)/(z1-z0)+x0)
        own[j:c, i:a] |= odd
    return own


def filled(g):
    """Holes take the mean of what lies beside them, from their rims inwards."""
    while np.isnan(g).any():
        q = around(np.nan_to_num(g)), around((~np.isnan(g)).astype(float))
        many = q[1].sum(0)
        if not many.any():
            return np.zeros_like(g)
        g = np.where(np.isnan(g) & (many > 0), q[0].sum(0)/np.maximum(many, 1), g)
    return g


def crowns(top, smooth, wide):
    """Summits and what belongs to them: a list of rows and columns each."""
    n, reach = len(smooth), lambda v: wide*(3.09632+.00895*v*v)/2
    tops, taken = [], np.zeros((n, n), bool)
    for j, i in np.argwhere(smooth > 3):
        v = smooth[j, i]
        q = int(reach(v)/CELL)+1
        a = smooth[max(0, j-q):j+q+1, max(0, i-q):i+q+1]
        jj, ii = np.nonzero(a > v+1e-9)
        if not (((jj-min(j, q))**2+(ii-min(i, q))**2)*CELL**2 <= reach(v)**2).any():
            tops.append((v, j, i))
    seeds = []
    for v, j, i in sorted(tops, reverse=True):
        if taken[j, i]:
            continue
        q = int(reach(v)/CELL)
        a, b = np.ogrid[max(0, j-q):min(n, j+q+1), max(0, i-q):min(n, i+q+1)]
        taken[max(0, j-q):j+q+1, max(0, i-q):i+q+1] |= (a-j)**2+(b-i)**2 <= q*q
        seeds.append((v, j, i))
    label = np.zeros((n, n), int)
    own = [[v, [(j, i)]] for v, j, i in seeds]
    for c, (v, j, i) in enumerate(seeds):
        label[j, i] = c+1
    front, busy = [[(j, i)] for v, j, i in seeds], True
    while busy:
        busy = False
        for c, (v, j, i) in enumerate(seeds):
            fresh = []
            for a, b in front[c]:
                for r, s in ((a+1, b), (a-1, b), (a, b+1), (a, b-1)):
                    if 0 <= r < n and 0 <= s < n and not label[r, s]:
                        e, many = smooth[r, s], len(own[c][1])
                        if e > 2 and .45*v < e <= 1.05*v and e > .55*own[c][0] and (r-j)**2+(s-i)**2 < (12/CELL)**2:
                            label[r, s] = c+1
                            own[c][0] = (own[c][0]*many+e)/(many+1)
                            own[c][1].append((r, s))
                            fresh.append((r, s))
            front[c] = fresh
            busy |= bool(fresh)
    return [np.array(cells) for v, cells in own]


def level(heights):
    """The share of the echoes in the fullest fifth of the quarter metres."""
    many = max(5, int(np.ceil(np.ptp(heights)/.25)))
    full = np.sort(np.histogram(heights, bins=many)[0])[::-1]
    return np.interp(many/5, np.arange(many+1), np.r_[0, np.cumsum(full)])/len(heights)


def main(args):
    global CELL
    if len(args) != 2:
        raise SystemExit(__doc__)
    city, file = args
    with open(file, 'rb') as f:
        head = json.loads(f.readline())
        p = np.frombuffer(f.read(), dtype=[('x', '<i2'), ('z', '<i2'), ('y', '<i2'), ('k', 'u1'), ('r', 'u1')])
    p = p[(abs(p['x']*head['unit']) < HALF) & (abs(p['z']*head['unit']) < HALF) & ~np.isin(p['k'], NOISE)]
    x, z, y, kind = p['x']*head['unit'], p['z']*head['unit'], p['y']*head['up'], p['k']
    echo, of = p['r'] & 15, p['r'] >> 4
    thin = len(p) < THIN*(2*HALF)**2
    CELL = 1. if thin else .5
    n = int(2*HALF/CELL)
    low = filled(grid(x[kind == 2], z[kind == 2], y[kind == 2], 5, .5))
    near = ((np.arange(n)+.5)*CELL/5).astype(int)
    floor = low[near][:, near]
    told = np.isin(kind, (3, 4, 5)).mean() > .002
    if told:
        plant, wall, firm = np.isin(kind, (3, 4, 5)), kind == 6, kind == 17
    else:
        # Where nobody has told plants from walls, the map knows the walls, and a
        # plant is what stands outside of them where many pulses go on. Where few
        # do it is built, like a bridge.
        at = ((z+HALF)/CELL).astype(int).clip(0, n-1)*n+((x+HALF)/CELL).astype(int).clip(0, n-1)
        mine = (around(built(city, n).astype(float)).max(0) > 0).ravel()[at]
        up = (y-floor.ravel()[at] > 2) & ~mine & (kind != 2)
        many = lambda q: around(np.bincount(at[q], minlength=n*n).reshape(n, n).astype(float), 2).sum(0)
        porous = many(up & (echo < of)) >= .35*np.maximum(1, many(up))
        plant, wall = up & porous.ravel()[at], mine & (echo == of) & (kind != 2)
        firm = up & ~porous.ravel()[at]
    house = grid(x[wall], z[wall], y[wall], CELL, .8)-floor
    beside = around(np.nan_to_num(np.fmax(house, grid(x[firm], z[firm], y[firm], CELL, .8)-floor)), 3).max(0)
    earth = (~np.isnan(grid(x[kind == 2], z[kind == 2], y[kind == 2], CELL, .5))).astype(float)
    if not thin:
        earth = around(earth).max(0)
    hall = built(city, n, HALLS)

    def seen(q, wide):
        """The crowns in some of the plants with a window of this width."""
        top, foot = grid(x[q], z[q], y[q], CELL, 1.)-floor, grid(x[q], z[q], y[q], CELL, 0.)-floor
        # A garden on a roof is no tree, and neither is what hangs on a wall. Under
        # a tree the survey sees ground here and there, under a roof garden none.
        top[(house > 2.5) & ~(top-house > 3)] = np.nan
        full = np.where(np.nan_to_num(top) < 2, 0, np.nan_to_num(top))
        many = around((full > 0).astype(float)).sum(0)
        smooth = np.where(many >= 3, around(full).sum(0)/np.maximum(many, 1), 0)
        for _ in range(2):
            smooth = np.where(smooth > 0, around(smooth).mean(0), 0)
        rows, at = [], ((z[q]+HALF)/CELL).astype(int).clip(0, n-1)*n+((x[q]+HALF)/CELL).astype(int).clip(0, n-1)
        by = np.argsort(at, kind='stable')
        at, up = at[by], (y[q]-floor.ravel()[at])[by]
        for c in crowns(top, smooth, wide):
            j, i = c[:, 0], c[:, 1]
            high, feet = full[j, i].max(), foot[j, i][~np.isnan(foot[j, i])]
            if not told and len(feet):
                own = np.concatenate([up[a:b] for a, b in zip(np.searchsorted(at, j*n+i), np.searchsorted(at, j*n+i+1))])
                if level(own[own >= np.percentile(feet, 5)]) > .5:
                    continue
            # No tree in a street is higher than 45 m, and even a Lombardy poplar is a
            # seventh as wide as high. The rest are masts, cranes and spires.
            if 14*np.sqrt(len(c)*CELL*CELL/np.pi) < high:
                continue
            if len(feet) and np.percentile(feet, 5) < .72*high < 32.4 and np.median(beside[j, i]) < .75*high and earth[j, i].mean() > .1 and hall[j, i].mean() < .5:
                rows.append([(i.mean()+.5)*CELL-HALF, (j.mean()+.5)*CELL-HALF, high, np.sqrt(len(c)*CELL*CELL/np.pi)])
        return np.array(rows)

    # The points lie sorted by their place, so every second one thins them evenly.
    half = np.arange(len(x)) % 2 == 0
    found = [seen(plant, wide) for wide in WIDE]+[seen(plant & half, WIDE[0]), seen(plant & ~half, WIDE[0])]
    alike = [all((np.hypot(o[:, 0]-q[0], o[:, 1]-q[1]) <= 1.5*CELL)[abs(o[:, 3]-q[3]) <= 1.5*CELL].any() for o in found[1:]) for q in found[0]]
    out = np.column_stack([np.round(found[0]*10), alike]).astype('<i2')[np.hypot(found[0][:, 0], found[0][:, 1]) < 440]
    out = out[np.lexsort((out[:, 0], out[:, 1]))]
    # Anything that stands: also the bare twigs that a survey calls nothing.
    high = y-floor[((z+HALF)/CELL).astype(int).clip(0, n-1), ((x+HALF)/CELL).astype(int).clip(0, n-1)] > 2
    some = high & ~wall & (kind != 2)
    some &= np.hypot(x, z) < HALF
    m = int(HALF)
    hit = np.zeros((4*m, 4*m), int)
    hit[((z[some]+HALF)*2).astype(int).clip(0, 4*m-1), ((x[some]+HALF)*2).astype(int).clip(0, 4*m-1)] = 1
    bits = (hit.reshape(m, 4, m, 4).sum((1, 3)) > (0 if thin else 2)).astype('u1')
    line = dict(city=city, source=head['source'], flown=head['flown'], half=HALF, crowns=len(out), square=2, side=m)
    data = (json.dumps(line)+'\n').encode()+out.tobytes()+np.packbits(bits).tobytes()
    data += b'\0'*(len(data)-data.index(b'\n')-1 & 1)
    (root/f'tests/reference/crowns-{city}.i16.gz').write_bytes(gzip.compress(data, 9, mtime=0))
    big = out[(out[:, 2] > 50) & (out[:, 3] > 15)]
    print(city, len(out), 'crowns,', len(big), 'over 5 m high and 3 m wide,', int(big[:, 4].sum()), 'of these alike with every window and in both halves,', len(gzip.compress(data, 9, mtime=0)), 'bytes')


if __name__ == '__main__':
    main(sys.argv[1:])
