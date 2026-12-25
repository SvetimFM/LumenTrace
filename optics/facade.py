"""How the walls of buildings are divided: one row of numbers for every style.

optics/facade.wgsl draws a mapped wall (type 1 with the code 5, optics/street.h)
from such a row, in both ray kernels. Adding a row adds a style. Style ids are
the place in the list, belong to saved scenes and are append-only.

All sizes are metres and typical ones: of the building rules and trade sizes of
the time and place that a row names, not of the building that wears it. What is
known of a building, its material, colour, storeys and rooms, comes with the
wall. optics/substance.py packs the rows into the table of substances.
"""
import math

# One row fills a row of the table. @f.name in optics/facade.wgsl reads a slot.
#
# pitch: from window to window where the map gives none, split: windows in each
# of these bays. corner: plain wall at both ends. pier: least wall between two
# windows. wide: most width of a window. middle: that many windows stand close
# together in the middle of the wall, beside them every second one is missing.
# sill and drop: from the floor to the sill, from the head to the next floor.
# tall: most height. fall: how much lower each storey's windows are than those
# below. reveal: how deep the frame lies. arch: shape of the head.
# jamb lintel ledge: borders beside, above and below the window, stand: how far
# they stand out, trim: their substance. base: substance of the wall itself, if
# this part of it is not what the building is made of.
# lights: windows side by side in one opening, mull: the post between them. cols
# rows bar: panes and glazing bars of each, meet: height of a sash's meeting
# rail. frame: its width, paint paint2: two colours, a house has one of them.
# pane: the substance of the glass. coat: what coated glass mirrors more than
# plain glass, below 0 there is none.
# panel: solid part from the bottom up, a door leaf or a stall riser, leaf: its
# colour. shut: share of windows with closed shutters, 0 without shutters.
# rail gap baluster iron: height of a railing, from bar to bar, width of a bar
# (gap 0: a solid parapet), its colour. guard: 1 if every window has one.
# first last: storeys with a balcony along the whole wall, counted from the
# street and from the roof (first -1: all). slab out: its height and depth.
# course proud each: a string course at the floor of the first storey, or of
# every one. cornice eaves dentil: along the top, how far it stands out, from
# tooth to tooth. pilaster depth: posts between the bays. apron: what fills the
# wall above and below a window. seam groove: joints of panels around a bay,
# from joint to joint in rusticated stone. quoin: length of corner stones.
# wave: slope of the ripples in old glass, 0 for float glass. net: share of rooms
# with net curtains, cool: share of rooms with white lamps (all assumed).
# ground: the row below the first floor. door: the row of the bay with the door,
# every: how many bays share one.
NAMES = ('pitch split middle corner pier wide sill drop tall fall reveal centre radius arched jamb lintel ledge stand trim base '
         'lights mull cols rows bar meet frame paint paint2 coat panel leaf shut shutter shutter2 '
         'rail gap baluster iron guard first last slab out course proud each cornice eaves dentil '
         'pilaster depth apron seam groove quoin ground door every pane wave net cool').split()
SLOTS = {'f.'+name: i for i, name in enumerate(NAMES)}
FIRST_ROOM, FIRST_PART, PARTS, FIRST_STYLE, STYLES = 176, 200, 24, 224, 32

plain = dict(pitch=2.7, split=1, corner=.3, pier=.5, wide=1.2, sill=.9, drop=.55, tall=9, reveal=.12, stand=.04, trim=None, base=None,
             lights=1, cols=1, rows=1, bar=.03, frame=.06, paint='#e6e4dc', coat=.008, leaf='#4a4038', iron='#17191b',
             gap=.12, baluster=.018, slab=.16, out=.5, proud=.05, eaves=.05, wave=0, net=.15, cool=.12, depth=.1, apron=None, every=5, pane='glass-clear')

white, cream, bronze, steel, anodised, forest = '#e9e8e2', '#d9d3c1', '#3a332c', '#26292b', '#9b9d9e', '#24392c'

