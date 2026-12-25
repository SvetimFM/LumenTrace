"""The city beyond the mapped square, from vector tiles, for optics/atlas.py.

Reads OpenMapTiles tiles of zoom 14 (files named x_y.pbf) and reduces every
building between the square and the horizon to upright boxes. Neighbours are
joined, the least visible difference first, until the list fits its budget.
"""
import heapq
import math
import re
import struct
from pathlib import Path


# --- the tiles -------------------------------------------------------------

def fields(data):
    """The fields of a protocol buffer: (number, value or bytes)."""
    i, n = 0, len(data)
    while i < n:
        key, i = varint(data, i)
        kind = key & 7
        if kind == 0:
            v, i = varint(data, i)
        elif kind == 1:
            v, i = data[i:i+8], i+8
        elif kind == 2:
            size, i = varint(data, i)
            v, i = data[i:i+size], i+size
        elif kind == 5:
            v, i = data[i:i+4], i+4
        else:
            raise ValueError('not a vector tile')
        yield key >> 3, v


def varint(data, i):
    v = shift = 0
    while True:
        b = data[i]
        i += 1
        v |= (b & 127) << shift
        if b < 128:
            return v, i
        shift += 7


def packed(data):
    out, i = [], 0
    while i < len(data):
        v, i = varint(data, i)
        out.append(v)
    return out


def value(data):
    for k, v in fields(data):
        if k == 1:
            return v.decode('utf-8')
        if k in (2, 3):
            return struct.unpack('<f' if k == 2 else '<d', v)[0]
        if k == 6:
            return (v >> 1) ^ -(v & 1)
        if k == 7:
            return bool(v)
        if k in (4, 5):
            return v
    return None


def parts(commands):
    """The lines or rings of a geometry in tile units."""
    out, x, y, i = [], 0, 0, 0
    turn = lambda v: (v >> 1) ^ -(v & 1)
    while i < len(commands):
        kind, count = commands[i] & 7, commands[i] >> 3
        i += 1
        if kind == 7:
            continue
        for _ in range(count):
            x += turn(commands[i])
            y += turn(commands[i+1])
            i += 2
            if kind == 1:
                out.append([])
            out[-1].append((x, y))
    return out


def layers(path, wanted):
    """{layer: [(properties, lines or rings within 0..1)]} of one tile."""
    out = {}
    for k, layer in fields(Path(path).read_bytes()):
        if k != 3:
            continue
        name, extent, keys, values, found = '', 4096, [], [], []
        for q, v in fields(layer):
            if q == 1:
                name = v.decode()
            elif q == 2:
                found.append(v)
            elif q == 3:
                keys.append(v.decode())
            elif q == 4:
                values.append(value(v))
            elif q == 5:
                extent = v
        if name not in wanted:
            continue
        for f in found:
            tags, shape = [], []
            for q, v in fields(f):
                if q == 2:
                    tags = packed(v)
                elif q == 4:
                    shape = packed(v)
            told = {keys[a]: values[b] for a, b in zip(tags[::2], tags[1::2])}
            out.setdefault(name, []).append((told, [[(x/extent, y/extent) for x, y in p] for p in parts(shape)]))
    return out


def area(p):
    return sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1]))/2


