import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {generate,engine} from '../dist/world.js'
import {readSlide,travelScale} from '../dist/matter.js'
import {landmark,minimumField} from '../dist/matter-depth.js'
import {gunzipSync} from 'node:zlib'
import {sceneFrame} from '../dist/scene-frame.js'
import {observe} from '../dist/observation.js'

// The drawings of the nine slides are frozen: the reference film is theirs. The
// wing's dates from v30, when its noise began to round like that of every GPU:
// faint straight steps between its hairs are gone (strictMembrane).
// The probe shows the same slides through a real objective. It keeps their
// light and softens what the objective cannot resolve.

const w=92,h=56,bounces=4
const bytes=gunzipSync(read(new URL('reference/objectives.f32.gz',import.meta.url)))
const baseline=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
assert.equal(baseline.length,9*w*h*3)
const input=(mode,view='model')=>Object.assign(readSlide('https://example.test/?slide='+mode+'&seed=4294967295'),{view})
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
const alike=(a,b)=>{
 const ma=mean(a),mb=mean(b);let ab=0,aa=0,bb=0
 a.forEach((v,i)=>{ab+=(v-ma)*(b[i]-mb);aa+=(v-ma)**2;bb+=(b[i]-mb)**2})
 return ab/Math.sqrt(aa*bb)
}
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
   const probe=render(input(mode,'probe')).slice()
   const level=mean(probe)/mean(expected),same=alike(probe,expected)
   console.log(name,mode,'optical MAE',error,'probe level',level.toFixed(4),'likeness',same.toFixed(3))
   assert.notDeepEqual(probe,pixels)
   assert(Math.abs(level-1)<.03&&same>.85,'the objective changed more than the sharpness of slide '+mode)
   // To the end of the zoom, where a drawing has nothing left to add, and
   // back to the smallest thing that was ever drawn.
   const deeper=structuredClone(m)
   travelScale(deeper,80,0,0,0,0,w,h)
   assert.equal(deeper.deep.nm,minimumField)
   delete deeper.view
   const limit=render(deeper).slice()
   assert(limit.every(Number.isFinite)&&limit.some(x=>x>.3),'the last picture of the probe is empty')
   deeper.view='model'
   travelScale(deeper,-Math.log2(landmark(m,'quarks')/minimumField),0,0,0,0,w,h)
   const model=render(deeper)
   assert.notDeepEqual(model,pixels)
   assert(model.some(x=>x>.5)&&model.every(Number.isFinite))
   render(input(7),150,95)
   assert.deepEqual(render(m),pixels)
 }
}
