// What a flight meets on its way: the land, roofs to stand on, and walls. The boxes are
// those that a walker bumps into (barriers in walk.js), so nobody flies through a house
// that one can not walk through.
import {barriers} from './walk.js?v=21db25e10399'
import {heightAt} from './ground.js?v=21db25e10399'
import {landAt} from './earth-ground.js?v=21db25e10399'
import {floorAt} from './pavement.js?v=21db25e10399'
const {abs,min,max,hypot}=Math
// As walk.js files its boxes.
const cell=12,far=320,key=(x,z)=>Math.floor(x/cell)*10000+Math.floor(z/cell)
const clamp=(v,b)=>min(b,max(-b,v))
// map: the record of the place. Its relief says how high the land is beyond the town.
export function airspace(tree,ground,floor,map){
 const grid=barriers(tree,ground,floor)
 const inside=(x,z)=>max(abs(x),abs(z))<far
 const boxes=(x,z)=>inside(x,z)?grid.get(key(x,z))??[]:[]
 const covers=(b,x,z,wide=0)=>{
   const dx=x-b.x,dz=z-b.z
   return b.round?hypot(dx,dz)<b.w+wide:abs(dx*b.c-dz*b.s)<b.w+wide&&abs(dx*b.s+dz*b.c)<b.l+wide
 }
 const country={ground,relief:map?.relief},sea=ground?.sea??-1e9
 const land=(x,z)=>max(inside(x,z)||!map?heightAt(ground,clamp(x,far),clamp(z,far)):landAt(country,x,z),sea)
 // What one would come down on from the height y: the roof below, or the street. Whatever
 // reaches higher than a knee above y is a wall and not a floor.
 function floorBelow(x,z,y=Infinity,knee=.5){
   let h=land(x,z)
   if(inside(x,z)&&floor)h+=floorAt(floor,x,z,y-h+knee)
   for(const b of boxes(x,z))if(b.y+b.h>h&&b.y+b.h<=y+knee&&covers(b,x,z))h=b.y+b.h
   return h
 }
 // How high one has to be to pass over everything here.
 const highest=(x,z)=>floorBelow(x,z)
 // A body as a post, r wide and h high: how far it has to go sideways to be free, and
 // which way. null: nothing is in the way.
 function wall(x,y,z,r,h){
   let X=x,Z=z,hit=false
   for(let pass=0;pass<3;pass++){
     let free=true
     for(const b of boxes(X,Z)){
       if(b.y+b.h<=y+.5||b.y-b.h>=y+h)continue
       const dx=X-b.x,dz=Z-b.z
       if(b.round){
         const d=hypot(dx,dz)||1e-6,out=b.w+r-d
         if(out>0){X+=dx/d*out;Z+=dz/d*out;free=false}
         continue
       }
       const u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c,U=b.w+r-abs(u),V=b.l+r-abs(v)
       if(U<=0||V<=0)continue
       let ou=0,ov=0
       if(U<V)ou=u<0?-U:U
       else ov=v<0?-V:V
       X+=ou*b.c+ov*b.s;Z+=ov*b.c-ou*b.s;free=false
     }
     if(free)break
     hit=true
   }
   return hit?{x:X-x,z:Z-z}:null
 }
 return {land,floorBelow,highest,wall,inside}
}
