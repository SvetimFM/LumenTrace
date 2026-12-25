// The table of animals against laws that others found by measuring: how fast wings beat, how
// long they are, how fast flight, tails and legs go for a weight. And who is where, and when.
import assert from 'node:assert/strict'
import {species,sources,speciesOf,living,awake,cruise,beatOf} from '../dist/species.js'
const {abs,exp,log,sqrt,PI}=Math,G=9.81,AIR=1.225
const median=l=>{l=[...l].sort((a,b)=>a-b);return (l[(l.length-1)>>1]+l[l.length>>1])/2}
const say=(what,l)=>{const v=l.map(q=>q[1]).sort((a,b)=>a-b);console.log(`${what}: ${v.length} rows, median ${median(v).toFixed(2)}, ${v[0].toFixed(2)} to ${v.at(-1).toFixed(2)}`)}
// Every row lies between two bounds, but for those that are named with their reason.
const within=(what,l,lo,hi,but={})=>{
 say(what,l)
 for(const [r,q] of l)if(but[r.name])assert(q<lo||q>hi,`${what}: ${r.name} no longer needs an exception`);else assert(q>=lo&&q<=hi,`${what}: ${r.name} has ${q.toFixed(3)}, not ${lo} to ${hi}`)
 for(const n in but)assert(l.some(([r])=>r.name===n),`${what}: no row ${n}`)
}
const centred=(what,l,by)=>{const m=median(l.map(q=>q[1]));assert(m>1/by&&m<by,`${what}: median ${m.toFixed(2)}`)}

// --- every row is complete
const cities=['paris','tokyo','seattle','nyc','london','venice'],near=(x,lo,hi,said)=>assert(Number.isFinite(x)&&x>=lo&&x<=hi,`${said}: ${x}`)
const places='square roof tree lamp water air lawn wall garden flower bridge harbour'.split(' '),names=new Set(),leads=new Map()
for(const r of species){
 const n=r.name
 assert.match(n,/^[a-z]+(-[a-z]+)*$/);assert(!names.has(n),'twice: '+n);names.add(n)
 assert(['bird','beast','swimmer','insect','bat','biped','other'].includes(r.plan),n+' plan')
 assert.match(r.latin,/^[A-Z][a-z]+ [a-z]+$/,n)
 near(r.mass,1e-5,1.5e5,n+' mass');assert.equal(r.size.length,3)
 for(const k of [...r.size,r.long,r.tall])near(k,.002,30,n+' size')
 assert(r.tall<=r.size[1]*1.001,n+' is taller than high')
 if(r.speeds.fly){near(r.span,.01,8,n+' span');near(r.area,1e-5,5,n+' area');near(r.beat,1,300,n+' beat');near(r.speeds.fly,.5,20,n+' flies')}
 if(r.plan==='bird'&&r.speeds.fly)assert(['steady','bounding','glides','soars'].includes(r.flap),n+' flap')
 if(r.plan==='swimmer')near(r.beat,.1,5,n+' beat'),near(r.speeds.swim,.1,3,n+' swims')
 for(const [k,v] of Object.entries(r.speeds)){assert(['walk','trot','run','fly','swim','climb','top'].includes(k),n+' '+k);near(v,.005,60,n+' '+k)}
 const {walk=0,trot=walk,run=Infinity,fly=0,swim=0,top=Infinity}=r.speeds
 assert(walk<=trot&&trot<run&&fly<top&&swim<top,n+': its speeds are out of order')
 assert(Number.isInteger(r.group[0])&&r.group[0]>=1&&r.group[1]>=r.group[0],n+' group');near(r.shy,0,200,n+' shy')
 if(r.voice){const {kind,hz:[lo,hi],every}=r.voice;assert.match(kind,/^[a-z]+$/);assert(lo>5&&lo<hi&&hi<=1e5&&every>0,n+' voice')}
 assert(['day','night','dusk','always'].includes(r.hours),n+' hours')
 assert(r.places.length&&r.places.every(p=>places.includes(p)),n+' places')
 for(const [c,s] of Object.entries(r.lives)){assert(cities.includes(c),n+' '+c);assert.match(s,/^\d{12}$/,n+' '+c)}
 assert(r.eats&&r.note&&r.note.length<100&&!/[;.!\u2014\u2013]/.test(r.note+r.eats),n+': '+r.note)
 for(const [k,s] of Object.entries(r.from))assert(['size','speed','beat','shy'].includes(k)&&sources[s],`${n}: ${k} from ${s}`)
 for(const w of [...r.words,r.name,r.label,r.latin]){
  const k=w.toLowerCase().replaceAll(' ','-');assert(!leads.has(k)||leads.get(k)===r,`${w}: ${n} or ${leads.get(k)?.name}`);leads.set(k,r)
 }
}
const cited=k=>species.filter(r=>r.from[k]!=='assumed').length
assert(species.length>=75);assert(species.filter(r=>![r.from.size,r.from.speed].includes('assumed')).length>=60,'sixty with sources for size and speed')
for(const k in sources)assert(species.some(r=>Object.values(r.from).includes(k)),'no row uses '+k)
for(const [w,n] of [['seagulls','herring-gull'],['Dove','rock-pigeon'],['Mute swans','mute-swan'],['Apus apus','swift'],['parrot','macaw'],['geese','canada-goose'],['T-Rex','tyrannosaurus'],['foxes','fox'],['killer whale','orca'],['bald eagle','bald-eagle']])assert.equal(speciesOf(w)?.name,n,w)
for(const w of ['',undefined,'unicorn','ray','kid','fly'])assert.equal(speciesOf(w),undefined)

