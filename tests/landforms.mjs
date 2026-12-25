// Compare the actual triangle silhouettes with a much denser, independent
// ray sweep of the continuous height function. The camera is at the map
// origin. Units are rise/run, so this test is independent of display size,
// lighting, exposure, cloud cover and the tone curve.
import assert from 'node:assert/strict'
import {invented,mountains,landscapeHeight} from '../dist/relief.js'
import {outcrops} from '../dist/scree.js'

function skyline(mesh,a){
 const s=Math.sin(a),c=Math.cos(a)
 let top=0
 // Along a triangle, rise/run is monotone or constant. Check every edge
 // crossing the vertical plane, rejecting crossings behind the camera.
 function edge(x,y,z,X,Y,Z){
   const d=x*c-z*s,e=X*c-Z*s
   if(d*e>0||d===e)return
   const t=d/(d-e),r=(x+t*(X-x))*s+(z+t*(Z-z))*c
   if(r>0)top=Math.max(top,(y+t*(Y-y))/r)
 }
 for(const v of mesh){
   edge(v[0],v[1],v[2],v[4],v[5],v[6])
   edge(v[0],v[1],v[2],v[8],v[12],v[13])
   edge(v[4],v[5],v[6],v[8],v[12],v[13])
 }
 return top
}
for(const [kind,seed,yaw] of [['alpine',8322,.24],['canyon',7396,.36]]){
 const land=invented(kind,seed)
 const angles=Array.from({length:100},(_,i)=>yaw+(i-49.5)/82)
 const reference=angles.map(a=>{
   const s=Math.sin(a),c=Math.cos(a)
   let top=0
   // Beyond the blend from the flat walkable patch into the landscape.
   for(let i=0;i<240;i++){
     const r=490*1.014**i
     const y=landscapeHeight(kind,seed,r*s,r*c)-r*r/12742000-.16
     top=Math.max(top,y/r)
   }
   return top
 })
 function error(level,pixels,limit){
   const mesh=mountains(land,level,{pixels,x:0,z:0,altitude:0,sector:level?1:null},limit)
   assert(mesh.length<=limit)
   let sum=0
   for(let i=0;i<angles.length;i++)sum+=(skyline(mesh,angles[i])-reference[i])**2
   return Math.sqrt(sum/angles.length)
 }
 const low=error(0,512,10300),high=error(1,1024,18600)
 assert(high<.015&&high<.8*low,'Detailed mesh should resolve the visible divides')
 assert(Math.max(...reference)-Math.min(...reference)>.12,'Expected distinct shoulders and valleys')
 console.log(kind,'horizon RMSE',low,high)
}

// A focal-length change can reveal the second layer at the foot of a
// larger slab. The crown stays fixed. A floating-origin move must preserve
// both the positions and orientations of the nearby rocks.
function rocks(field,ox,pixels,limit=1500){
 const items=[],g={field,ox,oz:0,water:[]},view={x:96-ox,z:0,pixels}
 const box=(a,x,y,z,t,w,h,l,angle,tint,theme,m)=>a.push([x,y,z,t,w,h,l,Math.cos(angle),Math.sin(angle),tint,theme,m,0,0,0,1])
 const count=outcrops(items,box,g,{seed:7396},view,limit)
 assert.equal(items.length,count)
 assert(count<=limit)
 for(const v of items){
   assert(v.every(Number.isFinite))
   if(v[3]===20){
     assert((v[6]-v[2])*(v[8]-v[0])>(v[4]-v[0])*(v[13]-v[2]),'Inverted slab face')
     v[4]+=ox;v[8]+=ox
   }else{
     assert.equal(v[10],82)
     assert(Math.abs(Math.hypot(v[14],v[15])-1)<1e-6)
   }
   v[0]+=ox
 }
 return items
}
for(const field of ['canyon','alpine']){
 const local=rocks(field,0,1024),shifted=rocks(field,192,1024)
 const near=items=>items.filter(v=>Math.hypot(v[0]-96,v[2])<32)
 const a=near(local),b=near(shifted)
 assert(a.length>20)
 assert.equal(a.length,b.length)
 for(let i=0;i<a.length;i++)for(let j=0;j<16;j++)assert(Math.abs(a[i][j]-b[i][j])<1e-7,'Shifted rock')
}
// Whoever paves a square clears it first: no stone reaches into it.
{
 const box=(a,x,y,z,t,w,h,l)=>a.push([x,y,z,t,w,h,l]),strewn=areas=>{const A=[];outcrops(A,box,{field:'canyon',ox:0,oz:0,water:[],areas},{seed:7396},{x:0,z:0,pixels:1024},1500);return A}
 const corner=(q,x,z)=>q[3]===20?[[q[0],q[2]],[q[4],q[6]],[q[8],q[13]]].some(p=>Math.abs(p[0]-x)<30&&Math.abs(p[1]-z)<30):Math.abs(q[0]-x)<30&&Math.abs(q[2]-z)<30
 const square=[['pedestrian',[-30,-30,30,-30,30,30,-30,30]]],inIt=strewn(undefined).filter(q=>corner(q,0,0)).length
 assert(inIt>40);assert.equal(strewn(square).filter(q=>corner(q,0,0)).length,0,'stones lie on a paved square');assert(strewn(square).length>100)
}
function crowns(pixels){
 const fans=new Map()
 for(const v of rocks('canyon',0,pixels))if(v[3]===20){
   const key=v.slice(0,3).join()
   if(!fans.has(key))fans.set(key,[])
   fans.get(key).push([...v.slice(4,7),v[8],v[12],v[13]])
 }
 // Each crown emits seven facets sharing the highest vertex. Additional
 // ledge facets meet at pairs of vertices, away from the central fan.
 return [...fans.values()].filter(q=>q.length===7).slice(0,7)
}
const mobile=crowns(512)
assert.equal(mobile.length,7)
assert.deepEqual(crowns(4096),mobile)
for(const limit of [0,1,20,21,22,48,49,50,138,900,1500]){
 const faces=rocks('canyon',0,4096,limit).filter(t=>t[3]===20)
 // Interior edges always have two incident faces. Every boundary edge
 // belongs to the buried ring, even if only one primitive slot is left.
 const edges=new Map()
 function edge(a,b){
   const key=[a.join(),b.join()].sort().join('|')
   const count=(edges.get(key)||0)+1
   assert(count<=2)
   edges.set(key,count)
 }
 for(const v of faces){
   const a=v.slice(0,3),b=v.slice(4,7),c=[v[8],v[12],v[13]]
   edge(a,b);edge(b,c);edge(c,a)
 }
 for(const [key,count] of edges)if(count===1)assert(key.split('|').every(p=>+p.split(',')[1]<0))
 if(limit>500)assert(faces.length>380)
}
console.log('Ledge winding, buried boundaries, budget truncation and origin shifts passed.')
