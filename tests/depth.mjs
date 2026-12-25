import {legacySlide} from './slide-fixture.mjs'
// Exercise the actual microscope camera and both shipping film modules.
// Pass an existing directory to save the six long-edge article frames.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {readSlide,slideLink,slideParams,travelScale,samples} from '../dist/matter.js'
import {fieldOf,minimumField,maxDepth,totalZoom,phase,landmark,materialOf,edgeOf,specimenKey,describeDepth,unitLabel,stops} from '../dist/matter-depth.js'
import {compositions} from '../dist/composition.js'
import {specimenInfo} from '../dist/specimen.js'
import {scaleInfo} from '../dist/matter-depth.js'
import {slideFixture} from './slide-fixture.mjs'

const base='https://localhost/drop.html'
const slide=(mode,q='')=>readSlide(base+'?slide='+mode+'&seed=8322'+q)
const link=m=>slideLink(m,base)
// The slide that shows each material and the isotope at its end.
const examples=[0,1,2,4,8,...Array(17).fill(2)]
const atoms=['Carbon-12','Carbon-12','Silicon-28','Oxygen-16','Carbon-12','Gold-197','Chromium-52','Iron-56','Copper-63',
 'Calcium-40','Sulphur-32','Aluminium-27','Zinc-64','Titanium-48','Iron-56','Titanium-48','Silicon-28','Carbon-12','Carbon-12','Nickel-58','Silver-107','Lead-208']
assert.equal(examples.length,atoms.length)
const pick=(theme,material)=>legacySlide({type:6,seed:41,objects:[{material}]},[material?0:-1,1,.53,1,-4,9,0,.5,1,theme])
for(const [theme,finish,index] of [[126,null,0],[82,null,2],[120,null,0],[0,'Gold',5],[0,'Chrome',6],[0,'Crystal',2]]){
 const m=pick(theme,finish)
 assert.equal(materialOf(m),index)
 travelScale(m,99)
 assert.equal(describeDepth(readSlide(link(m))).atom,atoms[index])
}
for(let material=5;material<atoms.length;material++)for(const key of stops.slice(1)){
 const m=slide(2,'&material='+material+'&scale='+key)
 const mounted=specimenInfo(m,1.5)
 const free=scaleInfo({field:mounted.field,site:{material,mode:2,id:'test'}})
 for(const meta of [free,mounted]){
   assert.equal(meta.atom,atoms[material])
   assert.equal(meta.science,true)
   assert.equal(meta.level,key)
   assert.equal(meta.material,compositions[material].name)
   // A finish only suggests chromium, iron and copper. The caption says so.
   const suggested=material>5&&material<9
   assert.equal(/representative.*unknown/i.test(meta.note),suggested)
   if(suggested)assert.match(meta.note,new RegExp(meta.material,'i'))
 }
}
assert.equal(unitLabel(minimumField),'0.5 am')
for(let mode=0;mode<samples.length;mode++){
 const m=slide(mode),first=fieldOf(m),levels=new Set(),start=slideParams(m)
 const width=mode===8?390:1152,height=mode===8?844:732
 if(mode===8)Object.assign(m,{pupal:true,na:.45,offset:-12,incident:[.55,1,2,3]})
 let last=Infinity,site
 for(let i=0;i<130;i++){
   levels.add(phase(m))
   const widthNm=fieldOf(m,width,height)
   assert(widthNm<last && widthNm>=minimumField)
   last=widthNm
   assert(m.z<=edgeOf(m))
   if(mode!==8&&m.z<=edgeOf(m)){
     // The same cell is enlarged. No new slide replaces it at 4x.
     const p=slideParams(m)
     assert.equal(p[4],start[4]);assert.equal(p[3],start[3])
     assert.equal(p[2],Math.fround(start[2]/2**m.z))
   }
   if(m.deep){
     site??=specimenKey(m)
     assert.equal(specimenKey(m),site)
     assert.equal(link(readSlide(link(m))),link(m))
   }
   if(widthNm===minimumField)break
   travelScale(m,.5,0,0,0,0,width,height)
 }
 assert.equal(m.deep.nm,minimumField)
 assert.equal(totalZoom(m),maxDepth(m,width,height))
 assert.deepEqual([...levels],stops)
 const end=link(m)
 for(let i=0;i<32;i++)travelScale(m,4,.29,-.3,0,0,width,height)
 assert.equal(link(m),end)
 travelScale(m,-100,0,0,0,0,width,height)
 assert.equal(m.z,0);assert(!m.deep)
 assert.equal(fieldOf(m),first)
 if(mode!==8)assert.deepEqual(slideParams(m),start)
}
const leaf=slide(6)
travelScale(leaf,edgeOf(leaf),.26,-.13)
const original=link(leaf)
travelScale(leaf,10)
travelScale(leaf,0,0,0,.09,-.03)
const offset=structuredClone(leaf.deep)
travelScale(leaf,6,.23,.11);travelScale(leaf,-6,.23,.11)
assert.deepEqual(leaf.deep,offset)
travelScale(leaf,-10)
assert.equal(link(leaf),original)
for(const invalid of ['&scale=bad','&scale=atom&scale=nano','&scale=atom&depth=22','&material='+atoms.length,'&material=06','&material=6.5','&material=-2','&material=1&material=2','&depth=6000,0,0,0'])assert.equal(slide(0,invalid),null)
for(const invalid of ['24000,0,0,0','24000,2e-10,0,0','24000,2,Infinity,0','24000,2,0,0.241','24000,24000,0,0','0,2,0,0','24000,2,0,0,0']){
 const url=new URL(link(slide(0,'&scale=atom')))
 url.searchParams.set('depth',invalid)
 assert.equal(readSlide(url.href),null)
}
console.log('All nine camera routes are finite, reversible and shareable. Verified optical registration, isotope selection and invalid links.')

