"""Write dist/weights.js: what the substances weigh, how they slide, bounce and break.

python3 -B optics/weight.py

optics/measured/weights.csv has a row for every substance of optics/substance.py, by
name. A new substance without one stops the build. Every number there stands beside
the key of its source below, or beside the word assumed.

density    kg/m3, of the stuff itself with its pores, not of a thing that is made of it
young      GPa, how stiff it is where something presses on it. Wood: across the grain.
           Carpet, lawn and cardboard: how stiff the whole layer feels
held       friction against something harder: what holds it until it slides, dry
slides     the same once it slides
wet        the share of its friction that is left under water
bounce     restitution at 2 m/s against something that is much stiffer
roll       what it takes of the weight on it to keep something rolling
wall       metres: how thick it usually is in a thing. A wardrobe of oak is made of
           boards. solid: things of it are full of it (stone, soap, bread)
fill       kg/m3 of what is behind that wall: the foam of a cushion, and in a car all
           that is not drawn
how        shatter, splinter (along the grain), dent, crumble or none
strength   MPa that it stands in tension (shatter, splinter), before it yields (dent)
           or is crushed (crumble). Of a used surface with its scratches
toughness  J/m2 for a new crack, K_Ic squared over Young's modulus
"""
from pathlib import Path
import csv
import json
import math
import re

root = Path(__file__).resolve().parent

SOURCES = {
    'granta': 'Material property data for engineering materials, 5th ed., Ansys Granta and University of Cambridge 2021, '
              'tables A2 to A5: the middle of the range or a value within it',
    'granta-k': 'computed from the fracture toughness and Young\'s modulus of the same booklet, K^2/E',
    'etb-density': 'engineeringtoolbox.com/density-solids-d_1265.html',
    'etb-wood': 'engineeringtoolbox.com/wood-density-d_40.html, seasoned and dry',
    'etb-young': 'engineeringtoolbox.com/young-modulus-d_417.html, modulus and yield strength',
    'etb-friction': 'engineeringtoolbox.com/friction-coefficients-d_778.html, against steel, or against itself',
    'etb-roll': 'engineeringtoolbox.com/rolling-friction-resistance-d_1303.html, less what the tyre takes (.01)',
    'fit-factbook': 'solved from balls dropped .92 m on concrete, J. Bennett and R. Meepagala, Coefficients of Restitution, '
                    'The Physics Factbook 2006, hypertextbook.com/facts/2006/restitution.shtml, with the rule for pairs',
    'fit-wetwood': 'solved from wet wood on wood and on metal, .2, in etb-friction',
    'fit-turf': 'solved from the rebound of a football on turf, .60 to .85 m from 2 m (FIFA Quality Pro, below)',
    'fifa-turf': 'FIFA Quality Programme for Football Turf, Handbook of Requirements 2015: a ball from a ramp 1 m high '
                 'rolls 4 to 8 m, 4 to 10 m on the simpler turf',
    'fit-curb': 'solved from the kerb weight of small cars, 900 to 1300 kg, for the bodies of dist/vehicles.js',
    'assumed': 'no source: taken from what is alike',
}

# What the rule for pairs can not know: ice melts under what slides on it, and rubber
# presses through that film. held, slides, source.
FILMS = ['ice', 'snow']
MEET = [
    ('ice', 'ice', .1, .03, 'etb-friction, at 0 C'),
    ('ice', 'rubber', .15, .1, 'assumed'),
    ('snow', 'rubber', .3, .2, 'assumed'),
]

