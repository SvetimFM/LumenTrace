"""What the map says about a city, kept for the camera.

  python3 -I -B optics/atlas.py london raw.json [more.json.gz ...] [tiles/8186_5448.pbf ...]
  python3 -I -B optics/atlas.py lisbon 38.7078,-9.1366 raw.json ...

Reads Overpass answers (`out body geom`, plain or gzipped) for the square and
OpenMapTiles tiles of zoom 14 (named x_y.pbf) for what lies beyond it, and
writes dist/locations/<city>.json. The same input gives the same bytes.
Several files are merged by element. A relation that came without its members
takes the ring of the tile that has the same bounds.

The record holds what is mapped and nothing else. A height of 0 means that the
map gives none, a missing fact means that nobody has mapped it. dist/facts.js
fills the gaps from the mapped neighbours, for these files and for live tiles
alike, and keeps the names of the facts that were mapped.

  roads      [width, line, oneway, bridge, facts]
  buildings  [height, ring, base, null, null, facts]
  wholes     [facts]                       of a building in parts: `of` counts from 1
  water      [class, ring]                 green  [class, ring, kind]
  paths      [kind, width, line, facts]    areas  [kind, ring, facts]
  edges      [kind, height, line, facts]   rails  [kind, line, facts]
  decks      [kind, width, line, facts]    everything that runs above the street
  things     {kind: [[x, z, facts], ...]}
  shops      [kind, x, z, name, facts]     `hours` is the text of opening_hours
  far        {boxes, raised, green, roads} beyond the square, see beyond()
  laser      what a survey from the air measured. optics/lidar.mjs adds it at the
             end, and layOver() in dist/facts.js lays it over the rows above
  years      when houses were built, of which the map does not say it. After that,
             optics/years.py adds it from registers of the cities

Metres east and north of the start, as in dist/mapdata.js. In the file a line or
a ring is its first point and the steps from there, in decimetres. unpack() in
dist/facts.js takes them as metres again. A ring with holes is one closed walk:
a seam leads to every hole and back, so that whoever asks whether a point is
inside needs no second format. loops() in dist/facts.js opens it again.
"""
from pathlib import Path
import gzip
import json
import math
import re
import sys

root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root/'optics'))
import skyline
RAD = math.pi/180
REACH, FAR = 445, 2300


# --- numbers, colours and materials as mappers write them ------------------

def number(text):
    """A length in metres or a plain count. Feet and inches are converted."""
    if text is None:
        return None
    t = str(text).strip().lower().replace(',', '.')
    m = re.fullmatch(r"(-?\d+(?:\.\d+)?)\s*(?:m|metres|meters)?", t)
    if m:
        return float(m[1])
    m = re.fullmatch(r"(\d+(?:\.\d+)?)\s*(?:'|ft|feet)(?:\s*(\d+(?:\.\d+)?)\s*(?:\"|''|in)?)?", t)
    if m:
        return float(m[1])*.3048+float(m[2] or 0)*.0254
    m = re.match(r'-?\d+(?:\.\d+)?', t)
    return float(m[0]) if m and re.match(r'-?[\d.]+\s*[;~-]', t) else None


def bearing(text):
    """Degrees clockwise from north. A span of degrees gives its middle."""
    if text is None:
        return None
    t = str(text).strip().upper().split(';')[0]
    points = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split()
    if t in points:
        return points.index(t)*22.5
    m = re.fullmatch(r'(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)', t)
    if m:
        a, b = float(m[1]), float(m[2])
        return (a+((b-a) % 360)/2) % 360
    n = number(t)
    return None if n is None else n % 360


def year(text):
    m = re.search(r'(?<!\d)(1[0-9]{3}|20\d\d)(?!\d)', str(text or ''))
    if m:
        return int(m[1])
    m = re.search(r'[cC]\s*(\d\d)\b', str(text or ''))
    return int(m[1])*100-50 if m else None


def read_js(name, start, end):
    text = (root/'dist'/name).read_text()
    return text[text.index(start)+len(start):text.index(end, text.index(start))]


COLOURS = json.loads('{'+read_js('facts.js', 'export const colourNames={', '}')+'}')


def colour(text):
    t = str(text or '').strip().lower().replace(' ', '').replace('_', '')
    t = t.split(';')[0]
    m = re.fullmatch(r'#?([0-9a-f]{6})(?:[0-9a-f]{2})?', t)
    if m:
        return int(m[1], 16)
    m = re.fullmatch(r'#?([0-9a-f]{3})', t)
    if m:
        return int(''.join(c*2 for c in m[1]), 16)
    code = COLOURS.get(t)
    return None if code is None else int(code, 16)


SUBSTANCES = {(kind, v): i
              for i, r in enumerate(json.loads('['+read_js('substance.js', 'const rows=[', '\n]').strip().rstrip(',')+']'))
              for kind, values in next(q for q in r if isinstance(q, dict)).items() for v in values}


def substance(kind, *texts):
    for text in texts:
        for t in re.split(r'[;/]', str(text or '').strip().lower().replace(' ', '_')):
            if (kind, t) in SUBSTANCES:
                return SUBSTANCES[kind, t]
    return None


# --- plane geometry --------------------------------------------------------

def area(p):
    return sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1]))/2


def inside(x, z, p):
    yes = False
    for (a, b), (c, d) in zip(p, p[-1:]+p[:-1]):
        if (b > z) != (d > z) and x < (c-a)*(z-b)/(d-b)+a:
            yes = not yes
    return yes


def box(p):
    return min(q[0] for q in p), min(q[1] for q in p), max(q[0] for q in p), max(q[1] for q in p)


def length(line):
    return sum(math.dist(a, b) for a, b in zip(line, line[1:]))


def halves(line):
    """A line in two pieces of the same length."""
    left = length(line)/2
    for i, (a, b) in enumerate(zip(line, line[1:])):
        l = math.dist(a, b)
        if l >= left:
            q = a[0]+(b[0]-a[0])*left/l, a[1]+(b[1]-a[1])*left/l
            return [p for p in line[:i+1] if p != q]+[q], [q]+[p for p in line[i+1:] if p != q]
        left -= l


def off(p, a, b):
    """Distance of p from the segment a b."""
    dx, dz = b[0]-a[0], b[1]-a[1]
    d = dx*dx+dz*dz
    t = 0 if not d else max(0, min(1, ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/d))
    return math.hypot(p[0]-a[0]-t*dx, p[1]-a[1]-t*dz)


def simple(line, tolerance):
    """Douglas and Peucker. The ends stay."""
    keep, stack = {0, len(line)-1}, [(0, len(line)-1)]
    while stack:
        a, b = stack.pop()
        best, at = tolerance, None
        for i in range(a+1, b):
            d = off(line[i], line[a], line[b])
            if d > best:
                best, at = d, i
        if at is not None:
            keep.add(at)
            stack += [(a, at), (at, b)]
    return [line[i] for i in sorted(keep)]


def simple_ring(p, tolerance):
    """The two points that lie farthest apart start the two halves."""
    if len(p) < 5:
        return p
    a = max(range(len(p)), key=lambda i: (math.dist(p[0], p[i]), -i))
    b = max(range(len(p)), key=lambda i: (math.dist(p[a], p[i]), -i))
    a, b = min(a, b), max(a, b)
    q = simple(p[a:b+1], tolerance)[:-1]+simple(p[b:]+p[:a+1], tolerance)[:-1]
    return q if len(q) > 2 else p


def centre(p):
    """A point that lies inside: the middle of the widest stretch of a row."""
    zs = sorted({q[1] for loop in p for q in loop})
    best = None
    for z in sorted(((a+b)/2 for a, b in zip(zs, zs[1:])), key=lambda z: abs(z-(zs[0]+zs[-1])/2))[:9]:
        xs = sorted((c[0]-a[0])*(z-a[1])/(c[1]-a[1])+a[0]
                    for loop in p for a, c in zip(loop, loop[1:]+loop[:1]) if (a[1] > z) != (c[1] > z))
        for a, b in zip(xs[::2], xs[1::2]):
            if best is None or b-a > best[0]+1e-9:
                best = b-a, (a+b)/2, z
    return best[1:] if best else p[0][0]


def crosses(a, b, c, d):
    def side(p, q, r):
        return (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    if len({a, b, c, d}) < 4:
        return False
    # Two pieces of one straight line meet only where they overlap.
    return side(a, b, c)*side(a, b, d) <= 0 and side(c, d, a)*side(c, d, b) <= 0 and \
        max(min(a[0], b[0]), min(c[0], d[0])) <= min(max(a[0], b[0]), max(c[0], d[0])) and \
        max(min(a[1], b[1]), min(c[1], d[1])) <= min(max(a[1], b[1]), max(c[1], d[1]))


def across(p, q):
    """Whether two lines run across each other, away from a common corner."""
    return any(crosses(a, b, c, d) for a, b in zip(p, p[1:]) for c, d in zip(q, q[1:]))


def meets(x, z, dx, dz, p, q):
    """How far to the left of a place the line p q passes that runs along dx dz."""
    ex, ez = q[0]-p[0], q[1]-p[1]
    along = ex*dx+ez*dz
    if abs(dx*ez-dz*ex) > .2*abs(along) or not along:
        return None
    v = ((x-p[0])*dx+(z-p[1])*dz)/along
    return (p[0]+ex*v-x)*-dz+(p[1]+ez*v-z)*dx if 0 <= v <= 1 else None


def ahead(x, z, nx, nz, ring):
    """How far the outline is in a direction, None if that way is free."""
    best = None
    for a, b in zip(ring, ring[1:]+ring[:1]):
        ex, ez = b[0]-a[0], b[1]-a[1]
        d = nx*ez-nz*ex
        if abs(d) > 1e-9:
            u, v = ((a[0]-x)*ez-(a[1]-z)*ex)/d, ((a[0]-x)*nz-(a[1]-z)*nx)/d
            if u >= 0 and 0 <= v <= 1 and (best is None or u < best):
                best = u
    return best


def seam(outer, holes):
    """One closed walk around a ring and its holes.

    Each hole is joined along the shortest line that crosses no edge.
    """
    ring = list(outer)
    rest = sorted(holes, key=lambda h: (min(h), len(h)))
    while rest:
        edges = [(a, b) for loop in [ring, *rest] for a, b in zip(loop, loop[1:]+loop[:1])]
        best = None
        for h, hole in enumerate(rest):
            pairs = sorted((math.dist(p, q), i, j) for i, p in enumerate(ring) for j, q in enumerate(hole))
            for d, i, j in pairs[:400]:
                if best and d >= best[0]:
                    break
                if not any(crosses(ring[i], hole[j], a, b) for a, b in edges):
                    best = d, h, i, j
                    break
        if not best:
            break
        _, h, i, j = best
        hole = rest.pop(h)
        ring = ring[:i+1]+hole[j:]+hole[:j+1]+ring[i:]
    return ring


def tangled(p):
    """Whether a walk around a shape runs across itself."""
    def side(a, b, c):
        return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    edges = [(a, b, min(a[0], b[0]), max(a[0], b[0])) for a, b in zip(p, p[1:]+p[:1])]
    for i, (a, b, lo, hi) in enumerate(edges):
        for c, d, u, v in edges[i+1:]:
            if u < hi and v > lo and side(a, b, c)*side(a, b, d) < 0 and side(c, d, a)*side(c, d, b) < 0:
                return True
    return False


def plainer(p, holes, coarse):
    """A shape with less detail. coarse(ring, share) leaves out up to its share.

    Narrow water soon runs across itself that way. Then it keeps more.
    """
    for share in (1, .5, .2, .05, 0):
        q = coarse(p, share)
        inner = [h for h in (coarse(h, share) for h in holes) if len(h) > 2]
        if len(q) < 3 or not tangled(seam(q, inner)):
            break
    return q, inner


def clip(p, x0, z0, x1, z1):
    """Sutherland and Hodgman against a box."""
    for axis, limit, sign in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
        out = []
        for a, b in zip(p[-1:]+p[:-1], p):
            da, db = sign*(a[axis]-limit), sign*(b[axis]-limit)
            if (da >= 0) != (db >= 0):
                t = da/(da-db)
                q = [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]
                q[axis] = limit
                out.append(tuple(q))
            if db >= 0:
                out.append(b)
        p = out
        if len(p) < 3:
            return []
    return p


def clip_line(line, r):
    """The pieces of a line within r of the start, along both axes."""
    out, piece = [], []
    for a, b in zip(line, line[1:]):
        t, u = 0, 1
        for i in (0, 1):
            d = b[i]-a[i]
            for s in (1, -1):
                q = r-s*a[i]
                if s*d > 0:
                    u = min(u, q/(s*d))
                elif s*d < 0:
                    t = max(t, q/(s*d))
                elif q < 0:
                    u = -1
        if t >= u:
            if piece:
                out.append(piece)
            piece = []
            continue
        p, q = [(a[0]+(b[0]-a[0])*v, a[1]+(b[1]-a[1])*v) if 0 < v < 1 else (a, b)[v >= 1] for v in (t, u)]
        if not piece:
            piece = [p]
        piece.append(q)
        if u < 1:
            out.append(piece)
            piece = []
    return out+[piece] if piece else out


class Near:
    """Boxes by grid cell."""
    def __init__(self, items, boxes, cell=25):
        self.cell, self.cells, self.boxes, self.items = cell, {}, boxes, items
        for i, b in enumerate(boxes):
            for c in self.span(b):
                self.cells.setdefault(c, []).append(i)

    def span(self, b):
        c = self.cell
        for i in range(math.floor(b[0]/c), math.floor(b[2]/c)+1):
            for j in range(math.floor(b[1]/c), math.floor(b[3]/c)+1):
                yield i, j

    def at(self, b):
        seen = sorted({i for c in self.span(b) for i in self.cells.get(c, ())})
        for i in seen:
            q = self.boxes[i]
            if q[0] <= b[2] and q[2] >= b[0] and q[1] <= b[3] and q[3] >= b[1]:
                yield self.items[i]


def plan(rings):
    """The faces of the drawing that all these rings make together.

    Whole centimetres. Lines are cut where they meet, then every face is
    walked with its interior on the left. Returns [(outer, holes)].
    """
    grid = lambda p: (round(p[0]*100), round(p[1]*100))
    edges = set()
    for ring in rings:
        q = [grid(p) for p in ring]
        edges |= {(min(a, b), max(a, b)) for a, b in zip(q, q[1:]+q[:1]) if a != b}
    for _ in range(6):
        order = sorted(edges)
        near = Near(order, [(a[0], min(a[1], b[1]), b[0], max(a[1], b[1])) for a, b in order], 2500)
        cut = {}
        for a, b in order:
            reach = (a[0]-2, min(a[1], b[1])-2, b[0]+2, max(a[1], b[1])+2)
            for c, d in near.at(reach):
                if (c, d) == (a, b):
                    continue
                for p in (c, d):
                    if p not in (a, b) and off(p, a, b) < 1.5:
                        cut.setdefault((a, b), set()).add(p)
                if (c, d) > (a, b) and crosses(a, b, c, d):
                    dx, dz, ex, ez = b[0]-a[0], b[1]-a[1], d[0]-c[0], d[1]-c[1]
                    n = dx*ez-dz*ex
                    if n:
                        t = ((c[0]-a[0])*ez-(c[1]-a[1])*ex)/n
                        p = round(a[0]+dx*t), round(a[1]+dz*t)
                        for e in ((a, b), (c, d)):
                            if p not in e:
                                cut.setdefault(e, set()).add(p)
        if not cut:
            break
        for (a, b), points in cut.items():
            edges.discard((a, b))
            walk = [a]+sorted(points, key=lambda p: ((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]), p))+[b]
            edges |= {(min(p, q), max(p, q)) for p, q in zip(walk, walk[1:]) if p != q}
    ways = {}
    for a, b in edges:
        ways.setdefault(a, []).append(b)
        ways.setdefault(b, []).append(a)
    for a in ways:
        ways[a].sort(key=lambda b: math.atan2(b[1]-a[1], b[0]-a[0]))
    follow = {}
    for b, out in ways.items():
        for i, a in enumerate(out):
            follow[a, b] = b, out[i-1]
    seen, outer, inner = set(), [], []
    for start in sorted(follow):
        if start in seen:
            continue
        walk, e = [], start
        while e not in seen:
            seen.add(e)
            walk.append(e[0])
            e = follow[e]
        # A line that is walked there and back again bounds nothing.
        while True:
            n = len(walk)
            dead = [i for i in range(n) if n > 2 and walk[i-1] == walk[(i+1) % n]]
            if not dead:
                break
            i = dead[0]
            drop = {i, (i+1) % n}
            walk = [w for k, w in enumerate(walk) if k not in drop]
        if len(walk) < 3:
            continue
        (outer if area(walk) > 0 else inner).append(walk)
    faces = [(f, []) for f in sorted(outer, key=area)]
    for hole in inner:
        x, z = centre([hole])
        for f, holes in faces:
            if area(f) > -area(hole)+.5 and inside(x, z, f):
                if hole[0] not in f:
                    holes.append(hole)
                break
    metres = lambda p: [(x/100, z/100) for x, z in p]
    return [(metres(f), [metres(h) for h in holes]) for f, holes in faces]


