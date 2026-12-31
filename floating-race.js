// At the same northing a narrow channel has fast and slow lanes. Both
// hulls are the same floating toy. Neither has a prescribed trajectory.
import {add,change,remove,live} from './made.js?v=a24778a34563'
import {thrown,TICK} from './throw.js?v=a24778a34563'
import {pushWater,stroke} from './stir.js?v=a24778a34563'
import {sectionAt} from './runoff.js?v=a24778a34563'
import {filmScale} from './world.js?v=a24778a34563'
import {liquidHit} from './impacts.js?v=a24778a34563'
import {waterChart} from './water.js?v=a24778a34563'
import {leafDrift,leafWater,afloat} from './drifting-leaves.js?v=a24778a34563'

const blue=[.018,.32,.93],line=s=>waterChart(s)?.current
const pair=s=>s.made?.filter(r=>r.what==='toy:duck'&&r.does?.racer)||[]
export const underway=s=>pair(s).some(r=>r.does.fall)
// Stakes are ordinary fixed pieces. The creek, contact solver and
// camera see the same positions, including in a saved experiment.
const courses={
 gate:[[2,-.37,.18],[2,.39,.18]],
 slalom:[[1.28,-.15,.17],[2.31,.28,.174],[3.21,-.42,.16]]
}
const stake=r=>r.what==='shape:post'&&Object.hasOwn(courses,r.does?.course)
export const raceCourse=s=>s.made?.find(stake)?.does.course??'open'
function setCourse(s,q,course){
 const old=s.made?.filter(stake)??[]
 if(old.length)remove(s,old.map(r=>r.id))
 if(!Object.hasOwn(courses,course))return
 const places=courses[course].map(([along,f,a])=>{
   const z=q.outlet-4+along,row=sectionAt(q,z)
   return {what:'shape:post',at:[row.x+row.r*f,-5.01,z],size:[a*2,5.17,a*2],
     matter:'oak',does:{fixed:true,course}}
 })
 add(s,places)
}
export function stageRace(s,{lane=6,course=raceCourse(s)}={},release=false){
 const q=line(s)
 if(!q?.edge.length)return
 if(course!==raceCourse(s))setCourse(s,q,course)
 const old=pair(s),z=q.outlet-4,a=sectionAt(q,z)
 const [x0,z0]=q.edge,x1=q.edge.at(-2),z1=q.edge.at(-1)
 const yaw=-Math.atan2(z1-z0,x1-x0),dx=Math.sin(yaw),dz=Math.cos(yaw)
 const finish=[x0+(s.ox||0),z0+(s.oz||0),dx,dz]
 if(!old.length){
   for(const [x,z,d] of [[x0,z0,Math.PI],[x1,z1,0]])
     add(s,{what:'toy:pennant',at:[x,-.1,z],turn:[yaw+d,0,0],does:{fixed:true}})
 }
 for(const [racer,f,colour] of [['Yellow',.22*(4-lane),null],['Blue',.33,blue]]){
   const at=[a.x+a.r*f,release?.12:-.03,z]
   const does={racer,lane,finish,...!release&&{float:true}}
   const spec={what:'toy:duck',at,turn:[Math.atan2(a.u+f*a.v,1),0,0],does,colour}
   const record=old.find(r=>r.does.racer===racer)
   const id=record?change(s,record.id,spec).id:add(s,spec)[0]
   if(release)thrown(s,id)
 }
 // A submerged gravel bar under the reach. Anchor its base at the
 // bare lake floor and orient the crown with the incoming channel.
 if(!old.length){
   const z=q.outlet-2,b=sectionAt(q,z)
   add(s,{what:'shape:gravel',at:[b.x,-4.996,z],turn:Math.atan(b.u),
     size:[22,4.64,23],does:{seed:s.seed,fixed:true,crown:9.2,planted:true,leafDrift:true}})
 }
}
export function standings(s){
 const list=pair(s)
 if(list.length!==2)return
 const result=list.map(r=>{
   const {racer,lane,fall,finish}=r.does
   const shown=live.get(r.id),pose=shown?.release===fall?.k?shown:null
   const [x,z,u,v]=finish
   const ahead=pose?(pose.x+(s.ox||0)-x)*u+(pose.z+(s.oz||0)-z)*v:0
   return {racer,lane,ahead,time:pose?.crossed==null||!fall?.p?null:pose.crossed-fall.k*TICK}
 })
 return result
}
export function raceReading(s){
 const race=standings(s)
 if(!race)return ''
 const [a,b]=race
 if(!underway(s))return 'Lane '+a.lane
 const finished=race.filter(o=>o.time!=null).sort((a,b)=>a.time-b.time)
 if(finished.length)return finished[0].racer+' wins'
 const lead=a.ahead-b.ahead
 if(Math.abs(lead)<.05)return 'Level'
 return (lead>=0?'Yellow +':'Blue +')+Math.abs(lead).toFixed(1)+' m'
}

