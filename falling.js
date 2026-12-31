// Whatever is made (dist/made.js) and falls: ties the bodies of dist/rigid.js to the list
// of records, to the clock of the world and to the walls and floors of the district.
//
// A throw is written into the record as how it began: does.fall = {k,p,q,v,w}, the tick of
// the world's clock (120 a second), place, turn (a quaternion), speed and spin. Where it is
// now follows from that alone, so that seeking, a film and a link show the same throw. When
// everything has come to rest, the records get their new places, at that time in the journal.
import {createRigid,turned} from './rigid.js?v=a24778a34563'
import {TICK,tickOf,turnOf,thrown} from './throw.js?v=a24778a34563'
export {tickOf,thrown}
import {strike,piecesOf,wheels,put,boxOf as reach,bulk,ball as sphere} from './pieces.js?v=a24778a34563'
import {massOf,substanceAt} from './mass.js?v=a24778a34563'
import {balls,frictionOf,slidingOf,bounceOf,rollOf,ballBounce,ballRoll,breakSpeed,breaks} from './weights.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {complete,shapeOf,boxOf,add,remove,change,at as recordAt,kindOf,nameOf,live,onFall,poseOf,frameAt} from './made.js?v=a24778a34563'
import {anglesOf,frameFrom,themeOf} from './solids.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {floorAt} from './pavement.js?v=a24778a34563'
import {swimmingAt} from './animals.js?v=a24778a34563'
import {riverPost} from './runoff.js?v=a24778a34563'
import {columnAt} from './water-column.js?v=a24778a34563'
import {driftField} from './drift-waves.js?v=a24778a34563'
import {basinFloor,waterImpacts,impactHistory,appendImpact} from './water.js?v=a24778a34563'
import {breakUp,piecesOf as shardsOf} from './shards.js?v=a24778a34563'
import {bang,unheard} from './startle.js?v=a24778a34563'
import {looseAt,loosenNear,agree} from './loosen.js?v=a24778a34563'
import {edition,gone as away} from './hidden.js?v=a24778a34563'
import {waterline,carriesLeaves,leafSpan} from './immersion.js?v=a24778a34563'
import {shoalMemory,hasShoal} from './shoal.js?v=a24778a34563'
import {edited} from './world-edits.js?v=a24778a34563'
import {passersAt,STEPS} from './passers.js?v=a24778a34563'
const {abs,sqrt,max,min,floor,hypot}=Math
const sinus=n=>Math.sin(12.9898*n+4.1)
const flat=[1,0,0,0,1,0,0,0,1]
// The edge of a piece is jagged: it does not roll on like a coin. A tenth of its size, assumed.
const jagged=b=>b?.record?.does?.i>=0&&kindOf(b.record.what)==='shard'?.1*b.far:0
// What a hand can move. The heavy ones can be pushed over by something heavier.
const loose=new Set(['thing','shape','toy','shard','loose','vehicle'])
export const isLoose=r=>loose.has(kindOf(r.what))&&!r.does?.path&&!r.does?.spin&&!r.does?.float&&r.does?.fixed!==true&&r.what!=='shape:path'

// --- what a record is as a body -------------------------------------------
const bodies=new WeakMap(),MOST=70
// Kilograms of things that are heavy because of what is inside and not drawn, an engine or a
// frame of iron, or that are thinner than they look. The makers' figures: see tests/weights.mjs.
const said={container:2250,piano:228,motorcycle:189,scooter:129,'e-scooter':12.3,gondola:450,guitar:2}
// Use the same eight convex volumes for a duck in the hand, on
// the bank or afloat. The hollow moulding carries no extra mass.
const contactShape=(r,level)=>shapeOf(r,r.what==='toy:duck'||riverPost(r)?0:level)
export function bodyOf(r){
 const shape=contactShape(r,2);if(!shape?.solids.length)return null
 const k=typeof r.size==='number'?r.size:1
 let all=bodies.get(shape);if(!all)bodies.set(shape,all=new Map())
 let b=all.get(k)
 if(b!==undefined)return b
 const solids=shape.solids.map(q=>q.map((v,i)=>i<3||i>3&&i<7?k*v:v)),whole=massOf(solids),name=nameOf(r.what),ball=balls[name],stated=(said[name]??0)*k**3
 if(!(whole.mass>0)){all.set(k,null);return null}
 if(stated&&kindOf(r.what)==='thing'){const f=stated/whole.mass;whole.mass=stated;whole.inertia=whole.inertia.map(v=>v*f)}
 // A thing with very many parts is felt by its biggest ones and by those that stick out.
 let parts=solids.map(q=>({q,big:q[4]*q[5]+q[5]*q[6]+q[4]*q[6]}))
 if(parts.length>MOST){
   const size=[0,1,2].map(i=>k*(shape.hi[i]-shape.lo[i])),rim=({q})=>[0,1,2].some(i=>{const v=q[i]-k*shape.lo[i],e=max(q[4],q[5],q[6]);return v-e<.03*size[i]||size[i]-v-e<.03*size[i]})
   for(const p of parts)if(rim(p))p.big*=6
   parts=parts.sort((a,b)=>b.big-a.big).slice(0,MOST)
 }
 // Tyres and castors run: .01 of the weight, as a trolley on a pavement. A car stands on its brakes.
 const make=()=>{const list=parts.flatMap(({q})=>{const id=substanceAt(q);return piecesOf(q).map(p=>Object.assign(p,{does:id,ball:ball??null}))});return ball||whole.mass>250?list:wheels(list,.01)}
 const [xx,yy,zz,xy,xz,yz]=whole.inertia
 b={make,mass:whole.mass,centre:whole.centre,inertia:[xx,xy,xz,yy,yz,zz],drag:.8,ball,displaced:make().reduce((s,p)=>s+(bulk(p)?.volume??0),0)||undefined}
 if(ball){
   // A ball of the rule book weighs what the book says, and a hollow one is harder to turn.
   const m=ball.mass*k**3,I=(ball.wall?2/3:2/5)*m*(ball.radius*k)**2
   const id=substanceId(ball.of)??ball.of,R=ball.radius*k
   Object.assign(b,{mass:m,inertia:[I,0,0,I,0,I],centre:[0,R,0],drag:ball.fast??ball.drag,displaced:4/3*Math.PI*R**3,make:()=>[Object.assign(sphere(R,[0,R,0]),{does:id,ball})]})
 }
 // A floating toy has a weighted base. Distribute the existing mass
 // between the moulded shell and a disc in the belly. Apply the parallel
 // axis theorem so it can turn over, bob and right itself by buoyancy.
 if(r.what==='toy:duck'){
   const skin=.36,base=1-skin,radius=.057*k,thick=.015*k
   const [x,y,z]=b.centre,dy=y-.02*k
   const reduced=b.mass*skin*base,disc=b.mass*base,side=disc*(radius**2/4+thick**2/12)
   const offset=[side+reduced*(dy**2+z*z),-reduced*x*dy,-reduced*x*z,
     .5*disc*radius**2+reduced*(x*x+z*z),-reduced*dy*z,side+reduced*(x*x+dy**2)]
   b.inertia=b.inertia.map((v,i)=>skin*v+offset[i])
   b.centre=[skin*x,y-base*dy,skin*z]
 }
 // Nothing is so light that a breath of the solver moves it, nor longer than it is heavy.
 const least=.002*b.mass*(max(...shape.hi.map((v,i)=>v-shape.lo[i]))*k)**2
 for(const i of [0,3,5])b.inertia[i]=max(b.inertia[i],least)
 all.set(k,b)
 return b
}
export const weightOf=r=>bodyOf(r)?.mass??0

