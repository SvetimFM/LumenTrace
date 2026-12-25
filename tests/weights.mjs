// What things weigh, how they slide, bounce and break: the tables against measurements
// that others published, the masses against formulas, and the drawn things against the
// weights that their makers state.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,readFileSync as read,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {rng} from '../dist/world.js'
import {substanceId as id,substances} from '../dist/substance.js'
import {setFrame,frameFrom,frameOf,turned,limb} from '../dist/solids.js'
import {hulls} from '../dist/hull.js'
import {hullBody} from '../dist/solid-outline.js'
import {thingLook} from '../dist/catalogue.js'
import {templateOf,setVehicle,paintTone,vehicles} from '../dist/vehicles.js'
import {densityOf,wallOf,fillOf,stiffnessOf,frictionOf,slidingOf,bounceOf,rollOf,breaks,breakSpeed,balls,ballBounce,ballRoll,ballDrag} from '../dist/weights.js'
import {massOf,massOfSolid,polyhedronMass,substanceAt} from '../dist/mass.js'
import {solid} from './finish-fixture.mjs'

const near=(a,b,e,what)=>assert(Math.abs(a-b)<=e*Math.max(1e-9,Math.abs(b)),`${what}: ${a} is not ${b}`)
const within=(v,lo,hi,what)=>assert(v>=lo&&v<=hi,`${what}: ${v} is not from ${lo} to ${hi}`)
const python=(...a)=>execFileSync(process.env.PYTHON||'python3',['-B',...a],{encoding:'utf8',stdio:'pipe'})

// --- the table -------------------------------------------------------------
// The file is what its table gives, and a substance without a row stops the build by name.
{
 const dir=mkdtempSync(join(tmpdir(),'weights-'))
 try{
   mkdirSync(join(dir,'dist'))
   const said=python('-c',`import sys
sys.path.insert(0,'optics')
from pathlib import Path
import weight
weight.emit(Path(sys.argv[1]))
try:weight.read([*weight.names(),'moon-cheese'])
except AssertionError as e:print(e)`,dir)
   assert.equal(read(join(dir,'dist/weights.js'),'utf8'),read('dist/weights.js','utf8'),'dist/weights.js is old: run optics/weight.py')
   assert.match(said,/moon-cheese/)
 }finally{rmSync(dir,{recursive:true,force:true})}
}
assert(read('dist/weights.js').length<16000)
const ways={shatter:'glass-clear porcelain terracotta slate-roof ice ceramic-tile mirror',splinter:'oak pine painted-wood',dent:'cardboard steel-painted car-paint',crumble:'snow soil bread'}
for(const [how,names] of Object.entries(ways))for(const n of names.split(' '))assert.equal(breaks(id(n))?.how,how,n)
assert.equal(breaks(id('rubber')),null)
for(const s of substances){
 within(densityOf(s.id),20,20000,s.name);assert(wallOf(s.id)>0&&fillOf(s.id)>=0&&stiffnessOf(s.id)>0)
 const b=breaks(s.id);if(b)assert(b.strength>0&&(b.how==='dent'||b.how==='crumble'||b.toughness>0),s.name)
}
assert.equal(breaks(40),breaks(40),'a call makes nothing')