// A race allows three directed splashes. Their locations become ordinary
// water edits, so the result of a stroke depends on where both floats
// have drifted and on what the other waves are doing at the time.
export function strokesLeft(s){
 const records=pair(s),fall=records[0]?.does.fall
 if(!fall?.p||records.some(r=>{
   const p=live.get(r.id)
   return p?.release===r.does.fall?.k&&p.crossed!=null
 }))return null
 const start=fall.k*TICK,times=new Set()
 const add=q=>{if(stroke(q)&&q[2]>=start&&q[2]<=s.time)times.add(q[2])}
 for(const q of s.ripples??[])add(q)
 // The water packet has a fixed size. Additional drops in
 // the river cannot grant extra turns by evicting an earlier splash.
 for(const e of s.journal?.events??[])if(e.time>=start&&e.time<=s.time)add(e.changes.ripples?.at(-1))
 const left=Math.max(0,3-times.size),since=s.time-Math.max(start,...times)
 const progress=left?Math.min(1,Math.max(0,since/.8)):0
 return {left,ready:progress===1,progress}
}
export function splashBehind(s){
 if(!strokesLeft(s)?.ready)return false
 const r=pair(s).find(r=>r.does.racer==='Yellow'),p=r&&live.get(r.id)
 if(!p||p.release!==r.does.fall?.k)return false
 const a=sectionAt(line(s),p.z)
 if(!a)return false
 const dx=a.u+(p.x-a.x)/a.r*a.v,forward=1/Math.hypot(dx,1)
 return pushWater(s,p.x-.22*dx*forward,p.z-.22*forward,2.5*dx*forward,2.5*forward,.52)
}

// Splash from the tapped point towards the nearer float. Both racers
// can feel the impulse, which is applied only to the water. No snapping
// onto a hull or changing the strength to compensate for a missed throw.
export function splashRace(s,hit){
 if(!hit||!liquidHit(s,hit)||!strokesLeft(s)?.ready)return false
 const x=hit[2],z=hit[4]
 let best=Infinity,dx,dz
 for(const r of pair(s)){
   const p=live.get(r.id)
   if(!p||p.release!==r.does.fall?.k)continue
   const d=Math.hypot(p.x-x,p.z-z)
   if(d<best){dx=p.x-x;dz=p.z-z;best=d}
 }
 if(!(best>.001&&best<Infinity))return false
 return pushWater(s,x,z,2.5*dx/best,2.5*dz/best,.52)
}

function racerPose(r){
 const p=live.get(r.id)
 return p&&r.does.fall?.p&&p.release===r.does.fall.k?p:{x:r.at[0],z:r.at[2]}
}

