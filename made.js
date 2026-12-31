// One list for everything that anybody makes: scene.made. A chair that a hand puts
// down, ten elephants on a bridge, a house, a car that one drives, a model from a file.
// A record is small plain data. What it looks like is made by the module of its kind,
// here in the page, in the worker of the district and in a test, always the same.
//
//  {id, what:'kind:name', at:[x,y,z], turn:[yaw,pitch,roll], size, colour, matter, does}
//
// Metres in the frame of the district, y the height of its lowest point. Yaw as for
// the camera: 0 looks north (+z), positive turns to the east. A record is never
// changed in place: a change puts a new one into a new list, so that undo, the
// journal and a picture that is still under way keep theirs.
import {heightAt} from './ground.js?v=a24778a34563'
import {frameFrom,moveSolid,spinNormal,placedSkin} from './solids.js?v=a24778a34563'
const {cos,sin,abs,max,min,round,floor,hypot,sqrt,PI}=Math

// Where the maker of each kind lives. A team adds its line under its own remark.
const homes={
 // make
 thing:()=>import('./made-core.js?v=a24778a34563'),shape:()=>import('./made-core.js?v=a24778a34563'),
 person:()=>import('./made-core.js?v=a24778a34563'),light:()=>import('./made-core.js?v=a24778a34563'),text:()=>import('./made-core.js?v=a24778a34563'),
 house:()=>import('./made-house.js?v=a24778a34563'),mesh:()=>import('./made-mesh.js?v=a24778a34563'),
 // animals
 animal:()=>import('./made-animal.js?v=a24778a34563'),
 // plants
 tree:()=>import('./growth.js?v=a24778a34563'),
 // landmarks
 landmark:()=>import('./landmark-made.js?v=a24778a34563'),
 // weather
 fire:()=>import('./made-air.js?v=a24778a34563'),fountain:()=>import('./made-air.js?v=a24778a34563'),smoke:()=>import('./made-air.js?v=a24778a34563'),steam:()=>import('./made-air.js?v=a24778a34563'),
 // hands
 // cars
 vehicle:()=>import('./made-vehicles.js?v=a24778a34563'),
 toy:()=>import('./toys.js?v=a24778a34563'),shard:()=>import('./shards.js?v=a24778a34563'),loose:()=>import('./loosen.js?v=a24778a34563').then(m=>({default:[m.maker]})),
}
const makers=new Map(),loading=new Map()
let revision=0
export const makerRevision=()=>revision
// A module of a kind says what it can make. Several at once as a list.
//  kind     its word before the colon
//  names()  what it offers: [{id,name,words,size}]
//  build(record,{level,time,seed,…}) or solids(record,level,ctx): the solids about the foot point
//  lights(record), moves(record): optional
//  source(record,scene): power and the offset of the emitting centre
//  shade(record,scene,part): tint the outgoing words from a live field
//  control: optional switch in Make, with icon, label, on(record) and patch(record,scene)
//  walls(record): [x,z,half width,half depth,cos,sin,top] about the foot point, for a kind that one can walk into
//  check(record): {error} with a sentence for the person, when a wish can not be built as it is
//  box(record): {lo,hi} in metres at the size 1, for a kind whose solids are not ours to see
//  growth(s,r,level,room,part): draw flexible detail in any remaining space
//  own: true when its team draws its records itself: draw() and the district leave them out
//  dated: true when it looks different on another day: build gets {date,lat} of the scene
//  wall(record,{date,lat}): {w,l,h}, half width, half depth and height in metres of what people
//   and cars go around, where that is less than all of it (the trunk of a tree)
//  fetch(names): a promise, when a name needs a file before it can be built; has(name) says if it is here
export function register(...list){
 for(const m of list.flat()){makers.set(m.kind,m);revision++}
 names=null
}
export const kindOf=what=>String(what).split(':',1)[0]
export const nameOf=what=>String(what).slice(kindOf(what).length+1)
export const makerOf=what=>makers.get(kindOf(what))
// A piece of something is made by whoever makes the whole.
const makersOf=what=>{
 const kind=kindOf(what);if(kind!=='shard')return [kind]
 try{return [kind,...makersOf(JSON.parse(nameOf(what))[0])]}catch{return [kind]}
}
// Loads the makers of these records, or of these kinds, or of all. The page and the
// worker wait for it before they build. A kind that nobody has is left out.
export function ready(wanted){
 const kinds=wanted==null?Object.keys(homes):[...new Set(wanted.flatMap(w=>makersOf(w?.what??w)))]
 // What is in the air knows its way only with the module that lets things fall.
 if(!mover&&wanted?.some(falls))return Promise.all([import('./falling.js?v=a24778a34563'),ready(kinds)]).then(()=>true)
 const waits=kinds.filter(k=>!makers.has(k)&&homes[k]).map(k=>{
   if(!loading.has(k))loading.set(k,homes[k]().then(m=>{register(m.default??[]);return m},error=>{loading.delete(k);console.warn('Nobody can make a '+k,error)}))
   return loading.get(k)
 })
 // A kind whose names are files of their own gets them before anybody builds.
 const files=()=>{
   const more=wanted==null?[]:kinds.map(k=>{
     const m=makers.get(k),names=m?.fetch&&[...new Set(wanted.filter(w=>kindOf(w?.what??w)===k&&String(w?.what??w).includes(':')).map(w=>nameOf(w?.what??w)))].filter(n=>!(m.has?.(n)??false))
     return names?.length?Promise.resolve(m.fetch(names)).then(()=>{revision++},error=>console.warn('A '+k+' did not arrive',error)):null
   }).filter(Boolean)
   return more.length?Promise.all(more).then(()=>true):true
 }
 return waits.length?Promise.all(waits).then(files):Promise.resolve(files())
}
// Are the makers of everything in this scene here?
export const complete=s=>!s?.made?.length||s.made.every(r=>makersOf(r.what).every(k=>makers.has(k))&&(makerOf(r.what).has?.(nameOf(r.what))??true))
export const kinds=()=>[...makers.keys()]
// What a kind offers: [{name,label,words,size,group}].
export const offer=kind=>makers.get(kind)?.names()??[]