class Tiles:
    """All tiles around a start, in its local metres."""
    def __init__(self, files, origin, scale):
        self.buildings, self.water, self.green, self.roads = [], [], [], []
        for name in sorted(files, key=str):
            m = re.search(r'(\d+)_(\d+)\.pbf$', str(name))
            i, j = int(m[1]), int(m[2])
            place = lambda p: ((i+p[0]-origin[0])*scale, (origin[1]-j-p[1])*scale)
            corner = (*place((0, 1)), *place((1, 0)))
            data = layers(name, ('building', 'water', 'landcover', 'park', 'transportation'))
            for told, shape in data.get('building', ()):
                if told.get('hide_3d'):
                    continue
                for outer, holes in polygons(shape, place):
                    x, z = sum(q[0] for q in outer)/len(outer), sum(q[1] for q in outer)/len(outer)
                    # Neighbouring tiles overlap. The middle decides.
                    if corner[0] <= x < corner[2] and corner[1] <= z < corner[3]:
                        self.buildings.append((outer, holes, told))
            for told, shape in data.get('water', ()):
                if told.get('brunnel') != 'tunnel':
                    self.water += [(told.get('class', 'water'), *q, corner) for q in polygons(shape, place)]
            for name_ in ('park', 'landcover'):
                for told, shape in data.get(name_, ()):
                    if name_ == 'park' or told.get('class') in ('grass', 'wood', 'sand', 'wetland'):
                        kind = 'grass' if name_ == 'park' else told['class']
                        self.green += [(kind, *q, corner) for q in polygons(shape, place)]
            for told, shape in data.get('transportation', ()):
                if told.get('class') in WIDTHS and told.get('brunnel') != 'tunnel':
                    self.roads += [(told, [place(q) for q in p], corner) for p in shape if len(p) > 1]


WIDTHS = {'motorway': 14, 'trunk': 13, 'primary': 12, 'secondary': 10, 'tertiary': 8, 'minor': 6}


def polygons(rings, place):
    """[(outer, holes)] in metres. A hole turns against its outer ring."""
    out, turn = [], 0
    for r in rings:
        a = area(r)
        if len(r) < 3 or abs(a) < 1e-12:
            continue
        p = [place(q) for q in r]
        if not out or (a > 0) == turn:
            turn = a > 0
            out.append((p if area(p) > 0 else p[::-1], []))
        else:
            out[-1][1].append(p if area(p) < 0 else p[::-1])
    return out


# --- boxes -----------------------------------------------------------------

def frame(outer):
    """The direction of the smallest rectangle around a ring."""
    pts = sorted(set(outer))
    half = []
    for order in (pts, pts[::-1]):
        chain = []
        for p in order:
            while len(chain) > 1 and (chain[-1][0]-chain[-2][0])*(p[1]-chain[-2][1])-(chain[-1][1]-chain[-2][1])*(p[0]-chain[-2][0]) <= 0:
                chain.pop()
            chain.append(p)
        half += chain[:-1]
    best = None
    for a, b in zip(half, half[1:]+half[:1]):
        d = math.dist(a, b)
        if d < 1e-6:
            continue
        c, s = (b[0]-a[0])/d, (b[1]-a[1])/d
        u = [p[0]*c+p[1]*s for p in half]
        v = [p[1]*c-p[0]*s for p in half]
        size = (max(u)-min(u))*(max(v)-min(v))
        if best is None or size < best[0]-1e-9:
            best = size, c, s
    return best[1:] if best else (1, 0)


def cut(p, axis, at, keep):
    out = []
    for a, b in zip(p[-1:]+p[:-1], p):
        da, db = keep*(a[axis]-at), keep*(b[axis]-at)
        if (da >= 0) != (db >= 0):
            t = da/(da-db)
            q = [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]
            q[axis] = at
            out.append(tuple(q))
        if db >= 0:
            out.append(b)
    return out if len(out) > 2 else []


