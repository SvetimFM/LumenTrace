"""What things are made of: one table for both ray kernels and the interface.

One row is one substance. Adding a row adds a substance everywhere. Ids are
its place in the list, belong to saved scenes and are append-only.

The colour is measured. It is the integral of a reflectance spectrum in
optics/measured (CIE 1931 observer, daylight D65, see optics/colour.py), the
mean of the samples that a row names. A row says so when its samples are only
like the substance, and when there is no measurement at all. Roughness, bevel
and grain are estimates for every row. Sizes are metres and follow the norms
and trade sizes named beside them.

Writes optics/substance-table.h and dist/substance.js. The kernels read the
numbers through aspect(row, slot), in WGSL from the atlas buffer (binding 4).
The styles of facades and the rooms behind them (optics/facade.py) lie in the
same table, behind the substances. The last number of a row holds what no eye
sees: near infrared, ultraviolet and heat (optics/beyond.py).
"""
from pathlib import Path
import csv
import json
import math
import sys

import beyond
import colour
import facade
from composition import data as compositions

root = Path(__file__).resolve().parent
COLUMNS, ROWS, FIRST_BEND, FIRST_JOINT = 64, 256, 128, 192

# Slots of a row. optics/substance.wgsl names them with an @.
SLOTS = {name: i for i, name in enumerate(
    'red green blue rough f0 a b lines dome'.split()
    + [f'band{i}' for i in range(12)]
    + 'bevel age tint.r tint.g tint.b'.split()
    + 'pu pv ju jv bond split joint jtone vary lay edge slope lap wave crest weave'.split()
    + 'g1.u g1.v g1.tone g1.slope g2.u g2.v g2.tone g2.slope g3.u g3.v g3.tone g3.slope sharp'.split()
    + 'ring ringtone ray vein veintone skew stone comp beyond'.split())}
assert len(SLOTS) <= COLUMNS
# A rougher surface has no gloss of its own (lobeOf in optics/substance.wgsl).
GLOSS = .7

libraries = json.loads((root/'measured/libraries.json').read_text())
spectra, constants = {}, {}
for r in list(csv.reader((root/'measured/reflectance.csv').open()))[1:]:
    spectra[r[0]+':'+r[1]] = dict(what=r[2], n=int(r[3]), values=[int(v)/1e4 for v in r[5:]])
for r in list(csv.reader((root/'measured/constants.csv').open()))[1:]:
    constants.setdefault(r[0], dict(what=r[1]))[r[2]] = [float(v) for v in r[3:]]


def seen(*samples):
    return dict(basis='spectrum', samples=samples)


def like(what, *samples):
    return dict(basis='like', what=what, samples=samples)


def metal(name):
    return dict(basis='constants', constant=name, metal=True)


def estimate(rgb, why):
    return dict(basis='none', rgb=rgb, why=why)


table, joints = [], []


def row(name, label, group, colour, rough, comp, family='smooth', ior=1.5, bevel=.003, osm='', **pattern):
    table.append(dict(name=name, label=label, group=group, colour=colour, rough=rough, comp=comp,
                      family=family, ior=ior, bevel=bevel, osm=osm, pattern=pattern))


# What fills the gaps between units. Not a substance that a solid can have.
def joint(name, label, colour):
    joints.append(dict(name=name, label=label, colour=colour))


joint('mortar', 'Grey mortar', seen('klum:C001', 'klum:C002', 'klum:C003'))
joint('lime', 'Lime mortar', like('grey lime plaster', 'klum:I003'))
joint('sand', 'Sand between stones', seen('sbusl:SOIL sand', 'sbusl:SOIL dirt'))
joint('shade', 'An open gap', estimate((.012, .012, .012), 'the inside of a narrow gap'))
joint('beam', 'Old oak beams', like('brown varnished wood', 'klum:L001'))

# units: length and height of one unit with its joint, and the two joints.
def units(length, height, across, along, joint='mortar', jtone=1., bond=.5, split=0., vary=0., lay=0.,
          edge=0., slope=0., lap=0.):
    return dict(pu=length, pv=height, ju=across, jv=along, joint=joint, jtone=jtone, bond=bond, split=split,
                vary=vary, lay=lay, edge=edge, slope=slope, lap=lap)


# Rounded stones that lie as they fell: their size, how much they differ, how
# steep their flanks are and how much of a stone is flank.
def stones(length, height, vary, slope, round=.06):
    return dict(pu=length, pv=height, vary=vary, slope=slope, stone=round)


# Two sizes of grain and one of stains: cells per metre along and across, how
# far the tone swings, and how steep the grain is.
def grain(*bands, sharp=1.):
    out = dict(sharp=sharp)
    for i, band in enumerate(bands, 1):
        for key, v in zip(('u', 'v', 'tone', 'slope'), band):
            out[f'g{i}.{key}'] = v
    return out


row('paint', 'Paint', 'Paint', like('zinc and titanium white pigment',
    'usgs:Zinc_oxide_GDS807_(ZnO)', 'usgs:Titanium_dioxide_GDS798_TiO2'), .8, 'Rutile Silica', bevel=.002)

# Walls. Brick 215 x 65 mm with a 10 mm joint is the size of BS EN 771-1 and
# BS 4729, 203 x 57 mm the modular brick of New York (BIA Technical Note 10).
# Yellow stock brick is laid in Flemish bond, a header between two stretchers.
clay = grain((260, 260, .22, .22), (45, 45, .12, .10), (1.1, .6, .10, 0))
row('brick-red', 'Red brick', 'Walls', seen('slum:B004', 'slum:B013', 'usgs:Brick_GDS350_Dk_Red_Building',
    'usgs:Brick_GDS353_Building_MedRed', 'ecostress:0413UUUBRK', 'ecostress:0097UUUBRK'), .92, 'Kaolinite Silica',
    'masonry', bevel=.004, osm='wall:brick wall:bricks wall:red_brick wall:clay wall:brickwork wall:masonry',
    **units(.225, .075, .010, .010, vary=.22, lay=.012, edge=.006, slope=.7), **clay, tint=(.9, 1.1, 1.15), age=.14)
row('brick-brown', 'Brown brick', 'Walls', seen('usgs:Brick_GDS348_Pave_DkBrwngrey', 'usgs:Brick_GDS347_Paving_Tan',
    'klum:B004'), .92, 'Kaolinite Silica', 'masonry', bevel=.004, osm='wall:brown_brick',
    **units(.213, .067, .010, .010, vary=.24, lay=.012, edge=.005, slope=.7), **clay, tint=(1., 1.05, 1.1), age=.16)
row('brick-stock', 'Yellow stock brick', 'Walls', seen('slum:B014', 'klum:B101'), .92, 'Kaolinite Silica',
    'masonry', bevel=.004, osm='wall:yellow_brick wall:stock_brick',
    **units(.3375, .075, .010, .010, split=.6667, vary=.26, lay=.012, edge=.006, slope=.7), **clay,
    tint=(1., 1.05, 1.15), age=.18)
row('brick-painted', 'Painted brick', 'Walls', seen('slum:B010', 'slum:B012'), .8, 'Rutile Silica',
    'masonry', bevel=.004, osm='wall:painted_brick',
    **units(.225, .075, .010, .010, 'self', .88, vary=.03, lay=.012, edge=.007, slope=.45),
    **grain((260, 260, .03, .10), (45, 45, .04, .06), (.9, .4, .10, 0)), age=.10)
row('concrete-cast', 'Cast concrete', 'Walls', seen('slum:C002', 'slum:C004', 'slum:C008', 'klum:E301', 'klum:E302',
    'klum:E401'), .9, 'Calcite Silica', 'grain', bevel=.008,
    osm='wall:concrete wall:cement wall:reinforced_concrete wall:beton ground:concrete ground:concrete:lanes ground:cement roof:concrete',
    lines=1, **grain((420, 420, .14, .12), (52, 52, .10, .06), (1.5, .45, .20, 0)), age=.18)