// --- the list -----------------------------------------------------------
// So many records a scene can hold. A link, the tab and the journal carry all of them.
export const LIMIT=20000
const mm=v=>round(v*1000)/1000||0,fine=v=>round(v*1e5)/1e5||0
const triple=(v,k,fill=0)=>[0,1,2].map(i=>k(Number.isFinite(+v?.[i])?+v[i]:fill))
// A record as it is kept: every number on the lattice of a millimetre, so that a link
// says exactly what the scene has.
export function tidy(r){
 if(typeof r?.what!=='string'||!r.what.includes(':'))throw Error('A made thing needs to say what it is, as kind:name')
 const out={id:r.id,what:r.what,at:triple(r.at,mm),turn:Array.isArray(r.turn)?triple(r.turn,fine):[fine(+r.turn||0),0,0],
   size:Array.isArray(r.size)?triple(r.size,v=>max(.001,mm(v)),1):max(.001,mm(Number.isFinite(+r.size)?+r.size:1))}
 if(Array.isArray(r.colour))out.colour=triple(r.colour,v=>max(0,fine(v)))
 if(typeof r.matter==='string'&&r.matter)out.matter=r.matter
 if(r.does&&typeof r.does==='object'&&Object.keys(r.does).length)out.does=JSON.parse(JSON.stringify(r.does))
 return Object.freeze(out)
}
// Adds one record or many. The scene is the one that world.change hands out.
export function add(s,records){
 const list=Array.isArray(records)?records:[records],have=s.made??[]
 if(have.length+list.length>LIMIT)throw RangeError('This place holds '+LIMIT+' made things, and '+have.length+' are here')
 let next=max(s.nextMade??1,1)
 // A maker may say how a new record begins: a tree takes its birthday from the scene.
 const fresh=list.map(r=>tidy({...(makerOf(r.what)?.begins?.(r,s)??r),id:next++}))
 s.made=[...have,...fresh];s.nextMade=next
 return fresh.map(r=>r.id)
}
const where=(s,id)=>{
 // Ids only grow, so the list is in their order.
 const list=s.made??[]
 let lo=0,hi=list.length-1
 while(lo<=hi){const mid=lo+hi>>1,v=list[mid].id;if(v===id)return mid;if(v<id)lo=mid+1;else hi=mid-1}
 return list.findIndex(r=>r.id===id)
}
export const at=(s,id)=>s.made?.[where(s,id)]??null
export function change(s,id,patch){
 const i=where(s,id)
 if(i<0)return null
 const next=tidy({...s.made[i],...patch,id})
 s.made=s.made.with?s.made.with(i,next):Object.assign([...s.made],{[i]:next})
 return next
}
// One id or many.
export function remove(s,ids){
 const gone=new Set([ids].flat()),before=s.made?.length??0
 if(before)s.made=s.made.filter(r=>!gone.has(r.id))
 // An empty list is no list, so that a place is the same again after the last one has gone.
 if(s.made&&!s.made.length)delete s.made
 return before-(s.made?.length??0)
}

