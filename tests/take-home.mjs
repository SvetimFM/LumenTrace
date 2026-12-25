// What goes home as a file is what the kernel draws: the same surface through the same
// pixels, closed bodies as large as a formula says, and a GLB that adds up.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {surface,finish,glb,madeGlb,madeFile,openFile} from '../dist/take.js'
import * as made from '../dist/made.js'
import {turned,limb,tint} from '../dist/solids.js'
import {hulls,hullId} from '../dist/hull.js'
import {substances,substanceId} from '../dist/substance.js'
const {abs,atan,cos,hypot,max,min,PI,round,sin,sqrt,tan}=Math
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const near=(a,b,far,note='')=>assert(abs(a-b)<=far,note+' '+a+' is not '+b)
// A solid in sixteen words, with a yaw and a tilt.
const solid=(type,[x,y,z],[w,h,l],{yaw=0,lean=0,k=0,theme=200,code=0}={})=>[x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,lean?sin(lean):0,lean?cos(lean):1]
const mesh=q=>{
 const list=[]
 assert(surface(q,(...v)=>list.push({p:[v.slice(0,3),v.slice(3,6),v.slice(6,9)],n:[v.slice(9,12),v.slice(12,15),v.slice(15,18)]})),'type '+q[3])
 return list
}

// --- a reader of our own, which is strict ---------------------------------
const wide={5123:2,5125:4,5126:4},parts={SCALAR:1,VEC3:3}
function open(bytes){
 assert(bytes instanceof Uint8Array)
 const word=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),at=i=>word.getUint32(i,true)
 assert.equal(at(0),0x46546c67,'it says glTF');assert.equal(at(4),2);assert.equal(at(8),bytes.length,'the whole length')
 const told=at(12)
 assert.equal(at(16),0x4e4f534a);assert.equal(told%4,0)
 const text=new TextDecoder().decode(bytes.subarray(20,20+told)),json=JSON.parse(text)
 const room=at(20+told),bin=28+told
 assert.equal(at(24+told),0x004e4942);assert.equal(room%4,0);assert.equal(bin+room,bytes.length,'two chunks and nothing after them')
 assert.equal(json.asset.version,'2.0');assert.equal(json.asset.generator,'Lumen')
 assert.equal(json.buffers.length,1);assert.equal(json.buffers[0].byteLength,room)
 const data=i=>{
   const a=json.accessors[i],v=json.bufferViews[a.bufferView],size=wide[a.componentType],n=a.count*parts[a.type]
   assert(a.count>0);assert.equal(v.byteOffset%4,0);assert.equal(v.byteLength,n*size);assert(v.byteOffset+v.byteLength<=room)
   return Array.from({length:n},(_,k)=>{const p=bin+v.byteOffset+k*size;return size===2?word.getUint16(p,true):a.componentType===5125?word.getUint32(p,true):word.getFloat32(p,true)})
 }
 const used=new Set(),all=json.meshes.map((m,i)=>{
   assert.equal(m.primitives.length,1)
   const {attributes,indices,material}=m.primitives[0],a=json.accessors[attributes.POSITION],p=data(attributes.POSITION),n=data(attributes.NORMAL),face=data(indices),look=json.materials[material]
   assert(p.every(Number.isFinite)&&n.every(Number.isFinite),'no number is missing')
   assert.equal(p.length,n.length);assert.equal(face.length%3,0);assert.equal(json.bufferViews[json.accessors[indices].bufferView].target,34963)
   const limit=json.accessors[indices].componentType===5123?65535:2**32-1
   const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v)
   p.forEach((v,k)=>{lo[k%3]=min(lo[k%3],v);hi[k%3]=max(hi[k%3],v)})
   assert.deepEqual(a.min.map(v=>v+0),lo.map(v=>v+0),'min is the least number there is');assert.deepEqual(a.max.map(v=>v+0),hi.map(v=>v+0))
   for(let k=0;k<n.length;k+=3)near(hypot(n[k],n[k+1],n[k+2]),1,1e-5,'a normal')
   for(const v of face){assert(v*3<p.length&&v<limit);used.add(i+':'+v)}
   const P=k=>p.slice(3*k,3*k+3),N=k=>n.slice(3*k,3*k+3)
   if(p.length<6e4)for(let k=0;k<face.length;k+=3){
     const [A,B,C]=[0,1,2].map(j=>P(face[k+j])),c=cross(sub(B,A),sub(C,A)),l=hypot(...c)
     if(l>1e-7)assert(dot(c,[0,1,2].map(j=>face[k+j]).map(N).reduce((s,v)=>s.map((w,j)=>w+v[j])))>0,'a triangle looks where its normals do')
   }
   const [r,g,b,alpha]=look.pbrMetallicRoughness.baseColorFactor
   for(const v of [r,g,b,alpha,look.pbrMetallicRoughness.metallicFactor,look.pbrMetallicRoughness.roughnessFactor,...look.emissiveFactor??[]])assert(v>=0&&v<=1,'a factor of '+v)
   return {p,n,face,look,lo,hi,ink:attributes.COLOR_0==null?null:data(attributes.COLOR_0)}
 })
 assert.deepEqual(json.scenes[json.scene].nodes,[0]);assert.deepEqual(json.nodes[0].children.map(i=>json.nodes[i].mesh),all.map((_,i)=>i),'every mesh hangs in the scene')
 const lo=[0,1,2].map(j=>min(...all.map(m=>m.lo[j]))),hi=[0,1,2].map(j=>max(...all.map(m=>m.hi[j])))
 return {json,all,lo,hi,triangles:all.reduce((s,m)=>s+m.face.length/3,0)}
}

