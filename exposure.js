import {sceneFrame,primaryTree} from './scene-frame.js?v=a2675409e454'
import {dimensions,passes} from './transport.js?v=a2675409e454'
import {reconstruct} from './world.js?v=a2675409e454'
import {detailView,places} from './streets.js?v=a2675409e454'
import {mesh} from './stream.js?v=a2675409e454';

export {dimensions}
export function resolution(room,spec){
 const device=room.renderer?room.renderer():room.gpu;
 const gpu=!!(room.backend!=='cpu'&&!room.photoFailed&&device&&!device.lost);
 const autoN=gpu?32:room.scene?.type>=7?16:room.geometry?room.scene.shutter>.05?8:4:room.scene?.type===1?12:8;
 return {side:spec.side||(gpu?1920:Math.min(1280,room.photoSide||room.full||1024)),n:spec.n||autoN,gpu,device:gpu?device:null}
}
async function prepareGPU(room,params,geo,dynamic,device){
 const w=room.team[0];
 w.rev=++room.rev;
 const {prepared}=await room.request(w,{prepare:true,pack:params,rev:w.rev});
 return device.photo(prepared,geo,dynamic)
}
function cpu(room,params,geo,dynamic){
 room.ensureWorkers?.();
 const workers=room.team;
 const rev=++room.rev;
 for(let w of workers){
   room.syncWorld(w,geo,dynamic);w.rev=rev;w.postMessage({setup:true,rev,pack:params})
 }
 return {
  dispose(){},
  async band(w,h,top,height,n,progress,check){
    const sum=new Float32Array(w*height*3);
    const per=Math.max(1,Math.min(Math.ceil(height/(workers.length*2)),Math.floor(13000/w)));
    let next=0;
    const run=async worker=>{
      while(next<height){
        const offset=next,rows=Math.min(height-next,per);next+=rows;
        const batch=Math.max(1,Math.min(8,Math.floor(18000/(w*rows))));
        for(const {sample:first,count} of passes(n,batch)){
          check();
          const {pixels}=await room.request(worker,{w,h,y:top+offset,rows,sample:first,batch:count,rev});
          let i=w*offset*3;
          for(let j=0;j<pixels.length;j++)sum[i++]+=pixels[j];
          progress(rows*w*count)
        }
      }
    };
    const result=await Promise.allSettled(workers.map(run)),failure=result.find(r=>r.status==='rejected');
    if(failure)throw failure.reason;
    return sum
  }
 }
}
export function recordSensor(rgb,w,h,scene,choice,signal,composite='',reusable=null){
 const s={}
 for(const key of ['type','seed','auto','ev','iso','sensor','lens','optic','stop','shutter','focus','polar','film','wb','alt','profile'])s[key]=scene[key]
 if(scene.type===6&&scene.optic===0&&scene.inspect)s.inspect={deep:scene.inspect.deep,ratio:scene.inspect.ratio,...(scene.inspect.meter===undefined?{}:{meter:scene.inspect.meter})}
 const options={spectral:!!choice.spectral,coating:choice.coating||0,raw:choice.raw??1}
 return new Promise((resolve,reject)=>{
   signal.throwIfAborted()
   const worker=reusable?.worker||new Worker('./sensor-worker.js?v=a2675409e454',{type:'module'})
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
   const url=await new Promise((ok,no)=>c.toBlob(blob=>{
     if(!blob){no(Error('JPEG encoder failed'));return}
     const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(blob)
   },'image/jpeg',.974));
   c.width=c.height=1;signal.throwIfAborted()
   return {stats,url,raw}
 }finally{room.unlock()}
}

// The caller holds the shutter lock. A film can reuse its canvas, private
// district mesh and sensor worker across frames, without a JPEG round trip.
export async function exposeFrame(room,choice,signal,report,film){
  const {scene:s=room.scene,benchmark=false,canvas}=film
  const spec=film.spec||resolution(room,choice);
  let gpu=spec.gpu,attempt=0;
  const check=()=>signal.throwIfAborted()
  const ar=canvas?canvas.width/canvas.height:room.aspect;
  check()
  const side=film.side??Math.max(spec.side,room.physicalSide||room.displaySide||1440);
  let city=film.city??room.city;
  if(s.type===6&&city?.view&&!benchmark){
    const view=detailView(s,side)
    if(view.key!==city.view.key)film.city=city=await mesh(s,places.get(s.key),view)
    check()
  }
  const {geometry,dynamic,params}=sceneFrame(s,{city,side,aspect:ar,portrait:room.portraitMap,
    bounces:choice.bounces??10,spectral:choice.spectral})
  // A measured result is only valid for the tested frame, transport limit and device.
  const key=!canvas&&s.type===6?JSON.stringify([s,city.view?.key,room.aspect,spec.device?.label,params[1032]]):null;
  const useFull=!benchmark&&key&&room.treeChoice?.key===key&&room.treeChoice.full;

  const geo=useFull?geometry:primaryTree(s,geometry,!gpu||!!spec.device?.splitBVH);
  for(;;){
    check();let engine;
    const [w,h]=canvas?[canvas.width,canvas.height]:dimensions(ar,benchmark?gpu?640:304:spec.side);
    const n=benchmark?gpu?8:3:spec.n;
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
        const full=gpu?await prepareGPU(room,params,geometry,dynamic,spec.device):cpu(room,params,geometry,dynamic);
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
      engine=gpu?await prepareGPU(room,params,geo,dynamic,spec.device):cpu(room,params,geo,dynamic);
      check();
      if(benchmark)await engine.band(w,h,0,Math.min(10,h),1,()=>{},check);
      start=performance.now();send('Tracing',true);
      const linear=benchmark?null:new Float32Array(w*h*3);
      // Retain one row of overlap for the low-sample filter.
      for(let y=0;y<h;y+=stride){
        check();const stop=Math.min(h,y+stride),edge=n<32?1:0,top=Math.max(0,y-edge),rows=Math.min(h,stop+edge)-top;
        const sum=await engine.band(w,h,top,rows,n,count=>{done+=count*(stop-y)/rows;send('Tracing')},check);
        if(!benchmark){
          const band=reconstruct(sum,w,rows,n,s)
          for(let i=(y-top)*w*3,j=y*w*3;j<stop*w*3;i++,j++)linear[j]=band[i]/n
        }
      }
      check();const seconds=(performance.now()-start)/1000;
      const stats={w,h,n,bounces:params[1032],backend,seconds,rate:total/1e6/Math.max(seconds,.001),fallback:!!attempt};
      if(benchmark){
        const relative=baseline/Math.max(seconds,.001);
        if(key&&!attempt)room.treeChoice={key,full:relative<1};
        return {...stats,relative,rate:Math.max(stats.rate,baseline?total/1e6/baseline:0)}
      }
      engine.dispose();engine=null
      send('Developing',true)
      const {pixels,raw,clip,profile}=await recordSensor(linear,w,h,s,choice,signal,'',canvas?film:null)
      check()
      const result=new ImageData(pixels,w,h)
      Object.assign(stats,{clip,stops:profile.stops,airy:profile.airy,spectral:!!choice.spectral,coating:choice.coating||0})
      const c=canvas||document.createElement('canvas')
      if(!canvas){c.width=w;c.height=h}
      c.getContext('2d',{alpha:false}).putImageData(result,0,0);
      return {stats,canvas:c,raw}
    }catch(error){
      check();if(!gpu||attempt||error.name==='RangeError'||done>=total)throw error;
      spec.gpu=gpu=false;attempt++;room.reason=String(error.message).slice(0,180);room.photoFailed=true;room.feedback('device');
    }finally{engine?.dispose()}
  }
}

// Linear film sequences share the still tracer and its GPU fallback.
export {prepareGPU,cpu}