// --- what it is called ---------------------------------------------------
let names=null
const plain=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]+/g,' ').trim()
const single=w=>w.length>3&&w.endsWith('ies')?w.slice(0,-3)+'y':w.length>3&&/(ch|sh|x|ss)es$/.test(w)?w.slice(0,-2):w.length>2&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w
function allNames(){
 if(names)return names
 names=[]
 for(const [kind,m] of makers)for(const n of m.names()){
   const said=[n.label??n.name,n.name,...n.words??[]].map(plain).filter(Boolean)
   names.push({what:kind+':'+n.name,label:n.label??n.name,size:n.size,group:n.group,said,bag:new Set(said.flatMap(t=>t.split(' ').map(single)))})
 }
 return names
}
const small=new Set(['a','an','the','of','some','one','two','my','big','small','little','large','old','new'])
// What a text may mean, best first: "elephants", "a red double decker", "Eiffel Tower".
export function named(text,most=8){
 const words=plain(text).split(' ').filter(w=>w&&!small.has(w)).map(single)
 if(!words.length)return []
 const whole=words.join(' '),out=[]
 for(const n of allNames()){
   let score=0
   for(const t of n.said){
     const own=t.split(' ').map(single),joined=own.join(' ')
     if(joined===whole)score=max(score,1)
     else if(whole.endsWith(' '+joined)||whole.startsWith(joined+' '))score=max(score,.9-.02*(words.length-own.length))
     else{
       const met=own.filter(w=>words.includes(w)).length
       if(met)score=max(score,.75*met/max(own.length,words.length)+(own.at(-1)===words.at(-1)?.1:0))
       else if(joined.length>3&&whole.length>3&&(joined.startsWith(whole)||whole.startsWith(joined)))score=max(score,.4)
     }
   }
   if(score>0)out.push({what:n.what,label:n.label,score:round(score*1000)/1000})
 }
 return out.sort((a,b)=>b.score-a.score||a.label.length-b.label.length||(a.what<b.what?-1:1)).slice(0,most)
}