// --- what stands still ----------------------------------------------------
const cut=new WeakMap(),none=[]
// The pieces of the solid at the word k of the tree of a district.
function standing(tree,k){
 // Somebody has taken it out.
 if(away(tree,k))return none
 let known=cut.get(tree);if(!known)cut.set(tree,known=new Map())
 let list=known.get(k);if(list)return list
 const type=tree[k+3],theme=tree[k+10];list=none
 if(type===1||type===7||type===22||type===24||type===25||type===20||type===21||type===26||type===9&&(theme<120||theme===126||theme===127||theme===128||theme>=200)){
   let q=tree.subarray(k,k+16)
   // The wall of a mapped house and that of an invented one is a box.
   if(type===1){q=q.slice();q[3]=7;q[14]=0;q[15]=1}
   const made=themeOf(tree,k),id=made>=200?made-200:type===20||type===21?substanceId('asphalt'):type===1?substanceId('plaster'):substanceId('paving-slab')
   list=piecesOf(q)
   for(const p of list){put(p,0,0,0,flat);p.does=id;p.solid=k;p.box=reach(p,new Float64Array(6))}
 }
 known.set(k,list)
 return list
}
// Every solid of the district in a box.
export function inBox(tree,c,out=[]){
 const count=tree?.[0]??0
 for(let i=0;i<count;){
   const k=4+8*i
   if(tree[k]>c[3]||tree[k+4]<c[0]||tree[k+1]>c[4]||tree[k+5]<c[1]||tree[k+2]>c[5]||tree[k+6]<c[2]){i=tree[k+3];if(!i)break;continue}
   if(tree[k+7])out.push(tree[k+7])
   i++
 }
 return out
}

