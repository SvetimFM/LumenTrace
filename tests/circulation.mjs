import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {network,junctions,sidewalk,pedestrian} from '../dist/junctions.js'
import {laneOffset,planLane,drivePose} from '../dist/lanes.js'
import {resolveTraffic} from '../dist/traffic.js'
import {insectPose} from '../dist/ecology.js'
import {street,attach,buildCity,moving} from '../dist/streets.js'
import {barriers,move} from '../dist/walk.js'
import {generateField} from '../dist/field.js'
const near=(a,b,t=.001)=>assert(Math.abs(a-b)<t,a+' ≠ '+b)
function road(x,z,X,Z,w=9,one=0,bridge=0){
 const a=Math.atan2(X-x,Z-z),l=Math.hypot(X-x,Z-z)
 return {tx:[{x,z,a,l,d:0,near:0,along:l/2,bridge}],w,one,best:0,d:l}
}
for(const left of [false,true]){
 const routes=network([road(0,-90,0,90,11),road(-80,0,80,0)])
 const path=routes[0]
 assert.equal(junctions(routes).length,1)
 for(const m of [-1,1]){
   const {turn,straight,required}=planLane(routes,path,m,left)
   assert(turn&&!required)
   assert.equal(turn.corner.dir,left?-1:1)
   const p=drivePose(turn,turn.d)
   near(p[0],80*(left?-1:1)*m)
   near(p[1],-9*.23*m)
   near(drivePose(straight,0)[0],laneOffset(path,m,left))
   near(turn.junctions[0].at,90)
   // The curve must remain on one of the two mapped road surfaces,
   // and forward speed must not jump at a turn boundary.
   for(let i=turn.corner.enter-1;i<turn.corner.exit+1;i+=.05){
     const [x,z]=drivePose(turn,i),[X,Z]=drivePose(turn,i+.05)
     assert(Math.abs(x)<=.56*path.w||Math.abs(z)<=.56*9)
     near(Math.hypot(X-x,Z-z),.05,.001)
   }
   const route={path,m,drive:turn,travel:60,offset:laneOffset(path,m,left),cruise:9}
   const [x,z,angle]=drivePose(turn,60)
   const s={key:'junction',target:[25,1.62,25],rain:0,time:0,objects:[],people:0,traffic:1,seed:10}
   const city={static:new Float32Array(4)}
   let car
   for(let i=0;i<=520;i++){
     s.time=i/20
     ;[car]=resolveTraffic(s,city,[{x,z,angle,id:0,seed:.71,car:true,speed:9,route}])
     assert(car)
     if(s.time<15)assert(car.travel+car.l<90-turn.junctions[0].clear)
   }
   assert(car.travel>turn.corner.exit)
   assert(Math.sign(car.vx)===Math.sign(p[0]))
 }
}
// A one-way outbound arm must not be entered against its legal direction.
for(const dir of [-1,1]){
 const roads=network([road(0,-70,0,0),road(-55,0,55,0,8,dir)])
 junctions(roads)
 const {turn,required}=planLane(roads,roads[0],1,false)
 assert(required)
 near(drivePose(turn,turn.d)[0],dir*55)
}
{
 const roads=network([road(0,-70,0,0),road(-55,0,55,0,8,0,1)])
 junctions(roads)
 assert(!planLane(roads,roads[0],1,false).turn)
}
// At a skewed junction, a walker uses the offset centreline of the
// zebra stripes across the secondary road, then returns to the footway.
{
 const roads=network([road(0,-100,0,100,10),road(-80,-48,80,48,8)])
 junctions(roads)
 const path=roads[0],cross=path.junctions[0]
 for(const m of [-1,1]){
   const [x,z]=sidewalk(path,100,m,6.86,(_p,d,offset=0)=>[offset,d-100,0])
   near(x*Math.sin(cross.other.a)+z*Math.cos(cross.other.a),m*(5.6/Math.abs(Math.sin(cross.other.a))+1.55))
   for(let t=14;t<40;t+=.25){
     const [travel]=pedestrian(path,m,t,1.32,.071,.41)
     assert(Math.abs(travel-100)>4.4)
   }
 }
}
// Pollinator motion vectors match finite differences at hover and transfer.
for(const day of [true,false])for(let t=0;t<18;t+=.031){
 const sample=t=>insectPose([0,1,0],[.53,.83,-.32],t,1.12,day,1.31)
 const [x,y,z,vx,vz]=sample(t),[X,,Z]=sample(t+.00001)
 assert(y>.825)
 near(vx,(X-x)*1e5);near(vz,(Z-z)*1e5)
}
for(const [kind,theme,h] of [[9,126,1.1],[7,91,.3],[7,0,1.2]]){
 const tree=new Float32Array([1,4,0,0,2,h,0,kind,.14,h,.14,1,0,.3,theme,.4,0,0,0,1])
 const grid=barriers(tree),pos=[0,1.62,0]
 move(grid,pos,5,0)
 near(pos[0],2-.14-.34)
 const elevated=[0,7,0]
 move(grid,elevated,5,0)
 near(elevated[0],5)
}
for(const k of ['tokyo','seattle','nyc','estuary']){
 const g=attach(k,k==='estuary'?generateField(k):JSON.parse(readFileSync('dist/locations/'+k+'.json')))
 const s=street(k,k),city=buildCity(s)
 assert(city.habitat.nectar.length>0)
 assert(city.habitat.flocks.some(f=>f.corridor&&f.y<18))
 moving(s,city)
 const traffic=()=>city.bodies.filter(b=>b.car).map(b=>[b.seed,b.x,b.z])
 const cars=traffic()
 // A new crowd setting changes collision constraints, never the seeded
 // stream of car models in the scene.
 moving({...s,people:0},city)
 assert.deepEqual(traffic().map(a=>a[0]),cars.map(a=>a[0]))
 const winter=buildCity({...s,date:'2026-01-15'})
 assert.equal(winter.habitat.nectar.length,0)
 assert(winter.static.every(Number.isFinite))
}
console.log('Left/right turns, one-way merges, red-light approach, skew crossings, shutter velocities, walk obstacles, street ecology and winter dormancy passed')
// Reordering the queue on crossing a detail cell must not reset a car
// waiting at a light to its unconstrained, downstream spawn.
{
 const s={key:'edge',people:0,traffic:1,seed:4,time:0,objects:[],rain:0,target:[12,1.6,0]}
 const city={view:{x:0,z:0},static:new Float32Array(4)}
 const path=road(0,0,0,120)
 const car=(id,seed,z)=>({id,seed,x:0,z,speed:3,angle:0,car:true,route:{path,m:1,offset:0,cruise:3,travel:z}})
 resolveTraffic(s,city,[car(0,.27,11),car(1,.91,48)])
 city.view.x=48;s.time=.05
 const [b,a]=resolveTraffic(s,city,[car(0,.91,69),car(1,.27,31)])
 assert(Math.abs(a.z-11)<.2&&Math.abs(b.z-48)<.2)
}