// --- what it looks like --------------------------------------------------
// The solids of a record about its own foot point, as its maker builds them. They are
// kept for as long as the record says the same of itself.
const shapes=new Map()
// How it falls changes nothing about its shape.
const plainly=(key,value)=>key==='fall'?undefined:value
const lookOf=r=>[r.what,Array.isArray(r.size)?r.size:'',r.colour,r.matter,r.does?JSON.stringify(r.does,plainly):''].join('|')
const quick=new WeakMap()
// The day of the scene that is drawn, for the kinds that grow or wither with it.
let now={date:undefined,lat:undefined},stamp=0
export function day(s){
 if(s&&(s.date!==now.date||s.lat!==now.lat)){now={date:s.date,lat:s.lat};stamp++}
 return now
}
export function shapeOf(r,level=2,ctx){
 // A record is never changed in place, so what was made of it once holds.
 let mine=quick.get(r)
 if(mine?.revision===revision&&mine[level]&&(mine.stamp===undefined||mine.stamp===stamp))return mine[level]
 const shape=shapeFor(r,level,ctx)
 if(shape&&!shape.lively&&typeof r==='object'){
   const dated=makerOf(r.what)?.dated?stamp:undefined
   if(mine?.revision!==revision||mine.stamp!==dated){mine={revision};if(dated!==undefined)mine.stamp=dated;quick.set(r,mine)}
   mine[level]=shape
 }
 return shape
}
function shapeFor(r,level,ctx){
 const m=makerOf(r.what)
 if(!m)return null
 const lively=m.moves?.(r)===true&&m.lively,key=lively?null:lookOf(r)+'|'+level+'|'+revision+(m.dated?'|'+now.date+'|'+now.lat:'')
 if(m.dated)ctx={date:now.date,lat:now.lat,...ctx}
 let shape=key&&shapes.get(key)
 if(shape)return shape
 let solids
 try{solids=(m.build?m.build(r,{time:0,season:0,seed:r.id,level,...ctx}):m.solids?.(r,level,{time:0,seed:r.id,...ctx}))??[]}
 catch(error){console.warn('A '+r.what+' could not be made',error);solids=[]}
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(const q of solids){
   if(facet(q[3])){
     // Three corners and no middle.
     for(const [i,j,k] of corners){lo[0]=min(lo[0],q[i]);hi[0]=max(hi[0],q[i]);lo[1]=min(lo[1],q[j]);hi[1]=max(hi[1],q[j]);lo[2]=min(lo[2],q[k]);hi[2]=max(hi[2],q[k])}
     continue
   }
   const [w,h,l]=reach(q)
   lo[0]=min(lo[0],q[0]-w);hi[0]=max(hi[0],q[0]+w);lo[1]=min(lo[1],q[1]-h);hi[1]=max(hi[1],q[1]+h);lo[2]=min(lo[2],q[2]-l);hi[2]=max(hi[2],q[2]+l)
 }
 if(!solids.length){lo.fill(0);hi.fill(0)}
 // A kind that draws its own records says how large they are.
 const own=m.box?.(r)
 if(own){lo=own.lo;hi=own.hi}
 shape={solids,lo,hi,lights:m.lights?.(r)??[],lively:!key}
 if(key){if(shapes.size>4000)shapes.delete(shapes.keys().next().value);shapes.set(key,shape)}
 return shape
}
// Flat and smooth triangles (20, 21, 26) have three corners: A in the words 0 to 2,
// B in 4 to 6, C in 8, 12 and 13.
export const facet=type=>type===20||type===21||type===26
const corners=[[0,1,2],[4,5,6],[8,12,13]]
// How far a solid reaches along the axes of the frame it is written in.
export function reach(q){
 const axis=q[3]===22||q[3]===24?q[11]&3:0,A=q[4],B=q[5],E=q[6]
 const w=axis===1?B:A,h=axis===1?A:axis===2?E:B,l=axis===2?B:E
 const c=abs(q[7]),s=abs(q[8]),tilt=abs(q[14]),a=tilt?abs(q[15]):1,dz=l*a+h*tilt
 return [c*w+s*dz,h*a+l*tilt,s*w+c*dz]
}
// Where the things are that fall or are held (dist/falling.js): id → {x,y,z,m,vx,vz}, m the
// directions of its own axes. A record says how a throw began and not where it is now.
export const live=new Map()
export const falls=r=>!!r?.does?.fall?.p
let mover=null
// Whoever lets things fall brings live to the time of a scene before it is drawn.
export const onFall=work=>{mover=work}
export const follow=(s,city)=>mover?.(s,city)
const leans=r=>!!(r.turn[1]||r.turn[2])
const frames=new WeakMap()
// The frame of a record that lies on a side or tumbles, or null when it stands upright.
export function frameAt(r,play=true){
 const now=play&&live.get(r.id);if(now)return now.m
 if(!leans(r))return null
 let m=frames.get(r);if(!m)frames.set(r,m=frameFrom(...r.turn))
 return m
}
// Where it is and how it is turned at a moment: does.spin and does.path move it.
const pose={x:0,y:0,z:0,yaw:0,vx:0,vz:0}
export function poseOf(r,time=0,play=true){
 pose.x=r.at[0];pose.y=r.at[1];pose.z=r.at[2];pose.yaw=r.turn[0];pose.vx=pose.vz=0
 const now=play&&live.get(r.id)
 if(now){pose.x=now.x;pose.y=now.y;pose.z=now.z;pose.vx=now.vx;pose.vz=now.vz;pose.yaw=Math.atan2(now.m[6],now.m[8]);return pose}
 const d=r.does
 if(d?.spin)pose.yaw+=d.spin*PI/30*time
 if(d?.path?.length>1){
   const p=d.path,speed=max(.01,+d.speed||1.4),legs=[]
   let whole=0
   for(let i=1;i<p.length;i++){const l=hypot(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2]);legs.push(l);whole+=l}
   if(d.loop){const l=hypot(p[0][0]-p.at(-1)[0],p[0][2]-p.at(-1)[2]);legs.push(l);whole+=l}
   let way=d.loop?(speed*time)%whole:min(whole,speed*time),i=0
   while(i<legs.length-1&&way>legs[i])way-=legs[i++]
   const a=p[i],b=p[(i+1)%p.length],t=legs[i]?min(1,way/legs[i]):0,dx=b[0]-a[0],dz=b[2]-a[2],l=legs[i]||1
   pose.x=a[0]+dx*t;pose.y=a[1]+(b[1]-a[1])*t;pose.z=a[2]+dz*t;pose.yaw=Math.atan2(dx,dz)
   if(d.loop||speed*time<whole){pose.vx=speed*dx/l;pose.vz=speed*dz/l}
 }
 return pose
}
export const moves=r=>!!(r.does&&(r.does.spin||r.does.path||r.does.float||falls(r)))||makerOf(r.what)?.moves?.(r)===true
// Its solids in the world, each handed to emit as an array of 16 words that is used
// again for the next one.
const word=new Array(16),sizes=[0,1,2,4,5,6],threeOf=[0,1,2,4,5,6,8,12,13]
export function solidsOf(r,emit,{time=0,level=2,ctx,section=null}={}){
 const shape=shapeOf(r,level,ctx&&{...ctx,time})
 if(!shape)return 0
 const {x,y,z,yaw,vx,vz}=poseOf(r,time),c=cos(yaw),s=sin(yaw),k=typeof r.size==='number'?r.size:1
 const m=frameAt(r),spin=!m&&yaw?frameFrom(yaw,0,0):null
 if(m){
   const from=placedSkin(shape.solids,word,emit,m,x,y,z,k,section)
   for(let j=from;j<shape.solids.length;j++){
     const q=shape.solids[j]
     // The corners of a triangle stand among the other words (dist/solids.js).
     const three=facet(q[3])
     for(let i=0;i<16;i++)word[i]=q[i]
     for(const i of three?threeOf:sizes)word[i]*=k
     if(q[3]===8&&q[9]<.5&&q[11]>-9)word[11]=lampCode(r.id)
     moveSolid(word,0,m,x,y,z)
     if(!three){word[12]=vx;word[13]=vz}
     emit(word,q.chart)
   }
   return shape.solids.length
 }
 for(const q of shape.solids){
   word[0]=x+k*(c*q[0]+s*q[2]);word[1]=y+k*q[1];word[2]=z+k*(c*q[2]-s*q[0]);word[3]=q[3]
   if(facet(q[3])){
     // Every corner goes to its place. The other words are colours and normals.
     word[4]=x+k*(c*q[4]+s*q[6]);word[5]=y+k*q[5];word[6]=z+k*(c*q[6]-s*q[4])
     word[8]=x+k*(c*q[8]+s*q[13]);word[12]=y+k*q[12];word[13]=z+k*(c*q[13]-s*q[8])
     word[7]=q[7];word[9]=q[9];word[10]=q[10];word[11]=q[11];word[14]=q[14];word[15]=q[15]
     if(spin&&q[3]===26)for(const j of [7,14,15])word[j]=spinNormal(q[j],spin)
     emit(word,q.chart)
     continue
   }
   word[4]=k*q[4];word[5]=k*q[5];word[6]=k*q[6];word[7]=c*q[7]-s*q[8];word[8]=s*q[7]+c*q[8]
   // The glass of a lamp names its light.
   word[9]=q[9];word[10]=q[10];word[11]=q[3]===8&&q[9]<.5&&q[11]>-9?lampCode(r.id):q[11];word[12]=vx;word[13]=vz;word[14]=q[14];word[15]=q[15]
   emit(word)
 }
 return shape.solids.length
}
// Keep one frame of placed meshes per district. A private shutter
// copy of a record still resolves to the same immutable local shape.
// Scale, placement and the shape (including level and maker revision)
// must all agree. ID matters for lights and is the key in the map.
const blocks=new WeakMap()
const same3=(a,b)=>Object.is(a[0],b[0])&&Object.is(a[1],b[1])&&Object.is(a[2],b[2])
function fixedBlock(r,level,time,last){
 const shape=shapeOf(r,level),size=typeof r.size==='number'?r.size:1
 if(shape.lively)return null
 if(last?.shape===shape&&last.size===size&&same3(last.at,r.at)&&same3(last.turn,r.turn))return last
 const n=shape.solids.length,words=new Float32Array(n*16)
 let charts=null,i=0
 solidsOf(r,(q,chart)=>{
   if(chart)(charts??=new Float32Array(n*4)).set(chart,4*i)
   words.set(q,16*i++)
 },{time,level})
 return {shape,size,at:r.at.slice(),turn:r.turn.slice(),words,charts}
}