# 440 x 215 mm with 10 mm joints, BS EN 771-3.
row('concrete-block', 'Concrete block', 'Walls', seen('usgs:Cinder_Block_GDS356_Lg_Grey', 'ecostress:0432UUUCNC'), .95,
    'Calcite Silica', 'masonry', bevel=.004, osm='wall:cement_block wall:concrete_block wall:concrete_blocks wall:cinder_block wall:breeze_block wall:blocks',
    **units(.45, .225, .010, .010, vary=.10, lay=.006, edge=.004, slope=.5),
    **grain((210, 210, .34, .45), (60, 60, .12, .14), (.9, .5, .10, 0)), age=.14)
row('concrete-panel', 'Precast concrete panel', 'Walls', seen('ecostress:0397UUUCNC', 'klum:E302', 'klum:E303'), .85,
    'Calcite Silica', 'masonry', bevel=.006, osm='wall:concrete_panel wall:concrete_panels wall:precast_concrete wall:prefabricated_concrete ground:concrete:plates',
    **units(3., 3., .015, .015, 'shade', bond=0., vary=.05, edge=.02, slope=.4),
    **grain((420, 420, .08, .08), (40, 40, .05, .03), (1.2, .4, .14, 0)), age=.12)
row('lime-render', 'Lime render', 'Walls', seen('klum:I001', 'klum:I003', 'klum:I104', 'klum:I203'), .95,
    'Calcite Silica', 'grain', bevel=.006, osm='wall:render wall:stucco wall:rendered wall:lime wall:adobe wall:mud wall:roughcast',
    **grain((330, 330, .08, .16), (24, 24, .06, .07), (.95, .32, .20, 0)), tint=(.9, 1.05, 1.2), age=.14)
row('plaster-smooth', 'Smooth plaster', 'Walls', seen('klum:I201', 'klum:I205'), .85, 'Gypsum Silica', 'grain',
    bevel=.004, osm='wall:plaster wall:plastered wall:gypsum wall:drywall',
    **grain((700, 700, .02, .04), (5, 5, .02, .012), (.5, .4, .05, 0)), age=.08)
# Paris: courses of 30 to 45 cm with joints of 3 to 5 mm.
row('limestone', 'Limestone', 'Walls', seen('slum:S004', 'klum:G001', 'klum:G002', 'klum:G003', 'klum:G004'), .85,
    'Calcite Silica', 'masonry', bevel=.005, osm='wall:limestone wall:stone wall:natural_stone wall:portland_stone wall:ashlar ground:stone roof:stone',
    **units(.80, .36, .004, .004, 'lime', .8, vary=.10, edge=.004, slope=.5),
    **grain((380, 380, .08, .08), (26, 26, .06, .04), (.8, .35, .16, 0)), tint=(.9, 1.05, 1.2), age=.12)
row('sandstone', 'Sandstone', 'Walls', seen('slum:S001', 'slum:S003', 'slum:S005', 'klum:J103', 'klum:J106'), .92,
    'Silica', 'masonry', bevel=.006, osm='wall:sandstone',
    **units(.60, .30, .006, .006, 'lime', .8, vary=.18, lay=.008, edge=.006, slope=.6),
    **grain((420, 420, .14, .16), (5, 95, .14, .06), (.8, .4, .14, 0)), tint=(.9, 1.05, 1.25), age=.14)
# Portland brownstone is a red sandstone, sawn into veneer for the row houses.
row('brownstone', 'Brownstone', 'Walls', like('red sandstone', 'klum:J003', 'klum:J004', 'klum:J101', 'klum:J102',
    'klum:J104'), .92, 'Silica', 'masonry', bevel=.008, osm='wall:brownstone',
    **units(.90, .40, .003, .003, 'self', .7, vary=.08, edge=.003, slope=.4),
    **grain((420, 420, .12, .14), (6, 70, .08, .04), (1., .4, .16, 0)), age=.14)
# Crystals of 5 mm in the grey stone and of 10 mm in the red one.
speckle = grain((700, 700, .10, .02), (60, 60, .10, 0), (.7, .7, .06, 0))
row('granite-grey', 'Grey granite', 'Walls', seen('slum:G001', 'slum:G003', 'klum:F003', 'klum:F106'), .42,
    'Silica', 'masonry', ior=1.54, bevel=.003, osm='wall:granite',
    **units(.90, .60, .006, .006, 'shade', 3., bond=0., vary=.06, edge=.002, slope=.5), **speckle, stone=200, age=.10)
row('granite-red', 'Red granite', 'Walls', seen('slum:G005', 'klum:F103', 'klum:F107'), .30, 'Silica', 'masonry',
    ior=1.54, bevel=.003, osm='wall:red_granite',
    **units(.90, .60, .006, .006, 'shade', 3., bond=0., vary=.06, edge=.002, slope=.5), **speckle, stone=100,
    tint=(.8, 1.1, 1.15), age=.10)
row('marble-white', 'White marble', 'Walls', seen('ecostress:0722UUUMBL'), .25, 'Calcite Silica', 'veins', ior=1.58,
    bevel=.003, osm='wall:marble', **units(1.2, .90, .002, .002, 'self', .6, bond=0., vary=.03),
    **grain((900, 900, .03, 0), (3.2, 3.2, .06, 0)), vein=1.7, veintone=-.34, tint=(1.05, 1., .85), age=.06)
row('marble-dark', 'Dark marble', 'Walls', like('polished dark limestone', 'klum:G104', 'klum:G105'), .16,
    'Calcite Silica', 'veins', ior=1.58, bevel=.003, osm='wall:dark_marble',
    **units(1.2, .90, .002, .002, 'self', .6, bond=0., vary=.05),
    **grain((900, 900, .05, 0), (4, 4, .22, 0)), vein=2.1, veintone=1.6, age=.10)
row('travertine', 'Travertine', 'Walls', like('beige limestone', 'slum:S004'), .50, 'Calcite Silica', 'masonry',
    ior=1.58, bevel=.003, osm='wall:travertine', **units(.90, .45, .003, .003, 'self', .6, bond=0., vary=.07),
    **grain((24, 130, .26, .24), (1.3, 24, .26, .03), (.8, .5, .06, 0), sharp=2.), tint=(.9, 1.05, 1.25), age=.08)
row('slate-cladding', 'Slate cladding', 'Walls', seen('warm:Natural slate - anthracite color',
    'warm:Natural slate - purple color', 'ecostress:0680UUUSTO'), .55, 'Silica', 'masonry', ior=1.6, bevel=.003,
    osm='wall:slate wall:shale', **units(.60, .30, .003, .003, 'shade', vary=.24, lay=.006, edge=.003, slope=.6),
    **grain((60, 90, .12, .30), (8, 26, .12, .22)), age=.12)
row('terracotta', 'Terracotta', 'Walls', seen('klum:D301', 'klum:D302', 'klum:D306', 'klum:D307', 'ecostress:0484UUUPOT'),
    .82, 'Kaolinite Silica', 'masonry', bevel=.004, osm='wall:terracotta wall:terra_cotta wall:clay_tiles',
    **units(1.2, .30, .008, .008, 'shade', bond=0., vary=.08, edge=.005, slope=.6),
    **grain((420, 420, .06, .08), (30, 30, .04, .03)), age=.10)
# 95 x 45 mm tiles with 5 mm joints, the usual facade tile of Japan.
row('ceramic-tile', 'Glazed tile', 'Walls', seen('klum:D601'), .22, 'Kaolinite Silica', 'masonry', ior=1.54,
    bevel=.002, osm='wall:tiles wall:tile wall:ceramic wall:ceramic_tiles ground:tiles',
    **units(.10, .05, .005, .005, vary=.09, lay=.022, edge=.0025, slope=.9), **grain((90, 90, .03, .02)), age=.10)
# Boards show 4 inches and overlap by one.
row('clapboard', 'Clapboard', 'Walls', like('lead white house paint', 'usgs:Lead_White_GDS796'), .55,
    'Cellulose', 'siding', bevel=.003, osm='wall:clapboard wall:wood_siding wall:weatherboard wall:siding',
    **units(3.6, .102, .002, .007, 'self', .32, bond=-1., vary=.03, lap=.12), **grain((6, 190, .03, .07)), age=.05)
