import {cityLimit} from '../dist/budget.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {invented,mountains,landscapeHeight,seasonalRelief} from '../dist/relief.js'
import {detailView,street,buildCity,attach} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'

// Check every edge in the full mesh, including at the 0/2π seam. The only
// singly incident edges should be on the inner and outer boundary rings.
function watertight(mesh){
 const endpoints=new Map(),edges=new Map(),radii=[]
 function id(x,y,z,n){
   const key=[x,y,z,n].join()
   if(!endpoints.has(key)){radii.push(Math.hypot(x,z));endpoints.set(key,radii.length-1)}
   return endpoints.get(key)
 }
 function edge(a,b){
   const key=Math.min(a,b)*65536+Math.max(a,b)
   edges.set(key,(edges.get(key)||0)+1)
 }
 for(const t of mesh){
   assert.equal(t[3],20)
   assert(t.every(Number.isFinite))
   const a=id(t[0],t[1],t[2],t[7])
   const b=id(t[4],t[5],t[6],t[14])
   const c=id(t[8],t[12],t[13],t[15])
   assert((t[6]-t[2])*(t[8]-t[0])-(t[4]-t[0])*(t[13]-t[2])>0)
   edge(a,b);edge(b,c);edge(c,a)
 }
 for(const [index,n] of edges){
   if(n===2)continue
   const a=radii[Math.floor(index/65536)],b=radii[index%65536]
   assert(n===1&&Math.abs(a-b)<1e-6&&(Math.abs(a-249)<1e-6||Math.abs(a-249*143)<1e-6))
 }
}
const view={x:-48,z:96,altitude:48,pixels:2048}
for(const kind of ['alpine','canyon','fuji']){
 const seed=kind==='canyon'?7396:8322
 const land=kind==='fuji'?JSON.parse(readFileSync('dist/locations/fuji.json')).relief:invented(kind,seed)
 if(kind!=='fuji'){
   assert.equal(land.y.length,27936)
   const shifted=invented(kind,seed,192,-192)
   const r=249*143**.5
   const sample=landscapeHeight(kind,seed,192,r-192)-r*r/12742000-.16
   assert(Math.abs(sample-shifted.y[48*288])<.005)
   const g=generateField(kind,seed)
   attach(kind,g)
   const s=frameField(street(kind,kind),kind)
   s.lens=105;s.seed=seed
   const city=buildCity(s,detailView(s))
   assert(city.static[3]>13824)
   assert((city.static.length-city.static[1])/16<=cityLimit)
 }
 const low=mountains(land,0,{...view,pixels:512},10300)
 const high=mountains(land,1,view,21600)
 assert(low.length>3456&&low.length<=10300)
 assert(high.length>13824&&high.length<=21600)
 watertight(low);watertight(high)
 console.log(kind,low.length,high.length,'triangles, shared vertices and seam verified')
}
const flat={y:new Float32Array(7056),base:0,kind:0,snow:1500}
assert.equal(mountains(flat,1,view,21600).length,13824)

// The telephoto sweep reallocates columns without cracks, even where the
// densest part of the wedge crosses the north seam. The terrain budget
// stays fixed to leave room for nearby buildings and tree crowns.
for(const kind of ['alpine','canyon','orbit']){
 const land=invented(kind,7193)
 const cap=kind==='orbit'?18000:21600
 for(const [pixels,sector] of [[1024,23],[4096,0]]){
   const mesh=mountains(land,1,{...view,pixels,sector},cap)
   watertight(mesh)
   assert(mesh.length<=cap)
   const rays=new Set()
   for(const t of mesh){
     const a=Math.atan2(t[0],t[2])-sector*Math.PI/12
     if(Math.cos(a)>.99)rays.add(Math.round(1000000*a))
   }
   assert(rays.size>=(pixels===1024?20:40),'Insufficient front-facing columns')
 }
}
for(let z=-1400;z<1400;z+=113){
 assert.equal(landscapeHeight('orbit',7193,34,z),0,'Station corridor')
}
console.log('Camera-weighted mesh budgets, angular seams and station clearance verified')

const mount={...flat,snow:2350}
for(const lat of [46,-46]){
 const feb=seasonalRelief(mount,'2028-02-11',lat)
 const aug=seasonalRelief(mount,'2028-08-11',lat)
 assert((feb.snow<aug.snow)===(lat>0))
 assert.strictEqual(feb.y,aug.y,'Snow must not perturb the measured elevation')
}
assert.equal(seasonalRelief(mount,'2028-02-11',2).snow,mount.snow)
console.log('Seasonal snowline, hemisphere and immutable topography verified')