// The number that ties the glass of a lamp to its light. The props of the old list have
// the numbers from -5 to -5.04, a street those from -9.
export const lampCode=id=>-5-(64+id%896)/1024
const lit=new WeakMap()
// The lights of all that is made, the nearest first, at most so many: the kernels ask
// each of them at every point. emit([x,y,z,radius,r,g,b,code]).
export function lampsOf(s,emit,most=12){
 const list=s.made
 if(!list?.length)return 0
 let lamps=lit.get(list)
 if(!lamps||lamps.revision!==revision){lamps=list.filter(r=>shapeOf(r)?.lights.length);lamps.revision=revision;lit.set(list,lamps)}
 if(!lamps.length)return 0
 const [x,y,z]=s.target,near=lamps.length>most?[...lamps].sort((a,b)=>hypot(a.at[0]-x,a.at[1]-y,a.at[2]-z)-hypot(b.at[0]-x,b.at[1]-y,b.at[2]-z)).slice(0,most):lamps
 let n=0
 for(const r of near){
   const light=makerOf(r.what)?.source?.(r,s)
   const share=light?.power??1
   if(share<=.0001)continue
   lightsOf(r,l=>{
     if(n>=most)return
     if(light){l[0]+=light.dx;l[2]+=light.dz}
     if(share!==1)for(let i=4;i<7;i++)l[i]*=share
     emit([...l,lampCode(r.id)]);n++
   },s.time)
 }
 return n
}
// The lights that one record adds: [x,y,z,radius,r,g,b] in the world, as dist/practical.js has them.
export function lightsOf(r,emit,time=0){
 const shape=shapeOf(r)
 if(!shape?.lights.length)return
 const {x,y,z,yaw}=poseOf(r,time),c=cos(yaw),s=sin(yaw),k=typeof r.size==='number'?r.size:1,m=frameAt(r)
 for(const [u,h,v,radius,...rgb] of shape.lights)if(m)emit([x+k*(m[0]*u+m[3]*h+m[6]*v),y+k*(m[1]*u+m[4]*h+m[7]*v),z+k*(m[2]*u+m[5]*h+m[8]*v),k*radius,...rgb]);else emit([x+k*(c*u+s*v),y+k*h,z+k*(c*v-s*u),k*radius,...rgb])
}
// The box that holds it, for hands and feet: its middle, half sizes along its own
// axes, and the cosine and sine of its yaw.
export function boxOf(r,time=0,play=true){
 const shape=shapeOf(r,0)??{lo:[-.25,0,-.25],hi:[.25,.5,.25]},{lo,hi}=shape
 const {x,y,z,yaw}=poseOf(r,time,play),c=cos(yaw),s=sin(yaw),k=typeof r.size==='number'?r.size:1,m=frameAt(r,play)
 const u=k*(lo[0]+hi[0])/2,v=k*(lo[2]+hi[2])/2
 if(m){
   // Lying on a side: the box around it, along the axes of the world.
   const t=k*(lo[1]+hi[1])/2,W=k*(hi[0]-lo[0])/2,H=k*(hi[1]-lo[1])/2,L=k*(hi[2]-lo[2])/2,on=i=>m[i]*u+m[3+i]*t+m[6+i]*v,far=i=>abs(m[i])*W+abs(m[3+i])*H+abs(m[6+i])*L
   return {x:x+on(0),y:y+on(1),z:z+on(2),w:far(0),h:far(1),l:far(2),c:1,s:0}
 }
 return {x:x+c*u+s*v,y:y+k*(lo[1]+hi[1])/2,z:z+c*v-s*u,w:k*(hi[0]-lo[0])/2,h:k*(hi[1]-lo[1])/2,l:k*(hi[2]-lo[2])/2,c,s}
}
// Width, height and depth in metres of what a name stands for, at the size 1.
export function sizeOf(what){
 const n=allNames().find(n=>n.what===what)
 if(n?.size)return n.size
 const shape=makerOf(what)&&shapeOf(tidy({id:0,what}),0)
 return shape?shape.hi.map((v,i)=>v-shape.lo[i]):[1,1,1]
}

