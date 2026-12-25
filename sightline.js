// What can be seen from the street. A view stands for a cell of 48 m, so up to
// fourteen places in it, on its ways and in the open, look around with a fan
// of rays. Every ray keeps the roof line so far. What does not rise above it
// is hidden by nearer houses, and one box is enough there. From the air
// nothing is hidden, and nobody asks.
import {partAt} from './fabric.js?v=e4181a4310c5'
import {cellKey} from './cells.js?v=e4181a4310c5'
import {landAt} from './earth-ground.js?v=e4181a4310c5'
const {abs,min,max,hypot,atan2,sqrt,floor,ceil,sin,cos,PI}=Math
const most=14,rays=480,eye=1.65
// Where somebody can stand: a grid, and every lane that crosses the cell, as
// far from each other as they get.
function places(map,ways,view){
 const all=[[0,0]],put=(x,z)=>{if(abs(x-view.x)<=26&&abs(z-view.z)<=26)all.push([x-view.x,z-view.z])}
 for(const u of [-18,0,18])for(const v of [-18,0,18])if(u||v)all.push([u,v])
 for(let i=0;i<ways.length;i+=4){
   const x=ways[i],z=ways[i+1],X=ways[i+2],Z=ways[i+3]
   if(min(x,X)>view.x+26||max(x,X)<view.x-26||min(z,Z)>view.z+26||max(z,Z)<view.z-26)continue
   const n=ceil(hypot(X-x,Z-z)/9)
   for(let k=0;k<n;k++)put(x+(X-x)*(k+.5)/n,z+(Z-z)*(k+.5)/n)
 }
 const free=all.map(([u,v])=>[view.x+u,view.z+v]).filter(p=>!partAt(map,...p))
 if(!free.length)return [[view.x,view.z]]
 const out=[free[0]],away=free.map(p=>hypot(p[0]-free[0][0],p[1]-free[0][1]))
 while(out.length<most){
   let best=0
   for(let i=1;i<free.length;i++)if(away[i]>away[best]+1e-6)best=i
   if(away[best]<5)break
   const q=free[best]
   out.push(q)
   free.forEach((p,i)=>{away[i]=min(away[i],hypot(p[0]-q[0],p[1]-q[1]))})
 }
 return out
}

// Walls in a grid of flat arrays, and all ways, once per map. A wall is turned
// so that every ray from outside meets it with the same sign. Heights count
// from the eye.
const walls=new WeakMap()
function wallsOf(map,g){
 if(walls.has(map))return walls.get(map)
 const {edges,cell,cells}=map,E=new Float64Array(10*edges.length),ways=[]
 for(const [rows,at] of [[g?.roads,1],[g?.paths,2]])for(const {[at]:p} of rows??[])for(let i=2;i<p.length;i+=2)ways.push(p[i-2],p[i-1],p[i],p[i+1])
 let top=0,far=0
 edges.forEach((e,i)=>{
   e.n=i
   const {lot,l}=e,k=e.nx*e.dz-e.nz*e.dx<0?-1:1,from=k<0?l:0
   let w=10*i
   E[w++]=e.x+e.dx*from;E[w++]=e.z+e.dz*from;E[w++]=k*e.dx;E[w++]=k*e.dz;E[w++]=l
   E[w++]=lot.up+e.low-eye;E[w++]=lot.up+lot.eave-eye;E[w++]=lot.up+lot.h-eye;E[w++]=min(lot.plan.w,lot.plan.l);E[w]=lot.i
   if(!lot.f.open)top=max(top,lot.up+lot.h)
   far=max(far,abs(e.x),abs(e.z))
 })
 const n=ceil((far+40)/cell),side=2*n+1,first=new Int32Array(side*side+1),list=[]
 for(let i=0;i<side;i++)for(let j=0;j<side;j++){
   for(const e of cells.get(cellKey(i-n,j-n))??[])if(!e.lot.f.open)list.push(e.n)
   first[i*side+j+1]=list.length
 }
 const known={E,n,side,first,list:Int32Array.from(list),top,cell,ways,seen:new Map()}
 walls.set(map,known)
 return known
}
const rise=s=>s/sqrt(1+s*s)

