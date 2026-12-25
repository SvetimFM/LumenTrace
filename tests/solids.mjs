// Sloped facets (21), turned solids (22), limbs (24) and hulls (25) against their
// definition. The reference walks along the ray and asks of every point whether
// it is inside. It knows no equation of the surface.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,rng} from '../dist/world.js'
import {pointRay} from '../dist/stage.js'
import {tree} from '../dist/streets.js'
import {barriers,move} from '../dist/walk.js'
import {extents} from '../dist/solids.js'
import {hulls,hullId,hullTable,hullRow} from '../dist/hull.js'
import {solid,facet,yard,yardFrame} from './finish-fixture.mjs'

const atlas=read('dist/type.bin'),cams=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
const random=rng(9137)
const between=(a,b)=>a+(b-a)*random()
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((v,i)=>v-b[i]),along=(p,d,t)=>p.map((v,i)=>v+t*d[i])
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(v=>v/Math.hypot(...a))
// The frame of a solid: yaw first, then its tilt. Half extents are one radius,
// half the length and the other radius, whichever way the solid lies.
function inFrame(q,v){
 const [c,s,b,a]=[q[7],q[8],q[14],q[15]],x=c*v[0]-s*v[2],z=s*v[0]+c*v[2],r=[x,a*v[1]+b*z,a*z-b*v[1]]
 return [r,[r[1],r[0],r[2]],[r[0],r[2],r[1]]][q[11]&3]
}
function inside(q,p){
 const v=inFrame(q,sub(p,q)),y=v[1]/q[5]
 const taper=(q[11]>>2&63)/63,hole=(q[11]>>8&63)/63,R=1-taper*(y+1)/2,r=Math.hypot(v[0]/q[4],v[2]/q[6])
 return Math.abs(y)<=1&&r<=R&&r>=hole*R
}
// First place where a ray from outside enters, to a millionth of the step.
function enter(q,p,d,steps=6000){
 const reach=Math.hypot(q[4],q[5],q[6]),mid=dot(sub(q,p),d)
 let t=Math.max(0,mid-reach),dt=(mid+reach-t)/steps
 if(inside(q,along(p,d,t)))return null
 for(let i=0;i<steps;i++,t+=dt)if(inside(q,along(p,d,t+dt))){
   let a=t,b=t+dt
   for(let j=0;j<24;j++){const m=(a+b)/2;if(inside(q,along(p,d,m)))b=m;else a=m}
   return b
 }
 return null
}
// The plane through the entries of three neighbouring rays, turned to the eye.
function facing(q,p,d,e){
 const a=unit(cross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0])),b=cross(d,a)
 const [A,B,C]=[[0,0],[1,0],[0,1]].map(([x,y])=>{const o=p.map((v,i)=>v+e*(x*a[i]+y*b[i])),t=enter(q,o,d);return t===null?null:along(o,d,t)})
 if(!A||!B||!C)return null
 const n=unit(cross(sub(B,A),sub(C,A)));return dot(n,d)>0?n.map(v=>-v):n
}
function look(items,target,from,lens=60){
 const [x,y,z]=sub(target,from),s=yard({target:from,yaw:Math.atan2(x,z),pitch:-Math.atan2(y,Math.hypot(x,z)),lens,distance:0}),f=yardFrame(s,items)
 for(const cam of cams){cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)}
 return (x,y)=>{
   const [hit,same]=cams.map(cam=>[...cam.pick(x,y,300,300,true)])
   assert.deepEqual(hit,same,'both builds of the kernel, bit by bit')
   return {hit,d:unit(pointRay(s,300,300,x,y)),t:hit[0]===-2?Infinity:Math.hypot(...sub(hit.slice(2,5),from))}
 }
}