row('wood-shingle', 'Wood shingle', 'Walls', seen('usgs:Cedar_Shake_GDS358_SlgWeathr', 'usgs:Cedar_Shake_GDS359_MedWeathr',
    'usgs:Cedar_Shake_GDS361_HiWeather'), .95, 'Cellulose', 'shingle', bevel=.004,
    osm='wall:shingle wall:shingles wall:wood_shingles roof:wood roof:wood_shingles roof:wooden roof:shakes',
    **units(.150, .127, .006, .008, 'self', .28, bond=-1., vary=.32, lay=.03, lap=.10),
    **grain((430, 12, .26, .25), (60, 6, .16, .10), (.8, .6, .14, 0)), age=.14)
row('timber-frame', 'Timber frame', 'Walls', seen('klum:I001', 'klum:I205'), .92, 'Calcite Silica', 'masonry',
    bevel=.006, osm='wall:timber_framing wall:timber_frame wall:half_timbered',
    **units(1.05, 1.30, .17, .19, 'beam', bond=0., vary=.05, edge=.012, slope=.6),
    **grain((330, 330, .05, .10), (20, 20, .05, .06), (.9, .4, .10, 0)), age=.10)
row('vinyl-siding', 'Vinyl siding', 'Walls', seen('usgs:Plastic_PVC_GDS338_White', 'usgs:Plastic_Vinyl_GDS372_White'),
    .48, 'Polymer Polyethylene Cellulose', 'siding', ior=1.54, bevel=.003, osm='wall:vinyl wall:vinyl_siding wall:pvc wall:plastic',
    **units(3.66, .102, .002, .005, 'self', .42, bond=-1., lap=.10), **grain((6, 300, .01, .05)), age=.04)
# 76 mm waves, 19 mm deep (BS 3083).
row('corrugated-steel', 'Corrugated steel', 'Walls', seen('usgs:Sheet_Metal_GDS352_crg_Galvn', 'ecostress:0525UUUSTLb',
    'ecostress:0526UUUSTLa'), .48, 'Zinc Iron', 'relief', ior=2., bevel=.001,
    osm='wall:corrugated_iron wall:corrugated_metal wall:tin wall:metal_sheet roof:tin roof:corrugated_iron roof:metal_sheet roof:metal_sheets',
    wave=.076, crest=.78, **grain((90, 90, .10, 0), (12, 12, .08, 0), (1.3, .35, .22, 0)), age=.12)
row('steel-painted', 'Painted steel', 'Metals', seen('slum:Z005'), .38, 'Iron', bevel=.002,
    osm='wall:steel wall:metal wall:iron wall:metal_cladding roof:steel ground:metal ground:metal_grid', age=.06)
brushed = grain((7, 2600, 0, .05))
row('stainless-steel', 'Stainless steel', 'Metals', metal('stainless'), .28, 'Iron', 'brushed', bevel=.0015,
    osm='wall:stainless_steel', **brushed)
row('aluminium', 'Aluminium', 'Metals', metal('aluminium'), .36, 'Aluminium Iron', 'brushed', bevel=.0015,
    osm='wall:aluminium wall:aluminum roof:aluminium roof:aluminum', **brushed)
row('composite-panel', 'Composite panel', 'Walls', seen('usgs:Painted_Aluminum_GDS333_LgGr', 'warm:Aluminum - grey painting'),
    .34, 'Aluminium Iron', 'masonry', bevel=.002, osm='wall:cladding wall:composite wall:panel wall:panels wall:eternit wall:fibre_cement',
    **units(1.25, 1.25, .012, .012, 'shade', bond=0., vary=.03, lay=.002, edge=.003, slope=.8), age=.08)
row('corten', 'Weathering steel', 'Metals', like('rusted steel', 'usgs:Rusted_Tin_Can_GDS378_MV99-6'), .92, 'Iron',
    'grain', bevel=.002, osm='wall:corten wall:rust', **grain((330, 330, .26, .30), (26, 26, .22, .10), (1.5, .3, .34, 0)),
    tint=(.85, 1.1, 1.2), age=.12)
row('copper', 'Copper', 'Metals', metal('copper'), .30, 'Copper', 'brushed', bevel=.0015, osm='wall:copper', **brushed)
row('copper-patina', 'Copper, green', 'Metals', seen('ecostress:0692UUUCOP'), .88, 'Copper', 'grain', bevel=.002,
    osm='wall:copper_patina roof:copper', **grain((260, 260, .10, .12), (18, 18, .12, .03), (1.7, .25, .30, 0)),
    tint=(1.3, .9, 1.), age=.10)
row('bronze', 'Bronze', 'Metals', metal('Cu-Zn-Querry-Cu90Zn10'), .38, 'Copper', 'brushed', bevel=.002, osm='wall:bronze',
    **grain((60, 60, .10, .04), (7, 7, .10, .02)))
row('brass', 'Brass', 'Metals', metal('Cu-Zn-Querry-Cu70Zn30'), .24, 'Copper', 'brushed', bevel=.0015, osm='wall:brass', **brushed)
# Paris roofs: sheets 65 cm wide between battens of 40 mm, 2 m long.
row('zinc', 'Zinc roof', 'Metals', seen('warm:Zinc - natural', 'sbusl:roof metal zinc old'), .52, 'Zinc Iron', 'seam',
    ior=2., bevel=.002, osm='roof:zinc roof:metal wall:zinc',
    **units(.65, 2., .040, .004, 'self', .74, bond=0., vary=.08, edge=.012, slope=-1.4),
    **grain((40, 40, .06, .012), (6, 6, .08, .02), (.9, .35, .18, 0)), age=.12)
# Bays of 60 cm between rolls of 45 mm (Lead Sheet Training Academy).
row('lead', 'Lead sheet', 'Metals', seen('slum:Z007', 'warm:Lead - natural'), .62, 'Lead Iron', 'seam', ior=1.9,
    bevel=.004, osm='roof:lead wall:lead',
    **units(.60, 2.2, .030, .005, 'self', .78, bond=0., vary=.10, edge=.026, slope=-1.),
    **grain((30, 30, .06, .05), (5, 5, .10, .05), (.9, .35, .22, 0)), age=.12)
row('gold', 'Gold leaf', 'Metals', metal('gold'), .26, 'Gold', 'brushed', bevel=.001, osm='wall:gold roof:gold',
    **grain((260, 260, 0, .05), (12, 12, .05, .03)))
row('chrome', 'Chrome', 'Metals', metal('chromium'), .07, 'Chromium', bevel=.0015, osm='wall:chrome')
row('cast-iron', 'Cast iron', 'Metals', seen('slum:Z008'), .62, 'Iron', 'grain', bevel=.003, osm='wall:cast_iron',
    **grain((420, 420, .12, .20), (30, 30, .08, .05), (1.2, .5, .14, 0)), age=.10)
# Two faces of a clean pane. What is behind them is not a colour of the glass.
row('glass-clear', 'Clear glass', 'Glass', dict(basis='constants', constant='glassClear', pane=.006), .02, 'Silica',
    ior=1.52, bevel=.001, osm='wall:glass roof:glass')
row('glass-tinted', 'Tinted glass', 'Glass', dict(basis='constants', constant='glassGrey', pane=.006), .02, 'Silica',
    ior=1.52, bevel=.001, osm='wall:mirror wall:tinted_glass')
# 190 x 190 mm with 10 mm joints, EN 1051-1.
row('glass-block', 'Glass block', 'Glass', dict(basis='constants', constant='glassLowIron', pane=.016), .10, 'Silica',
    'masonry', ior=1.52, bevel=.002, osm='wall:glass_block wall:glass_blocks wall:glass_brick',
    **units(.20, .20, .010, .010, bond=0., vary=.10, lay=.020, edge=.030, slope=.35), **grain((16, 16, 0, .16)))

