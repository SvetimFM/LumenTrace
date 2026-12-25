"""Reduce public spectral libraries to the samples that optics/substance.py uses.

python3 -I optics/measure.py CACHE

CACHE holds the raw downloads, one folder per library, as listed in
optics/measured/libraries.json. Needs only the standard library. Writes

  optics/measured/reflectance.csv  diffuse reflectance
  optics/measured/constants.csv    refractive index n and extinction k
  optics/measured/waters.csv       the light that comes back out of natural waters
  optics/measured/plants.csv       leaves, needles, grass and straw, with their near infrared
  optics/measured/beyond.csv       near infrared, ultraviolet and heat of all these samples

Every row is one measured sample, averaged over 10 nm from 380 to 780 nm.
A Santa Barbara row is the mean over all field spectra of one class, with
their number and relative spread. No value is smoothed, scaled or invented.
A row of waters.csv is the median over all visits to one water.
A sample that does not cover the visible range, or has a gap in it, is refused.
"""
from collections import defaultdict
from pathlib import Path
import csv
import functools
import io
import math
import re
import statistics
import sys
import xml.etree.ElementTree as ET
import zipfile

GRID = range(380, 781, 10)
# A sample may be extended to the ends of the grid from here. Light beyond
# these limits is 2.3% of the blue and .2% of the red that an eye takes in.
SEEN = 420, 690
root = Path(__file__).resolve().parent

