import {frameBasis,geometryKey} from './stage.js?v=6130880ab04a'
import {filmScale} from './world.js?v=6130880ab04a'

// One sample per frame. Both axes have zero mean over a full cycle.
const sequence=[[-3,1],[5,-5],[1,7],[-7,-3],[7,3],[-1,-7],[-5,5],[3,-1]];
export class History {
 clear(){this.last=null}
 write(u,s,w,h,device,now=performance.now()){
   const axes=frameBasis(s),eye=s.target.map((v,i)=>v-s.distance*axes[0][i]);
   const old=this.last,delta=eye.map((v,i)=>v-(old?.eye[i]??v));
   // The exposure and film transform are applied after the HDR history.
   const scale=filmScale(s,w,h);
   const key=[w,h,s.key,s.signs,s.seed,s.sensor,s.lens,s.stop,s.focus,s.shutter,s.people,s.traffic,
     u[3],u[4],u[6],u[43],u[1032],geometryKey(s),...u.subarray(48,54),
     ...u.subarray(64,64+s.objects.length*8)].join('|');
   const dt=old?s.time-old.time:0;
   const reuse=!!old&&old.device===device&&key===old.key&&now-old.now<400&&Math.abs(dt)<.28&&
      Math.hypot(...delta)<1.75&&axes[0].reduce((v,x,i)=>v+x*old.axes[0][i],0)>.958;
   const index=reuse?(old.index+1)%sequence.length:0;
   const prev=reuse?old.axes:axes;
   const [jx,jy]=sequence[index];
   // At 1:1 an entire half pixel of jitter plus two reconstruction filters
   // over-softens motion. Open the pattern as the tracing grid gets smaller.
   const spread=Math.max(.55,Math.min(1,1.75-1.2*u[1020]/w))/16;
   u.set([1,jx*spread,jy*spread,w,h,dt,+reuse,...axes.flat(),...prev.flat(),...delta,scale],1033);
   this.last={axes,eye,now,index,key,device,time:s.time};
   return reuse
 }
}