// Aim the two-subject view at the race itself. A fixed lead angle can
// hide one hull behind the other. As the gap narrows approach a broadside
// view of the pair. Which edge of the course we start on fixes the sign,
// even if a late splash carries a boat across its neighbour's path.
export function frameRacers(s,aspect=1.5){
 const racers=pair(s)
 if(racers.length!==2||!(aspect>0)||!Number.isFinite(aspect))return null
 const {sin,cos,hypot,atan2,atan,PI}=Math
 const [a,b]=racers.map(racerPose)
 const dx=.5*(a.x-b.x),dz=.5*(a.z-b.z)
 const sign=racers[0].at[0]>racers[1].at[0]?1:-1
 const normal=PI-atan2(sign*dz,.5*(sign*dx+hypot(.052,dx)))
 const ideal=normal-atan(hypot(dx,dz)/.555)
 // When a stake can split the pack the hulls can exchange sides.
 // Keep the same downstream bearing and rise over a close pass.
 const course=raceCourse(s)!=='open'
 const near=1.925,yaw=course?5*PI/6:.5*(near+ideal+hypot(.112,ideal-near))
 const f=filmScale(s,1,1/aspect)
 const vertical=f*aspect
 // A second, shorter rise clears head-on overlaps at contact
 // without magnifying small changes of spacing on the long shot.
 const r2=dx*dx+dz*dz
 const pitch=course?.14+.98/(1+3.36*r2)+.135/(1+15*r2)**2:.161*Math.min(1,1.32/vertical)
 const u=sin(yaw),v=cos(yaw),c=cos(pitch),h=sin(pitch)
 // Half of the separation in camera axes. The sixth norm smoothly
 // satisfies both frame margins and a minimum eye-to-hull distance.
 const x=dx*v-dz*u,z=dx*u+dz*v,y=z*h,t=z*c
 const wide=f*x/(course?.28:.287),high=vertical*y/(course?.18:.151)
 const arm=Math.max(1.06,.88*vertical)
 const d=((arm+hypot(.12,t))**6+wide**6+high**6)**(1/6)
 // A midpoint in metres does not generally bisect a photograph.
 // The nearer hull appears larger. Shift the eye sideways so the
 // projected offsets (x-side)/(d+t) and (-x-side)/(d-t) cancel.
 const side=-x*t/d,up=-y*t/d,reach=d*c-up*h
 return {target:[.5*(a.x+b.x)+side*v-u*reach,.12+d*h+up*c,.5*(a.z+b.z)-side*u-v*reach],
   yaw,pitch,focus:d}
}

// A fixed view for placing splashes. Include the outer lanes and
// both finish pennants. Solve the four framing inequalities directly
// for the distance, including the shorter depth at the near bank.
export function frameCourse(s,aspect=1.5,screenHeight=Infinity){
 const q=line(s)
 if(!q?.edge.length||!(aspect>0))return null
 const z=q.outlet-2,a=sectionAt(q,z),first=sectionAt(q,z-2)
 const compact=screenHeight<=486&&screenHeight*aspect>=519
 screenHeight=Math.max(288,screenHeight)
 // On short screens, split the difference between looking along
 // the creek and looking squarely across the finishing line.
 const cross=(q.edge.at(-1)-q.edge[1])/(q.edge.at(-2)-q.edge[0])
 const yaw=Math.atan2(compact&&Number.isFinite(cross) ? .5*(cross-a.u):-a.u,-1),pitch=1.11,f=filmScale(s,1,1/aspect)
 const u=Math.sin(yaw),v=Math.cos(yaw),h=Math.sin(pitch),c=Math.cos(pitch)
 // Leave room for the two rows of tools and a caption on a phone.
 const width=screenHeight*aspect
 const margin=compact?61:width<936?256:68
 const top=Math.min(.395,.5-Math.min(.45,margin/screenHeight))
 const bottom=Math.min(.395,.5-Math.min(.425,(width<500?179:142)/screenHeight))
 const shift=(top-bottom)*.5
 const offset=compact?(a.x-first.x)*v-2*u:0
 const gap=compact?(Math.max(.11*(width-32),width/2-314)-5)/width:.444
 let d=0
 for(const side of [-1,1])for(const y of [0,.42]){
   const k=side<0?0:q.edge.length-2
   for(const [x,n] of [[first.x+(compact?.715:.78)*first.r*side,z-2.26],[q.edge[k],q.edge[k+1]+.16]]){
     const X=x-a.x,Z=n-z,r=X*u+Z*v,l=c*r-h*y
     const across=Math.abs(X*v-Z*u+offset)*f/(n<z?gap:.444)-l,dy=(r*h+y*c)*f*aspect
     d=Math.max(d,across,(dy-top*l)/(top-shift),(-dy-bottom*l)/(bottom+shift))
   }
 }
 const b=d*shift/(f*aspect),reach=d*c+b*h
 return {target:[a.x-reach*u-offset*v,d*h-b*c,z-reach*v+offset*u],yaw,pitch,focus:d}
}

