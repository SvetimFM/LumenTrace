import {filmWay} from './eyes-film.js?v=a24778a34563'
import {airAt,heatSpan} from './heat.js?v=a24778a34563'
import {callWay} from './waves.js?v=a24778a34563'
import {preparePlants} from './plant-stream.js?v=a24778a34563'
import {fixedShutter} from './shutter.js?v=a24778a34563'
import {detectorDetail,pinhole} from './zoom.js?v=a24778a34563'
import {printBlob,printURL,canvasHolds} from './photograph.js?v=a24778a34563'
import {lightsOf} from './gain-map.js?v=a24778a34563'
import {ready} from './highlights.js?v=a24778a34563'
import {frameAspect,frameSize,nativeFrame,native} from './gate.js?v=a24778a34563'
import {photoMemory} from './device.js?v=a24778a34563'
import {prepareLight,prepareTables,shutterRevision} from './residency.js?v=a24778a34563'
import {observe} from './observation.js?v=a24778a34563'
import {specimenInfo} from './specimen.js?v=a24778a34563'
import {sceneFrame,primaryTree} from './scene-frame.js?v=a24778a34563'
import {trackedInfo} from './surface-frame.js?v=a24778a34563'
import {sceneReadout,irisLabel} from './readout.js?v=a24778a34563'
import {dimensions,passes,stripPixels,opaqueDistrict,sectionOnly} from './transport.js?v=a24778a34563'
import {reconstruct,counted} from './world.js?v=a24778a34563'
import {resolveDistrict} from './stream.js?v=a24778a34563'

export {dimensions}
// One output pixel per photosite, in a file this device can develop. A phone
// may lack the memory and some browsers cap a canvas. Keep the whole frame
// and step down to the largest size of the same shape that both can hold.
function sensorFrame(room,s){
 const bytes=photoMemory(room.profile)
 let size=nativeFrame(s,room.aspect,{bytes})
 for(const pixels of [2**24,2**23])if(!canvasHolds(...size))size=nativeFrame(s,room.aspect,{bytes,pixels})
 return size
}
// What Auto means without a GPU: a size this scene exposes in reasonable
// time. The finder has no part in it, or a small window took small photos.
const processorSide=({scene,geometry,detail})=>scene?.type===6||!geometry?1280:detail==='fast'?768:1050
// The shutter records the whole sensor, also when the finder fills the window.
export function resolution(room,spec,s=room.scene){
 const device=room.renderer?room.renderer():room.gpu;
 const gpu=!!(room.backend!=='cpu'&&!room.photoFailed&&!room.rayError&&device&&!device.lost);
 const autoN=gpu?32:room.scene?.type>=7?16:room.geometry?room.scene.shutter>.05?8:4:room.scene?.type===1?12:8;
 const whole=spec.side===native&&sensorFrame(room,s)
 const side=whole?Math.max(...whole):spec.side||(gpu?1920:processorSide(room))
 return {side,size:whole||frameSize(s,room.aspect,side),n:spec.n||autoN,gpu,device:gpu?device:null}
}
async function prepareGPU(room,params,geo,dynamic,device,w,h,sequence,first,sky){
 // The device makes the relief of a slide itself.
 const prepared=params[1324]===11&&!sectionOnly(params)?{params:params.slice()}:await prepareTables(room,params,geo,dynamic,w,h,device.liveCaustics,sky)
 return device.photo(prepared,geo,dynamic,sequence?{sequence,first,w,h:sequence.rows||h}:null)
}
function cpu(room,params,geo,dynamic){
 room.ensureWorkers?.();
 const workers=room.team;
 const rev=shutterRevision();
 function setup(w){
   room.syncWorld(w,geo,dynamic);w.rev=rev;w.postMessage({setup:true,rev,pack:params})
 }
 for(const w of workers)setup(w)
 let lighting
 return {
  dispose(){},
  async band(w,h,top,height,n,progress,check,start=0){
    if(params[1]===4&&workers.length>1){
      check()
      await (lighting??=prepareLight(room,params,rev,()=>{check();return true}))
    }
    const sum=new Float32Array(w*height*3);
    const per=Math.max(1,Math.min(Math.ceil(height/(workers.length*2)),Math.floor(13000/w)));
    let next=0;
    const run=async worker=>{
      while(next<height){
        const offset=next,rows=Math.min(height-next,per);next+=rows;
        const batch=Math.max(1,Math.min(8,Math.floor(18000/(w*rows))));
        for(const {sample:first,count} of passes(n,batch)){
          check();
          const task={w,h,y:top+offset,rows,sample:start+first,batch:count,rev}
          let pixels
          // Never advance the sample index or accumulate a failed strip.
          // Surviving lanes can accept requests while completing their own.
          for(let retries=0;!pixels;retries++){
            if(!workers.includes(worker))worker=workers[0]
            if(!worker)throw Error('No lens workers available')
            if(worker.rev!==rev)setup(worker)
            try{({pixels}=await room.request(worker,task))}
            catch(error){
              if(!error.workerLost||retries>6)throw error
              check()
            }
          }
          let i=w*offset*3;
          for(let j=0;j<pixels.length;j++)sum[i++]+=pixels[j];
          progress(rows*w*count)
        }
      }
    };
    const result=await Promise.allSettled([...workers].map(run)),failure=result.find(r=>r.status==='rejected');
    if(failure)throw failure.reason;
    return sum
  }
 }
}
// What a picture says about its place and about the probe behind it.
export function information(scene,w,h){
 const info=scene.specimen?specimenInfo(scene.specimen,w/h):
   trackedInfo(scene,scene.inspect??{site:scene.observedSite,field:scene.observedField,name:scene.observedName})
 if(!info)return info
 const {line,measured,mapped=[],inferred}=sceneReadout(scene,{w,h})
 return {...info,probe:line,measured,mapped,inferred}
}

