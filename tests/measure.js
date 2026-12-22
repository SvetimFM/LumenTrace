import {captureTrack,frameSampler} from './track.js'
import {traceLinear,traceShutter} from './exposure.js'
import {saveFrame} from './drape.js'
import {startDetail,selection,detailZoom} from './inspection.js'
import {warm} from './stream.js'
import {renderFilm} from './agent-film.js'
import {generate} from './world.js'
import {cameraTree as costTree} from './streets.js'
import {formats as costFormats} from './world.js'
import {sceneFrame as costFrame} from './scene-frame.js'
import {Darkroom} from './darkroom.js'
import {summarize,submissionStats,gpuStats,walkTest,profile3070} from './walk-test.js'
import {lensKernel,engine as cpuEngine} from './lens-module.js'
import {street as walkStreet,attach as attachMap} from './streets.js'
import {universe as cosmos,seattle as pierWorld,bindWorld as setLocation} from './continuum.js'
import {sunlight as lightScene} from './mapdata.js'
import {setBedBudget} from './instances.js'

const now=()=>performance.now()
const params=checkParams
const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
async function until(test,timeout=120000){
 const start=now()
 while(!test()){
   if(now()-start>timeout)throw Error('Timeout waiting for '+test)
   await tick()
 }
}
const width=1920,height=1080
const canvas=document.querySelector('#screen')
for(const c of [canvas,document.querySelector('#liveGPU')]){
 c.style.cssText='position:fixed!important;inset:0 auto auto 0!important;width:'+width/devicePixelRatio+
  'px!important;height:'+height/devicePixelRatio+'px!important;max-width:none!important;max-height:none!important'
}
document.querySelector('#load').hidden=true
const samples=4
const info={schema:'LumenTrace/performance/1',size:[width,height],userAgent:navigator.userAgent,
 devicePixelRatio,samples,motionSamples:1,workers:0,peak:{},walks:[],settled:[],
 // Chromium can report the exact same bucket for multiple pages. Keep
 // the pre-init reading so a process estimate is never attributed to film.
 heapBefore:performance.memory?.usedJSHeapSize??null}
let settle,pass=0
function memory(){
 const gpu=room.gpu?.memory?.()
 const current={webgpuBytes:gpu?.totalBytes||0,districtBytes:room.viewBytes,jsHeap:performance.memory?.usedJSHeapSize||0}
 for(const [key,n] of Object.entries(current))info.peak[key]=Math.max(n,info.peak[key]||0)
 info.workers=Math.max(room.team.length,info.workers)
 return current
}
const room=new Darkroom(canvas,(event,n)=>{
 memory()
 if(event==='present'){
   info.firstMs??=now()-begin
   if(room.device)info.firstGPUMs??=now()-begin
 }
 if(event==='error')proof('ERROR',room.reason)
 if(!settle||room.quick)return
 if(event==='render'||event==='ready')settle.firstSharpMs??=now()-settle.start
 if(event==='ready'){
   Object.assign(settle,{ms:now()-settle.start,samples:n,size:room.frameSize,active:memory()})
   delete settle.start
   info.settled.push(settle)
   proof('Settled',pass,room.frameSize?.join('×'),n,'samples',Math.round(settle.firstSharpMs),Math.round(settle.ms))
   settle=null
 }
})
Object.assign(room,{backend:params.has('cpu')?'cpu':'auto',temporal:true,edge:1,
  detail:params.get('detail')||profile3070.detail,target:60,still:samples,bounces:10})