let rays=0,solids=0,met=0,worst=0,bent=0,rims=0,planes=0
const kinds=new Set()
for(let i=0;i<260;i++){
 const axis=Math.floor(i/12)%3,taper=[0,0,63,Math.floor(64*random())][i%4],hole=[0,0,Math.floor(1+60*random())][(i>>2)%3]
 const r=10**between(-2,.5),size=[r,r*10**between(-1,1.6),i%5?r:r*between(.4,2.5)],far=Math.max(...size)*10**between(.6,2)
 const q=solid(0,0,0,22,...size,{yaw:between(-3,3),tilt:i%7?between(-1.6,1.6):0,id:27,code:axis+4*taper+256*hole})
 const a=between(-3,3),b=between(-1.2,1.2),from=[far*Math.sin(a)*Math.cos(b),40+far*Math.sin(b),far*Math.cos(a)*Math.cos(b)]
 // A height at which no ground is near. A coordinate there is rounded to 4 um.
 q[1]=40
 const ray=look([q],[0,40,0],from,Math.min(1200,16*far/Math.max(...size)))
 let hits=0
 for(let j=0;j<60;j++){
   const {hit,d,t}=ray(between(0,300),between(0,300)),want=enter(q,from,d),got=hit[5]===22?t:null
   rays++
   if(want===null&&got===null)continue
   const p=along(from,d,got??want),slack=2e-4*Math.max(...size)+2e-6*far+1e-5
   if(want===null||got===null){
     // A ray that only just touches an edge may go either way.
     const near=[-1,1].flatMap(s=>[0,1,2].map(c=>along(p,[+(c===0),+(c===1),+(c===2)],s*8*slack)))
     assert(near.some(v=>inside(q,v))&&near.some(v=>!inside(q,v)),`solid ${i}: ${got===null?'missed':'invented'} at ${j}`);rims++
     continue
   }
   hits++;met++
   const e=Math.abs(got-want)*Math.min(1,Math.abs(dot(hit.slice(6,9),d))*4)
   assert(e<slack,`solid ${i}: ${got} is not ${want}, size ${size}`);worst=Math.max(worst,e/slack)
   if(j<8){
     const n=hit.slice(6,9),e=.0005*Math.min(...size),m=facing(q,from,d,e),k=facing(q,from,d,-e)
     assert(Math.abs(Math.hypot(...n)-1)<1e-4&&dot(n,d)<1e-3,'a normal looks at the eye')
     // Next to an edge the neighbours lie on two sides.
     if(m&&k&&dot(m,k)>.9999){const off=Math.acos(Math.min(1,dot(n,m)))*180/Math.PI;assert(off<1.5,`solid ${i}: normal ${n} is not ${m}`);bent=Math.max(bent,off);planes++}
   }
 }
 if(hits)kinds.add(axis+','+!!taper+','+!!hole)
 solids++
}
assert.equal(kinds.size,12,'every axis with and without a taper and a hole')
assert(met>.3*rays&&planes>600,'too few rays meet a solid: '+met+' '+planes)

