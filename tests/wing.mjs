import {materialFor} from '../dist/surface-site.js'
import assert from 'node:assert/strict'
import {move,readSlide,slideLink} from '../dist/matter.js'
import {wingFrame,wingLayer,wingLimit,epithelium} from '../dist/wing.js'
import {beeWing,garden,universe} from '../dist/continuum.js'

const root=universe(34012,{date:'2026-04-01',hour:15.4,rain:.78,wind:.83,time:12.4})
const source={type:7,seed:34012},hit=[-4,1,.03,.065,-.08,38,0,0,1,0]
assert.equal(materialFor(source,hit).mode,5,'butterflies retain their scales')
assert.equal(materialFor({...source,continuum:garden(root)},hit).mode,8)
const base='https://lumen.test/subdir/drop.html?slide=8'
const m=readSlide(base)
m.continuum=beeWing(root)
m.seed=m.continuum.seed
m.time=m.continuum.time
for(const [w,h] of [[1280,740],[380,844],[1000,350]]){
 const {size,theta,local}=wingFrame(w,h)
 const [x,y]=local(size*Math.cos(theta),size*Math.sin(theta))
 assert(Math.abs(x-1)<1e-10&&Math.abs(y)<1e-10)
}
for(let j=0;j<512;j++){
 move(m,j%14<7?.88:-1.12,.1,-.16,Math.sin(j),Math.cos(j))
 const url=slideLink(m,base)
 assert.deepEqual(readSlide(url),m)
}
move(m,4096)
assert.equal(m.z,wingLimit)
assert.equal(wingLayer(m.z),1,'zoom cannot change specimen age')
assert.equal(wingLayer(m.z,true),2)
assert.equal(readSlide(base+'#scope=1,57,9,135,0,0,0').pupal,true,'legacy comparison')
assert.equal(readSlide(base+'#scope=1,52,4,135,0,0,0').pupal,undefined)
const compare={...m,pupal:true,na:.45,offset:-7,incident:[-.37,.73,.55,1]}
assert.deepEqual(readSlide(slideLink(compare,base)),compare)
assert.equal(readSlide(slideLink({...compare,na:1},base)),null)
assert.equal(readSlide(slideLink({...compare,offset:21},base)),null)
assert.equal(readSlide(slideLink({...compare,incident:[-2,1,1,1]},base)),null)
move(m,-4)
assert.equal(wingLayer(m.z),1)
move(m,-100)
assert.equal(wingLayer(m.z),0)
for(const suffix of ['&lineage=broken','&lineage=&lineage=x','#scope=1,58,10,135,0,0,0','#scope=1,48,0,135,0,ffffffffffff,0'])assert.equal(readSlide(base+suffix),null)
let area=0
for(let i=0;i<32;i++)for(let j=0;j<32;j++){
 const cell=epithelium(i,j,root.seed)
 assert.deepEqual(cell,epithelium(i,j,root.seed))
 assert.notDeepEqual(cell,epithelium(i,j,root.seed+1))
 assert(cell.p.length>=3)
 let a=0
 for(let l=0;l<cell.p.length;l++){
   const [x,y]=cell.p[l],[u,v]=cell.p[(l+1)%cell.p.length]
   assert(x*v-y*u>=-1e-10,'cell contains its generating site')
   a+=(x*v-y*u)*.5
 }
 area+=a
}
assert(Math.abs(area/1024-.87)<.006)
console.log('Wing study passed seeded epithelial tiling, provenance, stage boundaries, viewport rotation and 512 share round trips.')