setBedBudget(profile3070.gardenMB)
// Destroy exactly the device that submitted this test's second frame.
// Never substitute a fake adapter or accept mixed samples in a lost frame.
async function loss(){
 let device,armed=0,crashes=0
 const get=GPUAdapter.prototype.requestDevice,submit=GPUQueue.prototype.submit
 GPUAdapter.prototype.requestDevice=async function(...args){
   return device=await get.apply(this,args)
 }
 GPUQueue.prototype.submit=function(...args){
   const result=submit.apply(this,args)
   if(armed&&this===device.queue&&!--armed){
     crashes++;device.destroy()
   }
   return result
 }
 const assert=(v,msg)=>{if(!v)throw Error(msg)}
 try{
   room.viewport={width:224,height:126}
   await room.init()
   const base=generate(0,8322)
   room.update(base)
   await until(()=>room.device&&!room.busy&&!room.warming)
   const first=room.gpu
   const linear=[],reports=[]
   base.shutter=1/16
   // Four frames keep both test exposures clear of endpoint clamping.
   // The same sub-frame excursion repeats. Each is three distinct poses.
   const take=()=>renderFilm({room,base,width:192,height:108,samples:3,frames:4,fps:12,bounces:6,
     poseAt:i=>({time:base.time,yaw:base.yaw+.4*(i-Math.round(i))}),
     readLinear:rgb=>linear.push(rgb.slice()),
     onFrame:({stats},i)=>{
       if(!i&&!crashes)armed=2
       reports.push(stats)
       proof('Frame',reports.length,stats.backend,stats.fallback,stats.reason||'')
     }})
   await take()
   assert(crashes===1&&first.lost,'No device loss')
   assert(reports[0].backend==='WebGPU'&&reports[1].fallback&&reports[1].reason,'Unreported fallback')
   assert(reports[1].backend==='WASM','Mixed lost-frame samples')
   assert(reports[1].shutterSamples===3,'Test must cross between shutter samples')
   assert(reports[2].backend==='WASM','Export changed backend again')
   assert(linear[1].every((v,j)=>v===linear[2][j]),'Lost segment was accumulated twice')
   proof('CPU retry exactly reproduced the next frame')
   await until(()=>room.gpu!==first&&room.device&&room.device===room.renderer()&&!room.busy,10000)
   await take()
   assert(reports[4].backend==='WebGPU','Could not return to WebGPU')
   assert(linear[0].every((v,j)=>v===linear[4][j]),'Restart changed linear film')
   // The new device can also fail. Keep working on CPU and retry with
   // backoff instead of permanently losing hardware within this tab.
   const second=room.gpu
   device.destroy()
   await until(()=>second.lost&&room.gpu!==second&&room.device&&room.device===room.renderer()&&!room.busy,15000)
   await take()
   assert(reports[8].backend==='WebGPU','Second loss left the GPU disabled')
   assert(linear[0].every((v,j)=>v===linear[8][j]),'Second restart changed linear film')
   const final=room.gpu
   room.dispose()
   assert(final.lost&&!room.team.length,'Device or workers survived disposal')
   proof('PASS two losses, recovery, exact restart and disposal')
 }finally{
   GPUAdapter.prototype.requestDevice=get;GPUQueue.prototype.submit=submit
 }
}
// A moving shutter must not take a round trip through the host for every
// time sample. Use the camera's independent strip interface as the oracle.
// Both sides resolve the original scene, exposure times and sample indices.
async function shutterCost(){
 const signal=AbortSignal.timeout(480000)
 room.viewport={width:224,height:126}
 await room.init()
 room.update(generate(7,8322))
 await until(()=>!room.busy&&!room.probing&&!room.warming&&!room.next)
 const device=room.renderer()
 if(!device)throw Error('WebGPU required '+room.reason)
 const photo=device.photo,map=GPUBuffer.prototype.mapAsync
 let maps=0,bytes=0
 GPUBuffer.prototype.mapAsync=function(mode,start=0,size=this.size-start){
   if(mode===GPUMapMode.READ){maps++;bytes+=size}
   return map.call(this,mode,start,size)
 }
 room.lock()
 try{
   const rows=[]
   for(const [type,w,h,n] of [[7,1201,793,8],[10,1280,720,16],[0,224,126,5]]){
     const scene=saveFrame(generate(type,8322))
     scene.shutter=.125
     if(type===10)scene.echo=0
     const run=async tiled=>{
       device.photo=tiled?(packet,geometry,motion)=>photo(packet,geometry,motion):photo
       bytes=maps=0
       const t=now()
       const shot=await traceShutter(room,{side:w,n,bounces:5},signal,()=>{},
         {canvas:{width:w,height:h},scene,side:1440,unfiltered:true})
       if(shot.stats.backend!=='WebGPU'||shot.stats.shutterSamples!==n||shot.linear.length!==w*h*3)
         throw Error('Incomplete shutter '+JSON.stringify(shot.stats))
       return {film:shot.linear,ms:Math.round(now()-t),maps,bytes}
     }
     // Warm both layouts, then counterbalance first-run and thermal bias.
     const rounds=params.has('repeat')?6:0
     for(let k=0;k<=rounds;k++){
       const a=await run(k%2===0)
       const b=await run(k%2!==0)
       const {film,...tiled}=k%2===0?a:b
       const {film:next,...active}=k%2===0?b:a
       let peak=0,light=0
       for(let i=0;i<film.length;i++){peak=Math.max(peak,Math.abs(next[i]-film[i]));light+=next[i]}
       if(!(light>0&&Number.isFinite(light)&&peak===0))throw Error('Linear film difference '+peak)
       if(!k)proof('Shutter',type,n,JSON.stringify({tiled,active,peak}))
       if(k||!rounds)rows.push({type,k,w,h,n,tiled,active,peak})
     }
     if(rounds){
       const data=rows.filter(r=>r.type===type)
       proof('Timed',type,...['tiled','active'].map(mode=>data.map(r=>r[mode].ms).join(',')))
     }
   }
   for(const {w,h,n,tiled,active} of rows){
     if(tiled.maps<n||active.maps!==1||active.bytes!==16*w*h)throw Error('Expected one readback per exposure')
   }
   proof('PASS single readback, exact float films',device.name)
   if(params.has('save')){
     const blob=new Blob([JSON.stringify({schema:'LumenTrace/shutter/1',adapter:device.name,rows})],{type:'application/json'})
     const link=document.createElement('a')
     link.href=URL.createObjectURL(blob);link.download='lumen-shutter.json';link.click()
     proof('Report',blob.size)
   }
 }finally{
   device.photo=photo;GPUBuffer.prototype.mapAsync=map
   room.dispose()
 }
}
// Read the submitted scene-linear film before display, metering, or
// temporal reuse. Both parity tests observe the exact production binding.
function tapFilm(){
 const create=GPUDevice.prototype.createBindGroup
 let device,film
 GPUDevice.prototype.createBindGroup=function(desc){
   const g=create.call(this,desc)
   const active=desc.entries.find(e=>e.binding===3)?.resource.buffer
   if(active&&desc.entries.some(e=>e.binding===5)&&active.usage&GPUBufferUsage.COPY_SRC){
     device=this;film=active
   }
   return g
 }
 return {close(){GPUDevice.prototype.createBindGroup=create},async read(w,h){
   if(!film||!device)throw Error('Missing storage film')
   const size=w*h*16
   const read=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
   const cmd=device.createCommandEncoder()
   cmd.copyBufferToBuffer(film,0,read,0,size)
   device.queue.submit([cmd.finish()])
   await read.mapAsync(GPUMapMode.READ)
   const sums=new Float32Array(read.getMappedRange().slice(0))
   read.unmap();read.destroy()
   return sums
 }}
}

