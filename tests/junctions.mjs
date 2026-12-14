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
 for(let t=14;t<40;t+=.1){
   const [travel]=pedestrian(path,m,t,1.45,.31,.4)
   assert.ok(Math.abs(travel-60)>4.48)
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
 for(const a of city.bodies)if(a.car){
   if(a.route.path.one)assert.equal(a.route.m,1)
   if(a.route.offset)assert.equal(Math.sign(a.route.offset),a.route.m*(city.left?-1:1))
 }
}
console.log('Road stitching, reverse one-way, bridge exclusion, signal phases and stop lines, pedestrian clearance and left-hand lanes passed')