// --- in the picture ------------------------------------------------------
// The records of a scene that the district has not compiled into its own tree go with
// what moves. far: the district already holds these ids as they are.
// begin(record) opens a group, part(16 words, optional chart) adds a solid, end() closes it.
// The optional block(words,charts) reads a whole fixed group at
// once. Its buffers belong to the mesh and must remain unchanged.
// The section callback consumes a posed indexed mesh immediately.
// Its corner arrays can be reused as soon as the callback returns.
// Keep space for one submerged bed in addition to the ordinary
// objects. The actor buffer and its reserve for the crowd stay fixed.
export const madeRoom=list=>list?.some(r=>r.what==='shape:gravel')?10240:6000
export function draw(s,{begin,part,end,block=null,section=null,held=null,only=null,city=null,room=madeRoom(only??s.made),eye=s.target,scale=1440}){
 const list=only??s.made
 if(!list?.length)return 0
 day(s)
 const previous=block&&blocks.get(city)
 let used=0,left=0,next=null
 follow(s,city)
 // The nearest first: when the packet is full, the far ones wait for the district.
 const mine=[],plants=[]
 for(const r of list){
   if(held?.get(r.id)===r&&!live.has(r.id))continue
   // Select detail at the current pose. A follow camera may be a
   // few centimetres from a toy released on the opposite shore.
   const p=poseOf(r,s.time)
   const d=hypot(p.x-eye[0],p.y-eye[1],p.z-eye[2])
   mine.push([d,r])
 }
 if(mine.length>64)mine.sort((a,b)=>a[0]-b[0])
 for(const [d,r] of mine){
   const shape=makerOf(r.what)?.own?null:shapeOf(r,0)
   if(!shape)continue
   const big=max(shape.hi[0]-shape.lo[0],shape.hi[1]-shape.lo[1],shape.hi[2]-shape.lo[2])*(typeof r.size==='number'?r.size:1)
   const px=scale*big/max(.05,d)
   // What only the district can draw (triangles) is its box while it waits for it.
   const boxed=makerOf(r.what).still===true
   let level=px>90?2:px>30?1:0,n=boxed?1:shapeOf(r,level).solids.length
   while(level&&used+n>room){level--;n=boxed?1:shapeOf(r,level).solids.length}
   if(used+n>room){left++;continue}
   // Its file is still on the way, or it has nothing to show.
   if(!n)continue
   begin(r)
   if(boxed){part(proxy(r,shape,s.time));used++}
   else{
     const write=level>1?makerOf(r.what).shade?.(r,s,part)??part:part
     // Only the ordinary, unchanging part goes into the block. A
     // shade callback, growth, or a live pose still runs every frame.
     const mesh=block&&city&&n>=128&&write===part&&!live.has(r.id)&&
       !r.does?.spin&&!r.does?.path&&!r.does?.float&&!falls(r)&&
       fixedBlock(r,level,s.time,previous?.get(r.id))
     if(mesh){
       next??=new Map()
       next.set(r.id,mesh)
       block(mesh.words,mesh.charts)
       used+=n
     }else used+=solidsOf(r,write,{time:s.time,level,section:write===part?section:null})
   }
   end(r)
   if(r.does?.planted&&makerOf(r.what).growth)plants.push([r,level])
 }
 // Add shoots after the other objects have their share. In a
 // crowded scene a blade may lose facets before a toy loses its hull.
 for(const [r,level] of plants){
   let open=false
   const start=()=>{if(!open){begin(r);open=true}}
   const mesh=section&&((points,normals,colours,tri,material)=>{
     start();section(points,normals,colours,tri,material)
   })
   used+=makerOf(r.what).growth(s,r,level,room-used,q=>{start();part(q)},mesh)
   if(open)end(r)
 }
 if(next)blocks.set(city,next)
 else if(previous)blocks.delete(city)
 draw.left=left
 return used
}
// One box in place of all of it, in the colour of its largest part.
export function proxy(r,shape=shapeOf(r,0),time=0){
 const b=boxOf(r,time),q=new Array(16).fill(0)
 let best=null,size=-1
 for(const p of shape.solids){const v=facet(p[3])?0:p[4]*p[5]*p[6];if(v>size&&p[3]!==8){size=v;best=p}}
 q[0]=b.x;q[1]=b.y;q[2]=b.z;q[3]=7;q[4]=max(.01,b.w);q[5]=max(.01,b.h);q[6]=max(.01,b.l);q[7]=b.c;q[8]=b.s
 q[9]=best?best[9]:.5;q[10]=best?best[10]:0;q[15]=1
 if(r.colour)q[9]=1+65536*shade(r.colour[0])+256*shade(r.colour[1])+shade(r.colour[2])
 return q
}
const shade=v=>round(255*Math.sqrt(min(1,max(0,v))))
// A short word for all that is made: two lists with the same records say the same.
const keys=new WeakMap()
export function madeKey(s){
 const list=s.made
 if(!list?.length)return ''
 let key=keys.get(list)
 if(key==null){
   // Two lists with the same records say the same.
   let h=2166136261
   const text=JSON.stringify(list)
   for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619)
   keys.set(list,key=list.length+'.'+(h>>>0)+'.'+revision)
 }
 return key
}
// The record that a pick has met, or null.
export const hitOf=(s,hit)=>hit?.made!=null?at(s,hit.made):null