// --- one box of 2 x 1 x 4 m, turned by 30 degrees --------------------------
{
 const out=glb([solid(7,[100,3.5,-40],[1,.5,2],{yaw:PI/6})],{name:'A box'}),{json,all,lo,hi}=open(out.bytes)
 assert.equal(out.triangles,12);assert.equal(out.skipped,0);assert.equal(all.length,1);assert.equal(all[0].face.length,36)
 assert.equal(json.nodes[0].name,'A box')
 // By hand: a half of 1 across and of 2 along, seen from the axes of the world.
 const x=1*cos(PI/6)+2*sin(PI/6),z=1*sin(PI/6)+2*cos(PI/6)
 ;[[lo[0],-x],[hi[0],x],[lo[1],0],[hi[1],1],[lo[2],-z],[hi[2],z]].forEach(([a,b])=>near(a,b,1e-5,'a side'))
 const {p,n,face}=all[0]
 for(let i=0;i<36;i+=3){
   const [A,B,C]=[0,1,2].map(j=>p.slice(3*face[i+j],3*face[i+j]+3)),c=cross(sub(B,A),sub(C,A)),l=hypot(...c)
   for(let j=0;j<3;j++)near(dot(c,n.slice(3*face[i+j],3*face[i+j]+3))/l,1,1e-5,'a flat side')
   assert(dot(c,sub(A.map((v,k)=>(v+B[k]+C[k])/3),[0,.5,0]))>0,'it looks away from the middle')
 }
 // Turned to the east: the corner that was ahead has gone to our right, which is -x there.
 const ahead=[0,1,2,3].map(i=>[[1,2],[-1,2],[1,-2],[-1,-2]][i]).map(([u,v])=>[-(u*cos(PI/6)+v*sin(PI/6)),v*cos(PI/6)-u*sin(PI/6)])
 for(const [a,b] of ahead){let best=9;for(let i=0;i<p.length;i+=3)best=min(best,hypot(p[i]-a,p[i+2]-b));near(best,0,1e-5,'a corner')}
}
// What is right of a thing that looks north is at -x, and what is ahead of it at +z.
{
 const {all}=open(glb([solid(7,[0,1,0],[1,1,1],{k:tint([1,0,0])}),solid(7,[5,1,0],[1,1,1],{k:tint([0,1,0])}),solid(7,[0,1,7],[1,1,1],{k:tint([0,0,1])})]).bytes)
 const [red,green,blue]=[0,1,2].map(i=>all.find(m=>m.look.pbrMetallicRoughness.baseColorFactor[i]===1))
 near(green.lo[0]-red.lo[0],-5,1e-5,'the right side');near(green.lo[2],red.lo[2],1e-5);near(blue.lo[2]-red.lo[2],7,1e-5,'ahead');near(blue.lo[0],red.lo[0],1e-5)
}