export function recordSensor(rgb,w,h,scene,choice,signal,composite='',reusable=null){
 const s={}
 for(const key of ['type','seed','auto','ev','iso','sensor','lens','optic','stop','shutter','focus','polar','film','wb','alt','profile'])s[key]=scene[key]
 if(detectorDetail(scene))s.inspect={deep:pinhole(scene.inspect),ratio:scene.inspect.ratio,...(scene.inspect.base?{tracked:true}:{}),...(scene.inspect.meter===undefined?{}:{meter:scene.inspect.meter})}
 if(scene.specimen)s.specimen=scene.specimen
 s.counted=counted(scene,w/h)
 s.eyes=filmWay(scene)
 if(s.eyes)s.eyesPalette=scene.eyesPalette
 if(s.eyes===1)s.eyesFilm=heatSpan(scene)
 if(s.eyes===8)s.eyesCall=callWay(scene,airAt(scene))
 s.iris=irisLabel(scene)
 const info=information(scene,w,h)
 if(info){s.observation=info;s.scienceModel=info.science}
 const options={spectral:!!choice.spectral,coating:choice.coating||0,raw:choice.raw??1,lights:!!choice.lights}
 return new Promise((resolve,reject)=>{
   signal.throwIfAborted()
   const worker=reusable?.worker||new Worker('./sensor-worker.js?v=a24778a34563',{type:'module'})
   if(reusable)reusable.worker=worker
   const abort=()=>finish(signal.reason)
   function finish(error,data){
     signal.removeEventListener('abort',abort)
     worker.onmessage=worker.onerror=null
     if(!reusable)worker.terminate()
     if(error)reject(error)
     else resolve(data)
   }
   signal.addEventListener('abort',abort,{once:true})
   worker.onmessage=({data})=>finish(data.error?Error(data.error):null,data)
   worker.onerror=e=>finish(Error(e.message||'Sensor worker stopped'))
   try{worker.postMessage({rgb,w,h,s,options,composite},[rgb.buffer])}
   catch(error){finish(error)}
 })
}

