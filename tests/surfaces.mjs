import {legacySlide} from './slide-fixture.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {slideFixture} from './slide-fixture.mjs'
import {move,layers,slideParams} from '../dist/matter.js'
import {fitted,lotSeed} from '../dist/architecture.js'
import {kitHTML,opticalReadout} from '../dist/kit.js'
import {generate,pack,engine} from '../dist/world.js'
import {fieldDestination,takeMesh} from '../dist/stream.js'
import {detailView,buildCity,moving} from '../dist/streets.js'
import {generateField} from '../dist/field.js'
import {cityLimit,sceneWords} from '../dist/budget.js'
const module=new WebAssembly.Module(readFileSync('dist/lens.wasm'))
const expose=slideFixture(module)
const m=legacySlide({type:7,seed:892},[-4,1,.3,.65,-.08,3,0,.5,0])
for(let mode=0;mode<4;mode++){
 m.mode=mode
 const {pixels}=await expose({w:256,h:160,snapshot:m,data:slideParams(m),quality:1})
 const rgb=pixels.filter((v,i)=>i%4!==3)
 assert(rgb.some(v=>v>.68*255)&&rgb.some(v=>v<.28*255))
 if(process.env.PROOF)writeFileSync('/tmp/micro'+mode+'.rgb',rgb)
}
for(let i=0;i<4096;i++)move(m,1,.27,-.18)
assert.equal(m.z,4096);const prev=layers(m)
move(m,0,0,0,.015,.03)
assert.notDeepEqual(layers(m),prev)
move(m,0,0,0,-.015,-.03)
assert.deepEqual(layers(m),prev)
for(let i=0;i<4096;i++)move(m,-1,.27,-.18)
assert.equal(m.x,0n);assert.equal(m.y,0n)
assert(fitted([0,0,50,0,50,40,0,40],25,20).w>18)
assert.equal(fitted([0,0,50,0,50,40,30,40,30,8,20,8,20,40,0,40],25,20),undefined)
const s=generate(0)
assert.equal(opticalReadout({...s,sensor:0,lens:58}).equivalent,58)
assert(kitHTML(s,[]).includes('Helios-44M'))
assert.notEqual(lotSeed(1,2,3),lotSeed(1,3,2))
const e=engine(module)
for(const field of ['estuary','orbit']){
 const s=await fieldDestination(field),c=takeMesh(s)
 const g=generateField(field,s.seed,192,0)
 assert(g.buildings.some(([,p])=>p[0]<0))
 const aerial={...s,target:[0,190,0]}
 const top=buildCity(aerial,detailView(aerial))
 assert(top.view.key!==c.view.key&&top.stats.roofs>0)
 assert(top.static.length<sceneWords(cityLimit))
 if(field==='estuary')assert(top.stats.bridges>0)
 e.upload(c.static,moving(s,c),readFileSync('dist/type.bin'));e.set(pack(s))
 const hit=e.pick(64,70,128,80)
 assert(hit.length===12&&hit.every(Number.isFinite))
 assert.deepEqual([...hit.slice(10)],[0,0],'Only a wing supplies surface coordinates')
 assert(e.batch(128,80,0,80,0,1).every(Number.isFinite))
}
console.log('Surface picking, 4096 octaves, four relief modes, sensor kit, orbital and bridge scenes passed.')