INCH, OUNCE, POUND = .0254, .028349523, .45359237
around = lambda a, b: (a+b)/2/(2*math.pi)
back = lambda drop, low, high: math.sqrt((low+high)/2/drop)
fall = lambda drop: math.sqrt(2*9.81*drop)
# bounce: restitution on a hard floor at the speed `at`, fade: it goes with the speed to
# the power of minus that. young: GPa, of the ball as a whole. drag: slow and, above the
# Reynolds number `crisis`, fast. Drag from B. D. Texier et al., New J. Phys. 16 (2014)
# 033039, tables 1 and 2, before the crisis the .5 of a smooth sphere where they have none.
# fade, young and roll are assumed everywhere: fade so that tennis keeps .55 at 25 m/s.
BALLS = {
    'football': dict(of='leather-brown', mass=.43, radius=around(.68, .70), wall=.004, bounce=back(2, 1.35, 1.55), at=fall(2), fade=.08, young=.0008,
                     roll=.008, drag=.5, fast=.24, crisis=1.5e5, by='IFAB Law 2: 68 to 70 cm, 410 to 450 g. FIFA Test 03 from 2 m, 135 to 155 cm as makers state it'),
    'basketball': dict(of='rubber', mass=.6, radius=around(.75, .77), wall=.005, bounce=back(1.8, 1.035, 1.085), at=fall(1.8), fade=.08, young=.0008,
                       roll=.01, drag=.5, fast=.24, crisis=1.5e5, by='FIBA Basketball Equipment 2026: 580 to 620 g, 750 to 770 mm, 1.8 m gives 1.035 to 1.085 m'),
    'volleyball': dict(of='leather-brown', mass=.27, radius=around(.65, .67), wall=.003, bounce=.8, at=6, fade=.08, young=.0005,
                       roll=.01, drag=.5, fast=.25, crisis=1.7e5, by='FIVB rule 3: 65 to 67 cm, 260 to 280 g. Bounce assumed'),
    'tennis': dict(of='felt', mass=.0577, radius=.0335, wall=.006, bounce=back(2.54, 1.35, 1.47), at=fall(2.54), fade=.24, young=.002,
                   roll=.02, drag=.56, fast=.56, crisis=1e9, by='ITF Rules of Tennis, appendix I: 56.0 to 59.4 g, 6.54 to 6.86 cm, 254 cm gives 135 to 147 cm'),
    'tabletennis': dict(of='plastic-matte', mass=.0027, radius=.02, wall=.0004, bounce=back(.305, .24, .26), at=fall(.305), fade=.1, young=.1,
                        roll=.004, drag=.36, fast=.36, crisis=1e9, by='ITTF law 2.3 and technical leaflet T3: 2.7 g, 40 mm, 30.5 cm on steel gives 24 to 26 cm'),
    'golf': dict(of='plastic-gloss', mass=.04593, radius=.04267/2, wall=0, bounce=.858, at=fall(.92), fade=.03, young=.1,
                 roll=.005, drag=.46, fast=.23, crisis=4e4, by='R&A and USGA: at most 45.93 g, at least 42.67 mm. Bounce: Physics Factbook, .92 m on concrete'),
    'baseball': dict(of='leather-brown', mass=5.125*OUNCE, radius=around(9*INCH, 9.25*INCH), wall=0, bounce=.546, at=25.9, fade=.03, young=.02,
                     roll=.015, drag=.5, fast=.38, crisis=1.3e5, by='MLB rule 3.01: 5 to 5 1/4 oz, 9 to 9 1/4 in. ASTM F1887 against ash, .514 to .578'),
    'billiard': dict(of='plastic-gloss', mass=.163, radius=.05715/2, wall=0, bounce=.85, at=fall(.92), fade=.03, young=5,
                     roll=.002, drag=.5, fast=.5, crisis=1e9, by='WPA: 5 1/2 to 6 oz, 2 1/4 in. Bounce solved from the Physics Factbook, .80 on concrete'),
    'bowling': dict(of='plastic-gloss', mass=15*POUND, radius=8.55*INCH/2, wall=0, bounce=.65, at=2, fade=.1, young=3,
                    roll=.002, drag=.5, fast=.2, crisis=3e5, by='USBC: at most 16 lb, 8.500 to 8.595 in. Bounce assumed'),
    'marble': dict(of='glass-clear', mass=2450*4/3*math.pi*.008**3, radius=.008, wall=0, bounce=.9, at=2, fade=.12, young=70,
                   roll=.001, drag=.5, fast=.5, crisis=1e9, by='A glass ball of 16 mm. Bounce solved from the Physics Factbook, .66 on concrete'),
    'beach': dict(of='plastic-gloss', mass=.09, radius=.2, wall=.0002, bounce=.65, at=4, fade=.1, young=.0002,
                  roll=.01, drag=.5, fast=.2, crisis=3e5, by='No rule: 40 cm across, assumed'),
    'bouncy': dict(of='rubber', mass=1100*4/3*math.pi*.0225**3, radius=.0225, wall=0, bounce=.88, at=4, fade=.03, young=.005,
                   roll=.01, drag=.5, fast=.5, crisis=1e9, by='A rubber ball of 45 mm, assumed. A ball of rubber bands: .83 (Physics Factbook)'),
}

NUMBERS = ['density', 'young', 'held', 'slides', 'wet', 'bounce', 'roll', 'wall', 'fill', 'strength', 'toughness']
HOW = ['none', 'shatter', 'splinter', 'dent', 'crumble']
# What a number can be. A slip of the pen stops here.
RANGE = {'density': (20, 20000), 'young': (1e-4, 1000), 'held': (.02, 1.5), 'slides': (.01, 1.2), 'wet': (.2, 1), 'bounce': (0, .97),
         'roll': (0, .5), 'wall': (0, .05), 'fill': (0, 1000), 'strength': (1e-3, 1000), 'toughness': (.5, 1e5)}