// How far a point is outside, below 0 within, in the lengths of the solid. A limb
// is all that the balls on its way hold, a hull what all of its cuts leave over.
// Both are convex, so the way of a ray through them has one deepest place.
const least=(f,a,b,n=70)=>{for(let i=0;i<n;i++){const m=a+(b-a)/3,k=b-(b-a)/3;if(f(m)<f(k))b=k;else a=m}return (a+b)/2}
function balls(q){
 const taper=(q[11]>>2&63)/63,bulge=(q[11]>>8&63)/63,across=Math.min(Math.sqrt(q[4]*q[6]),.995*q[5]),high=q[5]/across
 const belly=Math.min(2*bulge,(1-taper)*(high-1)),size=t=>Math.sqrt(Math.max(0,(1-taper*(t+1)/2)**2+belly*(1-t*t)))
 const wide=size(least(t=>-size(t),-1,1)),half=high*wide,from=1-half,to=half-(1-taper)
 return {r:size,y:t=>from+(to-from)*(t+1)/2,half,scale:[wide/q[4],wide/across,wide/q[6]]}
}
const shapeOf={
 24(q){
   const b=balls(q)
   return p=>{const [x,y,z]=inFrame(q,sub(p,q)).map((v,i)=>v*b.scale[i]),f=t=>Math.hypot(x,y-b.y(t),z)-b.r(t);return f(least(f,-1,1,42))}
 },
 25(q){
   const cuts=hulls.find(h=>h.id===q[11]).cuts,[c,s,b,a]=[q[7],q[8],q[14],q[15]]
   return p=>{
     const v=sub(p,q),X=c*v[0]-s*v[2],Z=s*v[0]+c*v[2],x=Math.abs(X/q[4]),y=(a*v[1]+b*Z)/q[5],z=(a*Z-b*v[1])/q[6]
     return Math.max(x-1,Math.abs(y)-1,Math.abs(z)-1,...cuts.map(([i,j,k,l])=>i*x+j*y+k*z-l))
   }
 }
}
function meets(gap,q,p,d){
 const reach=Math.hypot(q[4],q[5],q[6]),mid=dot(sub(q,p),d),f=t=>gap(along(p,d,t))
 let a=Math.max(0,mid-1.01*reach),b=least(f,a,mid+1.01*reach)
 if(f(b)>0||f(a)<=0)return null
 for(let i=0;i<50;i++){const m=(a+b)/2;if(f(m)<=0)b=m;else a=m}
 return b
}
const others={}
for(const type of [24,25])for(let i=0;i<240;i++){
 const axis=i%3,taper=[0,63,Math.floor(64*random()),Math.floor(50*random())][i%4],bulge=[0,Math.floor(64*random())][(i>>2)%2]
 const r=10**between(-2,.5),size=type===24?[r,r*10**between(-1,1.3),i%5?r:r*between(.4,2.5)]:[r,r*between(.2,3),r*between(.3,4)]
 const row=hulls[i%hulls.length],code=type===24?axis+4*taper+256*bulge:row.id,far=Math.max(...size)*10**between(.6,2)
 const q=solid(0,0,0,type,...size,{yaw:between(-3,3),tilt:i%7?between(-1.6,1.6):0,id:27,code}),name=(type===24?'limb ':'hull '+row.name+' ')+i
 const a=between(-3,3),b=between(-1.2,1.2),from=[far*Math.sin(a)*Math.cos(b),40+far*Math.sin(b),far*Math.cos(a)*Math.cos(b)]
 q[1]=40
 if(type===24){
   // Nothing may stick out of the box, and the box is no larger than the limb.
   const {r,y,half}=balls(q),top=t=>y(t)+r(t),low=t=>y(t)-r(t),T=Array.from({length:401},(_,i)=>i/200-1)
   assert(Math.abs(Math.max(...T.map(top))-half)<1e-3*half&&Math.abs(Math.min(...T.map(low))+half)<1e-3*half,name+' leaves its box')
 }
 const gap=shapeOf[type](q),ray=look([q],[0,40,0],from,Math.min(1200,16*far/Math.max(...size))),seen=others[type]??={rays:0,met:0,worst:0,bent:0,rims:0,planes:0}
 for(let j=0;j<60;j++){
   const {hit,d,t}=ray(between(0,300),between(0,300)),want=meets(gap,q,from,d),got=hit[5]===type?t:null
   seen.rays++
   if(want===null&&got===null)continue
   const p=along(from,d,got??want),slack=2e-4*Math.max(...size)+2e-6*far+1e-5
   if(want===null||got===null){
     const near=[-1,1].flatMap(s=>[0,1,2].map(c=>gap(along(p,[+(c===0),+(c===1),+(c===2)],s*8*slack))))
     assert(near.some(v=>v<=0)&&near.some(v=>v>0),`${name}: ${got===null?'missed':'invented'} at ${j}`);seen.rims++
     continue
   }
   seen.met++
   const n=hit.slice(6,9),e=Math.abs(got-want)*Math.min(1,Math.abs(dot(n,d))*4)
   assert(e<slack,`${name}: ${got} is not ${want}, size ${size}`);seen.worst=Math.max(seen.worst,e/slack)
   if(j<12){
     // Three neighbours each way. Next to an edge they lie on two sides.
     const u=unit(cross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0])),v=cross(d,u),side=e=>{
       const [A,B,C]=[[0,0],[e,0],[0,e]].map(([x,y])=>{const o=from.map((w,i)=>w+x*u[i]+y*v[i]),t=meets(gap,q,o,d);return t===null?null:along(o,d,t)})
       if(!A||!B||!C)return null
       const n=unit(cross(sub(B,A),sub(C,A)));return dot(n,d)>0?n.map(v=>-v):n
     },m=side(.0005*Math.min(...size)),k=side(-.0005*Math.min(...size))
     assert(Math.abs(Math.hypot(...n)-1)<1e-4&&dot(n,d)<1e-3,'a normal looks at the eye')
     if(m&&k&&dot(m,k)>.9999){const off=Math.acos(Math.min(1,dot(n,m)))*180/Math.PI;assert(off<1.5,`${name}: normal ${n} is not ${m}`);seen.bent=Math.max(seen.bent,off);seen.planes++}
   }
 }
}
for(const type of [24,25]){const {rays,met,planes}=others[type];assert(met>.3*rays&&planes>600,'too few rays meet type '+type+': '+met+' '+planes)}
// The rows of the hulls are numbered for good, and the table for the graphics
// card says the same in two halves of a word each.
assert.deepEqual(hulls.slice(0,12).map(h=>h.id+' '+h.name),['0 block','1 pillow','2 wedge','3 octagon','4 hexagon','5 tub','6 plinth','7 pyramid','8 seat','9 backrest','10 armrest','11 boat'])
for(const {id,edge,cuts,open} of hulls){
 const row=hullTable().subarray(id*hullRow,(id+1)*hullRow),half=new Int16Array(row.buffer,row.byteOffset+8,4*cuts.length)
 assert.deepEqual([row[0]&15,row[0]>>>4&15,row[0]>>>8],[cuts.length,open,Math.round(1000*edge)])
 assert.deepEqual([...half].map(v=>v/32767),cuts.flat())
}

