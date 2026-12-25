// One autofocus for everything that changes the picture. An analytic world
// answers its depth queries here, and the test holds the clock. What the
// kernel answers is the subject of tests/subject-depth.mjs, and the whole
// camera of tests/focus.py.
import assert from 'node:assert/strict'
import {blur,confusion,sharp,reach,sight} from '../dist/autofocus.js'
import {dioptres,metres,farthest,infinity} from '../dist/zoom.js'
import {Darkroom} from '../dist/darkroom.js'
import {generate,object,formats,pack} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {frameBasis,lensCentre} from '../dist/spatial.js'
import {pointRay} from '../dist/stage.js'
import {finder,W,H} from './finder-fixture.mjs'

const near=(a,b,tol,note='')=>assert(Math.abs(a-b)<=tol,`${note} ${a} != ${b}`)
const dot=(a,b)=>a.reduce((t,x,i)=>t+x*b[i],0)

// A stage of spheres in front of a wall. The camera stands at negative z.
function stage(objects,extra={}){
 const s=Object.assign(generate(0),{objects:objects.map(o=>object(...o)),target:[0,.3,0],pitch:0,yaw:0,distance:2.5,
   lens:55,stop:4,focus:2.278,sensor:0},extra)
 return s
}
// The nearest thing on the ray of a pixel, as the kernel reports it.
async function camera(scene,{wall=9,pane=null,...options}={}){
 function look(s,x,y,surface){
   const eye=lensCentre(s),ray=pointRay(s,W,H,x,y),n=Math.hypot(...ray),d=ray.map(v=>v/n),[axis]=frameBasis(s)
   let best=Infinity,id=-2
   s.objects.forEach((o,i)=>{
     const c=[o.x-eye[0],o.y-eye[1],o.z-eye[2]],b=dot(c,d),q=o.r**2-(dot(c,c)-b*b)
     if(q>0&&b-Math.sqrt(q)>1e-6&&b-Math.sqrt(q)<best){best=b-Math.sqrt(q);id=i}
   })
   for(const [z,k,clear] of [[wall,-4],[pane,-5,true]]){
     if(z==null||clear&&!surface)continue
     const u=(z-eye[2])/d[2]
     if(u>1e-6&&u<best){best=u;id=k}
   }
   // Behind a wet pane the kernel gives the sky no depth at all.
   if(id===-2)return Object.assign([-2,0,0,0,0,-1,0,1,0,0,0,0],{ray:[...d,0,0,0]})
   const p=eye.map((v,i)=>v+d[i]*best),o=s.objects[id]
   const normal=o?[(p[0]-o.x)/o.r,(p[1]-o.y)/o.r,(p[2]-o.z)/o.r]:[0,0,1]
   const hit=Object.assign([id,best*dot(d,axis),...p,o?id:7,...normal,0,0,0],{ray:[...d,0,0,0]})
   // A ray that goes on through clear glass says where the glass was.
   const at=pane!=null&&!surface?(pane-eye[2])/d[2]/best:0
   if(at>0&&at<1)hit.panes=[at,at]
   return hit
 }
 return finder(scene,{look,...options})
}
const off=(s,depth,focus=s.focus)=>blur(s,depth,focus)/confusion(s)
const frontOf=(s,i)=>{
 const o=s.objects[i],eye=lensCentre(s),c=[o.x-eye[0],o.y-eye[1],o.z-eye[2]],range=Math.hypot(...c)
 return (range-o.r)/range*dot(c,frameBasis(s)[0])
}

