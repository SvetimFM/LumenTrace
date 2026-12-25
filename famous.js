// The famous buildings that stand in a map. Each is a file of dist/landmarks/, made
// with dist/landmark-kit.js, and is loaded only where it can be seen.
//
// A map waits for its files before it is built (fetchFamous). If one does not come,
// the map draws that building as it always has. What a file draws, the map does not:
// covers() says so for a house, a statue or a box of the wider city. The outline of the
// map stays, so people still walk around it.
import {famous} from './landmark-index.js?v=e4181a4310c5'
import {lotSeed} from './architecture.js?v=e4181a4310c5'
import {landAt} from './earth-ground.js?v=e4181a4310c5'
import {raiseFloor} from './pavement.js?v=e4181a4310c5'
import {inside} from './mapdata.js?v=e4181a4310c5'
import {standing,stood} from './stood.js?v=e4181a4310c5'
import {light,isLit} from './landmark-light.js?v=e4181a4310c5'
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
 if(!coming.has(id))coming.set(id,Promise.all([import('./landmark-kit.js?v=e4181a4310c5'),import(`./landmarks/${id}.js?v=e4181a4310c5`),import('./landmark-notes.js?v=e4181a4310c5')]).then(([k,m,n])=>{kit=k.kit;notes=n.notes;files.set(id,m.default)})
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
   rows=!Number.isFinite(g.lat)?[]:famous.map(q=>({...q,x:(q.at[1]-g.lon)*kx,z:(q.at[0]-g.lat)*ky,seed:lotSeed(7919,...halves(q.id),979)})).filter(q=>hypot(q.x,q.z)<reachOf(q)&&(!g.year||(stood[q.id]?standing(q.id,g.year):!(q.year>g.year))))
   near.set(g,rows)
 }
 return rows
}
export {load as fetchFile}
export const fetchFamous=async g=>{await Promise.all(rowsNear(g).map(load))}
function readNow(id){
 if(!read||files.has(id))return
 kit??=read('./landmark-kit.js?v=e4181a4310c5').kit
 notes??=read('./landmark-notes.js?v=e4181a4310c5').notes
 files.set(id,read(`./landmarks/${id}.js?v=e4181a4310c5`).default)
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
// A house of the map with most of its corners there. Some maps draw a wing, a sphere
// or a terrace a little outside of the foot: `spare` of the file is how far.
export function covers(g,lot){
 for(const q of famousIn(g)){
   const more=files.get(q.id).spare??0
   if(!over(q,lot.X,lot.Z,1+more))continue
   let own=0
   for(let j=0;j<lot.p.length;j+=2)own+=over(q,lot.p[j],lot.p[j+1],2.5+more)
   if(own>=.3*lot.p.length)return q
 }
 return null
}
// A bridge that a file draws is walked on as it is drawn, on its own steps.
export const treadsIn=g=>g.ground?.y?[]:famousIn(g).flatMap(q=>{
 const {walk,quay=0}=files.get(q.id),c=cos(q.to*RAD),s=sin(q.to*RAD)
 return (walk?.treads??[]).map(([u,l,y])=>({x:q.x+u*c,z:q.z-u*s,dx:c,dz:-s,l,half:walk.half,y:y-quay}))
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
// How high the ground is where it stands: level for the building, at the height of
// most of its edge, with masonry below where the ground falls away.
function footing(g,q,land){
 if(!land)return {base:-(files.get(q.id).quay??0),low:0}
 const r=footReach(q),a=q.to*RAD,ground=(x,z)=>max(abs(x),abs(z))<2300?land(x,z):landAt(g,x,z)
 const {w=2*r,l=2*r}=q.foot,spots=[[0,0]]
 for(let i=0;i<8;i++){
   const t=i*PI/4,[u,v]=q.foot.r?[r*sin(t),r*cos(t)]:[w/2*round(1.4*sin(t)),l/2*round(1.4*cos(t))]
   spots.push([u,v])
 }
 const y=spots.map(([u,v])=>ground(q.x+u*cos(a)+v*sin(a),q.z-u*sin(a)+v*cos(a)))
 if(q.afloat)return {base:min(...y),low:0}
 const sorted=y.slice().sort((a,b)=>a-b)
 return {base:sorted[6],low:sorted[6]-sorted[0]}
}
// What people walk on where a landmark has stairs of its own: the map knows of a
// bridge only that it is one, and how high it may be.
export function layTreads(g,floor,land){
 for(const q of famousIn(g))for(const [u,v,w,l,y] of files.get(q.id)?.treads??[]){
   const a=q.to*RAD,c=cos(a),s=sin(a),x=q.x+c*u+s*v,z=q.z-s*u+c*v
   raiseFloor(floor,x,z,w,l,c,s,footing(g,q,land).base+y-(land?land(x,z):0))
 }
}
// Draws them into A, the largest in the picture first, with at most `room` solids.
export function raiseFamous(A,g,view,sight,land,room,lamps){
 const end=A.length+room,rows=famousIn(g).map(q=>{
   const run=max(0,hypot(q.x-view.x,q.z-view.z)-footReach(q)),d=max(3,hypot(run,max(0,(view.altitude||0)-q.high)))
   return {q,run,d,size:view.pixels*q.high/d}
 }).filter(p=>p.size>3).sort((a,b)=>b.size-a.size)
 let drawn=0
 for(const {q,run,d} of rows){
   const {base,low}=footing(g,q,land)
   if(sight&&run>60&&!sight.clear(q.x,q.z,base+q.high,footReach(q)))continue
   const eye=[view.x,(land?land(view.x,view.z):0)+(view.altitude||1.7),view.z],ppm=view.pixels/d
   for(const level of [...run<90&&(view.altitude||0)<q.high+60?[2]:[],...ppm>.45?[1]:[],0]){
     const k=kit(level,eye,q.seed)
     k.at(q.x,base,q.z,q.to,()=>{
       const file=files.get(q.id)
       file.build(k)
       // On a meadow the ground itself comes up to it, as a low mound.
       if(low>.5){const {w,l,r}=q.foot;if(r&&file.mound)k.cyl(0,0,-low-1,-.02,r+3*low+3,file.mound,{top:r});else if(r)k.cyl(0,0,-low-1,-.02,r,'concrete-cast #a8a296');else if(w)k.box(0,0,-low-1,-.02,w,l,'concrete-cast #a8a296')}
     })
     if(A.length+k.out.length>end)continue
     for(const p of k.out){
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
