import {readFileSync as read} from 'node:fs'
import {engine,generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {lampSetup,plantShadow,lampContributions,checkPlantShadow} from './plant-shadow-fixture.mjs'

const s={...generate(13,13130),...lampSetup}
const measurements=[]
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+name+'.wasm')))
 const source=sceneFrame(s,{aspect:1.5})
 const values=await lampContributions((kind,budget,power)=>{
   const {geometry,dynamic,params}=plantShadow({...source,params:source.params.slice()},kind,budget,power)
   lens.upload(geometry,dynamic);lens.set(params)
   return lens.batch(48,32,0,32,0,4)
 })
 console.log(name,values)
 measurements.push(values)
}
measurements.forEach(checkPlantShadow)
