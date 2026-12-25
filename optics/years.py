"""When the houses of a built-in city were built, put into its record.

  python3 -I -B optics/years.py fetch paris RAW    asks the open registers
  python3 -I -B optics/years.py join paris RAW     writes dist/locations/paris.json
  python3 -I -B optics/years.py witness paris RAW  rows for tests/building-years.mjs

Only the small box around the square is asked for, and only years and outlines:
no owner, no address. The rows of the map stay as they are, byte by byte. The key
`years` at the end of the file is new. Whoever runs optics/atlas.py again runs
this again. The same input gives the same bytes.

  sources   [name, word, licence, address]  who says so, and what known() in
            dist/facts.js calls it: 'records' for a register of the city, 'told'
            for what was published about a building
  rows      one for each building. For one mapped in parts it holds for all of them
            [building, year, source]            that very year
            [building, year, source, from, to]  sometime in this span, both ends
            included. `year` is the likely one, for whoever needs a single number
  both      houses of which the map and a register have an exact year, and
  apart     how many of these differ by more than two years

A year of the map stays if it is exact. A register often has a round number where
nobody knew: such a year is a span.
"""
from pathlib import Path
import json
import math
import random
import re
import sys
import time
import urllib.parse
import urllib.request

root = Path(__file__).resolve().parent.parent
AGENT = {'User-Agent': 'Mozilla/5.0 (compatible; open-data-script)'}
REACH = 640
APUR = 'https://carto2.apur.org/apur/rest/services/OPENDATA/EMPRISE_BATIE_PARIS/MapServer/0/query'
SOURCES = {
    'apur': ['Apur, buildings of Paris, after the tax register (DGFiP)', 'records', 'ODbL', 'https://opendata.apur.org'],
    'nyc': ['City of New York, Building Footprints', 'records', 'NYC Admin. Code 23-502 d, no restrictions', 'https://data.cityofnewyork.us/d/5zhs-2jue'],
    'energy': ['City of Seattle, Building Energy Benchmarking', 'records', 'public domain', 'https://data.seattle.gov/d/teqw-tu6e'],
    'colouring': ['Colouring Britain contributors', 'told', 'ODbL', 'https://colouringbritain.org'],
    'wikidata': ['Wikidata', 'told', 'CC0', 'https://www.wikidata.org'],
}
FROM = {'paris': ['apur', 'wikidata'], 'nyc': ['nyc', 'wikidata'], 'seattle': ['energy', 'wikidata'],
        'london': ['colouring', 'wikidata'], 'tokyo': ['wikidata'], 'venice': ['wikidata']}
# Periods of the Apur register.
PERIODS = {'1': (1700, 1800), '2': (1801, 1850), '3': (1851, 1914), '5': (1915, 1939), '6': (1940, 1967), '7': (1968, 1975),
           '8': (1976, 1981), '9': (1982, 1989), '10': (1990, 1999), '11': (2000, 2007), '12': (2008, 2026)}


def ask(url, data=None, tries=4, **query):
    if query:
        url += '?'+urllib.parse.urlencode(query)
    for n in range(tries):
        try:
            body = urllib.parse.urlencode(data).encode() if data else None
            with urllib.request.urlopen(urllib.request.Request(url, body, {**AGENT, 'Accept': 'application/json'}), timeout=90) as r:
                return json.load(r)
        except Exception:
            if n == tries-1:
                raise
            time.sleep(4*(n+1))


# --- the map ---------------------------------------------------------------

class Map:
    """The houses of a record in metres, as unpack() in dist/facts.js has them."""

    def __init__(self, city):
        self.path = root/f'dist/locations/{city}.json'
        self.text = self.path.read_text()
        g = self.g = json.loads(self.text)
        self.lat, self.lon = g['lat'], g['lon']
        self.scale = 40075016.69*math.cos(math.radians(self.lat))/2**14
        self.origin = self.project(self.lat, self.lon)
        self.houses = []
        for i, b in enumerate(g['buildings']):
            x = z = 0
            ring = []
            for k in range(0, len(b[1]), 2):
                x += b[1][k]
                z += b[1][k+1]
                ring.append((x*g['unit'], z*g['unit']))
            facts = {**(g['wholes'][b[5]['of']-1] if b[5].get('of') else {}), **b[5]}
            self.houses.append({'i': i, 'ring': ring, 'spots': spots(ring), 'f': facts, 'area': abs(area(ring))})

    @staticmethod
    def project(lat, lon):
        return (lon+180)/360*2**14, (1-math.asinh(math.tan(math.radians(lat)))/math.pi)*2**13

    def local(self, lon, lat):
        x, y = self.project(lat, lon)
        return (x-self.origin[0])*self.scale, (self.origin[1]-y)*self.scale

    def globe(self, x, z):
        px, py = self.origin[0]+x/self.scale, self.origin[1]-z/self.scale
        return px/2**14*360-180, math.degrees(math.atan(math.sinh(math.pi*(1-py/2**13))))

    def box(self):
        """west, south, east, north"""
        return (*self.globe(-REACH, -REACH), *self.globe(REACH, REACH))


