// Before migration this reproduces a rigidly advected studio, pre-contact
// ripples, two unnamed studio materials and flat concert/coast intersections.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,pack,engine} from '../dist/world.js'
import {street,buildCity,attach} from '../dist/streets.js'
import {syntheticTile} from '../dist/pin-terrain.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {materialFor,addressHit,resolveSupport} from '../dist/surface-site.js'

const errors=[]
function check(condition,message){if(!condition)errors.push(message)}
const camera={objects:[],target:[.116,1,.043],distance:0,yaw:0,pitch:Math.PI/2,optic:0,shutter:0}
const pool={...generate(4,1558),...camera,wind:.97}
const concert={...generate(10,14032),...camera,target:[5.116,1,.043]}
attach('water-test',{lat:47,lon:-122,green:[],buildings:[],roads:[],
 water:[['lake',[-42,-42,42,-42,42,42,-42,42]]]})
const coast={...street('water-test','Cove','2026-06-14',13,0,false),...camera,
 seed:8322,people:0,traffic:0,wildlife:0,wind:.6}
const sea={...coast,key:'water-sea',ground:{code:4}}
attach(sea.key,syntheticTile({home:{lat:43.25,lon:-141.4,biome:'sea'},seed:8322}))
for(const kernel of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(readFileSync('dist/'+kernel+'.wasm')))
 const pick=s=>{
   e.set(pack(s))
   return e.pick(48,27,96,54,true)
 }
 const pulse={...pool,time:.99,wind:0,ripple:[0,0,1]}
 const clear=pick({...pulse,ripple:null}),early=pick(pulse)
 check(clear.every((v,i)=>v===early[i]),kernel+' impulse appeared before contact')
 const first=pick(pool),dt=.53
 const translated=pick({...pool,time:dt,target:[.116-dt*.227,1,.043-dt*.151]})
 check(Math.abs(first[3]-translated[3])>1e-6,kernel+' rigid field translation')
 const deep=pick({...pool,poolDepth:.65,time:1.24})
 const shallow=pick({...pool,poolDepth:.033,time:1.24})
 check(Math.abs(shallow[3]-deep[3])>1e-5,kernel+' changing pool depth did not change propagation')
 for(const type of [0,1,2,3,4,5]){
   const s={...generate(type,5812),...camera}
   const h=pick(s)
   check(h[0]===-1&&materialFor(s,h).mode===4,kernel+' water classification in studio '+type)
 }
 for(const [id,s] of Object.entries({pool,concert,coast,sea})){
   if(s.type>=6){
     const city=s.type===6?buildCity(s):null
     const f=sceneFrame(s,{city,side:1280,aspect:16/9})
     e.upload(f.geometry,f.dynamic)
   }
   const poses=[0,.21,.77,1.03,1.47,2.25].map(time=>({...s,time}))
   const hits=poses.map(pick)
   const heights=hits.map(h=>h[3])
   console.log(kernel,id,'height mm',...heights.map(v=>+(v*1000).toFixed(5)))
   check(hits.every(h=>(s.type<6?h[0]===-1:h[5]===4)&&h[1]>0&&h[7]>.75),kernel+' surface hit '+id)
   check(Math.max(...heights)-Math.min(...heights)>.00003,kernel+' flat '+id)
   const anchor=addressHit(poses[0],hits[0])
   for(const [i,hit] of hits.entries()){
     const point=resolveSupport(poses[i],anchor)
     check(Math.hypot(...point.map((x,j)=>x-hit[j+2]))<2e-6,kernel+' '+id+' tracked height at '+i)
   }
   assert.deepEqual(pick(poses[0]),hits[0])
 }
}
console.log(errors)
assert.deepEqual(errors,[])