// Compare the raw film before display, history or tone mapping. The
// reference uses the nominal regular grid. Each ray inside the foveal
// support must preserve its sample ID, pitch, phase and detector response.
// Allow float evaluation noise only (mean 1e-5, p99 1e-4).
async function pointFilm(gpu){
 if(!gpu)throw Error('WebGPU required for point parity')
 const tap=tapFilm(),{module,atlas}=room.previewAssets
 const lens=cpuEngine(module),maple=mapleProbe(lens,atlas)
 const rows=info.point=[],errors=[]
 room.lock()
 try{
   gpu.releaseFilm()
   for(const [ow,oh] of [[1280,720],[540,960],[1024,1024],[1350,536],[1024,768],[823,1029]]){
     const side=Math.max(ow,oh),out=[ow,oh],input=out.map(q=>Math.round(557*q/side))
     for(const nm of [64,3,.031,.0001,.00000065]){
       const {scene,city}=maple(nm*1e-9)
       const {params:p}=costFrame(scene,{city,aspect:ow/oh,side,quick:true,instant:true,bounces:10})
       // Deliberately put the same site on the upper right of each gate.
       p.set([.246*ow/side,.143*oh/side],1281)
       room.history.clear()
       p.set(input,1020)
       room.history.write(p,scene,ow,oh,gpu)
       const [w,h]=gpu.motionGrid(p,input,out,'detail',320)
       const [fw,fh,,,cx,cy]=p.subarray(1092,1098)
       const dx=Math.round((fw-w)*(1+cx)*.5),dy=Math.round((fh-h)*(1+cy)*.5)
       async function shoot(a,x,y){
         lens.set(a)
         const data=lens.prepare(false,x,y)
         await gpu.live(null,null,data.params,x,y,scene,-1,false,data)
         return tap.read(x,y)
       }
       const uniform=p.slice()
       uniform.fill(0,1092,1098)
       const a=await shoot(uniform,fw,fh),b=await shoot(p,w,h)
       let sum=0,light=0
       const diff=[]
       for(let y=0;y<h;y++)for(let x=0;x<w;x++){
         const fx=(x+dx+.5)/fw*2-1-cx,fy=(y+dy+.5)/fh*2-1-cy
         if(Math.abs(fx)>.21*(1-Math.sign(fx)*cx)||Math.abs(fy)>.21*(1-Math.sign(fy)*cy))continue
         for(let c=0;c<3;c++){
           const v=a[4*(x+dx+(y+dy)*fw)+c],z=b[4*(x+y*w)+c]
           light+=v
           const d=Math.abs(z-v)
           diff.push(d);sum+=d
         }
       }
       diff.sort((a,b)=>a-b)
       const n=diff.length,mae=sum/n,p99=diff[Math.floor(.99*n)],peak=diff[n-1]
       rows.push({ow,oh,nm,w,h,fw,fh,dx,dy,n,mae,p99,peak,light:light/n})
       if(!(n>500&&light>0&&mae<=1e-5&&p99<=1e-4))errors.push(ow+'@'+nm)
     }
     proof('Field',ow,oh,...rows.slice(-5).map(x=>x.p99.toExponential(2)))
   }
 }finally{tap.close();room.unlock()}
 exportReport(!errors.length)
 if(errors.length)throw Error('Off-axis response '+errors.join(' '))
}