// The height of the ground, a roof or a thing under a point. city: the resident
// district, whose ground the scene knows. Things that are made count as well.
export function stand(s,city,x,z,below=Infinity){
 let y=groundOf(s,x,z)
 for(const r of s.made??[]){
   // Inside a house one stands on its floor and not on its roof.
   if(makerOf(r.what)?.walls)continue
   const b=boxOf(r,s.time),dx=x-b.x,dz=z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c,top=b.y+b.h
   if(abs(u)<=b.w&&abs(v)<=b.l&&top>y&&top<=below)y=top
 }
 return y
}
const groundOf=(s,x,z)=>s.ground?heightAt(s.ground,x,z):0
// The nearest spot to (x,z) where a circle of this radius touches nothing that is made:
// what somebody asks for without a place should not land inside the last one.
export function spare(s,x,z,radius){
 const near=[]
 day(s)
 for(const r of s.made??[]){
   const b=boxOf(r,s.time),trunk=makerOf(r.what)?.wall?.(r,now),far=trunk?hypot(trunk.w,trunk.l):hypot(b.w,b.l)
   if(hypot(b.x-x,b.z-z)<far+radius+80)near.push([b.x,b.z,far+radius])
 }
 if(!near.length)return [x,z]
 const step=max(.5,radius)
 for(let i=0;i<600;i++){
   const d=step*sqrt(i),a=i*2.39996323,X=x+d*sin(a),Z=z+d*cos(a)
   if(!near.some(n=>hypot(X-n[0],Z-n[1])<n[2]))return [X,Z]
 }
 return [x,z]
}