// The map does not change, so the last few views are kept: another hour or
// another date looks around from the same places.
export function lookAround(map,view,g){
 if(view.altitude)return null
 const {seen}=wallsOf(map,g),key=[view.x,view.z,view.pixels].join()
 if(!seen.has(key)){
   if(seen.size>7)seen.delete(seen.keys().next().value)
   seen.set(key,look(map,view,g?.ground?.graded?(x,z)=>landAt(g,x,z):null))
 }
 return seen.get(key)
}
// land: the hills of a town, where one also looks down on roofs.
function look(map,view,land){
 const {lots}=map,{E,n,side,first,list,top,cell,ways}=walls.get(map)
 const size=new Float64Array(lots.length),line=new Float64Array(rays).fill(Infinity)
 const from=places(map,ways,view),part=2*PI/rays,T=new Float64Array(256),W=new Int32Array(256)
 for(const [X,Z] of from){
   const seen=new Float64Array(lots.length),own=land?land(X,Z):0
   for(let r=0;r<rays;r++){
     const a=(r+.5)*part,dx=sin(a),dz=cos(a)
     let i=floor(X/cell)+n,j=floor(Z/cell)+n,near=0,roof=land?-.7:0
     const di=dx>0?1:-1,dj=dz>0?1:-1,ti=cell/abs(dx),tj=cell/abs(dz)
     let ni=((i-n+(di>0))*cell-X)/dx,nj=((j-n+(dj>0))*cell-Z)/dz
     while(i>=0&&j>=0&&i<side&&j<side){
       const next=min(ni,nj),c=i*side+j
       let hits=0
       for(let k=first[c];k<first[c+1];k++){
         const w=10*list[k],ux=E[w+2],uz=E[w+3],D=dx*uz-dz*ux
         if(D>-1e-6)continue // leaving, or along the wall
         const qx=E[w]-X,qz=E[w+1]-Z,t=(qx*uz-qz*ux)/D
         if(t<near||t>=next||t<.05)continue
         const v=(qx*dz-qz*dx)/D
         if(v<0||v>E[w+4])continue
         // In the order of the ray.
         if(hits===256)break
         let at=hits++
         while(at>0&&T[at-1]>t){T[at]=T[at-1];W[at]=W[at-1];at--}
         T[at]=t;W[at]=w
       }
       for(let h=0;h<hits;h++){
         const t=T[h],w=W[h],foot=(E[w+5]-own)/t,head=max((E[w+6]-own)/t,(E[w+7]-own)/(t+E[w+8]))
         if(head<=roof)continue
         seen[E[w+9]]+=part*(rise(head)-rise(max(roof,foot)))
         // Who looks under a bridge sees on.
         if(foot<=roof+.001||foot<=0)roof=head
       }
       near=next
       if(roof*near>top-eye-own)break
       if(ni<nj){i+=di;ni+=ti}else{j+=dj;nj+=tj}
     }
     line[r]=min(line[r],roof)
   }
   for(let i=0;i<seen.length;i++)if(seen[i]>size[i])size[i]=seen[i]
 }
 for(let i=0;i<size.length;i++)size[i]=view.pixels*sqrt(size[i])
 return {size,
   // Does something of this height rise above the roofs, from any of the places?
   clear(x,z,h,r){
     const u=x-view.x,v=z-view.z,d=hypot(u,v),reach=r+34
     if(d<reach+30||land)return true
     const a=atan2(u,v)/part,wide=ceil(reach/d/part)+1,s=(h-eye)/(d-reach)
     for(let k=floor(a)-wide;k<=a+wide;k++)if(s>line[((k%rays)+rays)%rays])return true
     return false
   }}
}