// --- volumes, against formulas ----------------------------------------------
// A closed body has as much surface one way as the other.
function volume(list){
 let v=0,area=0
 const o=list[0].p[0],whole=[0,0,0]
 for(const {p:[a,b,c]} of list){
   const n=cross(sub(b,a),sub(c,a))
   v+=dot(sub(a,o),n)/6;area+=hypot(...n);n.forEach((w,i)=>whole[i]+=w)
 }
 assert(hypot(...whole)<1e-5*area,'the body is closed')
 return v
}
const close=(q,want,note,share=.03)=>{
 const have=volume(mesh(q))
 assert(abs(have/want-1)<share,note+': '+have+' instead of '+want)
}
{
 const pose={yaw:.7,lean:.4},at=[3,1,-2]
 close(solid(7,at,[.3,.5,.7],pose),8*.3*.5*.7,'a box',1e-5)
 close(solid(9,at,[.5,.5,.5],pose),4/3*PI*.125,'a ball')
 close(solid(9,at,[.5,.2,.9],pose),4/3*PI*.09,'an ellipsoid')
 for(const axis of [0,1,2]){
   const s=(taper,hole=0)=>solid(22,at,[.4,.8,.3],{...pose,code:turned(axis,taper,hole)}),base=PI*.4*.3*1.6
   close(s(0),base,'a cylinder '+axis)
   close(s(1),base/3,'a cone '+axis)
   const t=1-round(63*.5)/63,h=round(63*.7)/63
   close(s(.5),base*(1+t+t*t)/3,'a cone without its tip '+axis)
   close(s(0,.7),base*(1-h*h),'a pipe '+axis,.031)
   close(s(.5,.7),base*(1-h*h)*(1+t+t*t)/3,'a pipe that narrows '+axis,.031)
   // Straight with two half balls as its ends.
   close(solid(24,at,[.3,.8,.3],{...pose,code:limb(axis)}),PI*.09*(1+.4),'a capsule '+axis)
 }
 // A tiny one has few sides and is still closed.
 assert(volume(mesh(solid(22,at,[.01,.3,.01],{code:turned(0,.3)})))>0);assert(mesh(solid(22,at,[.01,.3,.01])).length<mesh(solid(22,at,[.1,.3,.1])).length)
 // Every hull, against rows of the box: each one goes as far out as its planes let it.
 const rows=40,step=Array.from({length:rows},(_,i)=>(i+.5)/rows*2-1)
 for(const {id,name,cuts} of hulls){
   let within=0
   for(const y of step)for(const z of step){
     let far=1
     for(const [a,b,c,d] of cuts){const left=d-b*y-c*z;far=min(far,a?left/abs(a):left<0?0:1)}
     within+=max(0,far)
   }
   const have=volume(mesh(solid(25,at,[.6,.4,.9],{...pose,code:id}))),want=within/rows**2*8*.6*.4*.9
   assert(abs(have-want)<.04*want+.004,name+': '+have+' instead of '+want)
 }
}
// What it reaches is what made.js says of it, which walls and hands go by.
for(const [type,code] of [[7,0],[22,0],[22,1],[22,2]]){
 const q=solid(type,[1,2,3],[.3,.5,.7],{yaw:.8,lean:.6,code}),r=made.reach(q),lo=[9,9,9],hi=[-9,-9,-9]
 for(const {p} of mesh(q))for(const c of p)c.forEach((v,i)=>{lo[i]=min(lo[i],v-q[i]);hi[i]=max(hi[i],v-q[i])})
 // The box around a round body is a little larger than the body.
 for(let i=0;i<3;i++)for(const v of [-lo[i],hi[i]])assert(type===7?abs(v-r[i])<1e-6:v<=r[i]+1e-6&&v>.7*r[i],type+' along '+i+': '+v+' of '+r[i])
}
// A roll about its own z comes before the tilt and the yaw, and both words are longer.
{
 const roll=.9,lean=.4,yaw=.7,m=3+tan(roll/2),half=[.3,.5,.7],q=solid(7,[0,0,0],half,{yaw})
 q[14]=m*sin(lean);q[15]=m*cos(lean)
 const have=mesh(q).flatMap(t=>t.p)
 for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){
   let [x,y,z]=[a*half[0],b*half[1],c*half[2]]
   ;[x,y]=[x*cos(roll)-y*sin(roll),y*cos(roll)+x*sin(roll)]
   ;[y,z]=[y*cos(lean)-z*sin(lean),z*cos(lean)+y*sin(lean)]
   ;[x,z]=[x*cos(yaw)+z*sin(yaw),z*cos(yaw)-x*sin(yaw)]
   near(min(...have.map(p=>hypot(p[0]-x,p[1]-y,p[2]-z))),0,1e-6,'a corner of a box that rolls')
 }
}

