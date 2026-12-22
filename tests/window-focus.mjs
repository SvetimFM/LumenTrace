import {readFileSync as read} from 'node:fs'
import {engine,generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {focusSetup,focusFixture,checkFocus,beadLamp,checkBeadLamp,beadLeaf,checkBeadLeaf,layerFixture,checkLayers} from './window-focus-fixture.mjs'

const s={...generate(13,13130),...focusSetup}
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+name+'.wasm')))
 const frame=sceneFrame(s,{aspect:1.5})
 const capture=(setup,...args)=>{
   const {geometry,dynamic,params}=setup({...frame,params:frame.params.slice()},...args)
   lens.upload(geometry,dynamic)
   lens.set(params)
   return lens.batch(48,32,0,32,0,4)
 }
 await checkFocus((...args)=>capture(focusFixture,...args))
 await checkLayers((...args)=>capture(layerFixture,...args))
 await checkBeadLamp((...args)=>capture(beadLamp,...args))
 await checkBeadLeaf((...args)=>capture(beadLeaf,...args))
}