export async function capture(room,choice,signal,report,benchmark=false){
 const started=performance.now()
 if(room.chart?.task)await room.chart.task
 signal.throwIfAborted()
 const s=room.scene,spec=resolution(room,choice);

 const check=()=>{if(signal.aborted)throw new DOMException('Stopped','AbortError')};
 // A cold pipeline can take much longer than the first WASM preview.
 // Freeze input, but keep the worker queue advancing until the GPU can
 // actually expose the photo. Cancellation must not wait on the driver.
 check();
 const pipeline=spec.gpu&&!benchmark&&!room.device&&room.packed&&spec.device.compiling?.(room.geometry,room.packed);
 if(pipeline&&(room.next?.quick??room.quick))room.update(s);
 room.lock(!!pipeline);
 try{
  if(pipeline){
    const [w,h]=spec.size;
    let abort;
    try{
      report({status:'Compiling WebGPU',backend:'WebGPU',done:0,total:w*h*spec.n,n:spec.n,w,h,seconds:0});
      check();
      await Promise.race([pipeline,new Promise((_,reject)=>{
        abort=()=>reject(new DOMException('Stopped','AbortError'));
        signal.addEventListener('abort',abort,{once:true})
      })])
    }catch(error){
      check();
      spec.gpu=false;room.reason=String(error.message).slice(0,180);room.photoFailed=true;room.feedback('device')
    }finally{
      if(abort)signal.removeEventListener('abort',abort);
      room.lock()
    }
    check()
  }
   // Keep the tracer's rate comparable. Time the entire still separately,
   // including preparation, worker startup, DNG and browser encoding.
   const prepared=performance.now(),timing=benchmark?null:{}
   const result=await exposeFrame(room,choice,signal,report,{benchmark,spec,timing})
   if(benchmark)return result
   const {canvas:c,stats,raw}=result
   const {w,h,n,backend}=stats,developed=performance.now()
   try{
     report({status:'Encoding',backend,w,h,n,done:w*h*n,total:w*h*n,seconds:(developed-started)/1000})
     signal.throwIfAborted()
     const url=await printURL(c,stats.observation,.974)
     signal.throwIfAborted()
     const png=choice.png?await printBlob(c,stats.observation,'image/png'):null
     signal.throwIfAborted()
     const finish=performance.now()
     stats.timing={prepare:(prepared-started)/1000,expose:(timing.exposed-prepared)/1000,
       develop:(developed-timing.exposed)/1000,encode:(finish-developed)/1000,total:(finish-started)/1000}
     return {stats,url,raw,...(png?{png}:{})}
   }finally{c.width=c.height=1}
 }finally{room.unlock()}
}