// --- what stands in the way ---------------------------------------------
// Every record that people and cars go around: emit(x,z,w,l,cos,sin,top).
export function wallsOf(s,emit,play=true){
 day(s)
 for(const r of s.made??[]){
   if(r.does?.path||r.does?.ghost)continue
   const own=makerOf(r.what)?.walls
   if(own){
     // A house lets people in at its door: its maker says where its walls stand.
     const {x,y,z,yaw}=poseOf(r,s.time,play),C=cos(yaw),S=sin(yaw)
     for(const [u,v,w,l,c,d,top] of own(r))emit(x+C*u+S*v,z+C*v-S*u,w,l,c*C-d*S,d*C+c*S,y+top)
     continue
   }
   const b=boxOf(r,s.time,play),ground=groundOf(s,b.x,b.z),trunk=makerOf(r.what)?.wall?.(r,now)
   // Under the crown of a tree one walks. Its trunk is what stands in the way.
   if(trunk){if(trunk.w+trunk.l>.04)emit(b.x,b.z,trunk.w,trunk.l,b.c,b.s,b.y-b.h+trunk.h);continue}
   if(b.y-b.h-ground<2.2&&b.y+b.h-ground>.08&&b.w+b.l>.04)emit(b.x,b.z,b.w,b.l,b.c,b.s,b.y+b.h)
 }
}

// --- a link --------------------------------------------------------------
// The list as a link carries it: the names once, then a few numbers for each record,
// all in one row. Whole millimetres, so nothing is lost on the way. A record is
//  8*name + the number of its extras, then east, up and north from the record before
//  it, then the extras: turn, size, colour, matter, does. What is as usual at the end
//  is left out. A negative number before a record is its id, where it does not follow
//  the one before.
const usual=[0,1000,0,0,0]
export function pack(s){
 const list=s.made
 if(!list?.length)return null
 const whats=new Map(),flat=[]
 let id=0,x=0,y=0,z=0
 for(const r of list){
   let w=whats.get(r.what)
   if(w===undefined)whats.set(r.what,w=whats.size)
   const place=r.at.map(v=>round(v*1000)),turn=r.turn.map(v=>round(v*1e5)),one=typeof r.size==='number',size=one?round(r.size*1000):r.size.map(v=>round(v*1000))
   const more=[turn[1]||turn[2]?turn:turn[0],size,r.colour?r.colour.map(v=>round(v*1e5)):0,r.matter??0,r.does??0]
   while(more.length&&more.at(-1)===usual[more.length-1])more.pop()
   if(r.id!==id+1)flat.push(-r.id)
   flat.push(8*w+more.length,place[0]-x||0,place[1]-y||0,place[2]-z||0,...more)
   id=r.id;[x,y,z]=place
 }
 return [1,s.nextMade??1,[...whats.keys()],flat,list.length]
}
export function unpack(packed){
 if(!Array.isArray(packed)||packed[0]!==1)return null
 const [,next,whats,flat,count]=packed
 if(!Array.isArray(whats)||!Array.isArray(flat)||!Number.isInteger(count)||count>LIMIT)return null
 const made=[]
 let id=0,x=0,y=0,z=0
 for(let i=0;i<flat.length;){
   let code=flat[i++]
   if(code<0){
     // Ids only grow.
     if(!Number.isInteger(code)||-code<=id)return null
     id=-code-1;code=flat[i++]
   }
   if(!Number.isInteger(code)||code<0||made.length>=count)return null
   const n=code%8,what=whats[(code-n)/8]
   if(n>5||typeof what!=='string'||i+3+n>flat.length)return null
   x+=flat[i++];y+=flat[i++];z+=flat[i++]
   if(![x,y,z].every(Number.isFinite))return null
   const [turn=0,size=1000,colour=0,matter=0,does=0]=flat.slice(i,i+n)
   i+=n;id++
   made.push(tidy({id,what,at:[x/1000,y/1000,z/1000],turn:Array.isArray(turn)?turn.map(v=>v/1e5):[turn/1e5,0,0],
     size:Array.isArray(size)?size.map(v=>v/1000):size/1000,colour:colour?colour.map(v=>v/1e5):undefined,matter:matter||undefined,does:does||undefined}))
 }
 if(made.length!==count)return null
 return {made,nextMade:max(Number.isInteger(next)?next:1,id+1)}
}