# Roofs. A course is as high as the part of a tile that stays visible.
row('pantile', 'Clay pantile', 'Roofs', seen('sbusl:roof tile red', 'warm:Ceramic tile - orange color'), .88,
    'Kaolinite Silica', 'tile', bevel=.004, osm='roof:roof_tiles roof:tile roof:tiles roof:clay_tile roof:clay_tiles roof:pantile roof:clay roof:terracotta roof:brick',
    **units(.203, .267, .004, .014, 'self', .30, bond=0., vary=.26, lay=.02, lap=.12), wave=.203, crest=.80, skew=.16,
    **grain((300, 300, .12, .14), (20, 20, .10, .05), (.8, .8, .18, 0)), tint=(.85, 1.15, 1.2), age=.14)
row('plain-tile', 'Plain clay tile', 'Roofs', seen('slum:R004', 'slum:R010', 'slum:R012', 'slum:R013'), .9,
    'Kaolinite Silica', 'tile', bevel=.004, osm='roof:plain_tile roof:plain_tiles',
    **units(.168, .100, .003, .008, 'self', .30, vary=.30, lay=.03, lap=.13),
    **grain((300, 300, .12, .14), (30, 30, .10, .05), (.8, .8, .20, 0)), tint=(.85, 1.15, 1.2), age=.14)
row('concrete-tile', 'Concrete roof tile', 'Roofs', seen('warm:Concrete tile - brown color',
    'sbusl:roof concrete_tile gray new roof'), .92, 'Calcite Silica', 'tile', bevel=.004, osm='roof:concrete_tile roof:concrete_tiles roof:eternit roof:asbestos roof:fibre_cement',
    **units(.300, .345, .004, .012, 'self', .34, bond=0., vary=.08, lap=.07), wave=.150, crest=.55,
    **grain((420, 420, .16, .18), (26, 26, .08, .04), (.8, .8, .18, 0)), age=.14)
# J-type 53A: 265 mm wide and 235 mm of each course to see, JIS A 5208.
row('kawara', 'Japanese roof tile', 'Roofs', like('smooth grey roof ceramic', 'klum:D602', 'klum:D603', 'klum:D604'),
    .40, 'Kaolinite Silica', 'tile', ior=1.6, bevel=.004, osm='roof:kawara',
    **units(.265, .235, .006, .014, 'self', .30, bond=0., vary=.12, lay=.02, lap=.14), wave=.265, crest=.62, skew=.22,
    **grain((300, 300, .06, .05), (16, 16, .06, .02), (.8, .8, .12, 0)), age=.10)
# 500 x 250 mm slates, 200 mm of each visible, EN 12326-1.
row('slate-roof', 'Slate roof', 'Roofs', seen('warm:Natural slate - anthracite color', 'ecostress:0680UUUSTO'), .55,
    'Silica', 'tile', ior=1.6, bevel=.003, osm='roof:slate roof:slates roof:natural_slate',
    **units(.250, .200, .003, .006, 'self', .34, vary=.26, lay=.03, lap=.04),
    **grain((60, 90, .10, .16), (8, 26, .10, .10), (.7, .7, .10, 0)), age=.12)
# Tabs of 305 mm, 143 mm of each course visible.
row('asphalt-shingle', 'Asphalt shingle', 'Roofs', seen('usgs:Asphalt_Shingle_GDS366_Tan',
    'usgs:Asphalt_Shingle_GDS367_DkGry', 'usgs:Asphalt_Shingle_GDS368_Lgray'), .98, 'Bitumen Cellulose', 'shingle',
    bevel=.004, osm='roof:asphalt_shingle roof:asphalt_shingles roof:shingle roof:shingles roof:bitumen_shingle',
    **units(.305, .143, .007, .006, 'self', .40, vary=.24, lap=.02),
    **grain((650, 650, .55, .22), (60, 60, .16, .06), (.6, .6, .12, 0)), tint=(1.1, 1., .9), age=.16)
row('bitumen', 'Bitumen felt', 'Roofs', seen('warm:Bitumen membrane - black color', 'usgs:Roofing_Felt_GDS377_Black',
    'usgs:Tar_Paper_GDS285B_Weath_Blk'), .92, 'Bitumen Cellulose', 'grain', bevel=.006,
    osm='roof:bitumen roof:tar_paper roof:asphalt roof:tar roof:roofing_felt roof:rubber wall:tar_paper',
    **units(1., 8., .024, .010, 'self', .85, vary=.12), **grain((520, 520, .30, .14), (9, 9, .16, .05), (.5, .5, .30, 0)), age=.16)
row('roof-gravel', 'Roof gravel', 'Roofs', seen('sbusl:roof gravel gray old'), .98, 'Calcite Silica', 'stones', bevel=.01,
    osm='roof:gravel roof:pebbles', **stones(.024, .020, 1.2, .55),
    **grain((300, 300, .14, .10), (9, 9, .16, 0), (.6, .6, .22, 0)), age=.12)
# Pans of 430 mm between seams of 25 mm.
row('standing-seam', 'Standing seam roof', 'Roofs', like('weathered bare aluminium', 'slum:Z006'), .40, 'Aluminium Iron',
    'seam', bevel=.002, osm='roof:standing_seam roof:metal_tiles roof:sheet_metal',
    **units(.43, 12., .010, .002, 'self', .55, bond=0., vary=.05, edge=.012, slope=-1.6),
    **grain((5, 5, .04, .012), (1.2, .5, .10, 0)), age=.10)
row('thatch', 'Thatch', 'Roofs', like('dry common reed', 'usgs:P.aus._DWO-3-DEL-2d_dryNPV.a', 'usgs:P.austr._DWO-3-DEL-2a_stems',
    'usgs:P.austr._DWO-3-DEL-2c_stem.a'), 1., 'Cellulose', 'grain', bevel=.05, osm='roof:thatch roof:straw roof:reed roof:palm_leaves roof:bamboo',
    **grain((420, 14, .60, .50), (70, 4, .30, .22), (.7, 1.8, .24, 0)), tint=(.95, 1., 1.15), age=.16)
row('sedum', 'Green roof', 'Roofs', like('dry and green grass', 'usgs:Grass_dry.5+.5green_AMX28 BECK'), 1., 'Cellulose', 'grain',
    bevel=.03, osm='roof:grass roof:plants roof:sedum roof:green_roof wall:plants wall:grass',
    **grain((150, 150, .80, .60), (26, 26, .50, .35), (1.4, 1.4, .40, 0), sharp=1.4), tint=(1.15, .85, 1.), age=.12)
row('roof-membrane', 'Roof membrane', 'Roofs', seen('slum:V002'), .60, 'Polymer Polyethylene Cellulose', 'grain', ior=1.54, bevel=.01,
    osm='roof:membrane roof:plastic roof:pvc roof:acrylic_glass roof:fabric roof:synthetic',
    **units(2., 20., .020, .010, 'self', .86, bond=0., vary=.04), **grain((8, 8, .06, .02), (.5, .5, .20, 0)), age=.08)

# Ground.
stone = 'Calcite Silica'
row('asphalt-new', 'New asphalt', 'Ground', seen('sbusl:road asphalt new'), .95, 'Bitumen Cellulose', 'stones', bevel=.01,
    osm='ground:asphalt', lines=1, **stones(.0095, .0085, .85, .30), **grain((420, 420, .22, .16), (34, 34, .10, .05), (.5, .5, .14, 0)), age=.18)
row('asphalt-worn', 'Worn asphalt', 'Ground', seen('sbusl:road asphalt old'), .95, 'Bitumen Cellulose', 'stones', bevel=.01,
    osm='ground:paved ground:chipseal ground:bitmac ground:tarmac', lines=1, **stones(.0115, .0100, 1.15, .22),
    **grain((420, 420, .24, .14), (22, 22, .12, .05), (.6, .6, .20, 0)), age=.22)
# 750 x 600 mm flags, BS EN 1339.
row('paving-slab', 'Paving slabs', 'Ground', seen('sbusl:sidewalk concrete old'), .92, stone, 'masonry', bevel=.006,
    osm='ground:paving_stones ground:slabs ground:paving_slabs ground:flagstones roof:slabs',
    **units(.75, .60, .006, .006, 'mortar', .55, vary=.14, lay=.006, edge=.005, slope=.5),
    **grain((330, 330, .22, .18), (30, 30, .10, .04), (.8, .8, .18, 0)), age=.18)