# library: {sample: what it is}
REFLECTANCE = dict(
    slum={
        'B004': 'Ceramic brick with cement, red, weathered',
        'B010': 'Ceramic brick with beige and grey paint, weathered',
        'B012': 'Ceramic brick with white paint, weathered',
        'B013': 'Ceramic brick, red, weathered',
        'B014': 'Ceramic brick, yellow and grey, weathered',
        'C002': 'Concrete with small aggregate, grey and white, new',
        'C004': 'Concrete with small stone aggregate, grey, weathered',
        'C008': 'Concrete, grey, weathered and rough',
        'G001': 'Granite, white and black, new and rough',
        'G002': 'Granite sett with cement, white and red, weathered',
        'G003': 'Granite with cement, white and black, weathered',
        'G005': 'Granite, red and black, new',
        'R004': 'Ceramic roofing tile, burnt red, new',
        'R010': 'Ceramic roofing tile, red, weathered',
        'R012': 'Ceramic roofing tile, red, weathered',
        'R013': 'Ceramic roofing tile, red, weathered',
        'S001': 'Sandstone, beige, weathered',
        'S003': 'Sandstone, ochre, weathered',
        'S004': 'Limestone, beige, weathered',
        'S005': 'Sandstone, light grey, weathered',
        'V002': 'PVC roofing sheet, light grey, new',
        'Z005': 'Metal with paint, slate grey, new',
        'Z006': 'Aluminium, grey, weathered',
        'Z007': 'Lead, grey, weathered',
        'Z008': 'Iron, black, weathered',
    },
    klum={
        'B004': 'Red paving brick, weathered',
        'B101': 'Beige facade brick, smooth, weathered',
        'C001': 'Grey mortar, new',
        'C002': 'Grey mortar, new',
        'C003': 'Grey mortar, new',
        'D301': 'Red matte ceramic, smooth, new',
        'D302': 'Red matte ceramic, smooth, new',
        'D306': 'Red matte ceramic, fine roughness, new',
        'D307': 'Red matte ceramic, fine roughness, new',
        'D601': 'Grey facade ceramic, new',
        'D602': 'Grey roof ceramic, smooth and reflective, new',
        'D603': 'Grey roof ceramic, smooth and reflective, new',
        'D604': 'Grey roof ceramic, smooth and reflective, new',
        'E301': 'Bright facade concrete, bare, weathered',
        'E302': 'Bright facade concrete, bare, weathered',
        'E303': 'Bright facade concrete, bare, weathered',
        'E401': 'Grey concrete on the ground, weathered',
        'F003': 'Grey facade granite, smooth, weathered',
        'F103': 'Red facade granite, polished, weathered',
        'F106': 'Grey facade granite, uneven, weathered',
        'F107': 'Red facade granite, polished, new',
        'G001': 'White facade limestone, uneven, weathered',
        'G002': 'White limestone, smooth, weathered',
        'G003': 'White limestone, smooth, weathered',
        'G004': 'White limestone, smooth, weathered',
        'G104': 'Grey limestone, smooth, new',
        'G105': 'Grey limestone, smooth, new',
        'I001': 'White facade plaster, fine roughness, weathered',
        'I003': 'Grey facade plaster, fine roughness, weathered',
        'I104': 'White facade plaster, fine roughness, weathered',
        'I201': 'White facade plaster, fine roughness, new',
        'I203': 'Beige facade plaster, corrugated, new',
        'I205': 'White facade plaster, smooth, weathered',
        'J003': 'Red facade sandstone, uneven, weathered',
        'J004': 'Red facade sandstone, fine roughness, weathered',
        'J101': 'Red facade sandstone, natural, weathered',
        'J102': 'Red facade sandstone, natural, weathered',
        'J103': 'Red facade sandstone, uneven, weathered',
        'J104': 'Red facade sandstone, smooth, weathered',
        'J106': 'Yellow facade sandstone, fine roughness, weathered',
        'K002': 'Grey conglomerate, uneven, weathered',
        'K004': 'Grey conglomerate, uneven, weathered',
        'K009': 'Brown conglomerate, smooth, weathered',
        'K010': 'Brown conglomerate, uneven, weathered',
        'L001': 'Brown facade wood, varnished, weathered',
    },
    warm={
        'Aluminum - grey painting': 'Aluminium cladding, grey paint',
        'Bitumen membrane - black color': 'Bitumen membrane, black',
        'Ceramic tile - orange color': 'Ceramic roof tile, orange',
        'Concrete tile - brown color': 'Concrete roof tile, brown',
        'EPDM membrane - black color': 'EPDM membrane, black',
        'Lead - natural': 'Lead sheet, natural',
        'Natural slate - anthracite color': 'Natural slate, anthracite',
        'Natural slate - purple color': 'Natural slate, purple',
        'Steel - grey painting': 'Steel cladding, grey paint',
        'Zinc - natural': 'Zinc sheet, natural',
    },
    ecostress={
        '0097UUUBRK': 'Red smooth-faced building brick',
        '0397UUUCNC': 'Bridge concrete, smooth and clean',
        '0410UUUWOD': 'Pine lumber, bare, sanded',
        '0413UUUBRK': 'Bare red building brick',
        '0432UUUCNC': 'Cement cinder block, light brown',
        '0484UUUPOT': 'Terracotta roof tile, orange, weathered',
        '0525UUUSTLb': 'Galvanized steel from a roof, weathered',
        '0526UUUSTLa': 'Galvanized steel from a roof, oxidized',
        '0680UUUSTO': 'Slate shingle, grey, weathered',
        '0692UUUCOP': 'Copper roof flashing, extremely weathered',
        '0722UUUMBL': 'White marble, weathered, Naxos',
        '0833UUURBR': 'Black roofing rubber, weathered',
    },
    usgs={
        'Asphalt_Shingle_GDS366_Tan': 'Asphalt shingle, tan',
        'Asphalt_Shingle_GDS367_DkGry': 'Asphalt shingle, dark grey',
        'Asphalt_Shingle_GDS368_Lgray': 'Asphalt shingle, light grey',
        'Brick_GDS347_Paving_Tan': 'Paving brick, tan',
        'Brick_GDS348_Pave_DkBrwngrey': 'Paving brick, dark brown grey',
        'Brick_GDS349_Paving_Red': 'Paving brick, red',
        'Brick_GDS350_Dk_Red_Building': 'Building brick, dark red',
        'Brick_GDS353_Building_MedRed': 'Building brick, medium red',
        'Cardboard_GDS371_Brn_Corgted': 'Corrugated cardboard, brown',
        'Cedar_Shake_GDS358_SlgWeathr': 'Cedar shake, slightly weathered',
        'Cedar_Shake_GDS359_MedWeathr': 'Cedar shake, medium weathered',
        'Cedar_Shake_GDS361_HiWeather': 'Cedar shake, highly weathered',
        'Cinder_Block_GDS356_Lg_Grey': 'Cinder block, light grey',
        'Cotton_Fabric_GDS437_White': 'Cotton fabric, white',
        'Grass_dry.5+.5green_AMX28 BECK': 'Dry and green grass, half each',
        'Kaolinite_CM9': 'Kaolinite, white china clay',
        'Lawn_Grass_GDS91_green BECK': 'Lawn grass, green',
        'Lead_White_GDS796': 'Lead white paint pigment',
        'Melting_snow_mSnw01a': 'Snow, beginning to melt',
        'Nylon_Carpet_GDS535_LtBrown': 'Nylon carpet, light brown',
        'Nylon_Carpet_GDS536_Gry_Pile': 'Nylon carpet, grey pile',
        'Oak_Oak-Leaf-1_fresh': 'Oak leaf, fresh',
        'P.aus._DWO-3-DEL-2d_dryNPV.a': 'Common reed, dry',
        'P.austr._DWO-3-DEL-2a_stems': 'Common reed, stems, weathered',
        'P.austr._DWO-3-DEL-2c_stem.a': 'Common reed, stem',
        'Painted_Aluminum_GDS333_LgGr': 'Painted aluminium, light grey',
        'Plastic_HDPE_GDS373_Grey_Bag': 'HDPE, grey',
        'Plastic_HDPE_GDS384_Wht_Opaq': 'HDPE, white, opaque',
        'Plastic_PVC_GDS338_White': 'PVC, white',
        'Plastic_Tyvek_GDS369_White': 'Spunbonded sheet (Tyvek), white',
        'Plastic_Vinyl_GDS372_White': 'Vinyl, white',
        'Plywood_GDS365_Fresh_Pine': 'Plywood, fresh pine',
        'Polyester_Pile_GDS435_DkGrn': 'Polyester pile fabric, dark green',
        'Polystyrene_GDS345_BluInsul': 'Polystyrene insulation, blue',
        'Roofing_Felt_GDS377_Black': 'Roofing felt, black',
        'Rusted_Tin_Can_GDS378_MV99-6': 'Rusted steel can',
        'Sand_GrndIsle1_no_oil': 'Beach sand, clean',
        'Sheet_Metal_GDS352_crg_Galvn': 'Corrugated galvanized sheet metal',
        'Tar_Paper_GDS285B_Weath_Blk': 'Tar paper, weathered, black',
        'Terrycloth_Fabric_GDS537_Yel': 'Terry cloth, cream',
        'Titanium_dioxide_GDS798_TiO2': 'Titanium white pigment',
        'Wood_Beam_GDS363_Nw_Pine_2X4': 'Pine beam, new',
        'Zinc_oxide_GDS807_(ZnO)': 'Zinc white pigment',
    },
    # The levels that the library gives to a field spectrum.
    sbusl={
        'paint red new medium': 'Red road paint, new',
        'paint yellow new thick': 'Yellow road paint, new',
        'road asphalt new': 'Asphalt road, new',
        'road asphalt old': 'Asphalt road, old',
        'sidewalk brick new': 'Brick sidewalk, new',
        'sidewalk concrete old': 'Concrete sidewalk, old',
        'roof concrete_tile gray new roof': 'Concrete tile roof, grey',
        'roof gravel gray old': 'Gravel roof, grey, old',
        'roof metal zinc old': 'Zinc roof, old',
        'roof tile red': 'Red tile roof',
        'NPV bark new': 'Bark, new',
        'NPV bark old': 'Bark, old',
        'NPV wood redwood': 'Redwood',
        'SOIL dirt': 'Dirt',
        'SOIL gravel GRAVEL': 'Gravel',
        'SOIL sand': 'Sand',
        'SOIL soil soil': 'Soil, compacted',
    },
    skin={'mean': 'Inside of the forearm, 100 people'},
    igneous={'trachyte': 'Trachyte, the coarsest of four samples'},
)
# Beyond the visible: near infrared, the ultraviolet that a bee sees, and the
# window of the air in which things at the temperature of a street glow, in nm.
NEAR, VIOLET, HEAT = (800, 900), (330, 380), (8000, 14000)
# Samples that no colour comes from. Most libraries stop at 2500 nm, so another
# sample lends its heat, and what grows is no substance of its own.
LENT = dict(
    ecostress={
        '0095UUUASP': 'Paving asphalt',
        '0096UUUASP': 'Paving asphalt',
        '0092UUU_CNC': 'Paving concrete',
        '0384UUUALM': 'Aluminium roof metal',
        '0404UUUWOD': 'Pine lumber, bare',
        '0405UUUPNT': 'Black gloss paint',
        '0408UUUPNT': 'Olive green paint',
        '0412UUUBRK': 'Weathered red brick',
        '0424UUUCNC': 'Paving concrete',
        '0490UUUASP': 'Asphalt shingle',
        '0522UUUTAR': 'Black tar paper',
        '0523UUUTAR': 'Black tar paper',
        '0597UUUASP': 'Asphalt shingle',
        '0674UUUASP': 'Paving asphalt',
        '0682UUUCOP': 'Copper roof metal, bare',
        '0795UUURBR': 'White rubberized coating',
        '0796UUUGLS': 'Plate window glass',
        '1682': 'Gold plate, a reflectance target',
        'ILF-17464-2-1-c': 'Brass plate',
        'SN': 'Brass plate',
    },
    # Only their heat was measured.
    ucsb={
        'Brick Clay (Rustic)': 'Clay brick, rustic',
        'Common California Tile  8x8': 'Glazed tile',
        'Common Ivory Tile 8x8': 'Glazed tile, ivory',
        'Douglas Fir': 'Douglas fir',
        'Emissivity of Disk Surface (3.5 inch  1.44mb Floppy Diskette)': 'Hard black plastic',
        'Emissivity of a Black Plastic Box Top': 'Black plastic box',
        'Flat River Washed Stone': 'River stone',
        'Green Marble Tile': 'Green marble, polished',
        'Life Concrete Tile': 'Concrete roof tile',
        'Masonry m.cap-Natural': 'Masonry cap, natural',
        'Mission Tile "Red Lands" 2pc': 'Clay roof tile, red',
        'Sliced Santa Barbara Sandstone': 'Sandstone, sawn',
        'Tan Brick': 'Tan brick',
        'U.S. Tile (2pc)': 'Clay roof tile',
    },
    usgs={
        'Aspen_Aspen-1_green-top': 'Aspen leaf, upper side',
        'Aspen_Leaf-A_DW92-2 BECK': 'Aspen leaf',
        'Aspen_Leaf-B_DW92-3 BECK': 'Aspen leaf',
        'Blue_Spruce_DW92-5_needles BECK': 'Blue spruce needles',
        'Burlap_Fabric_GDS430_Brown': 'Burlap, brown',
        'Cedar_Shake_GDS357_Fresh': 'Cedar shake, fresh',
        'Cheatgrass_ANP92-11A BECK': 'Cheatgrass, dry',
        'Engelmann-Spruce_ES-Needls-1': 'Engelmann spruce needles',
        'Flower_Pansy-1_Yellow': 'Pansy petal, yellow',
        'Flower_Petunia-3_White': 'Petunia petal, white',
        'Flower_Platycodon-2_White': 'Balloon flower petal, white',
        'Grass_Golden_Dry_GDS480': 'Dry golden grass',
        'Gray-Pine_CA01-PISA-3_needls': 'Gray pine needles',
        'Juniper_IH91-4B BECK': 'Juniper',
        'Lodgepole-Pine_LP-Needles-1': 'Lodgepole pine needles',
        'Lodgepole-Pine_LP-Needles-2': 'Lodgepole pine needles',
        'Lodgepole-Pine_LP-Needles-3': 'Lodgepole pine needles',
        'Maple_Leaves_DW92-1 BECK': 'Maple leaves',
        'Nylon_Fabric_GDS433_Blu_RpSt': 'Nylon fabric, blue',
        'Nylon_Fabric_GDS436_BlkCoatd': 'Nylon fabric, coated black',
        'Paper_Cotton_Bond_PAPR1_100%': 'Cotton bond paper',
        'Particle_Board_GDS364_Fn_Gr': 'Particle board',
        'Pinon_Pine_ANP92-14A_needle BECK': 'Pinon pine needles',
        'Plastic_LDPE_GDS406_WhTrnslu': 'LDPE, white, translucent',
        'Seawater_Coast_Chl_SW1 BECK': 'Seawater off a coast',
        'Seawater_Open_Ocean_SW2_lwch BECK': 'Seawater of the open ocean',
        'Walnut_Leaf_SUN_(Green) BECK': 'Walnut leaf',
    },
)
# Constants that are not a bare mirror: metres of glass or ice on the way, and
# the index of the resin over the graphite, as optics/substance.py has them.
DEEP = dict(glassClear=.006, glassGrey=.006, glassLowIron=.016, ice=2.)
COAT = dict(graphite=1.55)
CONSTANTS = {
    'stainless': 'Austenitic stainless steel',
    'aluminium': 'Aluminium',
    'copper': 'Copper',
    'gold': 'Gold',
    'silver': 'Silver',
    'chromium': 'Chromium',
    'graphite': 'Graphite, ordinary ray',
    'glassClear': 'Clear soda lime glass',
    'glassGrey': 'Grey soda lime glass',
    'glassLowIron': 'Low iron soda lime glass',
    'ice': 'Water ice',
    'water': 'Liquid water',
    'Cu-Zn-Querry-Cu90Zn10': 'Copper with 10% zinc, commercial bronze',
    'Cu-Zn-Querry-Cu70Zn30': 'Copper with 30% zinc, cartridge brass',
}


