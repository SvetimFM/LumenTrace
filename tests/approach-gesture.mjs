// One movement from a wide view into a macro, whatever leads it. The point
// under the pointer stays where it is and sharp on every picture, a prime
// walks instead of zooming, and the way back ends where it began.
import assert from 'node:assert/strict'
import {approach} from '../dist/approach.js'
import {rides} from '../dist/ride.js'
import {blur,confusion,sight} from '../dist/autofocus.js'
import {snapshot,startDetail,selection,detailZoom} from '../dist/inspection.js'
import {siteRecord,readSite} from '../dist/site-record.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {generate,glass,filmScale,pack} from '../dist/world.js'
import {lensCentre,frameBasis} from '../dist/spatial.js'
import {minimumFocus,dioptres,pinhole,imageScale} from '../dist/zoom.js'
import {finder,kernel,W,H} from './finder-fixture.mjs'

const look=kernel(),tick=120*.0018/Math.LN2
const away=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const nearest=s=>s.optic?glass[s.optic][3]:minimumFocus(s)
// The gestures of the page: ticks that follow each other within 160 ms are
// one movement.
async function hands(scene,{clear=()=>true,macro=true,still=true,delay=60,reduced=true}={}){
 const c=await finder(scene,{look,delay,options:{near:nearest,reduced:()=>reduced}})
 let run=null
 const way=approach({af:c.af,size:()=>({w:W,h:H}),near:nearest,clear,back:s=>Math.max(0,6-s.distance),
   macro:()=>macro,freeze(){},tell(){},now:()=>c.now})
 const begin=(x,y)=>{
   const r=run=way.begin(c.scene,{x:x*W,y:y*H},{still})
   const arrived=()=>{if(c.scene===r.s&&way.settle(r))c.paint()}
   r.answer?.then(arrived).then(()=>r.landing).then(arrived)
 }
 return Object.assign(c,{way,
   point:()=>run?.chosen?.point,
   // Glass bends the ray of a pixel. Its point stays in the direction that it
   // had from where the walk began.
   place:(x,y)=>c.scene.optic?sight({...c.scene,...run.home,inspect:undefined},run.chosen.point,W,H):{x,y},
   async wheel(x,y,n,seen=()=>{}){
     for(let k=0;k<Math.abs(n);k++){
       if(!run)begin(x,y)
       way.apply(run,way.scroll(run,Math.sign(n)*tick));c.paint()
       await c.run(28);seen()
     }
   },
   // Two fingers: the whole of the spread, not its steps.
   async pinch(x,y,stops,n=20,seen=()=>{}){
     begin(x,y)
     for(let k=1;k<=n;k++){way.apply(run,stops*k/n);c.paint();await c.run(16);if(run.chosen)seen()}
     run=null
   },
   async lift(ms=170){await c.run(ms);run=null}
 })
}
const dot=(a,b)=>a.reduce((t,v,i)=>t+v*b[i],0)
// Where the picture shows a point, through whatever lens is mounted. Start at
// a pixel and correct it by what its ray misses.
function shown(c,point,x,y){
 const s=c.scene,d=s.inspect,[axis,right,up]=frameBasis(s),eye=lensCentre(s)
 const arm=point.map((v,i)=>v-eye[i]),depth=dot(arm,axis),size=d?W/d.field:filmScale(s,W,H)/depth
 let hit
 for(let k=0;k<4;k++){
   hit=look(s,x*W,y*H,!!c.book?.glass)
   const way=hit.ray.slice(0,3),miss=arm.map((v,i)=>v-hit.ray[3+i]-way[i]*depth/dot(way,axis))
   x+=dot(miss,right)*size/W;y-=dot(miss,up)*size/H
 }
 return {x,y,hit,size}
}
// Where the thing is that was under the pointer, and how sharp.
function check(c,x,y,note,point=c.point()){
 const s=c.scene,d=s.inspect
 const {hit}=point?shown(c,point,x,y):{hit:look(s,x*W,y*H,!!c.book?.glass)}
 const off=blur(s,hit[1])/confusion(s)
 assert(off<=1,note+': '+off.toFixed(2)+' times the tolerance at '+s.lens+' mm, '+s.focus+' m')
 if(d){
   // A macro looks at its own surface, from the distance that it says.
   assert(hit[0]!==-2&&hit[1]/d.distance>.5&&hit[1]/d.distance<1.5,note+': the macro stands at '+d.distance+' m and sees '+hit[1])
   return
 }
 if(!point)return
 // A prime keeps its point in the direction that it had, a zoom under the
 // pointer.
 const p=sight(s,point,W,H),q=c.place(x,y),px=Math.hypot(p.x-q.x,p.y-q.y)*W
 assert(px<.005,note+': the point has left the pointer by '+px+' px')
}
const pose=s=>{const {yaw,pitch,distance,target,lens,focus,optic}=s;return {yaw,pitch,distance,target:[...target],lens,focus,optic:optic||0,macro:!!s.inspect}}
const back=(c,from,note)=>{
 const now=pose(c.scene)
 for(const k of ['yaw','pitch','distance','lens','optic','macro'])assert(Math.abs(now[k]-from[k])<1e-9,note+': '+k+' '+now[k]+' instead of '+from[k])
 assert(away(now.target,from.target)<1e-9,note+': the camera stands elsewhere')
 // In dioptres. The depth of field is ten thousand times as much.
 assert(Math.abs(dioptres(c.scene,now.focus)-dioptres(c.scene,from.focus))<1e-6,note+': focus '+now.focus+' instead of '+from.focus)
}
// How large the picture is at the subject, how far one millimetre of focal
// length would change that, and how many pixels beside the pointer it stands.
function sizeUp(c,x,y,point){
 const s=c.scene,d=s.inspect,at=shown(c,point,x,y)
 return {stops:Math.log2(at.size),slack:d||s.optic?0:imageScale(s)/s.lens/Math.LN2,macro:!!d,aside:[(at.x-x)*W,(at.y-y)*H]}
}
// The picture grows with the fingers. No step stands out, also not the one on
// which a macro takes over from the lens. A zoom never moves what is under
// the pointer. A prime does while it focuses closer, and a little each time.
function smooth(sizes,step,prime,note){
 const moved=sizes.slice(1).map((r,i)=>away(r.aside,sizes[i].aside)),start=sizes.findIndex(r=>r.macro)
 for(let k=1;k<sizes.length;k++){
   const a=sizes[k-1],b=sizes[k],grown=b.stops-a.stops,where=k===start?', where the macro begins':''
   assert(Math.abs(grown-step)<=a.slack+1e-3,note+': '+grown.toFixed(4)+' stops in a step of '+step.toFixed(4)+where)
   const most=prime?1.5*Math.max(moved[k-2]??0,moved[k]??0)+.3:.05
   assert(moved[k-1]<=most,note+': the picture jumps '+moved[k-1].toFixed(2)+' px'+where)
 }
 assert(start>0)
 const grown=sizes.at(-1).stops-sizes[0].stops
 assert(Math.abs(grown-step*(sizes.length-1))<.02,note+': the picture has grown by '+grown.toFixed(3)+' stops')
 // In a macro the pupil closes, and the glass has nothing to say any more.
 assert(Math.hypot(...sizes.at(-1).aside)<.05,note+': the macro stands beside its subject')
 return moved[start-1]
}
// A move that plays by itself, with a soft start and stop: no step of it is
// much larger than the ones beside it.
function calm(sizes,note){
 const steps=sizes.slice(1).map((r,i)=>[Math.abs(r.stops-sizes[i].stops),away(r.aside,sizes[i].aside)])
 steps.forEach((step,k)=>[.02,1.5].forEach((free,j)=>{
   const most=1.5*Math.max(steps[k-1]?.[j]??0,steps[k+1]?.[j]??0)+free
   assert(step[j]<=most,note+' jumps by '+step[j].toFixed(2)+(j?' px':' stops')+' in picture '+(k+1)+' of '+sizes.length)
 }))
}
const scenes=[['studio',0,48713],['blue hour',1,2919],['neon',2,4200],['afterglow',5,7107],['shuffled',3,123456],['macro lens',9,8808],['wet pane',13,13130]]
let views=0,jump=0
for(const [name,type,seed] of scenes)for(const optic of [0,3])for(const [x,y] of [[.52,.5],[.33,.4]]){
 if(optic&&(type===9||type===13))continue
 const s=generate(type,seed),note=name+(optic?' on a prime':'')+' at '+[x,y]
 if(optic)Object.assign(s,{optic,lens:glass[optic][1],stop:Math.max(s.stop,glass[optic][2]),focus:Math.max(s.focus,glass[optic][3])})
 const c=await hands(s),from=pose(s),hit=look(s,x*W,y*H,type===13),chosen=hit[0]!==-2&&selection(hit)
 if(!chosen)continue
 const {point}=chosen,eye=lensCentre(s)
 // The first tick only asks. A prime does not move before it knows where to.
 await c.wheel(x,y,3);await c.run(120)
 const seen=()=>{
   check(c,x,y,note)
   if(s.inspect)return
   const at=lensCentre(s),point=c.point()
   if(!optic)assert(away(at,eye)<1e-9,note+': the eye moved while the lens zoomed')
   else{
     // Zoom with the feet: along the line to the point.
     if(!point)return
     const a=point.map((v,i)=>v-eye[i]),b=point.map((v,i)=>v-at[i]),n=away(point,eye),m=away(point,at)
     assert(a.reduce((t,v,i)=>t+v*b[i],0)/n/m>1-1e-12,note+': the feet left their line')
     assert(m<=n+1e-9&&s.lens===from.lens)
   }
 }
 seen()
 await c.wheel(x,y,15,seen)
 const macro=!!s.inspect
 assert(macro,note+': 18 ticks do not reach the macro')
 await c.wheel(x,y,-18)
 back(c,from,note+', back in one movement')
 // The same with pauses, and with another number of ticks in each part.
 await c.lift();await c.wheel(x,y,9);await c.lift(700);await c.wheel(x,y,14,seen);await c.lift(700)
 await c.wheel(x,y,-5);await c.lift(700);await c.wheel(x,y,-18);await c.lift(700)
 back(c,from,note+', back in four movements')
 // Two fingers go further in one stroke.
 // Small steps, because the pupil of a macro closes within half a stop.
 const sizes=[]
 await c.pinch(x,y,6.5,160,()=>{check(c,x,y,note+', pinching',point);sizes.push(sizeUp(c,x,y,point))})
 jump=Math.max(jump,smooth(sizes,6.5/160,!!optic,note+', pinching'))
 await c.run(200);check(c,x,y,note+', pinched',point)
 await c.pinch(x,y,-6.5,40);await c.run(200)
 back(c,from,note+', pinched back')
 views++
}
// The answer comes after the lens has gone far beyond the start of a macro.
for(const [optic,ticks] of [[0,17],[3,44]]){
 const s=generate(0),c=await hands(s,{delay:3000})
 if(optic)Object.assign(s,{optic,lens:glass[optic][1],stop:4,focus:Math.max(s.focus,glass[optic][3])})
 const from=pose(s),{point}=selection(look(s,.52*W,.5*H))
 await c.wheel(.52,.5,ticks)
 assert(!s.inspect);assert.equal(s.lens,optic?from.lens:Math.round(from.lens*2**(ticks*tick)),'the zoom waits for nobody')
 await c.lift();await c.run(6000)
 check(c,.52,.5,'late answer',point)
 assert(optic?s.inspect:s.focus<3,'the late answer still counts')
 await c.wheel(.52,.5,-ticks);await c.lift(700)
 back(c,from,'back from a late answer')
}
// No macro in the daily mode: the lens ends at its longest, and what was
// asked beyond that is not owed on the way back.
{
 const s=generate(0),c=await hands(s,{macro:false}),from=pose(s),{point}=selection(look(s,.52*W,.5*H))
 await c.wheel(.52,.5,40);await c.lift()
 assert.equal(s.lens,2400);assert(!s.inspect);check(c,.52,.5,'2,400 mm',point)
 await c.wheel(.52,.5,-1)
 assert(s.lens<2400,'the first tick back does nothing')
 await c.wheel(.52,.5,-60);await c.lift()
 assert.equal(s.lens,6)
 assert(away(lensCentre(s),lensCentre({...s,...from}))<1e-9)
}
// Feet stop at a wall in front, and at one behind.
{
 const s=Object.assign(generate(0),{optic:1,lens:glass[1][1],stop:4}),eye=lensCentre(s)
 const wall=eye[2]+.5,c=await hands(s,{clear:(s,p)=>p[2]<wall&&p[2]>eye[2]-.4,macro:false})
 await c.wheel(.52,.5,20);await c.lift(400)
 assert(lensCentre(s)[2]<wall&&lensCentre(s)[2]>wall-.26,'in front of the wall')
 await c.wheel(.52,.5,-40);await c.lift(400)
 assert(lensCentre(s)[2]>eye[2]-.4&&lensCentre(s)[2]<eye[2]-.1,'back to the wall')
}
// Somebody who walks and looks around keeps looking where they do.
{
 const s=generate(0),c=await hands(s,{still:false}),{yaw,pitch}=s
 await c.wheel(.3,.4,14)
 assert.equal(s.yaw,yaw);assert.equal(s.pitch,pitch);assert(s.lens>500&&!s.inspect)
}
// A held ring stays held through a zoom and back.
{
 const s=generate(0),c=await hands(s)
 s.focus=1.4;c.af.manual(s)
 await c.wheel(.52,.5,3);await c.run(200);await c.wheel(.52,.5,-3);await c.lift()
 assert.equal(s.focus,1.4);assert(c.af.held(s))
}
// The camera goes through a window and never rests against a pane.
{
 const s=generate(0),hit=look(s,.52*W,.5*H)
 hit.panes=[.8,.6]
 startDetail(s,selection(hit),snapshot(s),{x:.52*W,y:.5*H,w:W,h:H})
 const {base}=s.inspect,at=[.2,.4].map(share=>base.range*share)
 let passed=0
 for(let k=0;k<400;k++){
   detailZoom(s,k/60)
   const d=s.inspect.distance
   for(const pane of at)assert(Math.abs(d-pane)>=.03-1e-12,'the lens touches a pane')
   passed=Math.max(passed,at.filter(p=>d<p).length)
 }
 assert.equal(passed,2);assert(s.inspect.distance>=.22-1e-12)
}
// A drop on a wet pane is seen, not looked through, also when the lens is set
// to the view behind it. Beside the drops the lens keeps to that view. Above
// it is the sky, which has no depth but is as far away as anything can be.
{
 const s=generate(13,13130),c=await hands(s),found={}
 s.focus=60
 for(let y=.2;y<.8;y+=.05)for(let x=.2;x<.8;x+=.05){
   const front=look(s,x*W,y*H,true),behind=look(s,x*W,y*H)
   found[front[5]===62?'drop':behind[0]===-2?'sky':'view']??=[x,y]
 }
 for(const [what,near,far] of [['drop',.2,.22],['view',100,1e5],['sky',1000,1000]]){
   const [x,y]=found[what],from=pose(s)
   await c.wheel(x,y,3);await c.lift(700)
   assert(s.focus>=near&&s.focus<=far,'a zoom onto the '+what+' sets the lens to '+s.focus+' m')
   const size=s.lens*imageScale(s),wanted=from.lens*2**(3*tick)*(what==='drop'?1/(1-.1/s.focus):1)
   // The dial has whole millimetres.
   assert(Math.abs(size/wanted-1)<=imageScale(s)/s.lens,'a zoom onto the '+what+' makes it '+(size/from.lens).toFixed(2)+' times as large')
   await c.wheel(x,y,-3);await c.lift(700)
   back(c,from,'back from the '+what)
 }
}
// From one surface of a macro to the next the pupil stays closed, also in a link.
{
 const s=generate(0),pick=(x,y)=>selection(look(s,x*W,y*H))
 startDetail(s,pick(.52,.5),snapshot(s),{x:.52*W,y:.5*H,w:W,h:H});detailZoom(s,1.2)
 assert(pinhole(s.inspect))
 startDetail(s,pick(.5,.5),undefined,{x:.5*W,y:.5*H,w:W,h:H});detailZoom(s,.1)
 assert(pinhole(s.inspect),'the iris springs open')
 const again=readSite(s,JSON.parse(JSON.stringify(siteRecord(s))))
 assert.equal(again.relay,1);assert.equal(again.base.lens,s.inspect.base.lens);assert(again.base.closed)
 delete s.inspect.base.closed
 assert(readSite(s,JSON.parse(JSON.stringify(siteRecord(s)))).relay<1)
}
// A prime has walked and its pupil has begun to close. A link opens exactly
// this picture, with the subject still a little beside the pointer. Links
// with a damaged correction open nothing.
{
 const s=Object.assign(generate(1,2919),{optic:3,lens:glass[3][1],stop:5.6}),c=await hands(s)
 await c.pinch(.33,.4,.1);await c.run(200)
 for(let k=0;k<200&&!(s.inspect?.relay>.2);k++){await c.pinch(.33,.4,.04,1);await c.run(200)}
 const {relay,base}=s.inspect
 assert(relay>.2&&relay<.9&&Math.hypot(...base.aside)>1e-4,'no picture between the prime and its macro')
 const copy=restoreLink(generate(1,2919),new URL(linkTo(s,'https://example.org/')).hash)
 assert.deepEqual(copy.inspect.base.aside,base.aside)
 assert.deepEqual(pack(copy).slice(1280),pack(s).slice(1280),'a link shows another picture')
 const record=()=>JSON.parse(JSON.stringify(siteRecord(s)))
 for(const [at,bad] of [[-1,null],[-1,1e300],[-2,'0'],[-3,1]]){
   const value=record(),data=value[1].at(-1)
   assert.equal(data.length,7);data[data.length+at]=bad
   assert.equal(readSite(s,value),null)
 }
 for(const bad of [null,7,'0000000',{length:7}]){const value=record();value[1][value[1].length-1]=bad;assert.equal(readSite(s,value),null)}
 // A far wall ends the walk, and what the glass misses there is metres wide.
 base.aside=[12,-7]
 assert.deepEqual(readSite(s,record()).base.aside,[12,-7])
 // The closed pupil has forgotten it.
 detailZoom(s,1)
 assert.equal(readSite(s,record()).base.aside,undefined)
}
// The ride into a macro and out of it shows the way. It is sharp on every
// picture and ends exactly where it says, also when it is cut short.
for(const reduced of [false,true])for(const cut of [0,1]){
 const s=generate(0),c=await finder(s,{look,options:{reduced:()=>reduced}}),px={x:.36*W,y:.42*H,w:W,h:H}
 const ride=rides({current:()=>c.scene,af:c.af,paint:c.paint,reduced:()=>reduced,now:()=>c.now,frameLoop:f=>c.later(f,16)})
 const hit=look(s,px.x,px.y),home=snapshot(s),from=pose(s)
 c.af.copy(s,home)
 c.af.choose(s,hit,px)
 assert(startDetail(s,selection(hit),home,px))
 let done=0
 const {point}=s.inspect,way=[],film=()=>way.push(sizeUp(c,.36,.42,point))
 film()
 ride.into(s,5,()=>done++)
 if(cut&&!reduced){await c.run(200);assert(ride.active&&!done);ride.finish()}
 else for(let k=0;k<80&&!done;k++){await c.run(16);film();const at=look(s,W/2+(s.inspect.base.u*W),H/2-(s.inspect.base.v*W));assert(blur(s,at[1])<=confusion(s)*1.0001,'blurred on the ride')}
 if(!reduced&&!cut){
   assert(way.length>30);calm(way,'The ride in')
   assert(way.every(r=>Math.hypot(...r.aside)<.05),'the ride in leaves its subject')
 }
 assert.equal(done,1);assert.equal(s.inspect.amount,5);assert(!ride.active)
 s.inspect.panX=.4
 const eyes=[]
 way.length=0;detailZoom(s,s.inspect.amount,true);film()
 ride.home(s,()=>done++)
 for(let k=0;k<120&&done<2;k++){
   await c.run(16);eyes.push(lensCentre(s));film()
   if(cut&&k===12)ride.finish()
 }
 assert.equal(done,2);back({scene:s},from,'home again');assert(!s.inspect)
 if(!reduced&&!cut){
   assert(eyes.length>20,'the way home is a jump');calm(way,'The way home')
   assert(Math.hypot(...way.at(-1).aside)<.05,'the subject is not where it was')
 }
}
// Another scene ends a ride, and it changes nothing any more.
{
 const s=generate(0),c=await finder(s,{look}),px={x:W/2,y:H/2,w:W,h:H}
 const ride=rides({current:()=>c.scene,af:c.af,paint:c.paint,now:()=>c.now,frameLoop:f=>c.later(f,16)})
 startDetail(s,selection(look(s,px.x,px.y)),snapshot(s),px)
 ride.into(s,5,()=>assert.fail('a ride of another scene arrived'))
 await c.run(100)
 const {amount}=s.inspect
 c.scene=generate(1,2919);await c.run(3000)
 assert.equal(s.inspect.amount,amount);assert(!ride.active)
}
console.log('Approach: '+views+' views from the wide lens into a macro and exactly back, on a zoom and on a prime. Where the macro begins the picture moves '+jump.toFixed(2)+' px at most')