def area(r):
    return sum(r[k-1][0]*r[k][1]-r[k][0]*r[k-1][1] for k in range(len(r)))/2


def inside(x, z, rings):
    yes = False
    for r in rings:
        for k in range(len(r)):
            (a, b), (c, d) = r[k], r[k-1]
            if (b > z) != (d > z) and x < (c-a)*(z-b)/(d-b)+a:
                yes = not yes
    return yes


def spots(ring, n=9):
    """Places inside a house, spread evenly. A place next to a wall says little."""
    xs, zs = [p[0] for p in ring], [p[1] for p in ring]
    x, z, w, d = min(xs), min(zs), max(xs)-min(xs), max(zs)-min(zs)
    for m in (n, 3*n):
        out = [(x+(i+.5)*w/m, z+(j+.5)*d/m) for i in range(m) for j in range(m)]
        out = [p for p in out if inside(*p, [ring])]
        if out:
            return out
    return [(sum(xs)/len(xs), sum(zs)/len(zs))]


def middle(ring):
    """The place inside that is furthest from any wall."""
    def off(p):
        best = 1e9
        for k in range(len(ring)):
            (a, b), (c, d) = ring[k], ring[k-1]
            u = max(0, min(1, ((p[0]-a)*(c-a)+(p[1]-b)*(d-b))/((c-a)**2+(d-b)**2 or 1)))
            best = min(best, math.hypot(p[0]-a-u*(c-a), p[1]-b-u*(d-b)))
        return best
    return max(spots(ring), key=off)


# --- what is asked for -----------------------------------------------------

def arcgis(url, box, fields):
    out, at = [], 0
    while True:
        d = ask(url, f='json', where='1=1', geometry=','.join(f'{v:.6f}' for v in box), geometryType='esriGeometryEnvelope', inSR=4326,
                outSR=4326, outFields=fields, returnGeometry='true', geometryPrecision=7, resultOffset=at, resultRecordCount=1000)
        for q in d['features']:
            if q.get('geometry', {}).get('rings'):
                out.append({**q['attributes'], 'rings': q['geometry']['rings']})
        at += 1000
        if not d.get('exceededTransferLimit'):
            return out


def socrata(host, name, where, select):
    return ask(f'https://{host}/resource/{name}.json', **{'$where': where, '$select': select, '$limit': 20000})


def wikidata(box):
    """Buildings with a year, how exact it is, and when they were pulled down."""
    w, s, e, n = box
    rows = ask('https://query.wikidata.org/sparql', data={'format': 'json', 'query': f'''
SELECT ?item ?itemLabel ?at ?year ?exact ?gone ?kind (GROUP_CONCAT(DISTINCT ?name; separator="|") AS ?names) WHERE {{
 SERVICE wikibase:box {{ ?item wdt:P625 ?at . bd:serviceParam wikibase:cornerWest "Point({w} {s})"^^geo:wktLiteral ; wikibase:cornerEast "Point({e} {n})"^^geo:wktLiteral . }}
 ?item p:P571/psv:P571 [ wikibase:timeValue ?year ; wikibase:timePrecision ?exact ] .
 ?item wdt:P31 ?kind . FILTER EXISTS {{ ?kind wdt:P279* wd:Q811979 }}
 OPTIONAL {{ ?item wdt:P576 ?gone }}
 OPTIONAL {{ ?item rdfs:label|skos:altLabel ?name FILTER(LANG(?name) IN ("en","fr","ja","it","de")) }}
 SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,fr,ja,it". }}
}} GROUP BY ?item ?itemLabel ?at ?year ?exact ?gone ?kind'''})
    out = {}
    for q in rows['results']['bindings']:
        v = {k: q[k]['value'] for k in q}
        lon, lat = map(float, re.findall(r'-?[\d.]+', v['at']))
        row = out.setdefault((v['item'], v['year']), {'item': v['item'].split('/')[-1], 'lon': lon, 'lat': lat, 'year': int(v['year'][:5].rstrip('-')),
                             'exact': int(v['exact']), 'gone': v.get('gone', '')[:4] or None, 'names': sorted(set(v['names'].split('|')+[v['itemLabel']])), 'kinds': []})
        row['kinds'].append(v['kind'].split('/')[-1])
    return [out[k] for k in sorted(out)]