// --- two surfaces ----------------------------------------------------------
// Published pairs, held and sliding: The Engineering Toolbox, friction coefficients (which has
// them of handbooks). A range is given as it stands there, and for one number a quarter either way.
const about=v=>[.75*v,1.25*v]
for(const [a,b,held,slides] of [
 ['steel-painted','steel-painted',[.5,.8],about(.42)],['aluminium','steel-painted',about(.61),about(.47)],
 ['brass','steel-painted',about(.51),about(.44)],['copper','steel-painted',about(.53),about(.36)],
 ['copper','glass-clear',about(.68)],['glass-clear','glass-clear',[.9,1],about(.4)],
 ['oak','oak',[.54,.62],[.32,.48]],['pine','beech',[.25,.62]],['steel-painted','pine',[.2,.6]],
 ['pine','concrete-cast',about(.62)],['brick-red','pine',about(.6)],['concrete-cast','brick-red',[.6,.7]],
 ['leather-brown','oak',about(.61),about(.52)],['leather-brown','cast-iron',about(.6),about(.56)],
 ['rubber','asphalt-worn',[.68,1.1],[.5,.8]],['rubber','concrete-cast',[.6,1],[.6,.85]],['rubber','cardboard',[.5,.8]],
 ['cast-iron','oak',about(.49)],['ice','ice',[.03,.1],[.02,.035]],['ice','oak',[.02,.05]],['ice','steel-painted',[.02,.05]],
 ['cotton','cotton',about(.3)],['silk','silk',about(.25)],['cast-iron','cast-iron',about(.4)]
]){
 const x=id(a),y=id(b)
 within(frictionOf(x,y),...held,a+' on '+b+', held');if(slides)within(slidingOf(x,y),...slides,a+' on '+b+', sliding')
 assert.equal(frictionOf(x,y,.3),frictionOf(y,x,.3));assert(slidingOf(x,y)<=frictionOf(x,y))
}
const [rubber,asphalt,concrete,glass,granite,carpet,oak,pine,steel,lawn]='rubber asphalt-worn concrete-cast glass-clear granite-grey wool-carpet oak pine steel-painted lawn'.split(' ').map(id)
// Wet: the same table has rubber on wet asphalt .25 to .75 and concrete .45 to .75, clean wet wood is held with .2.
within(slidingOf(rubber,asphalt,1),.25,.75,'wet asphalt');within(slidingOf(rubber,concrete,1),.45,.75,'wet concrete');within(frictionOf(oak,oak,1),.15,.25,'wet wood')
// Rolling, the same source: car tyres on asphalt .01 to .02, on loose sand .2 to .4, steel on steel .001 to .002.
within(rollOf(rubber,asphalt),.01,.02,'a tyre on asphalt');within(rollOf(rubber,id('sand')),.2,.4,'a tyre on sand');within(rollOf(steel,steel),.001,.002,'a wheel on a rail')
// Bounce: from .92 m onto concrete, The Physics Factbook (2006). The table was fitted to these.
const v92=Math.sqrt(2*9.81*.92)
for(const [n,e] of [['glass-clear',.658],['steel-painted',.597],['beech',.603],['plastic-gloss',.688]])near(bounceOf(id(n),concrete,v92),e,.05,n+' on concrete')
for(const s of substances){
 let was=1
 for(const v of [.1,.5,2,8,30]){const e=bounceOf(s.id,granite,v);assert(e>=0&&e<=was,s.name+' bounces more when faster');was=e}
 assert.equal(bounceOf(s.id,granite,.02),0)
}

// --- balls -----------------------------------------------------------------
// The height that comes back of a drop, without the air.
const back=(ball,h,on=concrete)=>h*ballBounce(balls[ball],on,Math.sqrt(2*9.81*h))**2
within(back('basketball',1.8),1.035,1.085,'FIBA, to the underside of the ball')
within(back('tennis',2.54),1.35,1.47,'ITF');within(back('tabletennis',.305,steel),.24,.26,'ITTF')
within(back('football',2),1.35,1.55,'FIFA, on steel');within(back('football',2,lawn),.6,.85,'FIFA Quality Pro, on turf')
within(back('golf',.92),.62,.74,'Physics Factbook');within(ballBounce(balls.baseball,oak,25.9),.514,.578,'MLB, against ash')
// A football that leaves the ramp of 1 m of that test goes 4 to 10 m: v v/(2 g roll), a third less for the ramp.
{const v=Math.sqrt(2*9.81/(1+2/3)),far=v*v/2/9.81/ballRoll(balls.football,lawn)*(1+2/3);within(far,4,10,'a football rolls on turf')}
for(const [k,m0,m1,r0,r1] of [['football',.41,.45,.1082,.1115],['basketball',.58,.62,.1193,.1226],['tennis',.056,.0594,.0327,.0343],['tabletennis',.0026,.0028,.0199,.0201],['golf',.04,.04593,.02133,.022],['bowling',4,7.26,.1079,.1092]]){
 const b=balls[k];within(b.mass,m0,m1,k);within(b.radius,r0,r1,k);assert(b.by)
}
// Fast enough, the air behind a ball closes: a football drags less at 25 m/s than at 5.
assert(ballDrag(balls.football,25)<ballDrag(balls.football,5))