def split(loops, limit, loss):
    """Boxes [x0, y0, x1, y1] over loops, in their own frame. Holes are negative."""
    flat = [q for p in loops for q in p]
    x0, x1 = min(q[0] for q in flat), max(q[0] for q in flat)
    y0, y1 = min(q[1] for q in flat), max(q[1] for q in flat)
    full, real = (x1-x0)*(y1-y0), sum(map(area, loops))
    if real < 4:
        return []
    if limit < 2 or full-real < max(loss, .1*full):
        # The box keeps the area and the middle of what it stands for.
        k = math.sqrt(max(.2, min(1, real/full)))
        cx, cy = (x0+x1)/2, (y0+y1)/2
        return [[cx-(cx-x0)*k, cy-(cy-y0)*k, cx+(x1-cx)*k, cy+(y1-cy)*k]]
    best = None
    for axis, a, b in ((0, x0, x1), (1, y0, y1)):
        stops = sorted({round(q[axis], 1) for q in flat if a+.06*(b-a) < q[axis] < b-.06*(b-a)})
        for at in stops[::max(1, len(stops)//24)]:
            sides = [[c for c in (cut(p, axis, at, k) for p in loops) if c] for k in (1, -1)]
            total = 0
            for side in sides:
                if side:
                    q = [w for p in side for w in p]
                    total += (max(w[0] for w in q)-min(w[0] for w in q))*(max(w[1] for w in q)-min(w[1] for w in q))
            if best is None or total < best[0]-1e-9:
                best = total, sides
    if not best or best[0] > full-.25*loss:
        return split(loops, 1, loss)
    first, second = best[1]
    weigh = [abs(sum(map(area, s))) for s in (first, second)]
    share = max(1, min(limit-1, round(limit*weigh[0]/(sum(weigh) or 1))))
    return (split(first, share, loss) if first else [])+(split(second, limit-share, loss) if second else [])


def boxes(outer, holes, limit, loss):
    """[(x, z, half along, half across, cos, sin)] that stand for a footprint."""
    c, s = frame(outer)
    turned = [[(x*c+z*s, z*c-x*s) for x, z in p] for p in [outer, *holes]]
    return [((u*c-v*s, v*c+u*s), (x1-x0)/2, (y1-y0)/2, c, s)
            for x0, y0, x1, y1 in split(turned, limit, loss) for u, v in [((x0+x1)/2, (y0+y1)/2)] if x1-x0 > 1 and y1-y0 > 1]


def merged(a, b):
    """The rectangle around two boxes, along the larger one."""
    if a[1]*a[2] < b[1]*b[2]:
        a, b = b, a
    (x, z), w, l, c, s = a[:5]
    (X, Z), W, L, C, S = b[:5]
    u, v = (X-x)*c+(Z-z)*s, (Z-z)*c-(X-x)*s
    k, m = abs(C*c+S*s), abs(S*c-C*s)
    W, L = W*k+L*m, W*m+L*k
    u0, u1, v0, v1 = min(-w, u-W), max(w, u+W), min(-l, v-L), max(l, v+L)
    u, v = (u0+u1)/2, (v0+v1)/2
    return (x+u*c-v*s, z+v*c+u*s), (u1-u0)/2, (v1-v0)/2, c, s


class Wet:
    """Where the water is, on a grid of 1 m: a canal of Venice is four wide."""
    def __init__(self, shapes, reach, step=1):
        self.n, self.reach, self.step = 2*round(reach/step), reach, step
        self.cells = bytearray(self.n*self.n)
        for kind, outer, holes, corner in shapes:
            loops = [q for q in [outer, *holes]]
            j0 = max(0, math.floor((max(corner[1], min(p[1] for p in outer))+reach)/step))
            j1 = min(self.n-1, math.floor((min(corner[3], max(p[1] for p in outer))+reach)/step))
            for j in range(j0, j1+1):
                z = (j+.5)*step-reach
                xs = sorted(a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]) for p in loops for a, b in zip(p, p[1:]+p[:1]) if (a[1] > z) != (b[1] > z))
                for a, b in zip(xs[::2], xs[1::2]):
                    i0 = max(0, math.ceil((max(a, corner[0])+reach)/step-.5))
                    i1 = min(self.n, math.ceil((min(b, corner[2])+reach)/step-.5))
                    if i1 > i0:
                        self.cells[j*self.n+i0:j*self.n+i1] = b'\1'*(i1-i0)

    def at(self, x, z):
        i, j = math.floor((x+self.reach)/self.step), math.floor((z+self.reach)/self.step)
        return 0 <= i < self.n and 0 <= j < self.n and self.cells[j*self.n+i]

    def under(self, q, inner=.9):
        """The share of a box that is water."""
        (x, z), w, l, c, s = q[:5]
        n, m = max(2, min(9, math.ceil(w/3))), max(2, min(9, math.ceil(l/3)))
        hits = 0
        for i in range(n+1):
            for j in range(m+1):
                u, v = inner*w*(2*i/n-1), inner*l*(2*j/m-1)
                hits += bool(self.at(x+u*c-v*s, z+v*c+u*s))
        return hits/((n+1)*(m+1))


