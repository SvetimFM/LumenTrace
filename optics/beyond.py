"""What a substance does with the light that no eye sees, and with heat.

One number of a row holds four, as whole steps below 2**24, which a 32 bit
float keeps to the last bit:

    n + 128 uv + 8192 e + 524288 store

n is 127 sqrt(R), R the mean reflectance from 800 to 900 nm, uv is 63 sqrt(R)
from 330 to 380 nm, e is 63 times the emissivity from 8 to 14 um, the window
of the air, and store is the thermal effusivity in steps of 100, 31 at most.

The first three come from optics/measured/beyond.csv, from the same samples
that the colour of a row comes from (optics/measure.py). Where those stop
short LIT and WARM name others or a published figure. Each is one of
m: measured on the substance, l: on a like one, n: not measured, and a
published or estimated figure stands in. The effusivities are handbook values.

Run by itself it writes optics/measured/nature.csv, the same four numbers for
what is no substance of its own: leaves, water, a flower, a pane.
"""
from pathlib import Path
import csv
import math
import statistics

root = Path(__file__).resolve().parent
STEPS = (127, 63, 63)

seen = {}
for r in list(csv.reader((root/'measured/beyond.csv').open()))[1:]:
    seen[r[0]+':'+r[1]] = [int(v)/1e4 if v else None for v in r[4:7]]

