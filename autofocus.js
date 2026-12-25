import {addressHit,resolveSupport} from './surface-site.js?v=e4181a4310c5'
import {frameBasis,lensCentre,worldPoint,localPoint} from './spatial.js?v=e4181a4310c5'
import {surfaceGate} from './surface-frame.js?v=e4181a4310c5'
import {formats,filmScale,clamp} from './world.js?v=e4181a4310c5'
import {objective,pinhole,infinity,farthest,endless,dioptres,metres} from './zoom.js?v=e4181a4310c5'
import {moveAnchor} from './inspection.js?v=e4181a4310c5'
// One autofocus for everything that changes the picture: a tap, the wheel,
// a pinch, a dial, an orbit, a walk, another lens and the clock.
//
// The subject is a point of the world, not a distance. While it is in the
// frame its own depth gives the focus of every picture. A ray only checks
// now and then that it can still be seen.
//
// `scene.focus` is always the distance the lens is meant to reach. That is
// what a photograph, a link and undo record. The finder may still be on its
// way there: the motor is an offset in dioptres that only the finder adds.
const {abs,hypot,max,min,sign}=Math
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const minus=(a,b)=>a.map((v,i)=>v-b[i])

const extension=(f,d)=>max(.05,1-.001*f/d)
// Two points closer than this on the film, in mm, print as one.
export function confusion(s){
 const [,w,h]=formats[s.sensor||0]
 return hypot(w,h)/1500
}
// The disc on the film, in mm, that a point at `depth` makes behind a thin
// lens set to `focus`, and how much one dioptre of error adds to it.
function slope(s,focus){
 const f=objective({optic:s.optic,lens:s.lens,focus}),d=s.inspect
 // A macro closes a virtual pupil on its way in.
 const open=pinhole(d)?0:d?.deep?1-(d.relay??1):1
 return open*f*f/(1000*s.stop*extension(f,focus))
}
export const blur=(s,depth,focus=s.focus)=>slope(s,focus)*abs(dioptres(s,focus)-dioptres(s,depth))
export const sharp=(s,depth,focus=s.focus)=>blur(s,depth,focus)<=confusion(s)
// Depth of field on one side of the focus plane, in dioptres.
export const reach=(s,focus=s.focus)=>confusion(s)/slope(s,focus)

// Where a point of the scene falls in the frame, in fractions of a canvas
// of w by h, and how far away it is along the axis.
export function sight(s,point,w,h){
 const [axis,right,up]=frameBasis(s),v=minus(point,lensCentre(s))
 const depth=dot(v,axis),k=filmScale(s,w,h)/depth
 return {depth,x:.5+dot(v,right)*k/w,y:.5-dot(v,up)*k/h}
}
// A ray that meets nothing ends in the sky.
export const range=hit=>hit[0]===-2?infinity:hit[1]
// An answer belongs to the scene that was asked, not to the one of now.
const sceneOf=(s,hit)=>hit.observation?.scene()??s
// The ray says where it went through a pane on its way. One that streams
// with water is always there.
const glazed=(s,hit)=>s.type===13||!!hit.panes
const drifting=['actor','flight','cell','object','wing','botany','drop']
const travels=site=>drifting.some(k=>site[k]!=null)
// Keep what a ray met by its material address, so that a leaf in the wind,
// a passer-by and a drop on a pane are found again where they are now.
export function subjectOf(s,hit){
 const from=sceneOf(s,hit),eye=lensCentre(from),[axis]=frameBasis(from)
 const point=[hit[2],hit[3],hit[4]]
 if(hit[0]===-2){
   const v=hit.ray?.slice(0,3)??axis,n=hypot(...v)
   return {sky:true,ray:v.map(x=>x/n)}
 }
 const subject={site:null,rest:worldPoint(from,point),bias:0}
 try{
   const site=addressHit(from,hit),p=site&&resolveSupport(from,site)
   if(p&&hypot(...minus(p,point))<=.002*max(.5,hit[1]))subject.site=site
 }catch{}
 // A ray that a drop or a thick lens bends does not end on the straight
 // line to its point. Keep the difference the lens saw.
 const straight=dot(minus(place(from,subject),eye),axis)
 if(abs(hit[1]-straight)>1e-4*hit[1])subject.bias=hit[1]-straight
 return subject
}
// The subject now, in the coordinates of the scene. Null once it is gone.
export function place(s,subject){
 if(subject.sky)return lensCentre(s).map((v,i)=>v+subject.ray[i]*1e7)
 if(subject.site){
   try{
     const p=resolveSupport(s,subject.site)
     if(p?.every(Number.isFinite))return p
   }catch{}
   if(travels(subject.site))return null
 }
 return localPoint(s,subject.rest)
}
export function depthOf(s,subject){
 if(subject.sky)return infinity
 const p=place(s,subject)
 return p?dot(minus(p,lensCentre(s)),frameBasis(s)[0])+subject.bias:null
}
export const poseKey=s=>[s.yaw,s.pitch,s.distance,...s.target,s.lens,s.optic||0].join()