def reduce(list_, budget, weight, wet, square=0):
    """Join neighbours until `budget` boxes are left.

    A box is (middle, half along, half across, cos, sin, height, ground area).
    What changes for the eye is the area that is covered too much or too
    little and the walls that grow or shrink, both weighted by distance.
    """
    alive, cells, heap, size = {}, {}, [], 60
    cell = lambda p: (math.floor(p[0]/size), math.floor(p[1]/size))
    reach = lambda q: q[1]*abs(q[3])+q[2]*abs(q[4])+q[1]*abs(q[4])+q[2]*abs(q[3])

    def cost(a, b):
        m = merged(a, b)
        big, small = (a, b) if a[1]*a[2] >= b[1]*b[2] else (b, a)
        if m[1]*m[2] < 1.12*big[1]*big[2] and big[5] and small[5]:
            # One stands in the other, as the crown of a tower in its shaft.
            # Below the roof it is hidden. Above, the skyline would miss it.
            rest = max(0, small[5]-big[5])*2*max(small[1], small[2])
            return ((4 if small[5] > 90 else 1.2)*rest+.02*small[6])*weight(m[0]), big
        ground = a[6]+b[6]
        extra = 4*m[1]*m[2]-ground
        # Courts and lanes close with distance, as they do for the eye.
        if extra > (.3+.0005*math.hypot(*m[0]))*ground:
            return None
        known = a[5] and b[5]
        h = (a[5]*a[6]+b[5]*b[6])/ground if known else 0
        if bool(a[5]) != bool(b[5]):
            return None
        step = (abs(a[5]-h)*2*max(a[1], a[2])+abs(b[5]-h)*2*max(b[1], b[2])) if known else 0
        # Towers draw the line against the sky.
        step *= 1+max(0, min(3, (h-60)/40))
        if known and abs(a[5]-b[5]) > max(5, .3*max(a[5], b[5])):
            return None
        # Nobody builds over a canal to join two houses, nor into the square.
        (x, z), w, l, c, s = m[:5]
        if abs(x)-w*abs(c)-l*abs(s) < square-1 and abs(z)-w*abs(s)-l*abs(c) < square-1 or wet.under(m, 1) > .02:
            return None
        return (max(0, extra)+1.2*step+.02*ground)*weight(m[0]), (*m, h, ground)

    def pairs(i):
        a = alive[i]
        x, z = cell(a[0])
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for j in cells.get((x+dx, z+dz), ()):
                    if j != i and j in alive:
                        b = alive[j]
                        if math.dist(a[0], b[0]) < reach(a)+reach(b)+6:
                            c = cost(a, b)
                            if c:
                                heapq.heappush(heap, (c[0], min(i, j), max(i, j), c[1]))

    def add(i, q):
        alive[i] = q
        cells.setdefault(cell(q[0]), []).append(i)
    for i, q in enumerate(list_):
        add(i, q)
    for i in range(len(list_)):
        a = alive[i]
        x, z = cell(a[0])
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for j in cells.get((x+dx, z+dz), ()):
                    if j > i and math.dist(a[0], alive[j][0]) < reach(a)+reach(alive[j])+6:
                        c = cost(a, alive[j])
                        if c:
                            heapq.heappush(heap, (c[0], i, j, c[1]))
    serial = len(list_)
    while len(alive) > budget and heap:
        _, i, j, m = heapq.heappop(heap)
        if i in alive and j in alive:
            del alive[i], alive[j]
            add(serial, m)
            pairs(serial)
            serial += 1
    # What still is too much are the lowest and farthest.
    seen = lambda q: math.sqrt(q[6])*(q[5] or 7)/math.hypot(*q[0])**2
    kept = sorted(alive, key=lambda i: (-seen(alive[i]), i))[:budget]
    return [alive[i] for i in sorted(kept)]


