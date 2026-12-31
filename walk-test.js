import {linkTo} from './share.js?v=a24778a34563'
import {barriers,move} from './walk.js?v=a24778a34563'
const percentile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]
const sampling=f=>f.samples??Math.ceil(f.w*f.h/(f.checker?2:1))
export function summarize(frames){
 if(frames.length<3)throw Error('Too few completed frames for a measurement.');
 const intervals=frames.slice(1).map((f,i)=>f.now-frames[i].now);
 const p95=percentile(intervals,.95);
 const fps=intervals.length*1000/(frames.at(-1).now-frames[0].now);
 const median=frames.slice().sort((a,b)=>(a.painted?.[0]??a.w)-(b.painted?.[0]??b.w))[frames.length>>1];
 // A repeated or stalled view never counts as another completed frame.
 const overBudget=intervals.filter(ms=>ms>1000/24).length
 return {fps,p95,median,medianMs:percentile(intervals,.5),p99:percentile(intervals,.99),overBudget}
}
// A tuning preset, never a claim that the browser exposes this GPU.
export const profile3070=Object.freeze({
 backend:'auto',detail:'detail',temporal:1,edge:1,still:0,fps:60,side:2560,n:32,bounces:10,gardenMB:24,cacheMB:16
})
export function gpuStats(timings,from,to){
 const valid=timings?.readings.filter(t=>t.submitted>=from&&t.submitted<=to)
 if(!valid?.length)return null
 const distribution=(key,rows=valid)=>{
   const ms=rows.map(t=>t[key])
   return {medianMs:percentile(ms,.5),p95Ms:percentile(ms,.95)}
 }
 const direct=valid.filter(t=>Number.isFinite(t.localLightMs))
 return {method:'WebGPU timestamp-query',samples:valid.length,skippedIncludingWarmup:timings.skipped,
   ...direct.length&&{direct:{samples:direct.length,beforeLight:distribution('beforeLightMs',direct),
     localLight:distribution('localLightMs',direct),afterLight:distribution('afterLightMs',direct)}},
   trace:distribution('traceMs'),traceThroughDisplay:distribution('frameMs')}
}
// The last completed picture ages by one millisecond per millisecond
// until another finishes. Long gaps should count in proportion to how
// long they last, even if the next pose itself was inexpensive.
// This estimates age at GPU completion, before display composition.
export function frameAge(frames){
 let time=0,area=0,peak=0
 for(let i=1;i<frames.length;i++){
   const last=frames[i-1],gap=frames[i].now-last.now
   if(!Number.isFinite(gap)||gap<0||!Number.isFinite(last.latencyMs)||last.latencyMs<0)return null
   if(!gap)continue
   time+=gap
   area+=gap*(last.latencyMs+.5*gap)
   peak=Math.max(peak,last.latencyMs+gap)
 }
 return time?{meanMs:area/time,peakMs:peak}:null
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
// A slow GPU, a main-thread task and a gap in browser callbacks can
// give identical FPS. Keep the actual worst interval with the costs
// of the frame that closed it. Never subtract these times from the FPS.
export function longestFrame(frames,timings){
 let gap=-1,end
 for(let i=1;i<frames.length;i++){
   const dt=frames[i].now-frames[i-1].now
   if(dt>gap){gap=dt;end=i}
 }
 if(!end)return null
 const f=frames[end],ms=n=>Number.isFinite(n)?+n.toFixed(2):null
 // The exact submission timestamp is shared by completion and
 // query readback. An unavailable query must not borrow a neighbour's
 // time. Two submissions can share a rounded browser timestamp.
 const matches=Number.isFinite(f.submitted)&&timings?.readings.filter(q=>q.submitted===f.submitted)
 const sample=matches?.length===1&&frames.filter(q=>q.submitted===f.submitted).length===1&&matches[0]
 return {index:end,intervalMs:ms(gap),...sample&&{gpuMs:ms(sample.frameMs)},beforeFrameMs:ms(Math.max(0,gap-f.latencyMs)),
   prepareMs:ms(f.prepareMs),submitMs:ms(f.submitMs),fenceMs:ms(f.fenceMs),
   browserGapMs:ms(f.browserGapMs),animationCallbacks:f.callbacks??null}
}
// Keep the existing frame columns. The display dimensions there
// describe the reconstructed image. The final canvas can be larger.
// Record its changes at the frame where each size first appears.
function canvasSizes(frames){
 const presentation=[]
 let enlarged=0
 for(const [index,{size,presented=size}] of frames.entries()){
   const last=presentation.at(-1)
   if(!last||size.some((v,i)=>v!==last.size[i])||presented.some((v,i)=>v!==last.presented[i])){
     presentation.push({from:index,size,presented})
   }
   if(presented[0]>size[0]||presented[1]>size[1])enlarged++
 }
 return {presentation,enlarged}
}
export function reportFor(room,initial,startScene,frames,timings,base){
 const {fps,p95,p99,median,medianMs,overBudget}=summarize(frames)
 const first=frames[0].now,last=frames.at(-1).now
 const backend=initial?.label||'WASM'
 const name=initial?.rendererInfo||initial?.name||'CPU'
 const classification=!initial?'CPU':/SwiftShader|lavapipe|llvmpipe|softpipe|software|Basic Render/i.test(name)?'software':'browser adapter'
 // The optional replay follows normal sharing rules. No custom coordinates,
 // private lettering, photos, imported profiles or local navigation history.
 const replay=startScene.privatePin||!base?null:linkTo(startScene,base)
 return {
   schema:'LumenTrace/walk/1',route:'oscillation-1',warmupMs:800,completedFrames:frames.length,durationMs:last-first,
   fps,p95,p99,medianMs,median:{w:median.w,h:median.h,size:median.size,painted:median.painted,presented:median.presented??median.size},
   ...canvasSizes(frames),
   frameBudget:{fps:24,intervals:frames.length-1,overBudget},
   longest:longestFrame(frames,timings),age:frameAge(frames),
   paintedOnly:frames.filter(f=>f.samples===0).length,
   backend,adapter:{name,classification},temporal:room.reconstruct,
   targetFps:room.target,detail:room.detail,edge:room.edge,bounces:room.bounces,
   gpu:gpuStats(timings,first,last),host:submissionStats(frames),
   memory:{webgpuPersistent:initial?.memory?.()||null,districtCpuBytes:room.viewBytes,districtCpuBudgetBytes:room.viewBudget,
     notes:'Application buffers and history textures only. Excludes driver, swapchain and temporary allocations.'},
   // The even entries of a checkerboard include the top left pixel.
   // Count the paths actually launched before interpolation or resolving.
   replay,checkerFrames:frames.filter(f=>f.checker).length,
   frames:frames.map(f=>[+(f.now-first).toFixed(3),f.w,f.h,...f.size,sampling(f),...f.painted??[f.w,f.h]]),
   columns:['elapsedMs','traceWidth','traceHeight','displayWidth','displayHeight','cameraSamples','paintWidth','paintHeight']
 }
}
// Move the camera in world space through the same renderer and collision grid
// as Walk. Record completed previews only, excluding compilation and warmup.
export async function walkTest(room,signal,progress){
 if(signal.aborted||document.hidden)throw new DOMException('Stopped','AbortError')
 const s=room.scene,grid=barriers(room.geometry,s.ground,room.city?.floor);
 const initial=room.renderer(),start=s.target.slice(),a=s.yaw;
 let first=0,started=0,updated=0,last=performance.now();
 let priorTick=last,browserGapMs=0,callbacks=0,observed=0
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
 // requestAnimationFrame can stop altogether while the page still
 // reports itself visible. A check inside its callback cannot catch it.
 let watchdog
 const deadline=new Promise((_,reject)=>{
   const check=()=>{
     const left=20000-(performance.now()-last)
     if(left>0)watchdog=setTimeout(check,left)
     else reject(Error('No frame completed for 20 seconds. Try Speed or a smaller view.'))
   }
   watchdog=setTimeout(check,20000)
 })
 let finish=initial?.timeWalk?.();
 signal.addEventListener('abort',cancel);
 document.addEventListener('visibilitychange',hidden);
 try{
   room.history.clear();room.motionStamp=0;
   room.measureFrame=frame=>{
     const dt=frame.now-last
     last=frame.now;
     first||=last;
     if(last-first>=800){
       // A single multi-second stall must not end the test with only
       // a few frames. Keep the gap and extend the observation window.
       if(started)observed+=Math.min(250,dt)
       started||=last;frames.push({...frame,browserGapMs,callbacks})
     }
     browserGapMs=callbacks=0
   };
   room.update(pose(0),true);
   for(;;){
     const stamp=await Promise.race([tick(),stopped,deadline]);
     const now=performance.now()
     browserGapMs=Math.max(browserGapMs,now-priorTick);priorTick=now;callbacks++
     if(signal.aborted||stamp===null||document.hidden)throw new DOMException('Stopped','AbortError');
     if(initial!==room.renderer())throw Error('Renderer changed. Run the walk again.');
     if(stamp-last>20000)throw Error('No frame completed for 20 seconds. Try Speed or a smaller view.');
     if(observed>=5000||started&&last-started>=15000&&frames.length>=3)break;
     if(stamp-updated>170){
       progress(Math.min(5,observed/1000),frames.length);
       updated=stamp
     }
     if(!room.busy||!room.quick&&!room.next?.quick)
       room.update(pose(first?Math.max(0,(stamp-first)/1000):0),true)
   }
   room.measureFrame=null;
   const read=finish;finish=null;
   const timings=await read?.();
   if(signal.aborted||document.hidden)throw new DOMException('Stopped','AbortError');
   return reportFor(room,initial,s,frames,timings,globalThis.location?.href)
 }finally{
   clearTimeout(watchdog)
   finish?.();
   signal.removeEventListener('abort',cancel);
   document.removeEventListener('visibilitychange',hidden);
   room.measureFrame=null;room.history.clear();room.update(s)
 }
}