def colouring(m):
    """One question for each house: what stands at a place inside it."""
    known, out = [], []
    for q in m.houses:
        if q['area'] < 25:
            continue
        x, z = middle(q['ring'])
        lon, lat = m.globe(x, z)
        for d in ask('https://colouringbritain.org/api/buildings/locate', lat=f'{lat:.6f}', lng=f'{lon:.6f}'):
            out.append({'i': q['i'], 'id': d['building_id'], **{k: d[f'date_{k}'] for k in ('year', 'lower', 'upper', 'source', 'source_detail')}})
        time.sleep(.1)
    return out


def fetch(city, raw):
    m = Map(city)
    box = m.box()
    w, s, e, n = box

    def keep(name, make):
        path = raw/f'{city}-{name}.json'
        if not path.exists():
            rows = make()
            path.write_text(json.dumps(rows, ensure_ascii=False))
            print(city, name, len(rows), 'rows', path.stat().st_size, 'bytes', flush=True)
    keep('wikidata', lambda: wikidata(box))
    if city == 'paris':
        keep('apur', lambda: arcgis(APUR, box, 'an_const,c_perconst'))
    if city == 'nyc':
        keep('nyc', lambda: socrata('data.cityofnewyork.us', '5zhs-2jue', f'within_box(the_geom,{n},{w},{s},{e})', 'the_geom,construction_year,feature_code'))
        keep('pluto', lambda: socrata('data.cityofnewyork.us', '64uk-42ks', f'latitude>{s} AND latitude<{n} AND longitude>{w} AND longitude<{e}', 'latitude,longitude,yearbuilt,numbldgs'))
    if city == 'seattle':
        keep('energy', lambda: socrata('data.seattle.gov', 'teqw-tu6e', f"latitude>{s} AND latitude<{n} AND longitude>{w} AND longitude<{e}", 'osebuildingid,datayear,buildingname,latitude,longitude,yearbuilt,numberofbuildings,demolished'))
    if city == 'london':
        keep('colouring', lambda: colouring(m))
    # The words of the map itself, to tell 1890 from "1890s".
    keep('words', lambda: [q['tags'] for q in ask('https://overpass.private.coffee/api/interpreter', data={'data':
         f'[out:json][timeout:60];nwr["start_date"][~"^building(:part)?$"~"."]({s},{w},{n},{e});out tags;'})['elements']])


# --- what it means ---------------------------------------------------------

def rounded(year, last, fives=True):
    """The span behind a round number, or None if the year is meant."""
    if year <= last and year % 10 == 0:
        return year-5, year+4
    if fives and year <= last and year % 5 == 0:
        return year-2, year+2
    return None


def reading(name, q):
    """(year, span or None) of a row of a register, or None."""
    if name == 'apur':
        # Apur leaves out the year of the tax register where it contradicts the
        # period of its own survey. Do not fetch it from elsewhere.
        year, period = q['an_const'], PERIODS.get(str(q['c_perconst']))
        if year and 1000 < year < 2027:
                # 181 houses around this square are said to be of 1900, 5 of 1904.
            span = rounded(year, 1970)
            if period and not period[0] <= year <= period[1]:
                span = span or (year-5, year+5)
            return year, span
        return (None, period) if period else None
    if name == 'nyc':
        year = int(q.get('construction_year') or 0)
        if q.get('feature_code') not in ('2100', '1003', '1004', '1005', '1006') or not 1600 < year < 2027:
            return None
        # PLUTO Data Dictionary: right for the decade, round ones between 1910 and
        # 1985, and 1899 to 1901 stands for anything old.
        return year, (1885, 1904) if 1899 <= year <= 1901 else rounded(year, 1985)
    if name == 'energy':
        year = int(q.get('yearbuilt') or 0)
        return (year, rounded(year, 1920, False)) if year > 1800 and not q.get('demolished') else None
    if name == 'colouring':
        year, low, high = q['year'], q['lower'], q['upper']
        if not year or not 900 < year < 2027:
            return None
        low, high = low if low and 900 < low <= year else None, high if high and year <= high < 2027 else None
        if low or high:
            low, high = low or 2*year-high, high or 2*year-low
            return year, (low, high) if high > low else None
        # Without a source it is what somebody thought.
        return year, None if q['source'] else (year-10, year+10)
    raise KeyError(name)


