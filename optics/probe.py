"""What the probes need to know about matter. One table for both kernels.

Lengths of a material's form are nm. The forms are nominal: they set how a
class of material looks between 70 um and the lattice, never a measurement
of the site under the pointer. Shell exponents follow Slater, Phys. Rev. 36,
57 (1930). Nuclear sizes are measured charge radii (docs/materials.md).
"""
from math import gamma, pi, log
from pathlib import Path

# Electrons per Slater group, 1s | 2sp | 3sp | 3d | 4sp | 4d | 4f | 5sp | 5d | 6sp.
shells = {
    1: (1,), 6: (2,4), 7: (2,5), 8: (2,6), 13: (2,8,3), 14: (2,8,4), 16: (2,8,6),
    20: (2,8,8,0,2), 22: (2,8,8,2,2), 24: (2,8,8,5,1), 26: (2,8,8,6,2),
    28: (2,8,8,8,2), 29: (2,8,8,10,1), 30: (2,8,8,10,2),
    47: (2,8,8,10,8,10,0,1), 79: (2,8,8,10,8,10,14,8,10,1), 82: (2,8,8,10,8,10,14,8,10,4),
}
principal = (1, 2, 3, 3, 4, 4, 4, 5, 5, 6)
diffuse = (0, 0, 0, 1, 0, 1, 1, 0, 1, 0)
effective = {1: 1., 2: 2., 3: 3., 4: 3.7, 5: 4., 6: 4.2}
bohr = .0529177211  # nm

def orbitals(Z):
    """(electrons, power of r, decay per nm, log of the density at r = 1 nm)"""
    config = shells[Z]
    assert sum(config) == Z, Z
    rows = []
    for g, count in enumerate(config):
        if not count:
            continue
        n = principal[g]
        screen = (.30 if g == 0 else .35)*(count-1)
        for h in range(g):
            screen += config[h]*(.85 if not diffuse[g] and principal[h] == n-1 else 1.)
        nn = effective[n]
        zeta = (Z-screen)/nn/bohr
        norm = (2*nn+1)*log(2*zeta) - log(gamma(2*nn+1)) - log(4*pi)
        rows.append((count, 2*nn-2, 2*zeta, log(count)+norm))
    return rows

# Between 70 um and the lattice a material is a mat of fibres, a packing of
# grains or a frozen liquid. A new material picks a program and its numbers.
#   fibre: octaves over 25 nm, spread of the beds, -
#   grain: leaning faces and grooves, domes, ledges
# then the share of the micrometre relief that the surface keeps, and for
# grains the share of each generation: 8 um, 1 um, 128 nm, 32 nm.
fibre, grain, ice = 0, 1, 2
forms = {
    'Cellulose': (fibre, 0, .85, .0, 1.), 'Protein': (fibre, 1, .18, .0, 1.),
    'Silica': (grain, 1., .3, .0, 1., (1.,.9,.5,.3)), 'Water': (ice, .5, .0, .0, .3, (.5,.0,.0,.0)),
    'Chitin': (fibre, 0, .5, .0, 1.),
    'Gold': (grain, .0, 1., .0, .5, (.35,.6,.9,.6)), 'Chromium': (grain, .5, .5, .0, .5, (.7,.4,.7,.4)),
    'Iron': (grain, 1., .1, .8, .5, (1.,.6,.4,.2)), 'Copper': (grain, 1., .12, 1., .5, (1.,.5,.3,.2)),
    'Calcite': (grain, 1., .0, .9, 1., (1.,.7,.4,.1)), 'Gypsum': (fibre, 1, .9, .0, 1.),
    'Aluminium': (grain, .4, .7, .5, .5, (.8,.7,.6,.3)), 'Zinc': (grain, .8, .1, 1., .5, (1.,.8,.4,.2)),
    'Titanium': (grain, .9, .3, .6, .5, (.9,.7,.5,.2)), 'Hematite': (grain, .5, .8, .3, 1., (.5,.8,.9,.7)),
    'Rutile': (grain, .2, 1., .0, 1., (.2,.5,1.,.3)), 'Silicon': (grain, 1., .0, .6, .6, (1.,.9,.45,.2)),
    'Polyethylene': (fibre, 1, .35, .0, 1.), 'Bitumen': (grain, .0, .9, .0, 1., (.7,.55,.4,.3)),
    'Nickel': (grain, .1, 1., .2, .5, (.3,.8,.7,.4)), 'Silver': (grain, .1, .9, .3, .5, (.5,.8,.6,.3)),
    'Lead': (grain, .4, .7, .2, .5, (1.,.7,.5,.3)),
}