// The caller holds the shutter lock. A film can reuse its canvas, private
// district mesh and sensor worker across frames, without a JPEG round trip.
export async function traceLinear(room,choice,signal,report,film){
  const {scene:s=room.scene,benchmark=false,canvas}=film
  const spec=film.spec||resolution(room,choice,s);
  let gpu=spec.gpu,attempt=0;
  const check=()=>signal.throwIfAborted()
  const ar=canvas?canvas.width/canvas.height:frameAspect(s,room.aspect);
  check()
  // Geometry stops gaining detail at a 4K grid. A native frame shows the
  // same models with finer edges, so its scene still fits in memory.
  const side=film.side??Math.max(Math.min(3840,spec.side),room.physicalSide||room.displaySide||1440);
  let city=film.city??(s.orbitProjection?film.projection?.city:room.city);
  if(!benchmark&&!opaqueDistrict(s))city=await resolveDistrict(s,city,signal,film.ground)
  if(s.orbitProjection)city??=room.projection?.city
  film.city=city
  if(!room.plantFallback){
    try{await preparePlants(s,city,ar,signal,side)}
    catch(error){
      check()
      room.plantFallback=true
      console.warn('Preparing plant geometry locally',error)
    }
    check()
  }
  const {geometry,dynamic,params,request}=sceneFrame(s,{city,projection:film.projection??room.projection,side,aspect:ar,portrait:room.portraitMap,
    bounces:choice.bounces??10,spectral:choice.spectral,samples:spec.n,instant:film.instant})
  // A measured result is only valid for the tested frame, transport limit and device.
  const key=!canvas&&s.type===6?JSON.stringify([s,city?.view?.key,room.aspect,spec.device?.label,params[1032]]):null;
  const useFull=!benchmark&&key&&room.treeChoice?.key===key&&room.treeChoice.full;

  const geo=useFull?geometry:primaryTree(s,geometry,!gpu||!!spec.device?.splitBVH);
  for(;;){
    check();let engine;
    const [w,h]=canvas?[canvas.width,canvas.height]:benchmark?dimensions(ar,gpu?640:304):spec.size;
    const n=benchmark?gpu?8:3:film.count??spec.n;
    const total=w*h*n,backend=gpu?spec.device.label||'WebGPU':'WASM';
    let done=0,start=performance.now(),last=0,baseline=0;
    const send=(status,force=false)=>{
      const t=performance.now();
      if(force||t-last>80){last=t;report({status,backend,done,total,n,w,h,seconds:(t-start)/1000})}
    };
    send(attempt?'GPU interrupted · switching to WASM':'Preparing '+backend,true);
    check();
    try{
      const stride=Math.max(1,Math.floor((gpu?stripPixels:131072)/w)-2);
      // Test on one frozen frame. The baseline uses the complete centre-ordered tree.
      if(benchmark&&s.type===6){
        const full=gpu?await prepareGPU(room,params,geometry,dynamic,spec.device,w,h):cpu(room,params,geometry,dynamic);
        try{
          await full.band(w,h,0,Math.min(10,h),1,()=>{},check);
          check();start=performance.now();send('Full tree',true);
          for(let y=0;y<h;y+=stride){
            const stop=Math.min(h,y+stride),top=Math.max(0,y-1),rows=Math.min(h,stop+1)-top;
            await full.band(w,h,top,rows,n,count=>{done+=count*(stop-y)/rows;send('Full tree')},check)
          }
          baseline=(performance.now()-start)/1000;done=0;check()
        }finally{full.dispose()}
      }
      engine=gpu?await prepareGPU(room,params,geo,dynamic,spec.device,w,h,film.sequence,film.first,film.skyPacket):cpu(room,params,geo,dynamic);
      check();
      if(benchmark)await engine.band(w,h,0,Math.min(10,h),1,()=>{},check);
      start=performance.now();send('Tracing',true);
      const slice=gpu&&film.sequence?.rows
      let linear=benchmark||engine.resident&&!slice?null:film.sum?film.sum.open(w*h*3,attempt):new Float32Array(w*h*3);
      if(slice){
        if(!engine.resident)throw Error('Shutter rows lost their film')
        const base=film.sequence.top*w*3
        const target=linear.subarray(base,base+slice*w*3)
        await engine.band(w,slice,0,slice,n,count=>{done+=count;send('Tracing')},check,film.first,target)
      }
      // Only a per-band filter needs a neighbour. A shutter filters the
      // complete linear sum once, after every time sample has arrived.
      // With only the first rows on the device, map every other
      // strip directly into the host sum. Never add those rows twice.
      const target=engine.held?linear:null
      const edge=!film.unfiltered&&!s.specimen&&n>1&&n<32?1:0
      for(let y=0;!slice&&y<h;){
        check()
        const stop=engine.resident?h:!y&&engine.held?engine.held:Math.min(h,y+stride)
        const top=Math.max(0,y-edge),rows=Math.min(h,stop+edge)-top
        const update=count=>{done+=count*(stop-y)/rows;send('Tracing')}
        const sum=await engine.band(w,h,top,rows,n,update,check,film.first||0,target)
        if(engine.resident)linear=sum
        else if(!benchmark&&!target){
          const band=film.unfiltered?sum:reconstruct(sum,w,rows,n,s)
          if(film.sum)film.sum.add(band,(y-top)*w*3,y*w*3,stop*w*3,n)
          else for(let i=(y-top)*w*3,j=y*w*3;j<stop*w*3;i++,j++)linear[j]=band[i]/n
        }
        y=stop
      }
      check();const seconds=(performance.now()-start)/1000;
      const stats={w,h,n,bounces:params[1032],backend,seconds,rate:total/1e6/Math.max(seconds,.001),fallback:!!attempt,
        reason:(attempt?room.reason:'')||(!gpu&&room.backend!=='cpu'?room.reason:'')||undefined,
        ...(s.specimen||s.inspect?.field||s.observedSite?{observation:information(s,w,h)}:{})};
      if(benchmark){
        const relative=baseline/Math.max(seconds,.001);
        if(key&&!attempt)room.treeChoice={key,full:relative<1};
        return {...stats,relative,rate:Math.max(stats.rate,baseline?total/1e6/baseline:0)}
      }
      const engineResident=!!engine.resident
      engine.dispose();engine=null
      return {stats,linear,request,resident:engineResident}
    }catch(error){
      check();if(!gpu||attempt||error.name==='RangeError'||done>=total)throw error;
      spec.gpu=gpu=false;attempt++;room.reason=String(error.message).slice(0,180);room.photoFailed=true;room.feedback('device');
    }finally{engine?.dispose()}
  }
}

// Linear film sequences share the still tracer and its GPU fallback.
export {prepareGPU,cpu}

