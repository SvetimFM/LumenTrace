import {detailZoom,leaveDetail,aimAt} from './inspection.js?v=e4181a4310c5'
import {frameBasis,lensCentre} from './spatial.js?v=e4181a4310c5'
import {sight} from './autofocus.js?v=e4181a4310c5'
// The way into a macro and back, as one move. A jump from a street to a
// grain of pollen loses the photographer; a ride shows where it sits. Equal
// times cover equal factors of magnification, with a soft start and stop.
const smooth=x=>x*x*(3-2*x)
const between=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k
const span=stops=>Math.min(2400,350+75*stops)
export function rides({current,af,paint,left=()=>{},reduced=()=>false,now=()=>performance.now(),
 frameLoop=f=>requestAnimationFrame(f)}){
 let ride=null
 function go(s,stops,place,done){
   ride=null
   if(reduced()||!(stops>.02)){place(1);return done()}
   const r=ride={s,place,done,time:0,last:now(),span:span(stops)}
   frameLoop(()=>step(r))
 }
 function step(r){
   if(ride!==r)return
   if(current()!==r.s){ride=null;return}
   // A slow machine takes longer. It never skips a part of the way.
   const t=now();r.time+=Math.min(50,t-r.last);r.last=t
   if(r.time>=r.span)return finish()
   r.place(smooth(r.time/r.span))
   if(ride!==r)return
   paint()
   frameLoop(()=>step(r))
 }
 function finish(){
   if(!ride)return
   const {place,done}=ride
   ride=null
   place(1);done()
 }
 // Up to a magnification, in stops from the view that was entered.
 function into(s,amount,done){
   const d=s.inspect,from=d.amount
   go(s,Math.abs(amount-from),k=>{if(s.inspect===d)detailZoom(s,from+(amount-from)*k)},done)
 }
 // Out of the macro through the view that it was entered from, and on to
 // the one that the photographer had before that.
 function home(s,done){
   const d=s.inspect,{amount=0,panX=0,panY=0,home:to,base}=d
   if(!to||!base?.field){leaveDetail(s);af.compose(s);return done()}
   const deep=Math.abs(amount),zoom=Math.abs(Math.log2((base.lens||s.lens)/to.lens)),total=deep+zoom
   let way=null
   go(s,total,k=>{
     const rest=total*(1-k)
     if(rest>zoom&&s.inspect===d){
       const share=(rest-zoom)/deep
       d.panX=panX*share;d.panY=panY*share
       return detailZoom(s,amount*share,true)
     }
     if(!way){way=s.inspect===d?opening(s):()=>{};left()}
     way(zoom?rest/zoom:0)
     if(k===1)af.recall(s,to)
   },done)
 }
 // The last picture of the macro is an ordinary view again.
 function opening(s){
   const d=s.inspect
   d.panX=d.panY=0;detailZoom(s,0)
   const {base,point}=d,eye=[...s.target],{yaw,pitch}=s,lens=base.lens||s.lens,focus=base.focus??s.focus
   const from={...s,inspect:undefined,lens,focus}
   leaveDetail(s)
   const to={yaw:s.yaw,pitch:s.pitch,distance:s.distance,target:[...s.target],lens:s.lens,focus:s.focus},start=lensCentre(s)
   const a=sight(from,point,3,2),b=sight(s,point,3,2)
   const seen=[a,b].every(({depth,x,y})=>depth>0&&Math.abs(x-.5)<1&&Math.abs(y-.5)<1)
   s.focus=focus;af.keep(s)
   return k=>{
     if(!k)return Object.assign(s,{...to,target:[...to.target]})
     const at=start.map((x,i)=>x+(eye[i]-x)*k)
     Object.assign(s,{lens:to.lens*(lens/to.lens)**k,distance:to.distance,
       yaw:between(to.yaw,yaw,k),pitch:to.pitch+(pitch-to.pitch)*k})
     const [axis]=frameBasis(s)
     s.target=at.map((x,i)=>x+s.distance*axis[i])
     // Keep the subject on a straight way through the frame.
     if(seen)aimAt(s,point.map((x,i)=>x-at[i]),{x:3*(b.x+(a.x-b.x)*k),y:2*(b.y+(a.y-b.y)*k),w:3,h:2})
   }
 }
 return {into,home,finish,stop(){ride=null},get active(){return !!ride}}
}