# Conductivity W/(m K), density kg/m3 and heat capacity J/(kg K), from Incropera
# and DeWitt, Fundamentals of Heat and Mass Transfer, tables A.1 and A.3. One
# star: ISO 10456, table 3. Two: CIBSE Guide A. Three: named beside it.
STUFF = dict(
    brick=(.72, 1920, 835), mortar=(.72, 1860, 780), concrete=(1.4, 2300, 880), glass=(1.4, 2500, 750),
    granite=(2.79, 2630, 775), limestone=(2.15, 2320, 810), marble=(2.80, 2680, 830), sandstone=(2.90, 2150, 745),
    sand=(.27, 1515, 800), hardwood=(.16, 720, 1255), softwood=(.12, 510, 1380), plywood=(.12, 545, 1215),
    cork=(.039, 120, 1800), paper=(.18, 930, 1340), cloth=(.06, 80, 1300), leather=(.159, 998, 1500),
    rubber=(.13, 1100, 2010), foam=(.027, 55, 1210), wax=(.24, 900, 2890), bread=(.121, 280, 2800),
    ice=(1.88, 920, 2040), snow=(.19, 500, 2040), water=(.613, 997, 4179),
    steel=(60.5, 7854, 434), aluminium=(237, 2702, 903), copper=(401, 8933, 385), zinc=(116, 7140, 389), lead=(35.3, 11340, 129),
    lime=(.80, 1600, 1000), tile=(1., 2000, 800), concretetile=(1.5, 2100, 1000), ceramic=(1.3, 2300, 840),  # *
    slate=(2.2, 2400, 1000), asphalt=(.70, 2100, 1000), bitumen=(.23, 1100, 1000), carpet=(.06, 200, 1300),  # *
    pvc=(.17, 1390, 900), polythene=(.50, 980, 1800), linoleum=(.17, 1200, 1400), gypsum=(.25, 900, 1000),  # *
    gravel=(.36, 1840, 840), reed=(.09, 270, 1700),  # **
    soil=(.30, 1600, 800),  # *** dry sandy soil, Oke, Boundary Layer Climates, table 2.1
    skin=(.37, 1109, 3391),  # *** IT'IS Foundation, tissue database
    cardboard=(.065, 150, 1340), bark=(.10, 350, 1400), resin=(.7, 1600, 1000),  # *** estimates
)
# What a row is made of, as far down as a day of sun reaches. A number behind
# it is the metres of a sheet with nothing behind it that could hold heat.
STORE = {name: tuple(what.split()) for what, names in {
    'brick': 'brick-red brick-brown brick-stock brick-painted brick-paving shade',
    'concrete': 'concrete-cast concrete-block concrete-panel paving-slab tactile-paving terrazzo concrete-polished',
    # Paint is any wall that nobody described. Render stands for what is behind it.
    'lime': 'paint lime-render timber-frame lime', 'mortar': 'mortar', 'gypsum': 'plaster-smooth',
    'limestone': 'limestone travertine', 'sandstone': 'sandstone brownstone', 'marble': 'marble-white marble-dark',
    # No figure was found for trachyte.
    'granite': 'granite-grey granite-red granite-sett cobble trachyte',
    'slate .010': 'slate-cladding chalkboard', 'slate .006': 'slate-roof', 'tile .030': 'terracotta',
    'tile .015': 'pantile kawara', 'tile .012': 'plain-tile', 'concretetile .014': 'concrete-tile',
    # The tile sticks to its wall. A basin or a cup stands free.
    'ceramic': 'ceramic-tile', 'ceramic .006': 'porcelain',
    'softwood .012': 'clapboard', 'softwood .010': 'wood-shingle', 'softwood .028': 'decking', 'softwood .003': 'rattan',
    'softwood': 'pine painted-wood', 'hardwood': 'oak walnut beech teak beam', 'plywood': 'plywood',
    # Sheet metal has air or insulation behind it.
    'steel .0007': 'corrugated-steel', 'steel .0008': 'car-paint metallic-paint enamel', 'steel .0012': 'chrome',
    'steel .0015': 'steel-painted stainless-steel', 'steel .002': 'galvanized-steel', 'steel .004': 'corten', 'steel .008': 'cast-iron',
    'aluminium .003': 'aluminium', 'aluminium .0007': 'standing-seam', 'polythene .004': 'composite-panel plastic-gloss plastic-matte',
    # Gold leaf lies on a sheet of copper.
    'copper .0007': 'copper copper-patina gold', 'copper .002': 'brass', 'copper .005': 'bronze', 'zinc .0007': 'zinc', 'lead .0022': 'lead',
    'glass .006': 'glass-clear glass-tinted', 'glass .010': 'glass-block', 'glass .004': 'mirror', 'resin .003': 'carbon-fibre',
    'bitumen .010': 'asphalt-shingle', 'bitumen .008': 'bitumen', 'gravel .050': 'roof-gravel',
    'pvc .0015': 'vinyl-siding roof-membrane', 'reed': 'thatch',
    'asphalt': 'asphalt-new asphalt-worn', 'gravel': 'gravel', 'soil': 'compacted soil', 'sand': 'sand', 'rubber': 'tartan rubber',
    # A blade is .2 mm of water between two sides of air, and is as warm as that.
    'water .0002': 'leaf lawn sedum', 'bark': 'bark', 'cork': 'cork',
    'linoleum': 'linoleum', 'carpet': 'wool-carpet', 'cloth': 'cotton linen felt denim silk velvet hair',
    # A coat of feathers or fur is still air between hairs, like felt.
    'cloth .010': 'feather fur', 'leather .003': 'hide', 'leather .001': 'scale', 'hardwood .010': 'horn',
    'leather .002': 'leather-brown leather-black', 'paper .0002': 'paper', 'cardboard': 'cardboard', 'foam': 'foam', 'wax': 'wax',
    # Blood keeps skin warm. The number is only that of the tissue.
    'skin': 'skin', 'bread': 'bread', 'ice': 'ice', 'snow': 'snow',
}.items() for name in names.split()}

leaves = [f'usgs:{n}' for n in ('Aspen_Aspen-1_green-top', 'Aspen_Leaf-A_DW92-2 BECK', 'Aspen_Leaf-B_DW92-3 BECK',
                                'Maple_Leaves_DW92-1 BECK', 'Walnut_Leaf_SUN_(Green) BECK')]
