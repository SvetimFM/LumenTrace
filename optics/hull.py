"""Convex bodies cut from a box: one table for both ray kernels and the scripts.

The body of a car, its cabin, a seat, a boat. One row is one shape. Adding a row
adds a shape everywhere, and no line of a kernel. Ids are written out, so that
two people can add rows at the same time: vehicles from 16, things of rooms and
streets from 128. They belong to saved scenes: never change the shape of a row
that is in use, and never use a number twice.

The box reaches from -1 to 1. x goes across and every cut is mirrored left and
right, y goes up and z ahead. A row says what is cut away with the outlines
that one sees from three sides, each a line through a few points:

  side    (z, y)  from beside: a bonnet, a windscreen, the back of a seat
  plan    (x, z)  from above: the corners of a bumper, a bow
  ends    (x, y)  from ahead: a sill, a roof that is narrower than the doors
  slant   three points (x, y, z) of any other plane

At most 12 cuts. edge: how far the look of an edge is rounded, as a share of the
shortest half side of the solid. Only the look: the outline stays sharp. ends: 1
where the foot of it goes on in another piece, 2 where its top does, 3 for both.
The look is upright there, so that nobody sees where the one becomes the other.

row() draws in the box from -1 to 1, for things of any size. body() draws in
metres, as on a data sheet: half the width, from and to which height, from and
to where along. dist/hull.js keeps the place and the size of that box, so that
whoever uses the row does not have to say them again.

Writes optics/hull-table.h and dist/hull.js. In WGSL the rows lie in the atlas
buffer (binding 4) behind the substances, never in a constant array: Metal
copies those for every thread.
"""
from itertools import combinations
from pathlib import Path
import json
import math
import sys

import bygone_hull
import substance

ROWS, WORDS, CUTS, STEPS = 320, 32, 15, 32767
# Words of binding 4: lettering and prints, the substances, the hulls, the coast.
HULLS = (98304+18*320*180*4)//4+substance.ROWS*substance.COLUMNS
COAST = HULLS+ROWS*WORDS

table = {}


def outline(points, place):
    return [place(a, b) for a, b in zip(points, points[1:])]


def side(*points):
    return outline(points, lambda a, b: ((0, a[1], a[0]), (0, b[1], b[0]), (1, a[1], a[0])))


def plan(*points):
    return outline(points, lambda a, b: ((a[0], 0, a[1]), (b[0], 0, b[1]), (a[0], 1, a[1])))


def ends(*points):
    return outline(points, lambda a, b: ((a[0], a[1], 0), (b[0], b[1], 0), (a[0], a[1], 1)))


def slant(a, b, c):
    return [(a, b, c)]


def plane(points, within):
    """a*x+b*y+c*z<=k for x of either sign, with `within` on the inner side."""
    p, q, r = points
    u, v = [q[i]-p[i] for i in range(3)], [r[i]-p[i] for i in range(3)]
    n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
    k = sum(a*b for a, b in zip(n, p))
    off = k-sum(a*b for a, b in zip(n, within))
    assert abs(off) > 1e-6, 'a cut goes through the middle: say what is inside'
    n = [a if off > 0 else -a for a in n]+[k if off > 0 else -k]
    big = max(map(abs, n))
    n = [round(a/big*STEPS) for a in n]
    assert n[0] >= 0, 'a cut opens towards the other side'
    return n


def vertices(planes):
    """All corners of what lies within every a*x+b*y+c*z<=k."""
    found = []
    for p, q, r in combinations(planes, 3):
        det = (p[0]*(q[1]*r[2]-q[2]*r[1])-p[1]*(q[0]*r[2]-q[2]*r[0])+p[2]*(q[0]*r[1]-q[1]*r[0]))
        if abs(det) < 1e-9:
            continue
        at = []
        for i in range(3):
            m = [[row[3] if j == i else row[j] for j in range(3)] for row in (p, q, r)]
            at.append((m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])
                       +m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]))/det)
        if all(sum(a*b for a, b in zip(o, at)) <= o[3]+2e-4 for o in planes):
            found.append(at)
    return found


def corners(cuts):
    planes = [[s*(i == 0), s*(i == 1), s*(i == 2), 1] for i in range(3) for s in (-1, 1)]
    for c in cuts:
        a, b, d, k = [v/STEPS for v in c]
        planes += [[a, b, d, k]]+([[-a, b, d, k]] if a else [])
    return vertices(planes)


def shut(mid, doors, sill, wheel, radius):
    """Where the doors of a car are, in centimetres from the middle of its body: two or
    three edges from the front, their foot, the wheel behind them and its arch."""
    a, b, c = (list(doors)+[doors[-1]])[:3]
    return [round(100*v) for v in (a-mid[2], b-mid[2], c-mid[2], wheel-mid[2], sill-mid[1], radius-mid[1], radius+.085)]


def row(at, name, *cuts, edge=.2, within=(0, 0, 0), own=None, open=0, crown=0, seams=None):
    assert at not in table and 0 <= at < ROWS, f'{name}: the number {at} is taken'
    assert name not in [r['name'] for r in table.values()], f'{name}: there are two of them'
    planes = [plane(p, within) for part in cuts for p in part]
    assert len(planes) <= CUTS, f'{name} has {len(planes)} cuts'
    solid = corners(planes)
    # The box is the size of the solid for bounds, for collisions and for whoever
    # measures it. So the body has to reach all of its six sides.
    for i, axis in enumerate('xyz'):
        for s in (-1, 1):
            assert max(s*p[i] for p in solid) > .9985, name+' does not reach '+'-+'[s > 0]+axis
    for c in planes:
        a, b, d, k = [v/STEPS for v in c]
        touching = [p for p in solid if abs(max(a*p[0], -a*p[0])+b*p[1]+d*p[2]-k) < 4e-4]
        assert len(touching) >= 3, f'{name}: a cut takes nothing away'
    table[at] = dict(name=name, edge=round(1000*edge), cuts=planes, own=own, open=open, crown=round(100*crown), seams=seams)
    assert not seams or len(planes) < CUTS, f'{name}: no room for the shut lines'


def body(at, name, wide, high, along, *cuts, edge=.2, within=None, crown=0, seams=None):
    mid = [0, (high[0]+high[1])/2, (along[0]+along[1])/2]
    half = [wide, (high[1]-high[0])/2, (along[1]-along[0])/2]
    unit = lambda p: [(v-m)/h for v, m, h in zip(p, mid, half)]
    row(at, name, *[[tuple(unit(p) for p in points) for points in part] for part in cuts], edge=edge,
        within=unit(within or mid), own=[round(v, 4) for v in mid[1:]+half], crown=crown, seams=seams and shut(mid, *seams))


# Things of any size.
row(0, 'block', edge=.12)
row(1, 'pillow', edge=1.)
row(2, 'wedge', side((-1, 1), (1, -1)), within=(0, -.5, -.5), edge=.08)
row(3, 'octagon', plan((1, -.4142), (.4142, -1)), plan((1, .4142), (.4142, 1)), edge=.1)
row(4, 'hexagon', plan((1, 0), (.5, -1)), plan((1, 0), (.5, 1)), edge=.1)
# Narrower at the foot: a tub, a hopper, a basket. The other way round it is a plinth.
row(5, 'tub', ends((1, 1), (.74, -1)), side((1, 1), (.8, -1)), side((-1, 1), (-.8, -1)), edge=.2)
row(6, 'plinth', ends((1, -1), (.74, 1)), side((1, -1), (.8, 1)), side((-1, -1), (-.8, 1)), edge=.08)
row(7, 'pyramid', ends((1, -1), (.02, 1)), side((1, -1), (.02, 1)), side((-1, -1), (-.02, 1)), within=(0, -.6, 0), edge=.05)
# A seat with a soft front edge, a back that is thinner on top, an armrest.
row(8, 'seat', side((.72, 1), (1, .3)), side((1, -.3), (.8, -1)), side((-.9, 1), (-1, .2)), ends((1, .3), (.86, 1)), edge=.6)
row(9, 'backrest', side((1, -.8), (.1, 1)), side((-1, -.4), (-.5, 1)), ends((1, .55), (.72, 1)), edge=.8)
row(10, 'armrest', side((.8, 1), (1, .5)), side((-1, .9), (-.9, 1)), ends((1, .6), (.7, 1)), edge=.7)
# A pane or a board that is narrower on top, like the rear window of a car.
row(12, 'trapeze', ends((1, -1), (.8, 1)), edge=.05)
# A long box whose edges along are cut off: a tank, the body of a refuse truck.
row(13, 'octagon-bar', ends((1, .55), (.72, 1)), ends((1, -.7), (.8, -1)), edge=.08)
# A small boat: the bow ahead, the transom behind, the keel below.
row(11, 'boat', plan((1, -.1), (.62, .55), (.04, 1)), plan((1, -.4), (.8, -1)), ends((1, .4), (.3, -1)),
    side((.35, -1), (1, .4)), side((-.95, -1), (-1, .6)), edge=.15)