// Two pieces that go on in one another look like one: the light on them has no step
// where they meet. Two pillows have one, whose edges look round.
{
 const step=(name,n=2)=>{
   const pieces=[-1,1].slice(0,n).map(s=>solid(0,n>1?1+.2*s:1,0,25,.3,.4/n,.2,{id:27,yaw:.5,code:hullId(name)})),s=yard({target:[0,1,-2.2],lens:50,distance:0}),f=yardFrame(s,pieces),[cam]=cams
   cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)
   const film=cam.batch(64,64,0,64,0,256),row=y=>{let n=0;for(let x=26;x<38;x++)n+=film[3*(64*y+x)+1];return n},rows=Array.from({length:12},(_,i)=>row(26+i))
   return (Math.max(...rows)-Math.min(...rows))/Math.max(...rows)
 }
 const whole=step('hem-100-100',1),one=step('hem-100-100'),two=step('pillow')
 assert(one<whole+.03&&two>one+.2,'pieces with open ends do not look like one: '+one+' against '+two)
}

// A plumb line along a post, a leg or a table: the place where it passes their axis
// is as good as nowhere, and the end that it meets still lies where it is.
let plumb=0
for(let i=0;i<120;i++){
 const type=i%2?24:22,axis=[0,1,2][(i>>1)%3],r=10**between(-2,-.4),size=[r,r*10**between(-.6,1.3),r*between(.6,1.6)]
 const q=solid(0,1.2,0,type,...size,{yaw:between(-3,3),id:27,code:axis+4*Math.floor(40*random())+(type===24?256*Math.floor(40*random()):0)}),up=i%3===0
 const o=[between(-.6,.6)*Math.min(...size),up?-6:8,between(-.6,.6)*Math.min(...size)],{hit,d}=look([q],along(o,[0,up?1:-1,0],6),o,60)(150,150)
 const want=type===24?meets(shapeOf[24](q),q,o,d):enter(q,o,d)
 if(want===null){assert(hit[5]!==type);continue}
 assert(hit[5]===type&&Math.abs(hit[1]-want)<2e-4*Math.max(...size)+4e-5,`${type===24?'limb':'post'} ${i} is met after ${hit[1]} m, not ${want}`);plumb++
}
assert(plumb>90)