// --- flat pieces and skins ----------------------------------------------------
// The words of a skin as section 9 of the contract packs them, written here once more.
const fold=n=>{const s=n.reduce((t,v)=>t+abs(v),0),u=n[0]/s,v=n[2]/s,g=w=>w<0?-1:1,[a,b]=n[1]<0?[(1-abs(v))*g(u),(1-abs(u))*g(v)]:[u,v];return round(2047*a)+2047+4096*(round(2047*b)+2047)}
const mix=([r,g,b])=>round(31*sqrt(r))*2048+round(63*sqrt(g))*32+round(31*sqrt(b))
const skin=(A,B,C,na,nb,nc,ca,cb,cc,id)=>[...A,26,...B,fold(na),C[0],mix(ca)+65536*(mix(cc)>>8),200+id,mix(cb)+65536*(mix(cc)&255),C[1],C[2],fold(nb),fold(nc)]
{
 const unit=v=>v.map(w=>w/hypot(...v)),A=[1,2,3],B=[2,2.5,3],C=[1,3,4],ns=[[.3,-.8,.5],[-.6,-.1,.7],[.2,-.9,-.4]].map(unit),cs=[[1,0,0],[0,1,0],[.25,.25,1]]
 for(const order of [[0,1,2],[0,2,1]]){
   const p=order.map(i=>[A,B,C][i]),n=order.map(i=>ns[i]),c=order.map(i=>cs[i]),q=skin(...p,...n,...c,substanceId('skin')),[t]=mesh(q)
   for(const [i,corner] of t.p.entries()){
     const which=p.findIndex(v=>hypot(...sub(v,corner))<1e-6)
     assert(which>=0&&dot(t.n[i],n[which])>cos(.06*PI/180),'the normal of a corner')
   }
   assert(dot(cross(sub(t.p[1],t.p[0]),sub(t.p[2],t.p[0])),t.n.reduce((s,v)=>s.map((w,j)=>w+v[j])))>0)
   const {all:[m]}=open(glb([q]).bytes)
   assert.deepEqual(m.look.pbrMetallicRoughness.baseColorFactor,[1,1,1,1],'the corners bring the colour');assert.equal(m.look.doubleSided,true)
   assert.deepEqual([0,1,2].map(i=>m.ink.slice(3*i,3*i+3).map(v=>+v.toFixed(2)).join()).sort(),['0,1,0','0.27,0.26,1','1,0,0'].sort())
   assert.equal(m.look.pbrMetallicRoughness.roughnessFactor,substances[substanceId('skin')].roughness)
 }
 // A roof: two sides, one plane, whichever way its corners run.
 for(const [b,c] of [[[4,0,0],[0,1,3]],[[0,1,3],[4,0,0]]]){
   const q=[0,0,0,21,...b,0,c[0],0,200+substanceId('pantile'),0,c[1],c[2],0,0],{all:[m]}=open(glb([q]).bytes)
   assert.equal(m.face.length,3);assert(m.n[1]>.9);assert.equal(m.look.doubleSided,true);assert.equal(m.look.name,substances[substanceId('pantile')].label)
 }
}

