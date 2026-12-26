import {linkTo} from './share.js?v=0e2865b371bb'
import {barriers,move} from './walk.js?v=0e2865b371bb'
const percentile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]
export function summarize(frames){
 if(frames.length<3)throw Error('Too few completed frames for a measurement.');
 const intervals=frames.slice(1).map((f,i)=>f.now-frames[i].now);
 const p95=percentile(intervals,.95);
 const fps=intervals.length*1000/(frames.at(-1).now-frames[0].now);
 const median=frames.slice().sort((a,b)=>a.w-b.w)[frames.length>>1];
 return {fps,p95,median,medianMs:percentile(intervals,.5),p99:percentile(intervals,.99)}
}
// A tuning preset, never a claim that the browser exposes this GPU.
export const profile3070=Object.freeze({
 backend:'auto',detail:'detail',temporal:1,edge:1,still:0,fps:60,side:2560,n:32,bounces:10,gardenMB:24,cacheMB:16
})
export function gpuStats(timings,from,to){
 const valid=timings?.readings.filter(t=>t.submitted>=from&&t.submitted<=to)
 if(!valid?.length)return null
 const distribution=key=>{
   const ms=valid.map(t=>t[key])
   return {medianMs:percentile(ms,.5),p95Ms:percentile(ms,.95)}
 }
 return {method:'WebGPU timestamp-query',samples:valid.length,skippedIncludingWarmup:timings.skipped,
   trace:distribution('traceMs'),traceThroughDisplay:distribution('frameMs')}
}
// Host clock intervals, not device timestamps. Fence service includes
// browser notification latency. Keep these separate from GPU query data.
export function submissionStats(frames){
 const stats={}
 for(const key of ['prepareMs','submitMs','fenceMs','latencyMs','costMs','plantBytes','beds']){
   const values=frames.map(f=>f[key]).filter(Number.isFinite)
   if(values.length)stats[key]=[.5,.95,.99].map(p=>+percentile(values,p).toFixed(3))
 }
 return {percentiles:[50,95,99],...stats}
}
export function reportFor(room,initial,startScene,frames,timings,base){
 const {fps,p95,p99,median,medianMs}=summarize(frames)
 const first=frames[0].now,last=frames.at(-1).now
 const backend=initial?.label||'WASM'
 const name=initial?.rendererInfo||initial?.name||'CPU'
 const classification=!initial?'CPU':/SwiftShader|lavapipe|llvmpipe|softpipe|software|Basic Render/i.test(name)?'software':'browser adapter'
 // The optional replay follows normal sharing rules. No custom coordinates,
 // private lettering, photos, imported profiles or local navigation history.
 const replay=startScene.privatePin||!base?null:linkTo(startScene,base)
 return {
   schema:'LumenTrace/walk/1',route:'oscillation-1',warmupMs:800,completedFrames:frames.length,durationMs:last-first,
   fps,p95,p99,medianMs,median:{w:median.w,h:median.h,size:median.size},
   backend,adapter:{name,classification},temporal:room.reconstruct,
   targetFps:room.target,detail:room.detail,edge:room.edge,bounces:room.bounces,
   gpu:gpuStats(timings,first,last),host:submissionStats(frames),
   memory:{webgpuPersistent:initial?.memory?.()||null,districtCpuBytes:room.viewBytes,districtCpuBudgetBytes:room.viewBudget,
     notes:'Application buffers and history textures only. Excludes driver, swapchain and temporary allocations.'},
   // The even entries of a checkerboard include the top left pixel.
   // Count the paths actually launched before interpolation or resolving.
   replay,checkerFrames:frames.filter(f=>f.checker).length,
   frames:frames.map(f=>[+(f.now-first).toFixed(3),f.w,f.h,...f.size,Math.ceil(f.w*f.h/(f.checker?2:1))]),
   columns:['elapsedMs','traceWidth','traceHeight','displayWidth','displayHeight','cameraSamples']
 }
}
// Move the camera in world space through the same renderer and collision grid
// as Walk. Record completed previews only, excluding compilation and warmup.
export async function walkTest(room,signal,progress){
 const s=room.scene,grid=barriers(room.geometry,s.ground,room.city?.floor);
 const initial=room.renderer(),start=s.target.slice(),a=s.yaw;
 let first=0,started=0,updated=0,last=performance.now();
 const frames=[];
 const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 let view={...s,transit:structuredClone(s.transit)};
 const pose=t=>{
   const target=start.slice(),walk=2.4*Math.sin(t*1.05),side=.5*Math.sin(t*2.1);
   move(grid,target,walk*Math.sin(a)+side*Math.cos(a),walk*Math.cos(a)-side*Math.sin(a),room.city);
   target[1]+=.019*Math.sin(10*t);
   return view={...s,transit:view.transit,target,yaw:a+.17*Math.sin(t*1.5),time:(s.time+t)%2800}
 };
 const hidden=()=>{if(document.hidden)cancel()};
 let cancel;
 const stopped=new Promise(resolve=>cancel=()=>resolve(null));
 let finish=initial?.timeWalk?.();
 signal.addEventListener('abort',cancel);
 document.addEventListener('visibilitychange',hidden);
 try{
   room.history.clear();room.motionStamp=0;
   room.measureFrame=frame=>{
     last=frame.now;
     first||=last;
     if(last-first>=800){started||=last;frames.push(frame)}
   };
   room.update(pose(0),true);
   for(;;){
     const stamp=await Promise.race([tick(),stopped]);
     if(signal.aborted||stamp===null||document.hidden)throw new DOMException('Stopped','AbortError');
     if(initial!==room.renderer())throw Error('Renderer changed. Run the walk again.');
     if(stamp-last>20000)throw Error('No frame completed for 20 seconds. Try Speed or a smaller view.');
     if(started&&last-started>=5000)break;
     if(stamp-updated>170){
       progress(started?Math.min(5,Math.max(0,(stamp-started)/1000)):0,frames.length);
       updated=stamp
     }
     if(!room.busy)room.update(pose(first?Math.max(0,(stamp-first)/1000):0),true)
   }
   room.measureFrame=null;
   const read=finish;finish=null;
   const timings=await read?.();
   if(signal.aborted||document.hidden)throw new DOMException('Stopped','AbortError');
   return reportFor(room,initial,s,frames,timings,globalThis.location?.href)
 }finally{
   finish?.();
   signal.removeEventListener('abort',cancel);
   document.removeEventListener('visibilitychange',hidden);
   room.measureFrame=null;room.history.clear();room.update(s)
 }
}

