// Alluvial material below the waterline. Keep the bank and the larger
// stones in the ordinary geometry buffer. The collision query reads
// the same triangles, including the tops of the stones.
import {skinWords} from './skin-words.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
const {sin,cos,PI,sqrt,abs,max,min,floor,hypot,imul}=Math
export const barSize=[6.4,1.12,6]
const ramp=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const gravel=substanceId('gravel'),cobble=substanceId('cobble')
const shapes=new Map(),index=new WeakMap()
const stock=[
 [.062,.063,.057],[.054,.067,.075],[.106,.094,.076],[.163,.147,.123],
 [.26,.23,.18],[.16,.095,.062],[.064,.072,.052],[.32,.303,.247]]
const normal=(x,y,z)=>{const l=hypot(x,y,z);return [x/l,y/l,z/l]}
const tint=(c,f)=>[f*c[0],f*c[1],f*c[2]]
const crown=([W,,D],r)=>min(1,max(.25,(r.does?.crown||min(W,D))/min(W,D)))
function build(size,seed,level,inner){
 const [W,H,D]=size,out=[],s=inner*min(W,D)/6
 let n=seed|0
 function unit(){
   n=(n+0x9e3779b9)|0
   let x=imul(n^n>>>16,0x21f0aaad)
   x=imul(x^x>>>15,0x735a2d97)
   return ((x^x>>>15)>>>0)/4294967296
 }
 function face(a,b,c,m){
   const q=[]
   skinWords(q,0,a.p,b.p,c.p,a.n,b.n,c.n,a.c,b.c,c.c,m)
   out.push(q)
 }
 // A bar reaches the underlying floor. Increasing water depth
 // lengthens its skirts without scaling up grains or cobbles.
 const relief=min(H,1.12*s)
 const top=(x,z)=>{
   const u=x/(inner*W),v=z/(inner*D),r=4*(u*u+v*v)
   const fold=.022*sin(16*u+12*v)+.013*cos(13*u-3*v)+.009*sin(30*v-26*u)
   const edge=fold*.88+.035*sin(24*u-16*v)
   const height=H+relief*(fold-.14-.27*min(.66,r))
   // Keep the slope below the limiting underwater viewing angle.
   // Attenuate high frequencies before the mesh opens out.
   const f=ramp((sqrt(r)-.55)/(1/inner-.55))
   const cap=height+f*relief*(.12-fold)
   return cap*(1-ramp((sqrt(r)+edge*(1-f)-.55)/(1/inner-.55)))
 }
 const fine=(inner<1?[14,22,32]:[10,16,24])[level],rows=[]
 const station=i=>{const u=2*i/fine-1;return .5*(inner*u+(1-inner)*u**5)}
 for(let i=0;i<=fine;i++){
   const row=[]
   for(let j=0;j<=fine;j++){
     const x=W*station(i),z=D*station(j),y=top(x,z)
     const n=normal(top(x-.005,z)-top(x+.005,z),.01,top(x,z-.005)-top(x,z+.005))
     const colour=.54+.17*sin(x*3.4-z*4)+.08*cos(13*x+12*z)+.14*sin(8*z+x*2.8)
     row.push({p:[x,y,z],n,c:tint([.174,.166,.13],.55+colour)})
     if(i&&j){
       const a=rows[i-1][j-1],b=rows[i-1][j],c=row[j],d=row[j-1]
       if(a.p[1]+b.p[1]+c.p[1]>0)face(a,b,c,gravel)
       if(a.p[1]+c.p[1]+d.p[1]>0)face(a,c,d,gravel)
     }
   }
   rows.push(row)
 }
 // Pack cobbles in decreasing size. A central run of finer bed load
 // forms a low channel. Strike and dip vary across each exposed cap.
 const held=[]
 for(let i=0;i<500&&held.length<[12,32,76][level];i++){
   const x=inner*W*(unit()-.5)*.74,z=inner*D*(unit()-.5)*.74
   const r=hypot(2*x/W,2*z/D)/inner
   const w=s*(.055+.147*unit())*(i<32?1:.65)*(.53+.52*ramp((r-.13)*2.8))
   if(r>.78||held.some(a=>(a.x-x)**2+(a.z-z)**2<(w+a.w)**2))continue
   held.push({x,z,w})
   const l=w*(.59+.35*unit()),h=min(.112*relief,l*(.43+.42*unit())),a=PI*unit(),c=cos(a),d=sin(a)
   const ink=stock[floor(unit()*stock.length)],y=top(x,z)-.18*h
   const sides=7,cap={p:[x,y+h,z],n:normal(.17*unit(),1,.15*unit()),c:ink}
   const foot={p:[x,y-h,z],n:[0,-1,0],c:tint(ink,.62)},lo=[],hi=[]
   for(let j=0;j<sides;j++){
     const t=2*PI*(j+.25*unit())/sides,u=cos(t),v=sin(t)
     const X=c*w*u+d*l*v,Z=c*l*v-d*w*u,tilt=.92+.14*unit(),rise=.42+.33*unit()
     const inside=.79+.15*unit()
     const nx=c*u/w+d*v/l,nz=c*v/l-d*u/w
     lo.push({p:[x+tilt*X,y-.25*h,z+tilt*Z],n:normal(nx,-.15/h,nz),c:tint(ink,.59)})
     hi.push({p:[x+inside*X,y+rise*h,z+inside*Z],n:normal(nx,rise/h,nz),c:tint(ink,.93+.21*unit())})
   }
   for(let j=0;j<sides;j++){
     const k=(j+1)%sides
     face(hi[j],hi[k],lo[k],cobble);face(hi[j],lo[k],lo[j],cobble)
     face(hi[k],hi[j],cap,cobble);face(lo[j],lo[k],foot,cobble)
   }
 }
 return out
}
export function gravelBar(r,level=2){
 const size=Array.isArray(r.size)?r.size:barSize,seed=r.does?.seed??927
 const inner=crown(size,r),key=[...size,seed,level,inner].join('/')
 let mesh=shapes.get(key)
 if(!mesh){
   if(shapes.size>=8)shapes.delete(shapes.keys().next().value)
   shapes.set(key,mesh=build(size,seed,level,inner))
 }
 return mesh
}
// Horizontal barycentric coordinates for a point on the upper envelope.
function elevation(mesh,x,z,scaleX,scaleZ){
 let cells=index.get(mesh)
 if(!cells){
   cells=new Map()
   for(const q of mesh){
     const a=min(q[0],q[4],q[8]),b=min(q[2],q[6],q[13])
     const A=max(q[0],q[4],q[8]),B=max(q[2],q[6],q[13])
     for(let i=floor(a*scaleX);i<=floor(A*scaleX);i++)for(let j=floor(b*scaleZ);j<=floor(B*scaleZ);j++){
       const id=i*256+j
       if(!cells.has(id))cells.set(id,[])
       cells.get(id).push(q)
     }
   }
   index.set(mesh,cells)
 }
 let h=-Infinity
 for(const q of cells.get(256*floor(x*scaleX)+floor(z*scaleZ))??[]){
   const u=x-q[0],v=z-q[2],a=q[4]-q[0],b=q[6]-q[2],c=q[8]-q[0],d=q[13]-q[2]
   const det=a*d-b*c
   if(abs(det)<1e-13)continue
   const i=(d*u-c*v)/det,j=(a*v-b*u)/det
   if(i>=-1e-8&&j>=-1e-8&&i+j<=1.00000001)h=max(h,q[1]+i*(q[5]-q[1])+j*(q[12]-q[1]))
 }
 return h
}
const shoals=new WeakMap()
export function shoalFloor(s,x,z,h){
 if(!s.made?.length)return h
 let bars=shoals.get(s.made)
 if(!bars){
   bars=s.made.filter(r=>r.what==='shape:gravel'&&!r.does?.fall&&!r.does?.spin&&!r.does?.path&&
     !(r.turn?.[1]||r.turn?.[2]))
   shoals.set(s.made,bars)
 }
 for(const r of bars){
   const [X,Y,Z]=r.at,k=typeof r.size==='number'?r.size:1
   const theta=r.turn?.[0]||0,c=cos(theta),d=sin(theta),a=(x-X)/k,b=(z-Z)/k
   const u=a*c-b*d,v=b*c+a*d
   const dim=Array.isArray(r.size)?r.size:barSize,[W,,D]=dim,inner=crown(dim,r)
   if(abs(u)>.5*W||abs(v)>.5*D)continue
   h=max(h,Y+k*elevation(gravelBar(r),u,v,24/(W*inner),24/(D*inner)))
 }
 return h
}
