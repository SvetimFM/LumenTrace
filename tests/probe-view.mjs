// One switch for the drawings. The probe is the default everywhere, a link or
// an agent has to ask for the drawing by name, and whatever a program reads
// back says which of the two it is looking at.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {readSlide,slideLink} from '../dist/matter.js'
import {cameraPatch,describeCamera} from '../dist/agent-camera.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {lensAperture} from '../dist/zoom.js'
import {objectiveAt,isModel} from '../dist/probe.js'
import {setField} from '../dist/inspection.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {sceneReadout,drawingOffered,irisLabel} from '../dist/readout.js'
import {recordSensor} from '../dist/exposure.js'
import {placeAt,slideAt} from './probe-fixture.mjs'
const base='https://example.org/',w=96,h=64

// Slides. An unknown view is a broken link, not a silent default.
const plain=base+'?slide=2&seed=8322&scale=atom',m=readSlide(plain)
assert.equal(m.view,undefined);assert(!isModel({specimen:m}))
assert.equal(readSlide(plain+'&view=probe').view,undefined)
const drawn=readSlide(plain+'&view=model')
assert.equal(drawn.view,'model')
for(const bad of ['&view=Model','&view=','&view=x','&view=model&view=probe'])assert.equal(readSlide(plain+bad),null,bad)
assert.equal(new URL(slideLink(drawn,base)).searchParams.get('view'),'model')
assert(!new URL(slideLink(m,base)).searchParams.has('view'))
assert.equal(readSlide(slideLink(drawn,base).toString()).view,'model')

// The same command moves a slide and a tracked place between the two.
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
const at=await placeAt('wing',lens,atlas)
for(const make of [W=>slideAt(1,W,{w,h}).scene,W=>at(W).scene]){
 for(const [W,probe,particle] of [[2e-6,'Scanning electron microscope','electrons'],[2.4e-9,'Scanning transmission electron microscope','electrons'],
   [6.5e-16,'Deep inelastic scattering','events']]){
   const s=make(W),seen=describeCamera(s)
   assert.equal(seen.view,'probe');assert.equal(seen.probe.name,probe)
   assert.equal(seen.probe.particle,particle);assert(seen.probe.smallestDetail>0&&seen.probe.measured.length&&seen.probe.inferred.length)
   const model={...s,...cameraPatch(s,{view:'model'})},told=describeCamera(model)
   assert.equal(told.view,'model');assert.equal(told.probe.radiation,'none')
   assert.equal(told.probe.smallestDetail,undefined,'a drawing has no resolution')
   assert.deepEqual(told.probe.measured,[],'a drawing measures nothing')
   assert(Math.abs(told.field/seen.field-1)<1e-9,'the switch moved the camera')
   const back={...model,...cameraPatch(model,{view:'probe'})}
   assert.deepEqual(describeCamera(back),seen,'there and back again')
   assert.match(sceneReadout(model,{w,h}).line,/No radiation forms this picture/)
   assert(drawingOffered(s,w/h))
 }
 // Light needs no drawing beside it.
 assert(!drawingOffered(make(1e-4),w/h))
}
{
 const {scene}=at(2e-6,{view:'model'})
 assert.equal(restoreLink(structuredClone(scene),new URL(linkTo(scene,base)).hash).inspect.view,'model')
 assert.throws(()=>cameraPatch({...scene,inspect:undefined},{view:'model'}),/before choosing a view/)
}

// Lens DOF looks through the camera's own iris. It caps the detail of the
// picture, the packet of both kernels and the readout alike.
for(const W of [4e-3,1e-3,2e-4]){
 const {scene,city}=at(W),told=()=>sceneReadout(scene,{w:3840,h:2560})
 const airy=()=>sceneFrame(scene,{city,aspect:w/h}).params[1378]*W
 const objective=.61*550e-9/objectiveAt(W).na
 assert(Math.abs(airy()/objective-1)<1e-5);assert.match(told().line,/^Light microscope/)
 scene.inspect.deep=false;setField(scene,W)
 const {distance}=scene.inspect,iris=scene.lens/scene.stop/2000,na=iris/Math.hypot(iris,distance)
 assert(Math.abs(lensAperture(scene)/na-1)<1e-9)
 assert(Math.abs(airy()*na/(.61*550e-9)-1)<1e-5,'the kernels ignore the iris at '+W)
 assert(airy()>2*objective)
 assert.match(told().line,/^Camera lens/);assert(told().rows[0][1].includes('ƒ/'+scene.stop+', NA 0.0'),told().rows[0][1])
 assert(Math.abs(told().finest/airy()-1)<1e-5)
 scene.stop*=2
 assert(Math.abs(airy()*na/(.61*550e-9)/2-1)<.01,'half the iris, twice the blur')
}
// Deep focus has no f-number. The dial, the gallery and the raw file name what
// stands there, and none of them calls a real objective a pinhole.
{
 const {Worker,self}=globalThis
 globalThis.self={}
 await import('../dist/sensor-worker.js')
 globalThis.Worker=class{
   postMessage(data){
     globalThis.self.postMessage=data=>this.onmessage({data})
     globalThis.self.onmessage({data})
   }
   terminate(){}
 }
 const raw=async s=>{
   const {raw}=await recordSensor(new Float32Array(w*h*3).fill(.2),w,h,s,{},new AbortController().signal)
   return Buffer.from(await raw.arrayBuffer()).toString('latin1')
 }
 try{
   for(const [W,iris,lens] of [[.2,'Pinhole','Pinhole inspection'],[4e-3,'Objective','Light microscope'],
     [3e-6,'Objective','Scanning electron microscope'],[1e-12,'Beam','Electron scattering']]){
     const {scene}=at(W);scene.inspect.deep=true
     assert.equal(irisLabel(scene),iris,W)
     const file=await raw(scene)
     assert(file.includes(iris+' inspection'),W+' '+file.match(/\w+ inspection/g))
     assert(file.includes(lens+'\0'),'the lens of the file at '+W)
     assert(iris==='Pinhole'||!file.includes('Pinhole'))
     scene.inspect.deep=false
     assert.equal(irisLabel(scene),'ƒ/'+scene.stop)
   }
   assert.equal(irisLabel(at(4e-3,{view:'model'}).scene),'Pinhole')
 }finally{globalThis.Worker=Worker;globalThis.self=self}
}
console.log('One switch between probe and drawing in links, agents and readouts, and one iris for Lens DOF.')
