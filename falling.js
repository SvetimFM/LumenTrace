// Whatever is made (dist/made.js) and falls: ties the bodies of dist/rigid.js to the list
// of records, to the clock of the world and to the walls and floors of the district.
//
// A throw is written into the record as how it began: does.fall = {k,p,q,v,w}, the tick of
// the world's clock (120 a second), place, turn (a quaternion), speed and spin. Where it is
// now follows from that alone, so that seeking, a film and a link show the same throw. When
// everything has come to rest, the records get their new places, at that time in the journal.
import {createRigid} from './rigid.js?v=0e2865b371bb'
import {TICK,tickOf,turnOf,thrown} from './throw.js?v=0e2865b371bb'
export {tickOf,thrown}
import {strike,piecesOf,wheels,put,boxOf as reach,bulk,ball as sphere} from './pieces.js?v=0e2865b371bb'
import {massOf,substanceAt} from './mass.js?v=0e2865b371bb'
import {balls,frictionOf,slidingOf,bounceOf,rollOf,ballBounce,ballRoll,breakSpeed,breaks} from './weights.js?v=0e2865b371bb'
import {substanceId} from './substance.js?v=0e2865b371bb'
import {complete,shapeOf,boxOf,add,remove,change,at as recordAt,kindOf,nameOf,live,onFall,poseOf,frameAt} from './made.js?v=0e2865b371bb'
import {anglesOf,frameFrom,themeOf} from './solids.js?v=0e2865b371bb'
import {heightAt} from './ground.js?v=0e2865b371bb'
import {floorAt} from './pavement.js?v=0e2865b371bb'
import {waterAt,basinFloor,waterImpacts} from './water.js?v=0e2865b371bb'
import {breakUp,piecesOf as shardsOf} from './shards.js?v=0e2865b371bb'
import {bang,unheard} from './startle.js?v=0e2865b371bb'
import {looseAt,loosenNear,agree} from './loosen.js?v=0e2865b371bb'
import {edition,gone as away} from './hidden.js?v=0e2865b371bb'
import {edited} from './world-edits.js?v=0e2865b371bb'
import {passersAt,STEPS} from './passers.js?v=0e2865b371bb'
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
export function bodyOf(r){
 const shape=shapeOf(r,2);if(!shape?.solids.length)return null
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
function fixedPieces(r){
 let list=fixed.get(r);if(list)return list
 const shape=shapeOf(r,1),k=typeof r.size==='number'?r.size:1,m=frameFrom(...r.turn)
 list=(shape?.solids??[]).flatMap(q=>piecesOf(q.map((v,i)=>i<3||i>3&&i<7?k*v:v)).map(p=>Object.assign(put(p,...r.at,m),{does:substanceAt(q)})))
 for(const p of list)p.box=reach(p,new Float64Array(6))
 fixed.set(r,list)
 return list
}

const plans=new WeakMap()
function planOf(list){
 let plan=plans.get(list);if(plan)return plan
 const falls=list.filter(r=>r.does?.fall?.p)
 plan={falls,from:falls.reduce((k,r)=>min(k,r.does.fall.k),Infinity),key:falls.map(r=>r.id+':'+JSON.stringify(r.does.fall)).join()}
 plans.set(list,plan)
 return plan
}
const empty=[]

export function createFalling({hit=()=>{},settled=()=>{},pool=waterIn,passers=passersAt}={}){
 let sim=null,wet=0,s=null,city=null
 function open(k){
   const rigid=createRigid({
     near(c,b){
       const out=[]
       for(const k of inBox(city?.static,c))for(const p of standing(city.static,k))out.push(p)
       for(const r of recordsIn(placesOf(s.made??empty),c))if(!isLoose(r)&&!r.does?.ghost)out.push(...fixedPieces(r))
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
     water:(x,z)=>pool(s,city,x,z),
     pair(p,q,a,b,speed=2){
       const m=p.does??0,n=q.does??0,ball=p.ball??q.ball,other=p.ball?n:m,r=min(p.r||9,q.r||9),rough=max(jagged(a),jagged(b))
       return {rub:.5*(frictionOf(m,n,wet)+slidingOf(m,n,wet)),bounce:ball?ballBounce(ball,other,speed):bounceOf(m,n,speed),roll:max(rough,r<9?r*(ball?ballRoll(ball,other):rollOf(m,n)):0)}
     }
   })
   sim={rigid,k,key:null,of:new Map(),ground:{uid:0,kind:0,cx:0,cy:0,cz:0,does:substanceId('asphalt'),moving:null},grip:null,entered:new Set(),crowd:new Map(),step:-1,tree:city?.static,edits:city?edition(city.static):0,moved:new Set()}
 }
 // A record becomes a body. It sleeps unless something begins with it.
 function enter(r,start){
   const kind=bodyOf(r);if(!kind)return null
   const f=start?.q?quaternion(start.q):frameFrom(...r.turn),[x,y,z]=start?.p??r.at
   const b=sim.rigid.add({pieces:kind.make(),mass:kind.mass,centre:[...kind.centre],inertia:[...kind.inertia],drag:kind.drag,displaced:kind.displaced,x,y,z,m:f,v:start?.v,w:start?.w,tag:r.id})
   b.record=r;sim.of.set(r.id,b)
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
 // Whatever begins to fall by now.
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
   if(any)for(const a of passers(s,city,step,area)){
     here.add(a.id);let b=sim.crowd.get(a.id)
     const x=a.x+late*a.vx,z=a.z+late*a.vz,m=frameFrom(a.yaw,0,0)
     if(!b)sim.crowd.set(a.id,b=sim.rigid.add({pieces:a.make(),mass:a.mass,centre:[0,0,0],inertia:[a.mass,0,0,a.mass,0,a.mass],x,y:a.y,z,m,v:[a.vx,0,a.vz],kinematic:true}))
     else{b.x=x;b.y=a.y;b.z=z;b.q.splice?b.q.splice(0,4,...turnOf(m)):b.q.set(turnOf(m));b.v[0]=a.vx;b.v[1]=0;b.v[2]=a.vz;b.w.fill(0)}
   }
   for(const [id,b] of sim.crowd)if(!here.has(id)){sim.rigid.remove(b);sim.crowd.delete(id)}
 }
 function tick(quiet){
   begun();reveal();crowd()
   const dry=sim.rigid.bodies.filter(b=>!b.asleep&&!b.wet&&!b.kinematic),hits=sim.rigid.step();sim.k++
   for(const b of sim.rigid.bodies)if(!b.asleep&&!b.kinematic)sim.moved.add(b)
   for(const b of dry)if(b.wet&&b.v[1]<-.4)splash(b)
   const broken=crash(hits)
   if(!broken)knock(hits)
   for(const h of hits)if(h.impulse>.3)bang(h.x,h.y,h.z,sim.k*TICK,h.impulse,!!(broken?.has(h.a)||broken?.has(h.b)))
   if(!quiet)for(const h of hits)hit(h,s,broken)
 }
 // What belongs to a tick is written into the scene at the time of that tick, however far
 // the picture has come, so that it does not depend on how many pictures there were.
 function atTick(edit){
   const time=s.time,before={...s};s.time=sim.k*TICK
   edit();edited(before,s);s.time=time
 }
 // Rings on the water where something falls in.
 function splash(b){
   const x=b.x+(s.ox||0),z=b.z+(s.oz||0),time=sim.k*TICK,all=waterImpacts(s)
   if(s.type!==6||all.some(r=>r[2]===time&&hypot(r[0]-x,r[1]-z)<.01))return
   atTick(()=>{s.ripples=[...all.filter(r=>r[2]<=time).slice(-7),[x,z,time,min(1.6,max(.08,.35*sqrt(b.mass)*-b.v[1]))]];delete s.ripple})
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
   build(planOf(s.made??empty),sim.k);begun();regrip(grip)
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
   build(planOf(s.made??empty),sim.k);begun()
   if(grip&&!gone.has(grip.b))regrip(grip)
   return new Set(all.map(a=>a.b))
 }
 function build(plan,target){
   live.clear();open(min(plan.from,target));unheard(sim.k*TICK);sim.plan=plan;sim.key=plan.key
 }
 // Brings everything that falls to the time of the scene. Answers whether something moves.
 function follow(scene,place,settle=true){
   s=scene;if(place)city=place
   const plan=planOf(s.made??empty),target=tickOf(s.time)
   if(!plan.falls.length&&!sim?.grip){if(sim){sim=null;live.clear()}return false}
   if(!sim||sim.key!==plan.key||sim.k>target+1)build(plan,target)
   sim.plan=plan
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
   show(s.time/TICK-sim.k)
   return true
 }
 function show(part){
   const ahead=max(0,min(1,part))*TICK
   for(const b of sim.moved){const p=sim.rigid.poseOf(b,ahead,live.get(b.tag)??{x:0,y:0,z:0,m:new Float64Array(9),vx:0,vz:0});p.vx=b.v[0];p.vz=b.v[2];live.set(b.tag,p)}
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
     if(!sim)build(planOf(s.made??empty),tickOf(s.time))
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
export function waterIn(s,city,x,z){
 if(basinFloor(s,x,z)===null)return null
 const w=waterAt(s,x,z)
 return {height:w.height,vx:0,vz:0,vy:w.speed}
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
