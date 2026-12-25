"""The colour of the open sea from the plankton in it.

Morel and Maritorena, Bio-optical properties of oceanic waters: A reappraisal,
J. Geophys. Res. 106, 7163 (2001), https://doi.org/10.1029/2000JC000319.
Their equations have numbers here. Clear water scatters blue light back.
Chlorophyll takes the blue out and turns the sea green.
"""
import math

from colour import GRID, rgb

# Table 2: attenuation of pure sea water (1/m), exponent and factor of the
# chlorophyll, from 400 to 700 nm in steps of 5 nm.
TABLE = '''
.01042 .64358 .11748 .00890 .64776 .12066 .00812 .65175 .12259 .00765 .65555 .12326 .00758 .65917 .12269 .00768 .66259 .12086
.00770 .66583 .11779 .00792 .66889 .11372 .00885 .67175 .10963 .00990 .67443 .10560 .01148 .67692 .10165 .01182 .67923 .09776
.01188 .68134 .09393 .01211 .68327 .09018 .01251 .68501 .08649 .01320 .68657 .08287 .01444 .68794 .07932 .01526 .68903 .07584
.01660 .68955 .07242 .01885 .68947 .06907 .02188 .68880 .06579 .02701 .68753 .06257 .03385 .68567 .05943 .04090 .68320 .05635
.04214 .68015 .05341 .04287 .67649 .05072 .04454 .67224 .04829 .04630 .66739 .04611 .04846 .66195 .04419 .05212 .65591 .04253
.05746 .64927 .04111 .06053 .64204 .03996 .06280 .64000 .03900 .06507 .63000 .03750 .07034 .62300 .03600 .07801 .61500 .03400
.09038 .61000 .03300 .11076 .61400 .03280 .13584 .61800 .03250 .16792 .62200 .03300 .22310 .62600 .03400 .25838 .63000 .03500
.26506 .63400 .03600 .26843 .63800 .03750 .27612 .64200 .03850 .28400 .64700 .04000 .29218 .65300 .04200 .30176 .65800 .04300
.31134 .66300 .04400 .32553 .66700 .04450 .34052 .67200 .04500 .37150 .67700 .04600 .41048 .68200 .04750 .42947 .68700 .04900
.43946 .69500 .05150 .44844 .69700 .05200 .46543 .69300 .05050 .48642 .66500 .04400 .51640 .64000 .03900 .55939 .62000 .03400
.62438 .60000 .03000'''.split()
WATER = {400+5*i: tuple(map(float, TABLE[3*i:3*i+3])) for i in range(61)}
# Table 3: mean cosine of the light that goes down, sun at 30 degrees.
DOWN = {400: (.770, .769, .766, .767, .767), 412: (.765, .770, .774, .779, .782), 443: (.800, .797, .796, .797, .799),
        490: (.841, .824, .808, .797, .791), 510: (.872, .855, .834, .811, .796), 555: (.892, .879, .858, .827, .795),
        620: (.911, .908, .902, .890, .871), 670: (.914, .912, .909, .901, .890)}


def between(x, points):
    """Straight lines through (x, y) pairs in rising order, level outside."""
    if x <= points[0][0]:
        return points[0][1]
    for (a, p), (b, q) in zip(points, points[1:]):
        if x <= b:
            return p+(q-p)*(x-a)/(b-a)
    return points[-1][1]


def beneath(nm, chlorophyll):
    """Irradiance that comes back up just below the surface, as a share of what goes down."""
    clear, exponent, factor = WATER[nm]
    tone = math.log10(chlorophyll)
    down = between(nm, [(k, between(tone, list(zip([math.log10(c) for c in (.03, .1, .3, 1, 3)], row)))) for k, row in DOWN.items()])
    attenuation = clear+factor*chlorophyll**exponent                                    # (3), (5)
    particles = .416*chlorophyll**.766                                                  # (12)
    slope = .5*(tone-.3) if chlorophyll < 2 else 0                                      # (14)
    # Pure sea water scatters half of its light back (Morel 1974).
    back = .00144*(nm/500)**-4.32+(.002+.01*(.5-.25*tone)*(nm/550)**slope)*particles    # (11), (13)
    absorbed = .75*attenuation
    for _ in range(6):
        r = .33*back/absorbed                                                           # (7)
        absorbed = attenuation*down*(1-r)/(1+down/.4*r)                                 # (8)
    return .33*back/absorbed


def reflectance(nm, chlorophyll):
    """What a white surface next to the water sends up is 1. Outside the table there is hardly any light."""
    # Light has to pass the surface twice and spreads in the air, .529 / Q with
    # Q near 3.5 sr: Morel and Gentili, Applied Optics 32, 6864 (1993).
    return .529*math.pi/3.5*beneath(min(700, max(400, nm)), chlorophyll) if nm <= 700 else 0


def colour(chlorophyll):
    """Linear sRGB under daylight, for mg of chlorophyll in a cubic metre."""
    return tuple(max(0, x) for x in rgb([reflectance(nm, chlorophyll) for nm in GRID]))


if __name__ == '__main__':
    for c in (.03, .1, .3, 1, 3, 10):
        print(c, *(round(x, 4) for x in colour(c)))