# A stone of an arch, y along the arch and z towards its middle. An arch of any
# size is made of it, as long as it is a quarter of its radius thick.
row(128, 'voussoir', side((-1, 1), (1, .8)), side((-1, -1), (1, -.8)), edge=.02)
# A shirt or a coat on a hanger, seen from beside with z along its shoulders.
row(129, 'garment', side((.14, 1), (.88, .84), (1, -1)), side((-.14, 1), (-.88, .84), (-1, -1)),
    ends((1, .35), (.5, 1)), ends((1, -.5), (.8, -1)), edge=.9)


# --- vehicles, in metres. z=0 is the middle of the length, y=0 the street -----

def shell(at, name, of, *cuts, within, grow=.006, edge=.2):
    """What some cuts leave of another row, a little larger: the roof of a
    cabin, the part of it behind the doors."""
    r = next(r for r in table.values() if r['name'] == of)
    y, z, w, h, l = r['own']
    planes = []
    for a, b, c, k in [(STEPS, 0, 0, STEPS), (0, STEPS, 0, STEPS), (0, -STEPS, 0, STEPS), (0, 0, STEPS, STEPS), (0, 0, -STEPS, STEPS)]+r['cuts']:
        n = [a/STEPS/w, b/STEPS/h, c/STEPS/l]
        planes.append(n+[k/STEPS+n[1]*y+n[2]*z+grow*math.hypot(*n)])
    planes += [[v/STEPS for v in plane(p, within)] for part in cuts for p in part]
    solid = vertices(planes+[[-a, b, c, k] for a, b, c, k in planes if a])
    lo, hi = [[f(p[i] for p in solid) for i in range(3)] for f in (min, max)]
    mid, half = [(a+b)/2 for a, b in zip(lo, hi)], [(b-a)/2 for a, b in zip(lo, hi)]
    left = []
    for a, b, c, k in planes:
        n = [a*half[0], b*half[1], c*half[2], k-b*mid[1]-c*mid[2]]
        touching = {tuple(round(v, 4) for v in p) for p in solid if abs(abs(a*p[0])+b*p[1]+c*p[2]-k) < 1e-4*math.hypot(a, b, c)}
        # The sides of its own box are no cuts, nor what the new cuts took away.
        if len(touching) > 2 and sum(abs(v) > 1e-9 for v in n[:3]) > 1:
            left.append([round(v/max(map(abs, n))*STEPS) for v in n])
    assert at not in table and name not in [r['name'] for r in table.values()], f'{name}: there are two of them'
    assert len(left) <= CUTS, f'{name} has {len(left)} cuts'
    table[at] = dict(name=name, edge=round(1000*edge), cuts=left, own=[round(v, 4) for v in mid[1:]+half], open=0, crown=r['crown'])


# The hole that a wheel stands in, seen from the side.
row(16, 'arch', side((1, -.35), (.9, .3), (.6, .8), (.2, 1)), side((-1, -.35), (-.9, .3), (-.6, .8), (-.2, 1)), edge=.05)


def car(at, name, wide, high, along, bonnet, boot, tucks, front, rear, shoulder, cabin, edge=.16, crown=.15, seams=None):
    """Four rows: the body, the glass over it, the roof and what is behind the
    last window."""
    # Seen from the front no flank is a wall: it comes in towards the sill, and it
    # turns over into the bonnet in two steps.
    (w0, y0), (w1, y1) = shoulder[0], shoulder[-1]
    if w0 == wide and len(shoulder) == 2 and w0-w1 > .03:
        shoulder = [(w0, y0), (w0-.24*(w0-w1), y0+.5*(y1-y0)), (w1, y1)]
    sill = [(wide, high[0]+.38*(y0-high[0])), (wide-.024*min(1, wide), high[0])]
    body(at, name, wide, high, along, side(*bonnet), side(*boot), *[side(*t) for t in tucks],
         plan(*front), plan(*rear), ends(*shoulder), ends(*sill), edge=edge, crown=crown, seams=seams)
    wide, high, along, screen, back, front, rear, slope, last, low = cabin
    body(at+1, name+'-cabin', wide, high, along, side(*screen), side(*back), plan(*front), plan(*rear), ends(*slope), edge=.14, crown=crown)
    shell(at+2, name+'-roof', name+'-cabin', side((99, low), (-99, low)), within=(0, high[1]-.01, sum(along)/2))
    shell(at+3, name+'-quarter', name+'-cabin', side(*last), within=(0, (high[0]+low)/2, along[0]+.05))


car(17, 'saloon', .89, (.17, 1.03), (-2.315, 2.315),
    [(2.315, .60), (2.25, .77), (1.72, .90), (.98, .98), (-1.9, 1.03)], [(-2.2, 1.03), (-2.315, .92)],
    [[(2.315, .36), (2.17, .17)], [(-2.315, .42), (-2.17, .19)]],
    [(.89, 1.74), (.79, 2.14), (.5, 2.315)], [(.89, -1.70), (.82, -2.14), (.6, -2.315)], [(.89, .80), (.79, 1.03)],
    (.795, (.90, 1.435), (-1.98, 1.1), [(1.1, .90), (.27, 1.355), (.02, 1.41), (-.35, 1.435)],
     [(-.62, 1.435), (-1.0, 1.415), (-1.3, 1.36), (-1.98, .97)], [(.795, .35), (.56, 1.1)], [(.795, -1.2), (.60, -1.98)],
     [(.795, .93), (.625, 1.36), (.42, 1.435)], [(-1.16, 1.36), (-1.6, .97)], 1.345),
    seams=((.78, -.36, -1.22), .4, -1.315, 0.316))
car(21, 'small-car', .899, (.17, 1.0), (-2.025, 2.025),
    [(2.025, .60), (1.965, .78), (1.45, .93), (1.0, .985), (-1.75, 1.0)], [(-1.93, 1.0), (-2.025, .90)],
    [[(2.025, .36), (1.90, .17)], [(-2.025, .42), (-1.92, .19)]],
    [(.899, 1.50), (.80, 1.86), (.52, 2.025)], [(.899, -1.55), (.84, -1.85), (.62, -2.025)], [(.899, .80), (.80, 1.0)],
    (.80, (.92, 1.44), (-1.93, 1.12), [(1.12, .92), (.34, 1.345), (.08, 1.41), (-.3, 1.44)],
     [(-.75, 1.44), (-1.2, 1.405), (-1.5, 1.34), (-1.93, .97)], [(.80, .4), (.57, 1.12)], [(.80, -1.25), (.66, -1.93)],
     [(.80, .95), (.66, 1.355), (.47, 1.44)], [(-1.28, 1.34), (-1.5, .97)], 1.34),
    seams=((.82, -.34, -1.16), .4, -1.39, 0.31))
car(25, 'city-car', .8135, (.17, 1.01), (-1.773, 1.773),
    [(1.773, .58), (1.72, .78), (1.35, .94), (.95, 1.0), (-1.5, 1.01)], [(-1.66, 1.01), (-1.773, .88)],
    [[(1.773, .36), (1.65, .17)], [(-1.773, .42), (-1.68, .19)]],
    [(.8135, 1.25), (.72, 1.60), (.44, 1.773)], [(.8135, -1.25), (.74, -1.60), (.5, -1.773)], [(.8135, .80), (.73, 1.01)],
    (.73, (.93, 1.488), (-1.66, 1.06), [(1.06, .93), (.42, 1.38), (.2, 1.45), (-.12, 1.488)],
     [(-.5, 1.488), (-.95, 1.45), (-1.25, 1.37), (-1.66, .98)], [(.73, .45), (.53, 1.06)], [(.73, -.95), (.58, -1.66)],
     [(.73, .96), (.60, 1.40), (.42, 1.488)], [(-.86, 1.40), (-1.0, .98)], 1.385),
    seams=((.8, -.42), .42, -1.25, 0.292))
car(29, 'estate', .9145, (.17, 1.0), (-2.345, 2.345),
    [(2.345, .60), (2.28, .77), (1.75, .90), (1.08, .975), (-2.1, 1.0)], [(-2.26, 1.0), (-2.345, .90)],
    [[(2.345, .36), (2.20, .17)], [(-2.345, .42), (-2.22, .19)]],
    [(.9145, 1.78), (.80, 2.17), (.5, 2.345)], [(.9145, -1.8), (.85, -2.17), (.62, -2.345)], [(.9145, .80), (.81, 1.0)],
    (.81, (.92, 1.45), (-2.27, 1.2), [(1.2, .92), (.36, 1.36), (.1, 1.42), (-.3, 1.45)],
     [(-.9, 1.45), (-1.6, 1.415), (-1.92, 1.35), (-2.27, .97)], [(.81, .45), (.57, 1.2)], [(.81, -1.6), (.67, -2.27)],
     [(.81, .95), (.66, 1.365), (.46, 1.45)], [(-1.86, 1.4), (-2.02, .97)], 1.36),
    seams=((.84, -.36, -1.24), .4, -1.224, 0.326))