# Ten centimetre cubes, the paving of Paris.
row('granite-sett', 'Granite setts', 'Ground', seen('slum:G002'), .72, 'Silica', 'masonry', ior=1.54, bevel=.012,
    osm='ground:sett ground:sett:flattened ground:cobblestone:flattened',
    **units(.112, .112, .012, .012, 'sand', .45, vary=.30, lay=.05, edge=.020, slope=.9),
    **grain((230, 230, .12, .12), (80, 80, .12, .06), (.8, .8, .16, 0)), stone=200, age=.16)
row('cobble', 'Cobblestones', 'Ground', like('river stones in concrete', 'klum:K002', 'klum:K004', 'klum:K009', 'klum:K010'),
    .75, 'Silica', 'stones', ior=1.54, bevel=.02, osm='ground:cobblestone ground:unhewn_cobblestone ground:pebblestone ground:rock',
    **stones(.130, .115, 1.1, .75),
    **grain((230, 230, .22, .08), (40, 40, .20, .08), (.8, .8, .16, 0)), tint=(1.1, 1., .95), age=.14)
# Euganean trachyte, dressed into masegni of 30 to 40 by 60 to 90 cm.
row('trachyte', 'Trachyte (masegni)', 'Ground', seen('igneous:trachyte'), .75, 'Silica', 'masonry', ior=1.54, bevel=.008,
    osm='ground:trachyte ground:masegni', **units(.72, .36, .006, .007, 'mortar', .5, vary=.20, lay=.014, edge=.010, slope=.6),
    **grain((210, 210, .35, .16), (36, 36, .14, .08), (.8, .8, .18, 0), sharp=1.4), age=.14)
row('brick-paving', 'Brick paving', 'Ground', seen('usgs:Brick_GDS349_Paving_Red', 'sbusl:sidewalk brick new'), .92,
    'Kaolinite Silica', 'masonry', bevel=.006, osm='ground:bricks ground:brick ground:paving_stones:brick ground:clinker',
    **units(.203, .103, .003, .003, 'sand', .45, vary=.26, lay=.02, edge=.006, slope=.7), **clay, tint=(.9, 1.1, 1.15), age=.14)
row('gravel', 'Gravel', 'Ground', seen('sbusl:SOIL gravel GRAVEL'), .98, 'Silica', 'stones', bevel=.02,
    osm='ground:gravel ground:pebbles', **stones(.019, .016, 1.3, .6),
    **grain((260, 260, .16, .12), (14, 14, .18, .06), (.7, .7, .18, 0)), age=.12)
row('compacted', 'Compacted gravel', 'Ground', like('packed soil', 'sbusl:SOIL soil soil'), .98, 'Silica', 'grain', bevel=.02,
    osm='ground:compacted ground:fine_gravel ground:unpaved ground:hard ground:laterite',
    **grain((230, 230, .55, .50), (62, 62, .30, .25), (.8, .8, .22, 0), sharp=1.5), age=.14)
row('sand', 'Sand', 'Ground', seen('sbusl:SOIL sand', 'usgs:Sand_GrndIsle1_no_oil'), .98, 'Silica', 'grain', bevel=.05,
    osm='ground:sand ground:beach ground:salt', **grain((900, 900, .45, .16), (3, 11, .05, .30), (.5, .5, .12, 0)), age=.10)
row('soil', 'Soil', 'Ground', seen('sbusl:SOIL dirt'), 1., 'Silica', 'grain', bevel=.03,
    osm='ground:ground ground:dirt ground:earth ground:mud ground:soil ground:clay ground:woodchips roof:earth',
    **grain((240, 240, .55, .60), (38, 38, .40, .50), (.9, .9, .30, 0)), age=.14)
row('lawn', 'Lawn', 'Ground', seen('usgs:Lawn_Grass_GDS91_green BECK'), 1., 'Cellulose', 'grain', bevel=.03,
    osm='ground:grass ground:grass_paver ground:artificial_turf',
    **grain((420, 80, .85, .70), (48, 48, .45, .40), (.7, .7, .32, 0)), tint=(1.2, 1., .8), age=.12)
row('tartan', 'Running track', 'Ground', like('red road paint', 'sbusl:paint red new medium'), .95, 'Polymer Polyethylene Cellulose', 'grain',
    bevel=.01, osm='ground:tartan ground:acrylic ground:rubber ground:polyurethane', **grain((380, 380, .30, .35), (.6, .6, .08, 0)), age=.06)
# Boards of 140 mm with gaps of 5 mm.
row('decking', 'Decking', 'Ground', like('weathered redwood', 'sbusl:NPV wood redwood'), .92, 'Cellulose', 'wood', bevel=.004,
    osm='ground:wood ground:planks ground:decking ground:boardwalk',
    **units(3.6, .145, .004, .005, 'shade', bond=-1., vary=.22, lay=.006, edge=.004, slope=.8),
    **grain((8, 420, .26, .22), (1.6, 40, .16, 0), (.7, .7, .12, 0)), ring=.0042, ringtone=.26, age=.14)
# Blisters at 60 mm, JIS T 9251.
row('tactile-paving', 'Tactile paving', 'Ground', like('yellow road paint', 'sbusl:paint yellow new thick'), .88, stone,
    'relief', bevel=.006, osm='ground:tactile_paving', pu=.06, pv=.06, dome=.0165, slope=.9,
    **grain((330, 330, .10, .08), (.8, .8, .14, 0)), age=.06)

# Wood. A board shows the rings of the log that it was sawn from.
board = units(1.8, .14, .0005, .0006, 'self', .35, bond=-1., vary=.16)
fibre = grain((6, 900, .16, .05), (1.4, 60, .10, 0))
row('oak', 'Oak', 'Wood', estimate((.42, .26, .13), 'oiled oak'), .45, 'Cellulose', 'wood', osm='wall:oak', **board, **fibre,
    ring=.0030, ringtone=.34, ray=.24, age=.12)
row('walnut', 'Walnut', 'Wood', estimate((.13, .075, .042), 'oiled walnut'), .42, 'Cellulose', 'wood', osm='wall:walnut', **board, **fibre,
    ring=.0040, ringtone=.46, ray=.10, age=.14)
row('pine', 'Pine', 'Wood', seen('ecostress:0410UUUWOD', 'usgs:Wood_Beam_GDS363_Nw_Pine_2X4'), .55, 'Cellulose', 'wood',
    osm='wall:wood wall:timber wall:wooden wall:log wall:logs', **board, **fibre, ring=.0044, ringtone=.42, tint=(.7, 1., 1.6), age=.12)
row('beech', 'Beech', 'Wood', estimate((.55, .35, .20), 'varnished beech'), .42, 'Cellulose', 'wood', osm='wall:beech', **board, **fibre,
    ring=.0030, ringtone=.14, ray=.26, age=.08)
row('teak', 'Teak', 'Wood', estimate((.30, .17, .085), 'oiled teak'), .50, 'Cellulose', 'wood', osm='wall:teak', **board, **fibre,
    ring=.0036, ringtone=.30, ray=.08, age=.12)
row('plywood', 'Plywood', 'Wood', seen('usgs:Plywood_GDS365_Fresh_Pine'), .60, 'Cellulose', 'wood', osm='wall:plywood',
    **units(2.44, 1.22, .002, .002, 'self', .35, bond=0., vary=.05), **grain((4, 600, .14, .05), (1.1, 22, .12, 0)),
    ring=.019, ringtone=.30, tint=(.85, 1.05, 1.3), age=.10)

# Things.
row('terrazzo', 'Terrazzo', 'Things', like('its marble, granite and concrete', 'ecostress:0722UUUMBL', 'slum:G005', 'slum:C004'), .18,
    'Calcite Silica', 'grain', ior=1.55, osm='ground:terrazzo', **stones(.0130, .0115, 1.5, 0, .02),
    **grain((160, 160, .16, 0), (30, 30, .08, 0)), age=.06)
