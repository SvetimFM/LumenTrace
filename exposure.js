import {preparePlants} from './plant-stream.js?v=5e3975753feb'
import {fixedShutter} from './shutter.js?v=5e3975753feb'
import {detectorDetail,pinhole} from './zoom.js?v=5e3975753feb'
import {printBlob,printURL} from './photograph.js?v=5e3975753feb'
import {prepareLight,prepareTables,shutterRevision} from './residency.js?v=5e3975753feb'
import {observe} from './observation.js?v=5e3975753feb'
import {specimenInfo} from './specimen.js?v=5e3975753feb'
import {sceneFrame,primaryTree} from './scene-frame.js?v=5e3975753feb'
import {trackedInfo} from './surface-frame.js?v=5e3975753feb'
import {dimensions,passes,opaqueDistrict} from './transport.js?v=5e3975753feb'
import {reconstruct} from './world.js?v=5e3975753feb'
import {resolveDistrict} from './stream.js?v=5e3975753feb'

export {dimensions}
export function resolution(room,spec){
 const device=room.renderer?room.renderer():room.gpu;
 const gpu=!!(room.backend!=='cpu'&&!room.photoFailed&&device&&!device.lost);
 const autoN=gpu?32:room.scene?.type>=7?16:room.geometry?room.scene.shutter>.05?8:4:room.scene?.type===1?12:8;
 return {side:spec.side||(gpu?1920:Math.min(1280,room.photoSide||room.full||1024)),n:spec.n||autoN,gpu,device:gpu?device:null}
}
async function prepareGPU(room,params,geo,dynamic,device,w,h,sequence,first){
 const prepared=await prepareTables(room,params,geo,dynamic,w,h,device.liveCaustics)
 return device.photo(prepared,geo,dynamic,sequence?{sequence,first,w,h}:null)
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
const information=(scene,aspect)=>scene.specimen?specimenInfo(scene.specimen,aspect):
  trackedInfo(scene,scene.inspect??{site:scene.observedSite,field:scene.observedField,name:scene.observedName})

export function recordSensor(rgb,w,h,scene,choice,signal,composite='',reusable=null){
 const s={}
 for(const key of ['type','seed','auto','ev','iso','sensor','lens','optic','stop','shutter','focus','polar','film','wb','alt','profile'])s[key]=scene[key]
 if(detectorDetail(scene))s.inspect={deep:pinhole(scene.inspect),ratio:scene.inspect.ratio,...(scene.inspect.base?{tracked:true}:{}),...(scene.inspect.meter===undefined?{}:{meter:scene.inspect.meter})}
 if(scene.specimen)s.specimen=scene.specimen
 const info=information(scene,w/h)
 if(info){s.observation=info;s.scienceModel=info.science}
 const options={spectral:!!choice.spectral,coating:choice.coating||0,raw:choice.raw??1}
 return new Promise((resolve,reject)=>{
   signal.throwIfAborted()
   const worker=reusable?.worker||new Worker('./sensor-worker.js?v=5e3975753feb',{type:'module'})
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
 if(room.chart?.task)await room.chart.task
 signal.throwIfAborted()
 const s=room.scene,spec=resolution(room,choice);

 const check=()=>{if(signal.aborted)throw new DOMException('Stopped','AbortError')};
 const ar=room.aspect;
 // A cold pipeline can take much longer than the first WASM preview.
 // Freeze input, but keep the worker queue advancing until the GPU can
 // actually expose the photo. Cancellation must not wait on the driver.
 check();
 const pipeline=spec.gpu&&!benchmark&&!room.device&&room.packed&&spec.device.compiling?.(room.geometry,room.packed);
 if(pipeline&&(room.next?.quick??room.quick))room.update(s);
 room.lock(!!pipeline);
 try{
  if(pipeline){
    const [w,h]=dimensions(ar,spec.side);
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
   const result=await exposeFrame(room,choice,signal,report,{benchmark,spec})
   if(benchmark)return result
   const {canvas:c,stats,raw}=result
   const url=await printURL(c,stats.observation,.974)
   const png=choice.png?await printBlob(c,stats.observation,'image/png'):null
   c.width=c.height=1;signal.throwIfAborted()
   return {stats,url,raw,...(png?{png}:{})}
 }finally{room.unlock()}
}

// The caller holds the shutter lock. A film can reuse its canvas, private
// district mesh and sensor worker across frames, without a JPEG round trip.
export async function traceLinear(room,choice,signal,report,film){
  const {scene:s=room.scene,benchmark=false,canvas}=film
  const spec=film.spec||resolution(room,choice);
  let gpu=spec.gpu,attempt=0;
  const check=()=>signal.throwIfAborted()
  const ar=canvas?canvas.width/canvas.height:room.aspect;
  check()
  const side=film.side??Math.max(spec.side,room.physicalSide||room.displaySide||1440);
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
    const [w,h]=canvas?[canvas.width,canvas.height]:dimensions(ar,benchmark?gpu?640:304:spec.side);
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
      const stride=Math.max(1,Math.floor((gpu?196608:131072)/w)-2);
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
      engine=gpu?await prepareGPU(room,params,geo,dynamic,spec.device,w,h,film.sequence,film.first):cpu(room,params,geo,dynamic);
      check();
      if(benchmark)await engine.band(w,h,0,Math.min(10,h),1,()=>{},check);
      start=performance.now();send('Tracing',true);
      let linear=benchmark||engine.resident?null:new Float32Array(w*h*3);
      // Only a per-band filter needs a neighbour. A shutter filters the
      // complete linear sum once, after every time sample has arrived.
      const span=engine.resident?h:stride
      for(let y=0;y<h;y+=span){
        check();const stop=Math.min(h,y+span),edge=!film.unfiltered&&n<32?1:0,top=Math.max(0,y-edge),rows=Math.min(h,stop+edge)-top;
        const sum=await engine.band(w,h,top,rows,n,count=>{done+=count*(stop-y)/rows;send('Tracing')},check,film.first||0);
        if(engine.resident)linear=sum
        else if(!benchmark){
          const band=film.unfiltered?sum:reconstruct(sum,w,rows,n,s)
          for(let i=(y-top)*w*3,j=y*w*3;j<stop*w*3;i++,j++)linear[j]=band[i]/n
        }
      }
      check();const seconds=(performance.now()-start)/1000;
      const stats={w,h,n,bounces:params[1032],backend,seconds,rate:total/1e6/Math.max(seconds,.001),fallback:!!attempt,
        reason:(attempt?room.reason:'')||(!gpu&&room.backend!=='cpu'?room.reason:'')||undefined,
        ...(s.specimen||s.inspect?.field||s.observedSite?{observation:information(s,ar)}:{})};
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

// Expose a single shutter. The camera and world may have different rates.
// Each stratum owns a disjoint part of the same pixel sequence. Filter,
// sensor simulation, demosaic and print development only run once.
export async function traceShutter(room,choice,signal,report,film){
 const {scene:s=room.scene,canvas,spec=resolution(room,choice),exposureAt}=film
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
   const sequence=spec.gpu&&shutter.length===n&&shutter.every((p,i)=>p.first===i&&p.count===1&&p.channel==null)?
     {count:n}:null
   let restart
   for(let index=0;index<shutter.length;index++){
     const part=shutter[index]
     signal.throwIfAborted()
     const {count,first:offset,resolve}=part
     const sample={...film,...part,...(resolve?await resolve():{}),spec,sequence,unfiltered:true}
     const frame=await traceLinear(room,choice,signal,p=>{
       const area=p.w*p.h
       report({...p,n,total:area*n,done:channels?(area*n*index+p.done)/3:area*offset+p.done})
     },sample)
     if(!resolve)film.city=sample.city
     if(frame.stats.fallback&&index){
       // A complete device exposure is the unit of recovery. This also
       // discards a partial trichrome negative. Re-evaluate the original
       // trajectory in order, keeping sample indices and times identical.
       restart=frame.stats.reason
       stats=linear=null
       index=-1
       continue
     }
     if(!stats){
       stats={...frame.stats,n,shutterSamples:shutter.length}
       if(restart!=null)Object.assign(stats,{fallback:true,reason:restart})
       request=observe(s,{...frame.request.budget,aspect:stats.w/stats.h})
     }
     if(frame.resident){
       linear=frame.linear
       continue
     }
     linear??=new Float32Array(frame.linear.length)
     for(let j=part.channel??0;j<linear.length;j+=channels?3:1)linear[j]+=count*frame.linear[j]
   }
   if(!film.unfiltered)linear=reconstruct(linear,stats.w,stats.h,n,s)
   for(let j=0;j<linear.length;j++)linear[j]/=n
   stats.seconds=(performance.now()-first)/1000
   stats.rate=stats.w*stats.h*n/1e6/Math.max(stats.seconds,.001)
   const info=information(s,stats.w/stats.h)
   if(info)stats.observation=info
   else delete stats.observation
 }
 return {stats,linear,request}
}
export async function exposeFrame(room,choice,signal,report,film){
 const result=await traceShutter(room,choice,signal,report,film)
 if(film.benchmark)return result
 const {scene:s=room.scene,canvas}=film
 const {stats,linear,request}=result
 const {w,h,n,backend}=stats
 report({status:'Developing',backend,w,h,n,done:w*h*n,total:w*h*n,seconds:stats.seconds})
 signal.throwIfAborted()
 film.readLinear?.(linear,request)
 const {pixels,raw,clip,profile}=await recordSensor(linear,w,h,s,choice,signal,'',canvas?film:null)
 signal.throwIfAborted()
 Object.assign(stats,{clip,stops:profile.stops,airy:profile.airy,spectral:!!choice.spectral,coating:choice.coating||0})
 const c=canvas||document.createElement('canvas')
 if(!canvas){c.width=w;c.height=h}
 c.getContext('2d',{alpha:false}).putImageData(new ImageData(pixels,w,h),0,0)
 return {stats,canvas:c,raw,request}
}