# --- the elements ----------------------------------------------------------

def standing(t):
    """A house in disuse still stands. One that is demolished does not."""
    if 'building' in t or 'building:part' in t:
        return t
    for was in ('disused:', 'abandoned:'):
        for key in ('building', 'building:part'):
            if t.get(was+key) not in (None, 'no'):
                return {**t, key: t[was+key], 'empty': 'yes'}
    return t


class City:
    def __init__(self, key, lat, lon, files):
        self.key, self.lat, self.lon = key, lat, lon
        self.scale = 40075016.69*math.cos(lat*RAD)/2**14
        self.origin = self.project(lat, lon)
        self.stamp, found = '', {}
        self.tiles = skyline.Tiles([f for f in files if str(f).endswith('.pbf')], self.origin, self.scale)
        for name in files:
            if str(name).endswith('.pbf'):
                continue
            data = Path(name).read_bytes()
            doc = json.loads(gzip.decompress(data) if data[:2] == b'\x1f\x8b' else data)
            self.stamp = max(self.stamp, doc.get('osm3s', {}).get('timestamp_osm_base', ''))
            for e in doc['elements']:
                old = found.setdefault((e['type'], e['id']), e)
                if old is not e:
                    for k in ('geometry', 'members', 'tags'):
                        if k in e and k not in old:
                            old[k] = e[k]
        order = {'node': 0, 'way': 1, 'relation': 2}
        self.elements = [found[k] for k in sorted(found, key=lambda k: (order[k[0]], k[1]))]
        for e in self.elements:
            e['tags'] = standing(e.get('tags') or {})
        self.count, self.houses, self.spans = {}, None, None

    def note(self, what, n=1):
        self.count[what] = self.count.get(what, 0)+n

    @staticmethod
    def project(lat, lon):
        return (lon+180)/360*2**14, (1-math.asinh(math.tan(lat*RAD))/math.pi)*2**13

    def local(self, p):
        x, y = self.project(p['lat'], p['lon'])
        return (x-self.origin[0])*self.scale, (self.origin[1]-y)*self.scale

    def line(self, e):
        out = []
        for p in e.get('geometry') or ():
            if p:
                q = self.local(p)
                if not out or q != out[-1]:
                    out.append(q)
        return out

    def under_rooms(self, t, line):
        """A passage through a house is no tunnel, it runs on the ground.

        Some mappers call it one all the same. Without a layer below the
        ground it is one of those if its middle lies in a house.
        """
        if not yes(t.get('tunnel')) or (number(t.get('layer')) or 0) < 0 or not ground(t):
            return False
        if t['tunnel'] == 'building_passage':
            return True
        return t.get('highway') in FOOT and self.indoors(line)

    def indoors(self, line):
        """Whether the middle of a line lies in a house."""
        at = halves(line)[1][0]
        return any(inside(*at, r) for r in self.over(*at))

    def built(self, ways):
        """The height of a bridge that is mapped in parts: the top of the level one that these ways run on."""
        if self.spans is None:
            solid = [(e['tags'], self.line(e)) for e in self.elements if e['type'] == 'way' and e.get('tags')]
            self.spans = [(t, p) for t, p in solid if t.get('building') == 'bridge' or 'building:part' in t and number(t.get('layer'))
                          and number(t.get('height')) and 'min_height' not in t and 'roof:height' not in t and t.get('roof:shape', 'flat') == 'flat']
        for w in ways:
            x, z = w['p'][len(w['p'])//2]
            on = [t for t, p in self.spans if inside(x, z, p)]
            if any(t.get('building') == 'bridge' for t in on):
                for t in on:
                    if 'building:part' in t and number(t['layer']) == w['layer']:
                        return number(t['height'])
        return 0

    def over(self, x, z, reach=0, standing=False):
        """The outlines of all houses whose box is within reach of a place, or
        of those alone that stand on the ground there."""
        if self.houses is None:
            found = [(r, e['tags']) for e in self.elements if e['type'] != 'node' and e.get('tags', {}).get('building') not in NO
                     for r, _ in self.rings(e)]
            aloft = lambda t: t['building'] in ('roof', 'bridge', 'canopy', 'carport') or yes(t.get('bridge')) or \
                any((number(t.get(k)) or 0) > 0 for k in ('layer', 'min_height', 'building:min_level')) or (number(t.get('layer')) or 0) < 0
            self.houses = tuple(Near(v, [box(r) for r in v]) for v in ([r for r, _ in found], [r for r, t in found if not aloft(t)]))
        return self.houses[standing].at((x-reach, z-reach, x+reach, z+reach))

    def rings(self, e):
        """Closed rings of an area: [(outer, holes)], outer rings run left."""
        if e['type'] == 'way':
            p = self.line(e)
            if len(p) < 4 or p[0] != p[-1]:
                return []
            p = p[:-1]
            return [(p if area(p) > 0 else p[::-1], [])]
        if 'members' not in e:
            return self.borrowed(e)
        loops = {'outer': [], 'inner': []}
        for role in loops:
            open_ = [self.line(m) for m in e.get('members', ())
                     if m['type'] == 'way' and (m.get('role') or 'outer') == role]
            open_ = [p for p in open_ if len(p) > 1]
            while open_:
                p = open_.pop(0)
                while p[0] != p[-1]:
                    for i, q in enumerate(open_):
                        if q[0] == p[-1] or q[-1] == p[-1]:
                            p += (q if q[0] == p[-1] else q[::-1])[1:]
                            open_.pop(i)
                            break
                    else:
                        break
                if p[0] == p[-1] and len(p) > 3:
                    loops[role].append(p[:-1])
                else:
                    self.note('ring left open')
        out = [(p if area(p) > 0 else p[::-1], []) for p in loops['outer']]
        for h in loops['inner']:
            home = [o for o in out if inside(*centre([h]), o[0])]
            if home:
                min(home, key=lambda o: area(o[0]))[1].append(h if area(h) < 0 else h[::-1])
        return out


    def borrowed(self, e):
        """The rings of a relation without members, from the tile with its bounds."""
        b = e.get('bounds')
        if not b or not self.tiles.buildings:
            return []
        x0, z0 = self.local(dict(lat=b['minlat'], lon=b['minlon']))
        x1, z1 = self.local(dict(lat=b['maxlat'], lon=b['maxlon']))
        best = 1.6, None
        for outer, holes, _ in self.tiles.buildings:
            q = box(outer)
            miss = max(abs(q[0]-x0), abs(q[1]-z0), abs(q[2]-x1), abs(q[3]-z1))
            if miss < best[0]:
                best = miss, (outer, holes)
        self.note('ring from a tile' if best[1] else 'relation without a ring')
        return [best[1]] if best[1] else []


def tidy(p, tolerance=.12, digits=1):
    """Decimetres, without repeated points, spikes and points on a line."""
    out = []
    for q in simple_ring(p, tolerance):
        q = round(q[0], digits)+0., round(q[1], digits)+0.
        if not out or q != out[-1]:
            out.append(q)
    i = 0
    while len(out) > 2 and i < len(out):
        a, b, c = out[i-1], out[i], out[(i+1) % len(out)]
        back = (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]) < 0 and off(c, a, b)*2 < 10**-digits
        if a == b or back or a == c:
            out.pop(i)
            i = max(0, i-2)
        else:
            i += 1
    # A ring that touches itself is two rings. The larger one is the shape.
    for i, q in enumerate(out):
        j = out.index(q)
        if j < i:
            one, two = out[j:i], out[i:]+out[:j]
            return tidy(max((one, two), key=lambda r: abs(area(r))), 0, digits)
    return out


def flat(p, digits=1):
    """x, z, x, z ... with whole numbers written as such."""
    out = []
    for q in p:
        for v in q:
            v = round(v, digits)
            out.append(int(v) if v == int(v) else v)
    return out


def brief(v, digits=1):
    v = round(v, digits)
    return int(v) if v == int(v) else v


def touches(p, r=REACH):
    x, z, X, Z = box(p)
    return x <= r and X >= -r and z <= r and Z >= -r


# --- buildings -------------------------------------------------------------

NO = {None, 'no', 'none', 'demolished', 'razed', 'entrance', 'collapsed'}
ROOFS = {'gable': 'gabled', 'hip': 'hipped', 'half_hipped': 'half-hipped', 'pyramid': 'pyramidal',
         'conical': 'cone', 'conic': 'cone', 'shed': 'skillion', 'lean_to': 'skillion', 'side_hipped': 'hipped',
         'hipped-and-gabled': 'half-hipped', 'double_saltbox': 'saltbox', 'quadruple_saltbox': 'saltbox',
         'crosspitched': 'gabled', 'cross_gabled': 'gabled', 'gabled_row': 'gabled', 'side_half-hipped': 'half-hipped',
         'dutch_gabled': 'half-hipped', 'barrel': 'round', 'saw-tooth': 'sawtooth'}
UNSAID = {'yes', 'many', 'complex', 'other', 'unknown', 'user_defined', ''}
# What a building is, when the word on the building itself says nothing.
USES = {'place_of_worship': 'church', 'theatre': 'theatre', 'cinema': 'cinema', 'hospital': 'hospital',
        'clinic': 'hospital', 'school': 'school', 'college': 'university', 'university': 'university',
        'library': 'library', 'townhall': 'government', 'courthouse': 'government', 'police': 'government',
        'fire_station': 'fire_station', 'public_building': 'public', 'embassy': 'government', 'parking': 'parking',
        'love_hotel': 'hotel', 'marketplace': 'retail', 'bank': 'bank', 'post_office': 'public',
        'restaurant': 'retail', 'cafe': 'retail', 'fast_food': 'retail', 'bar': 'retail', 'pub': 'pub',
        'nightclub': 'retail', 'karaoke_box': 'retail', 'toilets': 'toilets', 'bus_station': 'train_station',
        'community_centre': 'public', 'arts_centre': 'public', 'social_facility': 'apartments',
        'pharmacy': 'retail', 'car_rental': 'retail', 'shelter': 'roof', 'fuel': 'retail', 'monastery': 'church'}


def used(tags, part=False):
    word = tags.get('building:part' if part else 'building')
    if word == 'tower' and (number(tags.get('building:levels')) or 0) > 9:
        # Floors to live and work in. There are no bells in it.
        word = 'yes'
    if word in ('yes', None, 'part', 'block', 'building') or part and word in ('steps', 'plinth', 'stairway'):
        word = tags.get('building:use') if part else tags.get('building:use') or word
    if word not in ('yes', None, 'part', 'block', 'building'):
        if word == 'church' or tags.get('amenity') == 'place_of_worship':
            return {'muslim': 'mosque', 'jewish': 'synagogue', 'shinto': 'shrine', 'buddhist': 'temple',
                    'hindu': 'temple'}.get(tags.get('religion'), 'church')
        return word.split(';')[0]
    if tags.get('amenity') in USES:
        return used({'building': USES[tags['amenity']], **{k: tags[k] for k in ('religion', 'amenity') if k in tags}})
    if tags.get('diplomatic') or tags.get('government') or tags.get('office') in ('government', 'diplomatic'):
        return 'government'
    if tags.get('tourism') in ('hotel', 'hostel', 'motel', 'guest_house', 'apartment'):
        return 'hotel'
    if tags.get('tourism') in ('museum', 'gallery'):
        return 'museum'
    if tags.get('railway') == 'station' or tags.get('public_transport') == 'station':
        return 'train_station'
    if tags.get('shop'):
        return 'kiosk' if tags['shop'] == 'kiosk' or tags['shop'] == 'newsagent' and tags.get('building') else 'retail'
    if tags.get('office'):
        return 'office'
    if tags.get('historic') in ('castle', 'palace', 'manor', 'monument', 'city_gate', 'tower', 'fort'):
        return tags['historic']
    if tags.get('man_made') in ('tower', 'chimney', 'storage_tank', 'silo', 'water_tower', 'bridge'):
        return tags['man_made']
    if yes(tags.get('tower')) or tags.get('tower:type') == 'bell_tower':
        return 'tower'
    if tags.get('leisure') in ('sports_centre', 'stadium', 'fitness_centre'):
        return 'sports'
    return None


def named(tags):
    """The name, and a Latin spelling where the name has none."""
    name = tags.get('name') or tags.get('brand')
    if not name:
        return {}
    out = {'name': name[:60]}
    if re.search('[^\x00-\u024f\u2010-\u2027]', name):
        latin = tags.get('name:en') or tags.get('brand:en') or tags.get('int_name') or tags.get('name:ja-Latn')
        if latin and not re.search('[^\x00-\u024f\u2010-\u2027]', latin):
            out['en'] = latin[:60]
    return out


