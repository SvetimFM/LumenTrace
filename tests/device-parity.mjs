import {wingFixture,sampled,wingError} from './wing-silhouette.mjs'
import {diskFixture,diskSetup} from './disk-fixture.mjs'
// Real WebGPU (Dawn with a Vulkan adapter, including SwiftShader) vs
// the shipping WASM film. Run from the checkout with DAWN_MODULE set.
import {checkCapLight} from './window-cap-light.mjs'
import {sunSetup,sunFixture,checkSun} from './sun-fixture.mjs'
import {lampSetup,lampFixture,checkLamp} from './lamp-fixture.mjs'
import {returnFixture,redMean} from './return-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gpuPreview} from '../dist/gpu.js'
import {mountWindow} from '../dist/window-frame.js'
import {frameBasis,setFinish} from '../dist/stage.js'
import {generate,engine,object} from '../dist/world.js'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {district as loadDistrict} from '../dist/district.js'
import {syntheticTile} from '../dist/pin-terrain.js'
import {generateField,fields,frameField} from '../dist/field.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {waterfront} from '../dist/seasons.js'
import {universe,seattle,bindWorld} from '../dist/continuum.js'
import {sunlight} from '../dist/mapdata.js'
import {forestProbe,inspectFrame} from './inspection-fixture.mjs'
import {selection,startDetail,detailZoom,detailLimits} from '../dist/inspection.js'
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
async function compare(name,scene,city,spectral=false,fixture=null,n=4){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))return
 const frame=sceneFrame(scene,{city,aspect:w/h,spectral})
 const {params,geometry,dynamic}=fixture?fixture(frame):frame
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
   return pix
 }finally{exposure.dispose()}
}
// Exercise real pin extraction, including a vector tile without elevations.
// Precipitation and terrain must survive packing together, even behind glass.
async function pinParity(rain){
 if(process.argv.length===2||process.argv.includes('pin-macro')){
   const forest=await forestProbe(),s=forest('Bark')
   const {chosen}=inspectFrame(camera,atlas,s)
   assert.equal(chosen.name,'Bark')
   startDetail(s,chosen)
   detailZoom(s,detailLimits(s).life)
   await compare('pin-macro',s,buildCity(s,detailView(s)))
 }
 const road=await loadDistrict({kind:'map',lat:46.43,lon:-121.8},async()=>({
   roads:[[6,[32,-500,32,500]]],water:[],buildings:[],green:[]
 }))
 for(const [id,code,forecast] of [['road',1,0],['forest',1,2],['arid',2,0],['tundra',3,3],['sea',4,0]]){
   const name='pin-'+id
   const home={lat:43.25,lon:-121.4,biome:id}
   attach(name,id==='road'?road:syntheticTile({home,seed:8322}))
   const s=Object.assign(street(name,id,'2026-06-14',13,0,false),{
     alt:.55,pitch:.35,wind:.55,weather:.19,rain:.13,people:0,traffic:0,wildlife:0,time:2.37,forecast
   })
   // A grazing telephoto view samples past the local water polygon.
   if(id==='sea')Object.assign(s,{pitch:.0011,lens:2400,stop:22,focus:999})
   const city=buildCity(s,detailView(s))
   const check=frame=>{
     assert.equal(frame.params[63],code)
     assert.equal(Math.sign(frame.params[60]),forecast===3?-1:forecast===2?1:0)
     return frame
   }
   const film=await compare(name,s,city,false,check,2)
   if(film&&(id==='road'||id==='sea')){
     const hit=camera.pick(w/2,h/2,w,h)
     assert.equal(hit[5],id==='sea'?4:20)
     if(id==='sea')assert(hit[1]>1200,'the ocean must extend beyond the old floor')
     else assert(hit[3]<0,'a zero-height floor obscures this hollow')
   }
   if(id==='road')await compare('pin-night',{...s,alt:-.35,lens:6,pitch:0,rain:0},city,false,check,2)
   if(id==='forest'){
     const pane=mountWindow({...rain,lens:70,sheet:.35,focus:.32,density:.4},s,city)
     await compare('pin-window',pane,undefined,false,check,2)
   }
 }
}
try{
 for(const [name,type,x,y] of [['relay-glass',0,653,368],['relay-flower',7,653,368],
   ['relay-macro',9,653,368],['relay-silk',10,640,380],['relay-rain',13,653,368]]){
   if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
   const s=generate(type,type===10?14032:48713)
   if(type===13)Object.assign(s,{lightField:1,dabs:[[0,0,2,0]]})
   const {geometry,dynamic,params}=sceneFrame(s,{quick:true})
   camera.upload(geometry,dynamic,atlas)
   camera.set(params)
   assert(startDetail(s,selection(camera.pick(x,y,1280,720),s)))
   detailZoom(s,detailLimits(s).max)
   await compare(name,s)
 }
 await compare('glass',generate(0,8322))
 await compare('cloth',generate(10,4242))
 const rain={...generate(13,13130),lightField:0}
 if(process.argv.length===2||process.argv.slice(2).some(name=>name.startsWith('pin-')))await pinParity(rain)
 await compare('rain',rain)
 await compare('rain-defocus',{...rain,focus:.24,sheet:0,shutter:.5,time:1.1})
 const wine={...rain,time:1.25,fluid:3,shutter:1/30,sheet:.42,lightField:1,polar:60}
 await compare('rain-wine',wine)
 await compare('rain-spectral',{...wine,fluid:2,lightField:2},undefined,true)
 for(const [i,key] of ['city','lake','canyon','harbour'].entries()){
   await compare('rain-'+key,{...rain,lightField:i+3})
 }
 await compare('rain-live-spectral',{...wine,lightField:5},undefined,true)
 if(process.argv.length===2||process.argv.includes('rain-disk')){
   const centre=[]
   for(const [depth,point] of [[4,false],[5,true],[5,false]]){
     const film=await compare('rain-disk',{...rain,...diskSetup},undefined,false,frame=>diskFixture(frame,depth,point))
     let sum=0
     for(let y=h/2-2;y<h/2+2;y++)for(let x=w/2-2;x<w/2+2;x++)sum+=film[3*(y*w+x)]
     centre.push(sum/(16*n))
   }
   console.log('WebGPU short, collimated and finite sun',centre)
   assert(centre[2]>1&&centre[2]>Math.max(centre[0],centre[1])+.6)
 }
 const red=[]
 for(const depth of [3,5]){
   const raw=await compare('rain-return',{...rain,lightField:5,lens:165,sheet:0,density:0,stop:22},undefined,false,frame=>returnFixture(frame,depth))
   if(raw)red.push(redMean(raw))
 }
 if(red.length){
   console.log('WebGPU return fixture mean red, 3 and 5 bounces',red)
   assert(red[1]-red[0]>1)
 }
 if(process.argv.length===2||process.argv.includes('rain-lamp')){
   for(const spectral of [false,true])await checkLamp((...args)=>compare('rain-lamp',{...rain,...lampSetup},undefined,spectral,
     frame=>lampFixture(frame,...args)))
 }
 if(process.argv.length===2||process.argv.includes('rain-sun')){
   for(const spectral of [false,true])await checkSun((...args)=>compare('rain-sun',{...rain,...sunSetup},undefined,spectral,
     frame=>sunFixture(frame,...args)))
 }
 if(process.argv.length===2||process.argv.includes('rain-cap-light')){
   for(const spectral of [false,true])await checkCapLight(spectral,(setup,fixture,count)=>
     compare('rain-cap-light',{...rain,...setup},undefined,spectral,fixture,count))
 }
 // Compare a lamp on opposite sides of a single bead. Verify the
 // inversion on GPU independently of the aggregate CPU image error.
 attach('probe',{lat:47,lon:-122,green:[],buildings:[],roads:[],water:[]})
 const site=Object.assign(street('probe','Emitter'),{target:[2.3,3.5,-8.11],yaw:.8,pitch:-.18,
   alt:-.46,weather:0,people:0,traffic:0,wildlife:0,rain:0,neon:0,time:5.75})
 const [forward,right]=frameBasis(site)
 for(const sign of [-1,1]){
   const lamp=object(...site.target.map((x,i)=>x+2*(forward[i]+sign*.115*right[i])),.07)
   setFinish(lamp,'Light')
   site.objects=[Object.assign(lamp,{gel:1,energy:9})]
   const pane=mountWindow({...rain,lens:165,sheet:0,density:0,stop:22,focus:.209,dabs:[[0,0,3,0]]},site)
   const raw=await compare(sign<0?'rain-left':'rain-right',pane)
   if(!raw)continue
   let moment=0,weight=0
   for(let i=0;i<w*h;i++){
     const x=i%w+.5-w/2,y=Math.floor(i/w)+.5-h/2
     if(Math.hypot(x,y)<7&&raw[3*i]>3*n){moment+=x*raw[3*i];weight+=raw[3*i]}
   }
   assert(weight>0&&sign*moment/weight<-1,'lamp is inverted in the drop')
   console.log('WebGPU lamp centroid',moment/weight)
 }
 for(const spec of fields.filter(x=>['quay','alpine','canyon','estuary'].includes(x.id))){
   if(process.argv.length>2&&!process.argv.slice(2).includes(spec.id))continue
   attach(spec.id,generateField(spec.id,spec.seed))
   const near=frameField(street(spec.id,spec.name,'2026-06-14',spec.hour,null,false),spec.id)
   near.seed=spec.seed
   await compare(spec.id,near,buildCity(near))
 }
 attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
 const region=seattle(universe(8322)),s=bindWorld(street('seattle','Seattle'),region)
 s.seed=region.seed;sunlight(s)
 const district=buildCity(s)
 await compare('district',s,district)
 if(process.argv.length===2||process.argv.includes('wing-distance')){
   for(const speed of [0,4]){
     const film=await compare('wing-distance',s,district,false,frame=>wingFixture(frame,speed))
     const error=wingError(film,n,sampled(speed,n))
     console.log('WebGPU wing coverage MAE at',speed,'m/s against matched double rays',error)
     assert(error<.0005)
   }
 }
 for(const forecast of [2,3,4]){
   await compare('weather',{...s,forecast,weatherStrength:.94,time:19.21,wind:1.2},district)
 }
 Object.assign(s,waterfront(s,'flower'))
 const city=buildCity(s)
 assert(sceneFrame(s,{city}).geometry.detail)
 await compare('planting',s,city)
}finally{display.destroy();device.destroy()}