// Look for the surface that a composition was focused on: first in the
// centre, then around it.
const rings=[[.5,.5]]
for(const r of [.12,.25,.4])for(let k=0;k<8;k++)rings.push([r*Math.cos(k*Math.PI/4),r*Math.sin(k*Math.PI/4)])
export const spots=(w,h)=>rings.map(([a,b],i)=>i?[.5+a*min(w,h)/w,.5+b*min(w,h)/h]:[a,b])

const pull=220,calm=40,pace=250,patience=3
export function autofocus({room,current,near,view,ready,paint,yields,changed=()=>{},reduced=()=>false,
 now=()=>performance.now(),frameLoop=f=>requestAnimationFrame(f),later=(f,ms)=>setTimeout(f,ms)}){
 const books=new WeakMap()
 // In dioptres: where the finder is focused, where it should be, and what
 // was left of the way when the lens started to turn at rest.
 const motor={s:null,pose:'',power:0,goal:0,offset:0,from:0,since:0,moved:-1e9,loop:false}
 let timer=0,looked=-1e9,question=0
 const wait=ms=>new Promise(done=>later(done,ms))
 // Whoever else writes a distance has made a composition: a link, a
 // viewpoint, an agent, Return. Nothing moves until the photographer does.
 function book(s){
   let e=books.get(s)
   if(!e||e.wrote!==s.focus){
     e={manual:false,idle:true,subject:null,cover:null,glass:false,at:[.5,.5],skew:1,lean:0,wrote:s.focus,
       pose:poseKey(s),stop:s.stop,crop:crop(s),time:s.time,found:null,matched:false,odd:0,turned:-1e9,stale:true,searching:false}
     books.set(s,e)
   }
   return e
 }
 // Another body or a turned camera can cut the subject off.
 function crop(s){
   const {whole:q}=view()
   return [s.sensor||0,(q.width/q.height).toFixed(3)].join()
 }
 const legal=(s,d)=>clamp(endless(s,d)&&d!==infinity?infinity+1:d,near(s),farthest)
 // The recorded frame, in fractions of the canvas. A finder that fills the
 // window hides a part of it.
 function inside({depth,x,y},{w,h,whole:q}){
   return depth>0&&x*w>=q.left&&x*w<=q.left+q.width&&y*h>=q.top&&y*h<=q.top+q.height
 }
 // From kilometres away a ray meets a coarse landscape. The fine one loads
 // on the way, and its surface can be metres from where the ray was. So a
 // macro looks again each time it has come eight times closer, and once more
 // when it has arrived and everything is there.
 const gauges=new WeakMap()
 async function gauge(s){
   const d=s.inspect,{base,site,distance}=d
   if(s.type!==6||!site||site.sample||!base?.field||base.through||base.range<50||travels(site))return
   const last=gauges.get(base)??{at:base.range}
   const arrived=distance<=base.near*1.001&&last.at>distance*1.01
   const again=(next,ms)=>later(()=>{gauges.set(base,next);if(current()===s&&s.inspect===d)gauge(s)},ms)
   if(last.busy||!(distance<last.at/8||arrived||last.again))return
   gauges.set(base,{...last,busy:true})
   // The fine surface is still on its way.
   if(!ready())return again(last,pace)
   let hit=null
   try{
     // The camera itself may be inside the hill. Stand back as far as the
     // first look can have been wrong. The window of a macro narrows around
     // its subject, but a question is asked with the rays of the full frame:
     // begin where such a ray leads through the subject. A few millimetres
     // beside it there may be nothing before the next ridge.
     const {w,h}=view(),[u,v]=surfaceGate(s),long=max(w,h),k=filmScale({...s,inspect:undefined},w,h)
     const [axis,right,up]=frameBasis(s),back=.5+.02*base.range
     const way=axis.map((a,i)=>a+(u*right[i]+v*up[i])*long/k),length=hypot(...way)
     const arm=minus(d.point,lensCentre(s)),behind=way.map((x,i)=>(distance+back)*x-arm[i])
     hit=await room.pick(w/2+u*long,h/2-v*long,4000,false,{idle:true,behind,surface:!!books.get(s)?.glass})
     // Every picture of a macro has its subject in the same place, so an
     // answer about an earlier one is as good.
     const off=hit&&hit[0]!==-2?abs(dot(minus([hit[2],hit[3],hit[4]],d.point),way))/length:NaN
     // Close by, stones and grass stand out of the ground that carries the
     // address. They are what the picture shows, and no reason to move.
     if(s.inspect===d&&d.site===site&&current()===s&&off<back&&off>(d.distance>2?2e-3:.3)*d.distance){
       moveAnchor(s,hit)
       paint()
     }
   }catch(error){console.warn('Autofocus',error)}
   finally{
     if(!hit)again(last,pace)
     // The picture of the last step is what asks for the finest surface.
     else if(arrived)again({at:distance,again:true},800)
     else gauges.set(base,{at:distance})
   }
 }
 // Where the subject is in the finder. `u` and `v` are the same place for a
 // lens without distortion, which is where the straight line to it goes.
 function look(s,e){
   const p=e.subject&&place(s,e.subject),v=view()
   if(!p)return null
   const {depth,x:u,y:n}=sight(s,p,v.w,v.h)
   const at={depth,u,v:n,x:.5+(u-.5)*e.skew,y:.5+(n-.5)*e.skew}
   return inside(at,v)?at:null
 }
 // The distance that the subject asks for. A composition is often focused a
 // little before or behind its subject, to have more of the scene in the
 // depth of field. It keeps that margin as far as the subject stays sharp.
 function goal(s,e){
   const d=depthOf(s,e.cover??e.subject)
   if(!(d>0))return null
   if(!e.lean||e.cover)return legal(s,d)
   const room=.9*reach(s,legal(s,d))
   return legal(s,metres(s,dioptres(s,d)+clamp(e.lean,-room,room)))
 }
 function follow(s,e){
   const d=look(s,e)&&goal(s,e)
   if(d)s.focus=e.wrote=d
 }
 function mount(s){
   if(motor.s===s)return
   Object.assign(motor,{s,pose:'',offset:0,goal:dioptres(s,s.focus)})
   motor.power=motor.goal
 }
 // While the camera moves the plane shifts by at most the depth of field
 // from one picture to the next. At rest it arrives in a fifth of a second.
 function turn(s,moved){
   const t=now(),power=dioptres(s,s.focus),field=2*reach(s)
   const set=offset=>{motor.offset=motor.from=offset;motor.since=t}
   if(reduced())set(0)
   else if(moved){
     const way=motor.power-power
     motor.moved=t
     set(abs(way)<=field?0:way-sign(way)*field)
   }else{
     // The subject itself made a leap, or the clock did.
     const leap=motor.goal-power
     if(abs(leap)>field)set(motor.offset+leap)
     else if(t-motor.moved<calm)set(motor.offset)
     else if(motor.offset){
       const u=min(1,(t-motor.since)/pull)
       motor.offset=motor.from*(1-u*u*(3-2*u))
     }
     if(abs(motor.offset)<=reach(s))motor.offset=0
   }
   motor.goal=power;motor.power=power+motor.offset
 }
 function shown(s){
   room.shown=motor.offset?{scene:s,focus:metres(s,motor.power)}:null
 }
 function start(){
   if(motor.loop)return
   motor.loop=true
   frameLoop(step)
 }
 function step(){
   motor.loop=false
   const s=current()
   if(motor.s!==s||!motor.offset)return
   // An exposure has the finder to itself.
   if(now()-motor.moved<calm||!ready(true))return start()
   turn(s,false);shown(s)
   if(!motor.offset)return paint()
   room.update(s,true)
   start()
 }
 // Leave from what the finder shows now, wherever the motor is.
 function retarget(s,e,write,instant=false){
   mount(s)
   write()
   motor.goal=dioptres(s,s.focus)
   motor.offset=instant||reduced()?0:motor.power-motor.goal
   if(abs(motor.offset)<=reach(s))motor.offset=0
   motor.power=motor.goal+motor.offset
   motor.from=motor.offset;motor.since=e.turned=now()
   shown(s)
   if(motor.offset)start()
 }
 // Before every picture of the finder. True while the lens still turns.
 function frame(s){
   mount(s)
   const pose=poseKey(s),moved=!!motor.pose&&pose!==motor.pose
   motor.pose=pose
   if(yields(s)){
     // A flight arrives at the composition that it was aimed at.
     const e=books.get(s)
     if(!s.inspect&&e?.idle&&e.wrote===s.focus){e.pose=pose;e.subject=null}
     // A macro knows its distance. A pull that began before it ends in it.
     if(s.inspect){turn(s,moved);gauge(s)}
     else{motor.goal=motor.power=dioptres(s,s.focus);motor.offset=0}
     shown(s)
     if(motor.offset)start()
     return !!motor.offset
   }
   const e=book(s),frame=crop(s)
   if(pose!==e.pose||s.time!==e.time||frame!==e.crop)e.stale=true
   if(e.idle&&pose!==e.pose){
     e.idle=false
     // Whoever stood in the plane of a composition may have walked on.
     if(e.found!==s.time)e.subject=null
   }
   // A wider iris shows how well a composition was focused.
   if(e.idle&&s.stop<e.stop&&e.matched&&e.found===s.time)e.idle=false
   e.pose=pose;e.time=s.time;e.stop=s.stop;e.crop=frame
   if(!e.manual&&!e.idle)follow(s,e)
   turn(s,moved);shown(s)
   if(motor.offset)start()
   if(!e.manual&&(e.idle?!e.subject:e.stale||!e.subject))watch(e)
   return !!motor.offset
 }
 function watch(e,delay=0){
   if(timer)return
   const rest=e.idle?300:120
   timer=later(check,max(delay,rest,looked+pace-now()))
 }
 async function check(){
   timer=0
   const s=current(),e=s&&books.get(s)
   if(!e||e.manual||yields(s))return
   if(!ready())return watch(e,400)
   looked=now()
   try{
     if(!e.subject)await search(s,e)
     else if(!e.idle){e.stale=false;await verify(s,e)}
     else e.stale=false
   }catch(error){console.warn('Autofocus',error)}
 }
 const same=(s,e)=>current()===s&&books.get(s)===e&&!e.manual&&!yields(s)
 // An idle question never takes the place of one the photographer asked.
 async function peek(x,y,surface){
   for(let k=0;k<4;k++){
     const {w,h}=view(),s=current()
     const hit=await room.pick(x*w,y*h,4000,false,{surface,idle:true,ideal:!!s.optic})
     if(hit)return hit
     await wait(120)
   }
   return null
 }
 async function search(s,e){
   if(e.searching)return
   e.searching=true
   const {w,h}=view()
   let fallback=null
   const lean=({hit})=>{const from=sceneOf(s,hit);return dioptres(from,from.focus)-dioptres(from,range(hit))}
   try{
     for(const [x,y] of spots(w,h)){
       // What is seen, and the clear glass in front of it.
       const seen=[]
       for(const surface of [false,true]){
         const hit=(!surface||!seen[0]||glazed(s,seen[0].hit))&&await peek(x,y,surface)
         if(!same(s,e)||e.subject)return
         if(hit)seen.push({hit,surface})
       }
       fallback??=seen.find(({hit})=>hit[0]!==-2)
       // A wide lens shows both sharp. The composition is about the one that
       // the lens is nearer to.
       const [best]=seen.sort((a,b)=>abs(lean(a))-abs(lean(b))),from=best&&sceneOf(s,best.hit)
       if(best&&sharp(from,range(best.hit),from.focus)){
         e.matched=true
         return take(s,e,best.hit,best.surface,lean(best))
       }
     }
     if(fallback)return take(s,e,fallback.hit,fallback.surface)
     e.subject={sky:true,ray:frameBasis(s)[0]};e.found=s.time
   }finally{e.searching=false}
 }
 function take(s,e,hit,surface,lean=0){
   e.subject=subjectOf(s,hit);e.cover=null;e.glass=surface;e.found=s.time;e.lean=lean;e.odd=0
   if(!e.idle)settle(s,e)
 }
 // A subject was found while nobody waited for it. Turn the lens only when
 // it is not already in focus.
 function settle(s,e){
   const d=goal(s,e)
   if(!d||sharp(s,d))return
   retarget(s,e,()=>{s.focus=e.wrote=d})
   changed(s)
   if(!motor.offset)paint()
 }
 async function verify(s,e){
   const seen=look(s,e),subject=e.subject
   // Drops slide over a wet pane all the time. Looking through them says
   // nothing about a subject that is still in the frame.
   if(seen&&s.type===13)return
   const restless=now()-motor.moved<100||s.time!==e.checked
   e.checked=s.time
   // What left the frame hands over to whatever the focus point covers now.
   const at=seen??{u:.5+(e.at[0]-.5)/e.skew,v:.5+(e.at[1]-.5)/e.skew}
   const hit=await peek(at.u,at.v,e.glass)
   if(!same(s,e)||e.idle||e.subject!==subject)return
   if(!hit){e.stale=true;return watch(e,pace)}
   if(!seen){
     if(now()-e.turned<2*pace){e.stale=true;return watch(e,pace)}
     return take(s,e,hit,e.glass)
   }
   const from=sceneOf(s,hit),d=range(hit),depth=depthOf(from,subject)
   if(!(depth>0)){e.stale=true;return watch(e,pace)}
   if(sharp(from,d,legal(from,depth))){
     e.odd=0
     if(e.cover){e.cover=null;settle(s,e)}
     return
   }
   const cover=e.cover&&depthOf(from,e.cover)
   if(cover>0&&sharp(from,d,legal(from,cover))){e.odd=0;return}
   // Somebody walks through the picture. Look again before the lens leaves
   // its subject, and a third time.
   if(++e.odd<(restless?patience:1)||now()-e.turned<2*pace){e.stale=true;return watch(e,pace)}
   e.odd=0
   if(d<depth){e.cover=subjectOf(s,hit);return settle(s,e)}
   // A twig is thinner than a pixel. It is only gone when its neighbours are.
   const {w,h}=view()
   for(const [a,b] of [[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]]){
     const next=await peek(at.u+a/w,at.v+b/h,e.glass)
     if(!same(s,e)||e.subject!==subject)return
     if(next&&next[0]!==-2&&sharp(sceneOf(s,next),next[1],legal(s,depth)))return
   }
   take(s,e,hit,e.glass)
 }
 // The world direction behind a pixel, for a lens without distortion.
 function direction(s,x,y,w,h){
   const [f,r,u]=frameBasis(s),k=filmScale(s,w,h)
   return f.map((v,j)=>v+((x-w/2)*r[j]+(h/2-y)*u[j])/k)
 }
 // A depth query may be slow, or lost with its worker. The newest question
 // is asked until it is answered. A later one takes its place.
 async function ask(x,y,{surface=false,meter=false,from,s=current(),ticket=++question}={}){
   const {w,h}=view(),ray=direction(s,x,y,w,h),pose=poseKey(s)
   for(let pause=100;;pause=min(2000,pause*2)){
     let hit=null
     try{
       const {w:W,h:H}=view()
       let px={x:x*W/w,y:y*H/h}
       // Ask for the same thing again when the camera has turned since.
       if(poseKey(s)!==pose){
         const q=sight(s,lensCentre(s).map((v,i)=>v+ray[i]),W,H)
         if(q.depth>0)px={x:q.x*W,y:q.y*H}
       }
       hit=await Promise.race([room.pick(px.x,px.y,0,meter,{surface,from}),wait(20000)])
     }catch(error){console.warn('Depth query',error)}
     if(ticket!==question||current()!==s)return null
     if(hit){
       while(!ready(true)){
         await wait(100)
         if(ticket!==question||current()!==s)return null
       }
       return hit
     }
     await wait(pause)
     if(ticket!==question||current()!==s)return null
   }
 }
 // Through clear glass there are two things in one direction. Stay on the
 // plane in use: on the pane when the lens is set to it, here or at another
 // place of it, and otherwise on what is seen through it. A wide lens can
 // show both sharp. Then it is the one that the lens is nearer to.
 async function aim(x,y,{glass=false,drop=false,meter=false}={}){
   const s=current(),ticket=++question,options={meter,s,ticket}
   if(glass)return mark(await ask(x,y,{...options,surface:true}),true)
   const wet=s.type===13
   let front=null
   if(wet&&drop){
     front=await ask(x,y,{...options,surface:true})
     if(!front)return null
     if(front[5]===62)return mark(front,true)
   }
   const behind=await ask(x,y,options)
   if(!behind)return null
   const from=sceneOf(s,behind),d=range(behind)
   const off=at=>abs(dioptres(from,at)-dioptres(from,from.focus)),on=at=>sharp(from,at,from.focus)&&off(at)<off(d)
   const e=books.get(s),subject=e?.wrote===s.focus&&e.glass?e.subject:null
   if(!glazed(s,behind)||!wet&&!subject&&!behind.panes.some(k=>on(k*behind[1])))return mark(behind,false)
   front??=await ask(x,y,{...options,surface:true})
   if(!front)return null
   const p=subject&&!subject.sky&&place(from,subject)
   const same=p&&abs(dot(minus(p,front.slice(2,5)),front.slice(6,9)))<.02
   return front[0]!==-2&&dioptres(from,front[1])>dioptres(from,d)&&(same||on(front[1]))?mark(front,true):mark(behind,false)
 }
 const mark=(hit,surface)=>{if(hit)hit.pane=surface;return hit}
 // The photographer points at something.
 function choose(s,hit,px,{instant=false}={}){
   const {w,h}=view(),e=book(s),from=sceneOf(s,hit),subject=subjectOf(s,hit)
   const p=place(from,subject),seen=p&&sight(from,p,w,h)
   Object.assign(e,{manual:false,idle:false,subject,cover:null,glass:!!hit.pane,found:s.time,lean:0,odd:0,skew:1,
     at:px?[px.x/w,px.y/h]:seen?.depth>0?[seen.x,seen.y]:[.5,.5]})
   if(s.optic&&px&&seen&&!subject.sky){
     const ideal=hypot((seen.x-.5)*w,(seen.y-.5)*h)
     if(ideal>8)e.skew=clamp(hypot(px.x-w/2,px.y-h/2)/ideal,.5,1.5)
   }
   return hold(s,e,instant)
 }
 function hold(s,e,instant){
   e.pose=poseKey(s);e.time=s.time;e.stop=s.stop;e.crop=crop(s);e.stale=false
   const d=goal(s,e)
   if(d)retarget(s,e,()=>{s.focus=e.wrote=d},instant)
 }
 // A point that is known without a ray, such as the front of an object.
 function point(s,p){
   const {w,h}=view(),e=book(s),{x,y}=sight(s,p,w,h)
   Object.assign(e,{manual:false,idle:false,at:[x,y],skew:1,cover:null,glass:false,found:s.time,lean:0,odd:0,
     subject:{site:null,rest:worldPoint(s,p),bias:0}})
   hold(s,e)
   return {x,y}
 }
 // Back to the subject and the distance that were kept with an earlier pose.
 function recall(s,from,instant){
   retarget(s,book(s),()=>{s.focus=from.focus;copy(from,s)},instant)
 }
 // The ring under the fingers. It stays where it is until the next tap.
 function manual(s){
   const e=book(s)
   e.manual=true;e.idle=false;e.subject=e.cover=null;e.wrote=s.focus
   mount(s)
   motor.goal=motor.power=dioptres(s,s.focus);motor.offset=0;shown(s)
 }
 const copy=(from,to)=>{const e=books.get(from);if(e)books.set(to,{...e,wrote:to.focus,searching:false});else books.delete(to)}
 return {
   frame,choose,point,recall,manual,aim,ask,copy,
   // A view that somebody composed. Nothing moves until the photographer does.
   compose(s){books.delete(s)},
   // Another lens or a changed limit moved the ring. The subject remains.
   keep(s){const e=books.get(s);if(e)e.wrote=s.focus},
   // The exact distance of the subject in the pose of this moment.
   settle(s){const e=books.get(s);if(e?.wrote===s.focus&&!e.manual&&!e.idle)follow(s,e)},
   held(s){const e=books.get(s);return !!e?.manual&&e.wrote===s.focus},
   // Agents set the distance themselves. Only a ring that was held stays held.
   carry(from,to){
     const e=books.get(from)
     books.delete(to)
     if(e?.manual&&from.focus===to.focus)books.set(to,{...e})
   },
   cancel(){question++},
   // For the finder: who focuses, when the picture moved last, and where in
   // the picture the subject is.
   state(s,where=false){
     const d=s.inspect,e=books.get(s),known=e?.wrote===s.focus,moved=motor.s===s?motor.moved:-1e9
     if(d)return {manual:!known&&!d.deep&&!!d.distance&&abs(s.focus-d.distance)>1e-8,moved,at:null}
     if(!known)return {manual:false,moved,at:null}
     return {manual:e.manual,moved,at:where&&!e.manual&&!yields(s)?look(s,e):null}
   },
   // Only for tests and diagnosis.
   book:s=>books.get(s)
 }
}