car(33, 'crossover', .9275, (.22, 1.16), (-2.3, 2.3),
    [(2.3, .74), (2.24, .96), (1.8, 1.07), (1.12, 1.13), (-2.0, 1.16)], [(-2.2, 1.16), (-2.3, 1.02)],
    [[(2.3, .46), (2.1, .22)], [(-2.3, .5), (-2.12, .24)]],
    [(.9275, 1.74), (.82, 2.12), (.55, 2.3)], [(.9275, -1.75), (.86, -2.12), (.64, -2.3)], [(.9275, .94), (.83, 1.16)],
    (.83, (1.06, 1.65), (-2.2, 1.2), [(1.2, 1.06), (.42, 1.545), (.15, 1.62), (-.25, 1.65)],
     [(-.8, 1.65), (-1.45, 1.61), (-1.78, 1.535), (-2.2, 1.12)], [(.83, .5), (.6, 1.2)], [(.83, -1.5), (.69, -2.2)],
     [(.83, 1.09), (.69, 1.555), (.5, 1.65)], [(-1.58, 1.55), (-1.8, 1.12)], 1.545),
    seams=((.84, -.34, -1.2), .46, -1.31, 0.362))
car(37, 'coupe', .8875, (.13, .93), (-2.1325, 2.1325),
    [(2.1325, .50), (2.08, .66), (1.5, .80), (.85, .88), (-1.75, .93)], [(-2.0, .93), (-2.1325, .84)],
    [[(2.1325, .3), (1.98, .13)], [(-2.1325, .4), (-1.95, .17)]],
    [(.8875, 1.55), (.78, 1.95), (.48, 2.1325)], [(.8875, -1.6), (.82, -1.97), (.58, -2.1325)], [(.8875, .70), (.77, .93)],
    (.76, (.82, 1.31), (-1.9, 1.0), [(1.0, .82), (.16, 1.235), (-.08, 1.285), (-.35, 1.31)],
     [(-.55, 1.31), (-.95, 1.28), (-1.3, 1.2), (-1.9, .91)], [(.76, .25), (.5, 1.0)], [(.76, -.95), (.55, -1.9)],
     [(.76, .85), (.585, 1.24), (.4, 1.31)], [(-.9, 1.25), (-1.2, .91)], 1.235),
    seams=((.72, -.62), .36, -1.305, 0.315))
car(41, 'kei-car', .7375, (.15, 1.02), (-1.6975, 1.6975),
    [(1.6975, .66), (1.66, .88), (1.5, .98), (1.25, 1.02)], [(-1.62, 1.02), (-1.6975, .92)],
    [[(1.6975, .34), (1.6, .15)], [(-1.6975, .38), (-1.62, .17)]],
    [(.7375, 1.35), (.68, 1.58), (.5, 1.6975)], [(.7375, -1.4), (.70, -1.6), (.55, -1.6975)], [(.7375, .86), (.70, 1.02)],
    (.70, (.95, 1.79), (-1.69, 1.32), [(1.32, .95), (.78, 1.64), (.6, 1.74), (.35, 1.79)],
     [(-1.3, 1.79), (-1.5, 1.76), (-1.6, 1.66), (-1.69, .98)], [(.70, .75), (.55, 1.32)], [(.70, -1.3), (.62, -1.69)],
     [(.70, .98), (.625, 1.70), (.5, 1.79)], [(-1.36, 1.7), (-1.42, .98)], 1.69),
    seams=((.86, -.12, -1.06), .36, -1.292, 0.279))
car(45, 'large-suv', 1.002, (.24, 1.18), (-2.5245, 2.5245),
    [(2.5245, .78), (2.47, 1.0), (1.95, 1.10), (1.3, 1.15), (-2.2, 1.18)], [(-2.42, 1.18), (-2.5245, 1.02)],
    [[(2.5245, .48), (2.32, .24)], [(-2.5245, .52), (-2.35, .26)]],
    [(1.002, 1.95), (.88, 2.34), (.58, 2.5245)], [(1.002, -1.95), (.93, -2.34), (.7, -2.5245)], [(1.002, .95), (.90, 1.18)],
    (.90, (1.08, 1.745), (-2.43, 1.4), [(1.4, 1.08), (.55, 1.615), (.25, 1.705), (-.2, 1.745)],
     [(-1.1, 1.745), (-1.75, 1.70), (-2.05, 1.61), (-2.43, 1.14)], [(.90, .6), (.65, 1.4)], [(.90, -1.7), (.75, -2.43)],
     [(.90, 1.11), (.75, 1.63), (.55, 1.745)], [(-1.9, 1.62), (-2.06, 1.14)], 1.62),
    seams=((1.0, -.28, -1.24), .5, -1.385, 0.394))
car(49, 'pickup', 1.0145, (.34, 1.34), (-2.9425, 2.9425),
    [(2.9425, .92), (2.9, 1.2), (2.5, 1.28), (1.3, 1.34)], [(-2.9, 1.34), (-2.9425, 1.2)],
    [[(2.9425, .56), (2.7, .34)], [(-2.9425, .6), (-2.75, .36)]],
    [(1.0145, 2.4), (.92, 2.78), (.7, 2.9425)], [(1.0145, -2.6), (.95, -2.9425)], [(1.0145, 1.18), (.95, 1.34)],
    (.93, (1.25, 1.95), (-.98, 1.42), [(1.42, 1.25), (.78, 1.80), (.55, 1.905), (.2, 1.95)],
     [(-.55, 1.95), (-.8, 1.915), (-.92, 1.82), (-.98, 1.3)], [(.93, .85), (.72, 1.42)], [(.93, -.75), (.86, -.98)],
     [(.93, 1.28), (.79, 1.82), (.6, 1.95)], [(-.7, 1.83), (-.72, 1.3)], 1.82),
    seams=((1.05, -.05, -.86), .62, -1.693, 0.407))
car(53, 'tokyo-cab', .8475, (.15, 1.02), (-2.2, 2.2),
    [(2.2, .64), (2.15, .84), (1.7, .96), (1.28, 1.02)], [(-2.1, 1.02), (-2.2, .92)],
    [[(2.2, .36), (2.05, .15)], [(-2.2, .42), (-2.08, .17)]],
    [(.8475, 1.7), (.76, 2.04), (.5, 2.2)], [(.8475, -1.75), (.80, -2.07), (.6, -2.2)], [(.8475, .84), (.77, 1.02)],
    (.77, (.94, 1.74), (-2.12, 1.4), [(1.4, .94), (.66, 1.58), (.44, 1.68), (.1, 1.74)],
     [(-1.2, 1.74), (-1.62, 1.69), (-1.85, 1.58), (-2.12, .98)], [(.77, .75), (.56, 1.4)], [(.77, -1.6), (.65, -2.12)],
     [(.77, .97), (.66, 1.62), (.48, 1.74)], [(-1.62, 1.6), (-1.72, .98)], 1.6),
    seams=((.9, -.06, -1.04), .34, -1.33, 0.301))
car(57, 'london-cab', .937, (.18, 1.10), (-2.4285, 2.4285),
    [(2.4285, .86), (2.38, 1.0), (2.0, 1.07), (1.45, 1.10)], [(-2.3, 1.10), (-2.4285, .98)],
    [[(2.4285, .4), (2.28, .18)], [(-2.4285, .44), (-2.28, .2)]],
    [(.937, 1.95), (.86, 2.28), (.6, 2.4285)], [(.937, -1.95), (.88, -2.27), (.66, -2.4285)], [(.937, .92), (.86, 1.10)],
    (.86, (1.02, 1.88), (-2.32, 1.52), [(1.52, 1.02), (.9, 1.69), (.68, 1.81), (.3, 1.88)],
     [(-1.4, 1.88), (-1.85, 1.82), (-2.05, 1.69), (-2.32, 1.06)], [(.86, .9), (.64, 1.52)], [(.86, -1.8), (.74, -2.32)],
     [(.86, 1.05), (.75, 1.72), (.55, 1.88)], [(-1.72, 1.72), (-1.8, 1.06)], 1.70),
    seams=((1.0, .1, -1.14), .38, -1.416, 0.356))
# Vans: behind the front doors the last row is the load, not a pillar.
car(61, 'van', 1.0295, (.20, 1.32), (-2.7655, 2.7655),
    [(2.7655, .78), (2.70, 1.02), (2.30, 1.22), (1.95, 1.32)], [(-2.74, 1.32), (-2.7655, 1.20)],
    [[(2.7655, .46), (2.55, .20)], [(-2.7655, .50), (-2.60, .24)]],
    [(1.0295, 2.1), (.92, 2.55), (.62, 2.7655)], [(1.0295, -2.6), (.97, -2.7655)], [(1.0295, 1.10), (1.0, 1.32)],
    (1.0, (1.20, 2.55), (-2.755, 2.05), [(2.05, 1.20), (1.25, 2.02), (.95, 2.30), (.35, 2.55)],
     [(-2.55, 2.55), (-2.70, 2.48), (-2.755, 1.30)], [(1.0, 1.3), (.78, 2.05)], [(1.0, -2.6), (.95, -2.755)],
     [(1.0, 1.25), (.93, 2.30), (.72, 2.55)], [(.62, 2.3), (.62, 1.2)], 2.28),
    seams=((1.5, .66), .5, -1.555, 0.356))