def facts(city, t, part=False):
    """Only what is written on this element."""
    f = {}

    def put(k, v):
        if v is not None:
            f[k] = v
    put('use', used(t, part))
    first = lambda *keys: next((t[k] for k in keys if t.get(k) not in (None, '')), None)
    said = first('building:material', 'building:facade:material', 'building:cladding')
    put('material', substance('wall', said))
    if said and 'material' not in f:
        city.note('material not known: '+said)
    said = first('building:colour', 'building:color', 'building:facade:colour', 'building:facade:color', 'colour')
    put('colour', colour(said))
    if said and 'colour' not in f:
        city.note('colour not known: '+said)
    floors = number(first('building:levels', 'building:levels:aboveground'))
    if floors and floors > 0:
        put('floors', brief(floors))
    low = number(t.get('building:min_level'))
    if low and low > 0:
        put('minFloor', brief(low))
    shape = (first('roof:shape', 'building:roof:shape') or '').lower().replace(' ', '_')
    shape = ROOFS.get(shape, shape)
    if shape not in UNSAID:
        put('roof', shape)
    rise = number(first('roof:height', 'building:roof:height'))
    if rise is not None and rise >= 0:
        put('roofHeight', brief(rise, 2))
    up = number(t.get('roof:levels'))
    if up:
        put('roofFloors', brief(up))
    put('roofAngle', number(t.get('roof:angle')))
    said = first('roof:material', 'building:roof:material')
    put('roofMaterial', substance('roof', said) if substance('roof', said) is not None else substance('wall', said))
    if said and 'roofMaterial' not in f:
        city.note('material not known: '+said)
    said = first('roof:colour', 'roof:color', 'building:roof:colour')
    put('roofColour', colour(said))
    if said and 'roofColour' not in f:
        city.note('colour not known: '+said)
    way = bearing(t.get('roof:direction') or t.get('roof:slope:direction'))
    put('direction', None if way is None else brief(way))
    if t.get('roof:orientation') == 'across':
        put('across', 1)
    put('year', year(first('start_date', 'year_of_construction', 'construction_date', 'building:start_date')))
    f.update(named(t))
    if t.get('window') == 'no' or t.get('windows') == 'no':
        f['windows'] = 0
    if t.get('empty') == 'yes':
        f['empty'] = 1
    if t.get('building') == 'roof' or t.get('building:part') == 'roof' or t.get('wall') == 'no' \
            or t.get('amenity') == 'shelter' and t.get('building') in (None, 'yes', 'roof'):
        f['open'] = 1
    return f


STOREY = 3.5
# As high as every floor is at least.
LOW_STOREY = 2.8


def tops(t, f):
    """Height as mapped (0 if not), base, and about how high the top is."""
    h, low = number(t.get('height') or t.get('building:height')), number(t.get('min_height')) or 0
    h = max(0, h or 0)
    base = max(0, low)
    about = h or (f['floors']+f.get('roofFloors', 0))*STOREY if h or 'floors' in f else 0
    return h, base, about, base or f.get('minFloor', 0)*STOREY


def buildings(city, reach=REACH):
    """Solids as the map describes them.

    A building with mapped parts is its parts. Where the parts leave some of
    the outline uncovered, that rest stays, with the facts of the outline.
    """
    outlines, parts = [], []
    named_by = {}
    for e in city.elements:
        t = e.get('tags', {})
        if e['type'] == 'relation' and t.get('type') == 'building':
            for m in e.get('members', ()):
                if m.get('role') == 'outline':
                    named_by[m['type'], m['ref']] = t
    for e in city.elements:
        t = e.get('tags', {})
        if e['type'] == 'node' or t.get('type') in ('building', 'site'):
            continue
        whole, part = t.get('building') not in NO, t.get('building:part') not in NO
        if not whole and not part:
            continue
        deep = number(t.get('layer')) or 0
        # The level is that of a shop or of parked cars. A house that counts its
        # floors above the street stands above it.
        below = max(storeys(t), default=0) < 0 and not (number(t.get('building:levels')) or 0) > 0
        if t.get('location') in ('underground', 'indoor') or deep < 0 and number(t.get('height')) is None \
                or t.get('indoor') in ('yes', 'room', 'corridor') or below:
            city.note('underground')
            continue
        if whole and (e['type'], e['id']) in named_by:
            t = {**named_by[e['type'], e['id']], **t}
        rings = city.rings(e)
        if not rings:
            city.note('building without a ring')
        for outer, holes in rings:
            # A pinnacle or the hand of a clock is thin, but long.
            high = (number(t.get('height')) or 0)-(number(t.get('min_height')) or 0)
            # What lies beyond the edge may be a part of a house that does not.
            if not touches(outer, reach if whole else reach+200) or abs(area(outer)) < (.02 if part and high > 1.2 else .3):
                continue
            f = facts(city, t, not whole)
            if 0 < f.get('floors', 0) <= f.get('minFloor', 0):
                # Four floors from the fourth on: their number, not the last one.
                f['floors'] = brief(f['floors']+f['minFloor'])
                city.note('floors below the first one')
            h, base, about, foot = tops(t, f)
            if h and h <= base:
                # Some mappers write the size of the part, not its top.
                h, about = h+base, h+base
                city.note('height below its base')
            if t.get('building') == 'steps' or t.get('building:part') in ('steps', 'stairway'):
                f['use'] = 'steps'
            if deep > 0 and not base and not foot and (f.get('open') or f.get('use') == 'bridge' or t.get('building') == 'roof'):
                f['layer'] = brief(deep)
            (outlines if whole else parts).append(dict(
                id=(e['type'], e['id']), outer=outer, holes=holes, f=f, h=h, base=base, about=about,
                foot=foot, size=area(outer)+sum(area(q) for q in holes), t=t))
    near = Near(outlines, [box(o['outer']) for o in outlines])
    for p in parts:
        p['of'] = None
        x, z = centre([p['outer'], *p['holes']])
        cx = sum(q[0] for q in p['outer'])/len(p['outer'])
        cz = sum(q[1] for q in p['outer'])/len(p['outer'])
        for o in near.at(box(p['outer'])):
            if o['size'] < .9*p['size'] or p['of'] and p['of']['size'] <= o['size']:
                continue
            within = sum(inside(cx+.9*(a-cx), cz+.9*(b-cz), o['outer']) for a, b in p['outer'])
            if inside(x, z, o['outer']) and within >= .6*len(p['outer']):
                p['of'] = o
    parts = [p for p in parts if p['of'] or touches(p['outer'], reach)]
    for o in outlines:
        o['parts'] = [p for p in parts if p['of'] is o]
    out, wholes, group = [], [], 0

    def add(o, outer, holes, h, base, f, of):
        # Thin rings and small carvings need centimetres.
        thick = 2*area(outer)/max(.01, length(outer+outer[:1]))
        for digits in (1, 2) if thick > .8 else (2,):
            ring, kept = tidy(outer, min(.12, .12*thick), digits), []
            for q in holes:
                q = tidy(q, digits=digits)
                if len(q) > 2 and -area(q) > .8:
                    kept.append(q)
            edges = list(zip(ring, ring[1:]+ring[:1]))
            if all(inside(*q, ring) and all(off(q, a, b) > .02 for a, b in edges) for hole in kept for q in hole) and \
                    abs(area(ring)-area(outer)) < .03*area(outer):
                break
        if len(ring) < 3 or area(ring) < (.02 if o['size'] < .3 else .3):
            city.note('building too small')
            return
        edges = list(zip(ring, ring[1:]+ring[:1]))
        if any(crosses(*a, *b) for i, a in enumerate(edges) for b in edges[i+2:]):
            # Drawn across itself. Its largest face is the building.
            faces = plan([ring])
            ring = tidy(max((q[0] for q in faces), key=area, default=ring), 0, 2)
            digits = 2
            city.note('ring across itself')
        ring = seam(ring, kept)
        if of:
            f = {**{k: v for k, v in f.items() if wholes[of-1].get(k) != v}, 'of': of}
        out.append([brief(h, 2), flat(ring, digits), brief(base, 2), None, None, f])

    for o in outlines:
        if not o['parts']:
            add(o, o['outer'], o['holes'], o['h'], o['base'], o['f'], 0)
            continue
        group += 1
        # What is said of a building holds for its parts. It is written once.
        shared = {k: o['f'][k] for k in ('use', 'material', 'colour', 'roofMaterial', 'roofColour', 'year', 'name', 'en') if k in o['f']}
        wholes.append(shared)
        reached = max(p['about'] for p in o['parts'])
        if o['h'] > reached+1 and o['h'] > 4*math.sqrt(o['size']):
            # A tower that is higher than everything drawn of it.
            shared['top'] = brief(o['h'], 2)
        top, tallest = o['about'], 0
        high = max(p['h'] for p in o['parts'])
        for p in o['parts']:
            if not p['h'] and 'floors' not in p['f']:
                if o['h'] > 35 and high > .93*o['h']:
                    # The mast of a tower is its height. This part is no higher
                    # than what is drawn inside it, or like most beside it.
                    p['about'] = p['f']['about'] = brief(beside(p, o['parts']) or 3*STOREY)
                    city.note('part as high as those beside it')
                    continue
                # A part without a height of its own ends where the building ends.
                p['h'], p['about'] = o['h'], max(o['about'], p['foot']+STOREY)
                for k in ('floors', 'roof', 'roofHeight', 'roofFloors', 'direction', 'across'):
                    if k in o['f']:
                        p['f'].setdefault(k, o['f'][k])
            tallest = max(tallest, p['about'])
        low = [p for p in o['parts'] if p['foot'] < (top-1.5 if top else 3)]
        # Parts that start on top of the outline stand on it and cut nothing.
        cut = low if top else o['parts']
        if cut:
            for outer, holes in plan([o['outer'], *o['holes'], *(q for p in cut for q in (p['outer'], *p['holes']))]):
                x, z = centre([outer, *holes])
                if not inside(x, z, o['outer']) or any(inside(x, z, h) for h in o['holes']):
                    continue
                over = [p for p in cut if inside(x, z, p['outer']) and not any(inside(x, z, h) for h in p['holes'])]
                if any(p in low for p in over):
                    continue
                size = area(outer)+sum(area(h) for h in holes)
                edge = length(outer+outer[:1])
                if size < max(1.5, .012*o['size']) or size/edge < .3:
                    continue
                f, h = dict(o['f']), o['h']
                if over:
                    h = min(p['foot'] for p in over)
                    # Without windows and thin for its height over the ground:
                    # an arm, the hub of a wheel. There is air below it.
                    if all(p['f'].get('windows') == 0 and p['about']-p['foot'] < .4*p['foot'] for p in over):
                        continue
                    f.pop('floors', None)
                elif top > 35 and tallest > .9*top:
                    # The outline states the height of its tower, and this is
                    # the part of the block that the tower does not cover.
                    h = 0
                    for k in ('floors', 'roof', 'roofHeight', 'roofFloors'):
                        f.pop(k, None)
                    city.note('rest of a block without a height')
                wide = 2*size/(edge+sum(length(p+p[:1]) for p in holes))
                if not over and wide < (2.5 if holes or size < .1*o['size'] else 1.8) and not h and 'floors' not in f:
                    # Drawn a little wider than the parts in it, by another hand.
                    city.note('outline wider than its parts')
                    continue
                add(o, outer, holes, h, o['base'], f, group)
        else:
            add(o, o['outer'], o['holes'], o['h'], o['base'], o['f'], group)
        for p in o['parts']:
            add(p, p['outer'], p['holes'], p['h'], p['base'], p['f'], group)
    for p in parts:
        if not p['of']:
            add(p, p['outer'], p['holes'], p['h'], p['base'], p['f'], 0)
    city.note('outlines', len(outlines))
    city.note('parts', len(parts))
    kept = seen(out)
    city.note('inside something else', len(out)-len(kept))
    return kept, wholes


def beside(p, parts):
    tall = [q for q in parts if q is not p and q['h'] and not q['foot'] and q['size'] > .05*p['size']]
    within = [q['h'] for q in tall if inside(*centre([q['outer'], *q['holes']]), p['outer'])]
    if within:
        return min(within)
    b = box(p['outer'])
    next_to = sorted((q['h'], q['size']) for q in Near(tall, [box(q['outer']) for q in tall]).at((b[0]-1, b[1]-1, b[2]+1, b[3]+1)))
    half = sum(q[1] for q in next_to)/2
    for h, size in next_to:
        half -= size
        if half <= 0:
            return h
    return 0


def seen(rows):
    """All but what stands wholly inside something else, where nobody sees it.

    Metres are compared with metres and floors with floors: a tower of 43 floors
    is not hidden in its base of 3 because nobody has measured either.
    """
    floors = lambda f: f.get('floors', 0)+f.get('roofFloors', 0)
    rings = [list(zip(r[1][::2], r[1][1::2])) for r in rows]
    sizes = [abs(area(p)) for p in rings]
    near = Near(range(len(rows)), [box(p) for p in rings])
    gone = set()
    # The one of two twins that says more stays.
    for i in sorted(range(len(rows)), key=lambda i: (len(rows[i][5]), -i)):
        h, _, base, _, _, f = rows[i]
        high, foot = h or f.get('about', 0), base or f.get('minFloor', 0)*STOREY
        x, z = centre([rings[i]])
        ring = rings[i]
        spots = [*ring, *(((a+c)/2, (b+d)/2) for (a, b), (c, d) in zip(ring, ring[1:]+ring[:1]))]
        spots = [(a+(x-a)*k, b+(z-b)*k) for a, b in spots for k in [min(.45, .25/(math.dist((a, b), (x, z)) or 1))]]
        for j in near.at(box(ring)):
            H, _, low, _, _, o = rows[j]
            if j == i or j in gone or o.get('open') or sizes[j] < .97*sizes[i] or (low or o.get('minFloor', 0)*STOREY) > foot+.2:
                continue
            full = H or o.get('about', 0)
            if full:
                full -= o.get('roofHeight', 0 if o.get('roof', 'flat') == 'flat' else 4)
                top = high or floors(f)*LOW_STOREY
            else:
                full, top = floors(o), high or floors(f)
            if top > full+.1 or not all(inside(a, b, rings[j]) for a, b in spots):
                continue
            gone.add(i)
            break
    return [r for i, r in enumerate(rows) if i not in gone]


# --- ways ------------------------------------------------------------------

# Widths of a carriageway by class, as dist/mapdata.js has them for live tiles.
WIDTHS = {'motorway': 12, 'trunk': 12, 'primary': 11, 'secondary': 9, 'tertiary': 8, 'service': 3.6, 'track': 3,
          'residential': 6, 'living_street': 4.8, 'unclassified': 5, 'road': 5}
LANE = {'nyc': 3.3, 'seattle': 3.2, 'tokyo': 3}
FOOT = {'footway', 'cycleway', 'steps', 'pedestrian', 'path', 'bridleway'}
RISER, SLOPE, LEVEL = .155, .065, 5.4
# No step is higher than this, and what lies lower lies on the ground.
STEEP, FLAT = .21, .2
# A railway climbs far more slowly than a street. A bus fits below a bridge.
BANK, CLEAR = .035, 3.6
TRACKS = {'rail', 'tram', 'subway', 'light_rail', 'monorail', 'narrow_gauge', 'funicular'}
CROSSING = {'zebra': 'zebra', 'zebra:paired': 'paired', 'ladder': 'ladder', 'ladder:skewed': 'ladder', 'lines': 'lines',
            'dashes': 'lines', 'dots': 'dots', 'surface': 'surface', 'yes': 'zebra', 'no': 'none', 'pictograms': 'lines',
            'zebra;lines': 'ladder', 'zebra;dots': 'zebra', 'lines;surface': 'lines', 'ladder:paired': 'paired'}


def yes(v):
    return v not in (None, 'no', 'none', '0', 'false')


def outdoors(t):
    """On the ground or above it, under the sky or at least open to the air."""
    if t.get('indoor') not in (None, 'no') or t.get('location') in ('underground', 'indoor') or t.get('highway') == 'corridor':
        return False
    if yes(t.get('tunnel')) or (number(t.get('layer')) or 0) < 0:
        return False
    return True