// A motion sample uses centre-of-pixel projection, a single shutter instant
// and a cheaper light proposal. Feed *the same* frame and packet to SIMD.
// Allow isolated edges to disagree, but limit mean and 99th percentile
// linear RGB errors to .002 and .012, respectively, in every frame.
async function motionFilm(gpu,map){
 if(!gpu)throw Error('WebGPU required for motion parity')
 const tap=tapFilm(),{module,atlas}=room.previewAssets
 const lens=cpuEngine(module)
 const w=128,h=72,aspect=w/h,rows=info.linear=[]
 room.lock()
 try{
   for(const key of params.get('part')?.split(',')||[...meadowCases,'marine','lamp']){
     for(const t of [5,30,75]){
       const scene=environmentMotion(key,map)(t).scene
       const city=buildCity(scene)
       const {geometry,dynamic,params:p}=costFrame(scene,{city,aspect,side:width,quick:true,instant:true,bounces:+(params.get('limit')||10)})
       const world=costTree(geometry,scene,costFormats[0],true,true)
       await gpu.live(world,dynamic,p,w,h,scene)
       const sums=await tap.read(w,h)
       lens.upload(world,dynamic,atlas)
       lens.set(p)
       lens.render(w,h,0,h,0,0)
       const pixels=lens.pixels.subarray(0,w*h*3)
       const diff=new Float32Array(pixels.length)
       let sum=0,power=0
       for(let i=0;i<pixels.length;i++){
         const v=sums[4*Math.floor(i/3)+i%3]
         sum+=diff[i]=Math.abs(v-pixels[i])
         power+=v
       }
       diff.sort()
       const mae=sum/diff.length,p99=diff[Math.floor(.99*diff.length)],peak=diff.at(-1)
       const row={key,t,mae,p99,peak,mean:power/diff.length}
       if(params.has('values')){
         for(const [id,v] of [['film',sums],['cpu',pixels]]){
           const data=new Uint8Array(v.buffer,v.byteOffset,v.byteLength)
           row[id]=''
           for(let i=0;i<data.length;i+=12288)
             row[id]+=btoa(String.fromCharCode(...data.subarray(i,i+12288)))
         }
       }
       rows.push(row)
     }
     proof('Linear',key,...rows.slice(-3).map(x=>[x.mae,x.p99].map(y=>y.toFixed(6)).join('/')))
   }
 }finally{tap.close();room.unlock()}
 const failed=rows.filter(a=>!(a.mean>0&&a.mae<=.002&&a.p99<=.012))
 if(failed.length)exportReport(false)
 if(failed.length)throw Error('Linear motion parity '+failed.map(x=>x.key+'@'+x.t))
 exportReport()
}
// Read the float storage buffer at binding 3 from the actual live pipeline.
// A screen capture would hide exposure, tone curve and sampling errors.
async function parity(stripes=false){
 // A high DPI gate can contain many millions of paths. Bound the GPU
 // packet itself (including padded invocations), not just the staging
 // buffer. Compare every channel with independently tiled shutter film.
 const {prototype:pass}=GPUComputePassEncoder
 const dispatch=pass.dispatchWorkgroups,submit=GPUQueue.prototype.submit
 const launches=[],packets=[]
 if(stripes){
   let queued=0
   pass.dispatchWorkgroups=function(x,y=1,z=1){
     launches.push(x*y*z*64);queued+=x*y*z*64
     return dispatch.call(this,x,y,z)
   }
   GPUQueue.prototype.submit=function(commands){
     if(queued)packets.push(queued)
     queued=0
     return submit.call(this,commands)
   }
 }
 const tap=tapFilm()
 const [w,h,n]=stripes?[1201,793,2]:[96,54,4],signal=AbortSignal.timeout(240000)
 const check=async s=>{
   const name=s.type+'-'+(s.echo??s.inspect?.field??'')
   s.shutter=.125
   room.covers.clear()
   room.update(s)
   await until(()=>!room.probing&&!room.warming&&!room.busy&&!room.next&&!room.loadingGeometry)
   if(!room.device||room.progressive!==n)throw Error(name+' preview unavailable '+room.reason)
   if(stripes){
     proof('Preview batches',launches.length,Math.max(...launches),Math.max(...packets))
     if(!packets.length||Math.max(...packets)>262144)throw Error('Oversized live ray submission')
   }
   const sums=await tap.read(w,h)
   room.lock()
   const side=room.lodSide??1440
   // Force independent shutter strips for the odd-sized banding oracle.
   const devicePhoto=room.gpu.photo
   if(stripes)room.gpu.photo=(p,g,d)=>devicePhoto(p,g,d)
   let photo
   try{photo=await traceShutter(room,{side:w,n,bounces:room.bounces},signal,()=>{},{scene:s,side,unfiltered:true})}
   finally{room.gpu.photo=devicePhoto}
   if(photo.stats.backend!=='WebGPU'||photo.linear.length!==w*h*3)throw Error(name+' film unavailable')
   let peak=0,mean=0
   for(const [i,value] of photo.linear.entries()){
     const err=Math.abs(value-sums[Math.floor(i/3)*4+i%3]/n)
     peak=Math.max(peak,err)
     mean+=err
   }
   proof('Preview',name,peak,mean/photo.linear.length)
   room.cover(true);room.unlock()
   return peak
 }
 try{
   Object.assign(room,{viewport:{width:w,height:h},detail:'native',still:n,metering:false,bounces:5})
   await room.init()
   const results=[]
   if(stripes){
     const peak=await check(saveFrame(generate(7,8322)))
     if(peak!==0)throw Error('Banding changed the float film')
     proof('PASS bounded preview',w,h,n,'samples',w*h*3,'channels')
     return
   }
   for(const type of [7,10,13,0,9]){
     const scene=saveFrame(generate(type,8322))
     results.push(await check(scene))
     if(type===10)for(const echo of [1,2])results.push(await check({...scene,echo}))
   }
   const map=await fetch('./locations/seattle.json').then(r=>r.json())
   const {g,city}=composeWaterfront(map,{time:.4})
   const gate={w:640,h:360,x:248,y:188}
   const hit=await room.pickAt(g,city,gate)
   if(!hit||!startDetail(g,selection(hit),undefined,gate))throw Error('Missing wing')
   // Cross the last transmitting footprint in both directions, visit
   // every detector layer, then require the original city geometry again.
   for(const amount of [3,6,16,17,18,24,28,38,42,46,24,16,3]){
     detailZoom(g,amount,true)
     await warm(g)
     results.push(await check(g))
   }
   if(Math.max(...results)!==0)throw Error('Preview and shutter film differ')
   proof('PASS identical WebGPU films',results.length,room.device?.name)
 }finally{
   tap.close()
   if(stripes){pass.dispatchWorkgroups=dispatch;GPUQueue.prototype.submit=submit}
 }
}
// Measure the actual completed cadence at fixed central sampling density.
// Keep all ray queries, animation, cache updates and temporal passes live.
async function densityTest(scene){
 if(!room.renderer())throw Error('WebGPU required for the density test')
 const adjust=room.adjust
 const all=[]
 try{
   room.adjust=()=>{}
   for(const animate of [false,true]){
     for(const size of [560,696,816,944]){
       const rows=[]
       room.history.clear()
       room.relief=true
       room.gpuSpeed=size
       room.measureFrame=row=>rows.push(row)
       const start=now()
       while(now()-start<2050||rows.length<24){
         await tick()
         const time=(now()-start)*.001
         if(!room.busy)room.update({...scene,yaw:scene.yaw+.11*Math.sin(time*2),
           time:scene.time+(animate?time:0)},true)
         if(now()-start>15000)throw Error('No density samples')
       }
       await until(()=>!room.busy)
       room.measureFrame=null
       const observed=rows.slice(10)
       const {fps,p95,median,p99}=summarize(observed)
       const host=submissionStats(observed)
       const row={animate,size,w:median.w,h:median.h,fps,p95,p99,host}
       all.push(row)
       proof('Density',+animate,size,median.w,...[fps,p95,p99].map(v=>v.toFixed(1)),
        ...['prepareMs','submitMs','fenceMs','latencyMs','beds'].map(k=>host[k][0]))
     }
   }
   info.density=all
   return exportReport()
 }finally{room.measureFrame=null;room.adjust=adjust}
}
// Compare the same in-flight WebGPU packets with the conservative
// acceleration hints disabled. Each variant sees the same geometry,
// samples, lighting, shutter time and bounce budget.
async function beams(gpu){
 if(!gpu)throw Error('WebGPU required for ray bounds checks')
 const {plan,base,origin,count,fps,pose,signal,gate}=await setupTake(performanceTake,900000)
 const film={ground:{city:null},side:gate.width}
 const sample=frameSampler({room,base,film,signal,frames:count,fps,...captureTrack(base,plan,count,gate,origin)})
 const w=128,h=72,n=2
 const smoke=params.has('smoke')
 const runs=info.beams=[]
 const original=gpu.photo
 room.lock()
 try{
   for(const index of smoke?[475]:[383,432,475,506,1090]){
     const centre=await sample(index)
     const [part]=await centre.exposureAt(pose.shutter,plan.samples)
     const state=part.resolve?await part.resolve():centre
     const site=state.scene.inspect?.site?.id
     if(index>=408&&index<1040&&site!==expectedWing.id)throw Error('Unexpected wing '+site)
     let packet
     gpu.photo=(data,world,moving)=>{
       packet={data,world,moving}
       return original(data,world,moving)
     }
     const result=await traceLinear(room,{side:w,n:plan.samples,bounces:plan.bounces},signal,()=>{},
       {...film,...state,canvas:{width:w,height:h},instant:true,count:n,unfiltered:true})
     gpu.photo=original
     if(!packet||result.stats.backend!=='WebGPU')throw Error('Missing GPU film '+result.stats.reason)
     const {data,world,moving}=packet
     const detail=world.detail.slice(),offset=4+8*detail[0]
     if(!data.params[558]||detail[2]!==2*offset+8||!detail[offset+3])throw Error('Missing secondary bounds '+index)
     detail[offset+3]=0
     const ordinary={...world,detail}
     const timings={both:[],plain:[],district:[],wing:[]}
     let values=0,maxError=0
     for(let k=0;k<(smoke?1:3);k++){
       const keys=Object.keys(timings)
       if(k%2)keys.reverse()
       for(const mode of keys){
         const parameters=data.params.slice()
         if(mode==='plain'||mode==='wing')parameters[558]=0
         const geometry=mode==='plain'||mode==='district'?ordinary:world
         const start=now()
         const engine=await original({...data,params:parameters},geometry,moving)
         try{
           const rgb=await engine.band(w,h,0,h,n,()=>{},()=>signal.throwIfAborted())
           timings[mode].push(now()-start)
           if(rgb.length!==w*h*3)throw Error('Wrong film size')
           for(let i=0;i<rgb.length;i++){
             const diff=Math.abs(result.linear[i]-rgb[i]/n)
             if(!Number.isFinite(diff)||diff!==0)throw Error('Ray mismatch '+[index,mode,i,diff])
             maxError=Math.max(maxError,diff)
           }
           values+=rgb.length
         }finally{engine.dispose()}
       }
     }
     runs.push({index,site,w,h,n,values,maxError,timings,bytes:world.detail.byteLength+world.vertices.byteLength})
     proof('Rays',index,values,'max',maxError,'ms',...Object.values(timings).map(a=>Math.round(a.slice().sort((x,y)=>x-y)[a.length>>1])))
   }
 }finally{gpu.photo=original;room.unlock()}
 exportReport()
}
// Drive the production viewport with the same physical-scale track used
// by the public take. Sample the playhead by wall time, never by the number
// of completed renders. Repeated sweeps exercise both travel directions.
function environmentMotion(name,map){
 const scene=meadowCases.includes(name)?meadowScene(map,name):waterSetup(name).scene
 return frame=>{
   const angle=2*Math.PI*frame/120
   const target=scene.target.slice()
   target[0]+=.058*Math.sin(angle)
   target[2]+=.044*Math.cos(angle)
   return {scene:{...scene,target,time:scene.time+frame/30,yaw:scene.yaw+.06*Math.cos(angle)}}
 }
}
async function follow(gpu,map){
 let track,fps=30
 if(!map){
   const job=await setupTake(performanceTake,1800000)
   const {plan,base,origin,count,signal,gate}=job
   fps=job.fps
   const film={ground:{city:null},side:width}
   track=frameSampler({room,base,film,signal,frames:count,fps,...captureTrack(base,plan,count,gate,origin)})
 }
 const ready=()=>!room.probing&&!room.warming&&!room.busy&&!room.next&&!room.loadingGeometry
 const smoke=params.has('smoke')
 const runs=info.follow=[]
 const tests=map?[...meadowCases,'marine','lamp'].map(id=>[id,0,120]):[['approach',360,382],['wing',408,440],['membrane',460,492],
    ['chitin',564,588],['atom',636,668],['nucleus',738,770],['proton',785,820]]
 const only=params.get('part')
 if(only&&!tests.some(([part])=>part===only))throw Error('Unknown section '+only)
 let site
 function verify(scene){
   if(!scene.inspect?.site)return
   site??=scene.inspect.site.id
   if(scene.inspect.site.id!==site||site!==expectedWing.id)throw Error('Lost wing during motion')
 }
 for(const [name,from,to] of tests){
   if(only&&only!==name)continue
   const start=now()
   const sample=map?environmentMotion(name,map):track
   const first=(await sample(from)).scene
   verify(first)
   await warm(first)
   room.update(first,true)
   await until(ready)
   const setupMs=now()-start
   if(room.renderer()!==gpu)throw Error('Renderer changed during setup')
   room.history.clear()
   room.motionStamp=0
   const rows=[],span=to-from
   let finish=gpu?.timeWalk?.()
   const begin=now()
   room.measureFrame=row=>rows.push(row)
   try{
     const warmup=smoke?100:1000,duration=smoke?400:5000
     let last=0
     while(last<duration+warmup||rows.length<(smoke?8:36)){
       await tick()
       if(document.hidden||room.renderer()!==gpu)throw Error('Benchmark interrupted')
       const elapsed=now()-begin
       if(elapsed>120000)throw Error('No motion frames in '+name)
       if(room.busy)continue
       const frame=to-Math.abs((elapsed*.001*fps)%(2*span)-span)
       const next=(await sample(frame)).scene
       verify(next)
       room.update(next,true)
       last=(rows.at(-1)?.now??begin)-begin
     }
     await until(ready)
     const measured=rows.filter(r=>r.now-begin>=warmup)
     const {fps:rate,p95,p99,median,medianMs}=summarize(measured)
     const timing=await finish?.()
     finish=null
     const result={name,from,to,site,frames:measured.length,setupMs,fps:rate,medianMs,p95,p99,
       resolution:[median.w,median.h],output:median.size,host:submissionStats(measured),
       gpu:gpuStats(timing,measured[0].now,measured.at(-1).now),memory:memory(),
       checkerFrames:measured.filter(r=>r.checker).length,bounces:room.bounces,rows:measured}
     runs.push(result)
     proof('Follow',name,measured.length,median.w+'×'+median.h,[rate,medianMs,p95,p99].map(v=>v.toFixed(2)))
   }finally{
     room.measureFrame=null
     await finish?.()
   }
   if(!smoke&&!params.has('motion')){
     const still=(await sample((from+to)/2)).scene
     await warm(still)
     settle={name,start:now()}
     room.update(still)
     await until(()=>!settle,240000)
     if(room.renderer()!==gpu)throw Error('Renderer changed during convergence')
   }
 }
 if(!map&&!site&&only!=='approach')throw Error('No tracked wing')
 exportReport()
}
// Fixed sensor, poses, simulation time and primary random sequence. Count
// the error in reconstructed indirect light before tone mapping, including
// the stability of consecutive frames. Guard every guide word, not a crop.
// Units are the same perceptual grey as the motionQuality test.
async function linkedQuality(gpu){
 if(!gpu)throw Error('WebGPU required for lighting measurements')
 const {plan,base,origin,count,fps,signal,gate}=await setupTake(performanceTake,900000)
 const film={ground:{city:null},side:width}
 const sample=frameSampler({room,base,film,signal,frames:count,fps,...captureTrack(base,plan,count,gate,origin)})
 const rows=info.quality=[],errors=[],tap=tapHistory()
 const stride=+(params.get('stride')||2)
 try{
   gpu.releaseFilm()
   for(const key of (params.get('part')||'372,386,424,476,514').split(',').map(Number)){
     let pair
     for(let step=0;step<2;step++){
       const {scene}=await sample(key+.4*step)
       await warm(scene)
       room.relief=true;room.gpuSpeed=320
       room.update(scene,true)
       await until(()=>!room.probing&&!room.warming&&!room.busy&&!room.next&&!room.loadingGeometry)
       if(room.renderer()!==gpu)throw Error('Lost GPU')
       const world=room.passGeo,dynamic=room.passDyn,p=room.packed.slice()
       if(!world.detail||!p[1084])throw Error('Missing planting at '+key)
       const grid=[557,314],out=[width,height]
       room.history.clear()
       p.set(grid,1020)
       room.history.write(p,scene,...out,gpu)
       const [w,h]=gpu.motionGrid(p,grid,out,'detail',+(params.get('size')||320))
       const render=async rate=>{
         const v=p.slice()
         v[1082]=-rate
         v[1039]=0
         const t=now()
         await gpu.live(world,dynamic,v,w,h,scene)
         const ms=now()-t
         return {...await tap.read(),ms}
       }
       await gpu.live(world,dynamic,p.slice(),w,h,scene)
       const a=await render(0),b=await render(stride)
       const delta=motionDifference(a,b,pair)
       let changed=0
       for(let i=0;i<a.ids.length;i++)changed+=+(a.ids[i]!==b.ids[i])
       pair=[a.grey,b.grey]
       rows.push({key,w,h,step,stride,changed,...delta,full:a.ms,ms:b.ms,
         ...step&&{before:a.jpeg(),jpeg:b.jpeg()}})
       if(changed||delta.mae>.018||delta.center>.020||delta.edge>.018||
         Math.abs(delta.bias)>.004||delta.temporal>.026||Math.abs(1-delta.contrast)>.10)
         errors.push(key+'@'+step)
     }
     const r=rows.at(-1)
     proof('Light',key,r.full.toFixed(1),r.ms.toFixed(1),r.mae.toFixed(4),r.bias.toFixed(4),r.changed)
   }
 }finally{tap.close()}
 exportReport(!errors.length)
 if(errors.length)throw Error('Linked light '+errors.join(', '))
}