# Below the first floor, and doors. A style names them.
parts = dict(
    door=dict(wide=1.05, sill=0, drop=.5, tall=2.5, reveal=.16, panel=2.05, leaf='#4b3a2a', frame=.05, jamb=.1, lintel=.14),
    grand_door=dict(wide=2.2, sill=0, drop=.45, tall=3.3, reveal=.35, arch='round', panel=2.3, leaf='#23352d', cols=2, bar=.04,
                    frame=.08, paint='#23352d', jamb=.22, lintel=.24, trim='limestone', groove=.34),
    fanlight_door=dict(wide=1.25, sill=0, drop=.4, tall=2.9, reveal=.3, arch='round', panel=2.05, leaf='#1d2126', paint=white,
                       cols=5, bar=.018, frame=.05, jamb=.2, lintel=.2, trim='plaster-smooth', groove=.31),
    glass_door=dict(wide=1.9, sill=0, drop=.55, tall=2.7, reveal=.25, cols=2, frame=.06, bar=.09, paint=steel, jamb=.12, lintel=.2),
    dock_door=dict(wide=2.8, sill=0, drop=.6, tall=3.4, reveal=.3, panel=9, leaf='#6f7672', rows=1, frame=.05, paint=steel, lintel=.25,
                   trim='steel-painted'),
    porch_door=dict(wide=1., sill=.1, drop=.4, tall=2.1, reveal=.08, panel=1.15, leaf='#5b2f21', cols=3, bar=.03, jamb=.12, lintel=.16,
                    trim='painted-wood', paint=white),
    # Rusticated stone, tall openings, a carriage door for each house.
    haussmann_ground=dict(corner=.5, wide=1.7, sill=.45, drop=.5, reveal=.3, cols=2, rows=3, frame=.07, paint=cream, trim='limestone',
                          jamb=.14, lintel=.24, groove=.34, arch='segment', door='grand_door', every=6),
    georgian_ground=dict(corner=.35, wide=1.1, sill=.7, drop=.5, reveal=.12, cols=3, rows=4, bar=.02, meet=.5, paint=white, arch='round',
                         base='plaster-smooth', trim='plaster-smooth', ledge=.07, groove=.31, door='fanlight_door', every=3),
    victorian_ground=dict(corner=.35, wide=1.2, sill=.6, drop=.45, reveal=.12, cols=2, rows=2, meet=.5, paint=white, trim='plaster-smooth',
                          jamb=.16, lintel=.26, ledge=.12, door='door', every=3),
    brownstone_ground=dict(corner=.4, wide=1.05, sill=.7, drop=.5, reveal=.16, cols=1, rows=2, meet=.5, paint=bronze, trim='brownstone',
                           base='brownstone', jamb=.12, lintel=.2, ledge=.12, groove=.4, door='door', every=3),
    prewar_ground=dict(corner=.45, wide=1.5, sill=.7, drop=.5, reveal=.2, cols=3, rows=2, meet=.5, paint=steel, trim='limestone',
                       base='limestone', jamb=.12, lintel=.2, ledge=.1, groove=.45, door='glass_door', every=6),
    shop_ground=dict(corner=.2, pier=.28, wide=9, sill=.35, drop=.75, reveal=.12, cols=2, rows=1, bar=.05, frame=.06, paint=steel,
                     door='glass_door', every=4),
    lobby_ground=dict(corner=.25, pier=.2, wide=9, sill=.08, drop=.5, reveal=.35, cols=2, bar=.05, frame=.06, paint=anodised, coat=.03,
                      door='glass_door', every=5),
    lattice_ground=dict(corner=.12, pier=.14, wide=9, sill=.25, drop=.5, reveal=.12, rail=2.2, guard=1, gap=.085, baluster=.036,
                        iron='#3f2b1d', frame=.05, paint='#3f2b1d', door='door', every=3),
    venice_ground=dict(corner=.5, wide=.85, sill=1.35, drop=.7, tall=1.1, reveal=.25, jamb=.13, lintel=.15, ledge=.13, trim='limestone',
                       rail=1.1, guard=1, gap=.14, baluster=.02, paint=forest, door='door', every=3),
    porch_ground=dict(corner=.4, wide=1.3, sill=.65, drop=.45, reveal=.08, lights=2, mull=.1, cols=2, rows=2, meet=.62, paint=white,
                      trim='painted-wood', jamb=.12, lintel=.16, ledge=.06, door='porch_door', every=3),
    dock_ground=dict(corner=.5, pier=.8, wide=2.4, sill=1.1, drop=.6, reveal=.25, arch='segment', cols=5, rows=4, bar=.03, paint=steel,
                     ledge=.12, trim='limestone', pilaster=.5, door='dock_door', every=3),
)

