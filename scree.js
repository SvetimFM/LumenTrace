// Coarse stones and gravel are geometric up to the point at which a
// footprint-filtered relief normal can stand in for the individual stones.
import {lotSeed} from './architecture.js?v=1f299a82ae99'
import {rng} from './world.js?v=1f299a82ae99'
import {inside} from './mapdata.js?v=1f299a82ae99'
import {heightAt} from './ground.js?v=1f299a82ae99'
import {coverAt,settlement} from './land-cover.js?v=1f299a82ae99'
import {packSlope} from './relief.js?v=1f299a82ae99'
import {polyBounds,covered} from './habitat.js?v=1f299a82ae99'
import {plots} from './famous.js?v=1f299a82ae99'
const {sin,cos,hypot,round,min,max,PI}=Math

// Fractured sandstone. A tilted cap shades the steeper shoulders.
// Keep part of each face normal across the seam to give a chipped edge.
// The ring at the foot is buried just below the sand.
function remnant(A,x,z,r,key,close,ground){
 const layerRand=rng(key^0x9372893),rand=rng(key),strike=.52+.67*rand(),u=cos(strike),v=sin(strike)
 const depth=r*(.32+.41*rand()),rise=min(1.14,r*(.29+.25*rand()))
 const cap=[],skirt=[],lip=[],foot=[],top=[x,rise,z]
 for(let i=0;i<7;i++){
   const a=(i+rand()*.53)*2*PI/7,w=.78+.54*rand(),u0=r*sin(a)*w,v0=depth*cos(a)*w
   const dx=u*u0+v*v0,dz=u*v0-v*u0,k=.32+.28*rand()
   foot.push([x+dx,-.025,z+dz])
   const h=rise*(.69+.20*sin(a)+.24*rand())
   cap.push([x+k*dx,h,z+k*dz])
   // A second resistant bed is exposed at the foot of larger slabs.
   // Each interval has positive width to preserve the triangle winding.
   if(close){
     const cut=k+.23*(1-k),outer=k+(.32+.36*layerRand())*(1-k)
     const layer=h*(.17+.32*layerRand()+.13*(1-cos(a)))
     skirt.push([x+cut*dx,layer,z+cut*dz])
     lip.push([x+outer*dx,layer*(.65+.2*layerRand()),z+outer*dz])
   }
 }
 const faces=[],normals=new Map()
 function tri(a,b,c){
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
   const X=c[0]-a[0],Y=c[1]-a[1],Z=c[2]-a[2]
   const n=[dy*Z-dz*Y,dz*X-dx*Z,dx*Y-dy*X]
   const length=hypot(...n)
   for(let i=0;i<3;i++)n[i]/=length
   for(const p of [a,b,c]){
     const avg=normals.get(p)||[0,0,0]
     for(let i=0;i<3;i++)avg[i]+=n[i]
     normals.set(p,avg)
   }
   faces.push([a,b,c,n])
 }
 const rings=close?[cap,skirt,lip,foot]:[cap,foot]
 for(let i=0;i<7;i++){
   const j=(i+1)%7
   tri(top,cap[i],cap[j])
   for(let k=1;k<rings.length;k++){
     const low=rings[k],high=rings[k-1]
     tri(high[i],low[i],low[j]);tri(high[i],low[j],high[j])
   }
 }
 function normal(p,n){
   const a=normals.get(p),f=2/hypot(...a)
   return packSlope(n[0]+a[0]*f,n[1]+a[1]*f,n[2]+a[2]*f)
 }
 if(ground){
   const base=heightAt(ground,x,z)
   for(const p of normals.keys())p[1]+=p[1]<0?Math.min(base,heightAt(ground,p[0],p[2])):base
 }
 for(const [a,b,c,n] of faces)A.push([...a,20,...b,normal(a,n),c[0],2,-1250,2,c[1],c[2],normal(b,n),normal(c,n)])
}
export function outcrops(A,box,g,s,view,limit){
 if(g.ground?.code===4)return 0
 const dry=g.field==='canyon'||g.biome==='arid',lake=g.field==='alpine'
 if(!(dry||lake||g.wild||g.synthetic&&g.biome!=='sea'))return 0
 const start=A.length,cap=min(limit,start+(dry?1410:lake?480:380))
 const {ox=0,oz=0}=g,anchors=[]
 // Whoever paves a square clears it first, and so is the ground before a famous building.
 const cleared=polyBounds([...(g.areas??[]).filter(q=>/^(?:pedestrian|footway|square|parking|pitch|track|playground|marketplace|fairground|apron|taxiway|runway|swimming_pool)$/.test(q[0])),...plots(g).map(q=>['court',q.p])])
 const X=ox+view.x,Z=oz+view.z
 function group(x,z,r,k,bank=false){
   const d=hypot(x-X,z-Z,view.altitude||0)
   if(hypot(x-ox,z-oz)>275||d>230||r*view.pixels/max(1,d)<1.4)return
   if(hypot(x,z)<3.5||(!bank&&g.water.some(([,p])=>inside(x-ox,z-oz,p))))return
   if(g.ground&&(settlement(g,x-ox,z-oz)>.14||['road','path','building','water','farmland'].includes(coverAt(g,x-ox,z-oz,Math.min(3,r)))))return
   if(covered(cleared,x-ox,z-oz,2.2*r))return
   // Nothing loose lies on a slope of more than 40 degrees.
   const lie=(u,v)=>heightAt(g.ground,x-ox+u,z-oz+v),q=max(1,r)
   if(hypot(lie(q,0)-lie(-q,0),lie(0,q)-lie(0,-q))>1.68*q)return
   anchors.push({x:x-ox,z:z-oz,r,d,k})
 }
 // The lake rises around fixed blocks in the moraine. Keep their positions
 // independent of the date and of the current side of the origin shift.
 if(lake)for(const [x,z,r] of [[-6.29,5.18,1.46],[-4.05,5.67,.52],[5.29,4.38,1.23],[7.3,5.26,.61],[3.25,4.14,.31]]){
   group(x,z,r,lotSeed(s.seed,round(x*10),round(z*10),611),true)
 }
 if(dry){
   // A broken outcrop leads into the valley. Use the same address
   // when travelling back up the wash in a subsequent season.
   const edge=rng(lotSeed(s.seed,1,0,310))
   for(let i=0;i<5;i++){
     const x=-6.8+1.74*i+.47*edge(),z=18.1-1.25*i+.77*edge()
     group(x,z,(2.80-.50*i)*(.91+edge()*.32),lotSeed(s.seed,1,i,764))
   }
   // Fractured ribs run across the wash. Use a separate random stream for
   // each fragment so the near banks survive a change in the detail grid.
   for(let i=round(X/16)-8;i<=round(X/16)+8;i++)
     for(let j=round(Z/16)-8;j<=round(Z/16)+8;j++){
       const key=lotSeed(s.seed,i,j,392),r=rng(key)
       if(r()<.54)continue
       const x=(i+.14+.72*r())*16,z=(j+.14+.72*r())*16
       const scale=1.62+3.3*r()
       for(let n=0;n<3;n++){
         const stride=n*scale*(.61+.4*r())
         const dx=x+stride*cos(.87)-.64*r(),dz=z-stride*sin(.87)+.64*r()
         const radius=scale/(1+.7*n)
         if(hypot(dx,dz)>radius+4)group(dx,dz,radius,lotSeed(key,n,1,941))
       }
     }
 }
 for(const [pitch,count,scale] of [[28,9,dry?2.5:1.29],[6,11,.51]]){
   for(let i=round(X/pitch)-count;i<=round(X/pitch)+count;i++)
     for(let j=round(Z/pitch)-count;j<=round(Z/pitch)+count;j++){
       const key=lotSeed(s.seed,i,j,pitch+179),r=rng(key)
       if(r()>.43)continue
       group((i+r())*pitch,(j+r())*pitch,scale*(.14+.86*r()**3),key)
     }
 }
 // Fixed order and per-cluster streams avoid moving the existing stones
 // while a more detailed pass fills out the smaller fragments.
 anchors.sort((a,b)=>b.r/(b.d+2)-a.r/(a.d+2)||a.k-b.k)
 let facets=0
 for(const {x,z,r,d,k} of anchors){
   const rand=rng(k),phase=rand()*6.283
   for(let j=0;j<7&&A.length<cap;j++){
     const angle=phase+2.4*j,rad=j?r*(.28+rand()*1.55):0
     const R=j?r*(.6+.48*rand())/(j+1):r
     const height=min(dry?.69:1,R*(.19+(dry?.31:.5)*rand()))
     const depth=R*(.49+.58*rand()),tint=rand()
     if(R*view.pixels/max(1,d)<.88)continue
     if(!j&&dry&&R>.55&&facets<750&&A.length+21<=cap){
       const close=R*view.pixels/max(1,d)>98&&A.length+49<=cap
       remnant(A,x,z,R,k,close,g.ground)
       facets+=close?49:21
       continue
     }
     const tilt=(tint-.5)*min(.87,.58/R)
     const a=x+cos(angle)*rad,b=z+sin(angle)*rad
     box(A,a,heightAt(g.ground,a,b)+.11*height,b,9,R,height,depth,angle,tint,82,dry?2:1)
     const stone=A.at(-1)
     stone[14]=sin(tilt);stone[15]=cos(tilt)
   }
   if(A.length>=cap)break
 }
 return A.length-start
}
