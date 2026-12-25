// The vehicles that somebody would stop for, and any vehicle as a made thing. Each is
// drawn at every distance with fewer parts when it is far, has wheels that touch the road
// or the rail, and what moves on it by itself takes along what hangs on it. A record of
// scene.made gives the same solids every time, whatever nonsense stands in it.
import assert from 'node:assert/strict'
import {vehicles,vehicleId,templateOf,setVehicle,movesOf,roleOf,paintTone} from '../dist/vehicles.js'
import {vehicleFor,fleetTable} from '../dist/fleets.js'
import {substanceId} from '../dist/substance.js'
import {facesOf} from '../dist/solid-outline.js'
import {hulls} from '../dist/hull.js'
import made from '../dist/made-vehicles.js'
import {tables} from '../dist/ask.js'
import {lexicon} from '../dist/ask-words.js'
import {understand} from '../dist/ask-parse.js'
const {abs,hypot,max,min}=Math,buf=new Float32Array(16*1024),place={x:0,z:0,c:1,d:0}
const calm={paint:1,paint2:1,paint3:1,way:0,steer:0,bones:new Float64Array(200),night:false,brake:false,turn:0,back:false,beacon:0}
const wrong=[],check=(ok,text)=>{if(!ok)wrong.push(text)}
const part=(t,i,state={},level=4)=>setVehicle(buf,0,t,level,place,{...calm,...state},null,i)?Array.from(buf.subarray(0,16)):null
const drawn=(t,level,state)=>Array.from({length:t.n},(_,i)=>part(t,i,state,level)).filter(Boolean)
const corners=q=>{const [x,y,z,,,,,C,S]=q,b=q[14],e=q[15];return facesOf(q).flat().map(([u,v,w])=>[x+u*C+(v*b+w*e)*S,y+v*e-w*b,z-u*S+(v*b+w*e)*C])}
const rows=vehicles.filter(r=>r?.id>45),names=new Set(rows.map(r=>r.name))

// 1. The kinds, each with a name that somebody would type and words that find it.
assert(rows.length>=25,rows.length+' new kinds')
for(const name of 'helicopter airliner light-aircraft metro-train high-speed-train ferry harbour-ferry convertible vintage-car fifties-car sixties-small-car sports-car campervan limousine racing-car steam-engine tractor ladder-truck tow-truck concrete-mixer tipper articulated-lorry tanker excavator mobile-crane tower-crane forklift auto-rickshaw penny-farthing sailing-boat tugboat cable-car'.split(' '))check(names.has(name),'there is no '+name)
for(const r of rows)check(/^[A-Z][a-z-]+/.test(r.label)&&r.words?.length&&r.words.every(w=>w===w.toLowerCase())&&r.colours,r.name+': its label, words and coats')

// 2. Five distances: never more parts from further away, few from very far.
let parts=0
for(const r of rows){
 const t=templateOf(r.id,'fr',-1),n=[0,1,2,3,4].map(level=>drawn(t,level).length)
 check(n.every((v,i)=>v>0&&(!i||v>=n[i-1])),`${r.name}: ${n} parts`)
 check(n[0]<=60&&t.n<=500,`${r.name}: ${n[0]} parts from afar, ${n[4]} from close by`);parts+=n[4]
 for(const q of drawn(t,4))check(q.every(Number.isFinite)&&min(q[4],q[5],q[6])>0,r.name+': a solid without a size')
}

// 3. Every wheel is round and stands on y = 0, on both sides or in the middle.
let wheels=0
for(const r of rows)if(r.wheel){
 const t=templateOf(r.id,'fr',-1),turned=o=>[...t.axle.keys()].filter(i=>t.axles[t.axle[i]]===o).map(i=>part(t,i)).filter(q=>q?.[3]===22).sort((a,b)=>b[4]-a[4])[0]
 // Pedals and rods turn as well and are no wheels. Those of an aircraft hang on its gear.
 const rolls=t.axles.filter(o=>Number.isFinite(o.r)&&turned(o))
 check(rolls.length>=2,r.name+' has '+rolls.length+' wheels')
 for(const o of rolls){
   // The bars of a tractor tyre stand a little above the rest of it.
   const tyre=turned(o)
   check(abs(tyre[4]-tyre[6])<1e-6&&abs(tyre[1]-o.r)<.004&&tyre[4]<o.r+1e-6&&tyre[4]>.95*o.r,`${r.name}: a wheel of ${tyre[4]} m with its middle at ${tyre[1]} m, not ${o.r}`)
   check(abs(o.at[0])<.02||rolls.some(p=>abs(p.at[0]+o.at[0])<1e-6&&p.at[2]===o.at[2]),r.name+': a wheel without its fellow');wheels++
 }
}

// 4. Joints. How one stands shows, on it and on what hangs on it, and on nothing else.
const joints={helicopter:'rotor tail','light-aircraft':'propeller',airliner:'gear','ladder-truck':'turntable ladder extension','tow-truck':'boom','concrete-mixer':'drum',tipper:'bed',
 excavator:'slew boom stick bucket','mobile-crane':'slew boom extension','tower-crane':'jib trolley hook',forklift:'fork','sailing-boat':'sail'}
