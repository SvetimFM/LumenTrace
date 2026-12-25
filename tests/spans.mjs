// What runs above the ground hangs together. A map knows which ways meet and how
// many steps a stair has, not how high anything lies. Where decks, stairs and
// rails share a node they lie at one height, or somebody walks into a wall.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unpack} from '../dist/facts.js'
const {abs,min,max,hypot}=Math

// One step, in metres.
const STEP=.2
// Here raised ways lie above each other in the same place: two towers of
// winding stairs, and a park on a roof over the floor below it. Each end has to
// meet the next turn.
const stacked={seattle:[[-121,-136],[-399,66]],tokyo:[[146,269]]}

const measure=p=>{let l=0;for(let i=2;i<p.length;i+=2)l+=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);return l}
// How far beside a line a point lies, and how far along it.
function along(p,x,z){
 let off=Infinity,at=0,run=0
 for(let i=2;i<p.length;i+=2){
   const u=p[i]-p[i-2],v=p[i+1]-p[i-1],l=hypot(u,v),t=min(1,max(0,((x-p[i-2])*u+(z-p[i-1])*v)/(l*l||1))),d=hypot(p[i-2]+u*t-x,p[i-1]+v*t-z)
   if(d<off){off=d;at=run+t*l}
   run+=l
 }
 return [off,at]
}
// The height along a way, as dist/pavement.js draws it.
function profile(f,l){
 const [a,b]=f.up??[0,0],top=max(f.top??0,a,b),ramp=max(1,(top-max(a,b))/.14)
 return d=>a+(b-a)*d/l+(top-max(a,b))*min(1,min(d,l-d)/min(ramp,l/2))
}
// Everything with a height, and the bridges that have none.
function raised(g){
 const up=f=>f?.top>0||f?.bridge
 const rows=[...g.decks,...g.paths.filter(q=>up(q[3])),...g.roads.filter(q=>q[3]).map(q=>['road',q[0],q[1],{}]),...g.rails.filter(q=>up(q[2])).map(([,p,f])=>['rail',0,p,f])].map(([kind,,p,f])=>({kind,p,f}))
 for(const r of rows){
   r.l=measure(r.p);r.y=profile(r.f,r.l);r.box=[0,1].map(k=>[min,max].map(m=>m(...r.p.filter((_,i)=>i%2===k))))
   r.ends=[[r.p[0],r.p[1],0],[r.p.at(-2),r.p.at(-1),r.l]]
 }
 return rows
}
// Every height of a way at a node of it: a stair that winds has two.
function levels(r,x,z){
 if(x<r.box[0][0]-.4||x>r.box[0][1]+.4||z<r.box[1][0]-.4||z>r.box[1][1]+.4)return []
 const ends=r.ends.filter(([X,Z])=>hypot(X-x,Z-z)<.15).map(e=>r.y(e[2]))
 if(ends.length)return ends
 // The line of a stair is simpler than those of the others, so a node may lie farther beside it.
 const [off,at]=along(r.p,x,z)
 return off<(r.kind==='steps'?.31:.15)?[r.y(at)]:[]
}
function meets([a,b,c,d],[e,f,g,h]){
 const D=(c-a)*(h-f)-(d-b)*(g-e),t=((e-a)*(h-f)-(f-b)*(g-e))/D,u=((e-a)*(d-b)-(f-b)*(c-a))/D
 return t>0&&t<1&&u>0&&u<1?t:undefined
}
const sides=p=>Array.from({length:p.length/2-1},(_,i)=>p.slice(2*i,2*i+4))

