// What the map says stands there decides what a room is, a row of a table
// decides what is in it, and people get everywhere in it.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {survey,parapet} from '../dist/fabric.js'
import {settleShops} from '../dist/shops.js'
import {settleRooms,within,outOf} from '../dist/premises.js'
import {around} from '../dist/cells.js'
import {interiors,sets,uses,kindOf} from '../dist/interiors.js'
import {furnish,outlineOf,pieceOf,readPlan,BODY} from '../dist/furnish.js'
import {kinds} from '../dist/things.js'
import {thingsOf} from '../dist/chambers.js'
import {substanceId} from '../dist/substance.js'
const {abs,max,min,hypot}=Math

// Every row can be read, and everything that it names exists.
const cover=text=>{const [name]=text.split(' ');return name.split('|').every(n=>substanceId(n)!=null)}
for(const [name,row] of Object.entries(interiors)){
 const {title,size:[w0,w1,d0,d1],ceiling,hours:[from,to],use}=row
 assert(title&&title.length<40,name+' has no title')
 assert(w0>=2&&w1>=w0&&d0>=2.5&&d1>=d0&&ceiling>=2.3&&ceiling<=30,name+' has no size that a room can have')
 assert(from>=0&&from<24&&to>from&&to-from<=24,name+' has strange hours')
 assert(uses[use]?.lux>=50&&uses[use].source,name+' needs a light that nobody has published')
 for(const key of ['floor','walls','ceil'])assert(cover(row[key]),name+' has no '+key)
 if(row.dado)assert(+row.dado.split(' ')[0]>.3&&cover(row.dado.split(' ').slice(1).join(' ')))
 const plan=readPlan(row.plan)
 assert(plan.some(q=>q.act==='hang'),name+' has no lamps')
 for(const q of plan)for(const word of q.names.flat())for(const country of ['','jp','fr','it','us','uk'])pieceOf(word,.5,country)
}
for(const row of Object.values(uses))assert(/\d/.test(row.source)&&row.source.includes(String(row.lux))||/to/.test(row.source),row.source)
// Words of a plan that nobody can read are not passed over in silence.
assert.throws(()=>readPlan('run nowhere'));assert.throws(()=>readPlan('fill chair wobbly'));assert.throws(()=>pieceOf('no.such.thing'))

// One more kind of room and one more thing are data, nothing else.
kinds['test.stand']={title:'Test stand',high:1,stands:[[0,.8,180,'look']],parts:'box 0 .5 0 .4 .5 .3 oak'}
interiors.test={title:'Test room',of:'test_trade',in:'fr',size:[4,6,5,8],ceiling:3,hours:[9,18],use:'sales',floor:'oak',walls:'paint #ffffff',ceil:'paint #ffffff',kelvin:3000,plan:'run back test.stand gap.3\nhang lamp.globe p2'}
const own=furnish({a:-2.5,b:2.5,d:7,top:3,door:{u:0,half:.9},seed:5},interiors.test.plan)
assert(own.groups.length>=4&&own.groups.every(g=>g.name==='test.stand')&&own.spots.some(p=>p.act==='look')&&own.hung.length>1,'a room from data alone is empty')
delete interiors.test;delete kinds['test.stand']
// A long table stands across a room if it leaves a way past, or else along it.
// A duct goes through the whole room in one piece.
{
 kinds['test.table']={title:'Long table',high:.75,parts:'box 0 .4 0 1.3 .35 .4 oak'}
 const of=(w,plan)=>furnish({a:-w/2,b:w/2,d:9,top:3,door:{u:0,half:.5},seed:5},plan),turned=({groups})=>groups.filter(g=>g.turn%180).length
 const [narrow,wide]=[2.6,6].map(w=>of(w,'fill test.table gap.9'))
 assert(turned(narrow)&&!turned(wide)&&wide.groups.length>3,'a narrow room has nothing in its middle')
 delete kinds['test.table']
 const {box}=outlineOf('duct'),ends=of(6,'hang duct line p2.5').hung.map(o=>box.slice(0,2).map(u=>o.v+u*o.su))
 assert(ends.length>2&&ends[0][0]<1&&ends.at(-1)[1]>8&&ends.every(([v],i)=>!i||abs(v-ends[i-1][1])<1e-6),'a duct has a gap')
}