row('porcelain', 'Porcelain', 'Things', like('white china clay', 'usgs:Kaolinite_CM9'), .10, 'Kaolinite Silica', ior=1.54, bevel=.004, age=.03)
row('linoleum', 'Linoleum', 'Things', estimate((.25, .235, .20), 'marbled linoleum'), .48, 'Polymer Polyethylene Cellulose', 'grain',
    osm='ground:linoleum', **grain((500, 500, .05, .04), (22, 60, .20, 0)), age=.10)
row('wool-carpet', 'Carpet', 'Things', like('nylon carpet', 'usgs:Nylon_Carpet_GDS535_LtBrown', 'usgs:Nylon_Carpet_GDS536_Gry_Pile'), 1.,
    'Protein', 'grain', bevel=.01, osm='ground:carpet', **grain((330, 330, .55, .70), (36, 36, .14, .10)), age=.10)
row('cotton', 'Cotton', 'Textiles', seen('usgs:Cotton_Fabric_GDS437_White'), 1., 'Cellulose', 'weave', bevel=.01,
    **units(.0007, .0007, .00007, .00007, 'self', .4, vary=.10, edge=.00035, slope=.7), weave=2, **grain((30, 30, .04, .10)), age=.06)
row('linen', 'Linen', 'Textiles', like('cream terry cloth', 'usgs:Terrycloth_Fabric_GDS537_Yel'), 1., 'Cellulose', 'weave', bevel=.01,
    **units(.0011, .0011, .00015, .00015, 'self', .35, vary=.26, edge=.00055, slope=.7), weave=2, **grain((14, 700, .12, .05), (700, 14, .12, .05)), age=.10)
row('felt', 'Felt', 'Textiles', estimate((.21, .21, .205), 'grey wool felt'), 1., 'Protein', 'grain', bevel=.008,
    **grain((600, 600, .22, .25), (40, 40, .08, .05)), age=.10)
row('denim', 'Denim', 'Textiles', estimate((.045, .075, .16), 'washed indigo denim'), 1., 'Cellulose', 'weave', bevel=.008,
    **units(.0009, .0006, .0001, .0001, 'self', .5, bond=.3333, vary=.55, edge=.00035, slope=.6), weave=3, **grain((12, 60, .24, .04)),
    tint=(1.2, 1.1, .8), age=.14)
row('silk', 'Silk', 'Textiles', estimate((.62, .55, .42), 'undyed silk'), .38, 'Protein', 'weave', ior=1.54, bevel=.006,
    **units(.00025, .00025, .00001, .00001, 'self', .6, vary=.05, edge=.00012, slope=.5), weave=2, age=.05)
hide = grain((420, 420, .10, .32), (36, 36, .10, .08), (3, 3, .12, 0))
row('leather-brown', 'Brown leather', 'Textiles', estimate((.19, .095, .052), 'tanned hide'), .50, 'Protein', 'grain', bevel=.006, **hide, age=.12)
row('leather-black', 'Black leather', 'Textiles', estimate((.046, .044, .043), 'dyed hide'), .42, 'Protein', 'grain', bevel=.006, **hide, age=.12)
row('paper', 'Paper', 'Things', like('white spunbonded sheet', 'usgs:Plastic_Tyvek_GDS369_White'), .92, 'Cellulose', 'grain', bevel=.0005,
    **grain((900, 900, .03, .03)), age=.04)
row('cardboard', 'Cardboard', 'Things', seen('usgs:Cardboard_GDS371_Brn_Corgted'), .92, 'Cellulose', 'grain', bevel=.002,
    **grain((260, 14, .05, .05), (500, 500, .08, .05)), age=.08)
row('plastic-gloss', 'Glossy plastic', 'Things', seen('usgs:Plastic_HDPE_GDS384_Wht_Opaq'), .14, 'Polymer Polyethylene Cellulose', ior=1.54, bevel=.003)
row('plastic-matte', 'Matte plastic', 'Things', seen('usgs:Plastic_HDPE_GDS373_Grey_Bag'), .60, 'Polymer Polyethylene Cellulose', 'grain', ior=1.54,
    bevel=.003, **grain((900, 900, .02, .10)))
row('rubber', 'Rubber', 'Things', seen('ecostress:0833UUURBR', 'warm:EPDM membrane - black color'), .82, 'Polymer Polyethylene Cellulose', 'grain',
    ior=1.52, bevel=.005, **grain((600, 600, .08, .10)), age=.08)
row('foam', 'Foam', 'Things', seen('usgs:Polystyrene_GDS345_BluInsul'), .95, 'Polymer Polyethylene Cellulose', 'grain', bevel=.004, **grain((420, 420, .06, .22)))
row('rattan', 'Rattan', 'Things', estimate((.42, .26, .12), 'peeled cane'), .55, 'Cellulose', 'weave', bevel=.006,
    **units(.012, .012, .0014, .0014, 'shade', vary=.24, edge=.005, slope=.8), weave=2, **grain((14, 700, .10, .05)), age=.10)
row('cork', 'Cork', 'Things', like('old bark', 'sbusl:NPV bark old'), .92, 'Cellulose', 'grain', bevel=.004, osm='wall:cork',
    **grain((230, 230, .60, .10), (80, 80, .30, 0), sharp=1.8), tint=(.9, 1.05, 1.2), age=.08)
row('chalkboard', 'Chalkboard', 'Things', like('natural slate', 'warm:Natural slate - anthracite color'), .85, 'Silica', 'grain', bevel=.002,
    **grain((800, 800, .06, .03), (2.4, 7, .30, 0), (1.1, .7, .24, 0)))
# A clear coat over the pigment. What has any flakes at all is the body of a vehicle
# and gets dusty (roadDirt).
row('car-paint', 'Car paint', 'Things', like('grey coil coating', 'warm:Steel - grey painting'), .08, 'Polymer Polyethylene Iron', bevel=.004, flake=.001)
row('skin', 'Skin', 'Things', seen('skin:mean'), .48, 'Protein', 'grain', ior=1.4, bevel=.004, **grain((1300, 1300, .05, .12), (40, 40, .08, 0)),
    tint=(.7, 1.1, 1.1), age=.3)
row('hair', 'Hair', 'Things', estimate((.072, .057, .049), 'dark brown hair'), .45, 'Protein', 'grain', ior=1.55, bevel=.01,
    **grain((2600, 9, .50, .50), (260, 7, .30, .20)), age=.4)
row('bread', 'Bread', 'Things', estimate((.46, .26, .11), 'baked crust'), .90, 'Cellulose', 'grain', bevel=.01,
    **grain((230, 230, .25, .35), (34, 34, .40, .12)), tint=(.7, 1.1, 1.4), age=.14)
row('leaf', 'Leaf', 'Things', seen('usgs:Oak_Oak-Leaf-1_fresh'), .50, 'Cellulose', 'grain', ior=1.42, bevel=.0003, **grain((500, 500, .12, .12), (40, 40, .16, .10)), age=.14)
row('bark', 'Bark', 'Things', seen('sbusl:NPV bark new', 'sbusl:NPV bark old'), 1., 'Cellulose', 'grain', bevel=.02,
    **grain((95, 11, .24, .50), (36, 3.6, .34, .80), (3, 1, .16, 0)), age=.14)
# Light finds its way out of ice full of bubbles after about two metres.
row('ice', 'Ice', 'Things', dict(basis='constants', constant='ice', path=2.), .12, 'Water', 'grain', ior=1.31, bevel=.008, osm='ground:ice',
    **grain((60, 60, .06, .04), (7, 7, .14, .08)))
row('snow', 'Snow', 'Things', seen('usgs:Melting_snow_mSnw01a'), 1., 'Water', 'grain', bevel=.05, osm='ground:snow roof:snow',
    **grain((500, 500, .05, .18), (7, 7, .03, .10)))
row('enamel', 'Enamel', 'Things', estimate((.72, .73, .69), 'white vitreous enamel'), .12, 'Silica', ior=1.54, bevel=.003, osm='wall:enamel')
row('mirror', 'Mirror', 'Glass', metal('silver'), .01, 'Silver Copper', bevel=.002)
row('velvet', 'Velvet', 'Textiles', like('polyester pile fabric', 'usgs:Polyester_Pile_GDS435_DkGrn'), 1., 'Protein', 'grain', bevel=.01,
    **grain((420, 420, .35, .40), (16, 16, .30, .20)), age=.08)