// --- the records that lie about --------------------------------------------
const CELL=6,cellOf=(x,z)=>floor(x/CELL)+4096*floor(z/CELL),lying=new WeakMap()
function placesOf(list){
 let grid=lying.get(list);if(grid)return grid
 lying.set(list,grid=new Map())
 for(const r of list){
   const b=boxOf(r),far=hypot(b.w,b.h,b.l),box=[b.x-far,b.y-far,b.z-far,b.x+far,b.y+far,b.z+far]
   for(let x=floor(box[0]/CELL);x<=floor(box[3]/CELL);x++)for(let z=floor(box[2]/CELL);z<=floor(box[5]/CELL);z++){
     const k=x+4096*z;let c=grid.get(k);if(!c)grid.set(k,c=[]);c.push({r,box})
   }
 }
 return grid
}
function* recordsIn(grid,c){
 const seen=new Set()
 for(let x=floor(c[0]/CELL);x<=floor(c[3]/CELL);x++)for(let z=floor(c[2]/CELL);z<=floor(c[5]/CELL);z++)for(const e of grid.get(x+4096*z)??none){
   if(seen.has(e.r.id)||e.box[0]>c[3]||e.box[3]<c[0]||e.box[1]>c[4]||e.box[4]<c[1]||e.box[2]>c[5]||e.box[5]<c[2])continue
   seen.add(e.r.id);yield e.r
 }
}
const fixed=new WeakMap()
// Contact normals and edges of a fixed triangle need only be made
// when a body approaches it. Use the same transform and precision
// as put() in pieces.js, including the third, split vertex.
function triangleBoxes(solids,at,m){
 const bounds=new Float64Array(6*solids.length)
 for(let i=0;i<solids.length;i++){
   const q=solids[i]
   for(let j=0;j<3;j++){
     const X=m[j],Y=m[j+3],Z=m[j+6]
     const a=at[j]+X*q[0]+Y*q[1]+Z*q[2],b=at[j]+X*q[4]+Y*q[5]+Z*q[6],c=at[j]+X*q[8]+Y*q[12]+Z*q[13]
     bounds[i*6+j]=min(a,b,c);bounds[i*6+j+3]=max(a,b,c)
   }
 }
 return bounds
}
const outside=(p,i,c)=>p[i+1]>c[4]||p[i+4]<c[1]||p[i]>c[3]||p[i+3]<c[0]||p[i+2]>c[5]||p[i+5]<c[2]
function fixedShape(r){
 const solids=contactShape(r,1)?.solids??none,k=typeof r.size==='number'?r.size:1,m=frameFrom(...r.turn)
 const make=q=>piecesOf(k===1?q:q.map((v,i)=>i<3||i>3&&i<7?k*v:v)).map(p=>{
   put(p,...r.at,m);p.does=substanceAt(q);p.box=reach(p,new Float64Array(6))
   return p
 })
 if(k===1&&solids.length>32&&solids.every(q=>q[3]===20||q[3]===21||q[3]===26)){
   return {solids,make,bounds:triangleBoxes(solids,r.at,m),faces:new Array(solids.length)}
 }
 return {list:solids.flatMap(make)}
}
// The rigid solver renews this list before the swept box reaches
// past c. Discard only disjoint boxes. Stable order and piece
// identity preserve the contact cache, even after a pick.
export function fixedPieces(r,c=null){
 let shape=fixed.get(r)
 if(!shape)fixed.set(r,shape=fixedShape(r))
 if(shape.list)return c?shape.list.filter(p=>!outside(p.box,0,c)):shape.list
 const {solids,make,bounds,faces}=shape,out=[]
 for(let i=0;i<solids.length;i++)if(!c||!outside(bounds,6*i,c)){
   const face=faces[i]??=make(solids[i])
   if(face.length)out.push(face[0])
 }
 if(!c)shape.list=out
 return out
}

// A shutter may arrive several casts after a release. The surface packet
// contains a bounded set of impacts at that shutter. Read the packet
// in effect at the physical tick, including a previous throw or a tap.
// Never write this temporary state into the scene being inspected.
const waterKeys=['seatShifts','wildlife','alt','ripples','ripple','wind','rain','weather','waves','forecast','weatherStrength']
function waterFrame(s,time){
 if(time===s.time)return s
 const frame={...s,time},j=s.journal
 if(!j||time>s.time)return frame
 const {initial,events}=j
 let lo=0,hi=events.length
 while(lo<hi){
   const i=(lo+hi)>>1
   if(events[i].time<=time)lo=i+1
   else hi=i
 }
 if(lo===events.length)return frame
 for(const key of waterKeys)if(Object.hasOwn(initial,key)){
   let i=lo-1
   while(i>=0&&!Object.hasOwn(events[i].changes,key))i--
   frame[key]=(i<0?initial:events[i].changes)[key]
 }
 return frame
}
function surfaceKey(s,k){
 const w=waterFrame(s,k*TICK)
 const swimmers=w.made?.filter(r=>r.does?.shoal||r.what==='shape:gravel'||riverPost(r))
 return JSON.stringify([w.key,w.seed,w.date,w.hour,w.ox,w.oz,swimmers,
   ...waterKeys.map(key=>key==='ripples'?impactHistory(w,swimmers?.length?shoalMemory:40):w[key])])
}

// A later throw can replace an earlier toy. The earlier hull may
// already have deflected a swimmer. Reconstruct it up to the moment
// it left the water, using only the releases on this branch.
const lakeToy=r=>r.what==='toy:duck'&&r.does?.shallows||r.what==='toy:pebble'&&r.does?.cast
function launches(s){
 const journal=s.journal
 if(!journal)return
 const active=new Map(),gone=new Map(),past=[]
 const begin=r=>{
   if(r?.does?.fall?.p&&lakeToy(r))active.set('made '+r.id,r)
 }
 for(const r of Object.values(journal.initial))begin(r)
 for(const {time,changes} of journal.events){
   if(time>s.time)break
   for(const key in changes)if(key.startsWith('made ')){
     const before=active.get(key),after=changes[key]
     if(before&&!after){
       const k=tickOf(time)
       if(k>before.does.fall.k){gone.set(before.id,k);past.push(before)}
       active.delete(key)
     }
     begin(after)
   }
 }
 if(past.length)return {past,gone}
}
// A new release at the playhead has done no work yet. Compare
// the inputs that drove completed ticks before deciding to replay.
function releaseKey(falls,gone,until=Infinity){
 const parts=[]
 for(const r of falls)if(r.does.fall.k<until){
   const end=gone?.get(r.id)
   parts.push([r.id,r.what,r.size,r.does.fall,r.does.finish,end<until?end:null])
 }
 return JSON.stringify(parts)
}
function continues(sim,plan){
 if(!sim.plan?.lake||!plan.lake||sim.grip)return false
 const a=sim.plan
 return releaseKey(a.falls,a.gone,sim.k)===releaseKey(plan.falls,plan.gone,sim.k)
}
const plans=new WeakMap()
function planOf(list,s){
 const prev=plans.get(list)
 if(prev&&(!prev.lake||prev.journal===s.journal))return prev
 let falls=list.filter(r=>r.does?.fall?.p)
 const lake=hasShoal(s)&&falls.some(lakeToy)
 const before=lake&&launches(s),gone=before?.gone
 if(before)falls=before.past.concat(falls).sort((a,b)=>a.id-b.id)
 const from=falls.reduce((k,r)=>min(k,r.does.fall.k),Infinity)
 const key=releaseKey(falls,gone)
 const plan={falls,from,key,lake,gone,journal:lake?s.journal:null}
 plans.set(list,plan)
 return plan
}
const empty=[]

