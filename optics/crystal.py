"""Unit cells of the crystals, one table for the drawings and the probes.

A structure is its cell, the generators of its space group and the sites of a
published refinement, all named in docs/materials.md. Lengths are nm. The beam
looks down one zone axis. "across" and "up" are lattice vectors that span a
rectangle on the film, so a plate of whole rectangles repeats without a seam.
Gypsum alone leans: one step up is also a step along the beam.
"""
from math import cos, sin, radians, sqrt, floor
from pathlib import Path

inverse = lambda x, y, z: (-x, -y, -z)
shift = lambda a, b, c: lambda x, y, z: (x+a, y+b, z+c)
groups = {
    'R-3c': [lambda x, y, z: (-y, x-y, z), lambda x, y, z: (y, x, .5-z), inverse, shift(2/3, 1/3, 1/3)],
    'I2/c': [lambda x, y, z: (-x, y, .5-z), inverse, shift(.5, .5, .5)],
    'P42/mnm': [lambda x, y, z: (-y, -x, z), lambda x, y, z: (.5+y, .5-x, .5-z), inverse],
    'Pnam': [lambda x, y, z: (.5-x, .5+y, -z), inverse],
    'F': [shift(0, .5, .5), shift(.5, 0, .5)],
}
number = dict(H=1, C=6, O=8, Si=14, S=16, Ca=20, Ti=22, Fe=26)
# cell a, b, c, beta, gamma | group | sites, the highlighted one first |
# across, up, along the beam | rectangles in a plate | longest bond of a pair
crystals = {
    'Calcite': ((.4988, .4988, 1.7061, 90, 120), 'R-3c',
        [('Ca', 0, 0, 0), ('C', 0, 0, .25), ('O', .2567, 0, .25)],
        ((1, 0, 0), (1, 2, 0), (0, 0, 1)), (8, 5), {'CO': .14, 'CaO': .25}),
    'Gypsum': ((.5679, 1.5202, .6522, 118.43, 90), 'I2/c',
        [('S', 0, .07705, .75), ('Ca', .5, .07967, .25), ('O', .9632, .1319, .55047), ('O', .75822, .02226, .66709),
         ('O', .3796, .18212, .45881), ('H', .25112, .16158, .50372), ('H', .40458, .24275, .49217)],
        ((0, 1, 0), (1, 0, 0), (0, 0, 1)), (3, 12), {'OS': .16, 'CaO': .27, 'HO': .12}),
    'Hematite': ((.50346, .50346, 1.37473, 90, 120), 'R-3c',
        [('Fe', 0, 0, .35534), ('O', .3056, 0, .25)],
        ((1, 0, 0), (1, 2, 0), (0, 0, 1)), (8, 5), {'FeO': .22}),
    'Rutile': ((.45937, .45937, .29587, 90, 90), 'P42/mnm',
        [('Ti', 0, 0, 0), ('O', .30478, .30478, 0)],
        ((1, 0, 0), (0, 1, 0), (0, 0, 1)), (9, 9), {'OTi': .21}),
    'Silicon': ((.5430941, .5430941, .5430941, 90, 90), 'F',
        [('Si', 0, 0, 0), ('Si', .25, .25, .25)],
        ((0, 0, 1), (.5, -.5, 0), (.5, .5, 0)), (8, 11), {'SiSi': .25}),
    'Polyethylene': ((.7121, .4851, .2548, 90, 90), 'Pnam',
        [('C', .044183, .059859, .25), ('H', .18636, .011509, .25), ('H', .027079, .277646, .25)],
        ((1, 0, 0), (0, 1, 0), (0, 0, 1)), (6, 9), {'CC': .16, 'CH': .12}),
}


def orbit(site, group):
    found = [tuple(v % 1 for v in site)]
    for p in found:
        for move in groups[group]:
            q = tuple(v % 1 for v in move(*p))
            if all(any(abs((a-b+.5) % 1-.5) > 1e-4 for a, b in zip(q, r)) for r in found):
                found.append(q)
    return found