# Near infrared and ultraviolet of the rows whose own samples do not have them.
LIT = {
    # The oak leaf of the colour sends back .85, more than one leaf can. It must
    # have been a stack. These are single leaves.
    'leaf': ('m', *leaves),
    # Spunbonded plastic is as white as paper but has none of its lignin.
    'paper': ('m', 'usgs:Paper_Cotton_Bond_PAPR1_100%'),
    'oak': ('l', 'usgs:Cedar_Shake_GDS357_Fresh'), 'teak': ('l', 'usgs:Cedar_Shake_GDS357_Fresh'),
    'walnut': ('l', 'klum:L001'), 'beech': ('l', 'usgs:Particle_Board_GDS364_Fn_Gr'),
    'linoleum': ('l', 'usgs:Plastic_HDPE_GDS373_Grey_Bag'), 'felt': ('l', 'usgs:Nylon_Carpet_GDS536_Gry_Pile'),
    # Dyes are clear beyond red, which is why black cloth looks grey there.
    'denim': ('l', 'usgs:Nylon_Fabric_GDS433_Blu_RpSt'), 'silk': ('l', 'usgs:Terrycloth_Fabric_GDS537_Yel'),
    'leather-brown': ('l', 'usgs:Burlap_Fabric_GDS430_Brown'), 'leather-black': ('l', 'usgs:Nylon_Fabric_GDS436_BlkCoatd'),
    'rattan': ('l', 'usgs:P.austr._DWO-3-DEL-2c_stem.a'), 'enamel': ('l', 'usgs:Titanium_dioxide_GDS798_TiO2'),
    'wax': ('l', 'usgs:Plastic_LDPE_GDS406_WhTrnslu'),
    # Melanin fades towards the infrared, browned crust more quickly.
    'hair': ('n', .20, .04), 'bread': ('n', .65, .04),
    # A gap keeps nearly all that goes in.
    'shade': ('n', .015, .010),
}
wood = ('l', 'ucsb:Douglas Fir', 'ecostress:0410UUUWOD', 'ecostress:0404UUUWOD')
paint = ('l', 'ecostress:0795UUURBR', 'ecostress:0408UUUPNT')
plastic = ('l', 'ucsb:Emissivity of a Black Plastic Box Top')
render = ('l', 'ucsb:Masonry m.cap-Natural')
glaze = ('l', 'ucsb:Common Ivory Tile 8x8', 'ucsb:Common California Tile  8x8')
river = ('l', 'ucsb:Flat River Washed Stone')
pane = 'ecostress:0796UUUGLS'
# Cotton, polyester and nylon alike, 8 to 12 um: Belliveau and others 2019,
# Textile Research Journal 90, 1431.
cloth = ('n', .88)
# Fresh leaves of deciduous trees have .95 to .99: Salisbury and D'Aria 1992,
# Remote Sensing of Environment 42, 83.
green = ('n', .97)
# Emissivities of the rows whose own samples do not have them. Incropera and
# DeWitt, table A.11, wherever no source is named.
WARM = {
    'paint': paint, 'clapboard': paint, 'painted-wood': paint, 'composite-panel': ('l', 'slum:Z005'),
    'car-paint': ('l', 'ecostress:0405UUUPNT'), 'carbon-fibre': ('l', 'ecostress:0405UUUPNT'),
    'brick-brown': ('m', 'ucsb:Tan Brick', 'ucsb:Brick Clay (Rustic)'), 'brick-paving': ('m', 'ecostress:0412UUUBRK'),
    'lime-render': render, 'timber-frame': render, 'mortar': render, 'lime': render,
    'plaster-smooth': ('n', .91), 'brownstone': ('l', 'slum:S003', 'ucsb:Sliced Santa Barbara Sandstone'),
    'marble-dark': ('m', 'ucsb:Green Marble Tile'), 'ceramic-tile': ('m', *glaze[1:]), 'porcelain': glaze, 'enamel': glaze,
    'vinyl-siding': ('l', 'slum:V002'), 'corten': ('l', 'slum:Z008'),
    # The constants are those of a perfect film. Sheet as it comes from the mill
    # gives off more.
    'aluminium': ('m', 'ecostress:0384UUUALM'), 'copper': ('m', 'ecostress:0682UUUCOP'), 'gold': ('m', 'ecostress:1682'),
    'brass': ('m', 'ecostress:SN', 'ecostress:ILF-17464-2-1-c'), 'bronze': ('l', 'ecostress:SN', 'ecostress:ILF-17464-2-1-c'),
    'stainless-steel': ('n', .20), 'chrome': ('n', .10),
    'zinc': ('l', 'ecostress:0525UUUSTLb', 'ecostress:0526UUUSTLa'),
    # Whatever is silvered or tinted has bare glass in front.
    'glass-clear': ('m', pane), 'glass-tinted': ('l', pane), 'glass-block': ('l', pane), 'mirror': ('m', pane),
    'pantile': ('m', 'ucsb:Mission Tile "Red Lands" 2pc', 'ucsb:U.S. Tile (2pc)'), 'kawara': ('l', 'ucsb:U.S. Tile (2pc)'),
    'concrete-tile': ('m', 'ucsb:Life Concrete Tile'), 'asphalt-shingle': ('m', 'ecostress:0597UUUASP', 'ecostress:0490UUUASP'),
    'bitumen': ('m', 'ecostress:0522UUUTAR', 'ecostress:0523UUUTAR'), 'roof-gravel': river, 'cobble': river, 'gravel': river,
    'asphalt-new': ('m', 'ecostress:0095UUUASP', 'ecostress:0096UUUASP'),
    'asphalt-worn': ('m', 'ecostress:0095UUUASP', 'ecostress:0096UUUASP', 'ecostress:0674UUUASP'),
    'paving-slab': ('m', 'ecostress:0424UUUCNC', 'ecostress:0092UUU_CNC'),
    'tactile-paving': ('l', 'ecostress:0424UUUCNC', 'ecostress:0092UUU_CNC'),
    'trachyte': ('l', 'slum:G002'), 'compacted': ('n', .945), 'soil': ('n', .945), 'sand': ('n', .90),
    'tartan': ('l', 'ecostress:0833UUURBR'), 'chalkboard': ('l', 'ecostress:0680UUUSTO'),
    **dict.fromkeys(('wood-shingle', 'decking', 'oak', 'walnut', 'beech', 'teak', 'plywood', 'beam', 'thatch', 'rattan', 'cork', 'bark',
                     'cardboard'), wood),
    'paper': ('n', .93),
    **dict.fromkeys(('linoleum', 'plastic-gloss', 'plastic-matte', 'foam', 'wax'), plastic),
    **dict.fromkeys(('cotton', 'linen', 'felt', 'denim', 'silk', 'velvet', 'wool-carpet'), cloth),
    'leaf': green, 'lawn': green, 'sedum': green,
    'skin': ('n', .98),  # Steketee 1973, Physics in Medicine and Biology 18, 686
    'snow': ('n', .985),  # Dozier and Warren 1982, Water Resources Research 18, 1424
    # Nothing was found for these. Whatever holds water and carbon is near it.
    'hair': ('n', .95), 'bread': ('n', .95), 'leather-brown': ('n', .95), 'leather-black': ('n', .95),
    'shade': ('n', .99),
}


