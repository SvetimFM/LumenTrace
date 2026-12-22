// Identical camera and sampling budget must still invalidate temporal
// reuse when the *offscreen parent* or the identity of a source changes.
import assert from 'node:assert/strict'
import {waterfrontView} from './seattle.mjs'
import {plantLamp} from './waterfront-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {History} from '../dist/temporal.js'

const device={},view=waterfrontView()
const {scene}=plantLamp(view,3)
const ground=scene.surround.ground
const history=new History(),options={quick:true,aspect:1.5,side:960}
let time=0,prior
function frame(s){
 const {request,params}=sceneFrame(s,options)
 const reuse=history.write(params,request.scene(),960,640,device,time+=16)
 return {revision:request.frame.revision,reuse}
}
const lamp=ground.objects[0]
lamp.entity=100
prior=frame(scene)
assert(!prior.reuse)
const issues=[]
for(const [name,change] of [
 ['same material, new instance',()=>lamp.entity++],
 ['parent emitter translation',()=>lamp.x+=.37],
 ['parent lamp power',()=>lamp.energy*=2],
 ['parent finish',()=>lamp.material='Gold'],
 ['parent illumination',()=>ground.power+=1],
 ['key gel',()=>scene.lights[0].gel=(scene.lights[0].gel+1)%7],
 ['season',()=>scene.date='2026-12-21']
]){
 const warm=frame(structuredClone(scene))
 assert(warm.reuse&&warm.revision===prior.revision)
 change()
 const next=frame(scene)
 if(next.reuse)issues.push(name+' reused old radiance')
 if(next.revision===prior.revision)issues.push(name+' had identical revision')
 prior=next
}
assert.deepEqual(issues,[])
scene.yaw+=.001
assert.deepEqual(frame(scene),{revision:prior.revision,reuse:true})
const print=sceneFrame(scene,{side:3840,samples:64})
assert.equal(print.request.frame.revision,prior.revision)
console.log('Nested material, identity and light edits invalidate motion history and the world revision')
