import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {describeStage,editStage,stageSchema} from '../dist/agent-stage.js'
import {generate,engine,pack} from '../dist/world.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {propFloor} from '../dist/stage.js'

const viewport={width:960,height:540}
const edit=(s,p)=>editStage(s,p,viewport)
const describe=s=>describeStage(s,viewport)
const base='https://svetimfm.github.io/LumenTrace/'
const restore=(s,source)=>restoreLink(source,new URL(linkTo(s,base,{includeText:true})).hash)
assert.equal(stageSchema.additionalProperties,false)

// An actual lamp affects both the CPU exposure and the editable link.
attach('tokyo',JSON.parse(readFileSync('dist/locations/tokyo.json')))
const city=street('tokyo','Shibuya','2026-06-14',20.5)
const lit=edit(city,{action:'add',material:'Light',gel:'Rose',depth:3,power:6,radius:.3})
assert.equal(city.objects.length,0)
assert.equal(describe(lit).objects[0].depth,3)
const off=edit(lit,{action:'update',id:0,power:0})
assert.equal(lit.objects[0].energy,6)
const geo=buildCity(lit),lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
lens.upload(geo.static,moving(lit,geo),readFileSync('dist/type.bin'))
const render=s=>{lens.set(pack(s));return lens.batch(96,54,0,54,0,2).slice()}
const a=render(lit),b=render(off)
assert(a.every(Number.isFinite)&&a.some((v,i)=>v>b[i]+.1))
assert.equal(restore(lit,city).objects[0].energy,6)
assert.deepEqual(edit(lit,{action:'remove',id:0}).objects,[])

const lettering=edit(city,{action:'add',text:'Частный',gel:'Cyan',screenX:.3,screenY:.4,depth:5})
const desc=describe(lettering)
assert.equal(desc.objects[0].shape,'Text')
assert.equal(desc.objects[0].screenX,.3)
assert.equal(desc.objects[0].screenY,.4)
assert(!JSON.stringify(desc).includes('ЧАСТНЫЙ'))
assert.equal(restore(lettering,city).objects[0].text,'ЧАСТНЫЙ')
const tower=edit(lettering,{action:'update',id:0,shape:'Tower',modules:6,rise:140,planSeed:702,
  x:4,y:-100,z:8,radius:1.8,material:'Gold',glow:2,angle:33})
assert.equal(restore(tower,city).objects[0].modules,6)
assert.equal(tower.objects[0].y,propFloor(tower,tower.objects[0]))
assert.equal(describe(tower).objects[0].glow,2)
assert.throws(()=>edit(lit,{action:'update',id:0,screenX:.5,y:2}),/either/)
assert.throws(()=>edit(city,{action:'remove',id:0}),/Unknown/)
assert.throws(()=>edit(lit,{action:'update',id:0,roughness:.2}),/power and gel/)
let full=lit
while(full.objects.length<24)full=edit(full,{action:'add'})
assert.equal(restore(full,city).objects.length,24)
assert.throws(()=>edit(full,{action:'add'}),/full/)

for(let i=0;i<=5;i++){
 const scene=generate(i)
 const glass=edit(scene,{action:'add',shape:'Prism',material:'Amber',ior:1.7,roughness:.2,
   screenX:.32,screenY:.49,depth:1.95})
 const p=describe(glass).objects.at(-1)
 assert.equal(p.screenX,.32)
 assert.equal(p.screenY,.49)
 assert.equal(restore(glass,scene).objects.at(-1).ior,1.7)
 const push=edit(glass,{action:'update',id:p.id,depth:2.3})
 assert.equal(describe(push).objects.at(-1).screenX,.32)
 assert.deepEqual(edit(glass,{action:'remove',id:p.id}).objects,scene.objects)
 assert.throws(()=>edit(scene,{action:'add',material:'Light'}),/material/)
 assert.throws(()=>edit(scene,{action:'add',radius:1}),/radius/)
 assert.throws(()=>edit({...scene,objects:[scene.objects[0]]},{action:'remove',id:0}),/at least/)
}
for(const i of [7,8,9,10]){
 const scene=generate(i),before=structuredClone(scene)
 const next=edit(scene,{action:'lamp',id:0,direction:-30,elevation:27,diameter:31,range:1.2,power:2.3,gel:'Ice'})
 assert.equal(next.rig,-1)
 assert.deepEqual(scene,before)
 assert.deepEqual(describe(restore(next,scene)).lamps[0],describe(next).lamps[0])
 assert.notDeepEqual(pack(next),pack(scene))
 assert.throws(()=>edit(scene,{action:'lamp',id:1,power:6}),/between/)
 assert.throws(()=>edit(scene,{action:'add'}),/district/)
}
assert.deepEqual(describe(generate(13)).actions,[])
console.log('Stage projection, solid geometry, emission, lamp rigs, bounds, privacy and round trips passed.')