def ashore(q, wet):
    """The larger part of a box that is less wet: one side moves in."""
    (x, z), w, l, c, s = q[:5]
    best = None
    for dw, dl, u, v in ((.86, 1, .14, 0), (.86, 1, -.14, 0), (1, .86, 0, .14), (1, .86, 0, -.14)):
        m = ((x+u*w*c-v*l*s, z+v*l*c+u*w*s), w*dw, l*dl, c, s)
        share = wet.under(m)
        if best is None or share < best[0]-1e-9:
            best = share, m
    m = best[1]
    return (*m, q[5], 4*m[1]*m[2], *q[7:])


def round_(outer):
    """The middle and radius of a footprint that is a circle."""
    if len(outer) < 8:
        return None
    x, z = sum(p[0] for p in outer)/len(outer), sum(p[1] for p in outer)/len(outer)
    r = [math.dist(p, (x, z)) for p in outer]
    middle = sum(r)/len(r)
    return ((x, z), middle) if max(r)-min(r) < .07*middle+.3 else None


def surroundings(tiles, square, reach, budget, floor, water, houses=()):
    """The buildings of the far city as boxes.

    square: half the side of the mapped square, which is left out.
    floor(told): the mapped height of a building or 0.
    water: the rings of the record. Houses keep off the banks as drawn there,
    which are simpler than those of the map.
    houses: (ring, height) of the houses of the record that stand on the ground.
    """
    near, stood, solids, thin = [], [], [], []
    own = {}
    for p, h in houses:
        for i in range(math.floor(min(q[0] for q in p)/40), math.floor(max(q[0] for q in p)/40)+1):
            for j in range(math.floor(min(q[1] for q in p)/40), math.floor(max(q[1] for q in p)/40)+1):
                own.setdefault((i, j), []).append((p, h))

    def drawn(outer, h):
        """Whether a house of the record fills this place, and as high. The seam
        of two tiles cuts a house in two, and one half of it may lie outside."""
        x0, z0, x1, z1 = *(min(q[a] for q in outer) for a in (0, 1)), *(max(q[a] for q in outer) for a in (0, 1))
        spots = [(x, z) for i in range(7) for j in range(7) for x, z in [(x0+(i+.5)/7*(x1-x0), z0+(j+.5)/7*(z1-z0))] if inside(x, z, outer)]
        held = sum(any(h <= 1.3*top+1 and inside(x, z, p) for p, top in own.get((math.floor(x/40), math.floor(z/40)), ())) for x, z in spots)
        return held > .6*len(spots)
    weight = lambda p: 1/max(300, math.hypot(*p))**1.6
    for outer, holes, told in tiles.buildings:
        x, z = sum(q[0] for q in outer)/len(outer), sum(q[1] for q in outer)/len(outer)
        d = math.hypot(x, z)
        # Whatever touches the square is in its own record.
        if d > reach or min(q[0] for q in outer) <= square and max(q[0] for q in outer) >= -square \
                and min(q[1] for q in outer) <= square and max(q[1] for q in outer) >= -square:
            continue
        h, base, ground = floor(told), told.get('render_min_height') or 0, area(outer)+sum(map(area, holes))
        if h and h < 2.5 or own and drawn(outer, h):
            continue
        (near if ground >= 9 else thin).append((outer, holes, h, base, ground, d, told.get('colour')))
    low = [q for q in near if not q[3]]
    index = {}
    for k, q in enumerate(low):
        for c in {(math.floor(p[0]/40), math.floor(p[1]/40)) for p in q[0]}:
            index.setdefault(c, []).append(k)

    def carried(outer, base, ground):
        """Whether something mapped stands under a part that begins above the street."""
        x, z = sum(q[0] for q in outer)/len(outer), sum(q[1] for q in outer)/len(outer)
        return any(low[k][2] >= base-1.5 and low[k][4] > .5*ground and inside(x, z, low[k][0]) for k in index.get((math.floor(x/40), math.floor(z/40)), ()))
    for outer, holes, h, base, ground, d, ink in near:
        if base > 0 and carried(outer, base, ground):
            base = 0
        c = round_(outer)
        if c and h > 18 and not holes:
            solids.append((c[0], c[1], c[1], None, 0, h, ground, base, ink))
            continue
        # What is far is seen small: a step of the plan of 2 m at 500 m.
        loss = 3+(d/90)**2
        found = boxes(outer, holes, 9 if ground > 1500 else 5 if ground > 300 else 2, loss)
        for p, w, l, c, s in found:
            (solids if base > 0 else stood).append((p, w, l, c, s, h, 4*w*l, base, ink))
    # A column that carries something, a mast and a spire that rise above all
    # around them are thin, and seen from far.
    tops = {}
    for k, q in enumerate(near):
        x0, z0, x1, z1 = *(min(p[a] for p in q[0]) for a in (0, 1)), *(max(p[a] for p in q[0]) for a in (0, 1))
        for i in range(math.floor(x0/40), math.floor(x1/40)+1):
            for j in range(math.floor(z0/40), math.floor(z1/40)+1):
                tops.setdefault((i, j), []).append(k)
    for outer, holes, h, base, ground, d, ink in thin:
        x, z = sum(q[0] for q in outer)/len(outer), sum(q[1] for q in outer)/len(outer)
        here = [near[k] for k in tops.get((math.floor(x/40), math.floor(z/40)), ())
                if any(inside(x+u, z+v, near[k][0]) for u, v in ((0, 0), (1.5, 0), (-1.5, 0), (0, 1.5), (0, -1.5)))]
        bears = any(q[3] > 2.5 and base < q[3] and q[3]-1.6 <= h <= q[2]+1 for q in here)
        if ground > .5 and (bears or h >= 25 and h-max([base]+[q[2] for q in here]) >= 8):
            c, s = frame(outer)
            u, v = [q[0]*c+q[1]*s for q in outer], [q[1]*c-q[0]*s for q in outer]
            w, l = max(u)-min(u), max(v)-min(v)
            k = math.sqrt(ground/max(w*l, ground))/2
            solids.append(((x, z), w*k, l*k, c, s, h, ground, base, ink))
    # A box is coarser than its building. What would then stand in the water
    # draws back from it, and stays there only if its building does too.
    wide = (-math.inf, -math.inf, math.inf, math.inf)
    wet = Wet([(kind, list(zip(p[::2], p[1::2])), [], wide) for kind, p in water], reach+100)
    dry = []
    for q in stood:
        for _ in range(4):
            if wet.under(q) < .02:
                break
            q = ashore(q, wet)
        dry.append(q)
    afloat = [q for q in dry if wet.under(q) >= .02]
    stood = reduce([q[:7] for q in dry if wet.under(q) < .02], max(200, budget-len(solids)-len(afloat)), weight, wet, square)
    # Boathouses and piers: the map does put them there.
    solids += [q for q in afloat if q[1]*q[2] > 20]
    return near, [(*q, 0, None) for q in stood], solids


