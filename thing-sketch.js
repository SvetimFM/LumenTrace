// A little drawing of a thing for the list, from the same solids that the
// camera sees. Flat light, a depth buffer, no rays.
import {facesOf} from './solid-outline.js?v=0e2865b371bb'
import {frameOf} from './solids.js?v=0e2865b371bb'
import {substances} from './substance.js?v=0e2865b371bb'
const {abs,cos,sin,max,min,floor,ceil,hypot}=Math
const light=[.42,.78,.46],byte=v=>Math.round(255*min(1,max(0,v))**(1/2.2))

function inkOf(q){
 if(q[3]===8)return {rgb:[1.5,1.1,.7],lit:true}
 if(q[3]===13)return {rgb:[1.3,1.3,1.3],lit:true}
 if(q[10]===96)return {rgb:[.62,.74,.78],clear:.22}
 const s=substances[q[10]-200],k=q[9]-1
 return {rgb:k<0?s?.rgb??[.5,.5,.5]:[floor(k/65536),floor(k/256)%256,k%256].map(v=>(v/255)**2),metal:s?.metal}
}
const inWorld=(q,[x,y,z])=>{
 const m=frameOf(q)
 return [0,1,2].map(k=>q[k]+x*m[k]+y*m[3+k]+z*m[6+k])
}
export function sketch(canvas,solids,angle=.5,elevation=.32){
 const W=canvas.width,H=canvas.height,g=canvas.getContext('2d'),image=g.createImageData(W,H),depth=new Float32Array(W*H).fill(-Infinity)
 const c=cos(angle),d=sin(angle),e=cos(elevation),f=sin(elevation)
 // Right, up, and towards whoever stands before it. North is ahead and east
 // to the right here, so its own right hand is on their left.
 const seen=([x,y,z])=>{const u=z*d-x*c,v=x*d+z*c;return [u,y*e-v*f,y*f+v*e]}
 const drawn=[];let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity
 for(const q of [...solids].sort((a,b)=>+(a[10]===96)-+(b[10]===96))){
   const ink=inkOf(q)
   for(const face of facesOf(q)){
     const world=face.map(p=>inWorld(q,p)),points=world.map(seen)
     for(const [x,y] of points){left=min(left,x);right=max(right,x);low=min(low,y);high=max(high,y)}
     drawn.push([world,points,ink])
   }
 }
 const scale=.92*min(W/(right-left),H/(high-low)),mx=(left+right)/2,my=(low+high)/2
 for(const [world,points,ink] of drawn){
   const [A,B,C]=world,p=B.map((v,i)=>v-A[i]),r=C.map((v,i)=>v-A[i])
   let n=[p[1]*r[2]-p[2]*r[1],p[2]*r[0]-p[0]*r[2],p[0]*r[1]-p[1]*r[0]];const size=hypot(...n)
   if(size<1e-14)continue
   n=n.map(v=>v/size)
   if(seen(n)[2]<0)n=n.map(v=>-v)
   const facing=max(0,n[0]*light[0]+n[1]*light[1]+n[2]*light[2]),k=ink.lit?1:ink.metal?.34+.5*facing+.55*max(0,n[1])**3:.4+.72*facing
   const rgb=ink.rgb.map(v=>v*k),q=points.map(([x,y,z])=>[W/2+(x-mx)*scale,H/2-(y-my)*scale,z])
   for(let i=1;i+1<q.length;i++)fill([q[0],q[i],q[i+1]],rgb,ink.clear)
 }
 function fill([a,b,c],rgb,clear){
   const area=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
   if(abs(area)<1e-9)return
   const x0=max(0,floor(min(a[0],b[0],c[0]))),x1=min(W-1,ceil(max(a[0],b[0],c[0]))),y0=max(0,floor(min(a[1],b[1],c[1]))),y1=min(H-1,ceil(max(a[1],b[1],c[1])))
   const out=rgb.map(byte)
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const X=x+.5,Y=y+.5,u=((b[0]-X)*(c[1]-Y)-(c[0]-X)*(b[1]-Y))/area,v=((c[0]-X)*(a[1]-Y)-(a[0]-X)*(c[1]-Y))/area,w=1-u-v
     if(u<-1e-6||v<-1e-6||w<-1e-6)continue
     const z=u*a[2]+v*b[2]+w*c[2],i=y*W+x,j=4*i
     if(z<depth[i]-1e-7)continue
     const D=image.data,share=clear??1,under=D[j+3]/255
     for(let k=0;k<3;k++)D[j+k]=out[k]*share+(clear?D[j+k]*(1-share):0)
     D[j+3]=max(D[j+3],255*(clear?share+(1-share)*under:1))
     if(!clear)depth[i]=z
   }
 }
 g.putImageData(image,0,0)
}