car(65, 'small-van', .924, (.18, 1.14), (-2.2015, 2.2015),
    [(2.2015, .72), (2.15, .93), (1.75, 1.06), (1.3, 1.14)], [(-2.17, 1.14), (-2.2015, 1.0)],
    [[(2.2015, .42), (2.03, .18)], [(-2.2015, .46), (-2.05, .20)]],
    [(.924, 1.65), (.82, 2.02), (.54, 2.2015)], [(.924, -2.05), (.87, -2.2015)], [(.924, .92), (.88, 1.14)],
    (.88, (1.04, 1.844), (-2.19, 1.42), [(1.42, 1.04), (.70, 1.65), (.46, 1.77), (.05, 1.844)],
     [(-1.9, 1.844), (-2.12, 1.79), (-2.19, 1.10)], [(.88, .7), (.63, 1.42)], [(.88, -2.05), (.83, -2.19)],
     [(.88, 1.07), (.78, 1.66), (.60, 1.844)], [(-.12, 1.66), (-.12, 1.04)], 1.65),
    seams=((.98, -.12), .42, -1.455, 0.326))
car(69, 'minibus', .8475, (.18, 1.12), (-2.3475, 2.3475),
    [(2.3475, .78), (2.31, 1.0), (2.15, 1.08), (2.02, 1.12)], [(-2.32, 1.12), (-2.3475, 1.0)],
    [[(2.3475, .42), (2.2, .18)], [(-2.3475, .46), (-2.2, .20)]],
    [(.8475, 1.95), (.77, 2.22), (.55, 2.3475)], [(.8475, -2.2), (.79, -2.3475)], [(.8475, .90), (.81, 1.12)],
    (.81, (1.02, 1.98), (-2.335, 2.2), [(2.2, 1.02), (1.55, 1.78), (1.3, 1.91), (.9, 1.98)],
     [(-2.1, 1.98), (-2.26, 1.93), (-2.335, 1.10)], [(.81, 1.5), (.62, 2.2)], [(.81, -2.2), (.76, -2.335)],
     [(.81, 1.05), (.73, 1.80), (.56, 1.98)], [(-1.95, 1.82), (-2.02, 1.02)], 1.79),
    seams=((1.62, .62, -.6), .4, -1.15, 0.347))
car(73, 'mail-truck', .9525, (.30, 1.20), (-2.229, 2.229),
    [(2.229, .80), (2.20, .95), (1.75, 1.10), (1.45, 1.20)], [(-2.21, 1.20), (-2.229, 1.10)],
    [[(2.229, .5), (2.1, .30)], [(-2.229, .5), (-2.1, .30)]],
    [(.9525, 2.0), (.85, 2.229)], [(.9525, -2.18), (.92, -2.229)], [(.9525, 1.10), (.945, 1.20)],
    (.945, (1.10, 2.159), (-2.22, 1.55), [(1.55, 1.10), (1.10, 1.95), (1.0, 2.08), (.8, 2.159)],
     [(-2.1, 2.159), (-2.2, 2.10), (-2.22, 1.20)], [(.945, 1.2), (.85, 1.55)], [(.945, -2.17), (.92, -2.22)],
     [(.945, 1.12), (.93, 2.02), (.85, 2.159)], [(.35, 2.0), (.35, 1.1)], 2.0), edge=.1,
    seams=((1.3, .35), .46, -1.133, 0.337))
car(77, 'step-van', 1.219, (.42, 1.50), (-4.229, 4.229),
    [(4.229, 1.05), (4.20, 1.30), (3.95, 1.42), (3.65, 1.50)], [(-4.21, 1.50), (-4.229, 1.40)],
    [[(4.229, .6), (4.1, .42)], [(-4.229, .6), (-4.1, .42)]],
    [(1.219, 3.9), (1.05, 4.229)], [(1.219, -4.18), (1.19, -4.229)], [(1.219, 1.35), (1.21, 1.50)],
    (1.21, (1.40, 3.048), (-4.22, 3.72), [(3.72, 1.40), (3.35, 2.75), (3.2, 2.95), (2.9, 3.048)],
     [(-4.1, 3.048), (-4.2, 2.98), (-4.22, 1.50)], [(1.21, 3.3), (1.08, 3.72)], [(1.21, -4.17), (1.18, -4.22)],
     [(1.21, 1.42), (1.19, 2.85), (1.08, 3.048)], [(2.35, 2.8), (2.35, 1.4)], 2.8), edge=.1,
    seams=((3.0, 2.35), .7, -1.391, 0.405))
# The cab of a lorry. z=0 is its front, so that a row can put it anywhere.
car(81, 'truck-cab', 1.0, (.42, 1.35), (-1.6, 0),
    [(0, .95), (-.015, 1.20), (-.05, 1.35)], [], [[(0, .6), (-.1, .42)]],
    [(1.0, -.35), (.93, -.1), (.75, 0)], [], [(1.0, 1.15), (.98, 1.35)],
    (.98, (1.28, 2.28), (-1.58, -.03), [(-.03, 1.28), (-.22, 2.02), (-.32, 2.2), (-.5, 2.28)],
     [(-1.45, 2.28), (-1.58, 2.15)], [(.98, -.35), (.78, -.03)], [],
     [(.98, 1.3), (.92, 2.05), (.78, 2.28)], [(-1.15, 2.1), (-1.15, 1.28)], 2.04))
# Buses: glass all around, over a skirt and under a roof.
car(85, 'bus', 1.275, (.30, 1.05), (-6.0675, 6.0675),
    [(6.0675, .90), (6.05, 1.05)], [(-6.05, 1.05), (-6.0675, .90)],
    [[(6.0675, .5), (5.9, .30)], [(-6.0675, .55), (-5.8, .30)]],
    [(1.275, 5.72), (1.17, 5.96), (.85, 6.0675)], [(1.275, -5.85), (1.15, -6.0), (.95, -6.0675)], [(1.275, .95), (1.265, 1.05)],
    (1.265, (1.0, 3.095), (-6.06, 6.06), [(6.06, 1.2), (5.95, 2.6), (5.8, 2.95), (5.6, 3.095)],
     [(-5.75, 3.095), (-5.95, 3.0), (-6.06, 2.2)], [(1.265, 5.72), (1.15, 5.96), (.85, 6.06)], [(1.265, -5.85), (.98, -6.06)],
     [(1.265, 1.02), (1.235, 2.75), (1.05, 3.095)], [(-5.2, 2.7), (-5.2, 1.0)], 2.72), edge=.1)
car(89, 'two-decks', 1.26, (.25, .95), (-5.615, 5.615),
    [(5.615, .8), (5.59, .95)], [(-5.59, .95), (-5.615, .8)],
    [[(5.615, .5), (5.45, .25)], [(-5.615, .5), (-5.4, .25)]],
    [(1.26, 5.2), (1.12, 5.5), (.78, 5.615)], [(1.26, -5.25), (1.12, -5.52), (.8, -5.615)], [(1.26, .85), (1.25, .95)],
    (1.25, (.90, 4.39), (-5.605, 5.605), [(5.605, 1.6), (5.35, 3.6), (5.1, 4.15), (4.7, 4.39)],
     [(-4.7, 4.39), (-5.2, 4.1), (-5.605, 2.2)], [(1.25, 5.2), (1.1, 5.5), (.78, 5.605)], [(1.25, -5.25), (.9, -5.605)],
     [(1.25, 2.4), (1.2, 3.8), (.98, 4.39)], [(-4.9, 3.9), (-4.9, .9)], 3.92), edge=.1)
shell(93, 'two-decks-band', 'two-decks-cabin', side((99, 2.0), (-99, 2.0)), side((99, 2.62), (-99, 2.62)), within=(0, 2.3, 0))
# One end of a tram, its front at z=0. Whatever is between two ends is a box.
car(94, 'tram', 1.23, (.25, 1.05), (-6.6, 0),
    [(0, .72), (-.05, 1.05)], [], [[(0, .5), (-.18, .25)]],
    [(1.23, -1.3), (1.05, -.5), (.6, 0)], [], [(1.23, .95), (1.22, 1.05)],
    (1.22, (1.0, 3.46), (-6.6, -.04), [(-.04, 1.0), (-.5, 2.4), (-.85, 3.05), (-1.4, 3.46)], [],
     [(1.22, -1.3), (1.04, -.5), (.62, -.04)], [], [(1.22, 1.02), (1.19, 2.75), (.9, 3.46)], [(-6.5, 2.7), (-6.5, 1.0)], 2.75), edge=.1)