# The mean of the samples that reach a band: 0 near infrared, 1 ultraviolet, 2 heat.
def middle(samples, band):
    held = [seen[s][band] for s in samples if s in seen and seen[s][band] is not None]
    return statistics.fmean(held) if held else None


def pick(name, band, letter, own):
    """A number and how it is known."""
    if entry := (WARM if band == 2 else LIT).get(name):
        known, *held = entry
        if known == 'n':
            return held[0 if band == 2 else band], known
        assert middle(held, band) is not None, (name, held)
        return middle(held, band), known
    v = middle(own, band)
    # What a new row does not say yet: a dull solid, .95 warm.
    return (v, letter) if v is not None else ((.3, .05, .95)[band], 'n')


# Over a day a half space holds heat like its effusivity, sqrt(k rho c), and a
# sheet like sqrt(2 pi/86400 s) rho c d. The smaller of the two holds.
def effusivity(name):
    stuff, *metres = STORE.get(name, ('brick',))
    k, rho, c = STUFF[stuff]
    deep = math.sqrt(k*rho*c)
    return min(deep, math.sqrt(math.tau/86400)*rho*c*float(metres[0])) if metres else deep


def about(entry):
    """Near infrared, ultraviolet, emissivity and effusivity of a row, and three letters."""
    c = entry['colour']
    own = c.get('samples') or (['nk:'+c['constant']] if 'constant' in c else [])
    held = [pick(entry['name'], band, 'l' if c['basis'] == 'like' else 'm', own) for band in range(3)]
    return [v for v, _ in held]+[effusivity(entry['name'])], ''.join(k for _, k in held)


def pack(near, violet, warm, store):
    n, uv, e = (round(size*v) for size, v in zip(STEPS, (math.sqrt(near), math.sqrt(violet), warm)))
    return n+128*uv+8192*e+524288*min(31, round(store/100))


def number(entry):
    return pack(*about(entry)[0])


