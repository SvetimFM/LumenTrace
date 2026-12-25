// Roofs of every shape over plain, concave and courtyard plans: they cover the
// footprint once, end at the height that was asked for, start at the eaves,
// face the sky and leave no gap. Volumes are compared with textbook formulas.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roofOver,pitched,cleaned} from '../dist/roofs.js'
import {complete,loops,signed} from '../dist/facts.js'
import {inside} from '../dist/mapdata.js'
import {rng} from '../dist/world.js'

const turn=(p,a,x=0,z=0)=>p.flatMap((_,i)=>i%2?[]:[x+p[i]*Math.cos(a)+p[i+1]*Math.sin(a),z+p[i+1]*Math.cos(a)-p[i]*Math.sin(a)])
const rect=(w,l)=>[0,0,w,0,w,l,0,l]
const area=f=>((f[1][0]-f[0][0])*(f[2][1]-f[0][1])-(f[2][0]-f[0][0])*(f[1][1]-f[0][1]))/2
const volume=r=>r.facets.reduce((a,f)=>a+area(f)*(f[0][2]+f[1][2]+f[2][2])/3,0)
const near=(a,b,r,m)=>assert(Math.abs(a-b)<=r,(m||'')+' '+a+' is not '+b)

// Points of a grid: how many facets lie over each, and how high they are.
function above(facets,x,z){
 const out=[]
 for(const [a,b,c] of facets){
   const D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]),u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(z-a[1]))/D,v=((b[0]-a[0])*(z-a[1])-(x-a[0])*(b[1]-a[1]))/D
   if(u>=0&&v>=0&&u+v<=1)out.push(a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]))
 }
 return out
}
function check(p,facts,name){
 const r=roofOver(p,facts),plan=Math.abs(signed(p)),rise=facts.roofHeight
 if(r.failed)return r
 const dome=r.turned.length>0
 near(r.facets.reduce((a,f)=>a+area(f),0),dome&&!r.facets.length?0:plan,.005*plan,name+' covers')
 assert(r.facets.every(f=>area(f)>0),name+' faces up')
 assert(r.facets.every(f=>2*area(f)/Math.max(...f.map((a,i)=>Math.hypot(a[0]-f[(i+1)%3][0],a[1]-f[(i+1)%3][1])))>9e-5),name+' has a facet as thin as a hair')
 near(r.top,facts.roof==='flat'?0:rise,.02*rise+.01,name+' top')
 assert(Math.min(...r.facets.flat().map(q=>q[2]),0)>=-1e-6,name+' starts at the eaves')
 // Watertight: a side of a facet is shared, or it lies over the outline. Over
 // the outline it is either at the eaves or closed by a wall.
 const rings=loops(p).map(q=>cleaned(q,.001)),edges=rings.flatMap(q=>q.map((a,i)=>[a,q[(i+1)%q.length]]))
 const border=(x,z)=>edges.some(([a,b])=>{const X=b[0]-a[0],Z=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*X+(z-a[1])*Z)/(X*X+Z*Z)));return Math.hypot(x-a[0]-t*X,z-a[1]-t*Z)<.09})
 if(!dome){
   const lines=new Map(),key=q=>q.map(v=>Math.round(v*200)).join()
   for(const f of [...r.facets,...r.gables])f.forEach((a,i)=>{const b=f[(i+1)%3],k=[key(a),key(b)].sort().join('|');lines.set(k,[(lines.get(k)?.[0]??0)+1,a,b])})
   for(const [n,a,b] of lines.values())if(n===1&&Math.hypot(a[0]-b[0],a[1]-b[1])>.05){
     // A split side is met by two shorter ones. Look just beside it instead.
     const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,y=(a[2]+b[2])/2
     if(border(x,z)){if(facts.roof!=='sawtooth')assert(y<.06||r.gables.length,name+' gap at the wall '+[x,z,y])}
     else if(facts.roof!=='sawtooth')assert([[2,1],[-1,2],[-2,-1],[1,-2]].some(([u,v])=>above(r.facets,x+u*.001,z+v*.001).some(h=>Math.abs(h-y)<.06)),name+' step in the roof '+[x,z,y])
   }
 }
 return r
}
// Textbook volumes.
for(const a of [0,.3,1.1,2.5]){
 const p=turn(rect(8,20),a,120,-75)
 for(const [roof,want] of [['gabled',.5*3*8*20],['hipped',3*8*(3*20-8)/6],['pyramidal',3*160/3],['skillion',.5*3*160],['round',Math.PI/4*3*160]]){
   const r=check(p,{roof,roofHeight:3},roof)
   near(volume(r),want,roof==='round'?.04*want:.002*want,roof+' volume')
   assert.equal(r.failed,null)
 }
 // The ridge follows the long side, or the direction that is mapped.
 for(const [direction,across,along] of [[undefined,undefined,1],[undefined,1,0],[90+a*180/Math.PI,undefined,1],[a*180/Math.PI,undefined,0]]){
   const top=roofOver(p,{roof:'gabled',roofHeight:3,direction,across}).facets.flat().filter(q=>q[2]>2.99)
   const [q,s]=[top[0],top.reduce((m,b)=>Math.hypot(b[0]-top[0][0],b[1]-top[0][1])>Math.hypot(m[0]-top[0][0],m[1]-top[0][1])?b:m)]
   near(Math.hypot(q[0]-s[0],q[1]-s[1]),along?20:8,.02,'ridge')
 }
 // A lean-to falls towards the direction that is mapped.
 for(const [a1,b,c] of roofOver(p,{roof:'skillion',roofHeight:2,direction:a*180/Math.PI}).facets){
   const [u,v,w]=[0,1,2].map(k=>b[k]-a1[k]),[U,V,W]=[0,1,2].map(k=>c[k]-a1[k])
   const nx=v*W-w*V,nz=w*U-u*W
   near(Math.sin(Math.atan2(nx,nz)-a),0,1e-6,'fall');near(Math.cos(Math.atan2(nx,nz)-a),1,1e-6,'fall')
 }
}
// Every shape on every plan.
const L=[0,0,20,0,20,8,8,8,8,24,0,24],T=[0,0,30,0,30,9,19,9,19,25,11,25,11,9,0,9],U=[0,0,30,0,30,22,21,22,21,9,9,9,9,22,0,22],S=[0,0,10,0,10,6,22,6,22,14,12,14,12,8,0,8]
const court=[0,0,30,0,30,30,0,30,0,0,9,9,9,21,21,21,21,9,9,9,0,0].slice(0,20)
const gear=(n,seed)=>{const r=rng(seed);return Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,d=i%2?9+3*r():12+9*r();return [d*Math.cos(a),d*Math.sin(a)]}).flat()}
const stairs=(n,seed)=>{const r=rng(seed),p=[0,0];let x=0,z=0;for(let i=0;i<n;i++){x+=1+4*r();p.push(x,z);z+=1+4*r();p.push(x,z)}p.push(0,z);return p}
const plans={rect:rect(9,14),square:rect(10,10),L,T,U,S,court,gear24:gear(24,3),gear60:gear(60,5),stairs:stairs(14,9),skew:[0,0,13,2,16,11,3,15],slab:rect(4,60)}
assert.equal(loops(court).length,2)
let failed=0,made=0
for(const [name,plan] of Object.entries(plans))for(const roof of pitched)for(const a of [0,.7]){
 const p=turn(plan,a,-210,133).map(v=>Math.round(v*100)/100),r=check(p,{roof,roofHeight:4},name+' '+roof+' '+a)
 made++;if(r.failed){failed++;console.log('flat instead of',roof,'on',name)}
}
assert.equal(failed,0)
// Random concave outlines with up to 60 corners.
for(let i=0;i<160;i++){
 const p=(i%2?gear(12+2*(i%25),i+50):turn(stairs(3+i%27,i+50),i)).map(v=>Math.round(v*10)/10)
 made++;if(check(p,{roof:i%3?'hipped':'gabled',roofHeight:5},'random '+i).failed)failed++
}
assert(failed<=2,failed+' random outlines without a roof')
// What crosses itself is no roof. It gets a deck and is counted.
for(const p of [[0,0,10,10,10,0,0,10,5,18],[0,0,20,0,20,10,-5,10,-5,5,5,5,5,-8,0,-8]]){
 const knot=roofOver(p,{roof:'hipped',roofHeight:3})
 assert.deepEqual([knot.shape,knot.failed,knot.top],['flat','hipped',0])
}
// All roofs of the six squares.
let total=0,lost=0
for(const city of ['tokyo','seattle','nyc','paris','london','venice']){
 const g=complete(JSON.parse(readFileSync('dist/locations/'+city+'.json')))
 for(const [h,p,b,,,f] of g.buildings)if(f){total++;if(check(p,f,city+' '+f.roof).failed)lost++}
}
assert(lost<=.004*total,lost+' of '+total)
console.log('roofs: %d made, %d over mapped buildings, %d of these flat for want of a shape',made,total,lost)