def names():
    """The substances in the order of their ids. Read, not imported: that takes the spectra."""
    return re.findall(r"^row\('([^']+)'", (root/'substance.py').read_text(), re.M)


def number(name, what, cell):
    if what == 'wall' and cell == 'solid':
        return 0
    if cell == '' and what in ('strength', 'toughness'):
        return 0
    value, _, source = cell.partition(' ')
    assert source in SOURCES, f'{name}: {what} "{cell}" names no source'
    low, high = RANGE[what]
    assert low <= float(value) <= high, f'{name}: {what} of {value} can not be'
    return float(value)


def read(ids, path=root/'measured/weights.csv'):
    lines = list(csv.reader(path.open()))
    head = [h.split()[0] for h in lines[0]]
    rows = {line[0]: dict(zip(head, line)) for line in lines[1:]}
    missing, unknown = [n for n in ids if n not in rows], [n for n in rows if n not in ids]
    assert not missing, 'No weight in optics/measured/weights.csv for: '+', '.join(missing)
    assert not unknown and len(rows) == len(lines)-1, 'Twice, or no such substance: '+', '.join(unknown)
    table = []
    for n in ids:
        row = rows[n]
        line = {k: number(n, k, row[k]) for k in NUMBERS}
        line['how'] = HOW.index(row['how'])
        assert line['slides'] <= line['held'], f'{n} slides with more friction than it is held'
        assert bool(line['how']) == bool(line['strength']), f'{n}: strength and how belong together'
        assert (row['how'] in ('shatter', 'splinter')) == bool(line['toughness']), f'{n}: only a crack has a toughness'
        table.append(line)
    return table


def short(v):
    text = f'{v:.4g}'
    if 'e' in text:
        text = re.sub(r'e([+-])0*', lambda m: 'e'+m[1].replace('+', ''), text)
    return re.sub(r'^0\.', '.', text)


def emit(out):
    ids = names()
    table = read(ids)
    lists = ',\n '.join(f"{k}:[{','.join(short(r[k]) for r in table)}]" for k in [*NUMBERS, 'how'])
    at = ids.index
    meet = ','.join(f'[{at(a)},{at(b)},{short(h)},{short(s)}]' for a, b, h, s, _ in MEET)
    balls = ',\n '.join(name+':{'+','.join(f"{k}:{at(v) if k == 'of' else json.dumps(v) if k == 'by' else short(v)}" for k, v in b.items())+'}'
                        for name, b in BALLS.items())
    (out/'dist/weights.js').write_text(TEXT.replace('@LISTS', lists).replace('@MEET', meet).replace('@BALLS', balls)
                                       .replace('@FILMS', ','.join(str(at(f)) for f in FILMS)))