// --- what it is made of ---------------------------------------------------------
{
 const one=q=>open(glb([q]).bytes).all[0].look,at=[0,1,0],half=[.5,.5,.5]
 const code=1+200*65536+100*256+50,blue=one(solid(7,at,half,{k:code,theme:200+substanceId('car-paint')})).pbrMetallicRoughness
 assert.deepEqual(blue.baseColorFactor,[(200/255)**2,(100/255)**2,(50/255)**2,1],'a colour of its own, linear')
 assert.equal(blue.roughnessFactor,substances[substanceId('car-paint')].roughness)
 for(const name of ['oak','chrome','brick-red']){
   const s=substances[substanceId(name)],m=one(solid(22,at,half,{theme:200+s.id,k:.5}))
   assert.deepEqual(m.pbrMetallicRoughness,{baseColorFactor:[...s.rgb,1],metallicFactor:s.metal?1:0,roughnessFactor:s.roughness});assert.equal(m.name,s.label)
 }
 const low=finish(solid(7,at,half,{k:.01})),high=finish(solid(7,at,half,{k:.99})),rgb=substances[0].rgb
 assert(low.colour[0]<rgb[0]&&high.colour[0]>rgb[0]&&high.colour[0]<1.16*rgb[0],'a tone is a little darker or lighter')
 // Planks of a hundred tones are a few materials, and equal looks are one mesh.
 const planks=open(glb(Array.from({length:100},(_,i)=>solid(7,[i,1,0],half,{k:i/100,theme:270}))).bytes)
 assert(planks.all.length<=9&&planks.triangles===1200)
 assert(one(solid(8,at,half,{k:.2,theme:0,code:-5.1})).emissiveFactor[0]>.9,'a lamp shines')
 const pane=one(solid(7,at,half,{theme:96}));assert.equal(pane.alphaMode,'BLEND');assert(pane.pbrMetallicRoughness.baseColorFactor[3]<.5)
}

