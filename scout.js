import {heightAt} from './ground.js?v=a2675409e454'
import {coverAt} from './land-cover.js?v=a2675409e454'
import {rng} from './world.js?v=a2675409e454'
import {lotSeed} from './architecture.js?v=a2675409e454'

const {atan,atan2,abs,sin,cos,hypot,min,max,PI}=Math
// Read only the existing surface and stems. No mesh build or scene edits.
export function scout(g,s,seed){
 const grid=g?.ground
 if(!grid)return null
 const random=rng(lotSeed(seed,0,0,584)),phase=random()*2*PI
 const sun=s.az||0,alt=s.alt||0,frame=min(.52,atan(12/(s.lens||28)))
 const sea=grid.code===4,trees=g.trees||[]
 let best=null,score=-Infinity
 // A rotated spiral gives every draw a mix of near and far stations.
 stations:for(let i=0;i<44;i++){
   const r=124*Math.sqrt((i+random())/44),a=phase+i*2.39996323
   const x=r*sin(a),z=r*cos(a),y=heightAt(grid,x,z)+1.62
   const bed=coverAt(g,x,z,2)
   if(bed==='building'||bed==='road'||(!sea&&bed==='water'))continue
   // For low sun, frame the actual specular direction on horizontal water.
   if(sea){
     const glint=alt>.01&&alt<.52&&random()<.68
     const yaw=sun+(glint?(random()-.5)*frame:phase)
     const pitch=glint?alt:(random()-.45)*frame*.72
     return {target:[x,y,z],yaw:atan2(sin(yaw),cos(yaw)),pitch,
       focus:glint?y/sin(alt):999,name:glint?'Sunward':'Sea horizon'}
   }
   let yaw=sun+random()*2*PI,dx=sin(yaw),dz=cos(yaw),range=144,tree
   // Pick the nearest stem in the central part of the frame. Trace to
   // its actual position so a tree behind a hill isn't our focal plane.
   for(const t of trees){
     const u=t[0]-x,v=t[1]-z,d=u*dx+v*dz
     if(u*u+v*v<max(2.6,t[2]*.16)**2)continue stations
     if(t[2]>2&&d>0&&d<range&&abs(u*dz-v*dx)<max(.7,d*frame*.52)){
       tree=t;range=d
     }
   }
   if(range<8)continue
   if(tree){
     range=hypot(tree[0]-x,tree[1]-z)
     dx=(tree[0]-x)/range;dz=(tree[1]-z)/range
     yaw=atan2(dx,dz)
   }
   // The highest elevation angle so far bounds visible terrain. A bank
   // can hide water even when a map says the ray crosses the shoreline.
   let slope=-Infinity,distance=0,low=y,last,water=0,name='Open ground'
   for(let d=3;d<=range;d+=3){
     const u=x+dx*d,v=z+dz*d,kind=coverAt(g,u,v)
     if(kind==='building'||(kind==='road'&&d<15))continue stations
     last=kind==='water'?.004:heightAt(grid,u,v)
     low=min(low,last)
     const m=(last-y)/d
     if(m<=slope)continue
     slope=m;distance=d
     if(kind==='water'&&d>=9&&d<=75&&!water)water=d
   }
   let rank=random(),offset=frame*(.14+random()*.2)*(alt<0?-1:1)
   const stem=tree?(heightAt(grid,tree[0],tree[1])+tree[2]*.4-y)/range:-Infinity
   const portrait=!water&&stem>slope
   if(water){
     distance=water;slope=(.004-y)/water;name='Shoreline'
     rank+=1.9
   }else if(portrait){
     distance=range;slope=stem;offset=0
     rank+=.9-min(.8,abs(tree[2]/range-frame*1.3))
   }else if(y+slope*distance>max(last+1.5,y)){
     name='Ridgeline';rank+=.8
   }else if(y-low>6&&last-low>4){
     name='Valley view';rank+=.65
   }
   if(distance<8||abs(slope)>.7)continue
   // Prefer side light on relief and sun-facing water. Discount subjects
   // in the shadow of terrain between them and the sun.
   if(alt>0){
     rank+=.55*cos(alt)*(water?cos(yaw-sun):abs(sin(yaw-sun)))
     const X=x+dx*distance,Z=z+dz*distance,H=y+slope*distance
     for(let t=4;t<=96;t+=4){
       if(heightAt(grid,X+t*sin(sun),Z+t*cos(sun))>H+t*Math.tan(alt)){
         rank-=.7;break
       }
     }
   }
   if(rank<=score)continue
   // Check the shortlisted sightline at finer spacing and reject stems
   // that would cross it. Count only neighbours near the focal plane.
   let cohort=0
   for(const [X,Z,h] of trees){
     const d=(X-x)*dx+(Z-z)*dz,w=abs((X-x)*dz-(Z-z)*dx)
     if(d>0&&d<distance-.1&&w<.48&&heightAt(grid,X,Z)+h>y+slope*d)continue stations
     if(h>2&&abs(d-distance)<distance*.32&&w<frame*d*.74)cohort++
   }
   if(water||portrait){
     for(let d=1;d<distance;d++)
       if(heightAt(grid,x+dx*d,z+dz*d)>y+slope*d)continue stations
   }
   if(portrait){
     name=cohort>=3?'Grove':'Tree study'
     yaw+=(random()-.5)*frame*.65
   }
   score=rank
   best={target:[x,y,z],yaw:atan2(sin(yaw),cos(yaw)),pitch:-atan(slope)+offset,
     focus:distance*hypot(1,slope),name}
 }
 return best
}
