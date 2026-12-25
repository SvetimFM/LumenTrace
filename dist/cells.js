// What is near a place: walls, streets, trees and things in a grid of square
// cells. One key for every grid. A grid that is read with the key of another
// finds nothing and does not say so.
const {abs,floor,min,max,hypot}=Math
export const cellAt=(x,z,size)=>floor(x/size)*8192+floor(z/size)
export const cellKey=(i,j)=>i*8192+j
export function put(cells,key,item){
 const cell=cells.get(key)
 if(cell)cell.push(item);else cells.set(key,[item])
}
// The box around one or more rings: [least x, least z, most x, most z].
export function boundsOf(...rings){
 const b=[Infinity,Infinity,-Infinity,-Infinity]
 for(const p of rings)for(let i=0;i<p.length;i+=2){b[0]=min(b[0],p[i]);b[1]=min(b[1],p[i+1]);b[2]=max(b[2],p[i]);b[3]=max(b[3],p[i+1])}
 return b
}
// How far a place is from a line.
export function away(p,x,z){
 let best=Infinity
 for(let i=2;i<p.length;i+=2){
   const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],t=min(1,max(0,((x-p[i-2])*dx+(z-p[i-1])*dz)/(dx*dx+dz*dz||1)))
   best=min(best,hypot(p[i-2]+t*dx-x,p[i-1]+t*dz-z))
 }
 return best
}
// All that is kept in the cell of a place and in those up to n cells away.
// These are asked a million times when a city opens. Lists, because a step of a
// generator takes ten times as long as one through a list.
export function around(cells,x,z,size,n=1){
 const i=floor(x/size),j=floor(z/size),out=[]
 for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++){
   const own=cells.get(a*8192+b)
   if(own)for(let k=0;k<own.length;k++)out.push(own[k])
 }
 return out
}
// The same item in every cell that a box touches.
export function spread(cells,x,z,X,Z,size,item){
 const j0=floor(z/size),i1=floor(X/size),j1=floor(Z/size)
 for(let i=floor(x/size);i<=i1;i++)for(let j=j0;j<=j1;j++)put(cells,i*8192+j,item)
}
// The keys of the cells that a line runs through, each once and also those of which
// it only cuts a corner, and of those that a box touches.
export function crossed(x,z,dx,dz,l,size){
 let i=floor(x/size),j=floor(z/size)
 const I=floor((x+dx*l)/size),J=floor((z+dz*l)/size),out=[i*8192+j],a=I>i?1:-1,b=J>j?1:-1
 // How far along the line its next border of either kind is.
 let u=(size*(a>0?i+1:i)-x)/dx,v=(size*(b>0?j+1:j)-z)/dz
 while(i!==I||j!==J){
   if(j===J||i!==I&&u<v){i+=a;u+=size/abs(dx)}else{j+=b;v+=size/abs(dz)}
   out.push(i*8192+j)
 }
 return out
}
export function covering(x,z,X,Z,size){
 const out=[]
 for(let i=floor(x/size);i<=floor(X/size);i++)for(let j=floor(z/size);j<=floor(Z/size);j++)out.push(i*8192+j)
 return out
}
// The corners of a ring that Douglas and Peucker keep, from one far end to the
// other and back. A yard hangs on a seam that is walked twice, and its ends stay.
export function corners(r,slack){
 const n=r.length/2,keep=[],met=new Map,seam=new Set,far=k=>{
   let best=-1,at=0
   for(let i=0;i<n;i++){const d=(r[2*i]-r[2*k])**2+(r[2*i+1]-r[2*k+1])**2;if(d>best){best=d;at=i}}
   return at
 }
 const walk=(i,m)=>{
   const j=(i+m)%n,x=r[2*i],z=r[2*i+1],dx=r[2*j]-x,dz=r[2*j+1]-z,l=dx*dx+dz*dz||1
   let most=slack*slack,at=0
   for(let k=1;k<m;k++){
     const q=(i+k)%n,X=r[2*q]-x,Z=r[2*q+1]-z,t=max(0,min(1,(X*dx+Z*dz)/l)),d=(X-t*dx)**2+(Z-t*dz)**2
     if(d>most){most=d;at=k}
   }
   if(at){walk(i,at);keep.push((i+at)%n);walk((i+at)%n,m-at)}
 }
 for(let i=0;i<n;i++){
   const k=r[2*i]*65536+r[2*i+1],o=met.get(k)
   if(o!==undefined)seam.add(o).add(i)
   met.set(k,i)
 }
 const a=far(0),ends=seam.size?[...seam].sort((a,b)=>a-b):[a,far(a)]
 ends.forEach((i,k)=>{keep.push(i);walk(i,(ends[(k+1)%ends.length]-i+n)%n)})
 return keep
}
