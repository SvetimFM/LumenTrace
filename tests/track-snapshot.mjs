// A local exposure keeps its original private assets across a camera
// keyframe. No WebMCP permission is involved in this in-process test.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,engine} from '../dist/world.js'
import {saveFrame,cloth} from '../dist/drape.js'
import {syncWorker} from '../dist/residency.js'
import {imageRef} from '../dist/print-asset.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {captureTrack,frameSampler} from '../dist/track.js'
import {registerEnvironment,worldState,stateAt,observe} from '../dist/observation.js'

const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const film={side:640},view={width:640,height:360},fps=24,frames=24
const signal=AbortSignal.timeout(60000),advances=[],type=312
registerEnvironment({type,initial:seed=>generate(10,seed),geometry:()=>[],
 advance(s,t){advances.push(t)}})
const scene=generate(type,14032)
const print=new Uint8Array([11,17,23,255])
scene.photo='local fixture'
cloth(scene).texture=print
const base=saveFrame(scene)
const room={scene,async pickAt(s,city,{w,h,x,y}){
 const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h})
 lens.upload(geometry,dynamic)
 lens.set(params)
 const hit=lens.pick(x,y,w,h)
 assert.equal(hit[5],38)
 return hit
}}
const plan={fps,duration:1,keyframes:[{at:2/fps,track:{x:300/640,y:220/360}},{at:1,field:.005}]}
const sample=frameSampler({room,base,film,signal,fps,frames,...captureTrack(base,plan,frames,view)})
cloth(scene).texture=undefined
const seen=[]
function record(s){
 seen.push([s.time,advances.length,!!s.inspect,cloth(s).texture])
 advances.length=0
}
record((await sample(0)).scene)
const acquired=(await sample(2)).scene
const id=acquired.inspect.site.id
record(acquired)
for(const i of [6,3,7,6]){
 const frame=await sample(i)
 assert.equal(frame.scene.inspect.site.id,id)
 record(frame.scene)
 for(const part of await frame.exposureAt(.004,4)){
   const {scene}=await part.resolve()
   assert.equal(scene.inspect.site.id,id)
   record(scene)
 }
}
console.log('Clock calls per resolved pose',seen.map(row=>row[1]).join(','),
            'missing private textures',seen.filter(row=>!row[3]).length)
for(const [time,count,tracked,texture] of seen){
 assert.deepEqual(texture,print,'Texture at '+time)
 if(tracked&&time!==acquired.time)assert.equal(count,1,'Redundant solver at '+time)
}

// Neither a write via the source nor a mutable consumer packet may
// change what another visitor sees at the same address and time.
const bytes=print.slice()
cloth(scene).texture=bytes
const world=worldState(scene)
const request=observe(world)
bytes[0]=201
cloth(request.scene()).texture[1]=202
cloth(stateAt(world)).texture[2]=203
sceneFrame(request).geometry.art[3]=204
assert.deepEqual(sceneFrame(request).geometry.art,print)
assert.deepEqual(cloth(stateAt(world)).texture,print)

// Same immutable print, changing geometry. A fresh worker must see it
// exactly once irrespective of the number of poses or sensor samples.
const uploads=[]
const worker={postMessage(m){if(m.art)uploads.push(m.art)}}
const ref=imageRef(sceneFrame(request).geometry)
for(let i=0;i<12;i++){
 const frame=sceneFrame(observe(world,{time:base.time+i/24}))
 assert.equal(imageRef(frame.geometry),ref)
 syncWorker(worker,frame.geometry,frame.dynamic)
}
assert.deepEqual(uploads,[print])
uploads[0].fill(0)
assert.deepEqual(sceneFrame(request).geometry.art,print)