// Attribute one real camera frame by measuring the same uploaded
// geometry with control packets. Omitted paths are timing controls only.
async function linkedCost(gpu){
 if(!gpu)throw Error('WebGPU required for linked costs')
 const {plan,base,origin,count,fps,signal,gate}=await setupTake(performanceTake,900000)
 const film={ground:{city:null},side:width}
 const sample=frameSampler({room,base,film,signal,frames:count,fps,...captureTrack(base,plan,count,gate,origin)})
 const runs=info.timings=[]
 for(const index of (params.get('part')||'372,424,476').split(',').map(Number)){
   const {scene}=await sample(index)
   await warm(scene)
   room.gpuSpeed=320
   room.relief=true
   room.update(scene,true)
   await until(()=>!room.probing&&!room.warming&&!room.busy&&!room.next&&!room.loadingGeometry)
   if(gpu!==room.renderer())throw Error('Failed motion warmup')
   const world=room.passGeo,dynamic=room.passDyn,p=room.packed.slice()
   if(!world.detail||!p[1084])throw Error('Missing linked data '+index)
   const grid=[557,314],out=[width,height]
   room.history.clear()
   p.set(grid,1020)
   room.history.write(p,scene,...out,gpu)
   const [w,h]=gpu.motionGrid(p,grid,out,'detail',+(params.get('size')||320))
   const rig=Array.from({length:3},(_,i)=>[1892+8*i,1893+8*i,1894+8*i]).flat()
   const lights=[53,...rig]
   const controls=[
     ['all',[]],['primary',[],0],['one',[],1],['two',[],2],['no lights',lights],
     ['dark primary',lights,0],['no practical',[53]],['sun',[53,...rig.slice(3)]],
     ['no beds',[1084]],['no temporal',[1033]],['again',[]]
   ]
   proof('Linked',index,w,h,p[53],world.ids.length,p[1032])
   room.lock()
   try{
     for(const [mode,slots,limit] of controls){
       const u=p.slice(),row=[]
       if(limit!=null)u[1032]=limit
       for(const slot of slots)u[slot]=0
       for(let i=0;i<9;i++){
         const t=now()
         await gpu.live(world,dynamic,u,w,h,scene)
         if(i>=2)row.push(now()-t)
       }
       const ms=row.toSorted((a,b)=>a-b)[3]
       runs.push({index,mode,ms,row,w,h,lights:p[53],beds:world.ids.length,rig:rig.map(i=>p[i]),limit:p[1032]})
     }
     proof('Timings',index,...runs.slice(-controls.length).map(x=>x.ms.toFixed(1)))
   }finally{room.unlock()}
 }
 exportReport()
}

