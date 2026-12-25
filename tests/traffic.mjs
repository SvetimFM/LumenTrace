import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gap,separate,resolveTraffic} from '../dist/traffic.js'
import {planTraffic} from '../dist/ways.js'
import {overlap} from '../dist/contact.js'
import {move} from '../dist/walk.js'
import {street,buildCity,moving,attach} from '../dist/streets.js'
const path={tx:[{x:0,z:0,l:125,d:0,a:0,near:0,along:62}],w:7,d:125,best:0,junctions:[]}
const scene=()=>({time:0,target:[8,1.62,6],objects:[],seed:100,people:1,traffic:1,rain:0})
const car=(id,z,speed=8)=>({id,x:0,z,angle:0,seed:.31+id*.1,speed,car:true,route:{path,m:1,offset:0,travel:z,cruise:speed}})
const actor=(id,x,z)=>({id,x,z,speed:0,seed:.54,angle:1.57})
// Every section of a bus is a body of its own. At a moment between two ticks people
// are on the line from the one to the other, where two shoulders may brush.
function verify(list){
 for(const [i,a] of list.entries()){
   assert(Number.isFinite(a.x+a.z+a.vx+a.vz))
   for(let j=0;j<i;j++){
     const b=list[j]
     if(Math.abs(a.x-b.x)>16||Math.abs(a.z-b.z)>16)continue
     // Whoever is in the hall of a station has the cars above them.
     if(Math.abs((a.spot?.floor??0)-(b.spot?.floor??0))>2.5)continue
     const hit=(a.bodies??[a]).some(p=>(b.bodies??[b]).some(q=>p.radius&&q.radius?Math.hypot(p.x-q.x,p.z-q.z)<p.radius+q.radius-.03:
       overlap(p.radius?q:p,p.radius?{x:p.x,z:p.z,radius:p.radius-.03}:q.radius?{x:q.x,z:q.z,radius:q.radius-.03}:q)))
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
}
assert(bodies[0].z>50&&bodies[0].speed>6)
// A crossing without a light. Whoever drives and is still far lets people pass and
// then goes on. Nobody steps in front of one who has the right to go already.
for(const [travel,yields] of [[4,true],[20,false]]){
 const cross={x:0,z:62,a:0,w:7},routes=[path],s=scene()
 const plan=planTraffic({routes,crosses:[cross],left:false,boundaries:new Float32Array(0)},{},(p,d,u=0)=>[u,d,0]),line=plan.lines.find(l=>l.parts[0].lane==='0 1 0')
 assert.equal(line.zones.length,1)
 const {hold,b:end}=line.zones[0],wide=7*.56,city={static:new Float32Array(4),routes}
 let slowest=9,crossed=0,waited=0,gone=0
 for(let i=0;i<=440;i++){
   s.time=i/8
   const way=Math.min(2*wide+2,Math.max(0,s.time-2)*1.3),goes=way>0&&way<2*wide+2
   const list=resolveTraffic(s,city,[{id:0,x:0,z:0,angle:0,seed:.31,speed:8,car:true,route:{path,line,travel,cruise:8}},
     {id:1,x:-wide-1+way,z:62,angle:Math.PI/2,speed:goes?1.3:0,seed:.54,route:{crossing:true,late:0,way:[[-wide-.3,62],[wide+.3,62]]}}])
   const a=list.find(a=>a.car),b=list.find(a=>!a.car)
   if(!a)continue
   const road=Math.abs(b.x)<wide,there=a.travel+a.half>hold+.05&&a.travel-a.half<end
   assert(!(road&&there),'both on the crossing at '+s.time)
   if(road)crossed++
   else if(goes&&b.x<0&&b.speed<.05)waited++
   if(b.x<wide)slowest=Math.min(slowest,a.speed)
   if(a.travel>end+5)gone=s.time
 }
 assert(crossed>30&&gone,'nobody got over '+[crossed,gone])
 assert(yields?slowest<3&&!waited:slowest>6&&waited>5,'nobody gave way '+[slowest,waited])
}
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
