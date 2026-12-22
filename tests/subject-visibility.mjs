import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine} from '../dist/world.js'
import {screens} from './subject-fixture.mjs'
const fail=[]
for(const kernel of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(readFileSync('dist/'+kernel+'.wasm')))
 function exposure(kinds,bounces,power){
   const {params,geometry,dynamic}=screens(kinds,bounces,power)
   e.upload(geometry,dynamic);e.set(params)
   const rgb=e.batch(12,10,0,10,0,12)
   return rgb.reduce((a,v)=>a+v,0)/rgb.length/12
 }
 // Difference cancels the calibrated backdrop. A transparent screen
 // behind the first one must also attenuate the beam. The blockers
 // cover the whole direct cone. Allow < 1% scattered bounce light.
 const signal=(kinds,depth=3)=>exposure(kinds,depth,2)-exposure(kinds,depth,1)
 const clear=signal([]),wing=signal([38]),twice=signal([38,38])
 const blocked=signal([38,32]),reverse=signal([32,38])
 const limited=signal([38,38],1),zero=signal([38],0),leaf=signal([39])
 console.log(kernel,{clear,wing,twice,blocked,reverse,limited,zero,leaf})
 const check=(name,ok)=>{if(!ok)fail.push(kernel+' '+name)}
 check('receiver',clear>.01)
 check('first',wing>.22*clear&&wing<.99*clear)
 check('second',twice>.05*clear&&twice<.99*wing)
 check('blockers',Math.max(blocked,reverse)<.01*clear)
 check('limits',Math.max(limited,zero)<.01*clear)
 check('tissue',leaf>.04*clear&&leaf<.9*clear)
}
assert.deepEqual(fail,[])
