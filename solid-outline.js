// The outline of a solid for scripts: how far it reaches in a direction, and
// its faces for a drawing. The kernels cut rays with the same sixteen words.
import {extents,frameOf} from './solids.js?v=e4181a4310c5'
import {hulls} from './hull.js?v=e4181a4310c5'
const {abs,cos,sin,sqrt,hypot,max,min,atan2,PI}=Math

// A limb is the way of a ball that changes its width, optics/street.h: limbOf.
// at from -1 to 1 along it gives the middle of the ball and its radius.
function limbWay(w,L,l,code){
 const b=-(code>>2&63)/126,a=1+b,s=min(sqrt(w*l),.995*L),high=L/s,belly=min((code>>8&63)/31.5,(1+2*b)*(high-1)),g=belly-b*b
 const radius=at=>sqrt(max(0,a*a+belly+at*(2*a*b-g*at))),wide=radius(max(-1,min(1,a*b/max(1e-6,g)))),reach=high*wide-a
 return {radius:at=>radius(at)/wide,middle:at=>(reach*at-b)/wide*s,s}
}
const steps=[-1,-.8,-.6,-.4,-.2,0,.2,.4,.6,.8,1]

// The corners and the sides of a hull in the box from -1 to 1.
const bodies=new Map()
export function hullBody(row){
 let body=bodies.get(row)
 if(body)return body
 const planes=[0,1,2].flatMap(i=>[-1,1].map(s=>[+(i===0)*s,+(i===1)*s,+(i===2)*s,1]))
 for(const [a,b,c,k] of hulls.find(h=>h.id===row).cuts){planes.push([a,b,c,k]);if(a)planes.push([-a,b,c,k])}
 const corners=[],on=planes.map(()=>[]),cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]]
 for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++)for(let k=j+1;k<planes.length;k++){
   const [p,q,r]=[planes[i],planes[j],planes[k]],n=cross(q,r),det=p[0]*n[0]+p[1]*n[1]+p[2]*n[2]
   if(abs(det)<1e-9)continue
   const m=cross(r,p),o=cross(p,q),at=[0,1,2].map(x=>(p[3]*n[x]+q[3]*m[x]+r[3]*o[x])/det)
   if(planes.some(c=>c[0]*at[0]+c[1]*at[1]+c[2]*at[2]>c[3]+2e-4))continue
   if(corners.some(c=>hypot(c[0]-at[0],c[1]-at[1],c[2]-at[2])<1e-3))continue
   corners.push(at)
 }
 planes.forEach((c,i)=>{for(const p of corners)if(abs(c[0]*p[0]+c[1]*p[1]+c[2]*p[2]-c[3])<6e-4)on[i].push(p)})
 // Each side goes round about its own middle.
 const faces=on.filter(f=>f.length>2).map((f,_,all)=>{
   const c=planes[on.indexOf(f)],mid=[0,1,2].map(i=>f.reduce((s,p)=>s+p[i],0)/f.length),u=cross(c,abs(c[1])>.9*hypot(c[0],c[1],c[2])?[1,0,0]:[0,1,0]),v=cross(c,u)
   const angle=p=>{const d=p.map((x,i)=>x-mid[i]);return atan2(d[0]*v[0]+d[1]*v[1]+d[2]*v[2],d[0]*u[0]+d[1]*u[1]+d[2]*u[2])}
   return [...f].sort((p,q)=>angle(p)-angle(q))
 })
 body={corners,faces}
 bodies.set(row,body)
 return body
}

// How far a solid reaches from its middle in the direction n of the world.
// A wall never leans: its last two words are its colour and its kind.
export function support(q,n){
 const [w,h,l]=extents(q),type=q[3],m=frameOf(type===1?Object.assign([...q],{14:0}):q)
 const X=n[0]*m[0]+n[1]*m[1]+n[2]*m[2],Y=n[0]*m[3]+n[1]*m[4]+n[2]*m[5],Z=n[0]*m[6]+n[1]*m[7]+n[2]*m[8]
 if(type===9)return hypot(w*X,h*Y,l*Z)
 if(type===25)return max(...hullBody(q[11]).corners.map(p=>p[0]*w*X+p[1]*h*Y+p[2]*l*Z))
 if(type!==22&&type!==24)return abs(w*X)+abs(h*Y)+abs(l*Z)
 // Along the axis and across it.
 const axis=q[11]&3,L=q[5],along=[Y,X,Z][axis],[rx,rz,x,z]=axis===0?[w,l,X,Z]:axis===1?[l,h,Z,Y]:[w,h,X,Y]
 if(type===22){const wide=hypot(rx*x,rz*z);return max(-L*along+wide,L*along+wide*(1-(q[11]>>2&63)/63))}
 const {radius,middle,s:r}=limbWay(q[4],L,q[6],q[11]),wide=hypot(rx*x,rz*z,r*along)
 return max(...steps.map(at=>middle(at)*along+radius(at)*wide))
}

// The faces of a solid about its own middle: points, going round each.
export function facesOf(q){
 const [w,h,l]=extents(q),type=q[3],list=[]
 const ring=(n,f)=>Array.from({length:n},(_,i)=>f(cos((i+.5)*2*PI/n),sin((i+.5)*2*PI/n)))
 const join=(a,b)=>a.forEach((_,i)=>{const j=(i+1)%a.length;list.push([a[i],a[j],b[j],b[i]])})
 if(type===25)return hullBody(q[11]).faces.map(f=>f.map(p=>[p[0]*w,p[1]*h,p[2]*l]))
 if(type===9){
   const rings=Array.from({length:8},(_,j)=>{const a=-PI/2+PI*j/7;return ring(12,(c,s)=>[w*cos(a)*c,h*sin(a),l*cos(a)*s])})
   for(let j=0;j<7;j++)join(rings[j],rings[j+1])
   return list
 }
 if(type===22||type===24){
   const code=q[11],axis=code&3,L=q[5],a=axis===1?l:w,b=axis===0?l:h,way=(x,y,z)=>axis===1?[y,z,x]:axis===2?[x,z,y]:[x,y,z]
   if(type===24){
     const {radius,middle,s}=limbWay(q[4],L,q[6],code),rings=[]
     for(let j=0;j<=9;j++){
       // The ball that touches a plane which leans so far.
       const lean=-PI/2+PI*j/9,far=at=>middle(at)*sin(lean)+radius(at)*s,at=steps.reduce((p,q)=>far(q)>far(p)?q:p),r=radius(at)
       rings.push(ring(14,(c,d)=>way(a*r*cos(lean)*c,middle(at)+r*s*sin(lean),b*r*cos(lean)*d)))
     }
     for(let j=0;j<9;j++)join(rings[j],rings[j+1])
     return list
   }
   const small=1-(code>>2&63)/63,hole=(code>>8&63)/63,foot=ring(14,(c,s)=>way(a*c,-L,b*s)),top=ring(14,(c,s)=>way(a*c*small,L,b*s*small)),i=[1,0,2][axis]
   const inner=f=>f.map(p=>p.map((v,k)=>k===i?v:v*hole))
   join(foot,top)
   if(hole){join(foot,inner(foot));join(top,inner(top));join(inner(foot),inner(top))}else list.push(foot,top)
   return list
 }
 for(const [i,j,k] of [[0,1,2],[1,2,0],[2,0,1]])for(const s of [-1,1]){
   const size=[w,h,l],p=(a,b)=>{const v=[];v[i]=s*size[i];v[j]=a*size[j];v[k]=b*size[k];return v}
   list.push([p(-1,-1),p(1,-1),p(1,1),p(-1,1)])
 }
 return list
}