// Words of the map and the manner of a country.
const kind=(trade,country,name='',cuisine='')=>kindOf({kind:trade,name,facts:{cuisine}},country)
for(const [trade,country,name,want] of [
 ['pub','jp','','izakaya'],['pub','uk','','pub'],['pub','us','','tavern'],['bar','jp','','snack.jp'],['bar','it','Osteria al Ponte','bacaro'],['bar','it','','bar.it'],
 ['cafe','jp','','kissaten'],['cafe','fr','','bistro'],['cafe','us','','coffee'],['restaurant','fr','','brasserie'],['restaurant','it','','trattoria'],['restaurant','jp','','dining.jp'],['restaurant','uk','','restaurant'],
 ['convenience','jp','','konbini'],['convenience','us','','corner'],['gift','it','','souvenir.it'],['gift','fr','','souvenir'],['marketplace','us','47th Street Diamond Exchange','exchange'],['marketplace','us','Corner Market','market'],
 ['church','it','','church.it'],['church','jp','','church.jp'],['church','us','','church'],['train_station','jp','','station'],['subway_entrance','us','','underground'],['office','it','','palazzo'],['office','jp','','reception'],['townhall','uk','','reception'],['dentist','us','','waiting'],['language_school','jp','','classroom'],
 ['library','uk','','library'],['museum','fr','','museum'],['hotel','it','','lobby'],['love_hotel','jp','','lobby.jp'],['books','us','','bookshop'],['hairdresser','fr','','barber'],['laundry','us','','laundry'],['florist','fr','','florist'],['pharmacy','it','','pharmacy'],['music','us','','records']
])assert.equal(kind(trade,country,name),want,[trade,country,name].join(' '))
assert.equal(kind('restaurant','jp','','ramen'),'ramen');assert.equal(kind('restaurant','fr','','sushi'),'sushi');assert.equal(kind('restaurant','jp','吉野家'),'ramen')

// The floor of a room behind its front, a hand's breadth inside of its walls, and
// whether two such rectangles lie apart.
const corners=({q,a,b,d})=>[[a+.06,.5],[b-.06,.5],[b-.06,d-.06],[a+.06,d-.06]].map(([u,v])=>outOf(q,u,v))
const apart=(p,q)=>[p,q].some(r=>[[r[0],r[1]],[r[1],r[2]]].some(([[x,z],[X,Z]])=>{const [A,B]=[p,q].map(c=>c.map(([a,b])=>a*(X-x)+b*(Z-z)));return max(...A)<min(...B)||max(...B)<min(...A)}))