# What a visitor reads about a style, then its numbers.
styles = [
    ('blank', 'A wall without windows', dict(wide=0)),
    ('punched', 'Single windows', dict(cols=2, ledge=.05, cornice=.14, eaves=.05, door='door', every=5)),
    ('paired', 'Windows in pairs', dict(wide=2., lights=2, mull=.24, cols=1, rows=2, meet=.5, jamb=.12, lintel=.2, ledge=.1, sill=.75,
                                       trim='limestone', course=.18, cornice=.4, eaves=.25, ground='victorian_ground')),
    # Bands of glass, after 1930.
    ('ribbon', 'Bands of windows', dict(pitch=1.6, corner=.15, pier=0, wide=9, sill=.95, drop=.7, reveal=.08, frame=.035, paint=anodised,
                                       coat=.05, seam=.014, cornice=.12, ground='lobby_ground')),
    ('curtain', 'A curtain wall', dict(pitch=1.5, corner=.05, pier=0, wide=9, sill=.12, drop=.8, reveal=.02, frame=.03, paint='#33383b',
                                      pane='glass-tinted', coat=.22, seam=.05, cornice=.1, ground='lobby_ground')),
    # Paris, from the rules of 1859: tall casements down to the floor, guards of
    # cast iron, a balcony along the second storey and below the roof.
    ('haussmann', 'A Haussmann front', dict(wave=0.004, net=0.35, cool=0.05, corner=.45, wide=1.25, sill=.1, drop=.52, reveal=.24, cols=2, rows=3, bar=.03, frame=.07,
                                           paint=cream, paint2=white, trim='limestone', jamb=.17, lintel=.24, stand=.05, rail=.95, gap=.11,
                                           baluster=.022, guard=1, first=2, last=2, slab=.2, out=.6, course=.16, proud=.1, each=1,
                                           cornice=.6, eaves=.5, dentil=.26, quoin=.6, ground='haussmann_ground')),
    # London before 1840: sashes of six over six, set back by half a brick as the
    # Building Act of 1774 asks, lower with every storey.
    ('georgian', 'A Georgian terrace', dict(wave=0.005, net=0.2, cool=0.12, corner=.4, wide=1.12, sill=.45, drop=.42, fall=.22, reveal=.115, cols=3, rows=4, bar=.02, meet=.5,
                                           frame=.05, paint=white, ledge=.07, trim='limestone', rail=.8, gap=.13, baluster=.018, first=1,
                                           slab=.12, out=.45, cornice=.32, eaves=.16, ground='georgian_ground')),
    ('victorian', 'A Victorian front', dict(wave=0.005, net=0.3, cool=0.12, corner=.35, wide=1.12, sill=.65, drop=.48, reveal=.115, arch='segment', cols=2, rows=2, meet=.5,
                                           frame=.06, paint=white, trim='plaster-smooth', jamb=.16, lintel=.26, ledge=.12, stand=.07,
                                           course=.16, each=1, cornice=.42, eaves=.28, dentil=.24, ground='victorian_ground')),
    ('brownstone', 'A brownstone front', dict(wave=0.004, net=0.1, cool=0.1, pitch=2.1, corner=.4, wide=1.06, sill=.5, drop=.42, reveal=.14, cols=1, rows=2, meet=.5,
                                             frame=.06, paint=bronze, paint2='#1e2220', trim='brownstone', jamb=.13, lintel=.24, ledge=.14,
                                             stand=.08, course=.16, cornice=.8, eaves=.6, dentil=.55, ground='brownstone_ground')),
    # New York between 1900 and 1942: brick over a base of limestone.
    ('prewar', 'A prewar apartment front', dict(wave=0.003, net=0.1, cool=0.15, pitch=2.3, corner=.5, wide=1.22, sill=.72, drop=.5, reveal=.1, cols=3, rows=4, bar=.024,
                                               meet=.5, frame=.05, paint='#4b4f4c', paint2=cream, trim='limestone', lintel=.1, ledge=.1,
                                               stand=.06, course=.3, proud=.12, cornice=.6, eaves=.45, dentil=.3, quoin=.5,
                                               ground='prewar_ground')),
    ('loft', 'A loft building', dict(wave=0.003, net=0, cool=0.2, pitch=3.3, corner=.2, pier=.4, wide=9, sill=.5, drop=.5, reveal=.22, lights=2, mull=.14, cols=1, rows=2,
                                    meet=.5, frame=.05, paint=bronze, course=.3, proud=.18, each=1, pilaster=.36, depth=.16, cornice=.9,
                                    eaves=.6, dentil=.4, ground='shop_ground')),
    ('modern-panel', 'Prefabricated panels', dict(wave=0, net=0.3, cool=0.2, corner=.35, wide=1.55, pier=.6, sill=.85, drop=.5, reveal=.07, cols=2, frame=.05,
                                                 paint=white, paint2=anodised, seam=.022, cornice=.1, ground='lobby_ground')),
    ('zakkyo', 'A Tokyo mixed-use building', dict(wave=0, net=0.25, cool=0.6, pitch=3, corner=.25, pier=.5, wide=9, sill=.85, drop=.6, reveal=.1, cols=2, frame=.04,
                                                 paint=anodised, paint2=steel, seam=.012, cornice=.12, ground='shop_ground')),
    # Housing estates of the 1950s to 70s: a loggia for every flat behind a
    # parapet of 1.1 m, the least height that the Japanese building code allows.
    ('danchi', 'A housing estate', dict(wave=0, net=0.5, cool=0.6, pitch=3.6, corner=.12, pier=.16, wide=9, sill=.16, drop=.02, reveal=1.15, cols=2, bar=.05, frame=.34,
                                       paint=None, rail=1.1, gap=0, iron=None, first=-1, slab=.16, out=.02, cornice=.2)),
    ('machiya', 'A town house of wood', dict(wave=0.004, net=0.4, cool=0.5, pitch=1.9, corner=.12, pier=.3, wide=1.5, sill=.7, drop=.45, reveal=.1, rail=2.4, guard=1,
                                            gap=.095, baluster=.045, iron='#3f2b1d', frame=.04, paint='#3f2b1d', cornice=.1,
                                            ground='lattice_ground')),
    # Pointed windows close together before the hall that runs through the house,
    # single ones at its sides.
    ('gothic-venetian', 'A Venetian Gothic front', dict(wave=0.005, net=0.2, cool=0.05, pitch=2.1, split=2, middle=4, corner=.6, pier=.24, wide=.95, sill=.12, drop=.55,
                                                       reveal=.3, arch='pointed', cols=1, rows=2, frame=.045, paint=bronze, trim='limestone',
                                                       jamb=.14, lintel=.24, stand=.08, rail=.9, gap=.17, baluster=.085, iron='limestone',
                                                       guard=1, course=.16, proud=.07, each=1, cornice=.35, eaves=.3, dentil=.3,
                                                       quoin=.45, ground='venice_ground')),
    ('venetian-plain', 'A plain Venetian front', dict(wave=0.004, net=0.25, cool=0.05, pitch=2.75, corner=.5, wide=1., sill=.75, drop=.6, reveal=.22, cols=2, rows=2, frame=.06,
                                                     paint=forest, paint2=white, trim='limestone', jamb=.13, lintel=.15, ledge=.13,
                                                     stand=.06, shut=.3, shutter='#26402f', shutter2='#4c3526', cornice=.22, eaves=.2,
                                                     dentil=.34, ground='venice_ground')),
    ('craftsman', 'A craftsman house', dict(wave=0.004, net=0.15, cool=0.1, pitch=3.1, corner=.4, wide=1.15, sill=.75, drop=.35, reveal=.07, cols=3, rows=2, bar=.024, meet=.6,
                                           frame=.05, paint=white, trim='painted-wood', jamb=.12, lintel=.16, ledge=.06, course=.22,
                                           proud=.03, cornice=.2, eaves=.3, quoin=.12, ground='porch_ground')),
    ('warehouse', 'A warehouse', dict(wave=0.004, net=0, cool=0.3, pitch=3.8, corner=.5, pier=1.1, wide=2.5, sill=1.05, drop=.55, reveal=.22, arch='segment', cols=6, rows=5,
                                     bar=.032, frame=.05, paint=steel, paint2=forest, trim='limestone', ledge=.13, pilaster=.6, depth=.12,
                                     course=.2, cornice=.45, eaves=.2, dentil=.24, ground='dock_ground')),
    ('brutalist', 'A front of raw concrete', dict(pitch=3.4, corner=.3, pier=.5, wide=9, sill=.95, drop=.65, reveal=.5, cols=2, frame=.05,
                                                 paint=bronze, course=.4, proud=.22, each=1, pilaster=.34, depth=.35, cornice=.7, eaves=.25,
                                                 ground='lobby_ground')),
    ('storefront', 'A shop front', dict(pitch=2.6, corner=.15, pier=.12, wide=9, sill=.42, drop=.72, reveal=.1, cols=1, bar=.05, frame=.05,
                                       paint=steel, paint2=forest, pilaster=.16, depth=.06, cornice=.16, eaves=.12, door='glass_door', every=3)),
    ('church', 'A church front', dict(wave=0.006, net=0, cool=0.1, pitch=3.6, corner=.6, pier=1.6, wide=1.6, sill=1.5, drop=.8, reveal=.42, arch='pointed', lights=2, mull=.12,
                                     cols=2, rows=9, bar=.016, frame=.04, paint=steel, trim='limestone', jamb=.2, lintel=.22, ledge=.2,
                                     stand=.08, pilaster=.65, depth=.5, cornice=.5, eaves=.25, coat=.02)),
    ('station', 'A station front', dict(wave=0.003, net=0, cool=0.2, pitch=3.8, corner=.7, pier=.9, wide=2.9, sill=.9, drop=.6, reveal=.4, arch='round', lights=1, cols=5,
                                       rows=6, bar=.04, frame=.08, paint=steel, trim='limestone', jamb=.22, lintel=.28, ledge=.16,
                                       pilaster=.5, depth=.2, course=.35, proud=.2, each=1, cornice=.9, eaves=.55, dentil=.4,
                                       ground='lobby_ground')),
    ('garage', 'A car park', dict(pitch=3.6, corner=.25, pier=.35, wide=9, sill=1.05, drop=.3, reveal=.35, frame=0, coat=-1, seam=.02,
                                 cornice=.15, door='dock_door', every=6)),
]