def storeys(t):
    """A level is where a thing is, or every floor that a stair or a shop has."""
    v = [number(q) for q in re.split('[;,]', str(t.get('level') or '0'))]
    return [q for q in v if q is not None]


def ground(t):
    return any(-.6 < q < .6 for q in storeys(t))


def surface(t):
    return substance('ground', t.get('surface'), t.get('footway:surface'))


def joined(items, bend=35):
    """Lines with the same description that go on in each other, as one."""
    ends = {}
    for i, (what, p) in enumerate(items):
        for k in (0, -1):
            ends.setdefault((what, p[k]), []).append(i)
    gone, out = set(), []

    def turn(a, b, c):
        u, v = math.atan2(b[1]-a[1], b[0]-a[0]), math.atan2(c[1]-b[1], c[0]-b[0])
        return abs((v-u+math.pi) % (2*math.pi)-math.pi)/RAD

    for i, (what, p) in enumerate(items):
        if i in gone:
            continue
        gone.add(i)
        signed = '"oneway"' in what
        for back in (False, True):
            while p[0] != p[-1]:
                if back:
                    p = p[::-1]
                best = None
                for j in ends.get((what, p[-1]), ()):
                    if j in gone:
                        continue
                    q = items[j][1]
                    if signed and (q[0] if not back else q[-1]) != p[-1]:
                        continue
                    q = q if q[0] == p[-1] else q[::-1]
                    a = turn(p[-2], p[-1], q[1])
                    if a < bend and (best is None or a < best[0]):
                        best = a, j, q
                if best:
                    gone.add(best[1])
                    p = p+best[2][1:]
                if back:
                    p = p[::-1]
                if not best:
                    break
        out.append((what, p))
    return out


def eased(h, links):
    """Heights, lowered until no node lies further above its neighbour than their link allows."""
    more = True
    while more:
        more = False
        for a, b, d in links:
            for p, q in ((a, b), (b, a)):
                if h.get(p, math.inf)+d < h.get(q, math.inf)-1e-6:
                    h[q] = h[p]+d
                    more = True
    return h


def told(**f):
    return {k: v for k, v in f.items() if v not in (None, 0, '', False)}


def at_grade(ways):
    """Which of these [(tags, line)] lie below the ground only by their tags.

    Where a street runs under a railway, a market or a house, many mappers give
    it a layer of -1 or call it a tunnel. It meets the street at both ends and
    no street crosses above it. An underpass has one above it, for that is what
    it is for, and the passages of a metro end at stairs.
    """
    layer = lambda t: number(t.get('layer')) or 0
    top, low, met, street = [], [], {}, set()
    for i, (t, p) in enumerate(ways):
        for q in {*p}:
            met[q] = met.get(q, 0)+1
        kind = t.get('highway', '').replace('_link', '')
        if kind == 'steps' or kind not in WIDTHS and kind not in FOOT or not ground(t) \
                or t.get('indoor') not in (None, 'no') or t.get('location') in ('underground', 'indoor'):
            continue
        if yes(t.get('tunnel')) or layer(t) < 0:
            if layer(t) > -2 and p[0] != p[-1]:
                low.append(i)
        elif layer(t) == 0 and not yes(t.get('bridge')):
            street.update(p)
            # Whoever comes out on a square passes below its edge.
            if t.get('area') != 'yes':
                top.append(p)
    near = Near(top, [box(p) for p in top])
    ends = lambda i: (ways[i][1][0], ways[i][1][-1])
    # A lane that ends in a court behind a house, where no other way goes on.
    court = lambda i, q: met[q] == 1 and layer(ways[i][0]) == 0 and ways[i][0]['highway'] in FOOT
    left = {i for i in low if not any(crosses(a, b, c, d) for a, b in zip(ways[i][1], ways[i][1][1:])
                                      for o in near.at(box([a, b])) for c, d in zip(o, o[1:]))}
    out = []
    while left:
        # What leads nowhere from there takes its neighbours along.
        shared = {}
        for i in left:
            for q in ends(i):
                shared[q] = shared.get(q, 0)+1
        dead = {i for i in left if any(q not in street and shared[q] < 2 and not court(i, q) for q in ends(i))}
        if not dead:
            break
        left -= dead
    while left:
        todo, group = [left.pop()], []
        while todo:
            group.append(todo.pop())
            more = {j for j in left if {*ends(j)} & {*ends(group[-1])}}
            left -= more
            todo += more
        # As long as a railway station is wide. A tunnel under a hill is longer.
        if sum(length(ways[i][1]) for i in group) < 80*sum(q in street for i in group for q in ends(i)):
            out += group
    return sorted(out)


