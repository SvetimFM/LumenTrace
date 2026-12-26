// What stands in the way of a look, and of a lens. Rays and distances against
// the very solids that the picture is made of, on the tree that both kernels
// walk (streets.js tree()). Metres in the frame of the district.
//
// A turned solid, a limb and a hull count as the box around them: whoever plans a
// camera wants to be on the safe side. The crown of a tree is an ellipsoid, a
// little smaller than its leaves reach. Water, paint and grass are no obstacle.
import {extents} from './solids.js?v=1f299a82ae99'
const {abs,max,min,hypot,sqrt}=Math
const flat=new Set([2,3,4,5]),leafy=.8

export function blockers(tree){
 tree=tree?.source||tree
 const n=tree?.[0]||0,ext=new Float64Array(3)
 const tilts=t=>t===7||t===9||t===19||t>=22&&t<30
 // The solid's own axes: across, up, along. A tilt turns up into along. The walls of a
 // mapped house keep their substance in the words of the tilt.
 function into(i,x,y,z,out,k){
   const c=tree[i+7],s=tree[i+8],v=x*s+z*c,sin=tilts(tree[i+3])?tree[i+14]:0,cos=tree[i+15]
   out[k]=x*c-z*s
   if(sin){out[k+1]=y*cos+v*sin;out[k+2]=v*cos-y*sin}else{out[k+1]=y;out[k+2]=v}
 }
 const kindOf=i=>{
   const t=tree[i+3]
   if(flat.has(t))return 0
   if(t===9)return tree[i+10]===129?0:tree[i+10]>=126&&tree[i+10]<=128?1:2
   return t===20||t===21?3:t>=30?4:1
 }
 const O=new Float64Array(6)
 function sizes(i,kind){
   if(kind===4){ext[0]=tree[i+4];ext[1]=tree[i+5];ext[2]=tree[i+6];return}
   const [w,h,l]=extents(tree,i),k=kind===2?leafy:1
   ext[0]=w*k;ext[1]=h*k;ext[2]=l*k
 }
 // Where the ray p + t d enters solid i, Infinity if it passes by.
 function meets(i,px,py,pz,dx,dy,dz){
   const kind=kindOf(i)
   if(!kind)return Infinity
   if(kind===3)return facet(i,px,py,pz,dx,dy,dz)
   if(kind===4)return Infinity
   sizes(i,kind)
   into(i,px-tree[i],py-tree[i+1],pz-tree[i+2],O,0);into(i,dx,dy,dz,O,3)
   if(kind===2){
     let a=0,b=0,c=-1
     for(let j=0;j<3;j++){const u=O[j]/ext[j],v=O[j+3]/ext[j];a+=v*v;b+=u*v;c+=u*u}
     const q=b*b-a*c
     if(q<=0)return Infinity
     const t=(-b-sqrt(q))/a
     return t>0?t:c<0?0:Infinity
   }
   let from=0,to=Infinity
   for(let j=0;j<3;j++){
     const o=O[j],d=O[j+3],e=ext[j]
     if(abs(d)<1e-12){if(abs(o)>e)return Infinity;continue}
     const a=(-e-o)/d,b=(e-o)/d
     from=max(from,min(a,b));to=min(to,max(a,b))
     if(from>to)return Infinity
   }
   return from
 }
 function facet(i,px,py,pz,dx,dy,dz){
   const ax=tree[i],ay=tree[i+1],az=tree[i+2]
   const ux=tree[i+4]-ax,uy=tree[i+5]-ay,uz=tree[i+6]-az,vx=tree[i+8]-ax,vy=tree[i+12]-ay,vz=tree[i+13]-az
   const qx=dy*vz-dz*vy,qy=dz*vx-dx*vz,qz=dx*vy-dy*vx,D=ux*qx+uy*qy+uz*qz
   if(abs(D)<1e-9)return Infinity
   const x=px-ax,y=py-ay,z=pz-az,u=(x*qx+y*qy+z*qz)/D
   if(u<0||u>1)return Infinity
   const rx=y*uz-z*uy,ry=z*ux-x*uz,rz=x*uy-y*ux,v=(dx*rx+dy*ry+dz*rz)/D
   if(v<0||u+v>1)return Infinity
   const t=(vx*rx+vy*ry+vz*rz)/D
   return t>1e-6?t:Infinity
 }
 // How far one sees from a towards b before something is in the way, in metres.
 // Infinity: as far as b, or as far as `far`. but: what of the last metres does not
 // count, so that a subject does not hide itself.
 function first(a,b,{but=0,far=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),skip=()=>false}={}){
   const l=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1,dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l,dz=(b[2]-a[2])/l
   let best=max(0,far-but),found=Infinity
   for(let i=0;i<n;){
     const k=4+8*i
     let from=0,to=best
     for(let j=0;j<3;j++){
       const o=a[j],d=j===0?dx:j===1?dy:dz,lo=tree[k+j],hi=tree[k+4+j]
       if(abs(d)<1e-12){if(o<lo||o>hi){to=-1;break}continue}
       const p=(lo-o)/d,q=(hi-o)/d
       from=max(from,min(p,q));to=min(to,max(p,q))
     }
     const leaf=tree[k+7]
     if(from<=to){
       if(leaf){const t=meets(leaf,a[0],a[1],a[2],dx,dy,dz);if(t<best&&!skip(leaf)){best=t;found=t}}
       i++
     }else i=leaf?i+1:tree[k+3]
   }
   return found
 }
 // How far the nearest solid is from a point, at most reach.
 function room(p,reach=2){
   let best=reach
   for(let i=0;i<n;){
     const k=4+8*i
     let d2=0
     for(let j=0;j<3;j++){const e=max(0,tree[k+j]-p[j],p[j]-tree[k+4+j]);d2+=e*e}
     const leaf=tree[k+7]
     if(d2>=best*best){i=leaf?i+1:tree[k+3];continue}
     if(leaf){
       const kind=kindOf(leaf)
       if(kind===1||kind===2){
         sizes(leaf,kind)
         into(leaf,p[0]-tree[leaf],p[1]-tree[leaf+1],p[2]-tree[leaf+2],O,0)
         best=min(best,hypot(max(0,abs(O[0])-ext[0]),max(0,abs(O[1])-ext[1]),max(0,abs(O[2])-ext[2])))
       }else if(kind===3)best=min(best,sqrt(d2)<best?nearFacet(leaf,p):best)
     }
     i++
   }
   return best
 }
 function nearFacet(i,p){
   // Close enough: the plane of the triangle where the point is above it, else its corners and edges.
   const a=[tree[i],tree[i+1],tree[i+2]],b=[tree[i+4],tree[i+5],tree[i+6]],c=[tree[i+8],tree[i+12],tree[i+13]]
   let best=Infinity
   for(const [q,r] of [[a,b],[b,c],[c,a]]){
     const d=r.map((v,j)=>v-q[j]),e=p.map((v,j)=>v-q[j]),t=max(0,min(1,(d[0]*e[0]+d[1]*e[1]+d[2]*e[2])/(d[0]**2+d[1]**2+d[2]**2||1)))
     best=min(best,hypot(...e.map((v,j)=>v-t*d[j])))
   }
   const u=b.map((v,j)=>v-a[j]),v=c.map((w,j)=>w-a[j]),m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...m)||1
   const h=(m[0]*(p[0]-a[0])+m[1]*(p[1]-a[1])+m[2]*(p[2]-a[2]))/l,s=h>0?-1:1
   if(abs(h)<best&&facet(i,p[0],p[1],p[2],s*m[0]/l,s*m[1]/l,s*m[2]/l)<Infinity)best=abs(h)
   return best
 }
 // Is the whole way from a to b free for a body of this radius? Every quarter metre.
 function free(a,b,radius){
   const steps=max(1,Math.ceil(hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.25))
   for(let i=0;i<=steps;i++)if(room(a.map((v,j)=>v+(b[j]-v)*i/steps),radius)<radius)return false
   return true
 }
 return {first,room,free,count:n}
}