def number(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return math.nan


# Sheets of a workbook as rows of strings, without a spreadsheet library.
def book(path):
    ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
    z = zipfile.ZipFile(path)
    text = lambda el: ''.join(t.text or '' for t in el.iter(ns+'t'))
    words = [text(el) for el in ET.fromstring(z.read('xl/sharedStrings.xml')).findall(ns+'si')]
    names = [el.get('name') for el in ET.fromstring(z.read('xl/workbook.xml')).iter(ns+'sheet')]
    files = [f for f in z.namelist() if re.fullmatch(r'xl/worksheets/sheet\d+\.xml', f)]
    files.sort(key=lambda f: int(re.search(r'(\d+)\.xml', f)[1]))
    for name, file in zip(names, files):
        rows = []
        for row in ET.fromstring(z.read(file)).iter(ns+'row'):
            cells = {}
            for c in row.findall(ns+'c'):
                value = c.find(ns+'v')
                column = 0
                for letter in re.match(r'[A-Z]+', c.get('r'))[0]:
                    column = 26*column+ord(letter)-64
                if value is not None:
                    cells[column-1] = words[int(value.text)] if c.get('t') == 's' else value.text
                elif c.find(ns+'is') is not None:
                    cells[column-1] = text(c)
            rows.append([cells.get(i) for i in range(max(cells)+1)] if cells else [])
        yield name, rows


def sheets(path, scale=1., nm=1.):
    found = {}
    for name, rows in book(path):
        if name.lower().startswith(('metadata', 'info')):
            continue
        body = [r for r in rows[1:] if r and r[0] not in (None, 'None')]
        for i, head in enumerate(rows[0][1:], 1):
            if head:
                found.setdefault(head.strip(), [(number(r[0])*nm, number(r[i])*scale)
                                                for r in body if i < len(r)])
    return found


def slum(folder):
    rows = list(csv.reader((folder/'SW.csv').open()))
    return {name: [(number(r[0]), number(r[i])/100) for r in rows[1:]]
            for i, name in enumerate(rows[0]) if i}


# The same samples from 8 to 14 um. This file holds emissivity.
def emitted(folder):
    rows = list(csv.reader((folder/'IR.csv').open()))
    return {name: [(1000*number(r[0]), number(r[i])) for r in rows[1:]]
            for i, name in enumerate(rows[0]) if i}


# Emissivity as well, against the wave number too.
def ucsb(folder):
    return {name: [(w, v) for w, v in points] for name, points in
            sheets(folder/'MODIS_UCSB_my_catagories.xlsx', 1, 1000).items() if not name.startswith('Wavenumber')}


def splib(folder, chapter, wanted):
    z = zipfile.ZipFile(folder/'splib07a.zip')
    lines = lambda f: [number(v) for v in z.read(f).decode(errors='replace').splitlines()[1:] if v.strip()]
    grid, found = {}, {}
    for f in z.namelist():
        m = re.search(r'splib07a_Wavelengths_([A-Z0-9]+)_', f)
        if m:
            grid[m[1]] = [1000*v for v in lines(f)]
    for f in z.namelist():
        m = re.search(r'Chapter'+chapter+r'/splib07a_(.+)_(ASD|BECK|AVIRIS)\w*?_\w+\.txt', f)
        if not m or 'errorbar' in f:
            continue
        key = m[1]+('' if m[2] == 'ASD' else ' '+m[2])
        if wanted(key):
            values = lines(f)
            assert len(values) == len(grid[m[2]]), f
            # The library marks deleted channels with a large negative number.
            found[key] = [(w, v if v > -1 else math.nan) for w, v in zip(grid[m[2]], values)]
    return found


def usgs(folder):
    return splib(folder, r'\w+', lambda key: key in REFLECTANCE['usgs'] or key in LENT['usgs'])


def sbusl(folder):
    path = folder/'SBUSL_my_catagories.xlsx'
    levels = {r[0].strip(): [str(x) for x in r[1:8]] for name, rows in book(path)
              if name.lower().startswith('metadata') for r in rows[1:] if r and r[0]}
    groups = defaultdict(list)
    for name, spectrum in sheets(path, 1e-4).items():
        for key in REFLECTANCE['sbusl']:
            # Every word of a class is one level. Leave out spectra in shade.
            have = levels.get(name, [])
            if have and 'shade' not in have and all(have.count(w) >= key.split().count(w) for w in key.split()):
                groups[key].append(spectrum)
    return dict(groups)


def skin(folder):
    rows = list(csv.reader((folder/'skin.csv').open(errors='replace')))
    head = next(i for i, r in enumerate(rows) if r[0].startswith('Wavelength'))
    columns = [i for i, name in enumerate(rows[head]) if name.strip() == 'Average'][:100]
    return {'mean': [[(number(r[0]), number(r[i])) for r in rows[head+1:]] for i in columns]}


def igneous(folder):
    # The other columns are powders. They are brighter than the rock.
    rows = dict(book(folder/'FIgure_5.xlsx'))['trachyte']
    return {'trachyte': [(1000*number(r[0]), number(r[4])) for r in rows[2:] if len(r) > 4]}


READ = dict(
    slum=slum, usgs=usgs, sbusl=sbusl, skin=skin, igneous=igneous,
    ucsb=ucsb,
    klum=lambda f: sheets(f/'KLUM_my_catagories.xlsx', .01),
    warm=lambda f: sheets(f/'WaRM_my_catagories.xlsx'),
    ecostress=lambda f: sheets(f/'ECOSTRESS_my_catagories.xlsx', .01, 1000),
)


held = functools.cache(lambda library, cache: READ[library](cache/library))


def regrid(points, name):
    points = sorted((w, v) for w, v in points if v == v and w == w)
    assert points and points[0][0] <= SEEN[0] and points[-1][0] >= SEEN[1], name+' does not cover the visible range'
    gap = max(b[0]-a[0] for a, b in zip(points, points[1:]) if b[0] > SEEN[0] and a[0] < SEEN[1])
    assert gap < 16, f'{name} has a gap of {gap:.0f} nm'
    out = []
    for x in GRID:
        near = [v for w, v in points if x-5 <= w < x+5]
        if len(near) < 2:
            lo = max((p for p in points if p[0] <= x), default=points[0])
            hi = min((p for p in points if p[0] >= x), default=points[-1])
            near = [lo[1]+(hi[1]-lo[1])*(x-lo[0])/(hi[0]-lo[0]) if hi[0] > lo[0] else lo[1]]
        out.append(sum(near)/len(near))
    # A constant grey over the whole range is an instrument that read nothing.
    assert max(out)-min(out) > 1e-4, name+' has no visible signal'
    return out


def reflectance(cache):
    for library, samples in REFLECTANCE.items():
        found = held(library, cache)
        for key, what in samples.items():
            spectra = found[key]
            if not isinstance(spectra[0], list):
                spectra = [spectra]
            grids = [regrid(s, library+' '+key) for s in spectra]
            mean = [sum(c)/len(c) for c in zip(*grids)]
            tone = [sum(g[4:32]) for g in grids]
            middle = sum(tone)/len(tone)
            spread = math.sqrt(sum((t-middle)**2 for t in tone)/len(tone))/middle
            yield [library, key, what, len(grids), round(spread, 3), *(round(1e4*v) for v in mean)]


# GLORIA holds the radiance that leaves a water, per irradiance from the sky.
# Times pi it is the reflectance of a matt surface that looks the same. Spectra
# with a warning of the library, and waters with fewer than three, are left out.
def waters(cache):
    z = zipfile.ZipFile(cache/'gloria'/'GLORIA-2022.zip')
    table = lambda name: csv.reader(io.TextIOWrapper(z.open(f'GLORIA_2022/GLORIA_{name}.csv'), 'utf-8', 'replace'))
    def rows(name):
        lines = table(name)
        head = next(lines)
        return ({k: v for k, v in zip(head, line)} for line in lines)
    kinds = {'1': 'lake', '2': 'estuary', '3': 'coast', '4': 'river'}
    warned = {r['GLORIA_ID'] for r in rows('qc_flags') if r['Flagged'] != '0'}
    about = {r['GLORIA_ID']: r for r in rows('meta_and_lab') if r['Water_body_type'] in kinds}
    visits = defaultdict(list)
    lines = table('Rrs')
    columns = [(i, int(name.split('_')[1])) for i, name in enumerate(next(lines)) if name.startswith('Rrs_')]
    for line in lines:
        r = about.get(line[0])
        points = [(w, number(line[i])) for i, w in columns if 370 <= w <= 790]
        points = [p for p in points if p[1] == p[1]]
        if not r or line[0] in warned or not points or points[0][0] > SEEN[0] or points[-1][0] < SEEN[1] \
                or max(b[0]-a[0] for a, b in zip(points, points[1:])) > 15:
            continue
        lat, lon = number(r['Latitude']), number(r['Longitude'])
        if lat == lat and lon == lon:
            # A sea is sampled over hundreds of kilometres. Half a degree is one place.
            place = kinds[r['Water_body_type']], r['Site_name'].strip(), r['Country_code'], round(2*lat), round(2*lon)
            visits[place].append((r, lat, lon, regrid(points, line[0])))
    middle = lambda values: statistics.median(values) if values else ''
    for (kind, name, *_), found in sorted(visits.items()):
        if len(found) < 3:
            continue
        lab = [middle([v for v in (number(r[k]) for r, *_ in found) if v == v]) for k in ('Secchi_depth', 'TSS', 'aCDOM440')]
        yield [kind, name, round(statistics.mean(f[1] for f in found), 2), round(statistics.mean(f[2] for f in found), 2), len(found),
               *(float(f'{v:.3g}') if v != '' else '' for v in lab),
               *(round(1e5*math.pi*statistics.median(c)) for c in zip(*(f[3] for f in found)))]


# Every plant of the library whose near infrared was measured too, which tells a
# satellite that something is green. nir: the mean from 780 to 885 nm.
def plants(cache):
    for key, points in sorted(splib(cache/'usgs', 'V_Vegetation', lambda key: True).items()):
        points = [(w, v) for w, v in points if v == v]
        near = [v for w, v in points if 780 <= w <= 885]
        # Oxygen hides a band near 760 nm from an aircraft.
        if len(near) >= 9 and points[0][0] <= SEEN[0] and max(b[0]-a[0] for a, b in zip(points, points[1:]) if b[0] < 740) < 16:
            yield [key, round(1e4*sum(near)/len(near)), *(round(1e4*v) for v in regrid(points, key))]


# n and k at any wavelength in nm, and the first and the last that were measured.
def indices(cache, key):
    n = k = formula = None
    for block in (cache/'nk'/(key+'.yml')).read_text().split('- type: ')[1:]:
        kind = block.split('\n')[0]
        rows = [[number(v) for v in line.split()] for line in block.split('data: |')[-1].splitlines()]
        rows = [r for r in rows if len(r) > 1 and r[0] == r[0]]
        if kind == 'tabulated nk':
            n = [(1000*r[0], r[1]) for r in rows]
            k = [(1000*r[0], r[2]) for r in rows]
        elif kind == 'tabulated k':
            k = [(1000*r[0], r[1]) for r in rows]
        elif kind == 'formula 5':
            c = [number(v) for v in re.search(r'coefficients: (.*)', block)[1].split()]
            formula = lambda w: c[0]+sum(a*(w/1000)**b for a, b in zip(c[1::2], c[2::2]))

    def at(points):
        def value(x):
            lo = max((p for p in points if p[0] <= x), default=points[0])
            hi = min((p for p in points if p[0] >= x), default=points[-1])
            return lo[1]+(hi[1]-lo[1])*(x-lo[0])/(hi[0]-lo[0]) if hi[0] > lo[0] else lo[1]
        return value
    return formula or at(n), at(k), k[0][0], k[-1][0]


def constants(cache):
    for key, what in CONSTANTS.items():
        n, k, *_ = indices(cache, key)
        for name, value in ('n', n), ('k', k):
            yield [key, what, name, *(float(f'{value(x):.5g}') for x in GRID)]


# The mean from a to b nm, and the range that the instrument reached inside it.
def band(points, a, b):
    points = sorted((w, v) for w, v in points if v == v and a <= w <= b)
    if len(points) < 3 or points[-1][0]-points[0][0] < (b-a)/2:
        return math.nan, math.nan, math.nan
    area = sum((q[1]+p[1])/2*(q[0]-p[0]) for p, q in zip(points, points[1:]))
    lo, hi = points[0][0], points[-1][0]
    return area/(hi-lo), lo, hi


# What a mirror, a pane or a volume of ice sends back, straight on.
def bounce(key, w, n, k):
    m = COAT.get(key, 1)
    face = ((n-m)**2+k*k)/((n+m)**2+k*k)*(1-((m-1)/(m+1))**2)**2
    if w > NEAR[1] or key not in DEEP:
        return face
    through = math.exp(-4*math.pi*k*DEEP[key]/(w*1e-9))
    return through if key == 'ice' else face+(1-face)**2*face*through**2/(1-(face*through)**2)


def beyond(cache):
    def line(library, key, what, spectra, warmth=None):
        near, violet = ([band(s, *NEAR) for s in spectra], [band(s, *VIOLET) for s in spectra])
        # What an opaque body does not send back it gives off itself (Kirchhoff).
        heat = [band(s, *HEAT) for s in (warmth or [[(w, 1-v) for w, v in s] for s in spectra])]
        middle = lambda found: statistics.fmean(f[0] for f in found) if all(f[0] == f[0] for f in found) else math.nan
        cell = lambda v: '' if v != v else round(1e4*v)
        reach = lambda found, i, unit: '' if middle(found) != middle(found) else f'{found[0][i]/unit:.3g}'
        return [library, key, what, len(spectra), cell(middle(near)), cell(middle(violet)), cell(middle(heat)),
                reach(violet, 1, 1), reach(heat, 2, 1000)]
    for library in dict.fromkeys([*REFLECTANCE, *LENT]):
        found = held(library, cache)
        warm = emitted(cache/library) if library == 'slum' else {}
        for key, what in {**REFLECTANCE.get(library, {}), **LENT.get(library, {})}.items():
            spectra = found[key]
            if not isinstance(spectra[0], list):
                spectra = [spectra]
            if library == 'ucsb':
                yield line(library, key, what, [[]], spectra)
            else:
                yield line(library, key, what, spectra, [warm[key]] if key in warm else None)
    for key, what in CONSTANTS.items():
        n, k, first, last = indices(cache, key)
        yield line('nk', key, what, [[(w, bounce(key, w, n(w), k(w))) for a, b, step in ((*NEAR, 10), (*VIOLET, 5), (*HEAT, 100))
                                      for w in range(a, b+1, step) if first <= w <= last]])


if __name__ == '__main__':
    cache = Path(sys.argv[1])
    out = root/'measured'
    out.mkdir(exist_ok=True)
    for name, head, rows in (
        ('reflectance', ['library', 'sample', 'what', 'n', 'spread'], reflectance(cache)),
        ('constants', ['sample', 'what', 'quantity'], constants(cache)),
        ('waters', ['kind', 'name', 'lat', 'lon', 'n', 'secchi m', 'load g/m3', 'gelbstoff 1/m'], waters(cache)),
        ('plants', ['sample', 'nir'], plants(cache)),
        ('beyond', ['library', 'sample', 'what', 'n', 'near infrared', 'ultraviolet', 'emissivity', 'ultraviolet from nm',
                    'emissivity to um'], beyond(cache)),
    ):
        with (out/(name+'.csv')).open('w', newline='') as f:
            table = csv.writer(f, lineterminator='\n')
            table.writerow(head if name == 'beyond' else [*head, *GRID])
            table.writerows(rows)
