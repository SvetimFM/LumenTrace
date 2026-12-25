// The night of famous buildings: floodlights that nobody sees stand off the walls, give
// them the light that dist/landmark-light.js names, come on at dusk with the street, and
// stay in the grid that the kernels look them up in. Some buildings nobody lights.
//   node tests/landmark-light.mjs [id,id…]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {famous} from '../dist/landmark-index.js'
import {solidsAlone,famousIn} from '../dist/famous.js'
import {light,isLit,washes} from '../dist/landmark-light.js'
import {luxPerUnit,indexLights,packetSize} from '../dist/practical.js'
import {facesOf} from '../dist/solid-outline.js'
import {attach,buildCity,detailView,street} from '../dist/streets.js'
import {streetLights} from '../dist/stage.js'
import {pack} from '../dist/world.js'
const {hypot,max,floor}=Math,only=process.argv[2]?.split(',')
for(const id of ['taj-mahal','stonehenge','machu-picchu','hollywood-sign'])assert(!isLit(id),id+' stays dark at night')
const wrong=[]
let sources=0,most=0
for(const {id} of famous.filter(q=>isLit(q.id)&&(!only||only.includes(q.id)))){
 const solids=solidsAlone(id,0),t=performance.now(),lamps=light(id,solids);most=max(most,performance.now()-t);sources+=lamps.length
 assert(lamps.length>0&&lamps.length<=140,`${id} has ${lamps.length} floodlights`)
 for(const {wash,lux:want,where=()=>true} of washes(id)){
   if(!wash)continue
   // How much of its light a wall gets, as the kernels reckon it, on the faces that look outwards.
   const got=[]
   for(const q of solids){
     if(q[3]===8)continue
     const S=q[3]===1?0:q[14]||0,C=S?q[15]:1
     for(const f of q[3]===21?[null]:facesOf(q)){
       const p=!f?[[q[0],q[1],q[2]],[q[4],q[5],q[6]],[q[8],q[12],q[13]]]:f.map(([x,y,z])=>{const Z=y*S+z*C;return [q[0]+x*q[7]+Z*q[8],q[1]+y*C-z*S,q[2]-x*q[8]+Z*q[7]]}),m=[0,1,2].map(i=>p.reduce((s,v)=>s+v[i],0)/p.length)
       if(!where(m[0],m[2])||m[1]<wash[0]+3||m[1]>wash[1]-3)continue
       const [a,b]=[1,2].map(i=>p[i].map((v,k)=>v-p[0][k])),n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=hypot(...n)
       if(l<2||Math.abs(n[1])/l>.5)continue
       let lux=0
       for(const s of [1,-1]){
         let sum=0
         for(const [u,y,v,r,...rgb] of lamps){
           const d=[u-m[0],y-m[1],v-m[2]],d2=hypot(...d)**2,c=s*(d[0]*n[0]+d[1]*n[1]+d[2]*n[2])/l/Math.sqrt(d2)
           if(c>0&&d2<625)sum+=(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2])*8*r*r/(d2+r*r)*c*luxPerUnit
         }
         lux=max(lux,sum)
       }
       got.push(lux)
     }
   }
   if(!got.length)continue
   got.sort((a,b)=>a-b)
   // Half of the faces lie inside of the building. The better lit third is what one sees.
   const mid=got[floor(got.length*2/3)]
   if(!(mid>.15*want&&mid<4*want))wrong.push(`${id}: ${mid.toFixed(0)} lux on its walls, and ${want} are wanted`)
 }
}
assert.deepEqual(wrong,[])
if(!only||only.includes('eiffel-tower')){
 const city='paris',g=attach(city,JSON.parse(readFileSync(new URL('../dist/locations/paris.json',import.meta.url)))),tower=famousIn(g).find(q=>q.id==='eiffel-tower')
 const at=hour=>{const s=street(city,city,'2026-06-14',hour),v={...detailView(s),x:tower.x+400,z:tower.z,altitude:60},c=buildCity(s,v),a=streetLights(s,pack(s),c);return {c,a}}
 const night=at(23),noon=at(12),lamps=night.c.lamps.filter(q=>q.length>5&&hypot(q[0]-tower.x,q[2]-tower.z)<120)
 assert(lamps.length>60,'the tower is dark')
 assert(lamps.every(([,,,,,r,gr,b])=>r>gr&&gr>b),'its light is golden')
 assert(night.a[53]>=lamps.length,'nothing comes on at dusk');assert(!(noon.a[53]>=lamps.length),'its lamps burn at noon')
 // A tower across the town and the lamps at one's feet are in one grid.
 const base=new Float32Array(packetSize(0)),far=indexLights(base,[[0,6,0,-9],[4400,60,0,-10,.6,1,1,1],[0,60,4400,-11,.6,1,1,1]],1)
 assert(far[1395]>0,'the kernels ask every lamp of the town for every point')
}
console.log(`landmark-light: ${famous.filter(q=>isLit(q.id)).length} of ${famous.length} are lit, by ${sources} lamps; the slowest takes ${most.toFixed(0)} ms once`)
