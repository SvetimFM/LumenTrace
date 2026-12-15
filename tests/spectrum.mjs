// Real client WASM, no mock geometry. Every four samples complete one
// 12-wavelength cycle regardless of tile and progressive batch boundaries.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine,generate,pack} from '../dist/world.js'

const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const w=80,h=48
const run=(s,spectral)=>{
  const p=pack(s);p[1099]=+spectral;e.set(p)
  const frame=e.batch(w,h,0,h,0,4)
  assert(frame.every(x=>Number.isFinite(x)&&x>=0)&&frame.some(x=>x>.02))
  if(spectral){
    const one=e.batch(w,h,0,h,0,1),three=e.batch(w,h,0,h,1,3)
    assert(frame.every((x,i)=>Math.abs(x-one[i]-three[i])<1e-5*(1+x)))
    assert.deepEqual(frame.slice(w*3*7,w*3*15),e.batch(w,h,7,8,0,4))
  }
  return frame
}
const difference=(a,b)=>a.reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)/a.length/4
const s=generate(5,7107)
const plain=run(s,false),spectrum=run(s,true)
assert(difference(plain,spectrum)>.001)
assert.deepEqual(run(s,false),plain,'A spectral exposure must leave RGB mode unchanged')
const sky={...s,objects:[],pitch:-.72}
const input=run(sky,false),output=run(sky,true)
assert(difference(input,output)<1e-6,'Packet calibration must preserve unobstructed ideal-lens light')
const lens={...sky,optic:1,lens:50,stop:4}
const aberration=difference(run(lens,false),run(lens,true))
assert(aberration>1e-5,'A compound lens must refract the individual wavelengths')
console.log({studio:difference(plain,spectrum),bareEmitter:difference(input,output),compoundLens:aberration})
