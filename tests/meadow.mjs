// Query a planted strip at grazing incidence, using the shipping BVH.
// A normal map on the ground alone cannot pass these picks or shadows.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {attach,buildCity,street,tree,detailView} from '../dist/streets.js'
import {addressHit,resolveSite,siteBasis} from '../dist/surface-site.js'
import {startDetail,setField,selection,refreshAnchor} from '../dist/inspection.js'
import {linkTo} from '../dist/share.js'
import {siteRecord,readSite} from '../dist/site-record.js'
const map={lat:47.63,lon:-122.43,water:[['water',[-4,0,-1,0,-1,5,-4,5]]],
 green:[['grass',[-4,-3,4,-3,4,5,-4,5]]],roads:[],buildings:[[4,[1,0,4,0,4,5,1,5]]]}
attach('verge',map)
const home=Object.assign(street('verge','Grass','2026-06-14',17),{seed:8322,target:[0,.33,-.65],pitch:.72,yaw:0,focus:.44,lens:27,stop:11,distance:0,wind:.71,time:.184,people:0,wildlife:0})
const w=144,h=88
const city=buildCity(home)
const t=city.static
const patches=[]
for(let j=t[1];j<t.length;j+=16)if(t[j+3]===9&&t[j+10]===129)patches.push([...t.subarray(j,j+16)])
console.log('Grass volumes',patches.length,city.stats.grass)
assert(patches.length>0,'Flat grass polygons must resolve to blade geometry')

// The conservative leaf extends below a wave crest. The actual solids
// are dry and cannot make an empty water column nonempty.
const {packColumns}=await import('../dist/water.js')
const grassOnly=tree(patches)
const packet=new Float32Array(2168)
packet[1]=6
packet[1916]=1
packColumns({params:packet,geometry:grassOnly})
assert.equal(packet[2155],0)
packColumns({params:packet,geometry:tree([...patches,[0,-.4,0,7,.1,.1,.1,1,0,0,0,0,0,0,0,0]])})
assert.equal(packet[2155],1)
assert(packet[2157]<0&&packet[2156]<.11)
let same
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+name+'.wasm')))
 function prepare(s,mesh=city.static){
   lens.upload(mesh,tree([]),read('dist/type.bin'))
   const u=pack(s)
   lens.set(u)
 }
 const s=structuredClone(home)
 prepare(s)
 const results=[]
 let selected
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const hit=lens.pick(x+.5,y+.5,w,h,true)
   if(hit[9]!==129)continue
   assert.equal(hit[5],9)
   assert(hit[3]>.001&&hit[3]<=.23,hit[3])
   assert(Math.abs(Math.hypot(hit[6],hit[7],hit[8])-1)<.00005)
   results.push(x,y,hit[1])
   if(!selected&&x>w*.22&&x<w*.4&&y>h*.33&&y<h*.65&&hit[3]>.05)
     selected={x:x+.5,y:y+.5,w,h,hit}
 }
 const f=results.length/(3*w*h)
 console.log(name,'projected cover',f)
 assert(f>.12&&f<.98)
 if(same)assert.deepEqual(same,results)
 same=results
 assert(selected)
 const site=addressHit(s,selected.hit)
 assert.equal(site.material,0)
 assert.equal(site.fallback,false)
 assert.deepEqual(site,structuredClone(site))
 assert(startDetail(s,selection(selected.hit),undefined,selected))
 // Compare like for like. Registration adds a fixed nanometre offset
 // to the support once the lens moves past the opening pose.
 const point=resolveSite(s,site)
 const registered=resolveSite(s,s.inspect.site)
 assert(Math.hypot(...point.map((v,i)=>v-selected.hit[i+2]))<2e-6)
 for(const dt of [.1,1,2.1,0]){
   s.time=home.time+dt
   for(const field of [.1,.002,.000032,3e-9,6.5e-16,.001,.1]){
     setField(s,field)
     refreshAnchor(s)
     const p=resolveSite(s,site)
     if(!dt){
       assert.deepEqual(p,point)
       assert.deepEqual(resolveSite(s,s.inspect.site),registered)
     }else assert.notDeepEqual(p,point)
     const {n}=siteBasis(s,site)
     assert(Math.abs(Math.hypot(...n)-1)<1e-6)
     assert.equal(s.inspect.site.id,site.id)
   }
 }
 // A synthetic private map cannot be shared. Exercise the same
 // numeric record on the original survey without exporting its key.
 assert.equal(linkTo(s,'https://example.org/'),null)
 const reopened=readSite(home,JSON.parse(JSON.stringify(siteRecord(s))))
 assert.equal(reopened.site.id,site.id)
 assert.deepEqual(resolveSite(home,reopened.site),registered)
 const next=buildCity(s,detailView(s))
 prepare(home,next.static)
 const q=lens.pick(selected.x,selected.y,w,h,true)
 assert.equal(addressHit(home,q).id,site.id)
 // A top view should not reveal rows at the 125 mm spatial index.
 // Measure the first two Fourier components rather than judging noise
 // from an oblique photograph. Uniform vertical rays retain world pitch.
 prepare({...home,target:[0,22,-1.25],pitch:Math.PI/2,lens:650,wind:0,sensor:0})
 const sums=new Float64Array(8)
 let shoots=0
 for(let y=0;y<192;y++)for(let x=0;x<256;x++){
   const hit=lens.pick(x+.5,y+.5,256,192,true)
   if(hit[9]!==129)continue
   for(let a=0;a<4;a++){
     const angle=hit[2+(a&1)*2]*Math.PI*16*(1+(a>>1))
     sums[2*a]+=Math.cos(angle)
     sums[2*a+1]+=Math.sin(angle)
   }
   shoots++
 }
 const peak=Math.max(...[0,2,4,6].map(i=>Math.hypot(sums[i],sums[i+1])/shoots))
 console.log(name,'vertical hits',shoots,'periodic root pattern',peak)
 assert(peak<.115&&shoots>3100)
 // A ray at ankle height, parallel to the terrain, must cross a blade.
 prepare({...home,target:[0,.047,-.66],pitch:0})
 const horizontal=lens.pick(w/2,h/2,w,h,true)
 assert.equal(horizontal[9],129)
 assert(horizontal[1]<1)
}
console.log('Grazing grass, motion, immutable chart, links, re-entry and kernel identity passed')