// A long cable keeps its width far from its middle, seen from far away.
{
 const q=solid(0,40,0,22,.006,45,.006,{id:41,code:1}),ray=look([q],[44,40,0],[44,40,-160],900)
 let wide=0
 for(let y=0;y<300;y+=.05)wide+=ray(150,y).hit[5]===22
 const one=Math.abs(pointRay(yard({lens:900}),300,300,150,150)[1]-pointRay(yard({lens:900}),300,300,150,151)[1])*160
 assert(Math.abs(wide*.05*one-.012)<.0012,'a cable of 12 mm is '+1e3*wide*.05*one+' mm wide')
}

// A facet: any three corners, both sides, one flat normal.
let facets=0
for(let i=0;i<150;i++){
 const [A,B,C]=[0,1,2].map(()=>[between(-6,6),40+between(-6,6),between(-6,6)])
 // The words of the normals hold rubbish, because a flat facet has none.
 const q=[...A,21,...B,random(),C[0],0,243,0,C[1],C[2],random(),random()]
 const middle=[0,1,2].map(j=>(A[j]+B[j]+C[j])/3),from=[between(-30,30),40+between(-30,30),between(-30,30)]
 const n=unit(cross(sub(B,A),sub(C,A))),ray=look([q],middle,from,70)
 for(let j=0;j<40;j++){
   const {hit,d,t}=ray(between(0,300),between(0,300)),want=dot(sub(A,from),n)/dot(d,n),p=along(from,d,want)
   const share=[[A,B],[B,C],[C,A]].map(([a,b])=>dot(cross(sub(b,a),sub(p,a)),n)/Math.hypot(...sub(b,a)))
   if(Math.min(...share.map(Math.abs))<1e-3||Math.abs(dot(d,n))<.02)continue
   const real=want>0&&share.every(v=>v>0)
   assert.equal(hit[5]===21,real,'facet '+i);if(!real)continue
   assert(Math.abs(t-want)<2e-3&&dot(hit.slice(6,9),n)*-Math.sign(dot(d,n))>.99999,'facet '+i+' lies elsewhere');facets++
 }
}
assert(facets>800)
// A wall that touches the underside of a roof is dark up to the roof. The sun
// stands before the wall, the roof reaches a hand's breadth over it.
{
 const s=yard({target:[0,42,0],yaw:0,pitch:-.2,distance:1,lens:900,focus:1,az:Math.PI,alt:.7}),W=8,H=240
 const items=[solid(0,41,.5,7,2,1,.5,{id:9}),facet([-3,42.0125,.5],[3,42.0125,.5],[-3,41.9875,-.5],{id:47}),facet([3,42.0125,.5],[3,41.9875,-.5],[-3,41.9875,-.5],{id:47})]
 const {params,geometry,dynamic}=yardFrame(s,items)
 cams[0].upload(geometry,dynamic,atlas);cams[0].set(params)
 const film=cams[0].batch(W,H,0,H,0,16),rows=Array.from({length:H},(_,y)=>Array.from({length:3*W},(_,i)=>film[3*W*y+i]).reduce((a,b)=>a+b)/48/W)
 const at=y=>cams[0].pick(W/2,y+.5,W,H,true),low=rows.findIndex((_,y)=>at(y)[5]===7&&at(y)[3]<42-2e-4)
 const shade=[...rows].slice(150,230).sort((a,b)=>a-b)[40],most=Math.max(...rows.slice(low))
 assert(low>110&&low<130&&shade>.01&&most<1.4*shade,'the sun shines between a wall and its roof: '+most+' above a shade of '+shade)
}
// Maps, links and both kernels know a solid by its number. A new shape follows
// at the end. Boxes fill their corners, round solids leave them open, and a
// triangle covers half of what is around it.
const shapes=['ground box','wall','flat triangle','street','water triangle','lawn triangle','sign','box','lamp','ellipsoid','car body','car windows','wheel','car light','person',
 'umbrella','crossing','white box','round prop','square prop','terrain triangle','facet triangle','turned solid','','round limb','hull of a box']
