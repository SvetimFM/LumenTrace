// The same sky from both kernels: the WGSL one on the card against the C one that makes
// the photographs. Ten skies over open ground, looked at where something stands in them.
// Run it with a graphics card, DAWN_MODULE and DAWN_BACKEND set; names after it choose some.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gpuPreview} from '../dist/gpu.js'
import {engine} from '../dist/world.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {sunlight} from '../dist/mapdata.js'
import {heavens,known,meteorAt,auroraOf} from '../dist/night.js'
if(!process.env.DAWN_MODULE||process.env.DAWN_BACKEND==='null'){console.log('NOT TESTED: this one needs a graphics card (DAWN_MODULE, DAWN_BACKEND)');process.exit(0)}
const {create,globals}=await import(process.env.DAWN_MODULE)
const w=48,h=32,n=4
Object.assign(globalThis,globals,{isSecureContext:true,innerWidth:w,innerHeight:h,screen:{width:w,height:h},devicePixelRatio:1})
const gpu=globalThis.dawn=create(['backend='+(process.env.DAWN_BACKEND||'vulkan')]),adapter=await gpu.requestAdapter()
assert(adapter,'A WebGPU adapter is required')
const device=await adapter.requestDevice(),errors=[]
Object.defineProperty(navigator,'gpu',{value:{getPreferredCanvasFormat:()=>'rgba8unorm',requestAdapter:async()=>({requestDevice:async()=>device})},configurable:true})
await heavens({stars:read('dist/stars.bin'),moon:read('dist/moon.bin'),milky:read('dist/milkyway.bin')})
globalThis.fetch=async path=>new Response(read('dist/'+path))
const display=device.createTexture({size:[w,h],format:'rgba8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
const atlas=read('dist/type.bin'),camera=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const tracer=await gpuPreview(atlas,{getContext:()=>({configure(){},getCurrentTexture:()=>display})},null,message=>errors.push(message))

attach('open',{lat:48.86,lon:2.35,roads:[],green:[],water:[],buildings:[]})
const base=(date,hour,o={})=>{const s=Object.assign(street('open','open',date,hour,null,false),{rain:0,forecast:0,weather:.05,time:3,lens:24,target:[0,2,0]},o);sunlight(s);return s}
const aim=(s,az,up)=>Object.assign(s,{yaw:az,pitch:-up}),clear={cover:.004,cirrus:0,halo:0}
const skies={
 heaps:()=>aim(base('2026-06-14',13,{clouds:{cover:.45,cirrus:.3}}),2.4,.5),
 beams:()=>{const s=base('2026-06-14',19.6,{clouds:{cover:.6,cirrus:0}});return aim(s,s.az,.35)},
 sunset:()=>{const s=base('2026-06-14',21.3,{clouds:{cover:.35,cirrus:.7}});return aim(s,s.az,.3)},
 blue:()=>{const s=base('2026-06-14',22.5,{clouds:clear});return aim(s,s.az+Math.PI,.3)},
 storm:()=>aim(base('2026-06-14',15,{forecast:5}),1,.6),
 bow:()=>{const s=base('2026-06-14',19.5,{forecast:4,clouds:{bow:1,veil:0,cover:.62}});return aim(s,s.az+Math.PI,.3)},
 halo:()=>{const s=base('2026-06-14',18.4,{clouds:{cover:.02,cirrus:.3,halo:.85}});return aim(s,s.az,s.alt)},
 moon:()=>{const s=base('2026-12-24',23.5,{clouds:{cover:.3,cirrus:.2,halo:0}}),m=known().bodies(s)[1];return aim(s,m.az,m.seen-.1)},
 stars:()=>{const s=base('2026-08-12',23.8,{clouds:clear});let t=0;while(!(meteorAt({...s,time:t},known().showers(s))?.[6]>1e-5))t+=.1;s.time=t;const d=meteorAt(s,known().showers(s)).slice(3,6);return aim(s,Math.atan2(d[0],d[2]),Math.asin(d[1]))},
 aurora:()=>{const s=base('2024-05-10',23.9,{clouds:clear}),q=auroraOf(s);return aim(s,Math.atan2(...q.to),.6)}
}
const wanted=process.argv.slice(2),red=[]
for(const [name,make] of Object.entries(skies)){
 if(wanted.length&&!wanted.includes(name))continue
 const scene=make(),{params,geometry,dynamic}=sceneFrame(scene,{city:buildCity(scene),aspect:w/h})
 camera.upload(geometry,dynamic,atlas);camera.set(params)
 const ref=camera.batch(w,h,0,h,0,n).slice(),tables=camera.prepare(false,w,h,true)
 await tracer.live(geometry,dynamic,tables.params,w,h,scene,-1,false,tables)
 const exposure=await tracer.photo(camera.prepare(false,w,h,true),geometry,dynamic)
 try{
   const pix=await exposure.band(w,h,0,h,n,()=>{},()=>{}),clip=v=>Math.min(1,Math.max(0,v/n))
   let off=0,all=0;for(let i=0;i<pix.length;i++){off+=Math.abs(clip(pix[i])-clip(ref[i]))/pix.length;all+=clip(ref[i])/pix.length}
   console.log(name.padEnd(7),'differ by',off.toFixed(6),'of',all.toFixed(4))
   if(errors.length||!(off<.0005)||!(all>1e-4))red.push(name)
 }finally{exposure.dispose()}
}
assert.deepEqual(errors,[]);assert.deepEqual(red,[],'the kernels do not agree')
process.exit(0)