// Every instant of a shutter adds to one sum. A second copy per instant
// would not fit beside a native frame. The arithmetic is that of whole
// frames: the mean of a stratum in single precision, times its samples.
function shutterSum(){
 let data,channel
 return {
   open(length,restart){
     if(restart)data?.fill(0)
     return data??=new Float32Array(length)
   },
   add(band,i,j,end,count){
     const step=channel==null?1:3,first=channel??0
     for(i+=first,j+=first;j<end;i+=step,j+=step)data[j]+=count*Math.fround(band[i]/count)
   },
   use(part){channel=part.channel},
   clear(){data?.fill(0)}
 }
}
// Expose a single shutter. The camera and world may have different rates.
// Each stratum owns a disjoint part of the same pixel sequence. Filter,
// sensor simulation, demosaic and print development only run once.
export async function traceShutter(room,choice,signal,report,film){
 const {scene:s=room.scene,canvas,exposureAt}=film
 const spec=film.spec??resolution(room,choice,s)
 const n=spec.n
 const open=!film.benchmark&&n>1&&s.shutter>0
 const shutter=!open?null:exposureAt?await exposureAt(s.shutter,n):fixedShutter(s,room.scene,n)
 let stats,linear,request
 if(!shutter){
   const result=await traceLinear(room,choice,signal,report,film)
   if(film.benchmark)return result
   ;({stats,linear,request}=result)
 }else{
   const first=performance.now()
   const channels=shutter[0].channel!=null
   // Only consecutive, equally weighted RGB samples can append directly
   // to the same sum. Trichrome flashes and independent partial strips
   // retain their channel weights and bounded staging buffers.
   let sequence=spec.gpu&&shutter.length===n&&shutter.every((p,i)=>p.first===i&&p.count===1&&p.channel==null)?
     {count:n}:null
   // Only a closed studio recipe can be replayed once for each
   // range of rows. A moving camera callback, custom solver or
   // external asset can have side effects, so always call it once.
   const [w,h]=canvas?[canvas.width,canvas.height]:spec.size
   let span=sequence&&!exposureAt&&s.type<6&&s.setupId==null&&!s.orbitProjection&&!s.specimen&&
     !s.inspect&&!s.journal&&!s.experiment&&spec.device.shutterSpan?.(w,h,n)||0
   let runs=span?Math.ceil(h/span):1
   const sum=shutterSum(),skyPacket={}
   let restart
   for(let step=0;step<runs*shutter.length;step++){
     const index=step%shutter.length,top=Math.floor(step/shutter.length)*span
     if(span&&!index)sequence={count:n,sensor:h,top,rows:Math.min(span,h-top)}
     const part=shutter[index]
     signal.throwIfAborted()
     sum.use(part)
     const {count,first:offset,resolve}=part
     const sample={...film,...part,...(resolve?await resolve():{}),spec,sequence,sum,skyPacket,unfiltered:true}
     const frame=await traceLinear(room,choice,signal,p=>{
       const area=p.w*p.h
       // Durations and sample counts must use the same time origin.
       const done=channels?(area*n*index+p.done)/3:
         span&&spec.gpu?w*(top*n+sequence.rows*offset)+p.done:area*offset+p.done
       report({...p,n,total:area*n,seconds:(performance.now()-first)/1000,done})
     },sample)
     if(!resolve)film.city=sample.city
     if(frame.stats.fallback){sequence=null;span=0;runs=1}
     if(frame.stats.fallback&&step){
       // A complete device exposure is the unit of recovery. This also
       // discards a partial trichrome negative. Re-evaluate the original
       // trajectory in order, keeping sample indices and times identical.
       restart=frame.stats.reason
       stats=linear=null
       sum.clear()
       step=-1
       continue
     }
     if(!stats){
       stats={...frame.stats,n,shutterSamples:shutter.length}
       if(restart!=null)Object.assign(stats,{fallback:true,reason:restart})
       request=observe(s,{...frame.request.budget,aspect:stats.w/stats.h})
     }
     linear=frame.linear
   }
   if(!film.unfiltered)linear=reconstruct(linear,stats.w,stats.h,n,s,linear)
   for(let j=0;j<linear.length;j++)linear[j]/=n
   stats.seconds=(performance.now()-first)/1000
   stats.rate=stats.w*stats.h*n/1e6/Math.max(stats.seconds,.001)
   const info=information(s,stats.w,stats.h)
   if(info)stats.observation=info
   else delete stats.observation
 }
 return {stats,linear,request}
}
export async function exposeFrame(room,choice,signal,report,film){
 const result=await traceShutter(room,choice,signal,report,film)
 if(film.timing)film.timing.exposed=performance.now()
 if(film.benchmark)return result
 const {scene:s=room.scene,canvas}=film
 const {stats,linear,request}=result
 const {w,h,n,backend}=stats
 report({status:'Developing',backend,w,h,n,done:w*h*n,total:w*h*n,seconds:stats.seconds})
 signal.throwIfAborted()
 film.readLinear?.(linear,request)
 const {pixels,raw,clip,profile,lights}=await recordSensor(linear,w,h,s,{...choice,lights:!canvas&&ready.photos},signal,'',canvas?film:null)
 signal.throwIfAborted()
 Object.assign(stats,{clip,stops:profile.stops,airy:profile.airy,spectral:!!choice.spectral,coating:choice.coating||0})
 const c=canvas||document.createElement('canvas')
 if(!canvas){c.width=w;c.height=h}
 c.getContext('2d',{alpha:false}).putImageData(new ImageData(pixels,w,h),0,0)
 if(lights)lightsOf.set(c,lights)
 return {stats,canvas:c,raw,request}
}