# What opens at the back of a refuse truck, and a cabin with a sloping screen.
row(103, 'tailgate', side((-1, -.62), (-1, .1), (-.35, 1))[1:], side((-1, -.62), (-.6, -1)), ends((1, .55), (.72, 1)), edge=.08)
row(104, 'cab-glass', side((1, -1), (.62, 1)), ends((1, -.6), (.9, 1)), edge=.1)
# What people wear: the sole of a shoe from above, its toe ahead.
row(110, 'shoe', plan((1, .3), (.84, .74), (.34, 1)), plan((1, 0), (.74, -.78), (.38, -1)), edge=.3)
# What people wear. From above every piece of a trunk has the same outline, so that
# one goes on where the other ends. A piece that gets narrower keeps its outline: its
# corners lean with its sides.
round_ahead, round_behind = [(1, .2), (.86, .72), (.48, 1)], [(1, -.3), (.84, -.78), (.46, -1)]


def lean(corners, at, foot, wide, deep):
    """The corners of an outline that is whole at the height `at`, and at `foot` as
    much smaller as the piece is wide and deep there."""
    return [slant((a[0], at, a[1]), (b[0], at, b[1]), ((a[0]+b[0])/2*wide, foot, (a[1]+b[1])/2*deep))[0]
            for a, b in zip(corners, corners[1:])]


# A trunk under its clothes, from the waist to where the neck begins. waist: how wide
# it is there against the chest, and how far it reaches ahead and behind. One that is
# as wide below as above is widest there, and narrower at the shoulders.
for at, name, waist, ahead, behind in (
        (111, 'trunk-82', .82, .87, .76), (112, 'trunk-90', .9, .92, .8), (113, 'trunk-96', .96, .96, .84), (114, 'trunk-100', 1, 1, .9),
        (115, 'blouse-80', .8, .82, .72), (116, 'blouse-88', .88, .87, .76), (117, 'blouse-95', .95, .93, .82), (118, 'blouse-100', 1, 1, .88)):
    front = [(.4, 1), (.76, .6), (1, .02), (ahead, -1)] if at < 115 else [(.34, 1), (.7, .52), (1, -.1), (ahead, -1)]
    row(at, name, *[ends((.36, 1), (.9, .7), (1, .35)), ends((1, .2), (waist, -1))] if waist < 1 else [ends((.36, 1), (.84, .74), (1, .1))], side(*front[:3+(ahead < 1)]),
        side((-.5, 1), (-1, .3), (-behind, -1)),
        lean(round_ahead, .05, -1, waist, ahead), lean(round_behind, .1, -1, waist, behind), edge=.9, open=1)
# What trousers are around the hips: from their waistband down to where the legs part.
# Its top goes in with the waist, or lies under a belly.
for at, waist in ((119, .7), (154, .8), (155, .9), (156, 1)):
    row(at, f'hips-{100*waist:.0f}', *[ends((waist, 1), (1, .1))][:waist < 1], ends((1, -.4), (.72, -1)), side((.94, 1), (1, .1), (.6, -1)), side((-.84, 1), (-1, 0), (-.72, -1)),
        lean(round_ahead, -.2, 1, waist, .94), lean(round_behind, -.2, 1, waist, .84), edge=.9)
# A belt, a stripe or a quilted seam around a trunk.
row(120, 'band', plan(*round_ahead), plan(*round_behind), edge=1., open=3)
# What hangs over the hips: how wide and how deep it is on top, against its hem.
for at, wide, deep in ((121, .7, .75), (122, .7, .88), (123, .8, .8), (124, .8, .92), (125, .9, .86), (126, .9, .97), (127, 1, .9), (105, 1, 1)):
    row(at, f'hem-{100*wide:.0f}-{100*deep:.0f}', *[ends((wide, 1), (1, -.3))][:wide < 1], *[side((deep, 1), (1, -.2)), side((-deep, 1), (-1, -.2))][:2*(deep < 1)],
        plan(*round_ahead), plan(*round_behind), *[lean(round_ahead, -.25, 1, wide, deep), lean(round_behind, -.25, 1, wide, deep)][:2*(wide*deep < 1)], edge=.9, open=3)
# What one sees where a coat or a collar is open: a V that lies on the front of a
# trunk, drawn on one that is .35 wide, .276 deep and .42 high from .02 below the
# waist, a little in front of it. People scale it with their trunk.
def opening(at, name, foot, front):
    up, out = [.19+.21*y for _, y in front], [.138*z+.0025 for z, _ in front]
    line = [(z, y) for z, y in zip(out, up) if y > foot]
    (z0, y0), (z1, y1) = line[-1], (out[len(line)], up[len(line)])
    line.append((z0+(z1-z0)*(foot-y0)/(y1-y0), foot))
    deep = max(z for z, _ in line)
    body(at, name, .07, (foot, .4), (min(z for z, _ in line)-.03, deep), side(*line), ends((.07, .4), (.004, foot)),
         within=(0, .36, min(z for z, _ in line)-.02), edge=.04)


for at, name, foot in ((150, 'open', .15), (151, 'open-high', .3)):
    opening(at, name, foot, [(.4, 1), (.76, .6), (1, .02), (.95, -1)])
    opening(at+2, name+'-blouse', foot, [(.34, 1), (.7, .52), (1, -.1), (.9, -1)])
# A skirt and the tails of a coat, from the hips down.
for at, top in ((106, .6), (107, .7), (108, .8), (109, .9)):
    row(at, f'skirt-{100*top:.0f}', ends((top, 1), (1, -1)), side((top, 1), (1, -1)), side((-top, 1), (-1, -1)),
        lean(round_ahead, -1, 1, top, top), lean(round_behind, -1, 1, top, top), edge=.9, open=3)
# Boats. y=0 is the water. A gondola curves up at both ends, and a hull is
# convex: its middle, and one piece after the other towards the iron at the bow.
body(98, 'gondola', .7188, (-.18, .50), (-2.8, 2.8), plan((.7188, .8), (.62, 1.8), (.44, 2.8)), plan((.7188, -.8), (.62, -1.8), (.44, -2.8)),
     ends((.7188, .42), (.40, -.18)), side((2.8, .12), (1.7, -.10), (.8, -.18)), side((-2.8, .12), (-1.7, -.10), (-.8, -.18)), edge=.08)
body(99, 'gondola-bow', .47, (0, .80), (2.6, 4.7), side((2.6, .50), (4.7, .80)), side((4.7, .52), (3.7, .24), (2.6, 0)),
     plan((.47, 2.6), (.30, 3.7), (.07, 4.7)), ends((.47, .46), (.24, 0)), within=(0, .4, 3.2), edge=.1)
body(100, 'gondola-beak', .078, (.48, 1.24), (4.62, 5.4), side((4.62, .77), (5.4, 1.24)), side((5.4, 1.08), (4.62, .48)),
     plan((.078, 4.62), (.02, 5.4)), within=(0, .75, 4.8), edge=.2)
# A motor boat, and a ferry with a bow at which people can stand.
row(101, 'launch', plan((1, .15), (.78, .6), (.42, .87), (.05, 1)), plan((1, -.5), (.88, -1)), ends((1, .35), (.62, -1)),
    side((.55, -1), (1, .5)), side((-.96, -1), (-1, .6)), edge=.12)
row(102, 'ferry', plan((1, .5), (.86, .76), (.5, .95), (.2, 1)), plan((1, -.62), (.86, -.84), (.42, -1)), ends((1, .2), (.8, -1)),
    side((.8, -1), (1, .2)), side((-.86, -1), (-1, .1)), edge=.06)

bygone_hull.add(row, body, car, side, plan, ends)


# --- more kinds of vehicles (dist/vehicles-more.js), from 160 to 199 and from 243 -----------
# A helicopter: its floor and nose, its glass, and what gets narrower behind that.
body(160, 'heli-body', .935, (.5, 1.42), (-.4, 5.465), side((5.465, 1.1), (5.2, 1.3), (4.95, 1.42)), side((5.465, .92), (5.05, .62), (4.4, .5)),
     side((-.4, 1.15), (1.0, .5)), plan((.935, 3.5), (.75, 4.7), (.42, 5.465)), plan((.935, 1.5), (.5, -.4)), ends((.935, 1.0), (.66, .5)), edge=.5)
body(161, 'heli-cabin', .92, (1.3, 2.36), (1.0, 5.25), side((5.25, 1.3), (4.8, 1.8), (4.2, 2.2), (3.4, 2.36)), plan((.92, 3.4), (.74, 4.6), (.42, 5.25)),
     ends((.92, 1.45), (.84, 2.0), (.6, 2.36)), edge=.5)
