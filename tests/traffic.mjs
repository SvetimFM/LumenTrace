import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gap,separate,resolveTraffic} from '../dist/traffic.js'
import {move} from '../dist/walk.js'
import {street,buildCity,moving,attach} from '../dist/streets.js'
const path={tx:[{x:0,z:0,l:125,d:0,a:0}],d:125,cross:42}
const scene=()=>({time:0,target:[8,1.62,6],objects:[],seed:100,people:1,traffic:1,rain:0})
const car=(id,z,speed=8)=>({id,x:0,z,angle:0,seed:.31+id*.1,speed,car:true,route:{path,m:1,offset:0,travel:z,cruise:speed}})
const actor=(id,x,z)=>({id,x,z,speed:0,seed:.54,angle:1.57})
function verify(list){
 for(const [i,a] of list.entries()){
   assert(Number.isFinite(a.x+a.z+a.vx+a.vz))
   for(let j=0;j<i;j++){
     const b=list[j]
     if(Math.abs(a.x-b.x)>6||Math.abs(a.z-b.z)>6)continue
     const hit=a.car&&b.car?gap(a,b,.001)<-1e-5:separate({...a.car?b:a},a.car?a:b)
     if(hit)assert.fail('overlap '+[a.id,b.id,a.x,a.z,b.x,b.z,a.car,b.car].join(' '))
   }
 }
}
const city={static:new Float32Array(4)},s=scene()
let bodies
for(let i=0;i<575;i++){
 s.time=i/30
 bodies=resolveTraffic(s,city,[car(0,13),car(1,4),...(i<235?[actor(2,0,24)]:[])])
 verify(bodies)
 assert.equal(bodies.length,i<235?3:2)
 if(i===231)assert(bodies[0].speed<.04&&bodies[0].z<22&&bodies[0].z>19)
 if(i===415)assert(bodies[0].speed<.1&&bodies[0].z<38&&bodies[0].z>35)
}
assert(bodies[0].z>50&&bodies[0].speed>6)
const eye=[-5,1.62,bodies[0].z]
move(new Map(),eye,10,0,city)
assert(eye[0]<-1.2)
const t=scene()
t.walker=t.target=[0,1.62,16]
for(let i=0;i<225;i++){
 t.time=i/60
 const [a]=resolveTraffic(t,city,[car(0,5)])
 assert(a.z+a.l+.35<16)
 if(i===224)assert(a.speed<.1)
}
t.target[0]=6;t.objects.push({x:0,y:.7,z:23,r:.7,form:0,angle:0})
for(let i=225;i<480;i++){
 t.time=i/60
 const [a]=resolveTraffic(t,city,[car(0,5)])
 assert(a.z+a.l+.7<23)
 if(i===479)assert(a.speed<.1&&a.z>18)
}
for(const key of ['tokyo','seattle','nyc','paris']){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const view=street(key,key),map=buildCity(view)
 view.people=1.18;view.traffic=1.24
 let pairs=0
 for(let i=0;i<100;i++){
   view.time=i*.038+(i>50?12:0)
   view.target[0]+=.013
   const mesh=moving(view,map,true)
   verify(map.bodies)
   pairs+=map.bodies.length
   if(i%20===0){
     assert.deepEqual(mesh,moving(view,map,true))
     const before=map.bodies.map(a=>[a.x,a.z,a.vx,a.vz])
     moving(structuredClone(view),map,false)
     assert.deepEqual(map.bodies.map(a=>[a.x,a.z,a.vx,a.vz]),before)
   }
 }
 console.log(key,pairs,'actor poses tested')
}
console.log('Braking, signals, pedestrian, camera, prop, dense crossings and frozen poses passed')
