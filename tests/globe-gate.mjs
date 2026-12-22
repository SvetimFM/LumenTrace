import {earthMasks} from '../dist/earth-masks.js'
// Quality controls used to occupy the slot deciding which camera to use.
// Vary only the metering region. A static exposure must agree to the bit.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {universe,pier} from '../dist/continuum.js'
import {geographic} from '../dist/geographic.js'
import {orbitView,clouds,sunlightVector} from '../dist/earth-render.js'
import {orbitProgress} from '../dist/earth-flight.js'

const atlas=earthMasks()
const w=128,h=72
const source={...universe(8322),...pier}
const planet=geographic(source,{})
const failures=[]
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
 for(const height of [13500000,750000,19000]){
   const view=orbitView({...source,progress:orbitProgress(height)},w,h)
   const {scene,projection}=planet.resolve({assets:{atlas},key:34,view,chartState:0,sun:sunlightVector(source),clouds:clouds(source)})
   const {geometry,params}=sceneFrame(scene,{aspect:w/h,projection})
   assert(params.every(Number.isFinite),'non-finite camera or weather parameter')
   lens.upload(geometry)
   function trace(x,y){
     params.set([.01,x,y,.17],1330)
     lens.set(params)
     const [u,v]=view.camera
     const hit=lens.pick(u,h-v,w,h)
     assert(Math.abs(hit[1]/height-1)<2e-5)
     return lens.batch(w,h,0,h,0,2).slice()
   }
   const a=trace(0,0),b=trace(.34,.72)
   const error=a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
   if(error)failures.push({name,height,error})
 }
}
assert.deepEqual(failures,[])
console.log('Metering regions preserve the chief ray and every linear sample.')