def script(entries, first_joint, slot):
    """What dist/substance.js says about it."""
    known = ',\n '.join(f"'{about(e)[1]}'" for e in entries)
    return f'''// What no eye sees of a substance or of a joint (optics/beyond.py): reflectance
// from 800 to 900 nm and from 330 to 380 nm, emissivity from 8 to 14 um and
// thermal effusivity in J/(m2 K s^.5). basis has a letter for each of the first
// three: m measured, l measured on a like material, n published or estimated.
const known=[
 {known}]
export function beyond(id){{
 const at=id<{first_joint}?id:sheet.length+id-{first_joint},v=(sheet[id]??joints[id-{first_joint}])?.[{slot}]
 if(v===undefined)return
 const part=(from,size)=>Math.floor(v/from)%size
 return{{nir:(part(1,128)/127)**2,uv:(part(128,64)/63)**2,emissivity:part(8192,64)/63,effusivity:part(524288,32)*100,basis:known[at]}}
}}
'''


needles = [f'usgs:{n}' for n in ('Blue_Spruce_DW92-5_needles BECK', 'Engelmann-Spruce_ES-Needls-1', 'Lodgepole-Pine_LP-Needles-1',
                                 'Lodgepole-Pine_LP-Needles-2', 'Lodgepole-Pine_LP-Needles-3', 'Pinon_Pine_ANP92-14A_needle BECK',
                                 'Gray-Pine_CA01-PISA-3_needls')]
# What is no substance: its light, its heat, what stores it, and a word on it.
NATURE = {
    'green leaf': (('m', *leaves), green, 'leaf', 'single leaves of aspen, maple and walnut'),
    'dry grass': (('m', 'usgs:Grass_Golden_Dry_GDS480', 'usgs:Cheatgrass_ANP92-11A BECK'), wood, 'lawn', 'heat of dry wood'),
    'green grass': (('m', 'usgs:Lawn_Grass_GDS91_green BECK'), green, 'lawn', 'a lawn, not a blade'),
    'bark': (('m', 'sbusl:NPV bark new', 'sbusl:NPV bark old'), wood, 'bark', 'heat of dry wood'),
    'conifer needle': (('m', *needles), green, 'leaf', 'needles laid close, spruce and pine'),
    'open water': (('m', 'usgs:Seawater_Open_Ocean_SW2_lwch BECK'), ('m', 'nk:water'), 'water',
                   'still water. Waves carry heat down and store far more'),
    'snow': (('m', 'usgs:Melting_snow_mSnw01a'), WARM['snow'], 'snow', 'melting snow'),
    'human skin': (('m', 'skin:mean'), WARM['skin'], 'skin', 'blood keeps it warm, whatever the tissue stores'),
    'dark hair': (LIT['hair'], WARM['hair'], 'hair', 'an estimate'),
    'cotton cloth': (('m', 'usgs:Cotton_Fabric_GDS437_White'), cloth, 'cotton', 'white and undyed'),
    'white flower petal': (('m', 'usgs:Flower_Petunia-3_White', 'usgs:Flower_Platycodon-2_White'), green, 'leaf', 'petunia and balloon flower'),
    'yellow flower petal': (('m', 'usgs:Flower_Pansy-1_Yellow'), green, 'leaf', 'pansy'),
    'dry soil': (('m', 'sbusl:SOIL dirt'), WARM['soil'], 'soil', 'dry and sandy'),
    'sand': (('m', 'sbusl:SOIL sand', 'usgs:Sand_GrndIsle1_no_oil'), WARM['sand'], 'sand', 'dry'),
    'clear window glass': (('m', 'nk:glassClear'), WARM['glass-clear'], 'glass-clear', 'both faces of a 6 mm pane. The rest goes through, but no heat'),
}


def nature():
    for name, (light, heat, store, word) in NATURE.items():
        near, violet = ([middle(light[1:], b) for b in (0, 1)] if light[0] != 'n' else light[1:])
        warm = heat[1] if heat[0] == 'n' else middle(heat[1:], 2)
        v = [near, violet, warm, effusivity(store)]
        yield [name, *(f'{x:.3f}' for x in v[:3]), round(v[3]), light[0], light[0], heat[0], pack(*v), word]


if __name__ == '__main__':
    with (root/'measured/nature.csv').open('w', newline='') as f:
        table = csv.writer(f, lineterminator='\n')
        table.writerow(['what', 'near infrared', 'ultraviolet', 'emissivity', 'effusivity', 'near infrared is', 'ultraviolet is',
                        'emissivity is', 'packed', 'note'])
        table.writerows(nature())