// --- the kernel, which none of this wrote ------------------------------------------
// The same pixels look at the same things: once through the lens of the page in its
// WASM, once at our triangles.
{
 const {attach,street,buildCity}=await import('../dist/streets.js'),{engine}=await import('../dist/world.js'),{sceneFrame}=await import('../dist/scene-frame.js'),{frameBasis}=await import('../dist/spatial.js')
 // An empty place: nothing else stands before the lens.
 attach('empty',{lat:47,lon:-122,water:[],buildings:[],roads:[],green:[]})
 const s={...street('empty','Empty'),time:.87,rain:0,people:0,traffic:0,pitch:0,lens:50},city=buildCity(s),atlas=read('dist/type.bin')
 const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),w=640,h=360
 made.register({kind:'probe',names:()=>[],build:r=>[r.does.q],moves:()=>false})
 const [ahead]=frameBasis(s),flat=hypot(ahead[0],ahead[2]),at=[s.target[0]+5*ahead[0]/flat,s.target[1]-1,s.target[2]+5*ahead[2]/flat]
 const toTriangle=(p,[a,b,c])=>{
   const n=cross(sub(b,a),sub(c,a)),l=hypot(...n)
   if(l>1e-12&&[[a,b],[b,c],[c,a]].every(([u,v])=>dot(cross(sub(v,u),sub(p,u)),n)>=0))return abs(dot(sub(p,a),n))/l
   return min(...[[a,b],[b,c],[c,a]].map(([u,v])=>{const e=sub(v,u),t=max(0,min(1,dot(sub(p,u),e)/(dot(e,e)||1)));return hypot(...sub(p,u.map((o,i)=>o+t*e[i])))}))
 }
 const meets=(o,d,[a,b,c])=>{
   const e=sub(b,a),f=sub(c,a),p=cross(d,f),det=dot(e,p);if(abs(det)<1e-12)return Infinity
   const t=sub(o,a),u=dot(t,p)/det,q=cross(t,e),v=dot(d,q)/det
   return u<0||v<0||u+v>1?Infinity:dot(f,q)/det
 }
 const probes={
   'a box that is turned and tilts':solid(7,[0,1,0],[.5,.3,.7],{yaw:.3,lean:.4}),
   'a cone':solid(22,[0,1,0],[.5,.7,.35],{yaw:.9,lean:-.5,code:turned(0,1)}),
   'a pipe':solid(22,[0,1,0],[.6,.4,.5],{yaw:.4,lean:.35,code:turned(2,.3,.7)}),
   'a pipe that stands':solid(22,[0,.9,0],[.6,.4,.6],{lean:-.7,code:turned(0,0,.85)}),
   'a bar across':solid(22,[0,1,0],[.4,.8,.25],{yaw:-.4,lean:.6,code:turned(1,.5)}),
   'a ball that is not round':solid(9,[0,1,0],[.7,.3,.5],{yaw:.8,lean:.7}),
   'a limb with a belly':solid(24,[0,1,0],[.4,.8,.3],{yaw:.5,lean:.5,code:limb(0,.5,.6)}),
   'a limb with a point':solid(24,[0,1,0],[.35,.8,.35],{yaw:1.2,lean:-.3,code:limb(2,1)}),
   'a limb across':solid(24,[0,1,0],[.3,.8,.5],{yaw:-.3,lean:.4,code:limb(1,.3,.2)}),
   'a saloon':solid(25,[0,1,0],[.5,.35,.8],{yaw:.7,lean:.3,code:hullId('saloon')}),
   'the trunk of a coat':solid(25,[0,1,0],[.5,.6,.35],{yaw:.4,lean:-.3,code:hullId('trunk-90')}),
   'the glass of a lamp':solid(8,[0,1,0],[.4,.5,.3],{yaw:.6,lean:.5,k:.2,theme:0,code:-1}),
   'a piece of a roof':[-.6,.5,-.3,21,.7,.7,-.2,0,0,0,243,0,1.6,.5,0,0],
   'a tube':solid(13,[0,1,0],[.7,.2,.1],{yaw:.4,theme:0}),
 }
 for(const [name,q] of Object.entries(probes)){
   delete s.made
   const [id]=made.add(s,{what:'probe:one',at,turn:[.5,0,0],does:{q}}),mine=[]
   made.solidsOf(s.made[0],q=>mine.push(...mesh(q)))
   for(const t of mine){t.c=[0,1,2].map(j=>(t.p[0][j]+t.p[1][j]+t.p[2][j])/3);t.r=max(...t.p.map(v=>hypot(...sub(v,t.c))))}
   const {params,geometry,dynamic}=sceneFrame(s,{city,side:640,aspect:w/h})
   lens.upload(geometry,dynamic,atlas);lens.set(params)
   let hits=0,other=0,worst=0,askew=1,deep=0
   for(let y=20;y<h;y+=20)for(let x=160;x<=480;x+=20){
     const hit=lens.pick(x,y,w,h),there=hit.made===id,eye=s.target.map((v,i)=>v+hit.ray[3+i]),d=hit.ray.slice(0,3)
     const t=min(Infinity,...mine.filter(({c,r})=>hypot(...cross(sub(c,eye),d))<=r+1e-6).map(({p})=>{const t=meets(eye,d,p);return t>0?t:Infinity}))
     if(there!==(t<Infinity)){other++;continue}
     if(!there)continue
     hits++
     assert.equal(hit[5],q[3],name)
     const p=Array.from(hit.slice(2,5)),n=Array.from(hit.slice(6,9)),by=mine.filter(({c,r})=>hypot(...sub(p,c))<r+.05),far=by.map(({p:t})=>toTriangle(p,t)),least=min(Infinity,...far)
     worst=max(worst,least)
     // Close to an edge either of its sides will do.
     askew=min(askew,max(-1,...by.filter((_,i)=>far[i]<least+.004).map(({p:[a,b,c]})=>{const m=cross(sub(b,a),sub(c,a));return (q[3]===21?abs(dot(m,n)):dot(m,n))/(hypot(...m)||1)})))
     // Two surfaces that lie so close can only part where a ray grazes them.
     if(abs(dot(n,d))>.3)deep=max(deep,abs(hypot(...sub(p,eye))-t))
   }
   assert(hits>=20,name+' is seen through '+hits+' pixels')
   assert(worst<.01,name+': a point of the kernel lies '+worst+' m from our surface')
   assert(deep<.03,name+': a ray meets it '+deep+' m apart')
   assert(askew>.93,name+': a side looks elsewhere, '+askew)
   assert(other<=max(3,.06*hits),name+': '+other+' pixels see it only once, of '+hits)
 }
}