row('concrete-polished', 'Polished concrete', 'Things', like('unpolished concrete', 'klum:E401', 'slum:C008'), .24, 'Calcite Silica', 'grain', bevel=.004,
    osm='ground:polished_concrete', **grain((240, 240, .22, 0), (30, 30, .14, .01), (1.1, 1.1, .20, 0)), age=.14)
row('painted-wood', 'Painted wood', 'Wood', like('lead and titanium white', 'usgs:Lead_White_GDS796', 'usgs:Titanium_dioxide_GDS798_TiO2'), .45, 'Cellulose', 'grain',
    bevel=.003, osm='wall:painted_wood', **grain((6, 260, .03, .05)), age=.06)
row('galvanized-steel', 'Galvanized steel', 'Metals', seen('usgs:Sheet_Metal_GDS352_crg_Galvn', 'ecostress:0525UUUSTLb'), .42, 'Zinc Iron', 'grain',
    ior=2., bevel=.0015, osm='wall:galvanized_steel wall:galvanised_steel', **grain((75, 75, .26, .012), (24, 24, .12, 0), sharp=2.), age=.08)
# Fibres under epoxy: graphite seen from a medium of index 1.55.
row('carbon-fibre', 'Carbon fibre', 'Things', dict(basis='constants', constant='graphite', under=1.55), .36, 'Carbon Cellulose', 'weave', ior=1.55, bevel=.002,
    **units(.004, .004, .0001, .0001, 'self', .8, bond=.5, vary=.45, edge=.002, slope=.25), weave=4)
row('wax', 'Wax', 'Things', estimate((.74, .68, .52), 'unbleached beeswax'), .36, 'Polymer Polyethylene Cellulose', 'grain', ior=1.44, bevel=.004,
    **grain((14, 14, .04, .04)))
# Flakes of aluminium between the pigment and the clear coat. flake: the part of the
# colour that they send back as small mirrors do and not as chalk does.
row('metallic-paint', 'Metallic paint', 'Things', like('grey coil coating', 'warm:Steel - grey painting'), .08, 'Polymer Polyethylene Iron', bevel=.004, flake=.7)
# Animals. No colour here is measured, and a skin (solid 26) brings its own. Barbs and
# hairs lie side by side and shine a little: smoother than cloth, rougher than hair.
row('feather', 'Feather', 'Animals', estimate((.21, .19, .17), 'grey brown contour feathers, assumed'), .55, 'Protein', 'grain', ior=1.55, bevel=.002,
    **grain((900, 60, .20, .18), (60, 14, .12, .06)), age=.14)
row('fur', 'Fur', 'Animals', estimate((.23, .15, .09), 'brown coat, assumed'), .62, 'Protein', 'grain', ior=1.55, bevel=.01,
    **grain((1500, 40, .35, .40), (120, 12, .22, .14)), age=.2)
row('hide', 'Hide', 'Animals', estimate((.17, .15, .135), 'dry grey skin of an elephant, assumed'), .68, 'Protein', 'grain', ior=1.45, bevel=.01,
    **grain((420, 420, .16, .30), (60, 60, .14, .14), (6, 6, .12, 0)), age=.12)
row('scale', 'Scales', 'Animals', estimate((.24, .25, .23), 'silver grey fish, assumed'), .32, 'Protein', 'grain', ior=1.56, bevel=.002,
    **grain((340, 340, .18, .16), (40, 40, .12, .05)), age=.16)
row('horn', 'Horn', 'Animals', estimate((.12, .095, .07), 'dark beak, claw or hoof, assumed'), .38, 'Protein', 'grain', ior=1.55, bevel=.002,
    **grain((90, 700, .14, .08), (12, 60, .16, .03)), age=.1)

ids = {r['name']: i for i, r in enumerate(table)}
conductors = [r['name'] for r in table if r['colour'].get('metal') or 'under' in r['colour']]
# A wall keeps its substance in seven bits.
assert len(ids) == len(table) <= FIRST_BEND and FIRST_BEND+2*len(conductors) <= facade.FIRST_ROOM
assert FIRST_JOINT+len(joints) <= facade.FIRST_PART
gaps = {r['name']: FIRST_JOINT+i for i, r in enumerate(joints)}
atoms = [r[0] for r in compositions]


def model(entry):
    """The deep zoom shows the first of these that it can draw."""
    return next(atoms.index(name) for name in entry['comp'].split() if name in atoms)


def mean(rows):
    return [sum(c)/len(c) for c in zip(*rows)]


def surface(c, mu=1.):
    """Reflectance spectrum of the bare material, None for an estimate."""
    if 'samples' in c:
        return mean([spectra[s]['values'] for s in c['samples']])
    if 'constant' not in c:
        return None
    n, k = constants[c['constant']]['n'], constants[c['constant']]['k']
    if 'under' in c:
        # Weighed by the light that a coat of this index lets in and out.
        pass_ = 1-((c['under']-1)/(c['under']+1))**2
        return [pass_**2*colour.conductor(a/c['under'], b/c['under'], mu) for a, b in zip(n, k)]
    if 'pane' in c or 'path' in c:
        out = []
        for nm, a, b in zip(colour.GRID, n, k):
            r = ((a-1)/(a+1))**2
            t = math.exp(-4*math.pi*b*c.get('pane', c.get('path', 0))/(nm*1e-9))
            # All reflections inside a pane, or what comes back out of a volume.
            out.append(r+(1-r)**2*r*t*t/(1-r*r*t*t) if 'pane' in c else t)
        return out
    return [colour.conductor(a, b, mu) for a, b in zip(n, k)]


def share(p):
    """How much of an area is joint."""
    if not p.get('ju'):
        return 0.
    across = p['ju']*(2 if p['split'] else 1)/p['pu']
    return 1-(1-across)*(1-p['jv']/p['pv'])


def names(samples):
    """What was measured, said once for all samples of one kind."""
    what = dict.fromkeys(spectra[s]['what'].split(',')[0] for s in samples)
    return ', '.join(w if w[1].isupper() else w[0].lower()+w[1:] for w in what)


def provenance(c):
    if c['basis'] == 'none':
        return 'Not measured. Estimated colour of '+c['why'], ''
    if c['basis'] == 'constants':
        return 'Measured optical constants: '+constants[c['constant']]['what'].lower()+' ('+libraries['nk']['title']+')', libraries['nk']['licence']
    held = list(dict.fromkeys(s.split(':')[0] for s in c['samples']))
    n = sum(spectra[s]['n'] for s in c['samples'])
    text = ('Measured on a like material, '+c['what'] if c['basis'] == 'like' else 'Measured: '+names(c['samples']))
    text += f' ({n} sample'+('s' if n > 1 else '')+', '+' and '.join(libraries[k]['title'] for k in held)+')'
    return text, ', '.join(dict.fromkeys(libraries[k]['licence'] for k in held))


def short(v):
    """Five digits, so that both kernels and the file agree on every bit."""
    s = str(int(v)) if v == int(v) else f'{v:.5g}'
    if 'e' in s:
        s = f'{float(s):.8f}'.rstrip('0')
    return '0' if float(s) == 0 else s.replace('0.', '.', 1) if s.startswith(('0.', '-0.')) else s


def trim(line):
    """The digits of a row without the zeros at its end."""
    last = max(i for i, v in enumerate(line) if v)
    return [short(v) for v in line[:last+1]]


ANGLES = [math.cos(math.radians(a)) for a in [*range(0, 86, 2), 85]]


def bends(entry):
    """How the curve of a metal bends towards grazing angles: a and b of
    colour.grazing(), each in a row that is read like a colour. At an absorption
    edge a band between two of the three colours follows neither of them."""
    exact = [surface(entry['colour'], mu) for mu in ANGLES]
    colours = [colour.rgb(e) for e in exact]
    places = [('red green blue'.split()[i], [e[i] for e in colours]) for i in range(3)]
    places += [(f'band{i}', [colour.average(e, nm) for e in exact]) for i, nm in enumerate(colour.BANDS)]
    a, b = [0.]*COLUMNS, [0.]*COLUMNS
    for name, held in places:
        a[SLOTS[name]], b[SLOTS[name]] = colour.grazing(held[0], list(zip(ANGLES, held)))
    return a, b


