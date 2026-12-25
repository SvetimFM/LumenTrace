// Somebody flies through a town with their eyes shut. Nothing passes a wall, a roof
// carries what lands on it, and what flies fast stays above the houses.
//   CITY=venice SECONDS=120 node tests/flying.mjs
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {extents} from '../dist/solids.js'
import {rng} from '../dist/world.js'
import {airspace} from '../dist/airspace.js'
import {flights,flight,horizonKm} from '../dist/flying.js'
import {prepareLand,groundMesh,surfaceOf} from '../dist/earth-ground.js'
const {abs,max,min,hypot,round}=Math,E=process.env
const seconds=+(E.SECONDS??30),fps=30,key=E.CITY??'paris'
attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url))))
const s=street(key,key,'2026-06-14',17),city=buildCity(s),tree=city.static
const space=airspace(tree,s.ground,city.floor)
// The houses as they are drawn, without the module under test.
const houses=[]
for(let i=tree[1];i<tree.length;i+=16)if(tree[i+3]===1){
 const [w,h,l]=extents(tree,i)
 houses.push({x:tree[i],y:tree[i+1],z:tree[i+2],w,h,l,c:tree[i+7],s:tree[i+8]})
}
const within=(b,x,z,less=0)=>{const dx=x-b.x,dz=z-b.z;return abs(dx*b.c-dz*b.s)<b.w-less&&abs(dx*b.s+dz*b.c)<b.l-less}
const inHouse=(x,y,z)=>houses.some(b=>y>b.y-b.h+.1&&y<b.y+b.h-.35&&within(b,x,z,.05))
const open=(x,z)=>!houses.some(b=>within(b,x,z,-3))
let place=[0,0]
for(let r=0;r<200&&!open(...place);r+=2)for(let a=0;a<6.28;a+=.5)if(open(r*Math.cos(a),r*Math.sin(a))){place=[r*Math.cos(a),r*Math.sin(a)];break}
const [X,Z]=place,ground=space.floorBelow(X,Z,2)
let bumps=0
for(const row of flights){
 const fast=row.id==='plane'||row.id==='glider'
 for(const seed of [1,2,3]){
   const r=rng(seed*77+row.id.length),y=ground+(fast?55:row.from),it=flight(row.id,space,{x:X,y,z:Z,yaw:6.28*r(),speed:row.speed,ground}),{f}=it
   it.around.wind[0]=2;let orders={},until=0,far=0,bad=0
   for(let i=0;i<seconds*fps;i++){
     if(i/fps>=until){until=i/fps+.6+3*r();orders={turn:r()<.4?0:2*r()-1,power:row.id==='drone'?1.5*r()-.4:0,lift:r()<.5?0:2*r()-1-(fast?.3:0),haste:1}}
     const x=f.x,z=f.z
     // The map ends, and with it what can be tested.
     if(max(abs(x),abs(z))>270){f.x=X;f.z=Z;f.y=max(f.y,ground+(fast?55:30));f.yaw+=2}
     it.go(orders,1/fps)
     far+=hypot(f.x-x,f.z-z);bumps+=it.bump>.05;it.bump=0
     assert([f.x,f.y,f.z,f.vx,f.vy,f.vz].every(Number.isFinite),row.name+' is nowhere')
     if(inHouse(f.x,f.y+row.high/2,f.z))bad++
   }
   assert.equal(bad,0,`${row.name}, seed ${seed}: ${bad} of ${seconds*fps} pictures inside a house`)
   if(E.CITY||E.SAY)console.log(row.name,seed,round(far)+' m, ends',round(f.y-ground)+' m up')
 }
}
// Down on a roof, and down in the street beside it.
const roof=houses.filter(b=>b.w>5&&b.l>5&&b.y+b.h>ground+9&&b.y+b.h<ground+30&&hypot(b.x,b.z)<200&&abs(space.highest(b.x,b.z)-b.y-b.h)<.01)[0]
assert(roof,'no flat roof to land on')
for(const id of ['drone','gull','balloon'])for(const [x,z,top,name] of [[roof.x,roof.z,roof.y+roof.h,'roof'],[X,Z,ground,'street']]){
 const it=flight(id,space,{x,y:top+(id==='balloon'?0:3),z,yaw:0,speed:0,ground:top}),{f}=it
 let t=0
 for(;t<40&&!(f.onGround&&hypot(f.vx,f.vy,f.vz)<.1&&t>1);t+=1/fps)it.go({lift:-1,turn:0,power:0,haste:1},1/fps)
 assert(t<40,`the ${id} does not come down on the ${name}`)
 // A gull glides on a little while it lands.
 if(id!=='gull')assert(abs(f.y-top)<.3,`${id} stands ${f.y-top} m above the ${name}`)
}
// The Alps around Chamonix, as they are drawn. Nobody steers, and nobody hits a mountain.
if(!E.CITY){
 const g=prepareLand({...JSON.parse(read(new URL('../dist/locations/chamonix.json',import.meta.url))),lat:45.9237,lon:6.8694,ox:0,oz:0,roads:[],water:[],buildings:[],green:[],noMap:true})
 const drawn=surfaceOf(groundMesh(g,'2026-06-14',15000),30000,600),alps=airspace(new Float32Array(16).fill(16,1,2),g.ground,null,g),y=alps.land(0,0)
 let highest=0,turns=0
 for(const [id,up,speed] of [['plane',320,58],['glider',650,26]])for(let yaw=0;yaw<6.2;yaw+=.8){
   const it=flight(id,alps,{x:0,y:y+up,z:0,yaw,speed,ground:y}),{f}=it
   let least=1e9
   for(let i=0;i<240*30;i++){it.go({turn:0,lift:0,power:0,haste:1},1/30);const h=drawn(f.x,f.z);least=min(least,f.y-h);highest=max(highest,h);turns+=!!it.away}
   // The facets of far slopes are coarse, some 10 m.
   assert(least>-12,`${id} towards ${yaw.toFixed(1)}: ${round(-least)} m inside a mountain`)
 }
 assert(turns>300,'nothing was in the way')
}
// Horizon as the tables of the Red Bull Stratos flight and of every airliner have it.
assert(abs(horizonKm(38969)-706)<5&&abs(horizonKm(10000)-357)<2)
console.log(`flying: six crafts, ${3*seconds} s each over ${key} without a wall passed, ${bumps} bumps; a roof ${round(roof.y+roof.h-ground)} m up carries drone, gull and balloon`)