body(162, 'heli-rear', .92, (1.0, 2.36), (-1.1, 1.9), side((-1.1, 1.75), (.3, 1.0)), plan((.92, 1.2), (.36, -1.1)), ends((.92, 1.45), (.84, 2.0), (.6, 2.36)), edge=.5)
# A fin that leans back. A wing from its root, behind, to its tip, ahead, with x
# along its chord: turn it to the side. One without a sweep is both wings at once.
row(163, 'fin', side((1, -1), (-.35, 1)), side((-.72, -1), (-1, 1)), edge=.1)
row(164, 'wing', plan((1, -1), (.28, 1)), ends((1, -.1), (.35, 1)), ends((1, -.1), (.35, -1)), side((-1, 1), (1, .4)), side((-1, -1), (1, -.4)), edge=.3)
row(165, 'wing-straight', plan((1, .7), (.5, 1)), plan((1, -.5), (.5, -1)), side((1, -.2), (.6, .7), (.1, 1)), side((-1, -.6), (.1, 1)), side((1, -.2), (.6, -1)), edge=.4)
# An aeroplane with one engine: nose and floor, the glass under the wing, the tail.
body(166, 'plane-body', .56, (.66, 1.5), (-1.1, 3.85), side((3.85, 1.25), (3.6, 1.4), (2.0, 1.5)), side((3.85, .9), (3.4, .7), (2.6, .66)), side((-1.1, .95), (.3, .66)),
     plan((.56, 2.2), (.46, 3.5), (.34, 3.85)), plan((.56, -.2), (.42, -1.1)), ends((.56, 1.0), (.42, .66)), edge=.5)
body(167, 'plane-cabin', .545, (1.42, 2.14), (-1.15, 2.1), side((2.1, 1.45), (1.35, 2.14)), side((-1.15, 1.5), (-.35, 2.14)), plan((.545, 1.5), (.44, 2.1)),
     plan((.545, -.3), (.42, -1.15)), ends((.545, 1.6), (.47, 2.14)), edge=.3)
body(168, 'plane-tail', .5, (.85, 1.56), (-4.05, -.6), side((-4.05, 1.35), (-.9, .85)), plan((.5, -.6), (.07, -4.05)), ends((.5, 1.15), (.36, .85)), edge=.5)
# A coach of an elevated railway, its end at z=0.
car(169, 'metro', 1.49, (.98, 1.98), (-18.1, 0), [(0, 1.3), (-.02, 1.98)], [], [[(0, 1.1), (-.1, .98)]], [(1.49, -.22), (1.3, 0)], [], [(1.49, 1.6), (1.485, 1.98)],
    (1.485, (1.9, 3.66), (-18.1, -.02), [(-.02, 1.9), (-.12, 3.1), (-.35, 3.45), (-.9, 3.66)], [], [(1.485, -.22), (1.28, -.02)], [],
     [(1.485, 3.0), (1.36, 3.4), (.9, 3.66)], [(-18, 3), (-18, 1.9)], 3.0), edge=.1)
# A fast train: a stretch of its side, its glass, its roof, and the nose at z=0.
body(173, 'express', 1.68, (.4, 1.95), (-12.5, 12.5), ends((1.68, 1.1), (1.5, .4)), edge=.2)
body(174, 'express-cabin', 1.68, (1.9, 3.6), (-12.5, 12.5), ends((1.68, 2.1), (1.6, 2.9), (1.25, 3.42), (.7, 3.6)), edge=.3)
shell(175, 'express-roof', 'express-cabin', side((99, 2.72), (-99, 2.72)), within=(0, 3.2, 0), edge=.3)
body(176, 'express-nose', 1.68, (.4, 3.6), (-9, 0), side((0, 1.15), (-.5, 1.6), (-2.6, 2.4), (-5.2, 3.15), (-9, 3.6)), side((0, .8), (-.5, .4)),
     plan((.5, 0), (1.05, -.8), (1.45, -3.2), (1.68, -7)), ends((1.68, 2.1), (1.6, 2.9), (1.25, 3.42), (.7, 3.6)), ends((1.68, 1.1), (1.5, .4)), edge=.6)
shell(177, 'express-screen', 'express-nose', side((-3.0, 0), (-3.2, 3)), side((-5.0, 0), (-5.6, 4)), side((99, 2.42), (-99, 2.42)), within=(0, 2.5, -4), grow=.012, edge=.3)
# A ferry that goes both ways: the same at both ends.
row(178, 'ferry-hull', plan((1, .62), (.82, .84), (.45, 1)), plan((1, -.62), (.82, -.84), (.45, -1)), ends((1, .3), (.82, -1)), side((1, .2), (.93, -1)), side((-1, .2), (-.93, -1)), edge=.1)
# Cars of other decades, and some of today that are not everywhere.
car(180, 'fifties-car', 1.0185, (.22, .98), (-2.8575, 2.8575),
    [(2.8575, .62), (2.80, .85), (2.0, .93), (.9, .97), (-1.6, .98)], [(-2.75, .98), (-2.8575, .80)],
    [[(2.8575, .42), (2.68, .22)], [(-2.8575, .42), (-2.6, .24)]],
    [(1.0185, 2.25), (.94, 2.68), (.74, 2.8575)], [(1.0185, -2.4), (.95, -2.8575)], [(1.0185, .78), (.90, .98)],
    (.80, (.92, 1.427), (-1.4, .85), [(.85, .92), (.36, 1.34), (.12, 1.40), (-.2, 1.427)],
     [(-.6, 1.427), (-.9, 1.395), (-1.05, 1.34), (-1.4, .96)], [(.80, .42), (.55, .85)], [(.80, -.95), (.62, -1.4)],
     [(.80, .96), (.70, 1.34), (.5, 1.427)], [(-.97, 1.34), (-1.22, .96)], 1.33))
car(184, 'sixties-car', .66, (.16, .84), (-1.485, 1.485),
    [(1.485, .50), (1.41, .67), (1.1, .79), (.5, .84)], [(-1.02, .84), (-1.38, .72), (-1.485, .52)],
    [[(1.485, .34), (1.36, .16)], [(-1.485, .36), (-1.36, .18)]],
    [(.66, .98), (.57, 1.30), (.34, 1.485)], [(.66, -1.0), (.58, -1.30), (.38, -1.485)], [(.66, .62), (.57, .84)],
    (.57, (.78, 1.32), (-1.02, .70), [(.70, .78), (.30, 1.205), (.12, 1.29), (-.12, 1.32)],
     [(-.3, 1.32), (-.6, 1.26), (-.78, 1.17), (-1.02, .82)], [(.57, .32), (.42, .70)], [(.57, -.6), (.44, -1.02)],
     [(.57, .82), (.49, 1.21), (.33, 1.32)], [(-.60, 1.21), (-.70, .8)], 1.195), edge=.45)
car(188, 'sports-car', .965, (.10, .80), (-2.272, 2.272),
    [(2.272, .36), (2.14, .50), (1.45, .66), (.85, .74), (-1.6, .80)], [(-2.18, .80), (-2.272, .66)],
    [[(2.272, .24), (2.08, .10)], [(-2.272, .42), (-1.98, .14)]],
    [(.965, 1.62), (.84, 2.02), (.46, 2.272)], [(.965, -1.8), (.87, -2.272)], [(.965, .54), (.80, .80)],
    (.72, (.64, 1.196), (-1.8, 1.28), [(1.28, .64), (.36, 1.10), (.1, 1.17), (-.16, 1.196)],
     [(-.3, 1.196), (-.85, 1.12), (-1.8, .78)], [(.72, .5), (.44, 1.28)], [(.72, -.4), (.46, -1.8)],
     [(.72, .74), (.53, 1.10), (.34, 1.196)], [(-.62, 1.1), (-.72, .7)], 1.09), edge=.3)
car(192, 'campervan', .86, (.24, 1.12), (-2.14, 2.14),
    [(2.14, .74), (2.10, 1.0), (2.06, 1.12)], [(-2.10, 1.12), (-2.14, .9)],
    [[(2.14, .48), (2.0, .24)], [(-2.14, .54), (-1.95, .26)]],
    [(.86, 1.78), (.70, 2.03), (.36, 2.14)], [(.86, -1.85), (.68, -2.14)], [(.86, 1.0), (.845, 1.12)],
    (.845, (1.04, 1.94), (-2.1, 2.09), [(2.09, 1.04), (1.87, 1.62), (1.70, 1.82), (1.3, 1.94)],
     [(-1.5, 1.94), (-1.9, 1.82), (-2.1, 1.2)], [(.845, 1.72), (.66, 1.97), (.34, 2.09)], [(.845, -1.8), (.68, -2.1)],
     [(.845, 1.07), (.78, 1.64), (.60, 1.88), (.42, 1.94)], [(-1.62, 1.62), (-1.66, 1.04)], 1.62), edge=.4)