def numbers(entry):
    """One row of the kernels' table."""
    c, line = entry['colour'], [0.]*COLUMNS

    def put(name, value):
        # Flakes in a paint and the lean of a wave never meet: only what has waves reads its lean.
        if name == 'flake':
            name, value = 'skew', -value
        line[SLOTS[name]] = value
    spectrum = surface(c)
    rgb = list(c['rgb']) if spectrum is None else colour.rgb(spectrum)
    for i, v in enumerate(rgb):
        line[i] = v
    # Without a measurement a still infers its bands from the colour, as it
    # does for everything that is not a substance.
    held = [colour.dot(colour.response(nm), rgb) for nm in colour.BANDS] if spectrum is None else colour.bands(spectrum, rgb)
    for i, v in enumerate(held):
        line[SLOTS['band0']+i] = v
    put('beyond', beyond.number(entry))
    if 'comp' not in entry:
        return line
    # What the deep zoom finds in something that moves. What stands says it itself.
    put('comp', model(entry))
    put('rough', entry['rough'])
    put('bevel', entry['bevel'])
    put('f0', ((entry['ior']-1)/(entry['ior']+1))**2)
    if entry['name'] in conductors:
        # A conductor reflects all that it returns. Above 1, f0 is the first of
        # its two rows in bends().
        put('f0', FIRST_BEND+2*conductors.index(entry['name']))
    elif entry['rough'] < GLOSS:
        # The same curve carries the exact equations for glass, water and resin.
        for name, v in zip('ab', colour.grazing(line[SLOTS['f0']], [(mu, colour.conductor(entry['ior'], 0, mu)) for mu in ANGLES])):
            put(name, v)
    tint = (1., 1., 1.)
    for key, v in entry['pattern'].items():
        if key == 'tint':
            tint = v
        elif key == 'joint':
            put('joint', -1 if v == 'self' else gaps[v])
        else:
            put(key, v)
    for channel, v in zip('rgb', tint):
        put('tint.'+channel, v)
    return line


def ink(code):
    """'#aabbcc' as the tenth word of a solid, see tint() in dist/solids.js."""
    channels = [int(code[i:i+2], 16)/255 for i in (1, 3, 5)]
    linear = [c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in channels]
    return 1+sum(round(255*math.sqrt(c))*256**(2-i) for i, c in enumerate(linear))


lines = [numbers(r) for r in table]
curved = [line for name in conductors for line in bends(table[ids[name]])]
faces = facade.table(ids.__getitem__, ink)
fillers = [numbers(r) for r in joints]


def whole(entry, line):
    """The colour of an area of the finished surface, units and joints."""
    j = share(entry['pattern'])
    if not j:
        return line[:3]
    fill = entry['pattern']['joint']
    ink = line if fill == 'self' else fillers[gaps[fill]-FIRST_JOINT]
    return [(1-j)*u+j*entry['pattern']['jtone']*v for u, v in zip(line[:3], ink)]


def emit(out):
    catalogue, osm = [], {}
    for i, (entry, line) in enumerate(zip(table, lines)):
        source, licence = provenance(entry['colour'])
        tags = {}
        for word in entry['osm'].split():
            kind, value = word.split(':', 1)
            assert (kind, value) not in osm, word
            osm[kind, value] = i
            tags.setdefault(kind, []).append(value)
        catalogue.append([entry['name'], entry['label'], entry['group'], [float(short(v)) for v in whole(entry, line)],
                          entry['rough'], int(bool(entry['colour'].get('metal'))), entry['family'], model(entry),
                          entry['colour']['basis'], source, licence, tags, entry['comp'].split()[0]])
    quote = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
    sheet, bent, fill, walls = [['['+','.join('' if v == '0' else v for v in trim(line))+']' for line in block]
                                for block in (lines, curved, fillers, faces.values())]
    js = '''// Generated by optics/substance.py. Ids are the place in this list. They belong
// to saved scenes and are append-only. rgb is linear and the mean of a finished
// area with its joints. basis says how it is known: spectrum (measured),
// like (measured on a like material), constants (computed from measured
// optical constants) or none (estimated). constituent is what most of it
// consists of, composition the closest one that the deep zoom can draw
// (dist/composition.js).
const rows=[
'''
    js += ''.join(' '+quote(r)+',\n' for r in catalogue)
    js += ''']
const names=['name','label','group','rgb','roughness','metal','family','composition','basis','source','licence','osm','constituent']
export const substances=Object.freeze(rows.map((r,id)=>{
 const s={id}
 names.forEach((k,i)=>s[k]=r[i])
 s.metal=!!s.metal
 for(const k in s.osm)Object.freeze(s.osm[k])
 Object.freeze(s.rgb);Object.freeze(s.osm)
 return Object.freeze(s)
}))
const byName=new Map(substances.map(s=>[s.name,s.id])),byTag=new Map()
for(const s of substances)for(const kind in s.osm)for(const v of s.osm[kind])byTag.set(kind+':'+v,s.id)
export const substanceId=name=>byName.get(name)
// The substance of a map tag: building:material (wall), roof:material (roof)
// or surface (ground). undefined if the value does not name one. Paint is 0.
export function fromOsm(kind,value){
 for(const part of String(value??'').toLowerCase().split(';')){
   const id=byTag.get(kind+':'+part.trim().replace(/[\\s-]+/g,'_'))
   if(id!==undefined)return id
 }
}
'''
    js += '''// How the walls of a mapped building are divided (optics/facade.py). Ids are the
// place in this list and append-only as well.
'''
    js += 'export const facadeStyles=Object.freeze('+quote([[name, label] for name, label, _ in facade.styles])+'''.map(([name,label],id)=>Object.freeze({id,name,label})))
export const styleId=name=>facadeStyles.find(s=>s.name===name)?.id
'''
    js += f'// The same numbers as optics/substance-table.h, for binding 4.\nexport const substanceRow={COLUMNS},substanceRows={ROWS}\n'
    js += 'const sheet=[\n '+',\n '.join(sheet)+',\n],bends=[\n '+',\n '.join(bent)+',\n],joints=[\n '+',\n '.join(fill)+',\n],faces={\n '+',\n '.join(f'{k}:{v}' for k, v in zip(faces, walls))+'\n}\n'
    js += beyond.script([*table, *joints], FIRST_JOINT, SLOTS['beyond'])
    js += f'''let packed
export function substanceTable(){{
 if(packed)return packed
 packed=new Float32Array(substanceRow*substanceRows)
 const lay=(row,at)=>row.forEach((v,i)=>packed[at*substanceRow+i]=v)
 sheet.forEach(lay)
 bends.forEach((row,i)=>lay(row,{FIRST_BEND}+i))
 joints.forEach((row,i)=>lay(row,{FIRST_JOINT}+i))
 for(const at in faces)lay(faces[at],at)
 return packed
}}
'''
    (out/'dist/substance.js').write_text(js)
    c = '// Generated by optics/substance.py. SLOTS there names the places in a row.\n'
    c += f'static const float substanceSheet[{ROWS}][{COLUMNS}]={{\n'
    literal = lambda line: '{'+','.join(v+'f'*('.' in v) for v in trim(line))+'},\n'
    c += ''.join(map(literal, lines))
    c += ''.join(f'[{FIRST_BEND+i}]='+literal(line) for i, line in enumerate(curved))
    c += ''.join(f'[{FIRST_JOINT+i}]='+literal(line) for i, line in enumerate(fillers))
    c += ''.join(f'[{at}]='+literal(line) for at, line in faces.items())+'};\n'
    c += 'static inline float aspect(uint32_t row,int slot){return substanceSheet[row][slot];}\n'
    (out/'optics/substance-table.h').write_text(c)


if __name__ == '__main__':
    emit(Path(sys.argv[1]) if len(sys.argv) > 1 else root.parent)