# Rooms by the use of a building and the trade of a shop. look: one of the
# compositions of bayRoom() in optics/interior.wgsl, -1 lets every tenant have
# one of the four of a flat, -2 leaves it dark. shop: a deep room behind four
# windows with the hours of a shop. work: an office, with the hours and the rows
# of lamps of one. The numbers are written into walls.
ROOM = {'room.look': 0, 'room.shop': 1, 'room.work': 2}
works = ('office', 'meeting', 'class', 'clinic')
rooms = [('none', -2, 0), ('living', -1, 0), ('bedroom', 2, 0), ('kitchen', 3, 0), ('office', 1, 0), ('meeting', 1, 0), ('shop', 6, 1),
         ('clothes', 6, 1), ('grocery', 5, 1), ('books', 5, 1), ('restaurant', 7, 1), ('cafe', 4, 1), ('bar', 7, 1), ('bank', 1, 1),
         ('pharmacy', 5, 1), ('salon', 4, 1), ('hotel', 2, 0), ('lobby', 4, 1), ('class', 1, 0), ('clinic', 1, 0), ('gym', 6, 1),
         ('museum', 6, 0), ('stage', 7, 0), ('nave', 7, 0), ('workshop', 1, 0), ('stair', -2, 0), ('cars', -2, 0), ('store', 5, 0),
         ('hall', 4, 1), ('laundry', 5, 1), ('electronics', 5, 1), ('arcade', 5, 1), ('furniture', 6, 1), ('florist', 6, 1),
         ('bakery', 4, 1), ('jewellery', 6, 1), ('gallery', 6, 0), ('travel', 1, 1), ('palace', 0, 0)]


