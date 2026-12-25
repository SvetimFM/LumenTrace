import {meadowCases,meadowSetup} from './meadow-fixture.mjs'
import {waterCases,waterSetup} from './water-fixture.mjs'
import {membrane} from './wing-motion-fixture.mjs'
import {movingShadow} from './motion-shadow-fixture.mjs'
import {focusSetup,focusFixture,checkFocus,beadLamp,checkBeadLamp,beadLeaf,checkBeadLeaf,layerFixture,checkLayers} from './window-focus-fixture.mjs'
import {specimenScene} from '../dist/specimen.js'
import {coverage} from '../dist/coverage.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {waterfrontView} from './seattle.mjs'
import {chartCanvas} from './node-room.mjs'
import {mountSurvey,mountCountry,openCountry,globe} from './survey-fixture.mjs'
import {installGround} from '../dist/surroundings.js'
import {readSlide} from '../dist/matter.js'
import {wingFixture,sampled,wingError} from './wing-silhouette.mjs'
import {diskFixture,diskSetup} from './disk-fixture.mjs'
import {roomsOf,cityAround} from './rooms-fixture.mjs'
import {outOf} from '../dist/premises.js'
import {setVehicle,templateOf,vehicleId} from '../dist/vehicles.js'
import {withBeams} from '../dist/beams.js'
import {substanceId} from '../dist/substance.js'
import {herd} from './skin-fixture.mjs'
import {bodies,dressed,houses,solid,yard,yardFrame,shelf,shapes,placed,thingsFrame,byDay,byNight} from './finish-fixture.mjs'
// Real WebGPU (Dawn with a Vulkan adapter, including SwiftShader) vs
// the shipping WASM film. Run from the checkout with DAWN_MODULE set.
import {checkCapLight} from './window-cap-light.mjs'
import {sunSetup,sunFixture,checkSun} from './sun-fixture.mjs'
import {plantShadow,lampContributions,checkPlantShadow} from './plant-shadow-fixture.mjs'
import {lampSetup,lampFixture,checkLamp} from './lamp-fixture.mjs'
import {returnFixture,redMean} from './return-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gpuPreview} from '../dist/gpu.js'
import {mountWindow} from '../dist/window-frame.js'
import {frameBasis,setFinish} from '../dist/stage.js'
import {generate,engine,object,pack,develop,glass} from '../dist/world.js'
import {attach,places,street,buildCity,detailView,tree} from '../dist/streets.js'
import {district as loadDistrict} from '../dist/district.js'
import {syntheticTile} from '../dist/pin-terrain.js'
import {generateField,fields,frameField} from '../dist/field.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {waterfront} from '../dist/seasons.js'
import {universe,seattle,bindWorld} from '../dist/continuum.js'
import {sunlight} from '../dist/mapdata.js'
import {forestProbe,inspectFrame} from './inspection-fixture.mjs'
import {slideAt,placeAt} from './probe-fixture.mjs'
import {compositions} from '../dist/composition.js'
import {startDetail,detailZoom,detailLimits} from '../dist/inspection.js'
const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
const w=48,h=32,n=4
Object.assign(globalThis,globals,{isSecureContext:true,innerWidth:w,innerHeight:h,screen:{width:w,height:h},devicePixelRatio:1})
// Held, or a large scene has it collected while its events are still pumped.
const gpu=globalThis.dawn=create(['backend='+ (process.env.DAWN_BACKEND||'vulkan')])
const adapter=await gpu.requestAdapter()
assert(adapter,'A WebGPU adapter is required')
const device=await adapter.requestDevice()
const api={getPreferredCanvasFormat:()=>'rgba8unorm',requestAdapter:async()=>({requestDevice:async()=>device})}
Object.defineProperty(navigator,'gpu',{value:api,configurable:true})
globalThis.fetch=async path=>new Response(read('dist/'+path))
const display=device.createTexture({size:[w,h],format:api.getPreferredCanvasFormat(),usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
const canvas={getContext:()=>({configure(){},getCurrentTexture:()=>display})}
const atlas=read('dist/type.bin'),errors=[]
const camera=engine(new WebAssembly.Module(read('dist/lens.wasm')))
// The film that the last frame was traced into. Its group is made once and kept.
let film
const bind=device.createBindGroup
device.createBindGroup=function(desc){
 const active=desc.entries.find(e=>e.binding===3)?.resource.buffer
 if(active&&desc.entries.some(e=>e.binding===5)&&active.usage&GPUBufferUsage.COPY_SRC)film=active
 return bind.call(this,desc)
}
const tracer=await gpuPreview(atlas,canvas,null,message=>errors.push(message))
let mae
// The screen itself: one scan as the GPU shows it against the film that the
// CPU develops. Both count the same particles, so the grain agrees as well.
async function displayed(name,scene,city){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))return
 const {params,geometry,dynamic}=sceneFrame(scene,{city,aspect:w/h})
 camera.upload(geometry,dynamic,atlas);camera.set(params)
 const image=new Uint8ClampedArray(4*w*h)
 develop(image,camera.batch(w,h,0,h,0,1).slice(),w,h,1,scene)
 const tables=camera.prepare(false,w,h,true)
 await tracer.live(geometry,dynamic,tables.params,w,h,scene,0,false,tables)
 const buffer=device.createBuffer({size:256*h,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
 const cmd=device.createCommandEncoder()
 cmd.copyTextureToBuffer({texture:display},{buffer,bytesPerRow:256},[w,h])
 device.queue.submit([cmd.finish()])
 await buffer.mapAsync(GPUMapMode.READ)
 const seen=new Uint8Array(buffer.getMappedRange()),off=[]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++)off.push(Math.abs(seen[256*y+4*x+c]-image[4*(y*w+x)+c]))
 buffer.destroy()
 const mean=off.reduce((a,b)=>a+b)/off.length,far=off.filter(d=>d>2).length/off.length
 console.log(name,'on the screen: mean',mean.toFixed(3),'of 255, beyond 2 levels',(100*far).toFixed(2)+' %')
 assert(errors.length===0,errors.join())
 assert(mean<.6&&far<.006,name+' looks different on the screen')
}
// An Auto still stops a pixel once its film is quiet. Light and electrons
// count as one sample there: measured apart, a mixed picture never rests.
async function settles(name,scene,samples=48){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))return
 const {params,geometry,dynamic}=sceneFrame(scene,{aspect:w/h,samples})
 camera.upload(geometry,dynamic,atlas);camera.set(params)
 const tables=camera.prepare(false,w,h,true)
 tables.params.set([.05,.5,.5,0],1330);tables.params[1082]=1
 let meter
 for(let i=0;i<samples;i++)meter=await tracer.live(geometry,dynamic,tables.params,w,h,scene,i,i===samples-1,tables)
 assert(errors.length===0,errors.join())
 console.log(name,'quiet after',samples,'samples:',(100*meter.quiet).toFixed(1)+' %')
 assert(meter.quiet>.9,name+' does not come to rest')
}
async function compare(name,scene,city,spectral=false,fixture=null,n=4,limit=.015){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))return
 const frame=sceneFrame(scene,{city,aspect:w/h,spectral})
 const {params,geometry,dynamic}=fixture?fixture(frame):frame
 camera.upload(geometry,dynamic,atlas)
 camera.set(params)
 const ref=camera.batch(w,h,0,h,0,n)
 const tables=camera.prepare(false,w,h,true)
 if(scene.type===4)assert(tables.gpuLight&&!tables.flux)
 await tracer.live(geometry,dynamic,tables.params,w,h,scene,-1,false,tables)
 const exposure=await tracer.photo(camera.prepare(false,w,h,true),geometry,dynamic)
 try{
   let count=0
   const pix=await exposure.band(w,h,0,h,n,k=>count+=k,()=>{})
   assert.equal(count,w*h*n)
   assert.equal(ref.length,pix.length)
   const clip=v=>Math.min(1,Math.max(0,v/n))
   const error=mae=pix.reduce((a,v,i)=>a+Math.abs(clip(v)-clip(ref[i])),0)/pix.length
   assert(pix.some(v=>v>0))
   if(name==='window-focus'){
     const relative=pix.reduce((s,x,i)=>s+Math.abs(x-ref[i]),0)/ref.reduce((s,x)=>s+Math.abs(x),0)
     console.log(name,'unclipped linear relative error',relative)
     assert(relative<.002)
   }
   if(name==='wing-distance'){
     const speed=dynamic[dynamic[1]+12]
     const control=wingError(ref,n,sampled(speed,n))
     console.log('WASM wing coverage MAE against matched double rays',control)
     assert(control<.0005)
   }
   console.log(name,'clipped linear MAE',error)
   assert(error<limit,name+' differs by '+error)
   assert.deepEqual(errors,[])
   return pix
 }finally{exposure.dispose()}
}
// The picture in motion, from the same film that the display reads: one look at the
// middle of each pixel. From the air it holds no chance (tests/moving-globe.mjs).
async function moves(name,scene,city,fixture=null,limit=.004){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))return
 const frame=sceneFrame(scene,{city,aspect:w/h}),{params,geometry,dynamic}=fixture?fixture(frame):frame
 camera.upload(geometry,dynamic,atlas);camera.set(params);camera.render(w,h,0,h,0,0)
 const ref=camera.pixels.slice(0,3*w*h),tables=camera.prepare(false,w,h)
 tables.params.set([1,0,0,w,h,0,0],1033)
 await tracer.live(geometry,dynamic,tables.params,w,h,scene,-1,false,tables)
 const buffer=device.createBuffer({size:16*w*h,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
 try{
   const cmd=device.createCommandEncoder()
   cmd.copyBufferToBuffer(film,0,buffer,0,16*w*h);device.queue.submit([cmd.finish()])
   await buffer.mapAsync(GPUMapMode.READ)
   const seen=new Float32Array(buffer.getMappedRange()),clip=v=>Math.min(1,Math.max(0,v))
   let error=0,light=0
   for(let i=0;i<w*h;i++)for(let c=0;c<3;c++){error+=Math.abs(clip(seen[4*i+c])-clip(ref[3*i+c]))/(3*w*h);light+=clip(ref[3*i+c])/(3*w*h)}
   console.log(name,'in motion, clipped linear MAE',error,'of',light)
   assert(light>1e-5,name+' is dark');assert(error<limit,name+' differs in motion by '+error);assert.deepEqual(errors,[])
 }finally{buffer.destroy()}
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
 for(const id of meadowCases){
   const name='meadow-'+id
   if(process.argv.length!==2&&!process.argv.includes(name))continue
   const {scene,city}=meadowSetup(JSON.parse(read('dist/locations/seattle.json')),id)
   await compare(name,scene,city)
 }
 for(const id of waterCases){
   const name='water-'+id
   if(process.argv.length!==2&&!process.argv.includes(name))continue
   const {scene,city}=waterSetup(id)
   await compare(name,scene,city)
 }
 if(process.argv.length===2||process.argv.includes('motion-shadow')){
   const readback=device.createBuffer({size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
   try{
     await movingShadow(async(s,p,source,dynamic,width,height)=>{
       camera.upload(source,dynamic,atlas)
       camera.set(p)
       const tables=camera.prepare(false,width,height)
       await tracer.live(source,dynamic,tables.params,width,height,s,-1,false,tables)
       const cmd=device.createCommandEncoder()
       cmd.copyBufferToBuffer(film,16*((width*height)>>1),readback,0,16)
       device.queue.submit([cmd.finish()])
       await readback.mapAsync(GPUMapMode.READ)
       const green=new Float32Array(readback.getMappedRange())[1]
       readback.unmap()
       return green
     })
   }finally{readback.destroy()}
 }

 // Read back the same motion film used by the display. Test the
 // response to a source behind a membrane against a converged negative.
 if(process.argv.length===2||process.argv.includes('wing-motion')){
   attach('probe',{lat:47.6,lon:-122.34,buildings:[],roads:[]})
   const scene=street('probe','Wing','2026-06-14',13,0,false)
   const bytes=w*h*16
   const buffer=device.createBuffer({size:bytes,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
   try{
     async function draw(theme,limit){
       const {geometry,dynamic,params}=membrane({params:pack(scene)},theme,limit)
       camera.upload(geometry,dynamic,atlas)
       camera.set(params)
       const ref=camera.batch(w,h,0,h,0,128)
       const tables=camera.prepare(false,w,h)
       tables.params.set([1,0,0,w,h,0,0],1033)
       await tracer.live(geometry,dynamic,tables.params,w,h,scene,-1,false,tables)
       const cmd=device.createCommandEncoder()
       cmd.copyBufferToBuffer(film,0,buffer,0,bytes)
       device.queue.submit([cmd.finish()])
       await buffer.mapAsync(GPUMapMode.READ)
       const preview=new Float32Array(buffer.getMappedRange()).slice()
       buffer.unmap()
       for(let p=3;p<preview.length;p+=4)assert(limit?preview[p]<0:preview[p]===1)
       return {ref,preview}
     }
     for(const limit of [0,1]){
       const a=await draw(1,limit),b=await draw(2,limit)
       const count=w*h
       const stats=[]
       for(let c=0;c<3;c++){
         let sum=0,target=0,sq=0
         for(let i=0;i<count;i++){
           const motion=a.preview[4*i+c]-b.preview[4*i+c]
           const still=(a.ref[3*i+c]-b.ref[3*i+c])/128
           sum+=motion-still;target+=still;sq+=(motion-still)**2
         }
         const mean=sum/count,stderr=Math.sqrt(Math.max(0,sq/count-mean*mean)/(count-1))
         stats.push([target/count,mean,stderr])
         assert(Math.abs(mean)<=3*stderr+.002)
         if(!limit)assert.equal(sq,0)
         if(limit&&!c)assert(target/count>1)
       }
       console.log('Moving wing response at depth',limit,stats)
     }
   }finally{buffer.destroy()}
 }

 // Every substance as a slab, a ball and a leaning board, in colour and in
 // spectral lanes, close enough for its grain and as far as a roof across town.
 if(process.argv.length===2||process.argv.includes('finish')){
   const count=112,columns=8
   for(let first=0;first<count;first+=32)for(const spectral of [false,true])for(const [z,lens] of [[1.6,35],[-190,1150]]){
     const s=yard({target:[0,2.2,z],lens}),ids=Array.from({length:32},(_,i)=>first+i).filter(i=>i<count)
     await compare('finish',s,buildCity(s),spectral,()=>yardFrame(s,shelf(ids,{columns}),spectral),4,.002)
   }
   // From a hand's breadth away: the crystals of granite, a sett, bark, cobbles.
   for(const [id,spectral] of [[13,false],[58,true],[101,false],[59,false]]){
     const s=yard({target:[0,.55,5.6],lens:180,focus:.36})
     await compare('finish',s,buildCity(s),spectral,()=>yardFrame(s,[solid(0,.55,6,7,.4,.4,.05,{id,yaw:.25,key:31})],spectral),8,.002)
   }
 }
 // Streets of a substance: with setts and lanes, dry and wet.
 for(const [spectral,rain,ids] of [[false,0,[58,55,60]],[true,0,[58,55,60]],[false,.8,[57,61,59]]]){
   const s=yard({target:[0,0,7],pitch:.5,distance:6,rain})
   const items=ids.map((id,i)=>[2.1*(i-1),.01,6,3,1,.01,9,Math.cos(.2*i),Math.sin(.2*i),.5,0,1,0,0,200+id,1])
   await compare('streets',s,buildCity(s),spectral,()=>yardFrame(s,[...items,solid(0,.4,6.5,22,.2,.4,.2,{id:10})],spectral),8,.002)
 }
 // Houses of every style: from the street, from a roof across the river, from
 // above and in the evening, when their rooms are lit.
 if(process.argv.length===2||process.argv.includes('walls')){
   for(let first=0;first<dressed.length;first+=4){
     const names=dressed.slice(first,first+4).map(([name])=>name),near={target:[0,5,14],distance:9,lens:16,az:3.6,alt:.7}
     for(const [spectral,view] of [[false,near],[!(first%8),{...near,az:3.9,yaw:.7,pitch:-.3}],[false,{...near,distance:260,lens:260,pitch:.2}],[!!(first%8),{...near,alt:-.35,hour:20,distance:4}]]){
       const s=yard(view)
       if(view.alt<0){const lamp=object(-2,1.6,11,.12);setFinish(lamp,'Light');s.objects=[Object.assign(lamp,{gel:1,energy:12})]}
       await compare('walls',s,buildCity(s),spectral,()=>yardFrame(s,houses(names,{w:7}),spectral),8,.002)
     }
   }
 }
 // Turned solids and roofs, by the sun, by a lamp among them and in motion.
 for(const [spectral,lit,moves] of [[false],[true],[false,true],[true,true],[false,false,true]]){
   const s=yard({target:[0,1.5,1],...lit?{alt:-.4}:{},...moves?{shutter:.1}:{}})
   if(lit){
     const lamp=object(-.2,1.25,5.2,.09)
     setFinish(lamp,'Light');s.objects=[Object.assign(lamp,{gel:1,energy:9})]
   }
   await compare('solids',s,buildCity(s),spectral,()=>{
     // A lit sign that stands askew: its letters read the same way in both kernels.
     const frame=yardFrame(s,[...shapes(),[2.9,2.9,6.6,6,.35,.7,.05,Math.cos(2.8),Math.sin(2.8),.5,2,5,0,0,0,0]],spectral)
     if(moves)frame.dynamic=tree(shapes().filter(q=>q[3]===22).map((q,i)=>Object.assign([...q],{12:3-i,13:.4*i})),s.shutter)
     return frame
   },8,.002)
 }
 // Two cars at night, one towards us and one that brakes: their lamps, the light of
 // those on the road and on a wall, and the same while they drive.
 for(const [spectral,moves] of [[false],[true],[false,true]]){
   const s=yard({target:[0,1.5,0],hour:22,az:0,alt:-.3,focus:14,...moves?{shutter:.1}:{}}),kind=vehicleId('city-car')
   const bodies=[[2.2,17,Math.PI,8],[-1.2,9,0,5,true]].map(([x,z,angle,speed,brake])=>({car:true,kind,x,z,angle,seed:.4,speed:moves?speed:0,travel:0,brake}))
   await compare('beams',s,buildCity(s),spectral,()=>{
     const frame=yardFrame(s,[solid(0,-.05,20,7,60,.05,90,{id:substanceId('asphalt-worn')}),solid(-1,2,24,7,9,2,.1)],spectral),drawn=new Float32Array(16*2000)
     let n=0
     for(const a of bodies)n=setVehicle(drawn,n,templateOf(kind,'fr',-1),3,{x:a.x,z:a.z,c:Math.cos(a.angle),d:Math.sin(a.angle),vx:a.speed*Math.sin(a.angle),vz:a.speed*Math.cos(a.angle)},
       {paint:1,paint2:1,way:0,steer:0,night:true,brake:!!a.brake,turn:0,back:false,beacon:0})
     frame.dynamic=tree(Array.from({length:n},(_,i)=>[...drawn.subarray(16*i,16*i+16)]),s.shutter)
     frame.params=withBeams(s,{bodies},frame.params)
     return frame
   },8,.004)
 }
 // Limbs and hulls in the same way.
 for(const [spectral,lit,moves] of [[false],[true],[false,true],[true,true],[false,false,true]]){
   const s=yard({target:[0,1.5,1],...lit?{alt:-.4}:{},...moves?{shutter:.1}:{}})
   if(lit){
     const lamp=object(-.2,1.5,5,.09)
     setFinish(lamp,'Light');s.objects=[Object.assign(lamp,{gel:1,energy:9})]
   }
   await compare('bodies',s,buildCity(s),spectral,()=>{
     const frame=yardFrame(s,bodies(),spectral)
     if(moves)frame.dynamic=tree(bodies().map((q,i)=>Object.assign([...q],{12:3-.4*i,13:.3*i})),s.shutter)
     return frame
   },8,.002)
 }
 // Smooth bodies of triangles with colours, standing and in the tree of what moves. A
 // skin says where its corners are and no speed, so an open shutter changes nothing.
 for(const [spectral,lit,moves] of [[false],[true],[false,true],[true,true],[false,false,true],[false,true,true]]){
   const s=yard({target:[0,1.5,1],...lit?{alt:-.4}:{},...moves?{shutter:.1}:{}})
   if(lit){
     const lamp=object(-.2,1.5,5,.09)
     setFinish(lamp,'Light');s.objects=[Object.assign(lamp,{gel:1,energy:9})]
   }
   await compare('herd',s,buildCity(s),spectral,()=>{
     const frame=yardFrame(s,moves?[]:herd(),spectral)
     if(moves)frame.dynamic=tree(herd(),s.shutter)
     return frame
   },8,.002)
 }
 // Things of the catalogue among what moves: in the sun, and by their own lamps.
 for(const [spectral,night,close] of [[false,false],[true,false],[false,true],[true,true],[false,true,true]]){
   const s=placed(yard({target:close?[0,1.1,4.3]:[0,1.5,.6],pitch:close?-.35:-.12,lens:close?50:35,focus:close?1:5,...night?{alt:-.4,hour:22}:{}}),night?byNight:byDay),city=buildCity(s)
   await compare('things',s,city,spectral,()=>thingsFrame(s,city,spectral),8,.002)
 }
 await compare('glass',generate(0,8322))
 await compare('cloth',generate(10,4242))
 // The kernel focuses a real lens. The device gets the film's place with the
 // glass, wide open and at two distances.
 for(const [optic,[,lens,stop,near]] of glass.entries())for(const focus of optic?[Math.max(1,near),50]:[]){
   const film=await compare('lens-'+optic,{...generate(0,8322),optic,lens,stop,focus})
   assert(!film||mae<.002)
 }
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
 if(process.argv.length===2||process.argv.includes('window-focus')){
   await checkFocus((depth,slanted)=>compare('window-focus',{...rain,...focusSetup},undefined,false,
     frame=>focusFixture(frame,depth,slanted)))
   await checkLayers((...args)=>compare('window-focus',{...rain,...focusSetup},undefined,false,
     frame=>layerFixture(frame,...args)))
   await checkBeadLamp((...args)=>compare('window-focus',{...rain,...focusSetup},undefined,false,
     frame=>beadLamp(frame,...args)))
   await checkBeadLeaf((...args)=>compare('window-focus',{...rain,...focusSetup},undefined,false,
     frame=>beadLeaf(frame,...args)))
 }
 if(process.argv.length===2||process.argv.includes('plant-shadow')){
   const gains=await lampContributions((kind,depth,power)=>compare('plant-shadow',{...rain,...lampSetup},undefined,false,
     frame=>plantShadow(frame,kind,depth,power)))
   console.log('Plant shadow gains',gains)
   checkPlantShadow(gains)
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
 // The six mapped squares with all that the map puts there: along the street,
 // from the air with the skyline behind, and in the evening.
 if(process.argv.length===2||process.argv.includes('mapped')){
   const kinds=new Set()
   for(const [i,key] of ['tokyo','seattle','nyc','paris','london','venice'].entries()){
     attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
     const day=street(key,key,'2026-06-14',15),far=[-190,170,230]
     for(const [k,s] of [day,{...day,target:far,yaw:2.45,pitch:.55,lens:24,focus:300},street(key,key,'2026-06-14',21)].entries()){
       const city=buildCity(s,detailView(s)),a=city.static
       for(let j=a[1];j<a.length;j+=16)kinds.add(a[j+3]===1?'wall '+a[j+11]:a[j+3])
       console.log(key,['street','air','evening'][k],(a.length-a[1])/16,'solids')
       await compare('mapped',s,city,(i+k)%2===1,null,8,.002)
     }
   }
   for(const kind of ['wall 5',2,3,4,6,7,8,9,21,22])assert(kinds.has(kind),'nothing of kind '+kind)
 }
 // Rooms of the mapped cities from their doors, by day and by night: shelves of
 // goods, columns and arches, coloured windows, the sun through their glass and
 // the lamps that hang there. One of every third is seen from the street across its
 // sill, where the light of the open sky goes over into that of the room.
 if(process.argv.length===2||process.argv.includes('rooms')){
   let sills=0
   for(const [i,[key,kinds]] of Object.entries({tokyo:['konbini','izakaya'],paris:['brasserie','motorcycles'],nyc:['church','exchange'],london:['station','pub'],venice:['church.it','bacaro'],seattle:['florist','arcade']}).entries()){
     const {list}=roomsOf(key)
     for(const [k,kind] of kinds.entries())for(const hour of [14,20.5]){
       const r=list.find(r=>r.q.interior===kind&&!r.q.blocked),s=street(key,key,'2026-06-14',hour)
       assert(r,key+' has no '+kind)
       let city,sill=sills<=(+i*4+2*k+(hour>18))/3
       const open=()=>{
         const [x,z]=outOf(r.q,r.door.u,sill?-1.3:1.2);Object.assign(s,{target:[x,(r.y??0)+1.6,z],yaw:r.q.yaw,pitch:sill?.6:-.06,lens:24})
         city=cityAround(s);return city.rooms.find(p=>p.i===r.q.i)?.open
       }
       // Whoever stands before a closed one sees only its painting.
       let seen=open()
       if(sill&&!seen){sill=false;seen=open()}
       assert(seen,`${key} ${kind}: only painted`);sills+=sill
       await compare('rooms',s,city,(i+k+(hour>18))%2===1,null,8,.002)
     }
   }
   assert(sills>5,'only '+sills+' rooms seen across their sill')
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
 // The measured Earth on both devices, from the limb to a night city.
 // One lookup error moves a coast, a cloud and its shadow together.
 const sites=[['orbit',47.6,-122.3,13500000,20.2],['storm',55,-30,2500000,14],['peaks',28,86,300000,7],
   ['night',36,138,900000,1],['glint',12,-118,1500000,12],['pole',84,10,3000000,12],['layer',47.6,-122.3,20000,17]]
 if(process.argv.length===2||sites.some(([id])=>process.argv.includes('earth-'+id))){
   await mountSurvey()
   for(const [id,lat,lon,height,hour] of sites){
     const {scene,projection}=globe(lat,lon,height,hour,w,h)
     await compare('earth-'+id,scene,null,false,()=>sceneFrame(scene,{aspect:w/h,projection}),4)
     await moves('earth-'+id,scene,null,()=>sceneFrame(scene,{aspect:w/h,projection}))
   }
 }
 // The same survey over a resident city uses the district's own kernel.
 const heights=[['roofs',900],['bay',9000]]
 if(process.argv.length===2||heights.some(([id])=>process.argv.includes('earth-'+id))){
   globalThis.document??={}
   chartCanvas()
   await mountSurvey()
   const {g,city}=waterfrontView(),gate={width:w,height:h}
   const solver=coverage(gate),film={side:w,ground:{city,map:places.get(g.key)}}
   for(const [id,altitude] of heights){
     const s={...g,...cameraPatch(g,{altitude,pitch:-90,yaw:0},gate)}
     const {scene,city:mapped,projection}=await solver(s,{},film,AbortSignal.timeout(100000))
     await compare('earth-'+id,scene,mapped,false,()=>{
       const frame=sceneFrame(scene,{city:mapped,projection,aspect:w/h})
       assert(frame.params[1827]>0&&frame.params[1852]<0)
       return frame
     },4)
   }
 }
 // Beyond the nine places the country comes from the map of the whole Earth: streets
 // at night, slicks on the sea, and the land and the water of pins that nobody mapped.
 const wild=[['towns',26.2,-80.4,60000,0],['quarters',45.3,9.6,60000,0],['slicks',36.7,24.9,60000,12]]
 if(process.argv.length===2||wild.some(([id])=>process.argv.includes('earth-'+id))){
   await mountSurvey()
   for(const [id,lat,lon,height,hour] of wild){
     await mountCountry(lat,lon)
     const {scene,projection}=globe(lat,lon,height,hour,w,h,{lens:60,pitch:Math.PI/2,yaw:0,eye:{lat,lon},manualHeading:true})
     await compare('earth-'+id,scene,null,false,()=>sceneFrame(scene,{aspect:w/h,projection}),4)
     await moves('earth-'+id,scene,null,()=>sceneFrame(scene,{aspect:w/h,projection}))
   }
   installGround()
 }
 const open=[['hills',45.9,9.2,3000,12,.25],['lights',45.3,9.6,20000,0,.6],['afloat',37.2,24.9,120,12,.06]]
 if(process.argv.length===2||open.some(([id])=>process.argv.includes('pin-'+id))){
   await mountSurvey()
   for(const [id,lat,lon,above,hour,pitch] of open){
     await mountCountry(lat,lon)
     const {s,city}=await openCountry(lat,lon,{above,hour,pitch,yaw:.4,lens:28})
     await compare('pin-'+id,s,city)
     await moves('pin-'+id,s,city,null,.03)
   }
   installGround()
 }
 // Live towns beside and above their water: the sun in a lake, and behind a mountain, the
 // bank below shallow water, a quay across the map, and bridges over a dry valley.
 const waterside=['sunset','hidden','bank','quay','valley']
 if(process.argv.length===2||waterside.some(id=>process.argv.includes('town-'+id))){
   const {lakeside,quayside,valleyside,view}=await import('./relief-fixture.mjs')
   const [plain,lake,quay,valley]=[await lakeside('plain'),await lakeside('lake',true),await quayside('slant'),await valleyside('valley')]
   for(const [id,town,pose] of [['sunset',plain,{x:-200,z:50,above:4,yaw:-1.2518,down:12,hour:20}],['hidden',lake,{x:-200,z:200,above:150,yaw:-1.2518,down:12,hour:20}],
     ['bank',lake,{x:-150,z:58,above:3,yaw:1.4,down:14,hour:8}],['quay',quay,{x:-60,z:34,above:3,yaw:-.185,down:25}],['valley',valley,{x:45,z:60,above:12,yaw:-.25,down:12}]])
     {const v=view(town,pose,w,h);await compare('town-'+id,v.s,v.city,false,()=>v)}
   installGround();await mountSurvey()
 }
 for(const forecast of [2,3,4]){
   await compare('weather',{...s,forecast,weatherStrength:.94,time:19.21,wind:1.2},district)
 }
 Object.assign(s,waterfront(s,'flower'))
 const city=buildCity(s)
 assert(sceneFrame(s,{city}).geometry.detail)
 await compare('planting',s,city)
 for(let i=0;i<9;i++){
   const slide=readSlide('https://example.test/?slide='+i+'&seed=4294967295')
   await compare('slide-'+i,specimenScene(slide))
 }
 // Adjacent f32s at the last supported molecular and nuclear pixels.
 // Loader and ray use different hardware for the last division.
 for(const pitch of [.18,.108,.00009]){
   const nm=new Float32Array([pitch*w*1e-9]),bits=new Uint32Array(nm.buffer)
   const mid=bits[0]
   for(const delta of [-1,0,1]){
     bits[0]=mid+delta
     const slide=readSlide('https://test.invalid/?slide=2&seed=8322&material=0&scale=atom')
     slide.deep.nm=nm[0]*1e9
     await compare('support-'+pitch+'-'+delta,specimenScene(slide))
   }
 }
 // The first six by every stage, the later ones by what sets them apart:
 // the tint of the drawing, the crystal and the orbitals of the element.
 for(let i=0;i<compositions.length;i++){
   if(i>5&&i<9)continue
   for(const name of ['nano','molecule','atom','nucleus','proton','quarks']){
     if(i>8&&!['nano','molecule','atom'].includes(name))continue
     const link='https://example.test/?slide=2&seed=8322&material='+i+'&scale='+name
     await compare('material-'+i+'-'+name,specimenScene(readSlide(link)))
     if(i>8)await compare('drawing-'+i+'-'+name,specimenScene(readSlide(link+'&view=model')),undefined,false,null,4,.002)
   }
 }
 // Every probe and every hand-over on both devices, on slides with their own
 // height field, on two surfaces in the open and on a wing. Below 450 nm the
 // slides differ by their table of atoms: chains, a foil of silica, ice and
 // a crystal. The names are the subject and the field width in metres.
 for(const [subject,...widths] of [
   ['pollen',1e-4,4e-5,1.2e-5,1e-6,3e-7,1e-8,5e-10,1e-13],['leaf',2e-4,3e-5,2e-6],
   ['bark',1e-4,4e-5,6e-6,3e-7,2e-8,4.8e-10,8e-11],
   ['silica',2e-7,1.6e-8,2.4e-9,4.5e-10,1.3e-14],['calcite',2e-6,2.4e-9,4.2e-10],['gypsum',6e-6,2.4e-9,4.2e-10],['silicon',2e-6,3e-9],
   ['bitumen',2e-7,3e-9],['zinc',2e-6,2.4e-9,4e-10],['lead',2.4e-9,3e-14],['ice',6e-6,2e-7,2.4e-9,4.2e-10],['iron',2.4e-7,1.4e-8,4e-10,2.8e-15],
   ['gold',4e-5,2e-6,3e-7,5e-9,5e-10,2e-14,3e-15,1e-16,1e-18],['wing',4e-5,1.5e-5,2e-6]]){
   const names=widths.map(width=>'probe-'+subject+'-'+width)
   if(process.argv.length>2&&!names.some(name=>process.argv.includes(name)))continue
   const [slide,material]={pollen:[1],leaf:[0],silica:[2,2],ice:[3,3],iron:[2,7],calcite:[2,9],gypsum:[2,10],silicon:[2,16],bitumen:[2,18],zinc:[2,12],lead:[2,21]}[subject]??[]
   const at=slide==null?await placeAt(subject,camera,atlas):metres=>slideAt(slide,metres,{material,w,h})
   for(const [i,metres] of widths.entries()){
     const {scene,city}=at(metres)
     await compare(names[i],scene,city,false,null,4,.002)
   }
 }
 // The view moves off the chosen atom: the table follows it.
 for(const metres of [4e-10,2.6e-10]){
   const {scene}=slideAt(2,metres,{material:5,w,h})
   Object.assign(scene.specimen.deep,{x:.9,y:-.3})
   await compare('probe-panned-'+metres,scene,undefined,false,null,4,.002)
 }
 // Counted grain, on the screen: 936 electrons, 624, 617 and 617 scattered
 // particles behind a white pixel, and far fewer in the shadows.
 for(const [kind,metres,material] of [[1,1.2e-5],[2,3e-9,5],[2,1.3e-14,5],[2,5e-19,5]])
   await displayed('screen-'+metres,slideAt(kind,metres,{material,w,h}).scene)
 // Light alone, both, and electrons alone.
 for(const metres of [2e-4,4e-5,8e-6])await settles('rest-'+metres,slideAt(2,metres,{material:5,w,h}).scene)
 // The drawings of the Model switch take their own pipelines.
 for(const metres of [2e-5,1e-6,1e-8,1e-14]){
   await compare('model-'+metres,slideAt(1,metres,{w,h,view:'model'}).scene,undefined,false,null,4,.002)
 }
}finally{display.destroy();device.destroy()}
