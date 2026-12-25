"""How big people are, from people who were measured.

  python3 -I -B optics/bodies.py male.csv female.csv statage.csv

Reads the public files of ANSUR II (US Army Natick Soldier Research, Development
and Engineering Center, 2012: 4,082 men and 1,986 women, 93 measures of each)
and of the CDC growth charts (statage.csv: stature for age, 2 to 20 years), and
writes dist/bodies.js. Neither file is kept here, and nobody can be found in
what is written: means, spreads and the ways in which measures go together.

Of every measure its logarithm is taken, because people differ by a share of
their size. Six principal axes hold what the measures have in common, and `rest`
is what each of them does on its own. A mean, six numbers and one more for each
measure give a person whose measures are spread as those of the soldiers.
"""
from pathlib import Path
import csv
import math
import sys

root = Path(__file__).resolve().parent.parent
AXES = 6
# Our name, and the name in ANSUR II.
measures = '''stature stature|crotch crotchheight|hip trochanterionheight|knee kneeheightmidpatella|ankle lateralmalleolusheight
shoulder acromialheight|nape cervicaleheight|sitting sittingheight|eye eyeheightsitting|upperarm acromionradialelength|forearm radialestylionlength
hand handlength|palm handbreadth|foot footlength|sole footbreadthhorizontal|acromia biacromialbreadth|deltoids bideltoidbreadth
chestwide chestbreadth|chestdeep chestdepth|waistwide waistbreadth|waistdeep waistdepth|hipwide hipbreadth|seatdeep buttockdepth
thigh thighcircumference|lowthigh lowerthighcircumference|calf calfcircumference|shin anklecircumference|biceps bicepscircumferenceflexed
lowarm forearmcircumferenceflexed|wrist wristcircumference|neck neckcircumference|headlong headlength|headwide headbreadth|headround headcircumference
cheeks bizygomaticbreadth|face mentonsellionlength|crown tragiontopofhead|ear earlength|eyes interpupillarybreadth|seatknee buttockkneelength
seatcalf buttockpopliteallength|popliteal poplitealheight|clearance thighclearance|weight weightkg'''
names = [m.split() for m in measures.replace('\n', '|').split('|')]


def eigen(a):
    """Eigenvalues and vectors of a symmetric matrix, by Jacobi rotations."""
    n = len(a)
    a = [row[:] for row in a]
    v = [[float(i == j) for j in range(n)] for i in range(n)]
    for _ in range(60):
        if sum(a[i][j]**2 for i in range(n) for j in range(i)) < 1e-18:
            break
        for p in range(n):
            for q in range(p+1, n):
                if abs(a[p][q]) < 1e-15:
                    continue
                t = (a[q][q]-a[p][p])/(2*a[p][q])
                t = (1 if t >= 0 else -1)/(abs(t)+math.hypot(t, 1))
                c = 1/math.hypot(t, 1)
                s = t*c
                for k in range(n):
                    x, y = a[k][p], a[k][q]
                    a[k][p], a[k][q] = c*x-s*y, s*x+c*y
                for k in range(n):
                    x, y = a[p][k], a[q][k]
                    a[p][k], a[q][k] = c*x-s*y, s*x+c*y
                for k in range(n):
                    x, y = v[k][p], v[k][q]
                    v[k][p], v[k][q] = c*x-s*y, s*x+c*y
    order = sorted(range(n), key=lambda i: -a[i][i])
    return [a[i][i] for i in order], [[v[k][i] for k in range(n)] for i in order]


def fit(path):
    with open(path, encoding='latin-1', newline='') as f:
        # The distance of the pupils is given in tenths of a millimetre.
        rows = [[math.log(float(r[key])/(10 if name == 'eyes' else 1)) for name, key in names] for r in csv.DictReader(f)]
    count, n = len(rows), len(names)
    mean = [sum(r[i] for r in rows)/count for i in range(n)]
    sd = [math.sqrt(sum((r[i]-mean[i])**2 for r in rows)/(count-1)) for i in range(n)]
    z = [[(r[i]-mean[i])/sd[i] for i in range(n)] for r in rows]
    together = [[sum(r[i]*r[j] for r in z)/(count-1) for j in range(n)] for i in range(n)]
    values, vectors = eigen(together)
    axes = []
    for value, vector in zip(values[:AXES], vectors):
        sign = 1 if max(vector, key=abs) > 0 else -1
        axes.append([sign*math.sqrt(value)*x for x in vector])
    rest = [math.sqrt(max(0, 1-sum(a[i]**2 for a in axes))) for i in range(n)]
    print(path.split('/')[-1], count, 'people, the axes hold', f'{sum(values[:AXES])/n:.0%}', file=sys.stderr)
    whole = lambda k, list: ' '.join(f'{k*x:.0f}' for x in list)
    return '{median:`%s`,\n  spread:`%s`,\n  axes:[%s],\n  rest:`%s`}' % (
        whole(1, map(math.exp, mean)), whole(1e4, sd), ',\n   '.join(f'`{whole(100, a)}`' for a in axes), whole(100, rest))


def growth(path, sex):
    out = []
    with open(path, encoding='latin-1', newline='') as f:
        for r in csv.DictReader(f):
            if r['Sex'] == sex and float(r['Agemos']) % 12 in (0, .5):
                out.append('%.2f %.3f %.1f %.5f' % (float(r['Agemos'])/12, float(r['L']), 10*float(r['M']), float(r['S'])))
    return ', '.join(out)


if __name__ == '__main__':
    men, women, ages = sys.argv[1:4]
    text = f'''// Written by optics/bodies.py. How big people are.
// Adults: ANSUR II, the anthropometric survey of US Army personnel of 2012
// (released by the Army), 4,082 men and 1,986 women. In millimetres, weight in tenths of
// a kilogram. spread: standard deviation of the logarithm in ten thousandths.
// axes: how far each measure goes along with six numbers that are drawn for a
// person, rest: with one of its own, in hundredths of its spread.
export const measures=`{' '.join(a for a, _ in names)}`.split(' ')
const read=text=>text.split(' ').map(Number)
const fit=({{median,spread,axes,rest}})=>({{median:read(median),spread:read(spread).map(v=>v/1e4),axes:axes.map(a=>read(a).map(v=>v/100)),rest:read(rest).map(v=>v/100)}})
export const men=fit({fit(men)})
export const women=fit({fit(women)})
// Children: stature for age of the CDC growth charts of 2000 (public domain). For
// every year from 2 to 20: the age, and L, M in millimetres and S of the chart.
// A stature is M*(1+L*S*z)**(1/L).
const chart=text=>text.split(', ').map(read)
export const boys=chart('{growth(ages, '1')}')
export const girls=chart('{growth(ages, '2')}')
'''
    (root/'dist/bodies.js').write_text(text)