let ways=0,joints=0,stairs=0,idle=0
const at={}
const wrong=[]
for(const key of ['london','nyc','paris','seattle','tokyo','venice']){
 const g=unpack(JSON.parse(readFileSync('dist/locations/'+key+'.json'))),rows=raised(g)
 const below=[...g.roads.filter(q=>q[4]?.kind!=='service').map(q=>[q[4]?.name??'a street',q[1]]),...g.rails.filter(q=>!(q[2]?.top>0)).map(q=>['a railway',q[1]])].flatMap(([name,p])=>sides(p).map(s=>[name,s]))
 ways+=rows.length
 for(const r of rows){
   const fail=(x,z,text)=>wrong.push(`${key} ${x.toFixed(0)} ${z.toFixed(0)}: ${r.kind} ${text}`),[a,b]=[r.y(0),r.y(r.l)]
   let run=0
   for(let i=0;i<r.p.length;i+=2){
     const x=r.p[i],z=r.p[i+1],end=!i||i===r.p.length-2
     if(i)run+=hypot(x-r.p[i-2],z-r.p[i-1])
     // A way ends on any part of another. Between its ends two of them share a corner.
     const y=r.y(run),met=rows.filter(o=>o!==r&&(o.kind==='rail')===(r.kind==='rail')&&(end||o.p.some((v,k)=>k%2===0&&v===x&&o.p[k+1]===z))).map(o=>levels(o,x,z)).filter(v=>v.length)
     if(!met.length)continue
     joints+=met.length
     const jump=met.map(v=>min(...v.map(h=>abs(h-y)))),over=stacked[key]?.some(([X,Z])=>hypot(x-X,z-Z)<5)
     if(over?end&&y>STEP&&min(...jump)>STEP:max(...jump)>STEP+.01)fail(x,z,`at ${y.toFixed(1)} m meets ${met.map(v=>v.map(h=>h.toFixed(1)).join(' and ')).join(', ')}`)
   }
   if(r.kind==='path'&&abs(a-b)>.35*r.l)fail(r.p[0],r.p[1],`climbs ${abs(a-b).toFixed(1)} m in ${r.l.toFixed(1)}`)
   if(r.f.mapped&&r.f.count>2&&abs(a-b)>.27*r.f.count)fail(r.p[0],r.p[1],`climb ${abs(a-b).toFixed(1)} m in ${r.f.count}`)
   run=0
   if(r.kind!=='steps'&&r.f.top>0)for(const s of sides(r.p)){
     const l=hypot(s[2]-s[0],s[3]-s[1])
     for(const [name,o] of below){
       const t=meets(s,o)
       if(t!==undefined&&r.y(run+t*l)<3.3)fail(s[0],s[1],`runs ${r.y(run+t*l).toFixed(1)} m over ${name}`)
     }
     run+=l
   }
 }
 // A stair on a bridge climbs. A few of them lead to a water gate, or up all the way across.
 for(const [kind,,,f] of g.paths)if(kind==='steps'&&f?.bridge){stairs++;if(!(f.top>0))idle++}
 at[key]=(...q)=>q.map(([x,z])=>[...new Set(rows.flatMap(r=>levels(r,x,z)))].join(' and '))
}
assert.equal(wrong.length,0,wrong.length+' times:\n'+wrong.slice(0,40).join('\n'))
assert(ways>600&&joints>1000&&stairs>200,`${ways} raised ways, ${joints} joints, ${stairs} stairs on bridges`)
assert(idle<.05*stairs,`${idle} of ${stairs} stairs on bridges lie flat`)
// From the ground on both sides to a landing, from there to a crest that is mapped at 6 m.
assert.deepEqual(at.venice([32.8,1.4],[36.1,11.5],[39.3,21.7]),['6','6','6'],'the crest of the Rialto')
assert.deepEqual(at.venice([61.5,3.4],[55.1,-4.5],[49,-11.9],[23.1,35.1],[16.9,27.5],[10.6,19.9]),['1.2','1.2','1.2','1.5','1.5','1.5'],'the landings of the Rialto')
// A park on the roof of a mall in Shibuya, and the two floors on the way up.
assert.deepEqual(at.tokyo([127.2,284.3],[147.9,277.4],[121,267.2]),['5.4','10.8','16.3'],'the floors below Miyashita Park')
console.log(`spans: ${ways} raised ways meet at one height in ${joints} places, ${idle} of ${stairs} stairs on bridges lie flat`)
