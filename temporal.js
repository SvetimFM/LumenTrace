import {worldInputs} from './world-edits.js?v=a24778a34563'
import {frameBasis,aloft} from './spatial.js?v=a24778a34563'
import {propOffset,plantingRig} from './practical.js?v=a24778a34563'
import {filmScale} from './world.js?v=a24778a34563'
import {sharp} from './autofocus.js?v=a24778a34563'
import {surfaceWindow,windowStep} from './surface-frame.js?v=a24778a34563'
import {slideWindow,slideStep} from './specimen.js?v=a24778a34563'

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// Between the axes of a picture over the globe and those that stand still.
const inward=(air,v)=>air.turn.map(a=>dot(a,v))
const outward=(air,v)=>[0,1,2].map(i=>v[0]*air.turn[0][i]+v[1]*air.turn[1][i]+v[2]*air.turn[2][i])
// One sample per frame. Both axes have zero mean over a full cycle.
const sequence=[[-3,1],[5,-5],[1,7],[-7,-3],[7,3],[-1,-7],[-5,5],[3,-1]];
export class History {
 clear(){this.last=null}
 // painted: the picture is planned and restored in layers (plans in dist/gpu.js).
 write(u,s,w,h,device,now=performance.now(),painted=false,aspect=0){
   const air=s.type===12?aloft(s):null
   const axes=s.orbitProjection?.surveyFrame?.axes??frameBasis(s),eye=air?.eye??s.target.map((v,i)=>v-s.distance*axes[0][i]);
   // A streamed generated district gets a new cache key and a new origin.
   // Keep reprojection local to preserve subpixel motion across the seam.
   const field=s.type===6&&s.field;
   const origin=field?[s.ox||0,0,s.oz||0]:[0,0,0];
   const old=this.last,step=eye.map((v,i)=>old?(v-old.eye[i])+(origin[i]-old.origin[i]):0),delta=air?inward(air,step):step;
   // The packet holds the distance this picture is taken at, which may
   // still be on its way to the one in the scene.
   const lens={...s,focus:u[35]>=1e7?1000:u[35]}
   // The exposure and film transform are applied after the HDR history.
   const scale=filmScale(lens,w,h);
   const props=s.objects?.length??0,mapped=s.type===6||!!air
   const sceneParams=mapped?[...u.subarray(50,54),...u.subarray(64,64+Math.min(24,props)*8),
     ...u.subarray(propOffset(24),propOffset(Math.max(24,props)))]:
     // Behind a pane lies a street, whose hour (57) goes on with the time.
     s.type===13&&s.lightField>=3?[...u.subarray(48,57),...u.subarray(58,94)]:
     s.type>=7?[...u.subarray(48,94)]:[...u.subarray(39,45),...u.subarray(47,48+s.objects.length*16)];
   const d=s.inspect
   // A zoom into a tracked place or a slide, or a pan around it, is the same
   // picture seen through another window. No other view may change its film.
   const slide=!!s.specimen,view=slide?slideWindow(s,w,h):surfaceWindow(s),zoomed=(slide?slideStep:windowStep)(view,old?.view)
   const frame=[u[45],u[46],d?.field,d?.relay,d?.panX,d?.panY].join('|')
   // Moving pictures keep the light that arrives at the middle of the lens,
   // and each has its own scale (dist/gpu.js). So focus, iris and zoom may move
   // freely. Only a measured lens bends its picture differently at every focus.
   // Nor does a street know which flower bed is close enough for detail.
   const free=(s.type===6||painted)&&!s.optic&&!d,street=free&&mapped
   const glass=free?[]:[s.lens,s.stop],bed=street?[]:u.subarray(1084,1092)
   // Seen from under the eye the sun moves as well. It is compared where it stands still.
   const sun=air&&outward(air,[0,2,1].map(i=>s.orbitProjection.pose[i]))
   // A planned street frame knows both sample grids and the full
   // camera transform. Resizing its history at the same aspect
   // preserves the view. An optical change still starts afresh.
   const scaled=street&&s.type===6&&painted&&aspect>0
   const key=[scaled?'street':w,scaled?aspect:h,s.type,s.optic,s.profile?JSON.stringify(s.profile):null,field||s.key,s.continuum?.root,s.sensor,...glass,s.shutter,u[2168],worldInputs(s),
     s.photo,view?.slide,d?.view,d?.site?.object,d?.site?.entity,d?.site?.address,d?.site?.material,
     ...bed,...(s.type===13?[...u.subarray(320,342)]:[]),...(u[1084]&&!street?[...u.subarray(plantingRig,plantingRig+24)]:[]),...(air?[air.fixed,s.orbitProjection.city,u[2],...u.subarray(5,12)]:u.subarray(2,12)),u[43],s.inspect?.deep,u[1032],...sceneParams].join('|');
   // A world that stands still is remembered through any pause.
   const dt=old?s.time-old.time:0;
   // A shower wets the street within seconds, not from one frame to the next.
   const [wet,haze]=mapped?u.subarray(48,50):[0,0]
   const calm=!!old&&Math.abs(wet-old.wet)<.02&&Math.abs(haze-old.haze)<.02&&(!sun||!!old.sun&&dot(sun,old.sun)>1-2e-6)
   // Elsewhere a focus that follows its subject stays within the depth of
   // field, and the last picture is as good as new. A close lens also breathes:
   // half a pixel at the edge is the most that reprojection can take.
   const followed=!!old&&(!!zoomed||!slide&&old.frame===frame&&(free||sharp(lens,old.focus)&&Math.abs(scale/old.scale-1)*Math.max(w,h)<1))
   const last=old&&(air&&old.air?old.axes.map(a=>inward(air,outward(old.air,a))):old.axes)
   const reuse=calm&&followed&&old.device===device&&key===old.key&&(now-old.now<400||!dt)&&Math.abs(dt)<.28&&
      Math.hypot(...delta)<(air?.35*air.height:s.type===6?1.75:Math.max(.012,s.distance*.35))&&dot(axes[0],last[0])>.958;
   const index=reuse?(old.index+1)%sequence.length:0;
   const prev=reuse?last:axes;
   const [jx,jy]=sequence[index];
   // At 1:1 an entire half pixel of jitter plus two reconstruction filters
   // over-softens motion. Open the pattern as the tracing grid gets smaller.
   const moving=reuse&&(Math.hypot(...delta)>.0001||axes[0].some((x,j)=>Math.abs(x-prev[0][j])>.0001));
   const deficit=1-u[1020]/w;
   const floor=moving?Math.min(.36,.08+deficit):.55;
   const spread=Math.min(1,floor+1.2*deficit)/16;
   u.set([1,jx*spread,jy*spread,w,h,dt,+reuse,...axes.flat(),...prev.flat(),...delta,scale,scale/s.lens,index],1033);
   u.fill(0,1139,1148)
   if(reuse&&zoomed)u.set([zoomed.turned?2:1,...zoomed.A,...zoomed.b,...zoomed.distances],1139)
   const heads=s.type===7?s.blooms?.points:null;
   if(heads&&reuse&&old.heads){
     // A flower's displacement is tracked between rendered frames. Its
     // simulation may have advanced by several substeps since the last one.
     for(let i=0;i<heads.length;i+=18){
       const dx=heads[i]-old.heads[i],dy=heads[i+1]-old.heads[i+1],dz=heads[i+2]-old.heads[i+2];
       u.set([dx,dy,dz],(u[1084]?352:128)+i/6)
     }
   }
   this.last={axes,eye,origin,focus:lens.focus,scale,now,index,key,frame,view,device,wet,haze,sun,air,time:s.time,heads:heads?.slice()};
   return reuse
 }
}