// --- what a blow does ------------------------------------------------------
// The brief: a tumbler (3 mm of soda lime, .2 kg) stands .1 m, breaks from 1 m on stone and
// often stands it on carpet. No published height of a drop was found.
const drop=(name,on,mass,thick)=>breakSpeed(id(name),on,mass,thick)**2/2/9.81
within(drop('glass-clear',granite,.2,.003),.12,.9,'a tumbler on stone');assert(drop('glass-clear',carpet,.2,.003)>1)
within(drop('porcelain',granite,.55,.004),.1,1.2,'a plate on stone')
assert(drop('oak',granite,5,.018)>.5&&breakSpeed(rubber,granite,1)===Infinity)
assert(drop('glass-clear',granite,.2,.006)>drop('glass-clear',granite,.2,.003),'a thicker one stands more')

// --- one solid -------------------------------------------------------------
const sand=id('sand'),rho=densityOf(sand),random=rng(77)
assert.equal(wallOf(sand),Infinity)
const one=(type,w,h,l,code=0)=>solid(.3,1,-.2,type,w,h,l,{id:sand,code})
function check(q,mass,centre,inertia,e,what){
 const m=massOfSolid(q);near(m.mass,mass,e,what);near(m.volume,mass/rho,e,what)
 centre.forEach((v,k)=>assert(Math.abs(m.centre[k]-v)<e,`${what}: centre ${m.centre}`))
 inertia.forEach((v,k)=>assert(Math.abs(m.inertia[k]-v)<e*Math.max(...inertia),`${what}: ${m.inertia} is not ${inertia}`))
}
{
 const [w,h,l]=[.2,.5,.3],m=8*w*h*l*rho
 check(one(7,w,h,l),m,[.3,1,-.2],[m/3*(h*h+l*l),m/3*(w*w+l*l),m/3*(w*w+h*h),0,0,0],1e-9,'a box')
 const e=m*Math.PI/6
 check(one(9,w,h,l),e,[.3,1,-.2],[e/5*(h*h+l*l),e/5*(w*w+l*l),e/5*(w*w+h*h),0,0,0],1e-9,'an ellipsoid')
 for(const axis of [0,1,2]){
   // Along its axis and across it, put to the three of the world: the last end is up, right or ahead.
   const turn=(a,c)=>axis===0?[c,a,c]:axis===1?[a,c,c]:[c,c,a],at=y=>[.3,1,-.2].map((v,k)=>v+(k===[1,0,2][axis]?y:0)),r=.2,L=.6
   const make=(type,code)=>one(type,r,L,r,code),c=Math.PI*r*r*2*L*rho
   check(make(22,turned(axis)),c,at(0),[...turn(c*r*r/2,c*(r*r/4+L*L/3)),0,0,0],1e-9,'a cylinder')
   check(make(22,turned(axis,1)),c/3,at(-L/2),[...turn(c/3*.3*r*r,c/3*(.15*r*r+3/80*4*L*L)),0,0,0],1e-9,'a cone')
   const k=32/63,p=c*(1-k*k)
   check(make(22,turned(axis,0,k)),p,at(0),[...turn(p*r*r*(1+k*k)/2,p*(r*r*(1+k*k)/4+L*L/3)),0,0,0],1e-9,'a pipe')
   // A capsule: a cylinder and two half balls.
   const s=L-r,b=4/3*Math.PI*r**3*rho,y=Math.PI*r*r*2*s*rho
   check(make(24,limb(axis)),b+y,at(0),[...turn(.4*b*r*r+y*r*r/2,.4*b*r*r+b*(s*s+.75*s*r)+y*(r*r/4+s*s/3)),0,0,0],2e-3,'a limb')
 }
}
// A hull against a count of points of its box, turned any way, and against polyhedronMass.
const steps=30,grid=Array.from({length:steps},(_,i)=>(2*i+1)/steps-1)
for(const row of [hulls[0],hulls[Math.floor(hulls.length/2)],hulls.at(-1)]){
 const q=solid(.4,.2,-.1,25,.3,.5,.4,{id:sand,code:row.id}),m=frameFrom(.7,.4,-.9);setFrame(q,0,m)
 const cuts=row.cuts.flatMap(([a,b,c,k])=>a?[[a,b,c,k],[-a,b,c,k]]:[[a,b,c,k]]),s=new Float64Array(10),f=frameOf(q)
 for(const x of grid)for(const y of grid)for(const z of grid){
   if(!cuts.every(c=>c[0]*x+c[1]*y+c[2]*z<=c[3]))continue
   const p=[0,1,2].map(k=>q[k]+x*.3*f[k]+y*.5*f[3+k]+z*.4*f[6+k])
   ;[1,p[0],p[1],p[2],p[0]*p[0],p[1]*p[1],p[2]*p[2],p[0]*p[1],p[0]*p[2],p[1]*p[2]].forEach((v,k)=>s[k]+=v)
 }
 const n=s[0],c=[s[1]/n,s[2]/n,s[3]/n],part=8*.3*.5*.4*rho/steps**3,[X,Y,Z]=[0,1,2].map(k=>s[4+k]-n*c[k]*c[k])
 const want=[Y+Z,X+Z,X+Y,n*c[0]*c[1]-s[7],n*c[0]*c[2]-s[8],n*c[1]*c[2]-s[9]].map(v=>v*part)
 check(q,n*part,c,want,.025,'hull '+row.name)
 const body=hullBody(row.id),place=([x,y,z])=>[0,1,2].map(k=>q[k]+x*.3*f[k]+y*.5*f[3+k]+z*.4*f[6+k]),same=polyhedronMass(body.corners.map(place),body.faces.map(r=>r.map(p=>body.corners.indexOf(p))),rho)
 check(q,same.mass,same.centre,same.inertia,1e-6,'the faces of '+row.name)
}
// --- several ----------------------------------------------------------------
{
 const full=(x,name='sand',w=.5)=>solid(x,.5,0,7,w,.5,.5,{id:id(name)}),m=massOf([full(0)]).mass
 near(massOf([full(0),full(2)]).mass,2*m,1e-9,'two apart')
 // The rule of the parallel axes: about y two boxes one metre off the middle.
 near(massOf([full(-1),full(1)]).inertia[1],2*(m/6+m),1e-9,'two about their middle')
 near(massOf([full(0),full(0)]).mass,m,1e-9,'the same twice');near(massOf([full(0),full(.5)]).mass,1.5*m,.03,'half in each other')
 near(massOf([full(0),full(0,'granite-grey',.25)]).mass,m/2+m/2*densityOf(granite)/rho,.03,'the denser one counts')
 assert.deepEqual(massOf([full(0),full(2)]),massOf([...full(0),...full(2)]))
 // A shell: the box less one that is smaller by the wall. In it nothing is counted, unless one sees into it.
 const crate=solid(0,.5,0,7,.5,.5,.5,{id:steel}),t=wallOf(steel),shell=(1-(1-2*t)**3)*densityOf(steel)
 near(massOf([crate]).mass,shell,1e-9,'a shell');near(massOf([crate],{hollow:false}).mass,densityOf(steel),1e-9,'a full one')
 const inside=solid(0,.5,0,7,.2,.2,.2,{id:oak});near(massOf([crate,inside]).mass,shell,1e-9,'in a box');assert(massOf([solid(0,.5,0,7,.5,.5,.5,{id:glass}),inside]).mass>massOf([solid(0,.5,0,7,.5,.5,.5,{id:glass})]).mass+1)
 near(massOf([crate,solid(.5,.5,0,7,.5,.5,.5,{id:steel})]).mass,shell*8/6,.06,'two shells are one')
 // A finish without a substance.
 const bare=w=>{const q=solid(0,0,0,7,1,1,w);q[10]=20;return q};assert.equal(substanceAt(bare(.02)),id('painted-wood'));assert.equal(substanceAt(bare(.002)),steel)
 assert.deepEqual(massOf([]),{mass:0,centre:[0,0,0],inertia:[0,0,0,0,0,0],volume:0})
}