car(196, 'limousine', .9495, (.17, 1.06), (-3.2495, 3.2495),
    [(3.2495, .62), (3.18, .81), (2.55, .95), (1.75, 1.02), (-2.5, 1.06)], [(-3.1, 1.06), (-3.2495, .94)],
    [[(3.2495, .36), (3.08, .17)], [(-3.2495, .42), (-3.08, .19)]],
    [(.9495, 2.6), (.84, 3.05), (.54, 3.2495)], [(.9495, -2.6), (.88, -3.05), (.66, -3.2495)], [(.9495, .84), (.84, 1.06)],
    (.85, (.95, 1.598), (-2.7, 1.85), [(1.85, .95), (.98, 1.50), (.7, 1.565), (.3, 1.598)],
     [(-1.1, 1.598), (-1.7, 1.575), (-1.95, 1.51), (-2.7, 1.0)], [(.85, 1.0), (.6, 1.85)], [(.85, -1.85), (.66, -2.7)],
     [(.85, .98), (.68, 1.51), (.47, 1.598)], [(-1.72, 1.51), (-2.15, 1.0)], 1.49))
# An open car is a bonnet and a boot, and what is between them has no lid.
body(243, 'open-front', .8675, (.15, .87), (.38, 1.9575), side((1.9575, .50), (1.90, .64), (1.2, .81), (.38, .87)), side((1.9575, .3), (1.8, .15)),
     plan((.8675, 1.3), (.76, 1.72), (.44, 1.9575)), ends((.8675, .66), (.74, .87)), edge=.3)
body(244, 'open-rear', .8675, (.17, .90), (-1.9575, -.66), side((-1.9575, .76), (-1.88, .87), (-1.2, .90)), side((-1.9575, .4), (-1.8, .17)),
     plan((.8675, -1.35), (.78, -1.75), (.52, -1.9575)), ends((.8675, .68), (.76, .90)), edge=.3)
# A car of about 1930: a body that stands upright, and a bonnet like a box before it.
car(245, 'vintage-car', .70, (.50, 1.24), (-1.55, .62), [], [(-1.40, 1.24), (-1.55, 1.05)], [[(-1.55, .8), (-1.35, .50)]],
    [], [(.70, -1.25), (.54, -1.55)], [(.70, 1.0), (.68, 1.24)],
    (.68, (1.18, 1.82), (-1.45, .60), [(.60, 1.62), (.52, 1.76), (.3, 1.82)], [(-1.05, 1.82), (-1.35, 1.72), (-1.45, 1.4)], [], [(.68, -1.22), (.54, -1.45)],
     [(.68, 1.64), (.6, 1.77), (.42, 1.82)], [(-1.0, 1.64), (-1.0, 1.18)], 1.64), edge=.25)
body(249, 'vintage-hood', .42, (.62, 1.23), (.58, 1.56), plan((.42, .58), (.31, 1.56)), ends((.42, .9), (.37, 1.12), (.2, 1.23)), edge=.3)
# The tub of a racing car, its nose ahead.
body(250, 'racing-tub', .37, (.10, .64), (-.9, 2.6), side((2.6, .26), (.95, .60), (.3, .64)), side((2.6, .18), (1.5, .10)), plan((.37, .55), (.09, 2.6)), ends((.37, .42), (.26, .64)), edge=.4)
# The bonnet of a tractor, a cabin with much glass, and a bucket that opens to the back.
body(251, 'tractor-hood', .235, (.70, 1.20), (-.10, 1.42), side((1.42, 1.0), (1.34, 1.15), (1.0, 1.20)), plan((.235, 1.15), (.16, 1.42)), ends((.235, 1.0), (.14, 1.20)), edge=.4)
row(252, 'cabin', side((1, -.35), (.72, 1)), side((1, -.35), (.92, -1)), ends((1, .2), (.86, 1)), edge=.12)
row(253, 'bucket', side((-1, 1), (-1, -.2), (-.35, -1))[1:], side((1, .55), (.1, -1)), edge=.1)
# The front of a small three-wheeler, and a deep hull with a fine bow for sails.
body(254, 'rickshaw-front', .52, (.22, 1.0), (.62, 1.3175), side((1.3175, .5), (1.08, 1.0)), side((1.3175, .4), (1.1, .22)), plan((.52, .72), (.38, 1.12), (.16, 1.3175)), ends((.52, .7), (.42, 1.0)), edge=.5)
row(255, 'yacht', plan((1, -.1), (.86, .35), (.5, .75), (.03, 1)), plan((1, -.35), (.82, -1)), ends((1, .4), (.4, -1)), side((.6, -1), (1, .75)), side((-.88, -1), (-1, .3)), edge=.15)
# --- what is left when something breaks (dist/shatter.js), from 200 -----------
def shard(at, name, *points, edge=.3):
    """A flat piece, thin across: its corners (z, y) going round, any outline
    without a dent. Cuts that run straight across are not mirrored."""
    mid = [sum(p[i] for p in points)/len(points) for i in (0, 1)]
    loop = zip(points, points[1:]+points[:1])
    row(at, name, *[side(a, b) for a, b in loop if not any(a[i] == b[i] and abs(a[i]) == 1 for i in (0, 1))],
        within=(0, mid[1], mid[0]), edge=edge)


# The outlines come out of 1500 pieces that dist/shatter.js cracked: these are the
# ones that together lie closest to all of them. A piece may be turned over, so no
# row is the mirror image of another.
shard(200, 'shard-dagger', (-1, -1), (1, -1), (0, 1))
shard(201, 'shard-dagger-bent', (-1, -1), (1, -1), (.2, 1))
shard(202, 'shard-blade', (-1, -1), (1, -1), (.4, 1))
shard(203, 'shard-blade-bent', (-1, -1), (1, -1), (.6, 1))
shard(204, 'shard-thorn', (-1, -1), (1, -1), (.8, 1))
shard(205, 'shard-corner', (-1, -1), (1, -1), (1, 1))
shard(206, 'shard-dagger-blunt', (-1, -1), (1, -1), (-.11, 1), (-.36, .9))
shard(207, 'shard-kite', (-1, -1), (1, -1), (.33, 1), (-.81, .22))
shard(208, 'shard-corner-cut', (-1, -1), (1, -1), (1, .74), (.68, 1))
shard(209, 'shard-kite-long', (-1, -1), (1, -1), (.07, 1), (-.81, .26))
shard(210, 'shard-block', (-1, -1), (1, -1), (1, 1), (-.75, 1))
shard(211, 'shard-trapezoid', (-1, -1), (1, -1), (1, 1), (-.4, 1))
shard(212, 'shard-kite-low', (-1, -1), (1, -1), (.92, -.27), (-.5, 1))
shard(213, 'shard-kite-wide', (-.83, -1), (1, -1), (-.22, 1), (-1, 0))
shard(214, 'shard-hatchet', (-1, -1), (1, -1), (.65, 1), (-1, .42))
shard(215, 'shard-ramp', (-1, -1), (1, -1), (1, 1), (-1, .02))
shard(216, 'shard-ramp-steep', (-1, -1), (1, -1), (.8, 1), (-.92, -.23))
shard(217, 'shard-trapezoid-short', (-1, -1), (1, -1), (0, 1), (-.58, 1))
shard(218, 'shard-five', (-.91, -1), (1, -1), (.65, .84), (-.67, 1), (-1, .52))
shard(219, 'shard-six', (-1, -1), (.83, -1), (1, -.8), (.93, .28), (-.25, 1), (-.94, -.31))
shard(220, 'shard-five-long', (-.93, -1), (1, -1), (.78, .15), (.14, 1), (-1, -.7))
shard(221, 'shard-five-low', (-.76, -1), (.86, -1), (1, -.05), (-.47, 1), (-1, .77))
shard(222, 'shard-house', (-1, -1), (1, -1), (.87, .27), (.26, 1), (-.81, -.12))
shard(223, 'shard-five-block', (-.74, -1), (1, -1), (1, .93), (-.16, 1), (-1, -.28))
# Half a stick of wood, torn off at an angle. z along the grain, its torn end ahead.
shard(224, 'snap-short', (-1, -1), (1, -1), (.84, 1), (-1, 1), edge=.1)
shard(225, 'snap', (-1, -1), (1, -1), (.5, 1), (-1, 1), edge=.1)
shard(226, 'snap-long', (-1, -1), (1, -1), (-.1, 1), (-1, 1), edge=.1)
# Lumps of what breaks into blocks. No two sides of them are quite square.
row(228, 'lump-square', side((1, .8), (.86, -1)), side((-.7, 1), (-1, .3)), ends((1, .2), (.8, 1)), plan((1, -.5), (.75, -1)), edge=.12)
row(229, 'lump-wedge', side((1, -.6), (.45, 1)), side((-1, .7), (-.8, -1)), ends((1, .4), (.86, -1)), edge=.12)
row(230, 'lump-roof', ends((1, .1), (.35, 1)), side((.6, 1), (1, -.2)), side((-1, .5), (-.75, 1)), side((-1, -.6), (-.7, -1)), edge=.12)
row(231, 'lump-keel', ends((1, -.2), (.55, -1)), plan((1, .3), (.6, 1)), side((-1, .1), (-.6, 1)), side((1, .4), (.82, 1)), edge=.12)
row(232, 'lump-tooth', slant((1, -.4, 0), (.5, 1, -.3), (.6, .3, 1)), side((-1, -.3), (-.55, 1)), side((1, -.5), (.6, -1)), edge=.12)
row(233, 'lump-slab', side((1, .9), (.7, -1)), side((-.75, 1), (-1, -.8)), plan((1, .5), (.8, 1)), plan((1, -.2), (.85, -1)), edge=.12)
# The same for what crumbles: snow, bread, earth. Their edges look soft.
row(236, 'clod-round', ends((1, .45), (.6, 1)), ends((1, -.4), (.62, -1)), side((.6, 1), (1, .35)), side((-.5, 1), (-1, .5)), side((.55, -1), (1, -.45)), side((-.6, -1), (-1, -.3)),
    plan((1, .4), (.55, 1)), plan((1, -.45), (.5, -1)), edge=1.)
