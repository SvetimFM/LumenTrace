import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {generate,engine} from '../dist/world.js'
import {readSlide,travelScale} from '../dist/matter.js'
import {gunzipSync} from 'node:zlib'
import {sceneFrame} from '../dist/scene-frame.js'
import {observe} from '../dist/observation.js'

const w=92,h=56,bounces=4
const bytes=gunzipSync(read(new URL('reference/objectives.f32.gz',import.meta.url)))
const baseline=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
assert.equal(baseline.length,9*w*h*3)
const input=mode=>readSlide('https://example.test/?slide='+mode+'&seed=4294967295')
for(const name of ['lens','lens-scalar']){
 const module=new WebAssembly.Module(read('dist/'+name+'.wasm'))
 const lens=engine(module)
 for(let mode=0;mode<9;mode++){
   const m=input(mode)
   const expected=baseline.subarray(mode*w*h*3,(mode+1)*w*h*3)
   const render=(m,w0=w,h0=h)=>{
     const s={...generate(11,8322),time:m.time,style:0,specimen:m}
     const request=observe(s,{aspect:w0/h0,side:w0,bounces})
     const {geometry,dynamic,params}=sceneFrame(request)
     assert.equal(params[1324],11,'slide missing from the shared projection')
     lens.upload(geometry,dynamic);lens.set(params)
     return lens.batch(w0,h0,0,h0,0,2)
   }
   const pixels=render(m)
   assert(pixels.every(Number.isFinite))
   const error=pixels.reduce((sum,v,i)=>sum+Math.abs(v-expected[i]),0)/pixels.length
   assert(error<.00002,'Slide '+mode+' changed '+error)
   console.log(name,mode,'optical MAE',error)
   const deeper=structuredClone(m)
   travelScale(deeper,80,0,0,0,0,w,h)
   const model=render(deeper)
   assert.notDeepEqual(model,pixels)
   assert(model.some(x=>x>.5)&&model.every(Number.isFinite))
   render(input(7),150,95)
   assert.deepEqual(render(m),pixels)
 }
}