// Every room behind a front of the six cities.
const cities=['tokyo','paris','nyc','london','venice','seattle'],counts=new Map(),manner=new Map()
let rooms=0,things=0,shut=0,seats=0,tight=0,longest=0,without=0
const bare=[]
for(const key of cities){
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key)
 buildCity(s)
 const map=survey(g),shops=settleShops.kept(g,s.seed),{country}=shops,settled=settleRooms(g,s.seed,map,shops),here=new Set()
 for(const lot of settled.fronts.keys())for(const [n,room] of settled.of(lot).entries()){
   // No two rooms of a house lie in each other, also with their doors around a corner.
   const own=corners(room)
   for(const o of settled.of(lot).slice(0,n))assert(apart(own,corners(o)),`${key}: ${room.q.name} lies in ${o.q.name}`)
   const {q,a,b,d,top,door,kind}=room,name=[key,q.name,q.interior].join(' ')
   if(q.blocked){shut++;continue}
   assert.equal(kind,interiors[kindOf(q,country)],name)
   if(kind.in)assert(kind.in.split(' ').includes(country),name+' has the manner of another country')
   const at=performance.now(),made=thingsOf(room,country),posts=[...made.hall?.posts??[],...room.standing]
   longest=max(longest,performance.now()-at)
   rooms++;things+=made.items.length;here.add(q.interior)
   counts.set(q.interior,(counts.get(q.interior)??new Map()).set(key,(counts.get(q.interior)?.get(key)??0)+1))
   // No wall of a house stands in the room, and none shows through its plaster.
   {
     const cut=new Set((room.through??[]).map(([p,i])=>p.edges[i]))
     for(const e of around(map.cells,q.X,q.Z,map.cell,2)){
       if(cut.has(e)||e.lot.f.open||e.low>top-.1)continue
       for(let t=0;t<=e.l;t+=.2)for(const k of [-.1,.1]){
         const [u,v]=within(q,e.x+e.dx*t+e.nx*k,e.z+e.dz*t+e.nz*k)
         if(v>.45&&v<d-.01&&u>a+.01&&u<b-.01)assert.fail(`${name}: a wall of the house shows at ${u.toFixed(1)}, ${v.toFixed(1)}`)
       }
     }
   }
   // Its ceiling lies under the roof, also under a flat one behind a parapet.
   assert(top<min(...[room.lot,...(room.through??[]).map(([p])=>p)].map(p=>p.eave-p.base-(p.h-p.base>3?parapet(p):0)))-.05,`${name}: the roof hangs into the room, ${top.toFixed(2)} m high`)
   // Whole things, between the walls and under the ceiling.
   for(const o of made.items){
     const {box,high}=outlineOf(o.name),C=Math.cos(o.turn*Math.PI/180),S=Math.sin(o.turn*Math.PI/180),r=[]
     for(const x of box.slice(0,2))for(const z of box.slice(2))r.push([o.u+x*o.su*C+z*S,o.v-x*o.su*S+z*C])
     assert(r.every(([u,v])=>u>a-.12&&u<b+.12&&v>.02&&v<d+.12),name+': '+o.name+' stands in a wall')
     assert(o.y>=-.001&&o.y+high<top+.02,name+': '+o.name+' reaches through the ceiling')
   }
   // What is made to stand at a wall shows nobody its back: there is the wall,
   // or something else that stands back to back with it.
   const tall=made.items.filter(o=>o.r&&o.o.row.joins&&o.y<.01&&outlineOf(o.name).high>1.5)
   for(const o of tall){
     const {box}=outlineOf(o.name),C=Math.cos(o.turn*Math.PI/180),S=Math.sin(o.turn*Math.PI/180),v=box[2]-.2,x=(box[0]+box[1])/2*o.su,u=o.u+x*C+v*S,w=o.v-x*S+v*C
     assert(u<a||u>b||w<0||w>d||made.items.some(q=>q!==o&&q.r&&u>q.r[0]&&u<q.r[1]&&w>q.r[2]&&w<q.r[3])||posts.some(q=>u>q[0]-.3&&u<q[1]+.3&&w>q[2]-.3&&w<q[3]+.3),`${name}: ${o.name} at ${o.u.toFixed(2)}, ${o.v.toFixed(2)} turns its back to the room`)
   }
   // Nothing stands in something else, or where the door opens.
   const solid=made.groups.map(g=>g.own.filter(q=>q.r).map(q=>q.r))
   for(const [i,p] of solid.entries())for(const r of p)for(const o of posts)assert(min(r[1],o[1])-max(r[0],o[0])<.11||min(r[3],o[3])-max(r[2],o[2])<.11,name+': '+made.groups[i].name+' stands in a column')
   for(const [i,p] of solid.entries())for(const r of p){
     assert(r[1]<door.u-door.half+.1||r[0]>door.u+door.half-.1||r[2]>1.15,name+': '+made.groups[i].name+' stands behind the door')
     for(let j=0;j<i;j++)for(const o of solid[j])
       assert(min(r[1],o[1])-max(r[0],o[0])<.13||min(r[3],o[3])-max(r[2],o[2])<.13,name+': '+made.groups[i].name+' stands in '+made.groups[j].name)
   }
   // Whoever comes in gets past the door, everywhere where there is room for
   // a person, and to most of the seats.
   assert(made.reached(door.u,.75),`${name} cannot be entered: ${JSON.stringify({a,b,d,door,posts,things:made.items.filter(o=>o.r).map(o=>[o.name,...o.r.map(n=>+n.toFixed(2))])})}`)
   let free=0,lost=0
   for(let u=a+.45;u<b-.45;u+=.2)for(let v=.65;v<d-.45;v+=.2){
     if([...solid.flat(),...posts].some(r=>hypot(max(r[0]-u,0,u-r[1]),max(r[2]-v,0,v-r[3]))<BODY+.12))continue
     free++;if(!made.reached(u,v))lost++
   }
   assert(free>0,name+' is full');if(lost>free*.08)tight++
   for(const p of made.spots)if(p.act!=='serve')assert(p.u>a&&p.u<b&&p.v>.1&&p.v<d)
   seats+=made.spots.filter(p=>p.act==='sit').length
   // What a trade cannot do without is there: the first thing along a wall.
   const first=readPlan(kind.plan).find(q=>q.act==='run'&&q.at!=='front'&&q.at!=='long'&&q.off>.5&&!(b-a-.02<q.wide))
   if(first&&!first.names.flat().some(w=>made.groups.some(g=>g.name===w.split(/[$=]/)[0])))without++
   // An entrance has its stairs, a church its pews and a class its desks,
   // however small the room is.
   const lines=readPlan(kind.plan),applies=q=>b-a>=(q.wide??0)&&b-a<(q.slim??99)&&d-.17>=(q.deep??0)&&d-.17<(q.flat??99)
   for(const act of ['spot','rows']){
     const own=lines.filter(q=>q.act===act&&applies(q)&&(q.main||act==='rows')),wanted=own.flatMap(q=>q.names.flat().map(w=>w.split(/[$=]/)[0]))
     if(own.length&&!made.groups.some(g=>wanted.includes(g.name)))bare.push(name+' '+(b-a).toFixed(1)+'x'+d.toFixed(1)+' without '+wanted[0])
   }
   // The same room is the same whoever asks first.
   if(rooms%40===0)assert.deepEqual(thingsOf({...room},country).items.map(o=>[o.name,o.u,o.v,o.y,o.turn,o.seed]),made.items.map(o=>[o.name,o.u,o.v,o.y,o.turn,o.seed]))
 }
 manner.set(key,here)
 assert(here.size>=6,key+' has only '+[...here])
}
assert(counts.size>=14,'only '+counts.size+' kinds of room')
// Six cities, six manners: places that no other city has.
for(const [key,own] of [['tokyo','izakaya konbini kissaten ramen'],['paris','bistro brasserie'],['venice','bacaro trattoria bar.it'],['london','pub'],['nyc','diner'],['seattle','diner']])for(const k of own.split(' '))assert(manner.get(key).has(k),key+' without '+k)
for(const k of ['izakaya','konbini','bacaro','pub','bistro'])assert.equal(counts.get(k).size,1,k+' is at home in one city')
assert(tight<rooms*.02,tight+' rooms have a corner that nobody can reach')
assert(without<rooms*.01,without+' rooms lack what their trade needs')
assert.deepEqual(bare,[],'rooms without what they are there for')
assert(rooms>2300&&shut<rooms*.12,[rooms,shut].join())
console.log(`interiors: ${rooms} rooms of ${counts.size} kinds with ${things} things and ${seats} seats, ${shut} doors stay shut, at most ${longest.toFixed(1)} ms for one`)
console.log('kind'.padEnd(14),...cities.map(c=>c.padStart(7)))
for(const [k,v] of [...counts].sort((a,b)=>[...b[1].values()].reduce((x,y)=>x+y)-[...a[1].values()].reduce((x,y)=>x+y)))console.log(k.padEnd(14),...cities.map(c=>String(v.get(c)??'.').padStart(7)))