// --- wings
const birds=species.filter(r=>r.plan==='bird'&&r.span),wing=f=>birds.map(r=>[r,f(r)])
// Pennycuick 1996. First against birds that carried loggers (Krishnan et al. 2022: mass, span,
// area, beats). None of them but the pigeon is in our table.
const beats=(m,b,S)=>m**(3/8)*sqrt(G)*b**(-23/24)*S**(-1/3)*AIR**(-3/8)
const logged=[['guillemot',.949,.727,.069,7.7],['common guillemot',1.05,.73,.056,9.7],['fulmar',.778,1.12,.106,4.7],['pigeon',.456,.647,.064,5.2],['tropicbird',.82,1.115,.117,4],
 ['frigatebird',1.113,2.084,.365,2.6],['kittiwake',.387,.965,.101,4],['imperial cormorant',2.4,1.13,.183,5.7],['barn owl',.296,.936,.134,4.4],['grey-headed albatross',3.29,2.186,.348,3.1],
 ['wandering albatross',8.5,3.01,.583,2.8],['shearwater',.503,1.119,.126,4.1],['dunlin',.055,.334,.014,13.2],['gannet',2.856,1.85,.262,3.9]].map(([name,m,b,S,f])=>[{name},f/beats(m,b,S)])
within('beats of birds with loggers, by the law',logged,.6,1.35);centred('loggers',logged,1.15)
const law=wing(r=>r.beat/beats(r.mass,r.span,r.area))
within('beats of our birds, by the law',law,.69,1.3,{hummingbird:'hovers with wings that push on both strokes'})
const free=law.filter(([r])=>r.from.beat!=='formula');say('those that were not worked out from it',free);centred('beats',free,1.25)
for(const [r,q] of law)if(r.from.beat==='formula')near(q,.88,1.12,r.name+' says that its beat comes from the law')
// How wings grow with weight: Rayner 1988, all birds but hummingbirds.
const spans=wing(r=>r.span/(1.17*r.mass**.39)),areas=wing(r=>r.area/(.16*r.mass**.72))
within('span by weight',spans,.65,1.6);centred('span',spans,1.2)
within('wing area by weight',areas,.55,2.2,{hummingbird:'hummingbirds have a line of their own'});centred('area',areas,1.3)
within('newtons on a square metre of wing',wing(r=>r.mass*G/r.area),10,170)
within('slenderness of the wings',wing(r=>r.span**2/r.area),4,11)
// Jensen, Dyre and Hecksher 2024 (PLoS ONE 19:e0303834): beats times area by the root of the
// weight is one number for insects, bats and birds. Their table of 399 flyers has its
// median at 1.08, nineteen of twenty from .48 to 2.5, and all of them from .37 to 3.8.
const flyers=species.filter(r=>r.speeds.fly&&r.span),one=flyers.map(r=>[r,r.beat*r.area/sqrt(r.mass)]),small=one.filter(([r])=>['insect','bat'].includes(r.plan))
within('one law for all that flies',one,.45,3);centred('all that flies',one.map(([r,q])=>[r,q/1.08]),1.4)
within('the same for insects and bats',small,.45,3);centred('insects and bats',small.map(([r,q])=>[r,q/1.08]),1.4)
// Alerstam et al. 2007, the line through 138 species. And nobody cruises below the speed of
// least power (Pennycuick 1989).
const line=wing(r=>r.speeds.fly/(4.3*(r.mass*G/r.area)**.31)),least=wing(r=>r.speeds.fly/(.807*1.2**.25*sqrt(r.mass*G)/(sqrt(AIR*r.span)*(.00813*r.mass**.666*.1)**.25)))
within('speed by the load on the wings',line,.68,1.45);centred('speed',line,1.15)
within('speed over that of least power',least,.75,2.1)

// --- legs: the hump of Hirt et al. 2017, whose own animals scatter by two about it
const runs=species.filter(r=>r.speeds.run&&['beast','biped','other'].includes(r.plan)).map(r=>[r,r.speeds.run/(25.5*r.mass**.26*(1-exp(-22*r.mass**-.6))/3.6)])
within('top speed on legs, by the hump',runs,.4,2,{hedgehog:'trusts its spines',pig:'bred for its meat',panda:'has no need to hurry',dodo:'had nobody to run from'})
centred('legs',runs,1.3)
// The best walk is below half the Froude number at which legs change to a trot.
within('Froude number of a walk',species.filter(r=>r.plan==='beast').map(r=>[r,r.speeds.walk**2/(G*.8*r.tall)]),.03,.5)