class Ways:
    """Everything that is drawn as a line, and how high it runs."""

    def __init__(self, city):
        self.city = city
        found = []
        for e in city.elements:
            t = e.get('tags', {})
            if e['type'] == 'way' and ('highway' in t or 'railway' in t):
                p = city.line(e)
                if len(p) > 1 and touches(p, 520):
                    found.append(({**t, 'tunnel': 'no', 'covered': 'yes'} if city.under_rooms(t, p) else t, p))
        for i in at_grade(found):
            found[i] = {**found[i][0], 'tunnel': 'no', 'layer': '0', 'covered': 'yes'}, found[i][1]
            city.note('street below a railway or a house')
        self.all = [dict(t=t, p=p, kind=t.get('highway') or t.get('railway')) for t, p in found if outdoors(t)]
        self.below = {q for t, p in found if not outdoors(t) and (yes(t.get('tunnel')) or (number(t.get('layer')) or 0) < 0) for q in (p[0], p[-1])}
        self.kerbs = {city.local(e) for e in city.elements
                      if e['type'] == 'node' and e.get('tags', {}).get('barrier') == 'kerb'}
        self.nodes = {}
        for e in city.elements:
            if e['type'] == 'node' and e.get('tags', {}).get('highway') == 'crossing':
                self.nodes[city.local(e)] = e['tags']
        # Where no other way goes on, not even inside a house.
        met = {}
        for _, p in found:
            for q in {*p}:
                met[q] = met.get(q, 0)+1
        self.alone = {q for q in met if met[q] == 1}
        # Where a lift goes up, a deck and a path below it share a node.
        self.lifts = {city.local(e) for e in city.elements if e['type'] == 'node' and e['tags'].get('highway') == 'elevator'}
        # Where a gate, a boom or a row of posts keeps the cars out.
        self.bars = {city.local(e) for e in city.elements if e['type'] == 'node' and e['tags'].get('barrier') in BARS
                     and not {e['tags'].get(k) for k in ('access', 'vehicle', 'motor_vehicle')} & {'yes', 'permissive', 'designated'}}
        self.raise_()

    def raise_(self):
        """Heights at both ends of whatever crosses above something else.

        A map knows layers and steps, not metres. A deck lies one storey up
        per layer, or as high as the steps to it climb, and comes down to
        the street where it meets one. A railway keeps its height to the end
        of its bridge and goes on along a bank.
        """
        up, low = [], []
        for w in self.all:
            t = w['t']
            layer = number(t.get('layer')) or 0
            w['layer'] = layer
            w['bridge'] = yes(t.get('bridge')) and t.get('bridge') != 'boardwalk'
            w['rail'] = 'railway' in t and 'highway' not in t
            # Tracks on an embankment or on an upper level of a station.
            w['raised'] = w['kind'] in TRACKS and not w['bridge'] and layer == 0 and \
                (yes(t.get('embankment')) or min(storeys(t)) > .6)
            (up if w['bridge'] or layer > 0 else low).append(w)
        index = lambda: Near(low, [box(w['p']) for w in low])
        near = index()
        # They are a bridge where a street passes below them.
        for w in [w for w in low if w['raised'] and self.crossed_by(w, near)]:
            w['bridge'], w['raised'] = True, False
            low.remove(w)
            up.append(w)
        near = index()
        # And their banks come down to where one crosses on the ground.
        parts = {id(w): self.cut(w, near) for w in low if w['kind'] in TRACKS and ground(w['t'])}
        low = [q for w in low for q in parts.get(id(w), [w])]
        near = index()
        ends = {}
        for w in low:
            if w['kind'] == 'steps' or not ground(w['t']):
                continue
            for q in w['p']:
                ends.setdefault(q, 0)
        # A deck passes above a street, a railway and the decks of lower layers.
        below = Near(low+up, [box(w['p']) for w in low+up])
        for w in up:
            passes = [o for o in below.at(box(w['p'])) if (o['layer'] < w['layer'] and o['kind'] != 'steps' if o['bridge'] or o['layer'] > 0 else
                                                           o['rail'] or o['kind'].replace('_link', '') in WIDTHS)]
            w['over'] = {i for i, (a, b) in enumerate(zip(w['p'], w['p'][1:])) if t_viaduct(w['t']) or
                         any(crosses(a, b, c, d) for o in passes for c, d in zip(o['p'], o['p'][1:]))}
        banks, level = self.rails_beside(low, near)
        rails = self.climb(up, low, near, ends, banks, level)
        # The highest rails first, each as far down as it gets from there, or to the next bridge.
        high = {q: v for q, v in rails.items() if q in banks}
        todo = {*high}
        while todo:
            q = max(sorted(todo), key=high.get)
            todo.remove(q)
            for w in banks[q]:
                n = w['p'][-1] if w['p'][0] == q else w['p'][0]
                v = 0 if n in level else high[q]-(0 if w['raised'] else BANK*length(w['p']))
                if v > high.get(n, 0) and n not in rails:
                    high[n] = v
                    todo.add(n)
        for w in {id(w): w for v in banks.values() for w in v}.values():
            y = [high.get(q, 0) for q in (w['p'][0], w['p'][-1])]
            if max(y) > FLAT:
                w['up'], w['bank'] = (y, max(y)), 1
        self.all = [q for w in self.all for q in (parts[id(w)] if any('bank' in q for q in parts.get(id(w), ())) else [w])]

    def climb(self, up, low, near, ends, banks, level):
        """One height for every node where ways meet that run above the ground.

        What hangs together without a step is level. Above a street it lies a
        storey up for each of its layers, or as high as its stairs climb. A
        landing and the crest of a bridge lie where the flights that meet there
        put them, with steps about as high as each other, or where the map has
        built the bridge.
        """
        decks = [w for w in up if w['kind'] != 'steps' and w['t'].get('area') != 'yes']
        every = [w for w in self.all if w['kind'] == 'steps']
        for w in every:
            # Nobody has counted most of them. A long stair has landings, so
            # one like that climbs a storey and no more.
            w['count'] = int(number(w['t'].get('step_count')) or min(round(LEVEL/RISER), max(2, round(length(w['p'])/.36))))
        put, more = {}, True
        while more:
            idle = self.idle_steps(decks, ends)
            stairs = [w for w in every if id(w) not in idle]
            # Stairs that wind have their turns above each other in the same nodes.
            wind = {q for w in stairs if w['p'][0] == w['p'][-1] for q in w['p']}
            more, low = self.leaving(decks, stairs, low, near, wind, put)
            ends = {q for w in low if w['kind'] != 'steps' and ground(w['t']) for q in w['p']}
        rests = self.contacts(decks+stairs, low, near)
        for w in [w for w in stairs if w['bridge'] and 'incline' not in w['t'] and rests.get(w['p'][0]) == rests.get(w['p'][-1]) == 'ground']:
            # A bridge that is all steps climbs to its middle and comes down.
            n = w['count']
            put[id(w)] = [{**w, 'p': p, 'count': m, 't': {**w['t'], 'incline': slope}} for p, m, slope in zip(halves(w['p']), (n-n//2, n//2), ('up', 'down'))]
            stairs = [o for o in stairs if o is not w]+put[id(w)]
        rails, decks = [w for w in decks if w['rail']], [w for w in decks if not w['rail']]
        # Two decks that lead to the same path inside a house lead to the same floor.
        nodes = {q for w in decks for q in w['p']}
        for w in low:
            at = [i for i, q in enumerate(w['p']) if q in nodes]
            if len(at) > 1 and self.inside(w):
                decks.append({**w, 'p': w['p'][at[0]:at[-1]+1], 'over': set()})
        self.heights(decks, stairs, rests, {}, wind, put)
        rails = self.heights(rails, [], {q: 'ground' for q in ends if q in level or q not in banks}, banks, wind, put)

        def laid(w):
            return [v for q in put[id(w)] for v in laid(q)] if id(w) in put else [w]
        self.all = [q for w in self.all for q in laid(w)]
        return rails

    def leaving(self, decks, stairs, low, near, wind, put):
        """Take the paths out of `low` that leave a deck or a stair between its
        ends, or a deck that cannot come down there. They have climbed to it,
        whatever the map says of their layer, up from the next way they meet."""
        step = {q for w in stairs for q in w['p'][1:-1]}-wind
        deck = {q for w in decks if w['kind'] in FOOT for i, q in enumerate(w['p']) if 0 < i < len(w['p'])-1 or self.tight(w, q, near)}-self.lifts
        met, stay, more = {}, [], False
        for w in self.all:
            for q in {*w['p']}:
                met[q] = met.get(q, 0)+1
        for w in low:
            t, half = w['t'], {*w['p']} & (step | deck)
            # A crossing and a sidewalk lie where their street does.
            if w['kind'] in FOOT and w['kind'] != 'steps' and ground(t) and half and t.get('area') != 'yes' and \
                    t.get('footway') not in ('crossing', 'sidewalk') and not t.get('crossing'):
                put[id(w)] = [{**v, 'over': set(), 'path': bool({v['p'][0], v['p'][-1]} & (step | deck))}
                              for v in self.pieces(w, [i for i, q in enumerate(w['p']) if met[q] > 1])]
                for v in put[id(w)]:
                    (decks if v['path'] else stay).append(v)
                more = True
            else:
                stay.append(w)
        return more, stay

    @staticmethod
    def pieces(w, at):
        """A way, cut at some of its nodes."""
        at = [0]+[i for i in at if 0 < i < len(w['p'])-1]+[len(w['p'])-1]
        return [{**w, 'p': w['p'][a:b+1]} for a, b in zip(at, at[1:])]

    def inside(self, w):
        """Whether a path runs on some floor of a house, and not through a passage on the ground."""
        return w['kind'] in FOOT and w['kind'] != 'steps' and not yes(w['t'].get('covered')) and self.city.indoors(w['p'])

    def contacts(self, raised, low, near):
        """The nodes where raised ways lie on the ground, or go on inside a house."""
        here, there, out = {}, {}, {}
        for w in low:
            if w['kind'] != 'steps' and ground(w['t']):
                for q in {*w['p']}:
                    here.setdefault(q, []).append(w)
        for w in raised:
            for i, q in enumerate(w['p']):
                if q in here:
                    there.setdefault(q, []).append((w, 0 < i < len(w['p'])-1))
        for q, ways in there.items():
            decks = [(w, half) for w, half in ways if w['kind'] != 'steps']
            # A street that a deck meets between its ends passes below it.
            on = [o for o in here[q] if o['kind'] in FOOT or len(decks) < len(ways) or not all(half for _, half in decks)]
            if on and not any(q in self.lifts or self.tight(w, q, near) for w, _ in decks):
                out[q] = 'door' if decks and all(self.inside(o) for o in on) else 'ground'
        return out

    def heights(self, decks, stairs, rests, more, wind, put):
        """The height of every node where these ways meet each other, the ground
        or something `more`. Each is `put` in pieces where its height bends."""
        met, links, flights = dict.fromkeys(more, 1), [], []
        rests = {(q, 0) if q in wind else q: v for q, v in rests.items()}
        floor = {}
        for w in decks:
            for q in w['p'] if 'level' in w['t'] else ():
                floor.setdefault(q, []).extend(storeys(w['t']))
        for w in decks+stairs:
            slope, last = str(w['t'].get('incline', '')), len(w['p'])-1
            w['down'] = slope == 'down' or slope.startswith('-')
            # The stairs of a layer climb from their own turn to the next.
            turn = lambda i: w['layer'] if w['kind'] != 'steps' else w['layer']+(i == 0 if w['down'] else i == last) if i in (0, last) else id(w)
            # Those between two floors that they name pass above the way of another.
            two = storeys(w['t']) if w['kind'] == 'steps' else ()
            past = {q for q in w['p'][1:-1] if len(two) > 1 and floor.get(q) and not any(min(two) <= f <= max(two) for f in floor[q])}
            w['on'] = [(q, turn(i)) if q in wind or q in past else q for i, q in enumerate(w['p'])]
            for q in {*w['on']}:
                met[q] = met.get(q, 0)+1
        for w in decks+stairs:
            run, at = 0, []
            for i, q in enumerate(w['on']):
                run += math.dist(w['p'][i-1], w['p'][i]) if i else 0
                if i in (0, len(w['on'])-1) or met[q] > 1 or q in rests:
                    at.append((run, q, i))
            w['at'] = at
            for (r, a, i), (s, b, j) in zip(at, at[1:]):
                if w['kind'] != 'steps':
                    links.append((w, a, b, s-r, any(i <= k < j for k in w['over'])))
                else:
                    n, told = max(1, w['count']*(s-r)/run), 'step_count' in w['t']
                    flights.append((*((b, a) if w['down'] else (a, b)), n*RISER, n*STEEP if told else (s-r)*.65, (1 if told else .2)/n, 'incline' in w['t']))
        # The level parts: decks that meet, unless they do so on the ground.
        group = list(range(len(links)))

        def root(i):
            while group[i] != i:
                i = group[i]
            return i
        first, parts = {}, {}
        for i, (w, a, b, *_) in enumerate(links):
            for q in (a, b):
                if rests.get(q) != 'ground':
                    group[root(i)] = root(first.setdefault(q, i))
        for i, link in enumerate(links):
            parts.setdefault(root(i), []).append(link)
        unit = lambda q: root(first[q]) if q in first else q
        nodes = lambda u: {q for k in parts[u] for q in k[1:3] if q not in rests} if u in parts else {u}
        grade = lambda w: BANK if w['rail'] else .3 if w['kind'] in FOOT else SLOPE
        lifted = {u: max(k[0]['layer'] for k in some if k[4]) for u, some in parts.items() if any(k[4] for k in some)}
        # Only a deck above a street goes on inside a house on another floor.
        rests = {q for q, v in rests.items() if v == 'ground' or unit(q) not in lifted}
        h, free, high = dict.fromkeys(rests, 0), {}, {}

        def lift(u, found):
            """Where a level part lies above a street: node by node, for its layers may differ."""
            want = {}
            for w, a, b, l, over in parts[u]:
                y = LEVEL*max(1, min(lifted[u], w['layer']))
                if w['kind'] in FOOT and max(found, default=0) > 2.5:
                    y = max(.8*y, *found)
                high[id(w)] = y
                for q in (a, b):
                    want[q] = min(-y, want.get(q, 0))
            return {q: -y for q, y in eased(want, [(a, b, grade(w)*l) for w, a, b, l, _ in parts[u]]).items() if q not in rests}

        # One flight after another, each from the landing that the last one
        # reached, then the decks that no stairs lead to.
        done = set()
        while True:
            tops = {}
            for a, b, y, _, _, sure in flights:
                for lo, hi in ((a, b),) if sure else ((a, b), (b, a)):
                    # Nobody climbs from a deck to an end in the air.
                    if lo in h and hi not in h and (sure or hi not in self.alone or h[lo] < FLAT):
                        tops.setdefault(unit(hi), []).append(h[lo]+y)
            if not tops:
                rest = [u for u in parts if u not in done]
                tops = {u: [] for u in rest if u in lifted} or {u: [] for u in rest}
            if not tops:
                break
            for u, found in tops.items():
                done.add(u)
                built = self.city.built([k[0] for k in parts.get(u, ())])
                if u in lifted and not built:
                    h.update(lift(u, found))
                    continue
                if not built:
                    free[u] = sum(found)/max(1, len(found))
                h.update(dict.fromkeys(nodes(u), built or free[u]))
        # The flights that meet at a landing share its height among their steps.
        loose = [k for k in flights if (k[0] in h) != (k[1] in h)]
        flights = [(a, b, *k) if sure or h[a] <= h[b] else (b, a, *k) for a, b, *k, sure in flights if a in h and b in h]
        pull = {}
        for lo, hi, y, _, k in flights:
            pull.setdefault(unit(hi), []).append((k, lo, y))
            pull.setdefault(unit(lo), []).append((k, hi, -y))
        for _ in range(300):
            for u in free:
                if u in pull:
                    free[u] = max(0, sum(k*(y+free.get(unit(q), h[q])) for k, q, y in pull[u])/sum(k for k, *_ in pull[u]))
        h = {q: free[unit(q)] if unit(q) in free and q not in rests else y for q, y in h.items()}
        # A path comes down to the ground no steeper than a ramp, and no flight
        # climbs higher than its steps can be.
        most = dict.fromkeys(rests, 0)
        for lo, hi, _, m, _ in flights:
            if hi in first:
                most[hi] = min(h[lo]+m, most.get(hi, math.inf))
        for q, y in eased(most, [(a, b, grade(w)*l) for w, a, b, l, _ in links if w['kind'] in FOOT]).items():
            h[q] = min(h[q], y)
        # A foot that nothing meets is on the ground, or inside, on the floor
        # below, where the steps end a storey up or higher.
        for a, b, y, *_ in loose:
            foot, top = (a, b) if b in h else (b, a)
            h[foot] = h[top]-y if h[top]-y > LEVEL else 0
        for w in decks+stairs:
            put[id(w)] = self.bent(w, h, high.get(id(w), 0), grade(w))
        return h

    @staticmethod
    def bent(w, h, high, grade):
        """A way in pieces that are straight, or a hump above what it crosses."""
        at = w['at']

        def fit(a, b):
            (r, p, i), (s, q, j) = at[a], at[b]
            y0, y1, l = h.get(p, 0), h.get(q, 0), s-r
            top = max(y0, y1)
            if w['kind'] != 'steps' and any(i <= k < j for k in w['over']) and high > top:
                top = max(top, min(high, (y0+y1+grade*l)/2) if w['kind'] in FOOT else high)
            hump = min(max(1, (top-max(y0, y1))/.14), l/2)
            drawn = lambda d: y0+(y1-y0)*d/l+(top-max(y0, y1))*min(1, min(d, l-d)/hump)
            miss, k = max(((abs(drawn(at[k][0]-r)-h.get(at[k][1], 0)), k) for k in range(a+1, b)), default=(0, 0))
            if miss > .05:
                return fit(a, k)+fit(k, b)
            out = {**w, 'p': w['p'][i:j+1], 'up': ([y0, y1], top)}
            if 'count' in w and (a or b < len(at)-1):
                n, whole = w['count'], at[-1][0]
                out['count'] = max(1, round(n*s/whole)-round(n*r/whole))
            return [out]
        return fit(0, len(at)-1)

    @staticmethod
    def tight(w, q, near):
        """Whether a footbridge crosses a street so near to this node that it cannot come down there."""
        if w['kind'] not in FOOT:
            return False
        i = w['p'].index(q)
        for line in (w['p'][i:], w['p'][i::-1]):
            at = 0
            for a, b in zip(line, line[1:]):
                # As far as it may be from there for a ramp to come down.
                t = min(1, (CLEAR/.3-at)/(math.dist(a, b) or 1))
                to = a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t
                for o in near.at(box([a, to])):
                    if o['kind'].replace('_link', '') in WIDTHS and o['kind'] != 'service' and ground(o['t']) and q not in o['p'] and across([a, to], o['p']):
                        return True
                at += math.dist(a, b)
                if at > CLEAR/.3:
                    break
        return False

    def idle_steps(self, decks, ends):
        """Stairs that would climb to nothing.

        They lead down into a station, or from one street of a slope to the
        next. Only a deck, an upper level or a door makes a stair climb.
        """
        up = {q for w in self.all+decks if w['kind'] != 'steps' and (w['bridge'] or w['layer'] > 0 or not ground(w['t']) or w.get('path')) for q in w['p']}
        steps = [w for w in self.all if w['kind'] == 'steps']
        free = lambda w: [q for q in w['p'] if q not in ends]
        door = lambda q: q not in self.below and any(
            inside(*q, r) or min(off(q, a, b) for a, b in zip(r, r[1:]+r[:1])) < 1 for r in self.city.over(*q, 1))
        by = {}
        for w in steps:
            for q in free(w):
                by.setdefault(q, []).append(w)
        idle, seen = set(), set()
        for w in steps:
            if id(w) in seen:
                continue
            seen.add(id(w))
            todo, group = [w], []
            while todo:
                group.append(todo.pop())
                for q in free(group[-1]):
                    todo += [o for o in by[q] if id(o) not in seen]
                    seen |= {id(o) for o in by[q]}
            if not any(o['bridge'] or o['layer'] > 0 or any(q in up or q in (o['p'][0], o['p'][-1]) and door(q) for q in free(o)) for o in group):
                idle |= {id(o) for o in group}
        return idle

    @staticmethod
    def crossed_by(w, near):
        """Whether a street or a path on the ground crosses this line."""
        return any(not o['rail'] and ground(o['t']) and ({*o['p']} & {*w['p']} or across(w['p'], o['p']))
                   for o in near.at(box(w['p'])))

    @staticmethod
    def cut(w, near):
        """The pieces of a railway between the streets that cross it on the ground."""
        on = {q for o in near.at(box(w['p'])) if not o['rail'] and ground(o['t']) for q in o['p']}
        return Ways.pieces(w, [i for i, q in enumerate(w['p']) if q in on])

    def rails_beside(self, low, near):
        """The rails that may lie on a bank, by their ends, and the ends that
        stay on the ground, because a street crosses the rails there."""
        rails = [w for w in low if w['kind'] in TRACKS and (w['raised'] or ground(w['t']))]
        streets = lambda p: [o for o in near.at(box(p)) if not o['rail'] and ground(o['t'])]
        flat = {id(w) for w in rails if any(across(w['p'], o['p']) for o in streets(w['p']))}
        met = {q for w in rails for q in (w['p'][0], w['p'][-1]) if any(q in o['p'] for o in streets([q]))}
        while True:
            level = met | {q for w in rails if id(w) in flat for q in (w['p'][0], w['p'][-1])}
            # Too short to come down before that street.
            more = {id(w) for w in rails if id(w) not in flat and length(w['p']) < 10*LEVEL and
                    (w['p'][0] in level or w['p'][-1] in level)}
            if not more:
                break
            flat |= more
        banks = {}
        for w in rails:
            if id(w) not in flat:
                for q in (w['p'][0], w['p'][-1]):
                    banks.setdefault(q, []).append(w)
        return banks, level

    def passed(self, line):
        """The pieces of a wall or a fence, open where a way on the ground leads through."""
        cuts = []
        for o in self.low.at(box(line)):
            # A path that ends at a wall does not go through it. One that meets
            # another there does.
            if across(line, o['p']) or any(q in o['p'][1:-1] or sum(q in w['p'] for w in self.low.at((*q, *q))) > 1 for q in {*line} & {*o['p']}):
                cuts.append(((o.get('wide') or number(o['t'].get('width')) or 2)/2+.2, o['p']))
        if not cuts:
            return [line]
        runs = [[]]
        for a, b in zip(line, line[1:]):
            n = max(1, math.ceil(math.dist(a, b)/.25))
            for i in range(n+1):
                q = a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n
                if not any(off(q, c, d) < half for half, p in cuts for c, d in zip(p, p[1:])):
                    runs[-1].append(q)
                elif runs[-1]:
                    runs.append([])
        return [p for p in runs if len(p) > 1 and length(p) > .4]

    def carried(self, line):
        """Whether a bridge or a deck runs below this line, a railing that is."""
        x, z = line[len(line)//2]
        decks = [w for w in self.all if w.get('up') and w['kind'] != 'steps' and max(w['up'][1], *w['up'][0]) > FLAT]
        return any(off((x, z), a, b) < 9 for w in decks for a, b in zip(w['p'], w['p'][1:]))

    def kerb_width(self, w):
        """The distance between the kerbs, where a crossing measures it."""
        found = []
        near = self.crossways.at(box(w['p']))
        for c in near:
            for (a, b) in zip(w['p'], w['p'][1:]):
                d = math.dist(a, b)
                if d < .5:
                    continue
                nx, nz = -(b[1]-a[1])/d, (b[0]-a[0])/d
                side = [(q[0]-a[0])*nx+(q[1]-a[1])*nz for q in c['p']]
                along = [(q[0]-a[0])*nz-(q[1]-a[1])*nx for q in c['p']]
                for i, (s, u) in enumerate(zip(side, side[1:])):
                    if s*u > 0 or s == u:
                        continue
                    t = s/(s-u)
                    if not -.5 < along[i]+(along[i+1]-along[i])*t < d+.5:
                        continue
                    ends = []
                    for part in (range(i, -1, -1), range(i+1, len(side))):
                        kerb = [abs(side[k]) for k in part if c['p'][k] in self.kerbs and abs(side[k]) > 1]
                        ends.append(kerb[0] if kerb else abs(side[part[-1]]))
                        # Two carriageways without a kerb between them share what lies between their lines.
                        ends[-1] = min([ends[-1]]+[abs(v)/2 for v in self.beside(w, c, (a[0], a[1], nx, nz)) if v*side[part[-1]] > 0])
                    exact = all(any(c['p'][k] in self.kerbs and abs(side[k]) > 1 for k in part)
                                for part in (range(i, -1, -1), range(i+1, len(side))))
                    if min(ends) > 1.1 and sum(ends) < 34:
                        found.append((not exact, sum(ends)))
        return found

    def walk_width(self, w, least=0):
        """The distance between the kerbs, as the sidewalks along a street tell
        it, and how much room they, the houses and the railings leave for the
        carriageway. A sidewalk leaves at least so much on its side.

        The line of a sidewalk runs in its middle: its kerb lies as far before
        it as the wall of the houses lies behind it. A sidewalk behind a house
        belongs to another street.
        """
        found, free, n = {1: [], -1: []}, {1: [], -1: []}, 0
        for a, b in zip(w['p'], w['p'][1:]):
            d = math.dist(a, b)
            if d < 1:
                continue
            dx, dz, k = (b[0]-a[0])/d, (b[1]-a[1])/d, max(1, round(d/4))
            for i in range(k):
                x, z = a[0]+(b[0]-a[0])*(i+.5)/k, a[1]+(b[1]-a[1])*(i+.5)/k
                n += 1
                near = [*self.city.over(x, z, 18, True)]
                if any(inside(x, z, r) for r in near):
                    continue
                first = lambda X, Z, m, rings, most: min([most]+[v for r in rings for v in [ahead(X, Z, -dz*m, dx*m, r)] if v is not None])
                walls = {s: first(x, z, 1 if s else -1, near, 18) for s in (True, False)}
                walk, road, foot, rail = {}, {}, {}, {}
                for best, lines in ((walk, self.walks), (road, self.lines), (foot, self.feet), (rail, self.fences)):
                    for p, q in lines.at((x-18, z-18, x+18, z+18)):
                        u = meets(x, z, dx, dz, p, q)
                        if u and abs(u) < min(abs(best.get(u > 0, 18)), walls[u > 0]):
                            best[u > 0] = u
                for s, u in walk.items():
                    side = 1 if s else -1
                    wall = min(9, walls[s]-abs(u)) if walls[s] < 18 else first(x-dz*u, z+dx*u, side, self.city.over(x-dz*u, z+dx*u, 9, True), 9)
                    kerb = abs(u)-(min(max(wall, .9), 3.5) if wall < 9 else 2)
                    # Two carriageways share what lies between their lines.
                    found[side].append(min(kerb, abs(road.get(s, 99))/2))
                for s, wall in walls.items():
                    # What lies on the line itself divides the street.
                    hard = min(wall-.3, abs(rail[s])-.15 if abs(rail.get(s, 0)) > 1.5 else 99)
                    free[1 if s else -1].append(min(max(least, abs(foot.get(s, 99))-.8), hard if hard < 17 else 99))
        middle = lambda v, k=.5: sorted(v)[int(len(v)*k)]
        # Where a street is wide its sidewalks are only seen at the corners.
        both = all(len(v) > max(1, .5*n) for v in found.values())
        room = min(2*middle(v, .25) for v in free.values()) if free[1] else 99
        return sum(map(middle, found.values())) if both else None, max(2.6, room)

    def beside(self, w, c, frame):
        """How far from the line of w its crossing c meets other carriageways that run along w."""
        X, Z, nx, nz = frame
        for o in self.streets.at(box(c['p'])):
            if o is w:
                continue
            for a, b in zip(o['p'], o['p'][1:]):
                d = math.dist(a, b)
                if d < .5 or abs((b[0]-a[0])*nx+(b[1]-a[1])*nz) > .35*d:
                    continue
                for p, q in zip(c['p'], c['p'][1:]):
                    if {p, q} & {a, b} or crosses(p, q, a, b):
                        # Where the two lines meet, across w.
                        t = (q[0]-p[0])*(b[1]-a[1])-(q[1]-p[1])*(b[0]-a[0])
                        k = 0 if p in (a, b) else 1 if q in (a, b) or abs(t) < 1e-9 else ((a[0]-p[0])*(b[1]-a[1])-(a[1]-p[1])*(b[0]-a[0]))/t
                        v = (p[0]+(q[0]-p[0])*k-X)*nx+(p[1]+(q[1]-p[1])*k-Z)*nz
                        if abs(v) > 2.4:
                            yield v

    def apart(self, w):
        """The distance to the other carriageway that runs along w, if there is one."""
        found = []
        for a, b in zip(w['p'], w['p'][1:]):
            x, z, d, here = (a[0]+b[0])/2, (a[1]+b[1])/2, math.dist(a, b), [99]
            for o in self.streets.at((x-20, z-20, x+20, z+20)):
                if o is not w and yes(o['t'].get('oneway')):
                    v, p, q = min((off((x, z), p, q), p, q) for p, q in zip(o['p'], o['p'][1:]))
                    along, l = (x-p[0])*(q[0]-p[0])+(z-p[1])*(q[1]-p[1]), math.dist(p, q)
                    if abs((q[0]-p[0])*(b[1]-a[1])-(q[1]-p[1])*(b[0]-a[0])) < .3*d*l and (along > 0 or p != o['p'][0]) and (along < l*l or q != o['p'][-1]):
                        here.append(v)
            found.append((min(here), d))
        found.sort()
        half = sum(d for _, d in found)/2
        for v, d in found:
            half -= d
            if half <= 0:
                return v

    def road_width(self, w):
        """How wide a carriageway is, how that is known, and what room there is for it."""
        t, kind = w['t'], w['kind'].replace('_link', '')
        n = number(t.get('width')) or number(t.get('est_width'))
        if n and 2 <= n <= 60:
            return n, 'width', 99
        lanes = number(t.get('lanes'))
        lane = LANE.get(self.city.key, 3.1)
        wide, room = 0, 99
        if lanes:
            wide = lanes*lane+.5
            for side in ('left', 'right'):
                park = t.get('parking:'+side) or t.get('parking:both')
                if park in ('lane', 'street_side') or t.get('parking:lane:'+side) in ('parallel', 'diagonal'):
                    wide += 2.1
                if (t.get('cycleway:'+side) or t.get('cycleway:both') or t.get('cycleway')) in ('lane', 'track', 'buffered_lane'):
                    wide += 1.6
        usual = WIDTHS[kind]*(.72 if yes(t.get('oneway')) else 1)
        # What people cross under a deck are the kerbs of another street.
        if not w['kind'].startswith('motorway') and w.get('up', (0, 0))[1] <= FLAT:
            crossed = self.kerb_width(w)
            walked, room = self.walk_width(w, 1.2*(lanes or 0))
            middle = lambda rough: sorted(v for e, v in crossed if e == rough)[sum(e == rough for e, _ in crossed)//2:][:1]
            # A crossing without kerbs on the map ends somewhere on the sidewalk.
            for k, how in [(k, 'kerbs') for k in middle(False)]+[(walked, 'walks')]+[(k, 'walks') for k in middle(True)]:
                if k and .7*max(wide, 3) < k < 2.6*max(wide, usual):
                    return k, how, room
        if wide and w['kind'].startswith('motorway'):
            wide += 1.8
        return (max(wide, 3.4), 'lanes', room) if wide else (usual, None, room)

    def write(self, rec):
        roads, paths, rails, decks = [], [], [], []
        crossings = [w for w in self.all if w['t'].get('footway') == 'crossing' or w['t'].get('cycleway') == 'crossing'
                     or w['kind'] in FOOT and w['t'].get('crossing')]
        self.crossways = Near(crossings, [box(w['p']) for w in crossings])
        streets = [w for w in self.all if w['kind'].replace('_link', '') in WIDTHS and not w['rail'] and w['t'].get('area') != 'yes'
                   and w['kind'] != 'service' and w.get('up', (0, 0))[1] <= FLAT]
        self.streets = Near(streets, [box(w['p']) for w in streets])
        pieces = lambda ways: [q for w in ways for q in zip(w['p'], w['p'][1:]) if math.dist(*q) > .5]
        walks = pieces(w for w in self.all if w['t'].get('footway') == 'sidewalk' and ground(w['t']) and w.get('up', (0, 0))[1] <= FLAT)
        lines = pieces(w for w in self.all if w['kind'].replace('_link', '') in WIDTHS and not w['rail'] and w['t'].get('area') != 'yes' and w.get('up', (0, 0))[1] <= FLAT)
        # Where people walk beside a street, on a sidewalk, a ramp or stairs, and
        # not on a deck above it.
        feet = pieces(w for w in self.all if w['kind'] in ('footway', 'pedestrian', 'steps', 'path') and w not in crossings and w['t'].get('area') != 'yes'
                      and ground(w['t']) and min(w.get('up', ([0], 0))[0]) <= FLAT)
        fences = pieces({'p': self.city.line(e)} for e in self.city.elements if e['type'] == 'way' and e['tags'].get('barrier') in SOLID and ground(e['tags']))
        self.walks, self.lines, self.feet, self.fences = (Near(v, [box(q) for q in v]) for v in (walks, lines, feet, fences))
        self.crossed = set()
        low = [w for w in self.all if not w['rail'] and not w['bridge'] and ground(w['t']) and w.get('up', (0, 0))[1] <= FLAT and w['t'].get('area') != 'yes']
        self.low = Near(low, [box(w['p']) for w in low])
        measured = {}
        alike = lambda w, kind: (w['t'].get('name'), kind, w['t'].get('lanes'), yes(w['t'].get('oneway')))
        for w in self.all:
            t = w['t']
            kind = w['kind'].replace('_link', '')
            if kind in WIDTHS and t.get('area') != 'yes' and not w['rail']:
                w['wide'], w['how'], w['room'] = self.road_width(w)
                if w['how'] in ('kerbs', 'walks') and t.get('name'):
                    measured.setdefault(alike(w, kind), {}).setdefault(w['how'], []).append((w['wide'], length(w['p'])))
        # A roundabout is as wide on every side.
        rings = {}
        for w in self.all:
            if 'room' in w and w['t'].get('junction') in ('roundabout', 'circular'):
                rings.setdefault(w['t'].get('name'), []).append(w)
        for them in rings.values():
            room = sorted(w['room'] for w in them)[(len(them)-1)//2]
            for w in them:
                w['room'] = room
        # A street keeps its width from block to block. Each piece was measured
        # at another crossing, so the pieces that agree share their median.
        middle = {}
        for k, them in measured.items():
            them = sorted(them.get('kerbs') or them['walks'])
            half, run = sum(v for _, v in them)/2, 0
            for v, l in them:
                run += l
                if run >= half:
                    middle[k] = v
                    break
        for w in self.all:
            t = w['t']
            kind = w['kind'].replace('_link', '')
            if not touches(w['p']):
                continue
            up = w.get('up')
            height = dict(up=[brief(v) for v in up[0]], top=brief(up[1])) if up and up[1] > FLAT else {}
            s = surface(t)
            if kind in WIDTHS and not w['rail'] and t.get('area') != 'yes':
                same = middle.get(alike(w, kind))
                if same and not height and (w['how'] in (None, 'lanes') or w['how'] in ('kerbs', 'walks') and abs(w['wide']-same) < max(1.6, .22*same)):
                    w['wide'], w['how'] = same, 'kerbs' if 'kerbs' in measured[alike(w, kind)] else 'walks'
                # Not a new width for every hand's breadth.
                if w['room'] < w['wide']-.8:
                    w['wide'], w['how'] = w['room'], 'walks'
                if yes(t.get('oneway')) and not height:
                    w['wide'] = min(w['wide'], max(3.4, self.apart(w)))
                one = {'yes': 1, '1': 1, 'true': 1, '-1': -1, 'reverse': -1}.get(t.get('oneway'), 0) or \
                    int(t.get('junction') in ('roundabout', 'circular'))
                walk = [t.get('sidewalk:both') or t.get('sidewalk:'+side) or
                        {'both': 'yes', 'left': 'yes' if side == 'left' else 'no', 'right': 'yes' if side == 'right' else 'no',
                         'no': 'no', 'none': 'no', 'separate': 'separate'}.get(t.get('sidewalk')) for side in ('left', 'right')]
                walk = ''.join({'no': 'n', 'separate': 's', None: '-'}.get(v, 'y') for v in walk)
                f = told(kind=kind, link=int(w['kind'].endswith('_link')), surface=s, lanes=number(t.get('lanes')) and brief(number(t['lanes'])),
                         name=t.get('name') or t.get('ref'), en=named(t).get('en'), walk=walk if walk != '--' else None, how=w['how'],
                         lit=int(yes(t.get('lit'))), ring=int(t.get('junction') in ('roundabout', 'circular')),
                         plain=int(t.get('lane_markings') == 'no'), service=int(kind == 'service' and yes(t.get('service'))),
                         # A street for buses is a street. Only the cars stay away.
                         shut=int('no' in (t.get('access'), t.get('vehicle'), t.get('motor_vehicle'), t.get('motorcar')) or bool(self.bars & {*w['p']})))
                if height:
                    decks.append(('road', brief(w['wide']), {**f, **height, **told(oneway=one)}, w['p']))
                else:
                    roads.append((brief(w['wide']), one, int(w['bridge']), f, w['p']))
            elif kind in FOOT and t.get('area') != 'yes':
                if not ground(t) and not height:
                    continue
                word = 'crossing' if w in crossings else 'sidewalk' if t.get('footway') == 'sidewalk' else kind
                if word == 'footway' and t.get('footway') == 'traffic_island':
                    word = 'island'
                width = number(t.get('width')) or number(t.get('est_width')) or 0
                f = told(surface=s, name=t.get('name') if kind == 'pedestrian' else None, count=w.get('count'),
                         mapped=int('step_count' in t), handrail=int(yes(t.get('handrail'))), covered=int(yes(t.get('covered'))),
                         bridge=int(w['bridge']), **height)
                if word == 'crossing':
                    about = dict(t)
                    for q in w['p']:
                        if q in self.nodes:
                            about = {**self.nodes[q], **about}
                            self.crossed.add(q)
                    f.update(self.marked(about))
                if height and kind != 'steps':
                    decks.append(('path', brief(width), f, w['p']))
                else:
                    paths.append((word, brief(width), f, w['p']))
            elif w['rail'] and kind in TRACKS:
                rails.append((kind, told(service=int(yes(t.get('service'))), bridge=int(w['bridge']), bank=w.get('bank'),
                                         gauge=number(t.get('gauge')) and brief(number(t['gauge'])/1000, 3), **height), w['p']))

        def out(items, tolerance, shape):
            for what, p in joined(items):
                p = simple(p, tolerance)
                p = [(round(x, 1)+0., round(z, 1)+0.) for x, z in p]
                p = [q for i, q in enumerate(p) if not i or q != p[i-1]]
                if len(p) > 1:
                    yield shape(json.loads(what), flat(p))
        dump = lambda *v: json.dumps(v, sort_keys=False)
        # What climbs has a foot and a top of its own. It does not go on in its neighbour.
        own = lambda rows, k: [(dump(*r[:k+1], *[i][:r[k].get('up') not in (None, [r[k].get('top')]*2)]), r[-1]) for i, r in enumerate(rows)]
        rec['roads'] = list(out([(dump(*r[:4]) if not r[1] else dump(*r[:4], 'oneway'), r[4]) for r in roads], .12,
                                lambda q, p: [q[0], p, q[1], q[2], q[3]]))
        rec['paths'] = list(out(own(paths, 2), .3, lambda q, p: [q[0], q[1], p]+([q[2]] if q[2] else [])))
        rec['rails'] = list(out(own(rails, 1), .1, lambda q, p: [q[0], p]+([q[1]] if q[1] else [])))
        rec['decks'] = list(out(own(decks, 2), .1, lambda q, p: [q[0], q[1], p, q[2]]))

    @staticmethod
    def marked(t):
        marks = CROSSING.get(t.get('crossing:markings'))
        kind = t.get('crossing')
        if marks is None:
            marks = {'unmarked': 'none', 'zebra': 'zebra', 'marked': 'zebra', 'uncontrolled': 'zebra'}.get(kind) or \
                ('zebra' if t.get('crossing_ref') == 'zebra' else None)
        lights = kind == 'traffic_signals' or yes(t.get('crossing:signals')) or t.get('crossing_ref') in ('pelican', 'puffin', 'toucan')
        return told(marks=marks, signals=int(lights), island=int(yes(t.get('crossing:island'))),
                    scramble=int(yes(t.get('crossing:scramble')) or t.get('crossing_ref') == 'pedestrian_scramble'),
                    zebra=int(t.get('crossing_ref') == 'zebra'))


def t_viaduct(t):
    return t.get('bridge') == 'viaduct'


# --- areas, lines on the ground and things ----------------------------------

GREEN = {('landuse', 'grass'): 'grass', ('landuse', 'meadow'): 'grass', ('landuse', 'village_green'): 'grass',
         ('landuse', 'recreation_ground'): 'grass', ('landuse', 'allotments'): 'grass', ('landuse', 'flowerbed'): 'grass',
         ('landuse', 'cemetery'): 'grass', ('leisure', 'park'): 'grass', ('leisure', 'garden'): 'grass',
         ('leisure', 'golf_course'): 'grass', ('leisure', 'dog_park'): 'grass', ('natural', 'grassland'): 'grass',
         ('natural', 'heath'): 'grass', ('natural', 'scrub'): 'grass', ('natural', 'shrubbery'): 'grass',
         ('natural', 'wood'): 'wood', ('landuse', 'forest'): 'wood', ('natural', 'beach'): 'sand', ('natural', 'sand'): 'sand',
         ('natural', 'shingle'): 'sand', ('natural', 'wetland'): 'wetland', ('landuse', 'farmland'): 'farmland'}
SOLID = {'wall', 'fence', 'hedge', 'retaining_wall', 'city_wall', 'guard_rail', 'jersey_barrier', 'handrail', 'chain', 'rope', 'cable_barrier'}
BARS = {'gate', 'lift_gate', 'swing_gate', 'sliding_gate', 'bollard', 'block', 'jersey_barrier', 'chain', 'yes'}
EDGES = {'wall', 'fence', 'hedge', 'retaining_wall', 'city_wall', 'guard_rail', 'jersey_barrier', 'handrail', 'chain',
         'bollard', 'kerb', 'planter', 'rope', 'cable_barrier', 'block'}
THINGS = {('natural', 'tree'): 'tree', ('highway', 'street_lamp'): 'lamp', ('amenity', 'bench'): 'bench',
          ('amenity', 'lounger'): 'bench', ('amenity', 'waste_basket'): 'bin', ('barrier', 'bollard'): 'bollard',
          ('emergency', 'fire_hydrant'): 'hydrant', ('amenity', 'post_box'): 'postbox',
          ('amenity', 'bicycle_parking'): 'bicycles', ('amenity', 'bicycle_rental'): 'bikeshare',
          ('highway', 'bus_stop'): 'busstop', ('amenity', 'telephone'): 'phone', ('amenity', 'fountain'): 'fountain',
          ('tourism', 'artwork'): 'artwork', ('historic', 'memorial'): 'memorial', ('historic', 'monument'): 'memorial',
          ('historic', 'statue'): 'memorial', ('railway', 'subway_entrance'): 'subway', ('shop', 'kiosk'): 'kiosk',
          ('advertising', 'column'): 'column', ('advertising', 'poster_box'): 'poster', ('advertising', 'screen'): 'poster',
          ('advertising', 'billboard'): 'billboard', ('man_made', 'water_well'): 'well', ('man_made', 'flagpole'): 'flagpole',
          ('tourism', 'information'): 'board', ('historic', 'wayside_shrine'): 'shrine', ('amenity', 'drinking_water'): 'tap',
          ('barrier', 'gate'): 'gate', ('barrier', 'lift_gate'): 'boom', ('barrier', 'block'): 'block',
          ('man_made', 'street_cabinet'): 'cabinet', ('amenity', 'recycling'): 'recycling', ('amenity', 'clock'): 'clock',
          ('leisure', 'picnic_table'): 'table', ('amenity', 'vending_machine'): 'vending',
          ('amenity', 'charging_station'): 'charger', ('emergency', 'life_ring'): 'lifering', ('amenity', 'waste_disposal'): 'skip',
          ('amenity', 'taxi'): 'taxi', ('highway', 'elevator'): 'lift', ('man_made', 'mast'): 'mast', ('man_made', 'planter'): 'planter',
          ('barrier', 'planter'): 'planter', ('amenity', 'parking_meter'): 'meter', ('emergency', 'phone'): 'help',
          ('man_made', 'surveillance'): 'camera', ('amenity', 'shelter'): 'shelter', ('leisure', 'outdoor_seating'): 'seating',
          ('highway', 'traffic_signals'): 'signal', ('highway', 'stop'): 'stop', ('highway', 'give_way'): 'giveway',
          ('historic', 'milestone'): 'block', ('man_made', 'obelisk'): 'memorial', ('man_made', 'ceremonial_gate'): 'torii', ('natural', 'stone'): 'block'}


def thing(t):
    for k in ('natural', 'highway', 'emergency', 'amenity', 'railway', 'advertising', 'man_made', 'tourism', 'historic',
              'shop', 'barrier', 'leisure'):
        if (k, t.get(k)) in THINGS:
            kind = THINGS[k, t[k]]
            if kind == 'artwork' and t.get('artwork_type') in ('mural', 'mosaic', 'graffiti', 'relief', 'painting'):
                return None
            if kind == 'memorial' and t.get('memorial') in ('plaque', 'blue_plaque', 'stolperstein', 'plate'):
                return None
            if kind == 'torii' and t.get('ceremonial_gate') not in (None, 'torii'):
                return None
            if kind == 'board' and t.get('information') in ('office', 'concierge', 'visitor_centre', 'audioguide'):
                return None
            return kind
    return None


def described(kind, t):
    """What can be seen of a thing, by kind."""
    f = {}
    way = bearing(t.get('direction') or t.get('light:direction') or t.get('camera:direction'))
    f['to'] = None if way is None else brief(way)
    if kind == 'tree':
        species = t.get('species') or t.get('taxon') or t.get('genus') or t.get('species:en')
        around = number(t.get('circumference'))
        crown = number(t.get('diameter_crown'))
        f['h'], f['species'] = number(t.get('height')), species and re.split(r" '| var\.|;", species)[0][:40]
        # Some write the girth in centimetres.
        f['girth'] = around and brief(around/100 if around > 12 else around, 2)
        f['crown'] = crown and brief(crown)
        f['leaf'] = {'needleleaved': 'n', 'palm': 'p'}.get(t.get('leaf_type'))
        f['green'] = int(t.get('leaf_cycle') == 'evergreen')
        return {k: v for k, v in f.items() if v not in (None, 0, '')}
    f['h'] = number(t.get('height'))
    f['colour'] = colour(t.get('colour'))
    f['material'] = substance('wall', t.get('material') or t.get('building:material'))
    f['n'] = number(t.get('capacity')) or number(t.get('seats'))
    if kind in ('memorial', 'artwork', 'board', 'busstop', 'subway', 'fountain', 'taxi', 'clock', 'kiosk', 'shelter'):
        f.update(named(t))
    if kind in ('memorial', 'artwork'):
        f['is'] = t.get('memorial') if t.get('memorial') not in (None, 'yes', 'war_memorial') else t.get('artwork_type') or t.get('memorial')
        f['wall'] = int(t.get('support') in ('wall', 'wall_mounted'))
    f['is'] = f.get('is') or {'bench': t.get('backrest') == 'no' and 'plain', 'hydrant': t.get('fire_hydrant:type'),
                              'bicycles': t.get('bicycle_parking'), 'board': t.get('information'), 'bollard': t.get('bollard'),
                              'lamp': t.get('lamp_mount') or t.get('support'), 'recycling': t.get('recycling_type'),
                              'clock': t.get('support'), 'phone': t.get('booth'), 'shrine': t.get('support')}.get(kind) or None
    if kind == 'busstop':
        f['shelter'], f['bench'] = int(yes(t.get('shelter'))), int(yes(t.get('bench')))
    if kind == 'subway':
        f['ref'] = t.get('ref')
    if kind == 'flagpole':
        f['is'] = t.get('flag:name') or t.get('country')
    if kind == 'signal':
        f = {}
    return {k: brief(v, 2) if isinstance(v, float) else v for k, v in f.items() if v not in (None, 0, '', False)}


SHOPS = {'restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'bank', 'pharmacy', 'cinema', 'theatre', 'post_office', 'ice_cream',
         'nightclub', 'karaoke_box', 'bureau_de_change', 'car_rental', 'casino', 'food_court', 'library', 'arts_centre',
         'police', 'clinic', 'dentist', 'doctors', 'veterinary', 'internet_cafe', 'marketplace', 'music_venue', 'studio',
         'events_venue', 'gambling', 'love_hotel', 'biergarten', 'dojo', 'prep_school', 'language_school', 'money_transfer',
         'photo_booth', 'coworking_space', 'conference_centre'}


def trade(t):
    if t.get('shop') not in (None, 'no', 'vacant', 'kiosk'):
        return 'shop' if t['shop'] == 'yes' else t['shop'].split(';')[0]
    if t.get('amenity') in SHOPS:
        return t['amenity']
    if t.get('tourism') in ('hotel', 'hostel', 'museum', 'gallery', 'guest_house', 'aquarium', 'theme_park'):
        return t['tourism']
    if t.get('leisure') in ('fitness_centre', 'amusement_arcade', 'adult_gaming_centre', 'sports_centre', 'bowling_alley', 'escape_game', 'dance'):
        return t['leisure']
    if t.get('craft'):
        return t['craft'].split(';')[0]
    if t.get('office') not in (None, 'no', 'vacant'):
        return 'office'
    return None


def plot(city, rec):
    """Areas, edges, things and shops."""
    green, areas, edges, things, shops = [], [], [], {}, []
    water, sea = [], []
    on = {}
    for w in city.ways.all:
        for i, q in enumerate(w['p']):
            if w['kind'].replace('_link', '') in WIDTHS and not w['rail']:
                on.setdefault(q, []).append((w['p'], i, w['t']))

    # The gates of a metro are points on a way that lies below the street. Often
    # only the way says so. What a way above it reaches as well is not down there.
    below, above = set(), set()
    for e in city.elements:
        t = e.get('tags', {})
        if e['type'] == 'way' and (t.get('highway') or t.get('railway')):
            deep = (number(t.get('layer')) or 0) < 0 or t.get('location') == 'underground' or max(storeys(t), default=0) < 0
            (below if deep else above).update(city.line(e))
    below -= above

    def heading(q, t):
        """Which traffic a light or a sign at this point is meant for."""
        way = t.get('traffic_signals:direction') or t.get('direction')
        for p, i, _ in on.get(q, ()):
            a, b = p[max(0, i-1)], p[min(len(p)-1, i+1)]
            turn = math.atan2(b[0]-a[0], b[1]-a[1])/RAD
            if way in ('forward', 'backward'):
                return round(turn+(180 if way == 'backward' else 0)) % 360
            if len(on[q]) == 1 and way != 'both':
                return round(turn) % 360 if yes(on[q][0][2].get('oneway')) else None
        return None

    for e in city.elements:
        t = e.get('tags', {})
        if not t:
            continue
        built = t.get('building') not in NO or t.get('building:part') not in NO
        if e['type'] == 'node':
            q = city.local(e)
            if max(abs(q[0]), abs(q[1])) > REACH or not outdoors(t):
                kind = trade(t)
                if kind is None or max(abs(q[0]), abs(q[1])) > REACH or t.get('location') == 'underground' or (number(t.get('layer')) or 0) < 0:
                    continue
            where = [brief(q[0]), brief(q[1])]
            kind = trade(t)
            if kind:
                sell(shops, kind, where, t)
                continue
            # The stairs of a station come up where their way ends.
            if q in below and t.get('railway') != 'subway_entrance':
                continue
            if t.get('entrance') not in (None, 'no', 'emergency', 'exit') and ground(t):
                things.setdefault('entrance', []).append(where+([{'is': t['entrance']}] if t['entrance'] != 'yes' else []))
            if t.get('highway') == 'crossing' and q not in city.ways.crossed and q in on:
                f = city.ways.marked(t)
                if f.get('marks') != 'none' or f.get('signals'):
                    things.setdefault('crossing', []).append(where+([f] if f else []))
            if t.get('tactile_paving') == 'yes' and (t.get('barrier') == 'kerb' or t.get('kerb')) and ground(t):
                things.setdefault('tactile', []).append(where)
                continue
            kind = thing(t)
            if not kind or not ground(t) and kind not in ('subway',):
                continue
            f = described(kind, t)
            if kind in ('signal', 'stop', 'giveway'):
                way = heading(q, t)
                f = {} if way is None else {'to': way}
            things.setdefault(kind, []).append(where+([f] if f else []))
            continue
        line = city.line(e) if e['type'] == 'way' else []
        rings = city.rings(e)
        kind = trade(t)
        if kind and rings and (built or not t.get('highway')):
            c = centre([rings[0][0], *rings[0][1]])
            if max(abs(c[0]), abs(c[1])) <= REACH and outdoors({**t, 'indoor': None}):
                sell(shops, kind, [brief(c[0]), brief(c[1])], t, built)
        if not outdoors(t):
            continue
        # Water first: nothing else may cover it.
        if t.get('natural') == 'coastline':
            sea.append(line)
        wet = t.get('natural') == 'water' or t.get('waterway') in ('riverbank', 'dock') or t.get('leisure') == 'swimming_pool' \
            or t.get('landuse') == 'reservoir'
        if wet and t.get('amenity') != 'fountain':
            if not t.get('intermittent') == 'yes' and ground(t):
                name = 'swimming_pool' if t.get('leisure') == 'swimming_pool' else t.get('water') or 'lake'
                water += [(name, r) for r in rings]
            continue
        if t.get('waterway') in ('river', 'stream', 'canal') and rec['water_lines']:
            wide = number(t.get('width')) or {'river': 9, 'canal': 6, 'stream': 1.6}[t['waterway']]
            water.append((t['waterway'], line, wide))
        if built:
            continue
        for k, v in GREEN.items():
            if t.get(k[0]) == k[1] and ground(t):
                for outer, holes in rings:
                    if touches(outer):
                        ring = seam(tidy(outer, .15), [tidy(h, .15) for h in holes])
                        if len(ring) > 2:
                            green.append([v, flat(ring), k[1]])
                break
        # A railway yard can go on for miles beyond the last house that is drawn.
        cut = lambda rings: [p for p in (skyline.rounded(p, FAR) for p in rings) if len(p) > 2]
        rings = [(p, cut(holes)) for outer, holes in rings for p in cut([outer])]
        floor = None
        if t.get('area') == 'yes' and (t.get('highway') in FOOT or t.get('highway') in WIDTHS):
            floor = t['highway'] if t['highway'] in FOOT else 'road'
        elif t.get('area:highway') and t['area:highway'] not in ('no', 'crossing', 'cycleway'):
            floor = {'traffic_island': 'island', 'footway': 'footway', 'pedestrian': 'pedestrian', 'steps': 'steps'}.get(t['area:highway'], 'road')
        elif t.get('traffic_calming') == 'island' and rings:
            floor = 'island'
        elif t.get('place') == 'square' and not t.get('highway'):
            floor = 'square'
        elif t.get('man_made') in ('pier', 'courtyard', 'bridge', 'breakwater', 'quay'):
            floor = t['man_made']
        elif t.get('railway') == 'platform' or t.get('public_transport') == 'platform' and t.get('highway') != 'bus_stop':
            floor = 'platform'
        elif t.get('amenity') == 'parking' and t.get('parking') in (None, 'surface', 'street_side', 'lane'):
            floor = 'parking'
        elif t.get('leisure') in ('pitch', 'playground', 'track', 'outdoor_seating'):
            floor = t['leisure']
        elif t.get('landuse') in ('construction', 'brownfield', 'railway'):
            floor = t['landuse']
        layer = number(t.get('layer')) or 0
        if floor and (ground(t) or layer > 0 or floor in ('bridge', 'platform')):
            f = told(surface=surface(t), name=t.get('name'), en=named(t).get('en'), layer=layer and brief(layer),
                     colour=colour(t.get('colour') or t.get('surface:colour')), covered=int(yes(t.get('covered'))),
                     high=int(not ground(t)))
            for outer, holes in rings:
                if touches(outer) and area(outer) > 1.2:
                    ring = seam(tidy(outer, .12), [tidy(h, .12) for h in holes])
                    if len(ring) > 2:
                        areas.append([floor, flat(ring)]+([f] if f else []))
            if not rings and len(line) > 1 and floor in ('platform', 'pier') and touches(line):
                edges.append([floor, 0, flat([(round(x, 1), round(z, 1)) for x, z in simple(line, .1)]), f])
        fence = t.get('barrier') if t.get('barrier') in EDGES else 'tree_row' if t.get('natural') == 'tree_row' else None
        if fence and len(line) > 1 and touches(line) and ground(t) and not (layer > 0 and city.ways.carried(line)):
            high = number(t.get('height')) or 0
            f = told(is_=t.get('fence_type') or t.get('wall') if t.get('wall') not in ('no', 'yes') else None,
                     material=substance('wall', t.get('material')), colour=colour(t.get('colour')),
                     species=t.get('species') or t.get('genus'), down=int(t.get('kerb') in ('lowered', 'flush')))
            if 'is_' in f:
                f['is'] = f.pop('is_')
            for p in city.ways.passed(line) if fence in SOLID else [line]:
                p = [(round(x, 1)+0., round(z, 1)+0.) for x, z in simple(p, .08)]
                if len({*p}) > 1:
                    edges.append([fence, brief(high, 2), flat(p)]+([f] if f else []))
        kind = thing(t)
        if kind and ground(t) and kind not in ('bollard', 'planter') and len(line) > 1 | len(rings):
            shape = rings[0][0] if rings else line
            f = described(kind, t)
            x, z, X, Z, turn = span(shape)
            if max(abs(x), abs(z)) <= REACH:
                # A line has no width. Which way a thing looks is another matter.
                f.update({k: brief(v) for k, v in (('w', X), ('l', Z)) if v >= .05}, along=round(turn) % 180)
                if kind == 'fountain' and rings:
                    f['ring'] = flat(tidy(shape, .1))
                things.setdefault(kind, []).append([brief(x), brief(z), f])
    rec['green'], rec['areas'], rec['edges'] = green, areas, edges
    rec['things'] = {k: things[k] for k in sorted(things)}
    rec['shops'] = shops
    return water, sea


def sell(shops, kind, where, t, whole=False):
    f = {}
    name = named(t)
    if 'en' in name:
        f['en'] = name['en']
    if not ground(t):
        f['level'] = str(t['level'])[:9]
    if whole:
        f['whole'] = 1
    if yes(t.get('outdoor_seating')):
        f['outside'] = 1
    if t.get('cuisine'):
        f['cuisine'] = t['cuisine'].split(';')[0]
    if t.get('opening_hours'):
        f['hours'] = t['opening_hours']
    shops.append([kind, *where, name.get('name', '')]+([f] if f else []))


def span(p):
    """Centre, size across and along, and the bearing of the longest side."""
    best = max(zip(p, p[1:]+p[:1]), key=lambda e: math.dist(*e))
    a = math.atan2(best[1][0]-best[0][0], best[1][1]-best[0][1])
    s, c = math.sin(a), math.cos(a)
    u, v = [x*c-z*s for x, z in p], [x*s+z*c for x, z in p]
    m, n = (min(u)+max(u))/2, (min(v)+max(v))/2
    return m*c+n*s, n*c-m*s, max(u)-min(u), max(v)-min(v), a/RAD


def shore(lines, r):
    """The sea as rings. A coastline has the water on its right."""
    chains = [list(p) for p in lines if len(p) > 1]
    i = 0
    while i < len(chains):
        for j in range(len(chains)):
            if i != j and chains[i][-1] == chains[j][0]:
                chains[i] += chains[j][1:]
                chains.pop(j)
                i = -1
                break
        i += 1
    islands = [p[:-1] for p in chains if p[0] == p[-1]]
    pieces = [q for p in chains if p[0] != p[-1] for q in clip_line(p, r) if len(q) > 1]

    def around(p):
        """Walk along the frame, clockwise from its south-west corner."""
        x, z = p
        if abs(x+r) < 1e-6:
            return z+r
        if abs(z-r) < 1e-6:
            return 2*r+x+r
        if abs(x-r) < 1e-6:
            return 4*r+r-z
        return 6*r+r-x
    on = [q for q in pieces if all(max(abs(abs(e[0])-r), 0) < 1e-6 or abs(abs(e[1])-r) < 1e-6 for e in (q[0], q[-1]))]
    out, rest = [], list(on)
    while rest:
        ring = rest.pop(0)
        first = ring[0]
        while True:
            # The water is on the right, so the frame is followed clockwise.
            at = around(ring[-1])
            nexts = [(((around(q[0])-at) % (8*r)) or 8*r, k) for k, q in enumerate(rest)]
            home = ((around(first)-at) % (8*r)) or 8*r
            step, k = min(nexts, default=(9e9, -1))
            to = min(step, home)
            corners = sorted((((c-at) % (8*r)), p) for c, p in ((0, (-r, -r)), (2*r, (-r, r)), (4*r, (r, r)), (6*r, (r, -r))))
            ring = ring+[p for c, p in corners if 1e-6 < c < to-1e-6]
            if step < home:
                ring = ring+rest.pop(k)
            else:
                break
        if len(ring) > 2 and abs(area(ring)) > 4:
            out.append((ring if area(ring) > 0 else ring[::-1], []))
    for p in islands:
        for o in out:
            if inside(*centre([p]), o[0]):
                o[1].append(p if area(p) < 0 else p[::-1])
    return out


def ribbon(line, wide):
    """A line with a width, as a ring."""
    left, right = [], []
    for i, q in enumerate(line):
        a, b = line[max(0, i-1)], line[min(len(line)-1, i+1)]
        d = math.dist(a, b) or 1
        n = -(b[1]-a[1])/d*wide/2, (b[0]-a[0])/d*wide/2
        left.append((q[0]+n[0], q[1]+n[1]))
        right.append((q[0]-n[0], q[1]-n[1]))
    p = left+right[::-1]
    return p if area(p) > 0 else p[::-1]


def waters(city, found, sea, reach, r):
    """Everything wet within r, with less detail the farther it is."""
    rings = [(k, *shape[0]) for k, *shape in found if len(shape) == 1]
    lakes = Near(rings, [box(q[1]) for q in rings])
    for k, *shape in found:
        if len(shape) == 2:
            line, wide = shape
            m = line[len(line)//2]
            if len(line) > 1 and not any(inside(*m, q[1]) for q in lakes.at((*m, *m))):
                rings.append((k, ribbon(line, wide), []))
    if sea:
        rings += [('ocean', *s) for s in shore(sea, r)]
    out = []
    for kind, outer, holes in rings:
        if not touches(outer, reach):
            continue
        p = clip(outer, -r, -r, r, r)
        if len(p) < 3:
            continue
        d = max(0, min(math.hypot(*q) for q in p)-300)
        ring, inner = plainer(p, [h for h in holes if touches(h, r) and -area(h) > 4+.05*d],
                              lambda q, share: tidy(fade(q) if share == 1 else q, .1+share*min(2.9, .0012*d)))
        if len(ring) > 2 and area(ring) >= 3:
            out.append([kind, flat(seam(ring, inner))])
    return out


def fade(p):
    """Drop detail with distance: a metre at a kilometre."""
    out = [p[0]]
    for q in p[1:]:
        d = math.hypot(*q)
        if d < 420 or math.dist(q, out[-1]) > .012*(d-400)**.93:
            out.append(q)
    return out if len(out) > 2 else p


def beyond(city, rec):
    """The far city in half metres and degrees, as one list of numbers each.

    boxes   x, z, half along, half across, yaw, height   0: height not mapped
    raised  the same, the height at which it begins and its colour or -1: what
            does not stand on the street or stands in the water, and round
            towers (yaw 90)
    green   [ring]        roads  [width, line]

    Places are steps from the one before, as in every line of the file.
    """
    def floor(told):
        # 5 m is what the tiles write where nobody has mapped a height.
        h = told.get('render_height') or 0
        return 0 if abs(h-5) < .01 else h
    def halves(p):
        p = [(round(2*x)/2, round(2*z)/2) for x, z in p]
        return [b for a, b in zip(p[-1:]+p, p) if a != b]
    def less(least, most, slope, written=list):
        # The shape is checked as it is written.
        return lambda p, holes, d: plainer(p, holes, lambda q, share: written(tidy(fade(q) if share == 1 else q, .1+share*min(most, least+slope*d))))
    wet = skyline.fields_of(city.tiles.water, 460, FAR+100, lambda d: 60+1.5*d, less(.2, 8.9, .0045))
    rec['water'] += [[kind if kind in ('river', 'canal', 'ocean', 'lake') else 'water', flat(seam(p, holes))] for kind, p, holes in wet]
    # Where only the floors of a house are mapped, a floor has up to 5 m.
    own = [(list(zip(p[::2], p[1::2])), h or 5*f.get('floors', 0)) for h, p, base, _, _, f in rec['buildings'] if base < 2.5]
    near, solids, special = skyline.surroundings(city.tiles, REACH, FAR, 4600, floor, rec['water'], own)
    green = skyline.fields_of(city.tiles.green, 460, FAR, lambda d: 1500+3*d, less(.5, 13.9, .007, halves))
    half = lambda v: round(2*v)
    boxes, raised, at = [], [], {}
    odd = set(map(id, special))
    for q in sorted(solids+special, key=lambda q: (place([[q[0][0], q[0][1]]]), q[0], q[5])):
        (x, z), w, l, c, s, h, ground, base, ink = q
        if c is None:
            yaw = 90
        else:
            yaw = round(math.degrees(math.atan2(-s, c))) % 180
            if yaw >= 90:
                yaw, w, l = yaw-90, l, w
        out = raised if id(q) in odd else boxes
        X, Z = at.get(id(out), (0, 0))
        at[id(out)] = half(x), half(z)
        out += [half(x)-X, half(z)-Z, max(1, half(w)), max(1, half(l)), yaw, half(h)]
        if out is raised:
            told = colour(ink)
            out += [half(base), -1 if told is None else told]
    lines = []
    for w, p in skyline.streets(city.tiles, 460, FAR, 1100):
        q = simple(p, 1+.0016*math.hypot(*p[0]))
        if length(q) > 40:
            lines.append([w, [half(v) for p in q for v in p]])
    city.note('far buildings', len(near))
    walk = lambda p: [v-(p[i-2] if i > 1 else 0) for i, v in enumerate(p)]
    return dict(unit=.5, boxes=boxes, raised=raised, green=[walk([half(v) for q in seam(p, holes) for v in q]) for _, p, holes in green],
                roads=[[w, walk(p)] for w, p in lines])


def record(key, lat, lon, files):
    city = City(key, lat, lon, files)
    rec = dict(version=2, unit=.1, lat=lat, lon=lon, map=city.stamp)
    city.ways = Ways(city)
    city.ways.write(rec)
    rec['buildings'], rec['wholes'] = buildings(city)
    rec['water_lines'] = True
    found, sea = plot(city, rec)
    del rec['water_lines']
    rec['water'] = waters(city, found, sea, REACH, 460 if city.tiles.water else 900)
    rec['far'] = beyond(city, rec) if city.tiles.buildings else None
    # Neighbours share corners. Side by side they pack better.
    for k in ('buildings', 'paths', 'edges', 'areas'):
        rec[k].sort(key=place)
    order = 'version unit lat lon map roads buildings wholes water green paths areas edges rails decks things shops far'.split()
    return {k: rec[k] for k in order if rec[k] is not None}, city


def place(row):
    """The address of a row on a curve that keeps neighbours together."""
    p = next(v for v in row if isinstance(v, list))
    x, z = int(max(0, sum(p[::2])/len(p)*2/4+1024)), int(max(0, sum(p[1::2])/len(p)*2/4+1024))
    return sum((x >> i & 1) << 2*i | (z >> i & 1) << 2*i+1 for i in range(12))


LINES = {'roads', 'buildings', 'water', 'green', 'paths', 'areas', 'edges', 'rails', 'decks'}


def steps(p):
    """The first point, then the way to every next one, in decimetres."""
    out, at = [], [0, 0]
    for i, v in enumerate(p):
        out.append(brief(v*10-at[i % 2]))
        at[i % 2] = v*10
    return out


def write(rec, path):
    """One row per line, so that a change of the map can be read in a diff."""
    walk = lambda row: [steps(v) if isinstance(v, list) else v for v in row]
    rec = {k: [walk(row) for row in v] if k in LINES else v for k, v in rec.items()}
    dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    out = []
    for k, v in rec.items():
        if isinstance(v, list) and v:
            v = '[\n'+',\n'.join(map(dump, v))+'\n]'
        elif isinstance(v, dict):
            v = '{\n'+',\n'.join(dump(q)+':'+dump(w) for q, w in v.items())+'\n}'
        else:
            v = dump(v)
        out.append(dump(k)+':'+v)
    text = '{'+',\n'.join(out)+'}\n'
    path.write_text(text, encoding='utf-8')
    return text.encode()


def main(args):
    if len(args) < 2:
        raise SystemExit(__doc__)
    key, args, target = args[0], args[1:], root/'dist/locations'
    if '--out' in args:
        i = args.index('--out')
        target = Path(args[i+1])
        args = args[:i]+args[i+2:]
    m = re.fullmatch(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)', args[0])
    if m:
        lat, lon, args = float(m[1]), float(m[2]), args[1:]
    else:
        m = re.search(r"\['[^']*','"+re.escape(key)+r"',(-?[\d.]+),(-?[\d.]+)", (root/'dist/cities.js').read_text())
        if not m:
            raise SystemExit('Give the latitude and longitude of '+key)
        lat, lon = float(m[1]), float(m[2])
    rec, city = record(key, lat, lon, args)
    data = write(rec, target/(key+'.json'))
    print(key, len(data), 'bytes,', len(gzip.compress(data, 9, mtime=0)), 'gzipped,',
          ', '.join(f'{len(v)} {k}' for k, v in rec.items() if isinstance(v, list)),
          ', '.join(f'{len(v)} {k}' for k, v in rec['things'].items()))
    if 'far' in rec:
        far = rec['far']
        print(key, 'beyond:', len(far['boxes'])//6, 'boxes,', len(far['raised'])//8, 'raised,', len(far['green']), 'parks,', len(far['roads']), 'roads,',
              len(json.dumps(far, separators=(',', ':'))), 'bytes,', sum(len(w[1])//2 for w in rec['water']), 'corners of water')
    if '-v' in sys.argv:
        print(json.dumps(city.count, indent=1, ensure_ascii=False))


if __name__ == '__main__':
    main([a for a in sys.argv[1:] if a != '-v'])
