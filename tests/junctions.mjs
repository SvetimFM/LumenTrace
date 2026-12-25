import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {network,junctions,seedCar,stopping,signalAt,pedestrian} from '../dist/junctions.js'
import {resolveTraffic} from '../dist/traffic.js'
import {street,buildCity,moving,attach} from '../dist/streets.js'
import {generateField} from '../dist/field.js'

function edge(x,z,X,Z,w=10,one=0,bridge=0){
 const a=Math.atan2(X-x,Z-z),l=Math.hypot(X-x,Z-z)
 return {tx:[{x,z,a,l,d:0,bridge,along:l/2,near:1}],w,one,best:1,d:l}
}
const split=[edge(0,-60,0,0),edge(0,60,0,0)]
const reverse=network([edge(30,0,-30,0,8,-1)])[0]
assert.ok(reverse.one&&reverse.tx[0].x===-30&&Math.sin(reverse.tx[0].a)>.999)
const roads=network([...split,edge(-60,0,60,0,8)])
assert.equal(roads.length,2)
assert.equal(roads[0].d,120)
assert.equal(junctions(roads).length,1)
assert.equal(junctions(network([...split,edge(-60,0,60,0,8,0,1)])).length,0)
assert.equal(junctions(network([...split,edge(-60,0,0,0,8)])).length,1)
// A street that is closed to cars has none, and no other street goes on into it.
{
 const shut=q=>({...q,facts:{kind:'residential',shut:1}})
 assert.deepEqual(network([shut(edge(0,-60,0,60)),edge(40,-60,40,60)]).map(q=>q.tx[0].x),[40],'cars in a street that is closed to them')
 assert.deepEqual(network([split[0],shut(split[1])]).map(q=>q.d),[60],'cars drive on into a street that is closed to them')
}
for(let i=0;i<400;i++){
 const t=i/10
 assert([1,2,3].filter(g=>['walk','green','amber'].includes(signalAt(g,t))).length<=1)
}
assert.deepEqual([14,15,24,26].map(t=>signalAt(1,t)),['red','green','amber','red'])
for(const m of [-1,1]){
 const path=roads[0],a=path.junctions[0],stop=a.at-a.clear
 const [travel,speed]=seedCar(path,m,3,60,9)
 assert.ok(travel+2.6<=stop&&speed<1)
 assert.equal(stopping(path,0,m,15,8,2),Infinity)
 assert.ok(Math.abs(stopping(path,0,m,27,8,2)-(stop-2))<1e-9)
 assert.equal(stopping(path,stop-2.5,m,25,8,2),Infinity)
 const route={path,m,offset:2*m,travel:26,cruise:8}
 const s={time:0,target:[30,2,30],objects:[],key:'test',seed:1,people:1,traffic:1,rain:0}
 const city={static:new Float32Array(4)}
 let aCar
 for(let i=0;i<=390;i++){
   s.time=i/20
   ;[aCar]=resolveTraffic(s,city,[{x:2*m,z:m*(-60+26),speed:8,angle:m>0?0:Math.PI,id:0,car:true,route,seed:.5}])
   if(s.time<15)assert.ok(aCar.travel+aCar.l<=stop)
 }
 assert.ok(aCar.travel>60)
 // Nobody is on the road any more when the cars go.
 const span=2*a.clear-2.6,round={length:240,stops:[{at:60-span/2,span},{at:180-span/2,span}]}
 for(let t=14;t<40;t+=.1){
   const {q}=pedestrian(round,t,1.45,.31,.4)
   for(const {at} of round.stops)assert.ok(q<=at+1e-9||q>=at+span-1e-9)
 }
}
for(const key of ['tokyo','seattle','nyc','london','estuary']){
 const g=key==='estuary'?generateField(key):JSON.parse(read('dist/locations/'+key+'.json'))
 attach(key,g)
 const scene=street(key,key),city=buildCity(scene)
 assert.equal(city.left,key==='tokyo'||key==='london')
 if(key!=='london')assert.ok(city.stats.junctions>0)
 const lamps=new Set()
 for(let k=city.static[1];k<city.static.length;k+=16)if(city.static[k+3]===8)lamps.add(city.static[k+10])
 if(city.stats.junctions)for(let group=1;group<=3;group++)assert(lamps.has(group))
 moving(scene,city)
 // Whoever is on a street drives the right way and on the right side of it.
 let checked=0
 // What flies over it has no line.
 for(const a of city.bodies)if(a.car&&a.line){
   const part=a.line.parts.find(p=>p.end>=a.travel)
   // Rails, cycle paths and the ways of the boats are not lanes of a street.
   if(!part?.lane||/^(rail|cycle|water|viaduct)/.test(part.lane)||a.line.corners.some(c=>Math.abs(c.exit-a.travel)<9||Math.abs(c.enter-a.travel)<9))continue
   const [i,m]=part.lane.split(' ').map(Number),path=city.routes[i]
   let best=Infinity,side,along
   for(const e of path.tx){
     const x=a.x-e.x,z=a.z-e.z,c=Math.cos(e.a),d=Math.sin(e.a),v=x*d+z*c,u=x*c-z*d,off=Math.max(0,-v,v-e.l)+Math.abs(u)
     if(off<best){best=off;side=u;along=Math.cos(a.angle-e.a)}
   }
   assert.equal(Math.sign(along),m);checked++
   if(path.one)assert.equal(m,1)
   else if(Math.abs(side)>.6&&!path.circuit)assert.equal(Math.sign(side),m*(city.left?-1:1))
 }
 assert(checked>(key==='london'?5:10),key+' has only '+checked)
}
console.log('Road stitching, reverse one-way, bridge exclusion, signal phases and stop lines, pedestrian clearance and left-hand lanes passed')
