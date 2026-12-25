import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {network,junctions,sidewalk,pedestrian} from '../dist/junctions.js'
import {laneOffset,journey,drivePose,lanesOf} from '../dist/lanes.js'
import {planTraffic,along,rides,fits,wayOf} from '../dist/ways.js'
import {fleetTable} from '../dist/fleets.js'
import {vehicles,vehicleId} from '../dist/vehicles.js'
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
const sample=(path,d,side=0)=>{const e=path.tx.find(e=>e.d+e.l>=d)??path.tx.at(-1);return [e.x+Math.sin(e.a)*(d-e.d)+Math.cos(e.a)*side,e.z+Math.cos(e.a)*(d-e.d)-Math.sin(e.a)*side,e.a]}
const planned=(city,seed=1)=>planTraffic({crosses:[],left:false,boundaries:new Float32Array(0),...city},{seed},sample)
for(const left of [false,true]){
 const routes=network([road(0,-90,0,90,11),road(-80,0,80,0)])
 const path=routes[0]
 assert.equal(junctions(routes).length,1)
 const plans=[1,2,3,4,5,6,7,8].map(seed=>planned({routes,left},seed))
 for(const m of [-1,1]){
   // Some go straight on, and the others turn to the near side: nobody does
   // across those who come the other way.
   const all=plans.flatMap(p=>p.entries.filter(e=>e.route===0&&e.m===m).flatMap(e=>e.lines.map(i=>p.lines[i])))
   const turn=all.find(l=>l.corners.length),straight=all.find(l=>!l.corners.length)
   assert(all.every(l=>l.corners.every(c=>c.dir===(left?-1:1))))
   assert(turn&&straight)
   assert.deepEqual(turn.corners.map(c=>c.dir),[left?-1:1])
   const [X,Z]=along(turn,turn.d)
   near(X,80*(left?-1:1)*m,.1)
   near(Z,-9*.23*m,.01)
   near(along(straight,0)[0],laneOffset(path,m,left))
   // A wide bend begins before the painted line: one stops where it does, for the
   // light of the junction all the same.
   const {at,clear}=turn.junctions[0],[corner]=turn.corners
   assert(at<90.1&&at>88)
   near(at-clear,Math.min(90-clear,corner.enter),.1)
   // The curve must remain on one of the two mapped road surfaces, and nobody
   // jumps where it begins: half a metre on the line is half a metre.
   for(let i=corner.enter-1;i<corner.exit+1;i+=.05){
     const [x,z]=along(turn,i),[X,Z]=along(turn,i+.05)
     assert(Math.abs(x)<=.56*path.w||Math.abs(z)<=.56*9)
     near(Math.hypot(X-x,Z-z),.05,.002)
   }
   const s={key:'junction',target:[25,1.62,25],rain:0,time:0,objects:[],people:0,traffic:1,seed:10}
   const city={static:new Float32Array(4),routes}
   let car
   for(let i=0;i<=520;i++){
     s.time=i/20
     ;[car]=resolveTraffic(s,city,[{x:0,z:0,angle:0,id:0,seed:.71,car:true,speed:9,route:{path,line:turn,travel:60,cruise:9,kind:vehicleId('small-car')}}])
     assert(car)
     if(s.time<15)assert(car.travel+car.half<at-clear)
   }
   assert(car.travel>corner.exit)
   assert(Math.sign(car.vx)===Math.sign(X))
 }
}
// A one-way outbound arm must not be entered against its legal direction.
for(const dir of [-1,1]){
 const roads=network([road(0,-70,0,0),road(-55,0,55,0,8,dir)])
 junctions(roads)
 for(let seed=1;seed<9;seed++){
   const line=journey(roads,roads[0],1,0,false,seed)
   assert.equal(line.corners.length,1)
   near(drivePose(line,line.d)[0],dir*55)
 }
}
// Nobody turns off a street onto a bridge that leads over it.
{
 const roads=network([road(0,-70,0,0),road(-55,0,55,0,8,0,1)])
 junctions(roads)
 for(let seed=1;seed<9;seed++)assert(!journey(roads,roads[0],1,0,false,seed).corners.length)
}
// Three lanes one way: everybody keeps to the lanes that the map counts, and a bus
// draws in to its stop from the second lane. It fits round the corners that its
// line has, and a lorry does not go where only a small car can turn.
{
 const roads=network([road(0,-150,0,150,15,1),road(-90,0,90,0,7)])
 junctions(roads);roads[0].lanes=3
 const lanes=lanesOf(roads[0],false)
 assert.equal(lanes.length,3);assert(lanes.every((u,k)=>Math.abs(u)<=.56*15&&(!k||u<lanes[k-1]-2.8)))
 const stop=[.56*15+1,70],plan=planned({routes:roads,map:{things:{busstop:[stop]}}})
 const bus=vehicles[vehicleId('city-bus')],line=plan.entries.flatMap(e=>e.buses??[]).map(i=>plan.lines[i]).find(l=>l.stops.length)
 assert(line&&fits(bus,line))
 const [x,z]=along(line,line.stops[0].at)
 near(x,lanes[0],.05);near(z,70,3)
 near(along(line,line.stops[0].at-60)[0],lanes[1],.05);near(along(line,line.stops[0].at+40)[0],lanes[1],.05)
 for(const l of plan.lines)if(l.tight<6)assert(!fits(bus,l)&&!fits(vehicles[vehicleId('refuse-truck')],l))
}
// The rear end follows the front as a trailer does, so nothing slides sideways:
// the rear axle only goes where it points. The front axle stays on the line.
{
 const routes=network([road(0,-90,0,90,11),road(-80,0,80,0)])
 junctions(routes)
 const line=[1,2,3,4,5,6,7,8].flatMap(seed=>planned({routes},seed).lines).find(l=>l.corners.length)
 for(const name of ['small-car','van','bicycle']){
   const row=vehicles[vehicleId(name)],{front,base}=row
   let last,most=0
   for(let s=row.long;s<line.d-row.long;s+=.25){
     const p=rides(line,row,s),{angle}=p,c=Math.cos(angle),d=Math.sin(angle)
     const [X,Z]=along(line,s+front),rear=[p.x+(front-base)*d,p.z+(front-base)*c,angle]
     assert(Math.hypot(p.x+front*d-X,p.z+front*c-Z)<.02,name+' off its line at '+s)
     if(last){
       const x=rear[0]-last[0],z=rear[1]-last[1],a=(angle+last[2])/2
       most=Math.max(most,Math.abs(x*Math.cos(a)-z*Math.sin(a)))
     }
     last=rear
   }
   // In a quarter of a metre.
   assert(most<.007,name+' slides '+most)
 }
}
// At a skewed junction, a walker uses the zebra stripes across the secondary road,
// then returns to the footway, and nobody is on the stripes while cars have green.
{
 const roads=network([road(0,-100,0,100,10),road(-80,-48,80,48,8)])
 junctions(roads)
 const path=roads[0],cross=path.junctions[0]
 for(const m of [-1,1]){
   const [x,z]=sidewalk(path,100,m,7.35,(_p,d,offset=0)=>[offset,d-100,0])
   near(x*Math.sin(cross.other.a)+z*Math.cos(cross.other.a),m*(5.6/Math.abs(Math.sin(cross.other.a))+1.55))
 }
 const round={length:180,stops:[{at:40,span:9},{at:130,span:9}]}
 for(let t=14.2;t<200;t+=.25)if(t%40>14){
   const {q}=pedestrian(round,t,1.32,.071,.41)
   assert(round.stops.every(k=>q<=k.at+.01||q>=k.at+k.span-.01),'on the stripes at '+t)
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
 // Flowers grow in the soil that a map has. Times Square has none.
 if(k==='nyc')assert.equal(city.habitat.nectar.length,0)
 else assert(city.habitat.nectar.length>0)
 assert(city.habitat.flocks.some(f=>f.corridor&&f.y<18))
 moving(s,city)
 const traffic=()=>new Map(city.bodies.filter(b=>b.car).map(b=>[b.seed,b.kind]))
 const cars=traffic()
 // A new crowd setting changes who has room at the start, never the seeded
 // stream of car models in the scene.
 moving({...s,people:0},city)
 const alone=traffic(),both=[...cars].filter(([seed])=>alone.has(seed))
 assert(both.length>=.9*Math.max(cars.size,alone.size)&&both.every(([seed,kind])=>alone.get(seed)===kind))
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
