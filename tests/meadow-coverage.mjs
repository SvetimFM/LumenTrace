// A camera sector must not decide which physical blades exist. Exercise
// both sides of the original 30,000-solid cliff on generated districts.
import {cityLimit} from '../dist/budget.js'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,detailView,buildCity,cameraTree} from '../dist/streets.js'
import {frameField,generateField} from '../dist/field.js'
import {pier} from '../dist/continuum.js'
import {pierUV} from '../dist/pier-site.js'
import {formats} from '../dist/world.js'
import {meadow} from '../dist/meadow.js'
import {inside} from '../dist/mapdata.js'
import {complete} from '../dist/facts.js'

// Inspect the actual tree the kernel walks. A raw payload count misses
// stale leaf offsets after compaction or after a second traversal is added.
function planting(a,sourceLength,base=0){
 const leaves=[],seen=new Set()
 for(let k=4+base;k<4+base+8*a[base];k+=8){
   const j=a[k+7]
   if(!j)continue
   assert(j>=a[1]&&j+16<=sourceLength&&(j-a[1])%16===0)
   assert(!seen.has(j),'a second reference double counts shadow transmission')
   seen.add(j)
   if(a[j+3]===9&&a[j+10]===129)leaves.push(a.subarray(j,j+16).join(','))
 }
 assert.equal(seen.size,(sourceLength-a[1])/16)
 return leaves.sort()
}

// The middle of every square that can hold roots, half a metre wide, or an
// eighth beside a pier.
function* roots({tiles,words}){
 for(const [x,z,w,l,at,across,shift] of tiles){
   const unit=shift===1?1:4,step=unit/8,nx=Math.round(2*w/unit),nz=Math.round(2*l/unit)
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)for(let k=0;k<64;k++){
     if(across&&!(words[(-1-at+i+j*across)*4+(k>>4)]>>(k&15)&1))continue
     yield [x-w+unit*i+step*((k&7)+.5),z-l+unit*j+step*((k>>3)+.5)]
   }
 }
}
const beside=(x,z,p,far)=>{
 for(let i=2;i<p.length;i+=2){
   const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],t=Math.max(0,Math.min(1,((x-p[i-2])*dx+(z-p[i-1])*dz)/(dx*dx+dz*dz||1)))
   if(Math.hypot(p[i-2]+dx*t-x,p[i-1]+dz*t-z)<far)return true
 }
}
let maximum=0
for(const [key,seed,expected] of [['quay',8322,320],['alpine',8322,336],['estuary',9413,288],['seattle',8322,256],['london',9413,1098]]){
 const generated=!['seattle','london'].includes(key)
 const map=generated?generateField(key,seed):JSON.parse(read('dist/locations/'+key+'.json'))
 attach(key,map)
 const home=street(key,key,'2026-06-14',19.5,0,false)
 const s=Object.assign(generated?frameField(home,key):home,{seed})
 let first
 for(const [pixels,position] of [[8192,pier.anchor],[512,[-110,1.25,-207]],[4096,[0,1.25,0]]]){
   const eye={...s,target:position}
   const city=buildCity(eye,{...detailView(eye),pixels})
   const q=city.static
   const packed=cameraTree(q,{...eye,optic:1},formats[0])
   maximum=Math.max(maximum,packed.length)
   assert(packed.length<=1440012)
   // Rooms have a budget of their own (tests/arrival.mjs).
   assert(city.instances.length-(city.stats.rooms?.solids??0)<=cityLimit&&q.every(Number.isFinite))
   const leaves=planting(q,q.length)
   const masks=q.slice(4+8*q[0],q[1])
   assert.equal(masks.byteLength,city.stats.maskBytes)
   assert.equal(leaves.length,expected,key+' planted volumes')
   assert.equal(leaves.length,city.stats.grass)
   assert.deepEqual(planting(packed,q.length,packed[2]),leaves)
   assert.deepEqual(packed.subarray(4+8*q[0],q[1]),masks)
   console.log(key,pixels,leaves.length,masks.byteLength,city.instances.length,packed.length)
   if(first)assert.deepEqual({leaves,masks},first)
   first??={leaves,masks}
 }
}
// Grass grows where the map has it: on a green, and never through the paving
// of a square or a footpath. Only the pier has a verge of its own.
for(const key of ['seattle','london','nyc','paris']){
 const g=attach(key,complete(JSON.parse(read('dist/locations/'+key+'.json')))),s=street(key,key,'2026-06-14',14)
 buildCity(s)
 let n=0
 for(const [x,z] of roots(meadow(g,s))){
   const [u,v]=pierUV(x,z)
   if(key==='seattle'&&u>-7&&u<12.6&&v>-46.9&&v<10.4)continue
   n++
   assert(g.green.some(([kind,p])=>kind!=='sand'&&inside(x,z,p)),`${key}: roots outside of any green at ${x}, ${z}`)
   for(const [kind,p,f] of g.areas)assert(f?.layer>0||!inside(x,z,p),`${key}: grass through a ${kind} at ${x}, ${z}`)
   for(const [kind,w,p,f] of g.paths)assert(f?.top>0||f?.bridge||!beside(x,z,p,(w||1.9)/2),`${key}: grass on a ${kind} at ${x}, ${z}`)
 }
 assert(n>1000,`${n} roots in ${key}`)
 console.log(key,n,'squares with roots, all of them on mapped green')
}
console.log('Maximum camera packet',maximum)