// The disc of the lens equation, for every body. A subject at infinity too.
for(const [k,[,w,h]] of formats.entries())for(const [f,N,F,D] of [[24,2.8,3,7],[55,4,2.278,2.549],[135,5.6,40,1e9],[1132,2.8,6,32]]){
 const s={type:9,sensor:k,lens:f,stop:N,focus:F,optic:0}
 const c=Math.abs(D-F)/D*f*f/(N*(F*1000-f))
 near(blur(s,D),c,1e-6*c+1e-9,'thin lens')
 near(confusion(s),Math.hypot(w,h)/1500,1e-12)
 near(blur(s,metres(s,dioptres(s,F)+reach(s)))/confusion(s),1,1e-6,'depth of field')
}
// 999 to 1000 m is infinity on the ideal zoom. A peak behind it is meant as it is.
const tele={type:6,sensor:0,lens:2400,stop:8,optic:0}
assert.equal(dioptres(tele,1000),0)
near(dioptres(tele,5536),1/5536,1e-12)
assert.equal(pack({...generate(0),focus:1000})[35],1e7)
near(pack({...generate(0),focus:5536})[35],5536,1e-2)

// A composition keeps its focus until the photographer moves. Its subject is
// the surface it was focused on, and it keeps the small margin behind it.
{
 const c=await camera(stage([[0,.3,0,.25]],{focus:2.35}))
 await c.run(8000)
 assert.equal(c.scene.focus,2.35,'opening a view moved its focus')
 assert(c.asked.length<=3,'a view at rest keeps asking: '+c.asked.length)
 assert(!c.af.state(c.scene).manual)
 const margin=dioptres(c.scene,2.35)-dioptres(c.scene,frontOf(c.scene,0))
 await c.move(600,(s,k)=>{s.distance=2.5-.9*k})
 near(dioptres(c.scene,c.scene.focus)-dioptres(c.scene,frontOf(c.scene,0)),margin,1e-6,'margin')
 assert(off(c.scene,frontOf(c.scene,0))<1)
 // Focused on nothing that can be seen: the first move takes the nearest thing.
 const d=await camera(stage([[0,.3,0,.25]],{focus:.9}))
 await d.run(3000)
 assert.equal(d.scene.focus,.9)
 await d.move(100,(s,k)=>{s.yaw=.02*k});await d.run(1500)
 near(d.scene.focus,frontOf(d.scene,0),2e-3,'the subject of a view without one')
}
// Around a subject: every picture is focused on it, without a ray.
{
 const c=await camera(stage([[0,.3,0,.25],[.9,.3,2,.3]]))
 await c.tap(.5,.5);await c.run(600)
 const rays=c.asked.length,site=c.book.subject.site
 assert.equal(site.object,0)
 const from=c.trace.length
 await c.move(320,(s,k)=>{s.yaw=.5*k;s.distance=2.5-.6*k;s.lens=Math.round(55+60*k)})
 for(const {goal,lens} of c.trace.slice(from))assert(goal>0&&lens)
 const p=site&&c.look(c.scene,...(()=>{const q=c.af.state(c.scene,true).at;return [q.x*W,q.y*H]})(),false)
 assert(off(c.scene,p[1])<.05,'subject lost by '+off(c.scene,p[1]))
 assert(c.asked.length-rays<=4,'too many rays for a movement of a third of a second')
}
// The motor: no picture jumps by more than the depth of field while the view
// moves, the lens arrives in 300 ms at rest, and it never turns back.
{
 const c=await camera(stage([[0,.3,0,.25],[.2,.3,-1.2,.12]],{lens:85,stop:2}))
 await c.tap(.5,.5);await c.run(900)
 const at=sight(c.scene,[.2,.3,-1.32],W,H),start=c.now,from=c.trace.length
 assert(at.x<1,'the second subject is in the frame')
 await c.tap(at.x,at.y);await c.run(900)
 const path=c.trace.slice(from).map(({t,focus,goal})=>({t,p:dioptres(c.scene,focus),goal:dioptres(c.scene,goal)}))
 const end=path.at(-1),asked=path.find(q=>q.goal===end.goal).t
 near(end.p,1/c.look(c.scene,at.x*W,at.y*H,false)[1],1e-6,'arrived')
 const settled=path.find(q=>Math.abs(q.p-end.p)<=reach(c.scene)).t
 assert(settled-asked<=300,'the lens takes '+(settled-asked)+' ms')
 assert(path.length>8,'the lens jumps')
 for(let k=1;k<path.length;k++)assert(path[k].p>=path[k-1].p-1e-12,'the lens hunts')
 // The same while the camera moves on.
 const back=await camera(stage([[0,.3,0,.25],[.2,.3,-1.2,.12]],{lens:85,stop:2}))
 await back.tap(at.x,at.y);await back.run(900)
 back.af.choose(back.scene,Object.assign(back.look(back.scene,W/2,H/2,false),{}),{x:W/2,y:H/2})
 const n=back.trace.length
 await back.move(700,(s,k)=>{s.yaw=.04*k})
 const steps=back.trace.slice(n-1).map(q=>dioptres(back.scene,q.focus))
 for(let k=1;k<steps.length;k++){
   assert(Math.abs(steps[k]-steps[k-1])<=2.01*reach(back.scene),'a jump past the depth of field')
   assert(steps[k]<=steps[k-1]+1e-9,'the lens hunts while it moves')
 }
 await back.run(320)
 near(dioptres(back.scene,back.trace.at(-1).focus),dioptres(back.scene,back.scene.focus),reach(back.scene),'settled after a move')
 // Without animations it is there at once.
 const calm=await camera(stage([[0,.3,0,.25]],{focus:4,lens:85,stop:2}),{options:{reduced:()=>true}})
 await calm.tap(.5,.5)
 assert.equal(calm.trace.at(-1).focus,calm.scene.focus)
}
// What the finder shows on the way is never what a photograph records.
{
 const c=await camera(stage([[0,.3,0,.25]],{focus:6,lens:85,stop:2}))
 await c.tap(.5,.5);await c.run(60)
 assert(c.room.shown&&Math.abs(c.room.shown.focus-c.scene.focus)>.5,'the lens is on its way')
 near(c.scene.focus,frontOf(c.scene,0),1e-3,'the scene holds the goal')
 near(sceneFrame(c.scene,{aspect:1.5}).params[35],c.scene.focus,1e-5,'an exposure takes the goal')
 const finder=Darkroom.prototype.asShown.call(c.room,c.scene,()=>sceneFrame(c.scene,{aspect:1.5}).params[35])
 near(finder,c.room.shown.focus,1e-5,'the finder shows the way')
 near(c.scene.focus,frontOf(c.scene,0),1e-3)
 // An exposure stops the motor, and it goes on behind it.
 c.busy=true
 const pictures=c.trace.length
 await c.run(2000)
 assert.equal(c.trace.length,pictures,'the finder drew into an exposure')
 c.busy=false;await c.run(600)
 assert.equal(c.room.shown,null)
}
// A subject that leaves the frame hands over to what the focus point covers.
{
 const c=await camera(stage([[0,.3,0,.25]]))
 await c.tap(.5,.5);await c.run(700)
 const before=c.scene.focus
 await c.move(300,(s,k)=>{s.target=[-3*k,.3,0]});await c.run(1500)
 const wall=c.look(c.scene,W/2,H/2,false)[1]
 assert(wall>2*before)
 near(c.scene.focus,wall,1e-3,'the wall behind')
 // Back again: it is the wall that is followed now, not a memory.
 await c.move(300,(s,k)=>{s.target=[k-3,.3,0]});await c.run(1500)
 assert(off(c.scene,c.look(c.scene,c.af.state(c.scene,true).at.x*W,H/2,false)[1])<1)
}
// Somebody walks through the picture. The lens waits, and it goes over only to
// something that stays. When that has gone it comes back.
{
 const c=await camera(stage([[0,.3,0,.25],[3,.3,-1.3,.1]],{lens:85,stop:2}))
 await c.tap(.5,.5);await c.run(700)
 const goal=c.scene.focus,start=c.trace.length
 c.scene.objects[1].x=0
 await c.move(200,(s,k)=>{s.yaw=.001*k})
 c.scene.objects[1].x=3
 await c.move(900,(s,k)=>{s.yaw=.001+.001*k});await c.run(600)
 for(const r of c.trace.slice(start))near(r.goal,goal,2e-3,'a passer-by took the focus')
 c.scene.objects[1].x=0
 await c.move(200,(s,k)=>{s.yaw=.002+.001*k});await c.run(3000)
 near(c.scene.focus,frontOf(c.scene,1),5e-3,'something stays in front of the subject')
 c.scene.objects[1].x=3
 await c.move(200,(s,k)=>{s.yaw=.003+.001*k});await c.run(3000)
 near(c.scene.focus,goal,5e-3,'the subject can be seen again')
}
// A slow, a failing and a lost depth query delay the focus. They never drop it.
for(const [name,trouble] of Object.entries({slow:c=>{c.delay=6000},failing:c=>{c.fail=5},lost:c=>{c.hang=1}})){
 const c=await camera(stage([[0,.3,0,.25]],{focus:6}))
 c.af.manual(c.scene);await c.run(2000)
 trouble(c)
 let answer
 const asked=c.af.aim(W/2,H/2).then(hit=>{answer=hit;c.af.choose(c.scene,hit,{x:W/2,y:H/2})})
 // The photographer goes on turning meanwhile.
 await c.move(400,(s,k)=>{s.yaw=.05*k})
 assert(!answer);assert.equal(c.scene.focus,6)
 await c.run(27000);await asked
 assert(off(c.scene,frontOf(c.scene,0))<.3,name+' query: the subject is '+off(c.scene,frontOf(c.scene,0))+' times out of focus')
}
// The newest question wins, whenever the older answers come in.
{
 const c=await camera(stage([[0,.3,0,.25],[.5,.3,-.6,.12]]))
 const at=sight(c.scene,[.5,.3,-.72],W,H)
 c.delay=900
 const first=c.af.aim(W/2,H/2)
 await c.run(100)
 c.delay=20
 const second=c.af.aim(at.x*W,at.y*H)
 await c.run(3000)
 assert.equal(await first,null)
 assert.equal((await second)[0],1)
 // Another view was opened: the answer belongs to nobody.
 const late=c.af.aim(W/2,H/2)
 c.scene=stage([[0,.3,0,.2]],{focus:3})
 await c.run(3000)
 assert.equal(await late,null)
 assert.equal(c.scene.focus,3)
}
// The autofocus checks its subject on its own. Such a question gives way to
// one that is open, and never takes its place.
{
 const room=Object.create(Darkroom.prototype),open=[]
 room.depthAt=x=>new Promise(done=>open.push(()=>done(x)))
 const asked=room.pick(1,0),tool=room.pick(2,0)
 assert.equal(await room.pick(3,0,0,false,{idle:true}),null)
 open[0]();assert.equal(await asked,1)
 assert.equal(await room.pick(3,0,0,false,{idle:true}),null)
 open[1]();assert.equal(await tool,2)
 const idle=room.pick(4,0,0,false,{idle:true})
 open[2]();assert.equal(await idle,4);assert.equal(open.length,3)
 // One that was already waiting for finer geometry gives way as well.
 const rays=[],late=Object.assign(Object.create(Darkroom.prototype),{team:[{postMessage:m=>rays.push(m)}],pendingPick:0,canvas:{},syncWorld(){},asked:1})
 assert.equal(await Promise.race([late.rayPick(1,2,0,false,{idle:true},null,null,[]),Promise.resolve('sent')]),null)
 assert.equal(rays.length,0)
 late.asked=0;late.rayPick(1,2,0,false,{idle:true},null,null,[])
 assert.equal(rays.length,1)
}
// The ring under the fingers stays where it is, whatever moves, until a tap.
{
 const c=await camera(stage([[0,.3,0,.25]]))
 await c.tap(.5,.5);await c.run(700)
 c.scene.focus=1.2;c.af.manual(c.scene);c.paint()
 assert(c.af.state(c.scene).manual&&c.af.held(c.scene))
 const rays=c.asked.length
 await c.move(500,(s,k)=>{s.yaw=.6*k;s.distance=2.5-k;s.lens=55+Math.round(50*k)});await c.run(4000)
 assert.equal(c.scene.focus,1.2);assert.equal(c.asked.length,rays)
 // Another lens on the camera does not change who focuses.
 c.scene.focus=1.7;c.af.keep(c.scene)
 assert(c.af.held(c.scene))
 // Undo brings the hand back with the distance.
 const saved=structuredClone(c.scene)
 c.af.copy(c.scene,saved)
 await c.tap(.5,.5)
 assert(!c.af.state(c.scene).manual);assert.notEqual(c.scene.focus,1.7)
 c.scene=saved;c.paint();await c.run(2000)
 assert(c.af.held(c.scene));assert.equal(c.scene.focus,1.7)
}
// Through clear glass the lens stays on the plane it is on.
{
 const glass=[[0,.3,0,.25]],pane=-1.6
 const c=await camera(stage(glass),{pane})
 let hit=await c.tap(.5,.5)
 assert.equal(hit[0],0,'focus goes through a window');assert(!hit.pane)
 c.scene.focus=.92;c.af.manual(c.scene)
 hit=await c.tap(.5,.5)
 assert.equal(hit[0],-5,'focused on the pane, a tap stays on it');assert(hit.pane)
 near(c.scene.focus,.9,1e-6)
 c.scene.focus=2.2;c.af.manual(c.scene)
 hit=await c.tap(.5,.5,{glass:true})
 assert.equal(hit[0],-5,'Alt takes the glass itself')
 // And the pane is what is followed.
 await c.move(300,(s,k)=>{s.distance=2.5-.4*k});await c.run(1500)
 near(c.scene.focus,.5,1e-6)
 // A cup in front of the window is not the window.
 c.scene.focus=.3;c.af.manual(c.scene)
 hit=await c.tap(.5,.5)
 assert.equal(hit[0],0,'only a lens that is set to the pane stays on it')
}
// A wide lens shows the pane and the view behind it sharp at once. The plane
// in use is the one that the lens is set to, and the question that nobody
// needs is not asked.
{
 const c=await camera(stage([[0,.3,0,.25]],{lens:20,stop:16}),{pane:-1.6}),s=c.scene,view=frontOf(s,0)
 assert(off(s,.9,view)<1&&off(s,view,.9)<1,'both planes must be in the depth of field')
 for(const [focus,id,rays] of [[.9,-5,2],[.97,-5,2],[view,0,1],[2,0,1],[8,0,1]]){
   s.focus=focus;c.af.manual(s)
   const before=c.asked.length,hit=await c.tap(.5,.5)
   assert.equal(hit[0],id,'set to '+focus+' m a tap goes to '+hit[1]+' m')
   assert.equal(c.asked.length-before,rays,'rays for a tap at '+focus+' m')
   near(s.focus,id<0?.9:view,1e-6)
 }
}
// The same for a composition, which nobody has pointed at. Its subject is the
// plane that it was focused on, and not whatever is sharp in front of that.
for(const [focus,onPane] of [[.93,true],[2,false],[5,false]]){
 const c=await camera(stage([[0,.3,0,.25]],{lens:20,stop:16,focus}),{pane:-1.6}),s=c.scene
 assert(off(s,.9)<1,'the pane must be in the depth of field')
 await c.run(3000)
 assert.equal(s.focus,focus);assert.equal(c.book.glass,onPane,'a composition at '+focus+' m')
 const hit=await c.tap(.5,.5)
 assert.equal(hit[0],onPane?-5:0,'composed at '+focus+' m a tap goes to '+hit[1]+' m')
 // And the way there does not depend on how long somebody looked first.
 const d=await camera(stage([[0,.3,0,.25]],{lens:20,stop:16,focus}),{pane:-1.6})
 assert.equal((await d.tap(.5,.5))[0],hit[0])
}
// A pane that is not even sharp is no subject, however near the middle it is.
{
 const c=await camera(stage([[0,.3,0,.25],[.35,.3,-1,.1]],{focus:4}),{pane:-1.6}),s=c.scene
 await c.run(3000)
 assert(!c.book.glass);assert.equal(c.book.subject.site.object,0)
}
// Seen at an angle the pane is nearer at one end. It is still the same plane.
{
 const c=await camera(stage([],{yaw:.7}),{pane:-.6,wall:9})
 let hit=await c.tap(.2,.5,{glass:true})
 assert.equal(hit[0],-5)
 const far=hit[1],at=hit[2]
 assert(off(c.scene,far)<1e-6)
 hit=await c.tap(.8,.5)
 assert.equal(hit[0],-5,'a tap elsewhere on the pane leaves its plane')
 assert(Math.abs(hit[2]-at)>.5&&off(c.scene,far)>1,'the test needs a pane that is not equally far')
 // The view through it is a tap away once the lens is set to the view.
 c.scene.focus=12;c.af.manual(c.scene)
 hit=await c.tap(.2,.5)
 assert.equal(hit[0],-4)
}
// The sky is infinitely far away and stays there. A mountain is not.
{
 const c=await camera(stage([],{focus:4}),{wall:null})
 await c.tap(.5,.5);await c.run(700)
 assert.equal(c.scene.focus,infinity)
 const d=await camera(stage([],{focus:4,lens:2000}),{wall:5536})
 await d.tap(.5,.5);await d.run(700)
 near(d.scene.focus,5538.5,.01,'a peak');assert(d.scene.focus<farthest)
 assert(off(d.scene,5538.5,infinity)>1,'infinity would blur it')
}
// The sky under the finger is a direction, not the whole sky. When the camera
// turns away from it, focus goes to what the focus point covers then.
{
 const c=await camera(stage([],{focus:4}),{wall:null}),s=c.scene,eye=lensCentre(s)
 const turn=(s,yaw)=>{s.yaw=yaw;const [axis]=frameBasis(s);s.target=eye.map((x,i)=>x+s.distance*axis[i])}
 const later={...s},x=.92
 turn(later,-.14)
 const gone=k=>sight(later,eye.map((v,i)=>v+pointRay(s,W,H,x*W,H/2)[i]*k),W,H).x
 assert(gone(1)<0||gone(1)>1,'the tapped sky must leave the frame')
 const way=pointRay(later,W,H,x*W,H/2),n=Math.hypot(...way)
 s.objects=[object(...way.map((v,i)=>eye[i]+3*v/n),.12)]
 const hit=await c.tap(x,.5);await c.run(700)
 assert.equal(hit[0],-2);assert.equal(s.focus,infinity)
 await c.move(400,(s,k)=>turn(s,-.14*k));await c.run(3000)
 assert(off(s,frontOf(s,0))<.3,'the sky has left the frame and holds the focus at '+s.focus+' m')
}
// A prime keeps its own near limit, and a macro is left alone.
{
 const c=await camera(stage([[0,.3,0,.25]],{distance:.5,focus:.4}),{options:{near:()=>.45}})
 await c.tap(.5,.5)
 near(c.scene.focus,.45,1e-12)
 const s=c.scene,rays=c.asked.length
 s.inspect={base:{},distance:.1,deep:true,relay:1};s.focus=.1
 await c.move(300,(s,k)=>{s.yaw=.2*k});await c.run(2000)
 assert.equal(s.focus,.1);assert.equal(c.asked.length,rays)
}
assert(sharp({type:0,sensor:0,lens:24,stop:8,focus:3,optic:0},4))
console.log('Autofocus: compositions rest, subjects are followed, the motor is bounded, late answers count')