def fields_of(shapes, square, reach, least, coarse):
    """Water or parks outside the mapped square: [(kind, outer, holes)].

    Cut at the borders of their tiles, which overlap, and at the square.
    least(d) is the smallest area and coarse(ring, holes, d) the simpler shape at d.
    """
    out = []
    strips = ((-reach, -reach, -square, reach), (square, -reach, reach, reach),
              (-square, -reach, square, -square), (-square, square, square, reach))
    for kind, outer, holes, corner in shapes:
        for s in strips:
            x0, z0, x1, z1 = max(s[0], corner[0]), max(s[1], corner[1]), min(s[2], corner[2]), min(s[3], corner[3])
            if x0 >= x1 or z0 >= z1:
                continue
            p, *inner = [window(q, x0, z0, x1, z1) for q in [outer, *holes]]
            if not p:
                continue
            d = min(math.hypot(*q) for q in p)
            if d > reach or area(p)+sum(area(h) for h in inner if h) < least(d):
                continue
            p, inner = coarse(p, [h for h in inner if h and -area(h) > least(d)/2], d)
            if len(p) > 2:
                out.append((kind, p, inner))
    return out


def window(p, x0, z0, x1, z1):
    for axis, at, keep in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
        p = cut(p, axis, at, keep) if p else p
    return p


