import {barriers,move} from './walk.js?v=10be40eaa4b9'
const percentile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]
export function summarize(frames){
 if(frames.length<3)throw Error('Too few completed frames for a measurement.');
 const intervals=frames.slice(1).map((f,i)=>f.now-frames[i].now);
 const p95=percentile(intervals,.95);
 const fps=intervals.length*1000/(frames.at(-1).now-frames[0].now);
 const median=frames.slice().sort((a,b)=>a.w-b.w)[frames.length>>1];
 return {fps,p95,median}
}
// Move the camera in world space through the same renderer and collision grid
// as Walk. Record completed previews only, excluding compilation and warmup.
export async function walkTest(room,signal,progress){
 const s=room.scene,grid=barriers(room.geometry);
 const initial=room.renderer(),start=s.target.slice(),a=s.yaw;
 let first=0,started=0,updated=0,last=performance.now();
 const frames=[];
 const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 let view=s;
 const pose=t=>{
   const target=start.slice(),walk=2.4*Math.sin(t*1.05),side=.5*Math.sin(t*2.1);
   move(grid,target,walk*Math.sin(a)+side*Math.cos(a),walk*Math.cos(a)-side*Math.sin(a),room.city);
   target[1]+=.019*Math.sin(10*t);
   return view={...s,transit:view.transit,target,yaw:a+.17*Math.sin(t*1.5),time:(s.time+t)%2800}
 };
 const hidden=()=>{if(document.hidden)cancel()};
 let cancel;
 const stopped=new Promise(resolve=>cancel=()=>resolve(null));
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
   const {fps,p95,median}=summarize(frames);
   return {fps,p95,median,backend:initial?.label||'WASM',temporal:room.reconstruct}
 }finally{
   signal.removeEventListener('abort',cancel);
   document.removeEventListener('visibilitychange',hidden);
   room.measureFrame=null;room.history.clear();room.update(s)
 }
}

