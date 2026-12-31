// Rounded fractures. A stone is the intersection of several unequal
// half spaces, with a finite radius at their junctions. The same field
// determines the point and its normal. No light is stored in the mesh.
import {skinWords,chartTriangle} from './skin-words.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
const {cos,sin,sqrt,acos,hypot,max,min,PI}=Math
const unit=([x,y,z])=>{const q=hypot(x,y,z);return [x/q,y/q,z/q]}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
function icosahedron(){
 const g=(1+sqrt(5))*.5
 const vertices=[],faces=[]
 for(const i of [-1,1])for(const j of [-g,g])vertices.push([0,i,j],[j,0,i],[i,j,0])
 // The icosahedron has edge length two. Orient its faces outwards.
 const adjacent=(a,b)=>dot(a,b)>1
 for(const [i,a] of vertices.entries())for(let j=0;j<i;j++){
   const b=vertices[j]
   if(!adjacent(a,b))continue
   for(let k=0;k<j;k++){
     const c=vertices[k]
     if(!adjacent(a,c)||!adjacent(b,c))continue
     const positive=dot(a,[b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]])>0
     faces.push(positive?[i,j,k]:[i,k,j])
   }
 }
 return {vertices:vertices.map(unit),faces}
}
const shells=[icosahedron()]
function shell(level){
 while(shells.length<=level){
   const old=shells.at(-1),vertices=old.vertices.slice(),faces=[],edges=new Map()
   function between(i,j){
     const key=min(i,j)*old.vertices.length+max(i,j)
     if(!edges.has(key)){
       edges.set(key,vertices.length)
       vertices.push(unit(vertices[i].map((v,k)=>v+vertices[j][k])))
     }
     return edges.get(key)
   }
   for(const [i,j,k] of old.faces){
     const a=between(i,j),b=between(j,k),c=between(k,i)
     faces.push([i,a,c],[j,b,a],[k,c,b],[a,b,c])
   }
   shells.push({vertices,faces})
 }
 return shells[level]
}
const palette=[
 ['concrete-cast',[.19,.171,.133]],['compacted',[.114,.104,.093]],
 ['concrete-cast',[.228,.217,.209]],['concrete-cast',[.143,.087,.058]],
 ['compacted',[.202,.165,.127]],['concrete-cast',[.104,.108,.112]],
 ['concrete-cast',[.187,.178,.16]]]
function boulder(out,i,x,z,w,h,l,yaw,level,floor=0){
 const q=9.13*i+5.3
 let [matter,base]=palette[i%palette.length]
 if(floor)base=[[.015,.012,.013],[.044,.016,.009],[.097,.078,.078],[.022,.011,.008],[.182,.17,.149]][i%5]
 const id=substanceId(matter)
 const billow=.33*sin(q*4.1)
 const planes=[]
 for(let j=0;j<16;j++){
   const phase=j*2.399963+q
   const y=(j+.5)/8-1,r=sqrt(1-y*y),len=.91+.17*cos(q+2.42*j)
   planes.push([cos(phase)*r/len,y/len,sin(phase)*r/len])
 }
 // A principal bedding plane, with a different cleft on the low side.
 planes.push([billow,1.18,-.14],[.18,-1.14,.12])
 const c=cos(yaw),s=sin(yaw)
 const turn=(x,y,z)=>[x*c+z*s,y,z*c-x*s]
 const {vertices,faces}=shell(level)
 let low=Infinity
 const corners=vertices.map(d=>{
   // H(t d)=t^p H(d) locates the boundary without root finding.
   // Its gradient is the sum of the normals of the active cuts.
   const sum=[0,0,0]
   let energy=0
   for(const a of planes){
     const u=max(0,dot(a,d)),g=u**11
     energy+=u*g
     for(let k=0;k<3;k++)sum[k]+=a[k]*g
   }
   const radius=energy**(-1/12)
   const a=d[0]*w*radius,b=d[1]*h*radius,f=d[2]*l*radius
   const p=turn(a,b,f),n=unit(turn(sum[0]/w,sum[1]/h,sum[2]/l))
   low=min(low,p[1])
   const layer=105*(b+a*billow+.28*f)+q+sin(67*a+q)
   const tone=.95+.17*sin(layer)+.16*cos(2*layer+q)+.18*sin(q+127*f)
   const vein=(floor?.12:1)*max(0,cos(1.07*layer+q))**18
   // An azimuthal equidistant chart keeps the grain on the sides
   // of a stone instead of stretching one projection over the rim.
   const arc=min(2.24,acos(d[1]))/max(.001,hypot(d[0],d[2]))
   return {p,n,ink:base.map((v,k)=>v*tone+(.091+.01*k)*vein),
     uv:[.91*sqrt(w*h)*d[0]*arc+.11*cos(q),.96*sqrt(l*h)*d[2]*arc+.13*sin(q)]}
 })
 for(const {p} of corners){
   p[0]+=x;p[1]+=floor-low-.04*h;p[2]+=z
 }
 for(const tri of faces){
   const [a,b,c]=tri.map(k=>corners[k]),word=[]
   skinWords(word,0,a.p,b.p,c.p,a.n,b.n,c.n,a.ink,b.ink,c.ink,id)
   chartTriangle(word,a.uv,b.uv,c.uv)
   out.push(word)
 }
}
export function rim(scale,visit){
 for(let i=0;i<12;i++){
   const a=i*PI/6+.054*sin(3.8*i),d=.479+.031*sin(2.1*i),h=.088+.035*cos(3.6*i)
   const w=.108+.022*sin(1.55*i),l=.155+.021*sin(4*i)
   visit(i,scale*d*cos(a),scale*d*sin(a),scale*w,scale*h,scale*l,-a+.23*sin(4*i))
 }
}
export function stoneRing(out,scale,level=1){
 rim(scale,(i,x,z,w,h,l,yaw)=>{
   boulder(out,i,x,z,w,h,l,yaw,level)
   const d=hypot(x,z)/scale,a=Math.atan2(z,x)
   if(level){
     for(let j=0;j<2+(i%4===1)*2;j++){
       const m=12+4*i+j,b=a+.211+.1*sin(3.5*m),r=(d+.149+.043*cos(6.92*m)+.017*j)*scale
       const k=(j?.022+.007*cos(2.9*m):.036+.012*cos(3.3*i))*scale
       boulder(out,m,r*cos(b),r*sin(b),1.14*k,.82*k,1.21*k,m*.64,0)
     }
   }
 })
}

// Small fractured pieces of charcoal occupy the space between logs.
export function charcoal(out,k){
 for(let i=0;i<71;i++){
   const a=i*2.4,d=(.073+.277*sqrt((i%29)/29))*k
   const w=(.029+.013*cos(4.7*i))*k
   boulder(out,i+77,d*cos(a),d*sin(a),w,w*(.56+.21*cos(3.94*i)),w*.73,-a,0,.019*k)
 }
}