let moved=0
for(const [name,list] of Object.entries(joints)){
 const t=templateOf(vehicleId(name),'fr',-1)
 for(const joint of list.split(' ')){
   const o=t.axles.find(o=>o.name===joint)
   check(o,name+' has no '+joint)
   if(!o||joint==='gear')continue
   const hangs=p=>{for(;p;p=p.on)if(p===o)return true;return false}
   let shown=0
   for(let i=0;i<t.n;i++)if(part(t,i)){
     const a=part(t,i),b=part(t,i,{moves:{[joint]:o.rest+.3}}),off=a.reduce((m,v,k)=>max(m,abs(v-b[k])),0),mine=t.axle[i]>=0&&hangs(t.axles[t.axle[i]])
     if(mine)shown+=off>.01;else check(off===0,`${name}: ${joint} moves what does not hang on it`)
     // Whatever turns stays as large as it is.
     check(abs(a[4]-b[4])+abs(a[5]-b[5])+abs(a[6]-b[6])<1e-5&&abs(hypot(b[14],b[15])-1)<1e-4,`${name}: ${joint} bends a part`)
   }
   check(shown,`${name}: ${joint} does not move`);moved++
 }
}
// A ladder, a bed and an arm go up when they pitch by less than nothing.
const top=(name,moves)=>max(...drawn(templateOf(vehicleId(name),'fr',-1),1,{moves}).flatMap(corners).map(p=>p[1]))
for(const [name,joint] of [['ladder-truck','ladder'],['tipper','bed'],['mobile-crane','boom']])check(top(name,{[joint]:-.7})>top(name,{})+2,`${name}: its ${joint} does not rise`)
{
 // Wheels of an airliner that are drawn in are not there. Its engines are then the lowest.
 const t=templateOf(vehicleId('airliner'),'fr',-1),low=moves=>min(...drawn(t,4,{moves}).flatMap(corners).map(p=>p[1]))
 check(abs(low({}))<.01&&low({gear:null})>.5,`airliner: its wheels ${low({})} ${low({gear:null})}`)
 // What turns while it works does so with the clock, and stands without it.
 const row=vehicles[vehicleId('helicopter')],a=movesOf(row,0,0),b=movesOf(row,1,0);check(a.rotor!==b.rotor&&a.tail!==b.tail,'helicopter: its rotors')
}

// 5. By night white ahead and red behind, on all that goes on roads and rails.
// Racing cars have none.
for(const r of rows)if(!/air|craft|boat|crawler|crane/.test(r.plan)&&r.name!=='racing-car')for(const level of [0,4]){
 const lit=drawn(templateOf(r.id,'fr',-1),level,{night:true}).filter(q=>q[3]===13)
 check(lit.some(q=>[0,4,5].includes(q[10])&&q[2]>0)&&lit.some(q=>q[10]===1&&q[2]<0),`${r.name}: its lamps at night, at level ${level}`)
}

// 6. The kind `vehicle` of scene.made.
const record=(name,more={})=>({id:7,what:'vehicle:'+name,at:[0,0,0],turn:[0,0,0],size:1,...more}),offer=made.names()
assert.equal(made.kind,'vehicle');assert.equal(offer.length,vehicles.filter(Boolean).length)
for(const n of offer){
 const r=vehicles[vehicleId(n.name)],size=[r.wide,r.high,r.long]
 check(n.label&&n.words.length&&n.size.every((v,i)=>v===size[i]),n.name+': how it is offered')
 const a=made.build(record(n.name),{level:2}),b=made.build(record(n.name),{level:2})
 check(a.length&&JSON.stringify(a)===JSON.stringify(b)&&a.every(q=>q.length===16&&q.every(Number.isFinite)),n.name+': the same record gives the same solids')
}
// The words that people type. A phrase that a row has counts as found.
for(const [said,name] of Object.entries({convertible:'convertible','steam engine':'steam-engine','fire truck':'fire-engine','double decker':'double-decker',taxi:'cab',digger:'excavator',lorry:'articulated-lorry',plane:'airliner',chopper:'helicopter',subway:'metro-train','tuk tuk':'auto-rickshaw',limo:'limousine',yacht:'sailing-boat',tram:'streetcar',camper:'campervan','bullet train':'high-speed-train'}))
 check(offer.some(n=>n.name===name&&[n.label.toLowerCase(),n.name,...n.words].includes(said)),`nobody finds a ${name} as "${said}"`)