// Travel beside the float at a constant offset. The current can make
// the hull pitch and roll freely without ever rolling the horizon.
export function frameDuck(s,aspect=1.5){
 const r=pair(s).find(r=>r.does.racer==='Yellow')
 if(!r)return null
 const {x,z}=racerPose(r)
 const gate=raceCourse(s)!=='open'
 // Keep the launch and the keel in frame on a short landscape gate.
 const room=gate?1:Math.min(1,Math.max(0,(filmScale(s,aspect,1)-1.3)/.53))
 const arm=1+.21*room,dx=-.92*arm,dz=.52*arm,height=gate?.47:.23,rise=height-(.073+.057*room)
 return {target:[x+dx,height,z+dz],yaw:Math.atan2(-dx+.29,-dz),pitch:Math.atan2(rise,Math.hypot(dx,dz)),focus:Math.hypot(dx,rise,dz)}
}

// A blade can turn through a full circle in an eddy. Follow its
// centre with a fixed bearing so its spin stays visible. A pin lives
// with the viewer. Neither making it nor seeking writes to a scene.
export function frameLeaf(s,aspect=1.5,pin={},screenHeight=Infinity){
 const gravel=s.made?.find(r=>r.does?.leafDrift)
 const q=gravel&&line(s)
 if(q?.outlet==null||!(aspect>0)||!Number.isFinite(aspect))return null
 const {min,max,hypot,sin,cos}=Math
 const leaves=leafDrift(s,gravel)
 const racers=pair(s).map(racerPose)
 if(pin.j==null){
   const start=q.outlet-4,row=sectionAt(q,start)
   if(!row)return null
   const near=racers[0]??{x:row.x,z:start}
   let best=Infinity
   // Prefer a young leaf near yellow or the starting reach.
   for(const p of leaves)if(afloat(p)){
     const d=hypot(p.x-near.x,p.z-min(near.z,q.outlet-.34))
     const cost=d+max(0,p.age-6)*.38+3*(.105-p.length)+(p.tone<.52?.14:0)
     if(cost<best){best=cost;pin.j=p.j}
   }
 }
 const p=leaves.find(a=>a.j===pin.j)
 if(!p||!afloat(p))return null
 // Compare lanes at each subject's position along the bend. The
 // sign of this separation picks a side before the hull arrives.
 // Hold that bearing across crossings, new splashes and seeks.
 if(pin.yaw==null){
   const a=sectionAt(q,p.z),b=racers[0]&&sectionAt(q,racers[0].z)
   pin.yaw=a&&b&&(p.x-a.x)/a.r<(racers[0].x-b.x)/b.r?1.5:-1.5
 }
 // Rise gradually over posts and hulls. Use the short dimension
 // of the sensor to leave room for rotation and for the stem.
 const yaw=pin.yaw,u=sin(yaw),v=cos(yaw)
 let close=0,rise=0
 function avoid(a,radius,post=false){
   const x=p.x-a.x,z=p.z-a.z,r=hypot(x,z)
   const amount=1/(1+(max(0,r-radius)/.43)**2)
   // If the obstacle is behind the leaf, stay low enough to
   // see under an overhanging wing. Rise for a pass in front.
   const side=post?1:min(1,max(0,.5+2.25*(x*u+z*v)))
   close=max(close,amount)
   rise=max(rise,amount*side*side*(3-2*side))
 }
 for(const a of q.posts||[])avoid(a,a.a,true)
 for(const a of racers)avoid(a,.15)
 const f=filmScale(s,aspect,1)
 const d=max(.285,p.length*f*3.09/min(1,aspect))*(1+.59*close)
 const h=leafWater(s,p).blade
 // On a short phone the controls flank the course. In portrait
 // they occupy the top. Tilt the sensor to clear the caption
 // while holding the viewpoint. Focus is measured along its axis.
 let tilt=0
 if(Number.isFinite(screenHeight)&&screenHeight>0){
   const width=screenHeight*aspect
   const top=screenHeight<=486&&width>=519?61:260
   const bottom=screenHeight-(width<500?172:148)
   const pad=min(.208*min(width,screenHeight),max(0,(bottom-top)/2))
   const y=min(bottom-pad,max(top+pad,.5*screenHeight))
   tilt=Math.atan(min(.13,max(-.13,.5-y/screenHeight))/f)
 }
 const angle=min(.95+.607*rise,Math.PI/2-tilt),reach=d*cos(angle)
 return {target:[p.x-reach*u,h+d*sin(angle),p.z-reach*v],yaw,pitch:angle+tilt,focus:d*cos(tilt)}
}