// Differential cost of one *frozen* submitted packet. Disable a class
// of visibility candidates in a private copy of the tree. These are
// timings, never scene comparisons or candidate frames for publication.
async function componentCost(gpu,map){
 if(!gpu)throw Error('WebGPU required for submission costs')
 const name=params.get('part')||'plaza',scene=environmentMotion(name,map)(30).scene
 const state=buildCity(scene)
 const aspect=16/9,grid=[557,314],display=[width,height]
 const {geometry,dynamic,params:p}=costFrame(scene,{city:state,aspect,side:width,quick:true,instant:true,bounces:10})
 const world=costTree(geometry,scene,costFormats[0],true,true)
 if(!world.source||!world.traversal)throw Error('Expected split packet')
 const ready=()=>!room.probing&&!room.warming&&!room.busy&&!room.loadingGeometry
 await until(ready)
 room.lock()
 try{
   p.set(grid,1020)
   room.history.write(p,scene,...display,gpu)
   const [w,h]=gpu.motionGrid(p,grid,display,'auto')
   function skip(tree,filter){
     const data=tree.slice()
     let hidden=0
     for(let i=11;i<4+8*data[0];i+=8){
       const k=data[i]
       if(k&&filter(world.source[k+3],world.source[k+10])){data[i]=0;hidden++}
     }
     if(!hidden)throw Error('No such geometry')
     return data
   }
   const exclude=filter=>({...world,source:skip(world.source,filter),traversal:skip(world.traversal,filter)})
   const short=exclude((t,c)=>t===9&&c===129)
   const empty=new Float32Array(4)
   const modes=[
     ['all',world,dynamic],['no temporal',world,dynamic,[1033]],['no actors',world,empty],
     ['no beds',world,dynamic,[1084]],['no lamps',world,dynamic,[53]],
     ['no grass',short,dynamic],['no grass or lamps',short,dynamic,[53]],
     ['no grass or actors',short,empty],['no plants',short,dynamic,[1084]],
     ['city',short,empty,[1084,53]],['all again',world,dynamic]
   ]
   const runs=info.timings=[]
   proof('Frozen',name,w,h,p[53],geometry.ids?.length??0,p[1033])
   for(const [mode,g,d,slots=[]] of modes){
     const u=p.slice(),row=[]
     for(const slot of slots)u[slot]=0
     for(let i=0;i<13;i++){
       const t=now()
       await gpu.live(g,d,u,w,h,scene)
       if(i>=3)row.push(now()-t)
     }
     const ms=row.toSorted((a,b)=>a-b)[4]
     runs.push({name,mode,ms,row,w,h})
     proof('Cost',mode,ms.toFixed(1))
   }
 }finally{room.unlock()}
 exportReport()
}