const redness=(r,ctx)=>made.build(r,{level:2,...ctx}).map(q=>q[9])
const red=paintTone(0xff0000)
check(redness(record('convertible',{colour:[1,0,0]})).includes(red)&&!redness(record('convertible')).includes(red),'a red convertible is not red')
check(made.build(record('saloon',{matter:'gold'})).some(q=>q[10]===200+substanceId('gold')),'a car of gold')
// Its number chooses its coat.
const coat=id=>JSON.stringify(redness({...record('campervan'),id}))
check(new Set([1,2,3,4,5,6,7,8].map(coat)).size>1&&coat(3)===coat(3),'coats by number')
// As long as somebody says, in its own shape.
{
 const long=r=>{const l=made.build(r,{level:0}).flatMap(corners).map(p=>p[2]);return max(...l)-min(...l)},r=vehicles[vehicleId('tipper')]
 check(abs(long(record('tipper',{size:[9,9,r.long/2]}))/long(record('tipper'))-.5)<.01,'half as long')
}
for(const odd of [{colour:'red'},{colour:[NaN,2,-1]},{size:[0,-1,NaN]},{size:'big'},{matter:'cheese'},{does:{country:'__proto__',moves:{rotor:'x',none:3}}},{does:{path:[]}},{id:undefined},{what:'vehicle:hovercraft'},{what:'vehicle:'}])
 for(const name of ['helicopter','saloon'])try{const out=made.build(record(name,odd),{level:9,time:3});check(out.length&&out.every(q=>q.every(Number.isFinite)),JSON.stringify(odd)+' gives nothing')}catch(e){check(false,JSON.stringify(odd)+': '+e.message)}
// What stands is kept, what runs is made anew: a rotor turns, wheels roll along a path.
const runs=record('helicopter',{does:{run:true}}),goes=record('saloon',{does:{path:[[0,0,0],[0,0,50]],speed:5}}),now=(r,time)=>JSON.stringify(made.build(r,{time,level:2}))
check(made.moves(record('helicopter'))===false&&now(record('helicopter'),1)===now(record('helicopter'),2),'a helicopter that stands')
check(made.moves(runs)&&now(runs,1)!==now(runs,1.1),'a rotor turns');check(made.moves(goes)&&now(goes,1)!==now(goes,1.05)&&now(goes,20)===now(goes,30),'wheels roll until the path ends')

// 7. Some of them are met on the streets, seldom.
{
 const met=new Set()
 for(const n of fleetTable.keys())for(let i=0;i<20000;i++){const v=vehicleFor(n,(i+.5)/20000);if(v&&v.kind>45)met.add(vehicles[v.kind].name)}
 for(const name of ['articulated-lorry','tipper','concrete-mixer','convertible','sports-car','tow-truck'])check(met.has(name),'nobody drives a '+name)
 check(!met.has('auto-rickshaw'),'an auto rickshaw drives where there are none')
}
// 8. Saved scenes know their bodies by number: a new one gets the next free number and joins this list.
{
 const own=hulls.filter(h=>h.id>=160&&h.id<200||h.id>=243&&h.id<256)
 assert.equal(own.map(h=>h.id+' '+h.name).join(', '),'160 heli-body, 161 heli-cabin, 162 heli-rear, 163 fin, 164 wing, 165 wing-straight, 166 plane-body, 167 plane-cabin, 168 plane-tail, 169 metro, 170 metro-cabin, 171 metro-roof, 172 metro-quarter, 173 express, 174 express-cabin, 175 express-roof, 176 express-nose, 177 express-screen, 178 ferry-hull, 180 fifties-car, 181 fifties-car-cabin, 182 fifties-car-roof, 183 fifties-car-quarter, 184 sixties-car, 185 sixties-car-cabin, 186 sixties-car-roof, 187 sixties-car-quarter, 188 sports-car, 189 sports-car-cabin, 190 sports-car-roof, 191 sports-car-quarter, 192 campervan, 193 campervan-cabin, 194 campervan-roof, 195 campervan-quarter, 196 limousine, 197 limousine-cabin, 198 limousine-roof, 199 limousine-quarter, 243 open-front, 244 open-rear, 245 vintage-car, 246 vintage-car-cabin, 247 vintage-car-roof, 248 vintage-car-quarter, 249 vintage-hood, 250 racing-tub, 251 tractor-hood, 252 cabin, 253 bucket, 254 rickshaw-front, 255 yacht')
}
assert(!wrong.length,wrong.length+' things are wrong:\n '+[...new Set(wrong)].slice(0,60).join('\n '))
{
 // Whatever a row says that people call it, a sentence finds: "a digger". A word that an older
 // kind has as well ("lorry") may mean that one. A name with a number in it is read as a number.
 const L=lexicon(await tables()),missed=[]
 for(const row of vehicles.slice(46).filter(Boolean))for(const word of row.words??[]){
   if(/\d/.test(word))continue
   const {acts,unknown}=understand('add one '+word,L)
   if(unknown.length||!acts[0]?.what?.startsWith('vehicle:'))missed.push(word+' is '+(acts[0]?.what??'nothing'))
 }
 assert.deepEqual(missed,[])
}
console.log(`vehicles-more: ${rows.length} kinds with ${parts} parts at five distances, ${wheels} wheels on the ground, ${moved} joints; ${offer.length} kinds of scene.made give the same solids each time`)