for(const [type,name] of shapes.entries()){
 // The memory of a moving frame calls rough metal by this number.
 if(type===23)continue
 const flat=name.endsWith('triangle'),round=/ellipsoid|wheel|person|umbrella|\bround|turned/.test(name)
 const q=!flat?[0,40,0,type,.6,.5,.7,1,0,.4,0,0,0,0,0,1]:type<20?[-2,40,-2,type,2,-2,0,0,3,.4,0,0,0,0,0,0]:[-2,40,-2,type,2,40,-2,0,0,.4,0,0,40,3,0,0]
 const seen=(x,z)=>look([q],[x,40,z],[x,46,z-.01])(150,150).hit[5]
 assert.equal(seen(0,0),type,name+' has another number')
 if(!name.startsWith('car'))assert.equal(seen(flat?-1.8:.54,flat?2.7:.63)===type,!flat&&!round,name+' has another shape')
}
// A pick tells the substance of all solids that have one.
for(const [type,x] of [[7,0],[9,3],[22,6],[2,9],[21,12],[24,15],[25,18]]){
 const q=type===2?[x-1,40,1,2,x+1,1,x,1,-2,0,231,0,0,0,0,1]:type===21?[x-1,40,1,21,x+1,40,1,0,x,0,231,0,40.4,-2,0,0]:solid(x,40,0,type,.5,.5,.5,{id:31})
 const {hit}=look([q],[x,40,0],[x,46,-1])(150,150)
 assert.deepEqual([hit[5],hit[9]],[type,231],'type '+type)
}
// Nobody walks through a post, a pipe that lies across or a bench of oak, and
// everybody walks past them where they end.
assert.deepEqual([0,1,2].map(axis=>extents([0,0,0,22,1,2,3,1,0,0,0,axis+4*9])),[[1,2,3],[2,1,3],[1,3,2]])
for(const [q,w,l] of [[solid(0,1,0,22,.1,1,.1),.1,.1],[solid(0,.5,0,22,.3,2,.3,{code:1}),2,.3],[solid(0,.5,0,22,.3,2,.3,{code:2,yaw:Math.PI/2}),2,.3],
 [solid(0,.5,0,7,.8,.4,.3,{id:70}),.8,.3],[solid(0,1,0,24,.1,1,.1),.1,.1],[solid(0,.5,0,24,.3,2,.3,{code:1}),2,.3],
 [solid(0,.5,0,25,.8,.4,.3,{id:85,code:hullId('seat')}),.8,.3]]){
 const grid=barriers(tree([q],0,true)),name=JSON.stringify(q.slice(3,12))
 for(const x of [0,w-.05,w+.5]){
   const pos=[x,1.65,-4]
   for(let i=0;i<160;i++){
     move(grid,pos,0,.05)
     const gap=w===l?Math.hypot(pos[0],pos[2])-w:Math.hypot(Math.max(0,Math.abs(pos[0])-w),Math.max(0,Math.abs(pos[2])-l))
     assert(gap>.33,'somebody walks through '+name)
   }
   if(x>w)assert(pos[2]>3.9&&pos[0]===x,name+' is too wide')
 }
}
assert.equal(barriers(tree([solid(0,.05,0,22,.04,2,.04,{code:1})],0,true)).size,0,'one steps over a pipe on the ground')
for(const [type,s] of Object.entries(others))console.log(`${type==='24'?'Limbs':'Hulls'}: ${s.rays} rays, ${s.met} hits, entry within ${s.worst.toFixed(2)} of the tolerance, ${s.rims} touch an edge, ${s.planes} normals within ${s.bent.toFixed(2)} degrees`)
console.log(`Solids passed. ${solids} turned solids with ${rays} rays, ${met} hits, entry within ${worst.toFixed(2)} of the tolerance, ${rims} touch an edge, ${planes} normals within ${bent.toFixed(2)} degrees, ${facets} hits on facets`)