for(const file of ['lens.wasm','lens-scalar.wasm']){
 const expose=slideFixture(new WebAssembly.Module(readFileSync('dist/'+file)))
 const render=(snapshot,quality=2,options={})=>({w:104,h:62,snapshot,data:slideParams(snapshot),quality,...options})
 const kinds=new Set()
 for(const [material,mode] of examples.entries()){
   for(const level of stops.slice(1)){
     const m=slide(mode,'&scale='+level+(material>=5?'&material='+material:''))
     assert.equal(phase(m),level)
     assert.equal(m.deep.nm,landmark(m,level))
     assert.equal(describeDepth(m).atom,atoms[material])
     const motion=await expose(render(m,1)),steps=[]
     const settled=await expose(render(m),undefined,null,r=>steps.push(r))
     assert.deepEqual(steps.map(f=>f.spp),[1,2])
     assert.deepEqual(steps[0].pixels,motion.pixels)
     assert.equal(settled.backend,'Material model')
     assert.equal(settled.spp,4)
     assert.deepEqual(settled,await expose(render(readSlide(link(m)),3)))
     const rgb=settled.pixels.filter((v,i)=>i%4!==3)
     assert(Math.max(...rgb)-Math.min(...rgb)>55,material+' '+level+' contrast')
     assert(settled.pixels.every((v,i)=>i%4!==3||v===255))
     if(level==='molecule')kinds.add(Buffer.from(rgb).toString('base64'))
   }
 }
 assert.equal(kinds.size,examples.length)
 // The lamp shapes the drawing of a molecule. An electron beam never sees it.
 for(const view of ['probe','model']){
   const lit=slide(0,'&scale=molecule&view='+view)
   const before=await expose(render(lit))
   lit.angle=17
   const after=await expose(render(lit))
   if(view==='model')assert.notDeepEqual(after,before)
   else assert.deepEqual(after,before)
 }
 // Exercise all four overlap ranges and the probe view, including cancellation.
 for(const width of [15900,9,.5,.003,.000053,minimumField]){
   const m=slide(0,'&scale=nano')
   m.deep={...m.deep,nm:width}
   const task=render(m),reference=await expose(task)
   let valid=true
   const cancelled=await expose(task,()=>valid,null,()=>valid=false)
   assert.deepEqual(cancelled,{cancelled:true})
   assert.deepEqual(await expose(task),reference)
 }
 for(const [scale,view,tags,wrong] of [
   ['limit','probe',['Deep inelastic scattering','The smallest scale measured','Carbon-12','0.5 am'],'Illustrative'],
   ['micro','probe',['Scanning electron microscope, 5 keV, wavelength 17.3 pm','936 electrons per pixel','Cellulose'],'Illustrative'],
   ['quarks','model',['Illustrative model','Quarks and gluons','Carbon-12','0.65 fm'],'scattering']]){
   const m=slide(6,'&scale='+scale+'&view='+view)
   const {digital}=await expose(render(m,3,{detector:{sensor:0,iso:100,wb:5400,raw:1}}))
   assert.equal(digital.type,'image/x-adobe-dng')
   const dng=Buffer.from(await digital.arrayBuffer()).toString('latin1')
   for(const tag of tags)assert(dng.includes(tag),scale+' '+tag)
   assert(!dng.includes(wrong),scale+' '+wrong)
 }
 console.log(file,'verified motion, progressive film, capture, overlap, cancellation, relighting and DNG metadata for the material models.')
 const path=process.argv[2]
 if(path&&file==='lens.wasm'){
   const m=slide(6)
   for(const level of stops.slice(1)){
     const width=landmark(m,level)
     travelScale(m,Math.log2(fieldOf(m)/width))
     assert.equal(phase(m),level)
     const {pixels}=await expose(render(m,3,{w:640,h:380}))
     writeFileSync(path+'/'+level+'.rgba',pixels)
   }
 }
}