# What a name of Wikidata can stand for besides a house: what was founded, and moved
# in. The first year of a church is seldom that of its walls.
FOUNDED = {'Q55488', 'Q55485', 'Q22808403', 'Q1793804', 'Q928830', 'Q494829', 'Q856584', 'Q6810083', 'Q2087181', 'Q20860083', 'Q861951', 'Q875016',
           'Q11488964', 'Q845945', 'Q514480', 'Q16917', 'Q644264', 'Q64578911', 'Q22746', 'Q1195245', 'Q4586781', 'Q56242250', 'Q334383', 'Q24699794', 'Q207694', 'Q746369'}
CHURCH = {'Q16970', 'Q1088552', 'Q5116872', 'Q56242063', 'Q56242045'}


def named(m, rows):
    """{house: (year, span)} of the buildings that Wikidata knows by the same name."""
    out, by = {}, {}
    for q in rows:
        if q['gone'] or q['exact'] < 7 or FOUNDED & set(q['kinds']) or CHURCH & set(q['kinds']) and q['year'] < 1400:
            continue
        by.setdefault(q['item'], []).append(q)
    for item in sorted(by):
        list_ = by[item]
        spans = []
        for q in list_:
            y, e = q['year'], q['exact']
            spans.append((y, y) if e >= 9 else (y//10*10, y//10*10+9) if e == 8 else ((y-1)//100*100+1, (y-1)//100*100+100))
        # Begun and finished is a span. Two years far apart are two buildings.
        low, high = min(s[0] for s in spans), max(s[1] for s in spans)
        if len(list_) > 1 and high-low > 20:
            continue
        x, z = m.local(list_[0]['lon'], list_[0]['lat'])
        for h in m.houses:
            near = min(math.hypot(x-a, z-b) for a, b in h['ring'])
            if near < 90 and {h['f'].get('name'), h['f'].get('en')} & set(list_[0]['names']):
                out.setdefault(h['i'], ((low+high)//2, (low, high) if high > low else None))
    return out


def rings_of(m, q):
    if 'the_geom' in q:
        return [[m.local(*p) for p in r] for part in q['the_geom']['coordinates'] for r in part]
    return [[m.local(*p) for p in r] for r in q['rings']]


def latest(rows):
    """One row for each year of reporting; the last one knows most."""
    return {q['osebuildingid']: q for q in sorted(rows, key=lambda q: q['datayear'])}.values()


def meet(m, name, rows):
    """{house: (year, span)}: the outline of the register that covers most of it, if
    that is half. All outlines count, also those without a year."""
    boxed = []
    for q in rows:
        rings = rings_of(m, q)
        xs, zs = [p[0] for r in rings for p in r], [p[1] for r in rings for p in r]
        boxed.append((min(xs), min(zs), max(xs), max(zs), rings, q))
    out = {}
    for h in m.houses:
        share = {}
        xs, zs = [p[0] for p in h['spots']], [p[1] for p in h['spots']]
        a, b, c, d = min(xs), min(zs), max(xs), max(zs)
        for k, (x, z, X, Z, rings, q) in enumerate(boxed):
            if x <= c and X >= a and z <= d and Z >= b:
                n = sum(inside(*p, rings) for p in h['spots'])
                if n:
                    share[k] = n/len(h['spots'])
        if not share:
            continue
        # A register can draw one house in several pieces of the same year.
        years = {}
        for k, n in share.items():
            years[r] = years.get(r := reading(name, boxed[k][5]), 0)+n
        best = max(years, key=lambda r: (years[r], r is not None and r[0] or 0))
        if best and years[best] >= .5:
            out[h['i']] = best
    return out


def points(m, name, rows):
    out = {}
    for q in rows:
        x, z = m.local(float(q['longitude']), float(q['latitude']))
        r = reading(name, q)
        if r:
            for h in m.houses:
                if inside(x, z, [h['ring']]):
                    out[h['i']] = r
    return out


def exact_word(text):
    return re.fullmatch(r'\d{4}(-\d\d(-\d\d)?)?', text.strip()) is not None


def found(city, raw):
    """What every source says of every house: {source: {house: (year, span)}}."""
    m = Map(city)
    out = {}
    for name in FROM[city]:
        rows = json.loads((raw/f'{city}-{name}.json').read_text())
        if name == 'wikidata':
            out[name] = named(m, rows)
        elif name == 'energy':
            out[name] = points(m, name, latest(rows))
        elif name == 'colouring':
            out[name] = {q['i']: r for q in rows if (r := reading(name, q))}
        else:
            out[name] = meet(m, name, rows)
    return m, out


def famous():
    """Of these dist/stood.js knows more than any register."""
    return set(re.findall(r"'([^']+)':\{from", (root/'dist/stood.js').read_text()))


def join(city, raw):
    m, says = found(city, raw)
    names = FROM[city]
    # A period without a year gets the middle one of its dated houses.
    for name in names:
        for i, (year, span) in list(says[name].items()):
            if year is None:
                dated = sorted(y for y, _ in says[name].values() if y and span[0] <= y <= span[1])
                says[name][i] = (dated[len(dated)//2] if len(dated) > 4 else (span[0]+span[1])//2, span)
    vague = {}
    words = raw/f'{city}-words.json'
    for q in json.loads(words.read_text()) if words.exists() else []:
        if not exact_word(q['start_date']):
            vague.setdefault(q.get('name'), set()).add(q['start_date'])
    groups = {}
    for h in m.houses:
        groups.setdefault(('of', h['f']['of']) if h['f'].get('of') else h['i'], []).append(h)
    rows, both, apart, dated = [], 0, [], []
    known = famous()
    for group in groups.values():
        if known & {h['f'].get('name') for h in group}:
            continue
        votes = {}
        for h in group:
            for n, name in enumerate(names):
                r = says[name].get(h['i'])
                if r:
                    votes[(r[1] is not None, n, r)] = votes.get((r[1] is not None, n, r), 0)+h['area']
        mapped = [h['f']['year'] for h in group if h['f'].get('year')]
        best = min(votes, key=lambda k: (k[0], k[1], -votes[k], k[2][0])) if votes else None
        if mapped:
            if best and not best[0]:
                both += 1
                if all(abs(best[2][0]-y) > 2 for y in mapped):
                    apart.append((group[0]['f'].get('name'), mapped[0], best[2][0], names[best[1]]))
            continue
        if best:
            _, n, (year, span) = best
            # One row is enough for all parts of a building.
            i = group[0]['i']
            rows.append([i, year, n, *span] if span else [i, year, n] if n else [i, year])
            dated.append((bool(span), len(group)))
    rows.sort()
    lines = ',\n'.join(json.dumps(rows[k:k+12], separators=(',', ':'))[1:-1] for k in range(0, len(rows), 12))
    body = '"years":{\n"sources":'+json.dumps([SOURCES[n] for n in names], ensure_ascii=False, separators=(',', ':'))+f',\n"both":{both},\n"apart":{len(apart)},\n"rows":[\n{lines}\n]}}'
    at = m.text.find(',\n"years":{')
    m.path.write_text((m.text[:at] if at >= 0 else re.sub(r'\}\n?$', '', m.text).rstrip('\n'))+',\n'+body+'}\n')
    sure, vaguely = (sum(n for v, n in dated if v == w) for w in (False, True))
    print(f'{city}: {len(m.houses)} houses, {sum(bool(h["f"].get("year")) for h in m.houses)} dated by the map, {sure} more with a year, {vaguely} with a span, {len(body)} bytes. '
          f'Both know {both}, apart {len(apart)}')
    for q in apart:
        print('  ', *q)
    if vague:
        print('   words of the map that are no year:', dict(list(vague.items())[:12]))


def witness(city, raw):
    """Rows of the registers as they are, chosen without looking at what was joined:
    [east, north, year], the place inside its own outline that is furthest from a wall
    (or the point that the register gives),
    and only where a house of ours without a year of the map stands."""
    m, out = Map(city), []
    free = [h for h in m.houses if not h['f'].get('year') and h['f'].get('name') not in famous()]
    for name in FROM[city]:
        if SOURCES[name][1] != 'records':
            continue
        rows = json.loads((raw/f'{city}-{name}.json').read_text())
        for q in latest(rows) if name == 'energy' else rows:
            r = reading(name, q)
            if r and r[0] and not r[1]:
                x, z = m.local(float(q['longitude']), float(q['latitude'])) if name == 'energy' else middle(max(rings_of(m, q), key=lambda r: abs(area(r))))
                if any(inside(x, z, [h['ring']]) for h in free):
                    out.append([round(x, 1), round(z, 1), r[0]])
    out = [list(q) for q in sorted(set(map(tuple, out)))]
    random.Random(1859).shuffle(out)
    print(city, len(out), json.dumps(out[:40] if len(sys.argv) < 5 else out, separators=(',', ':')))


if __name__ == '__main__':
    what, city, raw = sys.argv[1:4]
    {'fetch': fetch, 'join': join, 'witness': witness}[what](city, Path(raw))