row(237, 'clod-long', ends((1, .3), (.5, 1)), ends((1, -.55), (.7, -1)), side((.3, 1), (1, .1)), side((-.6, 1), (-1, .4)), side((.7, -1), (1, -.5)), side((-.4, -1), (-1, -.4)),
    plan((1, .2), (.5, 1)), plan((1, -.5), (.6, -1)), edge=1.)
row(238, 'clod-flat', ends((1, .2), (.7, 1)), ends((1, -.2), (.8, -1)), side((.5, 1), (1, .2)), side((-.8, 1), (-1, 0)), side((-.5, -1), (-1, -.5)), side((.8, -1), (1, -.1)),
    plan((1, .5), (.4, 1)), plan((1, -.3), (.6, -1)), edge=1.)
# A carton that fell on a corner, on an edge, and one that was sat on.
row(240, 'dent-corner', slant((1, .25, .9), (.8, 1, .5), (.35, .8, 1)), edge=.12)
row(241, 'dent-edge', side((.62, 1), (.9, .72), (1, .3)), edge=.12)
row(242, 'dent-sat', ends((.93, 1), (1, .2)), ends((1, -.1), (.95, -1)), side((.9, 1), (1, .3)), side((-1, 1), (-.93, -1)), edge=.2)


def pack(x, y):
    return (x & 65535) | (y & 65535) << 16


def words(r):
    line = [len(r['cuts']) | r['open'] << 4 | r['edge'] << 8, r['crown']]
    if r.get('seams'):
        a, b, c, wheel, sill, axle, arch = r['seams']
        line[1] |= (sill & 255) << 8 | (axle & 255) << 16 | arch << 24
    for a, b, c, k in r['cuts']:
        line += [pack(a, b), pack(c, k)]
    if r.get('seams'):
        line += [0]*(WORDS-2-len(line))+[pack(r['seams'][0], r['seams'][1]), pack(r['seams'][2], r['seams'][3])]
    return line


# What both kernels ask of the table. optics/interior.py puts these words into
# the shader, next to the solids that use them.
wgsl = f'''const hullAt={HULLS}u;
// The coast of the world map follows the hulls.
const coastAt={COAST}u;
// a*x+b*y+c*z<=k holds inside, for x of either sign.
struct Cut{{a:f32,b:f32,c:f32,k:f32}}
fn hullCuts(row:i32)->i32{{return i32(glyph[hullAt+{WORDS}u*u32(row)]&15u);}}
// 0 where another piece goes on.
fn hullFoot(row:i32)->f32{{return f32(1u-((glyph[hullAt+{WORDS}u*u32(row)]>>4u)&1u));}}
fn hullTop(row:i32)->f32{{return f32(1u-((glyph[hullAt+{WORDS}u*u32(row)]>>5u)&1u));}}
fn hullEdge(row:i32)->f32{{return f32(glyph[hullAt+{WORDS}u*u32(row)]>>8u)*.001;}}
// How far the middle of a panel stands out: pressed steel is never flat. The
// normal at its rim leans by this much.
fn hullCrown(row:i32)->f32{{return f32(glyph[hullAt+{WORDS}u*u32(row)+1u]&255u)*.01;}}
// The shut lines of a car, in metres from the middle of its body. 0 to 2: where the
// doors begin and end, 3: the wheel behind, 4: the foot of the doors, 5: the height of
// that wheel, 6: the radius of its arch. The first is 0 where there are none.
fn hullSeam(row:i32,i:i32)->f32{{
 let at=hullAt+{WORDS}u*u32(row);
 if(i<4){{let w=glyph[at+{WORDS-2}u+u32(i>>1u)];return f32(i32(w<<(16u-16u*u32(i&1)))>>16u)*.01*f32((glyph[at]&15u)<{CUTS}u);}}
 return f32(i32(glyph[at+1u]<<(48u-8u*u32(i)))>>24u)*.01;
}}
fn hullCut(row:i32,i:i32)->Cut{{
 let at=hullAt+{WORDS}u*u32(row)+2u*u32(i);
 let p=unpack2x16snorm(glyph[at+2u]);let q=unpack2x16snorm(glyph[at+3u]);
 return Cut(p.x,p.y,q.x,q.y);
}}
'''


def emit(out):
    number = lambda v: '0' if not v else f'{v/STEPS:.8f}'.rstrip('0')+'f'
    quote = lambda v: json.dumps(v, separators=(',', ':'))
    last = max(table)+1
    c = '// Generated by optics/hull.py.\ntypedef struct {float a,b,c,k;} Cut;\n'
    group = lambda values: '{'+','.join(values)+'}'
    heads = [f'[{i}]='+group([str(len(r['cuts'])), str(r['edge']), str(r['open']), str(r['crown'])]) for i, r in sorted(table.items())]
    c += f'static const uint16_t hullHeads[{last}][4]='+group(heads)+';\n'
    c += f'static const int16_t hullSeams[{last}][7]='+group([f'[{i}]='+group([str(v) for v in r['seams']]) for i, r in sorted(table.items()) if r.get('seams')])+';\n'
    c += f'static const Cut hullSheet[{last}][{CUTS}]={{\n'
    for i, r in sorted(table.items()):
        if r['cuts']:
            c += f'[{i}]='+group([group([number(v) for v in cut]) for cut in r['cuts']])+',\n'
    c += f'''}};
static inline int hullCuts(int row){{return row<{last}?hullHeads[row][0]:0;}}
static inline float hullEdge(int row){{return row<{last}?(float)hullHeads[row][1]*.001f:0;}}
static inline float hullCrown(int row){{return row<{last}?(float)hullHeads[row][3]*.01f:0;}}
static inline float hullSeam(int row,int i){{return row<{last}?(float)hullSeams[row][i]*.01f:0;}}
static inline float hullFoot(int row){{return row<{last}&&hullHeads[row][2]&1?0:1;}}
static inline float hullTop(int row){{return row<{last}&&hullHeads[row][2]&2?0:1;}}
static inline Cut hullCut(int row,int i){{return hullSheet[row][i];}}
'''
    (out/'optics/hull-table.h').write_text(c)
    js = '''// Generated by optics/hull.py: convex bodies cut from a box. Ids belong to saved
// scenes and are append-only. A cut keeps a*x+b*y+c*z<=k in the box from -1 to 1,
// for x of either sign. edge is how round its edges look, as a share of the
// shortest half side. open: 1 where its foot goes on in another piece, 2 where its
// top does. at and half: the box of a row that was drawn in metres.
const rows=[
'''
    js += ''.join(' '+quote([i, r['name'], r['edge'], words(r)]+([r['own']] if r['own'] else []))+',\n' for i, r in sorted(table.items()))
    js += f'''],short=v=>(v<<16>>16)/{STEPS}
export const hulls=Object.freeze(rows.map(([id,name,edge,words,own])=>{{
 const cuts=[]
 for(let i=2;i<2+2*(words[0]&15);i+=2)cuts.push(Object.freeze([short(words[i]),short(words[i]>>>16),short(words[i+1]),short(words[i+1]>>>16)]))
 return Object.freeze({{id,name,edge:edge/1000,open:words[0]>>4&3,cuts:Object.freeze(cuts),...(own&&{{at:Object.freeze([0,own[0],own[1]]),half:Object.freeze(own.slice(2))}})}})
}}))
const byName=new Map(hulls.map(h=>[h.name,h.id]))
export const hullId=name=>byName.get(name)
// The same numbers as optics/hull-table.h, for binding 4 behind the substances.
export const hullRows={ROWS},hullRow={WORDS}
let packed
export function hullTable(){{
 if(packed)return packed
 packed=new Uint32Array(hullRow*hullRows)
 for(const [id,,,words] of rows)packed.set(words,id*hullRow)
 return packed
}}
'''
    (out/'dist/hull.js').write_text(js)


if __name__ == '__main__':
    emit(Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent)