# The head of a window is part of a circle around a point on the springing line
# or below it, or two such parts that meet. Lengths are halves of its width.
def arch(shape):
    centre, squared = {None: (0, 0), 'segment': (0, 1+1.35**2), 'round': (0, 1), 'pointed': (.8, 1.8**2)}[shape]
    if not squared:
        return 0, 0, 0
    n = 2000
    return centre, squared, sum(math.sqrt(squared-(centre+(i+.5)/n)**2) for i in range(n))/n


def pack(row, substance, linear):
    """The numbers of a style. substance(name) is an id, linear('#aabbcc') a
    colour as the tenth word of a solid has it (tint() in dist/solids.js)."""
    row = {**plain, **row}
    row['centre'], row['radius'], row['arched'] = arch(row.pop('arch', None))
    row.setdefault('paint2', row['paint'])
    row.setdefault('shutter2', row.get('shutter'))
    line = [0.]*len(NAMES)
    for name, v in row.items():
        if name in ('ground', 'door'):
            v = FIRST_PART+list(parts).index(v)
        elif isinstance(v, str):
            v = linear(v) if v.startswith('#') else substance(v)
        elif v is None:
            v = -1
        line[NAMES.index(name)] = float(v)
    return line


def table(substance, linear):
    """{row of the table: its numbers}"""
    assert len(parts) <= PARTS and len(styles) <= STYLES and len(rooms) <= 64 and len(NAMES) <= 64
    out = {FIRST_PART+i: pack(row, substance, linear) for i, row in enumerate(parts.values())}
    out |= {FIRST_STYLE+i: pack(row, substance, linear) for i, (_, _, row) in enumerate(styles)}
    for i, (name, look, shop) in enumerate(rooms):
        line = out.setdefault(FIRST_ROOM+i//4, [0.]*64)
        line[i % 4*16+ROOM['room.look']], line[i % 4*16+ROOM['room.shop']] = float(look), float(shop)
        line[i % 4*16+ROOM['room.work']] = float(name in works)
    return out
