// One edit history and the same linear film after restoring a cached
// map, reversing time and letting intervening geometry reuse the heap.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {syncWorker} from '../dist/residency.js'
import {experiment,lightTable,registerPlan} from '../dist/light-table.js'
import {edited} from '../dist/world-edits.js'
import {worldState,observe} from '../dist/observation.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'

const module=new WebAssembly.Module(readFileSync('dist/lens.wasm'))
const lens=engine(module),resident=engine(module)
let bytes=0
const worker={postMessage(packet){
  const {actors,detail,vertices}=structuredClone(packet)
  if(detail)resident.instance(detail,vertices)
  if(actors){
    for(const view of Object.values(actors))bytes+=view.byteLength||0
    resident.upload(null,actors)
  }
}}
for(const city of ['paris','seattle'])registerPlan(JSON.parse(readFileSync('dist/cities/'+city+'.json')))
function film(camera,p){
  camera.set(p)
  return camera.batch(128,80,0,80,0,2)
}
for(const motion of ['particles','pulse','scan']){
  const e=experiment()
  if(motion!=='particles')e[motion]=.15
  const s=lightTable(423,e)
  const before=structuredClone(s)
  s.time=3;s.experiment.city='seattle'
  edited(before,s)
  const world=worldState(s)
  let plate,prior,total=0,identity
  for(const time of [0,.03,.15,.54,.03,3.2,.54,0]){
    const {params,dynamic,request}=sceneFrame(observe(world,{time,aspect:1.6}))
    assert.equal(request.scene().experiment.city,time>=3?'seattle':'paris')
    const {path}=request.frame.address
    identity??=path
    assert.deepEqual(path,identity,'a changed projection moved the instrument')
    const {display}=dynamic
    if(plate)assert.deepEqual(plate.display,plate.snapshot)
    if(!time){
      if(plate)assert.deepEqual(display,plate.snapshot)
      else plate={display,snapshot:display.slice()}
    }
    bytes=0
    syncWorker(worker,null,dynamic)
    lens.upload(null,dynamic)
    assert.deepEqual(film(resident,params),film(lens,params),'partial transfer lost an emitter')
    if(prior?.time===.03&&time===.15){
      assert(!Buffer.from(display.buffer).equals(Buffer.from(prior.display.buffer)))
      total=bytes
    }
    if(time===3.2)syncWorker(worker,Object.assign(new Float32Array(8),{detail:Uint32Array.of(12)}),null)
    prior={time,display}
  }
  console.log(motion,'incremental bytes',total)
  if(motion!=='scan')assert(total<350000,'worker copied the entire animated instrument')
}
