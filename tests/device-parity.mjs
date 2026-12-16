// Real WebGPU (Dawn with a Vulkan adapter, including SwiftShader) vs
// the shipping WASM film. Run from the checkout with DAWN_MODULE set.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gpuPreview} from '../dist/gpu.js'
import {generate,engine} from '../dist/world.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {waterfront} from '../dist/seasons.js'
import {universe,seattle,bindWorld} from '../dist/continuum.js'
import {sunlight} from '../dist/mapdata.js'
const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
const w=48,h=32,n=4
Object.assign(globalThis,globals,{isSecureContext:true,innerWidth:w,innerHeight:h,screen:{width:w,height:h},devicePixelRatio:1})
const gpu=create(['backend='+ (process.env.DAWN_BACKEND||'vulkan')])
const adapter=await gpu.requestAdapter()
assert(adapter,'A WebGPU adapter is required')
const device=await adapter.requestDevice()
const api={getPreferredCanvasFormat:()=>'rgba8unorm',requestAdapter:async()=>({requestDevice:async()=>device})}
Object.defineProperty(navigator,'gpu',{value:api,configurable:true})
globalThis.fetch=async path=>new Response(read('dist/'+path))
const display=device.createTexture({size:[w,h],format:api.getPreferredCanvasFormat(),usage:GPUTextureUsage.RENDER_ATTACHMENT})
const canvas={getContext:()=>({configure(){},getCurrentTexture:()=>display})}
const atlas=read('dist/type.bin'),errors=[]
const camera=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const tracer=await gpuPreview(atlas,canvas,null,message=>errors.push(message))
async function compare(name,scene,city,spectral=false){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))return
 const {params,geometry,dynamic}=sceneFrame(scene,{city,aspect:w/h,spectral})
 camera.upload(geometry,dynamic,atlas)
 camera.set(params)
 const ref=camera.batch(w,h,0,h,0,n)
 const tables=camera.prepare()
 await tracer.live(geometry,dynamic,tables.params.slice(),w,h,scene,-1,false,geometry?null:tables)
 const exposure=await tracer.photo(camera.prepare(),geometry,dynamic)
 try{
   let count=0
   const pix=await exposure.band(w,h,0,h,n,k=>count+=k,()=>{})
   assert.equal(count,w*h*n)
   assert.equal(ref.length,pix.length)
   const clip=v=>Math.min(1,Math.max(0,v/n))
   const error=pix.reduce((a,v,i)=>a+Math.abs(clip(v)-clip(ref[i])),0)/pix.length
   assert(pix.some(v=>v>0))
   console.log(name,'clipped linear MAE',error)
   assert(error<.015)
   assert.deepEqual(errors,[])
 }finally{exposure.dispose()}
}
try{
 await compare('glass',generate(0,8322))
 await compare('cloth',generate(10,4242))
 const rain=generate(13,13130)
 await compare('rain',rain)
 await compare('rain-defocus',{...rain,focus:.24,sheet:0,shutter:.5,time:1.1})
 const wine={...rain,time:1.25,fluid:3,shutter:1/30,sheet:.42,lightField:1,polar:60}
 await compare('rain-wine',wine)
 await compare('rain-spectral',{...wine,fluid:2,lightField:2},undefined,true)
 attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
 const region=seattle(universe(8322)),s=bindWorld(street('seattle','Seattle'),region)
 s.seed=region.seed;sunlight(s)
 await compare('district',s,buildCity(s))
 Object.assign(s,waterfront(s,'flower'))
 const city=buildCity(s)
 assert(sceneFrame(s,{city}).geometry.detail)
 await compare('planting',s,city)
}finally{display.destroy();device.destroy()}