export function createFalling({hit=()=>{},settled=()=>{},pool=waterIn,passers=passersAt}={}){
 let sim=null,wet=0,s=null,city=null
 function open(k){
   const wash=driftField()
   const hulls=hasShoal(s)?waterline(shoalMemory,s):s.made?.some(carriesLeaves)?waterline(leafSpan+1,s):null
   const rigid=createRigid({
     immersion:hulls&&((b,x,y,z,volume,u,v,w,surface)=>hulls.sample(sim.k,b,x,y,z,volume,u,v,w,surface)),
     near(c,b){
       const out=[]
       for(const k of inBox(city?.static,c))for(const p of standing(city.static,k))out.push(p)
       for(const r of recordsIn(placesOf(s.made??empty),c))if(!isLoose(r)&&!r.does?.ghost)for(const p of fixedPieces(r,c))out.push(p)
       return out
     },
     land(x,z,b){
       const bed=basinFloor(s,x,z)
       if(bed!==null)return {height:(u,v)=>basinFloor(s,u,v)??heightAt(s.ground,u,v),normal:[0,1,0],piece:sim.ground}
       const base=heightAt(s.ground,x,z),e=.2,dx=s.ground?.y?(heightAt(s.ground,x+e,z)-heightAt(s.ground,x-e,z))/(2*e):0,dz=s.ground?.y?(heightAt(s.ground,x,z+e)-heightAt(s.ground,x,z-e))/(2*e):0,l=1/sqrt(dx*dx+dz*dz+1)
       // A floor counts for whoever is above it. The side of a kerb is a wall.
       const low=b.box[1]-base+.02
       return {height:(u,v)=>heightAt(s.ground,u,v)+(city?.floor?max(0,floorAt(city.floor,u,v,low)):0),normal:[-dx*l,l,-dz*l],piece:sim.ground}
     },
     water:(x,z,b)=>wash.water(pool(s,city,x,z,sim.k*TICK,b,sim.waves),x,z,b,sim.k),
     pair(p,q,a,b,speed=2){
       const m=p.does??0,n=q.does??0,ball=p.ball??q.ball,other=p.ball?n:m,r=min(p.r||9,q.r||9),rough=max(jagged(a),jagged(b))
       return {rub:.5*(frictionOf(m,n,wet)+slidingOf(m,n,wet)),bounce:ball?ballBounce(ball,other,speed):bounceOf(m,n,speed),roll:max(rough,r<9?r*(ball?ballRoll(ball,other):rollOf(m,n)):0)}
     }
   })
   sim={rigid,wash,hulls,k,key:null,of:new Map(),ground:{uid:0,kind:0,cx:0,cy:0,cz:0,does:substanceId('asphalt'),moving:null},grip:null,entered:new Set(),crowd:new Map(),step:-1,tree:city?.static,edits:city?edition(city.static):0,moved:new Set()}
 }
 // A record becomes a body. It sleeps unless something begins with it.
 function enter(r,start){
   const kind=bodyOf(r);if(!kind)return null
   const f=start?.q?quaternion(start.q):frameFrom(...r.turn),[x,y,z]=start?.p??r.at
   const b=sim.rigid.add({pieces:kind.make(),mass:kind.mass,centre:[...kind.centre],inertia:[...kind.inertia],drag:kind.drag,displaced:kind.displaced,x,y,z,m:f,v:start?.v,w:start?.w,tag:r.id})
   b.record=r;sim.of.set(r.id,b)
   if(Array.isArray(r.does?.finish)&&r.does.finish.length===4){
     // Signed distance of the centre of mass to an oriented line in
     // absolute coordinates. Keep crossings on the simulation clock.
     const [x,z,u,v]=r.does.finish
     b.gate=()=>u*(b.x+(s.ox||0)-x)+v*(b.z+(s.oz||0)-z)
     b.previous=b.gate()
   }
   if(!start){b.asleep=true;b.heap=-r.id}
   return b
 }
 const area=new Float64Array(6)
 function reveal(){
   const grid=placesOf(s.made??empty)
   if(!grid.size)return
   for(const b of sim.rigid.bodies){
     if(b.asleep||b.kinematic)continue
     const g=.05+.02*hypot(...b.v);if(b.seen&&b.box.every((v,i)=>i<3?v-g>b.seen[i]:v+g<b.seen[i])&&b.grid===grid)continue
     for(let i=0;i<3;i++){area[i]=b.box[i]-g-.4;area[i+3]=b.box[i+3]+g+.4}
     b.seen=[...area];b.grid=grid
     for(const r of [...recordsIn(grid,area)].sort((a,b)=>a.id-b.id))if(!sim.of.has(r.id)&&isLoose(r)&&!r.does?.fall?.p)enter(r)
   }
 }
 // A replaced hull leaves its previous wake in the water.
 function retire(){
   if(!sim.plan.gone)return
   for(const [id,k] of sim.plan.gone)if(sim.k===k){
     const b=sim.of.get(id)
     if(!b)continue
     sim.rigid.remove(b);sim.of.delete(id);sim.moved.delete(b)
     live.delete(id)
   }
 }
 function begun(){
   for(const r of sim.plan.falls)if(r.does.fall.k<=sim.k&&!sim.entered.has(r.id)){
     sim.entered.add(r.id);const old=sim.of.get(r.id);if(old){sim.rigid.remove(old);sim.of.delete(r.id)}
     const b=enter(r,r.does.fall);if(b)sim.moved.add(b)
   }
 }
 // People and cars near anything that moves. They are asked once for every step of the traffic
 // and go straight on until the next. Nothing pushes them: whoever is hit by a ball stays.
 function crowd(){
   const each=1/TICK/STEPS,step=floor(sim.k/each+1e-6);if(step===sim.step)return
   sim.step=step
   let any=false;area.fill(Infinity,0,3);area.fill(-Infinity,3)
   for(const b of sim.rigid.bodies)if(!b.asleep&&!b.kinematic){any=true;const g=.6+hypot(...b.v)/STEPS;for(let i=0;i<3;i++){area[i]=min(area[i],b.box[i]-g);area[i+3]=max(area[i+3],b.box[i+3]+g)}}
   const here=new Set(),late=sim.k*TICK-step/STEPS
   sim.waves=null
   // An earlier traffic tick needs the seat commands in effect then.
   // A later snapshot may have discarded a spent rocking motion.
   const trim=s.seatShifts||Object.hasOwn(s.journal?.initial??empty,'seatShifts')
   const at=any&&trim?waterFrame(s,step/STEPS):s
   if(any)for(const a of passers(at,city,step,area,pool===waterIn?sim:null)){
     here.add(a.id);let b=sim.crowd.get(a.id)
     const vy=a.vy??0,w=a.w??[0,0,0],x=a.x+late*a.vx,z=a.z+late*a.vz,y=a.y+late*vy
     let m=a.m??frameFrom(a.yaw,0,0)
     if(late&&a.w)m=quaternion(turned(turnOf(m),w,late))
     if(!b)sim.crowd.set(a.id,b=sim.rigid.add({pieces:a.make(),mass:a.mass,centre:[0,0,0],inertia:[a.mass,0,0,a.mass,0,a.mass],x,y,z,m,v:[a.vx,vy,a.vz],w,kinematic:true}))
     else{
       sim.rigid.shift(b,x,y,z,m)
       b.v[0]=a.vx;b.v[1]=vy;b.v[2]=a.vz
       b.w[0]=w[0];b.w[1]=w[1];b.w[2]=w[2]
     }
   }
   // The 4 Hz paddle impulses fall exactly on traffic samples.
   // Read cues at this tick even on a single long seek.
   if(any&&pool===waterIn&&(city?.roosts||s.made?.some(r=>r.does?.shoal))){
     const wash=swimmingAt(waterFrame(s,step/STEPS),city,area),fleet=sim.waves
     if(wash)sim.waves=fleet?(out,x,z,t,r,d)=>wash(fleet(out,x,z,t,r,d),x,z,t,r,d):wash
   }
   for(const [id,b] of sim.crowd)if(!here.has(id)){sim.rigid.remove(b);sim.crowd.delete(id)}
 }
 function tick(quiet){
   begun();reveal();crowd()
   const dry=sim.rigid.bodies.filter(b=>!b.asleep&&!b.wet&&!b.kinematic),hits=sim.rigid.step();sim.k++
   for(const b of sim.rigid.bodies)if(!b.asleep&&!b.kinematic){
     if(b.gate&&b.crossed==null){
       const next=b.gate()
       if(b.previous<0&&next>=0)b.crossed=(sim.k-next/(next-b.previous))*TICK
       b.previous=next
     }
     sim.hulls?.finish(sim.k,b)
     sim.moved.add(b)
   }
   sim.wash.shed(sim.rigid.bodies,sim.k-1)
   for(const b of dry)if(!b.disc&&b.wet&&b.v[1]<-.4)splash(b)
   // A thin body can leave the surface before the end of a tick.
   for(const b of sim.rigid.bodies)if(b.disc?.entry&&!b.asleep)splash(b,b.disc.entry)
   const broken=crash(hits)
   if(!broken)knock(hits)
   for(const h of hits)if(h.impulse>.3)bang(h.x,h.y,h.z,sim.k*TICK,h.impulse,!!(broken?.has(h.a)||broken?.has(h.b)))
   if(!quiet)for(const h of hits)hit(h,s,broken)
   retire()
 }
 // What belongs to a tick is written into the scene at the time of that tick, however far
 // the picture has come, so that it does not depend on how many pictures there were.
 function atTick(edit){
   const time=s.time,before={...s};s.time=sim.k*TICK
   edit();edited(before,s);s.time=time
 }
 // Rings on the water where something falls in.
 function splash(b,contact=b){
   const x=contact.x+(s.ox||0),z=contact.z+(s.oz||0),time=sim.k*TICK,all=waterImpacts(waterFrame(s,sim.k*TICK))
   if(s.type!==6||all.some(r=>r[2]===time&&hypot(r[0]-x,r[1]-z)<.01))return
   const strength=min(1.6,max(.08,.35*sqrt(b.mass)*(contact.speed??-b.v[1])))
   // A rigid impact carries its horizontal entry velocity and source
   // as well as the four words shared with a tap on the surface.
   const impact=[x,z,time,strength,contact.vx??b.v[0],contact.vz??b.v[2],b.tag]
   atTick(()=>appendImpact(s,impact,all))
 }
 // A chair of the street that is pushed hard enough is a chair of ours from now on. So one
 // bicycle takes the next one along.
 function knock(hits){
   if(!city?.loose)return
   let list=null
   for(const h of hits){
     if(h.b||h.q.solid===undefined||h.impulse<.1)continue
     const own=looseAt(city,s,h.q.solid);if(!own?.movable||list?.some(o=>o.own.key===own.key))continue
     const mass=bodyOf({id:0,what:own.what,at:own.at,turn:[0,0,0],size:1})?.mass
     if(mass&&h.impulse/mass>.12)(list??=[]).push({own,h,mass})
   }
   if(!list)return
   const {grip}=sim
   atTick(()=>{
     begin(s)
     for(const {own,h,mass} of list){
       if(s.loosened?.includes(own.key))continue
       const id=taken(s,city,own),body=bodyOf(recordAt(s,id)),m=recordAt(s,id),f=frameFrom(...m.turn),c=body.centre,j=min(h.impulse,6*mass)
       const x=h.x-m.at[0]-f[0]*c[0]-f[3]*c[1]-f[6]*c[2],y=h.y-m.at[1]-c[1],z=h.z-m.at[2]-f[2]*c[0]-f[5]*c[1]-f[8]*c[2],I=(body.inertia[0]+body.inertia[3]+body.inertia[5])/3,P=[j*h.nx,j*h.ny,j*h.nz]
       thrown(s,id,P.map(v=>v/mass),[(y*P[2]-z*P[1])/I,(z*P[0]-x*P[2])/I,(x*P[1]-y*P[0])/I].map(w=>max(-6,min(6,w))),sim.k)
     }
   })
   build(planOf(s.made??empty,s),sim.k);begun();regrip(grip)
 }
 // What is held stays in the hand.
 function regrip(grip){
   if(!grip)return
   const b=sim.of.get(grip.b.tag)??enter(recordAt(s,grip.b.tag));sim.rigid.wake(b);sim.moved.add(b);sim.grip=sim.rigid.hold(Object.assign(grip,{b}))
 }
 // A blow that is too hard: the thing leaves the list and its pieces come into it, where
 // they were and as fast as they were. Everything that moves begins anew at this tick.
 function crash(hits){
   let worst=null
   for(const h of hits)for(const [b,p,o,q] of [[h.a,h.p,h.b,h.q],[h.b,h.q,h.a,h.p]]){
     if(!b?.record||kindOf(b.record.what)==='shard'||!breaks(p.does)||p.ball)continue
     const heavy=o?1/(1/b.mass+1/o.mass):b.mass,over=h.speed/breakSpeed(p.does,q.does??0,heavy)
     if(over<1)continue
     const old=(worst??=new Map()).get(b);if(!old||over>old.over)worst.set(b,{over,h,heavy,side:b===h.a?-1:1,dent:breaks(p.does).how==='dent'})
   }
   if(!worst)return null
   const all=[]
   for(const [b,{h,heavy,side,dent}] of worst){
     const p=sim.rigid.poseOf(b),m=p.m,x=h.x-p.x,y=h.y-p.y,z=h.z-p.z,back=(a,c,d)=>[m[0]*a+m[1]*c+m[2]*d,m[3]*a+m[4]*c+m[5]*d,m[6]*a+m[7]*c+m[8]*d]
     const j=side*h.impulse,name=breakUp(b.record,{at:back(x,y,z),push:back(j*h.nx,j*h.ny,j*h.nz),energy:.5*heavy*h.speed**2},b.tag*31+sim.k,dent)
     if(name)all.push({b,name,p,h,dent})
   }
   if(!all.length)return null
   const {grip}=sim,gone=new Set(all.map(a=>a.b))
   atTick(()=>{
     begin(s)
     for(const {b,name,p,h,dent} of all){
       if(dent){const r=recordAt(s,b.tag);change(s,b.tag,{what:'shard:'+name,size:1,colour:undefined,matter:undefined,does:r.does});continue}
       const m=p.m,to=(m,[a,c,d])=>[m[0]*a+m[3]*c+m[6]*d,m[1]*a+m[4]*c+m[7]*d,m[2]*a+m[5]*c+m[8]*d],list=shardsOf(name)
       // The soup goes to the floor under it, unless that is water.
       const floor=list.spilt&&look(s,city,[p.x,p.y+.05,p.z],[0,-1,0],3,b.tag)
       remove(s,b.tag)
       if(floor&&floor.id===undefined&&basinFloor(s,p.x,p.z)===null)add(s,{what:'shard:'+name,at:floor.at,turn:[b.tag%6,0,0],size:1,does:{i:-1,fixed:true,ghost:true}})
       add(s,list.map(({at,frame,volume},i)=>{
         const o=to(m,at),q=[...to(m,frame.slice(0,3)),...to(m,frame.slice(3,6)),...to(m,frame.slice(6,9))],place=[p.x+o[0],p.y+o[1],p.z+o[2]]
         const r=place.map((v,k)=>v-[b.x,b.y,b.z][k]),v=[b.v[0]+b.w[1]*r[2]-b.w[2]*r[1],b.v[1]+b.w[2]*r[0]-b.w[0]*r[2],b.v[2]+b.w[0]*r[1]-b.w[1]*r[0]]
         // Away from the blow along the surface that it met, the small ones faster.
         const d=[place[0]-h.x,place[1]-h.y,place[2]-h.z],out=d[0]*h.nx+d[1]*h.ny+d[2]*h.nz,l=hypot(...d)||1,go=volume?h.speed*(.12+.3*(((i*7919+b.tag*104729)%997)/997)):0
         const n=[h.nx,h.ny,h.nz];for(let k=0;k<3;k++)v[k]+=go*(d[k]-.8*out*n[k])/l
         return {what:'shard:'+name,at:place,turn:anglesOf(q),size:1,does:{i,fall:{k:sim.k,p:place,q:turnOf(q),v,w:b.w.map((w,k)=>w+go*6*sinus(i*3+k))}}}
       }))
     }
   })
   build(planOf(s.made??empty,s),sim.k);begun()
   if(grip&&!gone.has(grip.b))regrip(grip)
   return new Set(all.map(a=>a.b))
 }
 function build(plan,target){
   live.clear();open(min(plan.from,target));unheard(sim.k*TICK);sim.plan=plan;sim.key=plan.key
 }
 // Brings everything that falls to the time of the scene. Answers whether something moves.
 function follow(scene,place,settle=true){
   s=scene;if(place)city=place
   const plan=planOf(s.made??empty,s),target=tickOf(s.time)
   if(!plan.falls.length&&!sim?.grip){if(sim){sim=null;live.clear()}return false}
   // Two independent shutter samples can arrive at the same tick from
   // different histories. Don't reuse a body past an unrecorded contact.
   if(!sim||(sim.key!==plan.key&&!continues(sim,plan))||!sim.grip&&(sim.k>target||
      sim.surface!==undefined&&sim.surface!==surfaceKey(s,sim.k)))build(plan,target)
   sim.plan=plan
   if(sim.key!==plan.key){
     sim.key=plan.key
     retire()
   }
   sim.hulls?.attach(s)
   if(sim.tree!==city?.static||city&&sim.edits!==edition(city.static)){sim.tree=city?.static;sim.edits=city?edition(sim.tree):0;for(const b of sim.rigid.bodies)b.close=null}
   wet=min(1,(s.rain??0)*1.5)
   // Something at rest that somebody has changed meanwhile.
   for(const [id,b] of sim.of)if(b.asleep&&!sim.moved.has(b)&&recordAt(s,id)!==b.record){sim.rigid.remove(b);sim.of.delete(id)}
   const behind=target-sim.k
   for(let left=behind>7200?7200:behind;left>0;left--){
     tick(left>60)
     if(!sim.grip&&!sim.rigid.awake&&sim.entered.size===sim.plan.falls.length)break
   }
   if(settle&&!sim.grip&&!sim.rigid.awake&&sim.entered.size===sim.plan.falls.length){rest();return false}
   sim.surface=surfaceKey(s,sim.k)
   show(s.time/TICK-sim.k)
   return true
 }
 function show(part){
   const ahead=max(0,min(1,part))*TICK
   for(const b of sim.moved){
     const p=sim.rigid.poseOf(b,ahead,live.get(b.tag)??{x:0,y:0,z:0,m:new Float64Array(9),vx:0,vz:0})
     p.vx=b.v[0];p.vz=b.v[2]
     if(b.gate)p.crossed=b.crossed
     if(b.gate||b.record.does?.cast||b.record.does?.releaseYaw!=null)p.release=b.record.does.fall?.k
     sim.wash.bind(p,s.time);live.set(b.tag,p)
   }
 }
 const placed=(b,fall)=>{
   const p=sim.rigid.poseOf(b),r=b.record,does={...r.does,fall}
   return {at:[p.x,p.y,p.z],turn:anglesOf(p.m),does}
 }
 // Everything lies still: the records say so from now on. Undo goes back to before the throw.
 function rest(){
   const before={...s};let any=false
   for(const b of sim.moved)if(recordAt(s,b.tag)){change(s,b.tag,placed(b,true));any=true}
   if(any)edited(before,s)
   const done=[...sim.moved].map(b=>b.tag)
   sim=null;live.clear()
   if(any)settled(done,s)
 }
 // Writes how everything that moves goes on from here into a copy of the scene.
 function begin(copy,extra){
   const k=sim.k,gone=new Set([...sim.moved].map(b=>'made '+b.tag))
   // What the journal has for these things after now no longer happens.
   if(copy.journal){
     copy.journal=structuredClone(copy.journal)
     for(const e of copy.journal.events)if(e.time>copy.time){const broke=Object.values(e.changes).some(v=>v?.what?.startsWith?.('shard:'));for(const key in e.changes)if(gone.has(key)||broke&&key.startsWith('made '))delete e.changes[key]}
     copy.journal.events=copy.journal.events.filter(e=>Object.keys(e.changes).length)
   }
   for(const b of sim.moved){
     if(!recordAt(copy,b.tag))continue
     if(b.asleep){change(copy,b.tag,placed(b,true));continue}
     const p=sim.rigid.poseOf(b)
     change(copy,b.tag,{...placed(b,{k,p:[p.x,p.y,p.z],q:[...b.q],v:[...b.v],w:[...b.w],...extra?.(b)})})
   }
   return copy
 }
 return {follow,begin,
   get moving(){return !!sim},get stats(){return sim?.rigid.stats},get rigid(){return sim?.rigid},
   body:id=>sim?.of.get(id),
   // A hand takes hold of a record at a point of the world.
   grab(scene,place,id,point,how={}){
     s=scene;city=place
     const r=recordAt(s,id);if(!r||!isLoose(r)||!bodyOf(r))return null
     if(!sim)build(planOf(s.made??empty,s),tickOf(s.time))
     const b=sim.of.get(id)??enter(r);if(!b)return null
     sim.rigid.wake(b);sim.moved.add(b)
     const x=point[0]-b.x,y=point[1]-b.y,z=point[2]-b.z,m=b.m
     sim.grip=sim.rigid.hold({b,at:[m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z],to:[...point],v:[0,0,0],...how})
     return sim.grip
   },
   // The hand opens. The change of the scene that belongs to it is made by whoever calls.
   open(){if(!sim?.grip)return null;const {b}=sim.grip;sim.rigid.let(sim.grip);sim.grip=null;return b},
   clear(){sim=null;live.clear()}
 }
}
function quaternion([w,x,y,z]){return [1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]}
// The water at a place: that of the sea, or of a canal or a basin of the map.
export function waterIn(s,city,x,z,time=s.time,body=null,waves=null){
 if(basinFloor(s,x,z)===null)return null
 // Read impulses at this physics tick. Evaluating every substep at the
 // destination time of a seek makes a throw depend on the refresh rate.
 const at=waterFrame(s,time)
 const radius=body?Math.sqrt(body.wide/Math.PI):0
 const out=columnAt(at,x,z,radius,body?.y)
 return waves?waves(out,x,z,time,radius,body?out.level-body.y:0):out
}
// --- looking for something along a ray ----------------------------------------
// The first thing that a hand can take, or what stands before it: {t,id} or {t,solid,p}.
export function look(s,city,o,d,most=60,without=null){
 let t=most,found=null
 for(const r of s.made??empty){
   if(r.id===without||r.does?.ghost)continue
   const b=boxOf(r,s.time),X=b.x-o[0],Y=b.y-o[1],Z=b.z-o[2],along=X*d[0]+Y*d[1]+Z*d[2],far=hypot(b.w,b.h,b.l)
   if(along<-far||along-far>t||X*X+Y*Y+Z*Z-along*along>far*far)continue
   for(const p of posed(r)){const u=strike(p,o,d);if(u<t){t=u;found={t,id:r.id,record:r,p}}}
 }
 const tree=city?.static,count=tree?.[0]??0,inv=d.map(v=>1/(abs(v)<1e-12?1e-12:v))
 for(let i=0;i<count;){
   const k=4+8*i;let a=0,b=t
   for(let j=0;j<3;j++){const u=(tree[k+j]-o[j])*inv[j],v=(tree[k+4+j]-o[j])*inv[j];a=max(a,min(u,v));b=min(b,max(u,v))}
   if(a>b){i=tree[k+3];if(!i)break;continue}
   if(tree[k+7])for(const p of standing(tree,tree[k+7])){const u=strike(p,o,d);if(u<t){t=u;found={t,solid:tree[k+7],p}}}
   i++
 }
 // The ground and what is laid on it.
 const over=u=>{const x=o[0]+u*d[0],y=o[1]+u*d[1],z=o[2]+u*d[2],h=heightAt(s.ground,x,z);return y-h-(city?.floor?max(0,floorAt(city.floor,x,z,y-h+.3)):0)}
 for(let u=0,step=.4;u<t;u+=step){
   if(over(u)>0&&over(u+step)<=0){
     let a=u,b=u+step;for(let i=0;i<14;i++){const m=(a+b)/2;if(over(m)>0)a=m;else b=m}
     if(b<t){t=b;found={t,ground:true}}
     break
   }
 }
 if(found)found.at=o.map((v,i)=>v+t*d[i])
 return found
}
const looks=new WeakMap()
// The pieces of a record where it is now.
function posed(r){
 if(live.has(r.id)||isLoose(r)){
   const kind=bodyOf(r);if(!kind)return none
   let list=looks.get(kind);if(!list)looks.set(kind,list=kind.make())
   const p=poseOf(r),m=frameAt(r)??frameFrom(r.turn[0]);for(const q of list)put(q,p.x,p.y,p.z,m)
   return list
 }
 return fixedPieces(r)
}
// The one that the page uses. Whoever draws a scene asks it where things are.
let work={}
export const falling=createFalling({hit:(...a)=>work.hit?.(...a),settled:(...a)=>work.settled?.(...a)})
export const heard=on=>{work=on}
onFall((s,city)=>falling.follow(s,city,false))
// Takes something out of the street: it leaves the district and is a record from now on,
// just where it stood. What stands on it comes along as records of their own, and falls when it
// is pulled away. Answers with the id, or null when it cannot be moved.
export function taken(s,city,what){
 const own=typeof what==='object'&&what?.key?what:looseAt(city,s,what)
 // Nobody could draw it yet: then it stays.
 if(!own?.movable||!complete({made:[own]}))return null
 const all=[own,...(own.rests??[]).map(key=>loosenNear(city,s,own.at,6).find(p=>p.key===key)).filter(Boolean)]
 const ids=add(s,all.map(p=>({what:p.what,at:p.at,turn:Array.isArray(p.turn)?p.turn:[p.turn,0,0],size:p.size??1,colour:p.colour,matter:p.matter})))
 s.loosened=[...new Set([...(s.loosened??[]),...all.map(p=>p.key)])].sort()
 agree(city,s)
 return ids[0]
}
