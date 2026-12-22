import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {reflectedView,rockView} from './practical-fixture.mjs'

const atlas=read('dist/type.bin')
const errors=[]
for(const kernel of ['lens','lens-scalar']){
 const camera=engine(new WebAssembly.Module(read('dist/'+kernel+'.wasm')))
 function measure(blocked,bounces,view=reflectedView){
   const values=[0,4].map(power=>{
     const {scene,city}=view(blocked,power)
     const {geometry,dynamic,params}=sceneFrame(scene,{city,bounces})
     camera.upload(geometry,dynamic,atlas);camera.set(params)
     const film=camera.batch(48,32,0,32,0,8)
     return film.reduce((sum,x)=>sum+x,0)/film.length/8
   })
   return values[1]-values[0]
 }
 // Isolate light reflected once by subtracting the primary contribution.
 const primary=measure(false,0),bounce=measure(false,1)-primary
 const blocked=measure(true,1)-measure(true,0)
 const cliff=measure(false,1,rockView),shade=measure(true,1,rockView)
 console.log(kernel,{primary,bounce,blocked,cliff,shade})
 if(!(cliff>.001&&Math.abs(shade)<1.e-6))errors.push(kernel+' rock')
 if(!(primary>.001&&bounce>.001&&Math.abs(blocked)<1.e-6))errors.push(kernel)
}
assert.deepEqual(errors,[])
