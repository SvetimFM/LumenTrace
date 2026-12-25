"""From a measured spectrum to the numbers that the kernels multiply light with.

Everything here works on the grid of optics/measured: 41 averages over 10 nm
from 380 to 780 nm. rgb() is what a camera frame shows under daylight, bands()
is what the 12 wavelengths of a spectral still (optics/spectrum.h) reflect.
"""
# CIE 1931 2 degree observer (CIE 15) and standard illuminant D65 (ISO 11664-2).
OBSERVER = '''
.001368 .000039 .006450 49.9755
.004243 .000120 .020050 54.6482
.014310 .000396 .067850 82.7549
.043510 .001210 .207400 91.4860
.134380 .004000 .645600 93.4318
.283900 .011600 1.385600 86.6823
.348280 .023000 1.747060 104.865
.336200 .038000 1.772110 117.008
.290800 .060000 1.669200 117.812
.195360 .090980 1.287640 114.861
.095640 .139020 .812950 115.923
.032010 .208020 .465180 108.811
.004900 .323000 .272000 109.354
.009300 .503000 .158200 107.802
.063270 .710000 .078250 104.790
.165500 .862000 .042160 107.689
.290400 .954000 .020300 104.405
.433450 .994950 .008750 104.046
.594500 .995000 .003900 100.000
.762100 .952000 .002100 96.3342
.916300 .870000 .001650 95.7880
1.026300 .757000 .001100 88.6856
1.062200 .631000 .000800 90.0062
1.002600 .503000 .000340 89.5991
.854450 .381000 .000190 87.6987
.642400 .265000 .000050 83.2886
.447900 .175000 .000020 83.6992
.283500 .107000 0 80.0268
.164900 .061000 0 80.2146
.087400 .032000 0 82.2778
.046770 .017000 0 78.2842
.022700 .008210 0 69.7213
.011359 .004102 0 71.6091
.005790 .002091 0 74.3490
.002899 .001047 0 61.6040
.001440 .000520 0 69.8856
.000690 .000249 0 75.0870
.000332 .000120 0 63.5927
.000166 .000060 0 46.4182
.000083 .000030 0 66.8054
.000042 .000015 0 63.3828'''
GRID = range(380, 781, 10)
BANDS = [410+25*i for i in range(12)]
# XYZ to linear sRGB, IEC 61966-2-1.
SRGB = ((3.2404542, -1.5371385, -.4985314), (-.9692660, 1.8760108, .0415560), (.0556434, -.2040259, 1.0572252))
observer = [tuple(map(float, line.split())) for line in OBSERVER.split('\n')[1:]]
white = [sum(o[i]*o[3] for o in observer) for i in range(3)]


def integral(spectrum):
    """Linear sRGB of a reflectance under D65. White paper is 1, 1, 1."""
    # Dividing by the white of this grid removes its rounding, not its colour.
    xyz = [sum(o[i]*o[3]*r for o, r in zip(observer, spectrum))/white[i]*w
           for i, w in enumerate((.95047, 1., 1.08883))]
    return [sum(m*c for m, c in zip(row, xyz)) for row in SRGB]


def display(rgb):
    """The nearest colour of a screen with the same luminance.

    Gold is more saturated than sRGB can show. A channel above one would give
    off more light than falls on it, so that every mirror image of a gold ball
    in another one would get brighter.
    """
    y = .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
    keep = 1.
    for c in rgb:
        if c > 1:
            keep = min(keep, (1-y)/(c-y))
        if c < 0:
            keep = min(keep, y/(y-c))
    return [y+keep*(c-y) for c in rgb]


def rgb(spectrum):
    return display(integral(spectrum))


def smooth(a, b, x):
    t = min(1, max(0, (x-a)/(b-a)))
    return t*t*(3-2*t)


# bandResponse() in optics/spectrum.h. The three rows always add up to one.
def response(nm):
    r, b = smooth(560, 640, nm), 1-smooth(450, 540, nm)
    return r, 1-r-b, b


def solve(m, y):
    """The x of m x = y for a small, well conditioned square matrix."""
    n = len(m)
    a = [list(row)+[v] for row, v in zip(m, y)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(a[r][i]))
        a[i], a[p] = a[p], a[i]
        for r in range(n):
            if r != i:
                k = a[r][i]/a[i][i]
                a[r] = [u-k*v for u, v in zip(a[r], a[i])]
    return [a[i][n]/a[i][i] for i in range(n)]


