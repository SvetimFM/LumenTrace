// The famous buildings that stand in a map. Each is a file of dist/landmarks/, made
// with dist/landmark-kit.js, and is loaded only where it can be seen.
//
// A map waits for its files before it is built (fetchFamous). If one does not come,
// the map draws that building as it always has. What a file draws, the map does not:
// covers() says so for a house, a statue or a box of the wider city. The outline of the
// map stays, so people still walk around it.
import {famous} from './landmark-index.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {landAt} from './earth-ground.js?v=a24778a34563'
import {raiseFloor} from './pavement.js?v=a24778a34563'
import {openMasonry} from './passages.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {standing,stood} from './stood.js?v=a24778a34563'
import {light,isLit} from './landmark-light.js?v=a24778a34563'
const {abs,cos,sin,hypot,max,min,round,PI}=Math,RAD=PI/180
// A tower is seen from forty times its height, but never from beyond the haze.
const FLOODS=4500
const reachOf=q=>max(900,min(14000,40*q.high))
const files=new Map(),coming=new Map()
let kit=null,notes=null
// Scripts build a city in one go and can not wait. Node reads a module at once.
const read=globalThis.process?.versions?.node?globalThis.process.getBuiltinModule('node:module').createRequire(import.meta.url):null
function load({id}){
 if(files.has(id))return
 if(!coming.has(id))coming.set(id,Promise.all([import('./landmark-kit.js?v=a24778a34563'),import(`./landmarks/${id}.js?v=a24778a34563`),import('./landmark-notes.js?v=a24778a34563')]).then(([k,m,n])=>{kit=k.kit;notes=n.notes;files.set(id,m.default)})
   .catch(error=>{console.warn('The map draws '+id+' itself.',error)}).finally(()=>coming.delete(id)))
 return coming.get(id)
}
// Its number comes from its name: it stays when others join the list.
const halves=id=>[0,1].map(k=>[...id].reduce((n,c,i)=>i%2===k?(31*n+c.charCodeAt(0))%65521:n,7))
const near=new WeakMap()
// The rows of the index that can be seen from a map, with their place in its metres. In
// another year (dist/years.js) only those that stood then.
function rowsNear(g){
 let rows=near.get(g)
 if(!rows){
   const ky=111320,kx=ky*cos(g.lat*RAD)
   // A survey can be inspected on its own before a model from
   // published plans replaces the measured outline.
   rows=g.surveyOnly||!Number.isFinite(g.lat)?[]:famous.map(q=>({...q,x:(q.at[1]-g.lon)*kx,z:(q.at[0]-g.lat)*ky,seed:lotSeed(7919,...halves(q.id),979)})).filter(q=>hypot(q.x,q.z)<reachOf(q)&&(!g.year||(stood[q.id]?standing(q.id,g.year):!(q.year>g.year))))
   near.set(g,rows)
 }
 return rows
}
export {load as fetchFile}
export const fetchFamous=async g=>{await Promise.all(rowsNear(g).map(load))}
function readNow(id){
 if(!read||files.has(id))return
 kit??=read('./landmark-kit.js?v=a24778a34563').kit
 notes??=read('./landmark-notes.js?v=a24778a34563').notes
 files.set(id,read(`./landmarks/${id}.js?v=a24778a34563`).default)
}
// A building on its own, around its foot and looking north. Null until its file is here.
export function solidsAlone(id,level){
 readNow(id)
 if(!files.has(id))return null
 const k=kit(level)
 files.get(id).build(k)
 return k.out
}
// Those that are here by now.
export function famousIn(g){
 const rows=rowsNear(g)
 if(!rows.length||rows.here?.length===rows.length)return rows
 for(const q of rows)readNow(q.id)
 return rows.here=rows.filter(q=>files.has(q.id))
}
export const fileOf=q=>files.get(q.id)
// One thing to know about it.
export const noteOf=q=>notes?.[q.id]??''
// Its lamps in the evening, found once for each building.
const lights=new Map()
function lampsAround(id){
 if(!lights.has(id))lights.set(id,isLit(id)?light(id,solidsAlone(id,0)):[])
 return lights.get(id)
}
// How far a point lies outside of the foot of a building, in metres.
function outside(q,x,z){
 const a=q.to*RAD,dx=x-q.x,dz=z-q.z,u=dx*cos(a)-dz*sin(a),v=dx*sin(a)+dz*cos(a),{w,l,r,p}=q.foot
 if(r)return max(0,hypot(u,v)-r)
 if(p)return inside(u,v,p.flat())?0:min(...p.map(([U,V],i)=>{
   const [A,B]=p[(i+1)%p.length],k=(A-U)**2+(B-V)**2,t=k?max(0,min(1,((u-U)*(A-U)+(v-V)*(B-V))/k)):0
   return hypot(u-U-t*(A-U),v-V-t*(B-V))
 }))
 return hypot(max(0,abs(u)-w/2),max(0,abs(v)-l/2))
}
export const footReach=({foot:{w,l,r,p}})=>r??(p?max(...p.map(q=>hypot(...q))):hypot(w,l)/2)
const over=(q,x,z,more)=>hypot(x-q.x,z-q.z)<footReach(q)+more&&outside(q,x,z)<=more
// Is a point of the map part of a building that a file draws?
export const coversPoint=(g,x,z,more=0)=>famousIn(g).find(q=>over(q,x,z,more))
// A house of the map with most of its corners there, or most of its plan. Some maps draw a
// wing, a sphere or a terrace a little outside of the foot: `spare` of the file is how far.
// A piece that hangs in the air, a cornice or a gable, has nothing left to hang on near it.
function stoodOn(rows,X,Z,p,base=0){
 for(const q of rows){
   const more=max(files.get(q.id).spare??0,base>2.2?10:0)
   if(!over(q,X,Z,1+more))continue
   let own=0
   for(let j=0;j<p.length;j+=2)own+=over(q,p[j],p[j+1],2.5+more)
   if(own>=.3*p.length||shareOf(q,p,more)>.5)return q
 }
 return null
}
// How much of a plan lies in the foot of a building, from 14 x 14 points.
function shareOf(q,p,more){
 let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity,all=0,own=0
 for(let i=0;i<p.length;i+=2)if(p[i]===p[i]){x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])}
 for(let j=0;j<14;j++)for(let i=0;i<14;i++){
   const u=x+(X-x)*(i+.5)/14,v=z+(Z-z)*(j+.5)/14
   if(inside(u,v,p)){all++;own+=over(q,u,v,more)}
 }
 return all?own/all:0
}
// The map draws many a house in parts that share a number, `of`. Where a file draws most of
// one, all its parts go: no gable of the old house stays on the new one.
const wholes=new WeakMap()
function wholeOf(g,of){
 const rows=famousIn(g);let known=wholes.get(g)
 if(known?.rows!==rows.length){
   const sums=new Map();known={rows:rows.length,by:new Map()};wholes.set(g,known)
   for(const [,p,base,,,f] of g.buildings??[])if(f?.of){
     let a=0,x=0,z=0,n=0
     for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if(p[i]===p[i]&&p[j]===p[j]){a+=p[j]*p[i+1]-p[i]*p[j+1];x+=p[i];z+=p[i+1];n++}
     const q=stoodOn(rows,x/n,z/n,p,base),sum=sums.get(f.of)??new Map([[null,0]]);a=abs(a)/2
     sums.set(f.of,sum.set(null,sum.get(null)+a));if(q)sum.set(q,(sum.get(q)??0)+a)
   }
   for(const [of,sum] of sums)for(const [q,a] of sum)if(q&&a>.4*sum.get(null))known.by.set(of,q)
 }
 return known.by.get(of)??null
}
export function covers(g,lot){
 const rows=famousIn(g)
 if(!rows.length)return null
 // Nobody has built in the gorge before a temple either: what the map has there is the temple once more.
 const before=()=>rows.find(q=>q.court&&inside(lot.X,lot.Z,q.court.flatMap(placed(q))))
 return stoodOn(rows,lot.X,lot.Z,lot.p,lot.base)??(lot.f?.of?wholeOf(g,lot.f.of):null)??before()??null
}
// The plots that the famous buildings of a map stand on, as outlines in its metres. A building has
// the height of the ground before its front, where people come to it: a height model
// has its own roof in it. Known before the files are here.
const front=({foot:{w,l,r,p},stand})=>{
 if(stand)return [stand]
 const half=r??(p?max(...p.map(([u])=>abs(u))):w/2)
 // How far an outline reaches ahead at one place of its front.
 const ahead=u=>p?max(...p.flatMap(([a,v],i)=>{const [b,V]=p[(i+1)%p.length];return (a-u)*(b-u)<=0&&a!==b?[v+(V-v)*(u-a)/(b-a)]:[]})):r??l/2
 return [-.3,0,.3].map(k=>[k*half,ahead(k*half)+2])
}
const placed=q=>{const a=q.to*RAD,c=cos(a),s=sin(a);return ([u,v])=>[q.x+u*c+v*s,q.z-u*s+v*c]}
export const plots=g=>rowsNear(g).filter(q=>(!q.deep||q.court)&&!q.afloat).map(q=>{
 const {w,l,r,p}=q.foot,to=placed(q)
 // What is cut into a rock has no plot of its own, but the court before it may be level.
 const ring=q.court??p??(r?Array.from({length:24},(_,i)=>[r*sin(i*PI/12),r*cos(i*PI/12)]):[[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]])
 return {id:q.id,p:ring.flatMap(to),front:front(q).map(to),...(q.court&&{court:true})}
})
// A surveyed arch replaces a map's rough heights. Carry its section down to
// the same datum as the treads. A boat cares about the lowest point above it.
export const channelsIn=g=>g.ground?.y?[]:famousIn(g).flatMap(q=>{
 const {channel,quay=0}=files.get(q.id)
 if(!channel)return []
 const {half,depth,vault}=channel,c=cos(q.to*RAD),s=sin(q.to*RAD)
 const p=[[-half,-depth],[half,-depth],[half,depth],[-half,depth]].flatMap(placed(q))
 const air=(x,z,r=0)=>{
   const dx=x-q.x,dz=z-q.z,u=abs(dx*c-dz*s),v=abs(dx*s+dz*c)
   return u>half+r||v>depth+r?Infinity:max(0,vault(u+r)-quay-(g.canalLevel??0))
 }
 return [{q,p,air}]
})
// A bridge that a file draws is walked on as it is drawn, on its own steps.
export const treadsIn=g=>g.ground?.y?[]:famousIn(g).flatMap(q=>{
 const {walk,quay=0}=files.get(q.id),c=cos(q.to*RAD),s=sin(q.to*RAD)
 return (walk?.treads??[]).map(([u,l,y,v=0,half=walk.half])=>({x:q.x+u*c+v*s,z:q.z-u*s+v*c,dx:c,dz:-s,l,half,y:y-quay}))
})
// A mapped way that belongs to such a bridge, or null: {p, up, drawn}. What runs along it
// climbs with its steps, ends where they end and is drawn already. A stair that leads off
// to the side begins at its edge.
export function onBridge(g,p,up){
 if(!g.ground?.y)for(const q of famousIn(g)){
   const {walk,quay=0}=files.get(q.id)
   if(!walk||hypot(p[0]-q.x,p[1]-q.z)>2*footReach(q))continue
   const c=cos(q.to*RAD),s=sin(q.to*RAD),end=max(...walk.treads.map(([u,l])=>abs(u)+l/2)),line=[]
   for(let i=0;i<p.length;i+=2){const x=p[i]-q.x,z=p[i+1]-q.z;line.push([x*c-z*s,x*s+z*c])}
   const back=list=>list.flatMap(([u,v])=>[q.x+u*c+v*s,q.z-u*s+v*c]),high=u=>max(0,...walk.treads.filter(([U,l])=>abs(u-U)<=l/2+.01).map(t=>t[2]-quay))
   const sides=[line[0],line.at(-1)],on=sides.map(([u,v])=>abs(u)<=end&&abs(v)<=walk.half+1)
   if(!on.includes(true))continue
   if(abs(sides[0][1]+sides[1][1])/2<=walk.half){
     const kept=line.map(([u,v])=>[max(-end,min(end,u)),v]).filter(([u,v],i,all)=>!i||hypot(u-all[i-1][0],v-all[i-1][1])>.05)
     if(kept.length>1)return {p:back(kept),up:[high(kept[0][0]),high(kept.at(-1)[0])],drawn:true}
   }
   if(!on.some((yes,i)=>yes&&up[i]>.6))continue
   up=[...up]
   for(const [i,yes] of on.entries())if(yes&&up[i]>.6){const e=sides[i];up[i]=high(e[0]);line[i?line.length-1:0]=[e[0],e[1]<0?-walk.half:walk.half]}
   return {p:back(line),up}
 }
 return null
}
// A tree as a row of trees: true if only a wood, a park or a satellite says that there are some.
export const sown=t=>!t[7]||t[7]==='park'
// The way from where people stand to look at it, wide enough to see all of it. The map
// does not say where the trees of a park are, so none is made up here.
export function openSight(g,x,z){
 for(const q of famousIn(g)){
   const r=footReach(q),dx=x-q.x,dz=z-q.z
   if(!q.eye){if(over(q,x,z,2))return true;continue}
   const [u,v]=q.eye,far=hypot(u,v)
   if(hypot(dx,dz)>far+r)continue
   if(over(q,x,z,2))return true
   const c=cos(q.to*RAD),s=sin(q.to*RAD),U=dx*c-dz*s,V=dx*s+dz*c,along=1-(U*u+V*v)/(far*far)
   if(along>-.02&&along<1&&abs(U*v-V*u)/far<4+along*r)return true
 }
 return false
}
// How high the ground is where it stands, ground(x,z) in metres: that before its front, and on a
// mountain that at its middle, from where its file counts. low: how far the ground falls away
// below it. What stands on a mountain has walls and rocks of its own that reach down to it.
export function baseAt(q,ground){
 if(q.deep&&!q.stand&&!q.afloat)return {base:ground(q.x,q.z),low:0}
 const r=footReach(q),to=placed(q),{w=2*r,l=2*r}=q.foot,y=[ground(q.x,q.z)]
 for(let i=0;i<8;i++){const t=i*PI/4;y.push(ground(...to(q.foot.r?[r*sin(t),r*cos(t)]:[w/2*round(1.4*sin(t)),l/2*round(1.4*cos(t))])))}
 y.sort((a,b)=>a-b)
 if(q.afloat)return {base:y[0],low:0}
 const before=front(q).map(p=>ground(...to(p))).sort((a,b)=>a-b),base=before[before.length>>1]
 // A temple in a rock stands on the ground before it. What is behind is the rock.
 return {base,low:q.stand?0:max(0,base-y[0])}
}
// Level for the building, with masonry below where the ground falls away.
const footing=(g,q,land)=>land?baseAt(q,(x,z)=>max(abs(x),abs(z))<2300?land(x,z):landAt(g,x,z)):{base:-(files.get(q.id).quay??0),low:0}
// What people walk on where a landmark has stairs of its own: the map knows of a
// bridge only that it is one, and how high it may be.
export function layTreads(g,floor,land){
 for(const q of famousIn(g))for(const [u,v,w,l,y] of files.get(q.id)?.treads??[]){
   const a=q.to*RAD,c=cos(a),s=sin(a),x=q.x+c*u+s*v,z=q.z-s*u+c*v
   raiseFloor(floor,x,z,w,l,c,s,footing(g,q,land).base+y-(land?land(x,z):0))
 }
}
// Draws them into A, the largest in the picture first, with at most `room` solids.
// `most` is for the one that fills the picture: whoever stands before it came for it.
export function raiseFamous(A,g,view,sight,land,room,lamps,most=room,lots){
 let end=A.length+max(room,most)
 const rows=famousIn(g).map(q=>{
   const run=max(0,hypot(q.x-view.x,q.z-view.z)-footReach(q)),d=max(3,hypot(run,max(0,(view.altitude||0)-q.high)))
   return {q,run,d,size:view.pixels*q.high/d}
 }).filter(p=>p.size>3).sort((a,b)=>b.size-a.size)
 let drawn=0
 for(const {q,run,d} of rows){
   const {base,low}=footing(g,q,land)
   if(sight&&run>60&&!sight.clear(q.x,q.z,base+q.high,footReach(q)))continue
   const eye=[view.x,(land?land(view.x,view.z):0)+(view.altitude||1.7),view.z],ppm=view.pixels/d
   const ways=lots&&run<320&&!files.get(q.id).walk?
     lots.flatMap(lot=>lot.ways&&lot.base<2.2&&covers(g,lot)?.id===q.id?lot.ways:[]):[]
   for(const level of [...run<90&&(view.altitude||0)<q.high+60?[2]:[],...ppm>.45?[1]:[],0]){
     const k=kit(level,eye,q.seed)
     k.at(q.x,base,q.z,q.to,()=>{
       const file=files.get(q.id)
       file.build(k)
       // On a meadow the ground itself comes up to it, as a low mound.
       if(low>.5){const {w,l,r,p}=q.foot;if(r&&file.mound)k.cyl(0,0,-low-1,-.02,r+3*low+3,file.mound,{top:r});else if(r)k.cyl(0,0,-low-1,-.02,r,'concrete-cast #a8a296');else if(w)k.box(0,0,-low-1,-.02,w,l,'concrete-cast #a8a296');else if(p)k.prism(p,-low-1,-.02,'concrete-cast #a8a296')}
     })
     const solids=ways.length?openMasonry(k.out,ways,base):k.out
     if(A.length+solids.length>end)continue
     if(!drawn)end=max(end-max(0,most-room),A.length+solids.length+400)
     for(const p of solids){
       p.instance=q.seed
       if(p.lamp){p[11]=-9-lamps.length;lamps.push([p[0],p[1],p[2],p[11]])}
       A.push(p)
     }
     // The lamps of the kernels lie on a grid around the eye. It can not grow for ever.
     if(run<FLOODS){
       const a=q.to*RAD,c=cos(a),s=sin(a)
       for(const [u,y,v,...glow] of lampsAround(q.id))lamps.push([q.x+c*u+s*v,base+y,q.z-s*u+c*v,-9-lamps.length,...glow])
     }
     drawn++
     break
   }
 }
 return drawn
}
