// Coarse stones and gravel are geometric up to the point at which a
// footprint-filtered relief normal can stand in for the individual stones.
import {lotSeed} from './architecture.js?v=46610664ed1b'
import {rng} from './world.js?v=46610664ed1b'
import {inside} from './mapdata.js?v=46610664ed1b'
const {sin,cos,hypot,round,min,max}=Math
export function outcrops(A,box,g,s,view,limit){
 const dry=g.field==='canyon',lake=g.field==='alpine'
 if(!dry&&!lake&&!g.wild)return 0
 const start=A.length,cap=min(limit,start+(dry?850:380))
 const {ox=0,oz=0}=g,anchors=[]
 const X=ox+view.x,Z=oz+view.z
 function group(x,z,r,k){
   const d=hypot(x-X,z-Z,view.altitude||0)
   if(hypot(x-ox,z-oz)>275||d>230||r*view.pixels/max(1,d)<1.4)return
   if(hypot(x,z)<3.5||g.water.some(([,p])=>inside(x-ox,z-oz,p)))return
   anchors.push({x:x-ox,z:z-oz,r,d,k})
 }
 // A short scree fan on the windward bank picks up the water reflection.
 if(lake)for(const [x,z,r] of [[-2.8,4.49,.54],[4.5,4.38,.79],[2.25,3.77,.25],[-1.75,3.93,.21]]){
   group(x,z,r,lotSeed(s.seed,round(x*10),round(z*10),611))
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
 for(const {x,z,r,d,k} of anchors){
   const rand=rng(k),phase=rand()*6.283
   for(let j=0;j<7&&A.length<cap;j++){
     const angle=phase+2.4*j,rad=j?r*(.28+rand()*2.2):0
     const R=j?r*(.6+.48*rand())/(j+1):r
     const height=R*(.29+.49*rand()),depth=R*(.63+.67*rand()),tint=rand()
     if(R*view.pixels/max(1,d)<.88)continue
     box(A,x+cos(angle)*rad,.11*height,z+sin(angle)*rad,9,R,height,depth,angle,tint,82,dry?2:1)
   }
   if(A.length>=cap)break
 }
 return A.length-start
}