def rectangle(name):
    """Atoms of one rectangle over one period of depth, the highlighted one at
    the origin, and every bond once: from which atom, and where to."""
    (a, b, c, beta, gamma), group, sites, axes, _, reach = crystals[name]
    beta, gamma = radians(beta), radians(gamma)
    place = lambda p: (p[0]*a*sin(beta)+p[1]*b*cos(gamma), p[1]*b*sin(gamma), p[2]*c+p[0]*a*cos(beta))
    dot = lambda p, q: sum(s*t for s, t in zip(p, q))
    unit = lambda p: tuple(v/sqrt(dot(p, p)) for v in p)
    across, up, down = map(place, axes)
    period = sqrt(dot(down, down))
    ex, ez = unit(across), tuple(-v for v in unit(down))
    ey = (ez[1]*ex[2]-ez[2]*ex[1], ez[2]*ex[0]-ez[0]*ex[2], ez[0]*ex[1]-ez[1]*ex[0])
    if dot(up, ey) < 0:
        up = tuple(-v for v in up)
    w, h, lean = dot(across, ex), dot(up, ey), dot(up, ez)
    assert abs(dot(across, ez)) < 1e-9 and abs(dot(up, ex)) < 1e-9 and abs(dot(across, ey)) < 1e-9, name
    home, seen, atoms = place(sites[0][1:]), set(), []
    span = range(-4, 5)
    for element, *site in sites:
        for p in orbit(site, group):
            for i in span:
                for j in span:
                    for k in span:
                        d = tuple(u-v for u, v in zip(place((p[0]+i, p[1]+j, p[2]+k)), home))
                        x, y = dot(d, ex), dot(d, ey)
                        if not (-1e-6 <= x < w-1e-6 and -1e-6 <= y < h-1e-6):
                            continue
                        z = -((-dot(d, ez)+1e-6) % period-1e-6)
                        row = (round(x, 6)+0., round(y, 6)+0., round(z, 6)+0., element)
                        if row not in seen:
                            seen.add(row)
                            atoms.append(row)
    atoms.sort(key=lambda row: any(row[:3]))
    assert atoms[0] == (0, 0, 0, sites[0][0]), name
    bonds = []
    for i, (x, y, z, e) in enumerate(atoms):
        for u, v, t, f in atoms:
            limit = reach.get(''.join(sorted((e, f))))
            if not limit:
                continue
            for m in (-1, 0, 1):
                for n in (-1, 0, 1):
                    for l in range(-2, 3):
                        d = (u+m*w-x, v+n*h-y, t+n*lean+l*period-z)
                        if 1e-4 < sqrt(dot(d, d)) < limit and (round(d[2], 5), d[1], d[0]) > (0, 0, 0):
                            bonds.append((i, *d))
    return w, h, period, lean, atoms, bonds


def plate(name):
    w, h, *_ = rectangle(name)
    nx, ny = crystals[name][4]
    return round(nx*w, 9), round(ny*h, 9)


def emit(root: Path, names):
    """The table behind molecule.h and charge.h. A bond names its first atom and
    the step to the second."""
    f = lambda v: (lambda s: s+('f' if '.' in s else '.f'))(f'{round(v, 7)+0.:.7g}')
    head, atoms, bonds = [], [], []
    for name in crystals:
        w, h, period, lean, cell, links = rectangle(name)
        nx, ny = crystals[name][4]
        head.append(f' {{{names.index(name)},{nx},{ny},{len(atoms)},{len(cell)},{len(bonds)},{len(links)},{f(w)},{f(h)},{f(period)},{f(lean)}}}, // {name}')
        atoms += [f'{{{f(x)},{f(y)},{f(z)},{number[e]}}}' for x, y, z, e in cell]
        bonds += [f'{{{i},{f(x)},{f(y)},{f(z)}}}' for i, x, y, z in links]
    wrap = lambda rows: '\n'.join(' '+','.join(rows[i:i+4])+',' for i in range(0, len(rows), 4))
    (root/'crystal.h').write_text('''// Generated by optics/crystal.py from published unit cells. Lengths are nm.
// One rectangle of the film over one period of depth, the highlighted atom at
// the origin. A step up leans by "lean" along the beam.
enum {materialCount='''+str(len(names))+'''};
typedef struct {int material,nx,ny,atom,atoms,bond,bonds;float w,h,period,lean;} Crystal;
static const Crystal crystalTable[]={
'''+'\n'.join(head)+'''
};
static const struct {float x,y,z;int Z;} crystalAtom[]={
'''+wrap(atoms)+'''
};
static const struct {int from;float x,y,z;} crystalBond[]={
'''+wrap(bonds)+'''
};
''')