// --- records ---------------------------------------------------------------------------
{
 const s={time:0,target:[0,1.6,0]}
 const [chair]=made.add(s,[{what:'thing:chair',at:[250,3,-90],turn:[.6,0,0]},{what:'vehicle:saloon',at:[254,3,-90]},{what:'person:someone',at:[248,3,-90],does:{path:[[248,3,-90],[248,3,0]]}}])
 const all=await madeGlb(s),seen=open(all.bytes)
 assert(all.triangles>500&&all.triangles===seen.triangles,'triangles: '+all.triangles)
 assert.equal(all.skipped,0,'every part of the three has its shape')
 assert(all.remarks.every(t=>/^[A-Z0-9].*\.$/.test(t))&&all.remarks.some(t=>/stands still/.test(t)),all.remarks.join(' '))
 near(seen.lo[1],0,1e-6);near(seen.lo[0]+seen.hi[0],0,1e-4);near(seen.lo[2]+seen.hi[2],0,1e-4)
 assert(seen.hi[2]-seen.lo[2]>4.3&&seen.hi[2]-seen.lo[2]<5,'a saloon is 4.6 m long')
 // A Thonet 214 is 84 cm high.
 const alone=open((await madeGlb(s,[chair])).bytes)
 near(alone.hi[1],.84,.02,'the chair');assert.equal(alone.json.nodes[0].name,'chair')
 assert.deepEqual((await madeGlb(s,chair)).bytes,(await madeGlb(structuredClone(s),[chair])).bytes,'the same record is the same file, bit by bit')
 // Everything that a name stands for can go along.
 await made.ready()
 const left=[],empty=[]
 for(const kind of ['thing','shape','vehicle','person','light'])for(const {name} of made.offer(kind)){
   const one={time:0,target:[0,0,0]};made.add(one,{what:kind+':'+name,at:[0,0,0]})
   let solids=0
   made.solidsOf(one.made[0],()=>solids++,{time:0,level:2})
   // Whoever makes nothing at all has a fault of its own, which is told below.
   if(!solids){empty.push(kind+':'+name);continue}
   const out=await madeGlb(one)
   if(out.error||out.skipped)left.push(name+' '+(out.error??out.skipped))
   else assert(out.triangles>0)
 }
 assert.deepEqual(left,[],'nothing is left behind')
 if(empty.length)console.log('take: the makers give no solids for '+empty.join(', '))

 // A skin that somebody has turned shines as it lies: its normals go with it. If this
 // fails after a change of solidsOf() in made.js, the normals are turned twice.
 {
   const A=[0,0,0],B=[1,.2,0],C=[.1,.9,.8],n=cross(B,C).map(v=>v/hypot(...cross(B,C))),one={time:0,target:[0,0,0]}
   made.register({kind:'skin',names:()=>[],build:()=>[skin(A,B,C,n,n,n,[1,0,0],[1,0,0],[1,0,0],substanceId('skin'))],moves:()=>false})
   made.add(one,{what:'skin:one',at:[3,0,4],turn:[2.2,0,0],size:2})
   const {all:[m]}=open((await madeGlb(one)).bytes),[a,b,c]=[0,1,2].map(j=>m.p.slice(3*m.face[j],3*m.face[j]+3)),g=cross(sub(b,a),sub(c,a))
   for(let j=0;j<3;j++)assert(dot(g,m.n.slice(3*j,3*j+3))/hypot(...g)>cos(.1*PI/180),'the normal lies on its triangle')
   // A kind that nobody has is told and does not stop the rest.
   made.add(one,{what:'nobody:knows',at:[0,0,0]})
   const out=await madeGlb(one)
   assert.equal(out.triangles,1);assert(out.remarks.some(t=>/nobody:knows/.test(t)))
 }

 // Our own file: the same list, bit by bit.
 Object.assign(s,{key:'seattle',lat:47.6,lon:-122.3})
 made.add(s,{what:'text:Bonjour, 東京',at:[1.234,0,2],size:[1,2,3],colour:[.2,.4,.8],matter:'Oak',does:{spin:2}});made.remove(s,2)
 const file=madeFile(s),back=openFile(file)
 assert.equal(JSON.stringify(back.made),JSON.stringify(s.made));assert.equal(back.nextMade,s.nextMade);assert.deepEqual(back.place,{key:'seattle',lat:47.6,lon:-122.3})
 assert.deepEqual(JSON.parse(file).made,made.pack(s),'it is packed as a link is');assert.equal(JSON.parse(file).lumen,'made')
 // A pin of somebody's own is not told, as in a link.
 const own=madeFile({...s,privatePin:true})
 assert(!own.includes('47.6')&&!own.includes('seattle'));assert.equal(JSON.stringify(openFile(own).made),JSON.stringify(s.made))
 const kind=o=>assert(typeof o.error==='string'&&/^[A-Z].*\.$/.test(o.error)&&o.error.length>30,JSON.stringify(o))
 const other=JSON.parse(file)
 // A list as pack() writes it, with one thing wrong in it.
 const [one,next,whats,flat,count]=made.pack(s),listed=(...list)=>JSON.stringify({...other,made:list})
 assert(Array.isArray(openFile(listed(one,next,whats,flat,count)).made))
 for(const text of ['',undefined,null,'{',file.slice(0,-9),'[]','7','{"lumen":"made"}','{"lumen":"scene","version":1}',JSON.stringify({...other,version:2}),
   listed(one,next,whats,flat,count+1),listed(one,next,whats,flat.slice(0,-1),count),listed(one,next,[],flat,count),listed(one,next,whats,['x',...flat],count),listed(one,next,whats,7,count),listed(2,next,whats,flat,count),
   listed(one,next,whats,flat,made.LIMIT+1)])kind(openFile(text))
 assert.match(openFile(listed(one,next,whats,flat,made.LIMIT+1)).error,/more than 20000 things/)
 assert.match(openFile(JSON.stringify({...other,version:2})).error,/newer/)
 kind(madeFile({}));kind(madeFile(undefined));kind(await madeGlb({}));kind(await madeGlb(undefined));kind(await madeGlb(s,[77]));kind(glb([]));kind(glb(null));kind(glb(5))
 // Broken solids and those that only a kernel draws are counted, not drawn.
 const good=solid(7,[0,1,0],[1,1,1]),odd=[[1,2],null,good.with(0,NaN),good.with(4,0),good.with(3,17),good.with(3,9).with(10,123)]
 kind(glb(odd))
 const some=glb([...odd,good]);assert.equal(some.skipped,6);assert.equal(some.triangles,12);assert(some.remarks.some(t=>/^6 parts/.test(t)))
 for(const q of odd)assert.equal(surface(q,()=>assert.fail('it cannot be drawn')),false)
}

