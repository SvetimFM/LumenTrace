import {poseKey,range} from './autofocus.js?v=0e2865b371bb'
import {snapshot,selection,aimAt,startDetail,detailZoom,detailLimits,leaveDetail} from './inspection.js?v=0e2865b371bb'
import {frameBasis,lensCentre} from './spatial.js?v=0e2865b371bb'
import {pointRay} from './stage.js?v=0e2865b371bb'
import {limitZoom,imageScale,enlarged,WIDE,LONG} from './zoom.js?v=0e2865b371bb'
// One movement from a wide view down to a grain of pollen, whatever leads
// it: a wheel or a pinch, in any mode and with any lens. The lens lengthens
// while the camera turns about its eye, so what is under the pointer stays
// there. A prime cannot lengthen, so the photographer steps closer on the
// same line. The rest of the way is a macro on the ray that began it.
//
// The view is a function of where the movement began and how many stops it
// has gone. Nothing accumulates: back is the same way in reverse, also from
// a macro and also in a later gesture, as long as nothing else has moved.
const macroFrom=135
// Nobody walks farther than this for a picture.
const walkLimit=120
const dot=(a,b)=>a.reduce((t,x,i)=>t+x*b[i],0)
const minus=(a,b)=>a.map((x,i)=>x-b[i])
// Back at the start is the start, whatever the sum of the steps says.
const flat=stops=>Math.abs(stops)<1e-9?0:stops
const viewKey=s=>{
 const d=s.inspect
 // A subject that moves takes the camera of its macro along.
 return d?['macro',s.lens,s.optic||0,d.amount,d.panX||0,d.panY||0,d.base?.yaw,d.base?.pitch,d.base?.field].join():poseKey(s)
}
function stand(s,{yaw,pitch,distance,target}){
 Object.assign(s,{yaw,pitch,distance,target:[...target]})
}
export function approach({af,size,near,clear,back,macro,freeze,tell,now=()=>performance.now()}){
 let last=null
 function begin(s,{x,y},{still=true,meter=false}={}){
   const {w,h}=size(),key=viewKey(s)
   const prior=last?.s===s&&last.key===key&&last.length<32?last:null
   const run={s,px:{x,y,w,h},home:snapshot(s),lens:s.lens,stops:0,prior,length:(prior?.length??0)+1,still,
     from:s.inspect?detailLimits(s):null,hit:null,chosen:null}
   af.copy(s,run.home)
   if(run.from)return run
   run.ray=pointRay(s,w,h,x,y)
   const look=()=>af.aim(x,y,{meter,drop:true})
   // Ticks that belong together share one question, also while it is open.
   const known=prior&&!prior.from&&sameRay(prior,run)&&(!prior.hit||prior.time===s.time&&now()-prior.told<800)
   run.answer=(known?prior.answer.then(hit=>hit??look()):look()).then(hit=>{
     if(hit&&!s.inspect){
       learn(run,hit,known&&prior.landing)
       for(let r=prior;r&&!r.from&&!r.hit&&sameRay(r,run);r=r.prior)learn(r,hit,run.landing)
     }
     return hit
   })
   return run
 }
 // Fingers and wheels set the size of the picture. The focal length that
 // shows it depends on the distance for a close lens.
 const reached=r=>!r.hit||af.held(r.s)?r.home.focus:range(r.hit)
 const opening=(r,lens=r.lens)=>({type:r.s.type,optic:r.s.optic,lens,focus:reached(r)})
 const lensAt=(r,t)=>enlarged(opening(r),2**t)
 const stopsTo=(r,lens)=>Math.log2(lens*imageScale(opening(r,lens))/(r.lens*imageScale(opening(r))))
 // Within a pixel of each other.
 function sameRay({ray:a,px},{ray:b}){
   const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
   return Math.hypot(...cross)<Math.hypot(...a)*Math.hypot(...b)*3e-4&&dot(a,b)>0&&px.w>0
 }
 // The lens may have gone past the ordinary start of a macro by the time
 // the depth is known. The macro then begins where the lens is.
 function learn(r,hit,landing){
   Object.assign(r,{hit,chosen:selection(hit),time:hit.observation?.scene().time??r.s.time,told:now()})
   r.threshold=Math.max(macroFrom,r.lens,r.stops>0?Math.min(LONG,lensAt(r,r.stops)):0)
   if(r.s.optic&&r.chosen&&r.still&&macro())(r.landing=landing||foresee(r)).then(aside=>{r.aside=aside})
 }
 // The glass of a prime enlarges a little more the closer it focuses, so its
 // subject wanders off the pointer on the walk. A macro goes on from there.
 // Ask in time how the glass will see it from the place where that begins.
 async function foresee(r){
   const {s,px,chosen:{point}}=r,end={...s}
   walk({...r,s:end},(r.ground??=walkable(r))[1])
   const eye=lensCentre(end),arm=minus(point,eye),[axis,right,up]=frameBasis(end),depth=dot(arm,axis)
   const hit=await af.ask(px.x,px.y,{s,from:{eye,focus:af.held(s)?s.focus:Math.max(near(s),depth)}})
   if(!hit?.ray)return [0,0]
   const way=hit.ray.slice(0,3),there=way.map((x,i)=>hit.ray[3+i]+x*depth/dot(way,axis))
   return [right,up].map(side=>dot(minus(arm,there),side))
 }
 // Everything is ready for the macro except how the glass will see it.
 const waiting=r=>r.s.optic&&r.landing&&!r.aside&&!r.closed
 // Returns the focal length that was asked for. Below the widest lens the
 // way goes on upwards.
 function apply(run,stops){
   run.stops=flat(stops)
   // Going back leaves through the gesture that led here.
   let r=run,t=run.stops
   while(t<0&&r.prior){r=r.prior;t=flat(t+r.stops+(r.over||0))}
   move(r,t)
   last=run;run.key=viewKey(run.s)
   const lens=r.from||run.s.optic?Infinity:lensAt(r,t)
   run.over=excess(r,t,lens)
   return lens
 }
 // The stops of a movement at which its macro begins.
 function edge(r){
   const {s,from,closed,chosen,ground,still,threshold}=r
   if(from)return -from.amount
   return closed||!chosen||!still?Infinity:s.optic?ground?.[1]??Infinity:stopsTo(r,threshold)
 }
 // What was asked beyond an end of the way does not count. A wheel that is
 // turned back there moves the picture at once.
 function excess(r,t,lens){
   const d=r.s.inspect
   if(d)return edge(r)+d.amount-t
   if(r.s.optic)return r.ground&&!(t>0&&waiting(r))?Math.max(r.ground[0],Math.min(r.ground[1],t))-t:0
   return lens<WIDE?stopsTo(r,WIDE)-t:lens>LONG&&lens<Infinity?stopsTo(r,LONG)-t:0
 }
 // The depth has arrived. True when that changes more than the focus.
 function settle(run){
   const {s,hit,key}=run
   if(!hit||!run.stops)return false
   if(key===viewKey(s)){
     apply(run,catchUp(run))
     return run.key!==key
   }
   // Something else has moved the view since. The focus still comes.
   if(run.stops>0&&!run.taken&&!s.inspect&&!af.held(s)){run.taken=true;af.choose(s,hit,run.px)}
   return false
 }
 // Inside a macro the way is long, so a wheel takes larger steps there. The
 // same number of ticks still leads back to where they began.
 const pace=2.1
 // Nobody knew where the macro of a prime begins until the depth was there.
 function catchUp(run){
   const {s,stops,wheel}=run
   if(!s.optic||!wheel||run.even||!run.chosen)return stops
   run.even=true;run.ground??=walkable(run)
   const start=edge(run)
   return stops>start?start+(stops-start)*pace:stops
 }
 function scroll(run,step){
   run.wheel=true
   const at=run.stops+(run.over||0),way=(run.s.inspect||macro()?edge(run):Infinity)-at
   if(way>0)return at+Math.min(step,way)+Math.max(0,step-way)*pace
   return at+Math.max(step*pace,way)+Math.min(0,step-way/pace)
 }
 function move(r,t){
   const {s}=r
   if(r.from){
     if(!s.inspect&&r.prior)move(r.prior,r.prior.stops)
     if(s.inspect)detailZoom(s,r.from.amount+t,true)
     return
   }
   if(s.optic)return step(r,t)
   const f=lensAt(r,t)
   if(t>0&&r.still&&r.chosen&&f>=r.threshold&&f>macroFrom){
     const start=stopsTo(r,r.threshold)
     if(s.inspect||enter(r,()=>frame(r,start,true)))return detailZoom(s,t-start)
   }
   leave(s)
   frame(r,t,t>0)
 }
 function frame(r,t,towards){
   const {s,home,px}=r
   s.lens=limitZoom(lensAt(r,t))
   // Somebody who walks and looks around keeps looking where they do.
   if(r.still){
     stand(s,home)
     if(towards)aimAt(s,r.ray,px)
   }
   subject(r,towards)
   // Turning the lens changes the distance along its axis, and a close lens
   // sees a little more or less of the scene with every distance.
   if(towards&&r.taken&&r.still){af.settle(s);aimAt(s,r.ray,px)}
 }
 // The subject of the pointer takes over with the first stop towards it.
 // All the way back it is the one of before.
 function subject(r,towards){
   const {s,hit,home,px}=r
   if(towards&&hit&&!r.taken){r.taken=true;if(!af.held(s))af.choose(s,hit,px)}
   else if(!towards&&r.taken){r.taken=false;if(!af.held(s))af.recall(s,home)}
 }
 function enter(r,place){
   const {s,home,px,chosen}=r
   if(r.closed||!macro())return false
   place()
   af.settle(s)
   freeze()
   if(startDetail(s,chosen,home,px,r.aside))return true
   r.closed=true
   return false
 }
 function leave(s){
   if(!s.inspect)return
   // The way out meets the lens where the way in left it.
   const focus=s.inspect.base?.focus??s.focus
   leaveDetail(s);s.focus=focus;af.keep(s)
 }
 // Zoom with the feet. The eye goes along its own line to the point, so
 // nothing in the picture turns, and stops where the lens or a wall does.
 function step(r,t){
   const {s,hit,chosen}=r
   if(!hit)return
   if(!chosen)return t>0&&!r.asked&&(r.asked=true,tell())
   const [farthest,closest]=r.ground??=walkable(r)
   if(t>closest&&r.still&&!waiting(r)){
     if(s.inspect||enter(r,()=>{walk(r,closest);subject(r,true)}))return detailZoom(s,t-closest)
   }
   leave(s)
   if(r.still)walk(r,Math.max(farthest,Math.min(closest,t)))
   subject(r,t>0)
 }
 function walk({s,home,chosen:{point}},t){
   const k=2**-t,scaled=p=>p.map((x,i)=>point[i]+(x-point[i])*k)
   stand(s,home)
   const eye=scaled(lensCentre(s)),[axis]=frameBasis(s)
   s.distance=home.distance*k
   // The camera of Rain Glass always looks at the plane of its pane.
   if(s.type===13)s.distance=-eye[2]/axis[2]
   s.target=eye.map((x,i)=>x+s.distance*axis[i])
   if(s.type===13)s.target[2]=0
 }
 // How far the feet can go, in stops away from the point and towards it.
 function walkable({s,home,chosen:{point}}){
   const from={...s,...home,inspect:undefined},eye=lensCentre(from),arm=minus(eye,point),length=Math.hypot(...arm)
   const depth=-dot(arm,frameBasis(from)[0])
   const free=(sign,end)=>{
     let t=0,open=clear(s,eye),here=eye
     while(t<end){
       const next=Math.min(end,t+Math.min(1/16,.25/(length*2**(-sign*t)*Math.LN2)))
       const p=point.map((x,i)=>x+arm[i]*2**(-sign*next)),ahead=clear(s,p,here)
       // Whoever already stands close to a wall can still walk away from it.
       if(open&&!ahead)break
       open=ahead;here=p;t=next
     }
     return t
   }
   const inwards=Math.min(Math.max(0,Math.log2(depth/near(s))),length>walkLimit?-Math.log2(1-walkLimit/length):Infinity)
   return [-free(-1,Math.log2(1+back(s)/length)),free(1,inwards)]
 }
 return {begin,apply,settle,scroll}
}