// --- drawn things against what they weigh ------------------------------------
// Kilograms as makers and museums state them (the range is that of the models named). Not one
// of these was looked up for the drawing. unseen: why a drawing can not know it.
const vehicle=name=>{
 const t=templateOf(vehicles.find(v=>v?.name===name).id),out=new Float64Array(16*(t.n+4))
 return out.slice(0,16*setVehicle(out,0,t,2,{x:0,y:0,z:0,c:1,d:0},{paint:paintTone(0x808080),paint2:.5,paint3:.5,way:0,drawn:0,steer:0,lean:0,climb:0,night:0,brake:0,turn:0,back:0,beacon:0}))
}
const engine='its engine and gearbox are not drawn'
const weighed=[
 ['chair',2.7,3,'Thonet 214'],['chair.shell',5.1,5.1,'Herman Miller, Eames side chair, wire base 11.25 lb'],['armchair.steel',10,11.3,'Knoll Wassily'],['chair.steel',3.5,4.5,'Tolix A'],
 ['table.tulip',69,69,'Knoll Saarinen, 47 in of stone, 153 lb'],['table.tennis',91,117,'Cornilleau 540 to 740'],['ladder',5.4,9.2,'six treads of aluminium, EN 131'],
 ['pallet',20,25,'EPAL 1'],['barrel',45,60,'a barrique of 225 l'],['drum',18.1,22,'200 l, steel of 1 to 1.2 mm'],['keg',11.2,13.5,'50 l, DIN 6647'],['container',2250,2250,'20 foot, DHL','its corrugated walls are 2 mm and not .7, and its floor is 28 mm of plywood'],
 ['suitcase',3.2,3.2,'Rimowa Essential Cabin'],['rug',14.6,19.2,'Ikea, 2 x 3 m, 2.4 to 3.2 kg/m2'],
 ['plate',.505,.96,'27 cm, Dior to H&M; ours lies with its cutlery'],['mug',.215,.45,'11 oz'],['glass.wine',.15,.35,'Riedel'],['bottle.wine',.4,.9,'750 ml, empty'],['moka',.484,.5,'Bialetti, 3 cups'],
 ['football',.41,.45,'IFAB Law 2'],['hammer',.75,.76,'Estwing E3-16C'],['guitar',1.4,2.7,'acoustic guitars','its wood is 2 to 3 mm thin, that of other things 18'],
 ['piano',228,228,'Yamaha U1','its iron frame of some 100 kg is not drawn'],['washer',80,93,'Miele W1'],['vending',176,395,'Fuji Twistar to Sielaff 320'],
 ['bench',38,68,'1.75 to 1.8 m, cast iron and wood'],['bin',9,63,'100 l, steel'],['phone.K6',686,750,'Science Museum 750, British Telephones 13.5 cwt'],
 ['bicycle',14.2,22,'Gazelle, steel'],
 ...[['small-car',900,1300,'the brief'],['city-car',840,980,'Fiat 500'],['hatchback',1205,1615,'Volkswagen Golf 7'],['saloon',1275,1429,'Toyota Corolla'],['kei-car',890,1060,'Honda N-Box'],['london-cab',1815,1975,'LTI TX4'],['pickup',1996,2540,'Ford F-150'],['van',2076,2265,'Ford Transit L3H2'],
  ['double-decker',7470,12650,'Routemaster of 1958 to that of 2012'],['wheelchair',14,22,'steel, folding'],
  ['motorcycle',189,189,'Honda CB500F',engine],['scooter',126,132,'Vespa Primavera 125',engine],['e-scooter',12,12.5,'Xiaomi M365','its battery and the motor in its wheel are not drawn'],['gondola',350,600,'11 m, Wikipedia and guides of Venice','its hull is drawn in lacquer, which is thin sheet metal on everything else']
 ].map(([n,...r])=>['*'+n,...r])
]
const off=[]
for(const [name,lo,hi,by,unseen] of weighed){
 const m=massOf(name[0]==='*'?vehicle(name.slice(1)):thingLook({thing:name})),fits=m.mass>=lo/1.5&&m.mass<=hi*1.5
 if(process.env.SHOW)console.log((fits?'  ':'x ')+name.padEnd(18)+m.mass.toPrecision(3).padStart(8)+` kg, ${lo}${hi>lo?' to '+hi:''} (${by})`+(fits?'':': '+unseen))
 assert(m.inertia.slice(0,3).every(v=>v>0)&&m.centre.every(Number.isFinite),name)
 if(!fits){off.push(name);assert(unseen,`${name} weighs ${m.mass.toPrecision(3)} kg and not ${lo} to ${hi} (${by})`)}
}
assert(off.length<=.2*weighed.length,off.length+' of '+weighed.length+' are off: '+off.join(', '))
console.log(`Weights: ${substances.length} substances, 24 pairs, ${weighed.length-off.length} of ${weighed.length} things within a factor of 1.5 of what they weigh.`)