// --- many ---------------------------------------------------------------------------------
{
 const s={time:0,target:[0,0,0]}
 made.add(s,Array.from({length:5000},(_,i)=>({what:'shape:box',at:[i%80*1.5,0,(i/80|0)*1.5],turn:[i/9,0,0],colour:[[.8,.1,.1],[.1,.5,.2],[.1,.2,.7]][i%3]})))
 // The time of the processor: other people's work on the same Mac does not count.
 const t0=process.cpuUsage(),clock=performance.now(),out=await madeGlb(s),t=process.cpuUsage(t0),spent=(t.user+t.system)/1e6
 assert.equal(out.triangles,60000);assert(spent<2,'5,000 boxes took '+spent+' s')
 const {json,triangles}=open(out.bytes);assert.equal(triangles,60000);assert.equal(json.meshes.length,3)
 // One array that is used again gives the same as many.
 const again=[];for(const r of s.made)made.solidsOf(r,q=>again.push(q.slice()))
 assert.deepEqual(glb(again).bytes,out.bytes)
 console.log('5,000 boxes: '+(out.bytes.length/1e6).toFixed(2)+' MB, '+spent.toFixed(2)+' s of the processor, '+((performance.now()-clock)/1000).toFixed(2)+' s with the test of them')
}

// Nothing leaves the browser.
const source=read(new URL('../dist/take.js',import.meta.url),'utf8')
for(const word of ['fetch(','XMLHttpRequest','sendBeacon','document','WebSocket','Math.random','Date'])assert(!source.includes(word),word+' in dist/take.js')
console.log('take: ok')