# Three wavelengths 100 nm apart make one colour, and four such sets one still.
# developed[4*c+p] is what channel c of set p takes from each of the 12 bands.
developed = []
for channel in range(3):
    for phase in range(4):
        lanes = [8+phase-4*lane for lane in range(3)]
        rows = [response(BANDS[i]) for i in lanes]
        weight = solve([[rows[l][c] for l in range(3)] for c in range(3)], [float(c == channel) for c in range(3)])
        line = [0.]*12
        for i, w in zip(lanes, weight):
            line[i] = w
        developed.append(line)
picture = [[sum(developed[4*c+p][i] for p in range(4))/4 for i in range(12)] for c in range(3)]
gram = [[sum(a*b for a, b in zip(u, v)) for v in picture] for u in picture]


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def sensor(bands):
    """The colour of a spectral still of an evenly lit wall."""
    return [dot(line, bands) for line in picture]


def average(spectrum, nm, width=25.):
    """Mean over one band, from the straight lines between the samples."""
    total, n = 0., 50
    for i in range(n):
        x = (nm+width*((i+.5)/n-.5)-GRID[0])/10
        k = min(39, max(0, int(x)))
        total += spectrum[k]+(spectrum[k+1]-spectrum[k])*(x-k)
    return total/n


def bands(spectrum, colour, reflectance=True):
    """12 measured bands that a spectral still turns into the given colour.

    The film of a still is not the eye: its three layers are wider. The same
    paint would change colour when a moving view stops and is exposed. Of all
    changes that repair it, take the smallest: it is orthogonal to everything
    the film cannot tell apart. No band may reflect less than nothing or more
    than everything, and no set of three may develop to a negative channel,
    since the exposure clips that.
    """
    start = [average(spectrum, nm) for nm in BANDS]

    def match(b):
        k = solve(gram, [c-s for c, s in zip(colour, sensor(b))])
        return [x+sum(k[c]*picture[c][i] for c in range(3)) for i, x in enumerate(b)]
    x = match(start)
    if not reflectance:
        return x
    limits = [([-w for w in line], 0.) for line in developed]
    limits += [([-float(i == j) for j in range(12)], 0.) for i in range(12)]
    limits += [([float(i == j) for j in range(12)], 1.) for i in range(12)]
    # Dykstra's alternating projections find the nearest point of them all.
    held = [[0.]*12 for _ in limits]
    for turn in range(4000):
        worst = 0.
        for at, (a, top) in enumerate(limits):
            y = [u+v for u, v in zip(x, held[at])]
            over = dot(a, y)-top
            worst = max(worst, dot(a, x)-top)
            step = max(0, over)/dot(a, a)
            x = [u-step*w for u, w in zip(y, a)]
            held[at] = [step*w for w in a]
        x = match(x)
        if worst < 1e-7:
            break
    return [min(1, max(0, v)) for v in x]


def conductor(n, k, mu):
    """Reflectance of a metal in air for unpolarized light, exact."""
    s2 = 1-mu*mu
    d = n*n-k*k-s2
    root = (d*d+4*n*n*k*k)**.5
    a = (max(0, .5*(root+d)))**.5
    rs = (root+mu*mu-2*a*mu)/(root+mu*mu+2*a*mu)
    rp = rs*(mu*mu*root+s2*s2-2*a*mu*s2)/(mu*mu*root+s2*s2+2*a*mu*s2)
    return .5*(rs+rp)


def curve(f0, a, b, mu):
    """The same as a few products, as optics/substance.wgsl computes it."""
    x4 = (1-mu)**4
    return f0+(1-f0)*x4*(1-mu)-mu*x4*(a+b*x4)


def grazing(f0, exact):
    """The two numbers that bend Schlick's curve onto the exact one.

    The dip of a metal before grazing incidence is wider than the single term
    of Lazanyi and Szirmay-Kalos (2005). Two powers follow it. exact lists
    (mu, reflectance). Lawson's weights turn a least squares fit into the one
    with the least worst error.
    """
    rows = [(mu*(1-mu)**4, mu*(1-mu)**8, f0+(1-f0)*(1-mu)**5-e) for mu, e in exact]
    weight = [1.]*len(rows)
    best = None
    for _ in range(300):
        m = [[sum(w*r[i]*r[j] for w, r in zip(weight, rows)) for j in range(2)] for i in range(2)]
        a, b = solve(m, [sum(w*r[i]*r[2] for w, r in zip(weight, rows)) for i in range(2)])
        error = [abs(r[2]-a*r[0]-b*r[1]) for r in rows]
        worst = max(error)
        if best is None or worst < best[0]:
            best = worst, a, b
        weight = [w*(e/worst+.001) for w, e in zip(weight, error)]
        total = sum(weight)
        weight = [w/total for w in weight]
    return best[1:]