// --- bodies: a beast or a fish has the density of water and fills a part of its box
within('weight by the box around it',species.filter(r=>['beast','swimmer'].includes(r.plan)).map(r=>[r,r.mass/(1000*r.size[0]*r.size[1]*r.size[2])]),.07,.65,{brachiosaurus:'most of its box is neck and tail'})
within('weight of birds by the cube of their length',wing(r=>r.mass/r.long**3),1.3,15,{peacock:'most of its length is a train'})

// --- tails and flippers: Sato et al. 2007, 3.4 beats a second for a kilogram, less by the power .29
const strokes=species.filter(r=>['penguin','dolphin','orca','humpback-whale','blue-whale','seal','sea-lion'].includes(r.name)).map(r=>[r,r.beat/(3.4*r.mass**-.29)])
within('strokes of what breathes air',strokes,.65,1.6);centred('strokes',strokes,1.2)
within('body lengths for each beat of a tail',species.filter(r=>r.plan==='swimmer'&&!['manta-ray','turtle','seal','sea-lion'].includes(r.name)).map(r=>[r,r.speeds.swim/(r.beat*r.long)]),.4,.9)

// --- speeds and beats
for(const r of species){
 const c=cruise(r);near(c,.05,20,r.name+' cruises')
 if(r.beat)assert.equal(beatOf(r),r.beat)
 if(r.beat&&r.speeds.fly){assert(abs(beatOf(r,c)-r.beat)<1e-9);assert(beatOf(r,0)>=r.beat);assert(r.plan!=='bird'||beatOf(r,0)>r.beat)}
 else if(r.beat)near(beatOf(r,r.speeds.swim*2)/r.beat,1.999,2.001,r.name)
 else{let old=0;for(let v=.2;v<8;v+=.2){const f=beatOf(r,v);assert(f>old,r.name);old=f}assert.equal(beatOf(r,0),0)}
}
near(beatOf(speciesOf('horse')),.75,1.2,'strides of a horse that walks');near(beatOf(speciesOf('elephant')),.45,.75,'strides of an elephant that walks')

// --- who is about
const at=(city,month,hour,sun)=>living(city,month,hour,sun).map(q=>q.row.name),NOON=.9,DARK=-.4
const has=(l,...n)=>n.forEach(n=>assert(l.includes(n),'missing: '+n)),not=(l,...n)=>n.forEach(n=>assert(!l.includes(n),'too many: '+n))
has(at('paris',5,12,NOON),'swift','rock-pigeon','house-martin');not(at('paris',0,12,.3),'swift','house-martin','barn-swallow','honey-bee','peacock-butterfly')
not(at('paris',5,12,NOON),'bat','tawny-owl');has(at('paris',5,23,DARK),'bat','tawny-owl');not(at('paris',0,22,DARK),'bat','rock-pigeon')
has(at('tokyo',0,12,.5),'black-headed-gull','large-billed-crow','tree-sparrow','bulbul');not(at('tokyo',6,12,NOON),'black-headed-gull','house-sparrow','carrion-gull')
has(at('nyc',6,21.5,-.2),'firefly');not(at('nyc',9,21,-.3),'firefly');has(at('nyc',5,12,NOON),'chimney-swift','ring-billed-gull');not(at('nyc',5,12,NOON),'swift')
for(const [c,g] of [['venice','yellow-legged-gull'],['london','herring-gull'],['seattle','glaucous-winged-gull'],['nyc','herring-gull']])for(let m=0;m<12;m++)has(at(c,m,12,.6),g)
for(const city of cities)for(let m=0;m<12;m++)for(const [h,sun] of [[12,.6],[19,-.05],[2,-.6]]){
 const l=living(city,m,h,sun);assert(l.length,`${city} ${m} ${h}: nobody`);near(l.reduce((n,q)=>n+q.share,0),.9999,1.0001,'shares')
 for(const [i,q] of l.entries()){near(q.common,0,1,'common');assert(!i||q.share<=l[i-1].share)}
}
assert.deepEqual(living('atlantis',3,12,1),[]);not(cities.flatMap(c=>[...Array(12)].flatMap((_,m)=>at(c,m,12,1))),'dodo','tyrannosaurus','lion','flamingo')
for(const r of species)for(let s=-1;s<1.5;s+=.05)near(awake(r,12,s),0,1,r.name)
console.log(`${species.length} species. With a source: size ${cited('size')}, speed ${cited('speed')}, beat ${cited('beat')} (${species.filter(r=>r.from.beat==='formula').length} by the law), distance ${cited('shy')}`)
