import {worldInputs} from './world-edits.js?v=5e3975753feb'
import {frameBasis} from './stage.js?v=5e3975753feb'
import {propOffset,plantingRig} from './practical.js?v=5e3975753feb'
import {filmScale} from './world.js?v=5e3975753feb'

// One sample per frame. Both axes have zero mean over a full cycle.
const sequence=[[-3,1],[5,-5],[1,7],[-7,-3],[7,3],[-1,-7],[-5,5],[3,-1]];
export class History {
 clear(){this.last=null}
 write(u,s,w,h,device,now=performance.now()){
   const axes=frameBasis(s),eye=s.target.map((v,i)=>v-s.distance*axes[0][i]);
   // A streamed generated district gets a new cache key and a new origin.
   // Keep reprojection local to preserve subpixel motion across the seam.
   const field=s.type===6&&s.field;
   const origin=field?[s.ox||0,0,s.oz||0]:[0,0,0];
   const old=this.last,delta=eye.map((v,i)=>old?(v-old.eye[i])+(origin[i]-old.origin[i]):0);
   // The exposure and film transform are applied after the HDR history.
   const scale=filmScale(s,w,h);
   const sceneParams=s.type===6?[...u.subarray(48,54),u[60],...u.subarray(64,64+Math.min(24,s.objects.length)*8),
     ...u.subarray(propOffset(24),propOffset(Math.max(24,s.objects.length)))]:
     s.type>=7?[...u.subarray(48,94)]:[...u.subarray(39,48+s.objects.length*16)];
   const d=s.inspect
   const key=[w,h,s.type,s.optic,s.profile?JSON.stringify(s.profile):null,field||s.key,s.continuum?.root,s.sensor,s.lens,s.stop,s.focus,s.shutter,worldInputs(s),
     s.photo,d?.site?.id,d?.field,d?.relay,d?.panX,d?.panY,
     ...u.subarray(1084,1092),...(s.type===13?[...u.subarray(320,342)]:[]),...(u[1084]?[...u.subarray(plantingRig,plantingRig+24)]:[]),...u.subarray(2,12),u[43],u[45],u[46],s.inspect?.deep,u[1032],...sceneParams].join('|');
   const dt=old?s.time-old.time:0;
   const reuse=!!old&&!(s.type===6&&u[60]&&dt)&&old.device===device&&key===old.key&&now-old.now<400&&Math.abs(dt)<.28&&
      Math.hypot(...delta)<(s.type===6?1.75:Math.max(.012,s.distance*.35))&&axes[0].reduce((v,x,i)=>v+x*old.axes[0][i],0)>.958;
   const index=reuse?(old.index+1)%sequence.length:0;
   const prev=reuse?old.axes:axes;
   const [jx,jy]=sequence[index];
   // At 1:1 an entire half pixel of jitter plus two reconstruction filters
   // over-softens motion. Open the pattern as the tracing grid gets smaller.
   const moving=reuse&&(Math.hypot(...delta)>.0001||axes[0].some((x,j)=>Math.abs(x-prev[0][j])>.0001));
   const deficit=1-u[1020]/w;
   const floor=moving?Math.min(.36,.08+deficit):.55;
   const spread=Math.min(1,floor+1.2*deficit)/16;
   u.set([1,jx*spread,jy*spread,w,h,dt,+reuse,...axes.flat(),...prev.flat(),...delta,scale,scale/s.lens,index],1033);
   const heads=s.type===7?s.blooms?.points:null;
   if(heads&&reuse&&old.heads){
     // A flower's displacement is tracked between rendered frames. Its
     // simulation may have advanced by several substeps since the last one.
     for(let i=0;i<heads.length;i+=18){
       const dx=heads[i]-old.heads[i],dy=heads[i+1]-old.heads[i+1],dz=heads[i+2]-old.heads[i+2];
       u.set([dx,dy,dz],(u[1084]?352:128)+i/6)
     }
   }
   this.last={axes,eye,origin,now,index,key,device,time:s.time,heads:heads?.slice()};
   return reuse
 }
}