def within(line, r):
    """The pieces of a line that lie in a circle around the start."""
    out, piece = [], []
    for a, b in zip(line, line[1:]):
        dx, dz = b[0]-a[0], b[1]-a[1]
        n, m = dx*dx+dz*dz, a[0]*dx+a[1]*dz
        if not n:
            continue
        q = m*m-n*(a[0]**2+a[1]**2-r*r)
        t, u = (max(0, (-m-math.sqrt(q))/n), min(1, (-m+math.sqrt(q))/n)) if q > 0 else (1, 0)
        if t >= u:
            if piece:
                out.append(piece)
            piece = []
            continue
        if t or not piece:
            if piece:
                out.append(piece)
            piece = [(a[0]+dx*t, a[1]+dz*t) if t else a]
        piece.append((a[0]+dx*u, a[1]+dz*u) if u < 1 else b)
        if u < 1:
            out.append(piece)
            piece = []
    return out+([piece] if piece else [])


def rounded(p, r):
    """A ring cut by the tangents of the same circle."""
    if max(math.hypot(*q) for q in p) <= r:
        return p
    for k in range(48):
        c, s = math.cos(k*math.pi/24), math.sin(k*math.pi/24)
        out = []
        for a, b in zip(p[-1:]+p[:-1], p):
            da, db = r-a[0]*c-a[1]*s, r-b[0]*c-b[1]*s
            if (da >= 0) != (db >= 0):
                t = da/(da-db)
                out.append((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t))
            if db >= 0:
                out.append(b)
        p = out
        if len(p) < 3:
            return []
    return p


def streets(tiles, square, reach, r):
    """The main roads outside the square, joined end to end: [(width, line)].
    They end where the houses do. From high above, whatever goes on looks as if
    it had been forgotten there."""
    ends, lines = {}, []
    for told, line, corner in ((told, line, corner) for told, whole, corner in tiles.roads for line in within(whole, reach)):
        d = min(math.hypot(*p) for p in line)
        kind = told['class']
        if kind == 'minor' and d > r:
            continue
        w = WIDTHS[kind]*(.62 if told.get('oneway') else 1)
        x0, z0, x1, z1 = corner
        piece = []
        for p in line:
            if x0 <= p[0] <= x1 and z0 <= p[1] <= z1 and max(abs(p[0]), abs(p[1])) > square:
                piece.append((round(p[0]), round(p[1])))
            elif piece:
                lines.append((w, piece))
                piece = []
        if piece:
            lines.append((w, piece))
    lines = sorted({(w, min(tuple(p), tuple(p[::-1]))) for w, p in lines if len(p) > 1})
    lines = [[w, list(p)] for w, p in lines]
    for i, (w, p) in enumerate(lines):
        for e in (p[0], p[-1]):
            ends.setdefault((w, e), []).append(i)
    gone = set()
    for (w, e), them in sorted(ends.items()):
        them = sorted({find(gone, lines, i) for i in them})
        if len(them) != 2:
            continue
        a, b = lines[them[0]][1], lines[them[1]][1]
        a = a if a[-1] == e else a[::-1]
        b = b if b[0] == e else b[::-1]
        if a[-1] != e or b[0] != e or len(a) < 2 or len(b) < 2:
            continue
        if turn(a[-2], e, b[1]) < .5:
            continue
        lines[them[0]][1] = a+b[1:]
        lines[them[1]][1] = them[0]
        gone.add(them[1])
    return [(w, p) for i, (w, p) in enumerate(lines) if i not in gone]


def find(gone, lines, i):
    while i in gone:
        i = lines[i][1]
    return i


def turn(a, b, c):
    n = math.dist(a, b)*math.dist(b, c)
    return ((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/n if n else 0


def inside(x, z, p):
    hit, a = False, p[-1]
    for b in p:
        if (a[1] > z) != (b[1] > z) and x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]:
            hit = not hit
        a = b
    return hit
