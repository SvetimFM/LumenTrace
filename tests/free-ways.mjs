// Nothing stands where somebody drives, on none of the ways of the six cities: lanes,
// cycle paths, rails and canals, swept with the largest vehicle that goes there. Nobody's
// round leads through a thing, a wall, a fence or a hedge that the map has, a trunk, nor
// through people who stand or sit there, but where a way of the map leads through a wall it is
// open. And a row of bicycles lies along its street.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {kinds,settle,footprints} from '../dist/things.js'
import {barsOf,barriersOf} from '../dist/pavement.js'
import {survey} from '../dist/fabric.js'
import {treesOf} from '../dist/flora.js'
import {trunkOf} from '../dist/genus.js'
import {openSight} from '../dist/famous.js'
import {rides} from '../dist/ways.js'
import {onLap} from '../dist/footways.js'
import {overlap} from '../dist/contact.js'
import {spread,cellAt} from '../dist/cells.js'
const {abs,min,max,hypot,cos}=Math,SIZE=8
let metres=0,rows=0,bars=0,round=0,trunks=0
for(const key of ['tokyo','seattle','nyc','paris','london','venice']){
 const g=attach(key,JSON.parse(readFileSync(new URL('../dist/locations/'+key+'.json',import.meta.url)))),s=street(key,key),city=buildCity(s),list=settle.kept(g,s.seed),cells=new Map(),bad=new Set()
 const keep=(b,name)=>{const [x,z,w,l,c,d]=b,r=hypot(w,l);spread(cells,x-r,z-r,x+r,z+r,SIZE,{x,z,w,l,c,d,name})}
 for(const q of list){
   const b=footprints([q])
   // A row takes the ground of all its places.
   if(b.length&&q.copies>1)assert(b[2]>(q.row.across??q.row.repeat[0])*(q.copies-1)/2,`${key}: ${q.copies} ${q.kind} have a foot of ${(2*b[2]).toFixed(1)} m`)
   while(b.length)keep(b.splice(0,6),q.kind)
 }
 for(const b=[...barriersOf(g,survey(g))];b.length;)keep(b.splice(0,6),'wall or fence')
 const near=(x,z,r)=>{const out=new Set();for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of cells.get(cellAt(x+i*r,z+j*r,SIZE))??[])out.add(o);return out}
 // The trees themselves, not what the rounds were told of them. One steps over a bush,
 // and no tree of a park is drawn where it would hide a famous building.
 const wood=new Map()
 for(const [x,z,h,,habit,,,from,,genus,trunk] of treesOf.kept(g,s.seed))if(habit!==4&&(from!=='park'||!openSight(g,x,z))){trunks++;spread(wood,x-1,z-1,x+1,z+1,SIZE,{x,z,r:trunk||trunkOf(h,habit,genus)})}
 // 1. Every vehicle keeps clear, without the mirrors that a pose adds.
 const box=[]
 for(const line of city.plan.lines){
   const half=line.loop?0:line.size.long/2
   for(let t=half;t<line.d-half;t+=.5){
     metres+=.5
     for(const b of rides(line,line.size,t,box))for(const o of near(b.x,b.z,b.l+b.w))
       if(overlap({...b,w:b.w-.12},o))bad.add(`${key}: a ${line.size.id} on ${line.parts.find(p=>p.lane)?.lane} drives through a ${o.name} at ${o.x.toFixed(1)} ${o.z.toFixed(1)}`)
   }
 }
 // 2. So does everybody on foot.
 const crosses=(a,b,q)=>{
   const c=(b[0]-a[0])*q.dz-(b[1]-a[1])*q.dx,x=q.x-a[0],z=q.z-a[1],t=(x*q.dz-z*q.dx)/c,u=(x*(b[1]-a[1])-z*(b[0]-a[0]))/c
   return t>=0&&t<=1&&u>=0&&u<=q.l
 }
 const lines=new Map()
 for(const q of barsOf(g)){bars++;if(q.kind!=='bollard'&&!(q.h<.3))spread(lines,min(q.x,q.x+q.dx*q.l),min(q.z,q.z+q.dz*q.l),max(q.x,q.x+q.dx*q.l),max(q.z,q.z+q.dz*q.l),SIZE,q)}
 for(const q of city.spots)if(!q.room)spread(lines,q.x-.6,q.z-.6,q.x+.6,q.z+.6,SIZE,{spot:q})
 for(const lap of city.plan.laps)for(let s=0;s<lap.length;s+=.2){
   const [x,z,,,high]=onLap(lap,s)
   for(const {spot:q} of lines.get(cellAt(x,z,SIZE))??[])if(q&&hypot(q.x-x,q.z-z)<.48&&abs(q.floor-high)<1)bad.add(`${key}: a round leads through somebody who does nothing but ${q.act} at ${q.x.toFixed(1)} ${q.z.toFixed(1)}`)
   if(!(high>.5))for(const o of near(x,z,.3)){
     const u=abs((x-o.x)*o.c-(z-o.z)*o.d)-o.w,v=abs((x-o.x)*o.d+(z-o.z)*o.c)-o.l
     if(hypot(max(0,u),max(0,v))<.19)bad.add(`${key}: a round leads through a ${o.name} at ${x.toFixed(1)} ${z.toFixed(1)}`)
   }
   if(!(high>.5))for(const o of wood.get(cellAt(x,z,SIZE))??[])if(hypot(x-o.x,z-o.z)<o.r+.19)bad.add(`${key}: a round leads through a tree at ${o.x.toFixed(1)} ${o.z.toFixed(1)}`)
 }
 for(const {xz} of city.plan.laps)for(let i=0,n=xz.length;i<n;i+=2){
   const a=[xz[i],xz[i+1]],b=[xz[(i+2)%n],xz[(i+3)%n]];round++
   for(const p of [a,b])for(const q of lines.get(cellAt(...p,SIZE))??[])if(!q.spot&&crosses(a,b,q))bad.add(`${key}: somebody walks through a ${q.kind} at ${a.map(v=>v.toFixed(1)).join(' ')}`)
 }
 assert.deepEqual([...bad],[])
 // 3. The long side of a row lies along the street that it stands at, unless the map says otherwise.
 for(const q of list)if(q.row&&q.copies>1&&!q.row.across&&q.row.face==='along'&&q.f.along==null&&q.f.to==null&&q.f.over==null){
   const at=g.roads.filter(r=>!r[3]).flatMap(([w,p])=>Array.from({length:p.length/2-1},(_,i)=>{
     const x=p[2*i],z=p[2*i+1],l=hypot(p[2*i+2]-x,p[2*i+3]-z)||1,dx=(p[2*i+2]-x)/l,dz=(p[2*i+3]-z)/l,t=min(l,max(0,(q.x-x)*dx+(q.z-z)*dz))
     return {d:hypot(x+dx*t-q.x,z+dz*t-q.z)-.56*w,dx,dz}
   })).filter(e=>e.d<18)
   if(!at.length)continue
   const least=min(...at.map(e=>e.d))
   assert(at.some(e=>e.d<least+1.5&&abs(cos(q.yaw)*e.dx-Math.sin(q.yaw)*e.dz)>.8),`${key}: a row of ${q.kind} lies across its street at ${q.x.toFixed(1)} ${q.z.toFixed(1)}`)
   rows++
 }
}
assert(metres>40000&&rows>30&&bars>900&&round>50000&&trunks>5000,`${metres} m, ${rows} rows, ${bars} walls, ${round} steps of a round, ${trunks} trees`)
// 4. A path leads through a wall, a road through a fence, and a bridge over both.
{
 const g={lat:48.87,lon:2.29,roads:[[6,[20,-9,20,9],0,0,{}]],paths:[['footway',2,[-20,-9,-20,9],{}],['footway',2,[0,-9,0,9],{bridge:1}]],edges:[['wall',1,[-30,0,-5,0,30,0]],['kerb',0,[-30,2,30,2]]]}
 const open=[...barsOf(g)].sort((a,b)=>a.x-b.x),holes=open.slice(1).map((q,i)=>[open[i].x+open[i].l,q.x]).filter(([a,b])=>b-a>.01)
 assert.equal(holes.length,2);assert(open.every(q=>q.kind==='wall'))
 for(const [[a,b],x,half] of [[holes[0],-20,1.3],[holes[1],20,3.66]])assert(abs(a-x+half)<.02&&abs(b-x-half)<.02,`the opening at ${x} is from ${a} to ${b}`)
 assert(abs(open[0].x+30)<.01&&abs(open.at(-1).x+open.at(-1).l-30)<.01)
}
console.log(`free ways: ${(metres/1000).toFixed(0)} km of lanes, cycle paths, rails and canals touch nothing, ${round} steps of a round lead past ${bars} walls and fences and ${trunks} trees, ${rows} rows lie along their street`)
