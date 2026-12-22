// Emission and visibility belong to the receiver. Holding a fixed
// looking direction or walking a longer baseline cannot change the result.
// Use a level matte floor and an emitter outside the camera aperture.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {practicalSetup,row,light} from './practical-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
const {scene,city,on,dummy}=practicalSetup()
const blocks=read('dist/type.bin')
const errors=[]
for(const kernel of ['lens','lens-scalar']){
 const camera=engine(new WebAssembly.Module(read('dist/'+kernel+'.wasm')))
 function capture(s,lamps){
   const {params,geometry,dynamic}=sceneFrame(s,{city:{...city,lamps},aspect:1.5,bounces:0})
   camera.upload(geometry,dynamic,blocks)
   camera.set(params)
   const f=camera.batch(48,32,0,32,0,8)
   return f.reduce((a,b)=>a+b,0)/f.length/8
 }
 const dark=capture(scene,[])
 const single=capture({...scene,objects:[on]},[])-dark
 const last=capture({...scene,objects:[...dummy,on]},[])-dark
 const first=capture({...scene,objects:[on,...dummy]},[])-dark
 const base=capture(scene,[light])-dark
 const full=capture(scene,[...row,light])-capture(scene,row)
 // Move only the entrance pupil. Keep the same metre footprint on the floor.
 const high={...scene,target:[0,56,0],focus:56,lens:100*56/1.8}
 const fromAbove=capture(high,[light])-capture(high,[])
 console.log(kernel,{single,last,first,base,full,fromAbove})
 if(single<=.001||Math.max(Math.abs(last/single-1),Math.abs(first/single-1))>.002)errors.push('editable lights dropped')
 if(base<=.001||Math.abs(full/base-1)>.002||Math.abs(fromAbove/base-1)>.12)errors.push('lighting is camera dependent')
}
assert.deepEqual(errors,[])
