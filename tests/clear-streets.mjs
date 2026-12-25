// Nothing stands in the middle of a street, at the height of a car or of its
// driver's eyes, but gates and what else the map has on it, and beside whoever is
// parked there is room (kerbside.mjs): no wall over a
// street that runs through a house, no pier, no post, no bridge that hangs too
// low. No car touches anything on its way. And people have their sidewalks: the
// lines that the map has for them lie beside the carriageways, not on them.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,moving,detailView} from '../dist/streets.js'
import {kinds,settle} from '../dist/things.js'
import {extents} from '../dist/solids.js'
import {unpack} from '../dist/facts.js'
import {lotSeed} from '../dist/architecture.js'
const {abs,hypot,max,min}=Math
const STEP=96,said=[],hit=[],worst=[]
let metres=0,cars=0
// Two rectangles on the ground, {x, z, c, d, w, l}, cos and sin of their yaw.
const meet=(a,b)=>[[a,b],[b,a]].every(([p,q])=>{
 const x=q.x-p.x,z=q.z-p.z,c=abs(p.c*q.c+p.d*q.d),d=abs(p.c*q.d-p.d*q.c)
 return abs(x*p.c-z*p.d)<p.w+c*q.w+d*q.l&&abs(x*p.d+z*p.c)<p.l+d*q.w+c*q.l
})
// The height of a solid at a place. A ramp has another one at each end.
const level=(q,x,z)=>q[1]-(q[15]?((x-q[0])*q[8]+(z-q[2])*q[7])*q[14]/q[15]:0)
for(const key of ['tokyo','seattle','nyc','paris','london']){
 const read=()=>JSON.parse(readFileSync('dist/locations/'+key+'.json')),g=attach(key,read()),s=street(key,key),bad=new Map()
 // What stands beside a street may narrow it a little, not make a lane of it.
 for(const [i,{0:w,4:f}] of unpack(read()).roads.entries())if(/kerbs|walks/.test(f.how))assert(1.12*g.roads[i][0]>.71*w,`${key}: ${f.name??f.kind} is ${(1.12*g.roads[i][0]).toFixed(1)} m wide, measured ${w}`)
 const lines=g.roads.filter(r=>!r[3]).flatMap(([w,p,,,f])=>Array.from({length:p.length/2-1},(_,i)=>{
   const x=p[2*i],z=p[2*i+1],l=hypot(p[2*i+2]-x,p[2*i+3]-z)
   return {x,z,l,dx:(p[2*i+2]-x)/l,dz:(p[2*i+3]-z)/l,w,f}
 })).filter(q=>q.l>.5),pieces=lines.filter(q=>q.f.kind!=='service')
 for(let X=-384;X<=384;X+=STEP)for(let Z=-384;Z<=384;Z+=STEP){
   const near=pieces.filter(q=>{const t=min(q.l,max(0,(X-q.x)*q.dx+(Z-q.z)*q.dz));return hypot(q.x+q.dx*t-X,q.z+q.dz*t-Z)<STEP*.8})
   if(!near.length)continue
   const view={...s,target:[X,1.6,Z]},city=buildCity(s,{...detailView(s),x:X,z:Z,altitude:0,pixels:1024}),solids=[],own=new Set([...settle.kept(g,s.seed).filter(q=>kinds[q.kind].road).map(q=>q.seed),...city.plan.parked.map(q=>lotSeed(2,Math.round(q.x*50),Math.round(q.z*50),808))])
   for(let k=city.static[1],n=0;k+16<=city.static.length;k+=16,n++){
     const q=city.static.subarray(k,k+16)
     if(![1,7,22].includes(q[3])||abs(q[0]-X)>STEP*.6||abs(q[2]-Z)>STEP*.6)continue
     const [w,h,l]=extents(q),most=h+(q[3]===1?0:abs(q[14])*l)
     if(q[1]-most>2.2||q[1]+most<.5)continue
     solids.push({x:q[0],z:q[2],c:q[7],d:q[8],w,l,q,h,seed:city.instances[n]})
     // The middle line in the frame of the solid, and a third of the street around
     // it, less the centimetre by which fronts in one line are set apart.
     for(const e of near){
       const x=e.x-q[0],z=e.z-q[2],at=[x*q[7]-z*q[8],x*q[8]+z*q[7]],to=[e.dx*q[7]-e.dz*q[8],e.dx*q[8]+e.dz*q[7]]
       const strip=max(.35,.3*.56*e.w)-.013
       let from=1.5,end=e.l-1.5
       for(const [i,half] of [w+strip,l+strip].entries()){
         if(abs(to[i])<1e-6){if(abs(at[i])>half)end=-1;continue}
         const a=(-half-at[i])/to[i],b=(half-at[i])/to[i]
         from=max(from,min(a,b));end=min(end,max(a,b))
       }
       if(end<=from)continue
       const y=q[3]===1?[q[1]]:[from,end].map(t=>level(q,e.x+e.dx*t,e.z+e.dz*t))
       if(min(...y)-h>2.2||max(...y)+h<.7)continue
       if(!own.has(city.instances[n]))bad.set([q[0],q[2]].map(v=>v.toFixed(0)).join(),`${key}: a solid of ${(2*w).toFixed(1)} by ${(2*l).toFixed(1)} m stands from ${(min(...y)-h).toFixed(1)} to ${(max(...y)+h).toFixed(1)} m in ${e.f.name??e.f.kind} at ${q[0].toFixed(1)} ${q[2].toFixed(1)}, type ${q[3]}`)
     }
   }
   for(const time of [2,19,41,67,97,131]){
     moving({...view,time},city)
     for(const a of city.population)if(a.car&&abs(a.x-X)<STEP*.55&&abs(a.z-Z)<STEP*.55){
       cars++
       const car={x:a.x,z:a.z,c:Math.cos(a.angle),d:Math.sin(a.angle),w:a.w-.1,l:a.l-.1},o=solids.find(o=>meet(car,o)&&(y=>y-o.h<1.4&&y+o.h>.5)(o.q[3]===1?o.q[1]:level(o.q,a.x,a.z)))
       if(o)hit.push(`${key}: a car drives through a solid of ${(2*o.w).toFixed(1)} by ${(2*o.l).toFixed(1)} m from ${(o.q[1]-o.h).toFixed(1)} to ${(o.q[1]+o.h).toFixed(1)} m at ${o.x.toFixed(1)} ${o.z.toFixed(1)}, type ${o.q[3]} ${settle.kept(g,s.seed).find(q=>q.seed===o.seed)?.kind??''}, the car at ${a.x.toFixed(1)} ${a.z.toFixed(1)}`)
     }
   }
 }
 said.push(...bad.values())
 // The middle of a sidewalk beside the street that runs along it.
 let all=0,wrong=0
 for(const [kind,,p] of g.paths)if(kind==='sidewalk')for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],l=hypot(p[i]-x,p[i+1]-z),dx=(p[i]-x)/l,dz=(p[i+1]-z)/l
   for(let d=.5;d<l;d++){
     const X=x+dx*d,Z=z+dz*d
     if(abs(X)>430||abs(Z)>430)continue
     const room=lines.reduce((best,q)=>{
       const u=(X-q.x)*q.dx+(Z-q.z)*q.dz,v=abs((X-q.x)*q.dz-(Z-q.z)*q.dx)
       return u>=0&&u<=q.l&&v<20&&abs(dx*q.dz-dz*q.dx)<.25?min(best,v-.56*q.w):best
     },99)
     if(room<99){all++;wrong+=room<0}
   }
 }
 metres+=all;worst.push(wrong/all)
 assert(wrong<.015*all,`${key}: ${wrong} of ${all} m of mapped sidewalk lie on a carriageway`)
}
assert.deepEqual(said,[])
assert.deepEqual([...new Set(hit)],[])
assert(cars>2000&&metres>70000)
console.log(`clear streets: ${cars} cars touch nothing, no solid in the middle of a street, ${metres} m of mapped sidewalk of which ${(100*max(...worst)).toFixed(1)} % at most lie on a carriageway`)