# Atoms per formula unit, density in g/cm3 and the escape depth of slow
# electrons in nm: about one in metals, up to ten in insulators. Protein is
# the glycine-alanine repeat of silk. Water is weighed as ice.
matter = {
    'Cellulose': ({6:6,1:10,8:5}, 1.5, 6), 'Protein': ({6:15,1:24,7:6,8:7}, 1.35, 6),
    'Silica': ({14:1,8:2}, 2.2, 6), 'Water': ({1:2,8:1}, .92, 6.5), 'Chitin': ({6:8,1:13,7:1,8:5}, 1.42, 6),
    'Gold': ({79:1}, 19.3, 1), 'Chromium': ({24:1}, 7.19, 1.5), 'Iron': ({26:1}, 7.87, 1.5),
    'Copper': ({29:1}, 8.96, 1.5),
    'Calcite': ({20:1,6:1,8:3}, 2.71, 6), 'Gypsum': ({20:1,16:1,8:6,1:4}, 2.31, 6),
    'Aluminium': ({13:1}, 2.70, 1.5), 'Zinc': ({30:1}, 7.14, 1.5), 'Titanium': ({22:1}, 4.51, 1.5),
    'Hematite': ({26:2,8:3}, 5.26, 5), 'Rutile': ({22:1,8:2}, 4.25, 5), 'Silicon': ({14:1}, 2.33, 3),
    'Polyethylene': ({6:1,1:2}, .95, 6.5), 'Bitumen': ({6:100,1:140,16:2}, 1.03, 6.5),
    'Nickel': ({28:1}, 8.91, 1.5), 'Silver': ({47:1}, 10.49, 1), 'Lead': ({82:1}, 11.34, 1.5),
}

def rest(name):
    """What each generation leaves behind on a film too coarse to show it: the
    mean square slope that gives its mean yield, and its mean shade. Averages
    over the forms of probe.wgsl, so the grey level does not depend on the film."""
    kind, *form = forms[name][:4]
    escape = matter[name][2]
    if kind == fibre:
        return [(1.12/(1+15*escape/(25*2**(form[0]+6-3*i))), .84) for i in range(3)]
    faces, domes, ledges = form
    # The mean of exp(-distance from the boundary / t) over grains of unit size.
    edge = lambda t: 4*t/(1+3.3*t)
    rows = []
    for size, share in zip((8192, 1024, 128, 32), forms[name][5]):
        e = escape/size
        slope = share*share*(faces**2*(.082+1.69*edge(.009+.5*e)) + .93*domes**2 +
                             2.2*faces*domes*edge(.018+e) + 2.25*ledges**2*min(.6, .055+13.8*e))
        rows.append((slope/(1+.55*slope), 1-share*min(.8, .5*faces+.62*domes)*edge(.02+.8*e)))
    return rows

def emit(root: Path, data):
    lines = ['// Generated by optics/probe.py. Slater shells: electrons, power of r,',
             '// decay per nm, log density at 1 nm. Zero ends an element.',
             'typedef struct {float count,power,decay,scale;} Orbital;',
             'typedef struct {int Z;Orbital shell[11];} Electrons;',
             'static const Electrons electronTable[]={']
    for Z in shells:
        rows = ','.join('{'+','.join(f'{v:.7g}f' if '.' in f'{v:.7g}' or 'e' in f'{v:.7g}' else f'{v:.7g}.f' for v in row)+'}' for row in orbitals(Z))
        lines.append(f' {{{Z},{{{rows}}}}},')
    lines.append('};')
    (root/'electrons.h').write_text('\n'.join(lines)+'\n')
    return {i: forms[row[0]] for i, row in enumerate(data)}