// Read the application's resolved linear output and centre depth/identity,
// before film exposure or sharpening. No test shader or CPU reprojector.
function tapHistory(){
 const views=new WeakMap()
 const make=GPUDevice.prototype.createTexture,view=GPUTexture.prototype.createView
 const pass=GPUCommandEncoder.prototype.beginRenderPass
 let device,current
 GPUDevice.prototype.createTexture=function(options){
   if(['rgba16float','rg16float'].includes(options.format)){
     options={...options,usage:options.usage|GPUTextureUsage.COPY_SRC}
     device=this
   }
   return make.call(this,options)
 }
 GPUTexture.prototype.createView=function(...args){
   const v=view.apply(this,args)
   views.set(v,this)
   return v
 }
 GPUCommandEncoder.prototype.beginRenderPass=function(desc){
   if(desc.colorAttachments.length===2)current=desc.colorAttachments.map(x=>views.get(x.view))
   return pass.call(this,desc)
 }
 return {close(){
   GPUDevice.prototype.createTexture=make
   GPUTexture.prototype.createView=view
   GPUCommandEncoder.prototype.beginRenderPass=pass
 },async read(){
   const count=width*height
   if(!current?.[0]||current[0].width!==width||current[0].height!==height)throw Error('No matching resolve targets')
   const cmd=device.createCommandEncoder()
   const result=device.createBuffer({size:12*count,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
   current.forEach((texture,i)=>cmd.copyTextureToBuffer({texture},
     {buffer:result,bytesPerRow:(i?4:8)*width,offset:i*count*8},[width,height]))
   device.queue.submit([cmd.finish()])
   await result.mapAsync(GPUMapMode.READ)
   const floats=new Float16Array(result.getMappedRange())
   const c=document.createElement('canvas')
   c.width=width;c.height=height
   const ctx=c.getContext('2d'),image=ctx.createImageData(width,height)
   const grey=new Float32Array(count)
   const ids=new Uint16Array(floats.buffer,count*8,count*2).slice()
   for(let i=0;i<count;i++){
     let sum=0
     for(let j=0;j<3;j++){
       const r=floats[4*i+j],v=Math.sqrt(r/(.44+r))
       if(!Number.isFinite(v))throw Error('Non-finite resolve output')
       image.data[4*i+j]=v*255
       sum+=v*(j===1?.68:j===0?.24:.08)
     }
     image.data[4*i+3]=255
     grey[i]=sum
   }
   result.unmap()
   result.destroy()
   ctx.putImageData(image,0,0)
   return {grey,ids,jpeg:()=>c.toDataURL('image/jpeg',.94).split(',')[1]}
 }}
}
function motionDifference(reference,test,last){
 const a=reference.grey,b=test.grey
 let power=0,delta=0,center=0,edges=0,n=0,k=0,bias=0,tags=0,steps=0,contrast=0
 for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i++){
   const d=b[i]-a[i],e=Math.abs(d)
   delta+=e;bias+=d;power+=a[i]
   if(test.ids[2*i+1]!==reference.ids[2*i+1])tags++
   if(x>=3&&y>=3){
     steps+=Math.abs(a[i]-a[i-3])+Math.abs(a[i]-a[i-3*width])
     contrast+=Math.abs(b[i]-b[i-3])+Math.abs(b[i]-b[i-3*width])
   }
   if(Math.abs(x+.5-width*.5)<width*.1&&Math.abs(y+.5-height*.5)<height*.1){
     center+=e;n++
   }
   if(x<width*.13||y<height*.13||x>width*.87||y>height*.87){edges+=e;k++}
 }
 let flicker=0
 if(last)for(let i=0;i<a.length;i++)flicker+=Math.abs(b[i]-a[i]-last[1][i]+last[0][i])
 return {mae:delta/a.length,bias:bias/a.length,light:power/a.length,center:center/n,edge:edges/k,
   temporal:flicker/a.length,identity:tags/a.length,contrast:contrast/steps}
}
// Compare moving previews at the same absolute simulation times with a
// new native-resolve reference. Limit the increase over normal sampling
// to .012 average, .006 centre, .017 edges and .015 motion error. Never
// count an interpolated presentation or an old frame as a rendered sample.
async function motionQuality(gpu,map){
 if(!gpu)throw Error('WebGPU required for motion quality')
 const frames=info.quality=[]
 const modes=['native','standard','uniform','budget']
 const tap=tapHistory()
 const size=+(params.get('size')||368),errors=[]
 room.lock()
 try{
   gpu.releaseFilm()
   for(const key of params.get('part')?.split(',')||['plaza','ankle','bank','wind','corolla','marine']){
     const motion=environmentMotion(key,map)
     const city=buildCity(motion(30).scene)
     const tests={}
     for(const mode of modes){
       room.history.clear()
       let pair
       for(let i=0;i<5;i++){
         const scene=motion(28+i*.5).scene
         const {geometry,dynamic,params:p}=costFrame(scene,{city,aspect:16/9,side:width,quick:true,instant:true,bounces:10})
         const world=costTree(geometry,scene,costFormats[0],true,true)
         const side=mode==='native'?width:mode==='uniform'?size:557
         const grid=[side,Math.ceil(side*height/width)]
         p.set(grid,1020)
         room.history.write(p,scene,width,height,gpu,1000+i*1000/60)
         const [w,h]=gpu.motionGrid(p,grid,[width,height],mode==='native'?'native':'detail',mode==='budget'?size:side)
         await gpu.live(world,dynamic,p,w,h,scene)
         if(i<3)continue
         const frame=await tap.read()
         if(mode==='native'){
           tests[i]=frame
           if(i===4)frames.push({key,mode,w,h,jpeg:frame.jpeg()})
           continue
         }
         const result=motionDifference(tests[i],frame,pair)
         pair=[tests[i].grey,frame.grey]
         if(i<4)continue
         const row={key,mode,w,h,...result,jpeg:frame.jpeg()}
         frames.push(row)
         if(mode==='standard')tests.base=row
         if(mode==='budget'){
           const before=tests.base
           if(w*h>before.w*before.h*.65)errors.push(key+' work')
           for(const [field,limit] of Object.entries({mae:.012,center:.006,edge:.017,temporal:.015})){
             if(row[field]>before[field]+limit)errors.push(key+' '+field)
           }
           if(Math.abs(row.bias)>.004)errors.push(key+' exposure')
         }
       }
     }
     proof('Reconstruction',key,...frames.slice(-3).map(x=>[x.w,x.h,x.mae.toFixed(5),x.center.toFixed(5)].join('/')))
   }
 }finally{tap.close();room.unlock()}
 exportReport(!errors.length)
 if(errors.length)throw Error(errors.join(', '))
}

async function run(){
 if(params.get('test')==='shutter')return shutterCost()
 if(params.get('test')==='stripes')return parity(true)
 if(params.get('test')==='preview')return parity()
 if(params.get('test')==='loss')return loss()
 const [,map]=await Promise.all([room.init(),fetch('./locations/seattle.json').then(r=>r.json())])
 attachMap('seattle',map)
 const region=pierWorld(cosmos(8322))
 const scene=setLocation(walkStreet('seattle','Seattle waterfront'),region)
 scene.seed=region.seed
 lightScene(scene)
 room.update(scene,true)
 await until(()=>!room.probing&&!room.loadingGeometry&&!room.busy&&info.firstMs!=null&&(!room.renderer()||info.firstGPUMs!=null))
 const gpu=room.renderer()
 if(!gpu&&room.backend!=='cpu')throw Error('WebGPU unavailable during measurements '+room.reason)
 info.backend=gpu?.label||'CPU'
 info.adapter=gpu?.name||lensKernel(room.previewAssets.module)
 info.coldMs=now()-begin
 info.profile=room.profile
 proof('Cold start',info.adapter,Math.round(info.firstMs),Math.round(info.coldMs),room.frame)
 if(params.get('test')==='density')return densityTest(scene)
 if(params.get('test')==='beams')return beams(gpu)
 if(params.get('test')==='quality')return motionQuality(gpu,map)
 if(params.get('test')==='point')return pointFilm(gpu)
 if(params.get('test')==='motionFilm')return motionFilm(gpu,map)
 if(params.get('test')==='linkedQuality')return linkedQuality(gpu)
 if(params.get('test')==='linked')return linkedCost(gpu)
 if(params.get('test')==='components')return componentCost(gpu,map)
 if(params.get('test')==='environment')return follow(gpu,map)
 if(params.get('test')==='follow')return follow(gpu)
 const possible=()=>[room.viewBytes,room.gpu?.memory().totalBytes||0,room.viewCount]
 for(pass=1;pass<=6;pass++){
   const controller=new AbortController()
   const walk=await walkTest(room,controller.signal,memory)
   walk.replay=walk.replay?.replace(/^file:.*?\?/,'?')
   walk.residency=possible()
   if(walk.host?.prepareMs)proof('Host p50 prepare / submit / fence / estimated ms, plants',
     ...['prepareMs','submitMs','fenceMs','costMs','beds'].map(key=>walk.host[key][0]))
   info.walks.push(walk)
   proof('Walk',pass,...[walk.fps,walk.medianMs,walk.p95,walk.p99].map(x=>x.toFixed(2)),
      walk.median.w+'×'+walk.median.h,'→',walk.median.size.join('×'),walk.residency)
   settle={start:now()}
   await until(()=>!settle,240000)
   if(pass>=3&&info.walks.slice(-3).every(x=>String(x.residency)===String(walk.residency)))break
 }
 exportReport()
}
function exportReport(passed=true){
 info.heapAfter=performance.memory?.usedJSHeapSize??null
 const result=new Blob([JSON.stringify(info)],{type:'application/json'})
 proof('Peak bytes',JSON.stringify(info.peak),info.workers,'workers')
 proof(passed?'PASS':'Failed proof',result.size)
 if(params.has('save')){
   const link=document.createElement('a')
   link.download='lumen-performance-'+info.backend+'.json'
   link.href=URL.createObjectURL(result)
   link.click()
 }
}
const begin=now()
try{await run()}catch(e){proof('FAIL',e.message,e.stack)}