TEXT = r'''// Generated by optics/weight.py from optics/measured/weights.csv, which names the source
// of every number. What substances weigh, how they slide, bounce and break. An id is that
// of dist/substance.js. Everything is a look into flat lists: no call makes anything.
//
// Two surfaces that meet. The softer one gives, so it decides. Two springs in a row share
// the energy as they give, 1/E, and so every number of a pair is the mean of the two,
// weighed by 1/E. Friction: rubber on steel is as rough as rubber (the softer one is
// sheared, Bowden and Tabor). Bounce: the squares are weighed, since each side gives back
// its share of the energy. Rolling: what both lose adds up. On ice and snow it is the lower
// friction of the two, because a film of water is sheared and not the softer one.
// Bounce falls with the speed as Johnson (Contact Mechanics, 1985, 11.5) has it for what
// yields: to the power of -1/4 once it is fast, and it goes to 1 where it is slow.
const lists={
 @LISTS
}
const n=lists.density.length,[density,young,held,slides,wetness,bounce,roll,wall,fill,strength,toughness]=
 ['density','young','held','slides','wet','bounce','roll','wall','fill','strength','toughness'].map(k=>Float64Array.from(lists[k]))
const {sqrt,min,max,abs}=Math
// The speed from which it yields, out of the bounce at 2 m/s.
const gives=bounce.map(e=>2/(1/max(.01,e)**4-1))
const film=new Uint8Array(n),meet=new Map()
for(const i of [@FILMS])film[i]=1
for(const [a,b,h,s] of [@MEET]){meet.set(a*n+b,[h,s]);meet.set(b*n+a,[h,s])}
const row=id=>id>=0&&id<n?id|0:0

// kg/m3 of the stuff itself.
export const densityOf=id=>density[row(id)]
// How thick it is in a thing, metres. Infinity: things of it are full of it.
export const wallOf=id=>wall[row(id)]||Infinity
// kg/m3 of what is behind such a wall.
export const fillOf=id=>fill[row(id)]
// Pa, where something presses on it.
export const stiffnessOf=id=>1e9*young[row(id)]

function pair(list,which,a,b,wet){
 a=row(a);b=row(b)
 if(film[a]||film[b]){
   const m=meet.get(a*n+b)?.[which]??min(list[a],list[b])
   return m*(1-wet*(1-(film[a]?wetness[a]:wetness[b])))
 }
 return (list[a]*young[b]+list[b]*young[a])/(young[a]+young[b])*(1-wet*(1-wetness[a]*wetness[b]))
}
// The friction that holds until it slides, and the one after that. wet from 0 to 1: each
// surface keeps its own share, a rough one drains.
export const frictionOf=(a,b,wet=0)=>pair(held,0,a,b,wet)
export const slidingOf=(a,b,wet=0)=>pair(slides,1,a,b,wet)

// Nothing bounces below 3 cm/s, and all of it does from 8 cm/s on. That is for the solver, so that
// things come to rest: assumed, not measured.
const lively=v=>min(1,max(0,(v-.03)/.05))
export function bounceOf(a,b,speed){
 a=row(a);b=row(b)
 const v=abs(speed),A=1/sqrt(1+v/gives[a]),B=1/sqrt(1+v/gives[b])
 return lively(v)*sqrt((A*young[b]+B*young[a])/(young[a]+young[b]))
}
// The share of its weight that it takes to keep a thing rolling. As a torque: this, times
// the load, times the radius.
export const rollOf=(a,b)=>roll[row(a)]+roll[row(b)]

// How it breaks, or null. strength in Pa, toughness in J/m2 for a new crack (0: it does not
// crack), wall as above, fast: m/s from which the stuff itself is crushed (crumble).
const ways=['','shatter','splinter','dent','crumble']
const broken=lists.how.map((k,i)=>k?Object.freeze({how:ways[k],toughness:toughness[i],strength:1e6*strength[i],wall:wall[i]||Infinity,young:1e9*young[i]}):null)
export const breaks=id=>broken[row(id)]
// The speed in m/s, straight at each other, from which something of the substance `id`
// breaks on `other`. An impulse alone does not say it: the same one breaks a glass on stone
// and not on carpet, where it takes longer. Peak force of a mass on a spring, F=v sqrt(m k): the
// spring is the wall that bends (Reissner's shell, 2.3 E t^2/R) and the floor behind it (a
// punch, 2 E R). A crack starts where the stress c F/t^2 passes the strength. c is not known for
// a thing that lands on its rim: it is set so that a tumbler of .2 kg with a wall of 3 mm
// stands a fall of .1 m onto stone and not one of 1 m, breaking from .32 m, their middle.
// mass: kg behind the blow, thick: m, its wall there, round: m, the radius of the
// surface there, ten walls unless it is less. A dent as deep as five walls takes
// the work of six plastic hinges, sigma t^2 each (assumed). What crumbles has its strength as energy in every m3.
const c=.0384,through=4
export function breakSpeed(id,other,mass,thick=0,round=Infinity){
 const how=broken[row(id)]
 if(!how)return Infinity
 const s=how.strength,t=thick||min(.02,how.wall)
 if(how.how==='crumble')return sqrt(2*s/density[row(id)])
 if(how.how==='dent')return sqrt(2*6*s*t*t*5*t/mass)
 const R=min(10*t,round),k=2.3*how.young*t*t/R,v=s*t*t/(c*sqrt(mass*k))
 // A soft floor helps until one is through it.
 return v*min(through,sqrt(1+k/(2e9*young[row(other)]*R)))
}

// Balls are made to a rule. of: its substance, by: whose rule or measurement. bounce: on a
// hard floor at the speed `at`. drag: below the Reynolds number `crisis`, fast: above it.
export const balls={
 @BALLS
}
for(const k in balls)Object.freeze(Object.assign(balls[k],{name:k}))
Object.freeze(balls)
// The bounce of a ball on a floor of substance b. A soft floor takes its share as above.
export function ballBounce(ball,b,speed){
 b=row(b)
 const v=abs(speed),e=min(.95,ball.bounce*(max(.3,v)/ball.at)**-ball.fade),B=1/sqrt(1+v/gives[b])
 return lively(v)*sqrt((e*e*young[b]+B*ball.young)/(young[b]+ball.young))
}
export const ballRoll=(ball,b)=>ball.roll+roll[row(b)]
// The drag coefficient at a speed in air. Newtons: half of 1.2 kg/m3, times this, pi r^2, v^2.
export const ballDrag=(ball,speed)=>2*ball.radius*abs(speed)/1.5e-5>ball.crisis?ball.fast:ball.drag
'''

if __name__ == '__main__':
    emit(root.parent)
