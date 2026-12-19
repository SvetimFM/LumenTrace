import {plankton} from './drop.js?v=404052f204e8'
// Camera positions in the starter tile. The thumbnail renderer and the live
// viewfinder use this same table. Distance is in scene units for Living Drop.
const pose=(name,target,yaw,pitch,lens,focus,stop=8)=>({name,target,yaw,pitch,lens,focus,stop})
export const viewpoints={
 drop:[
   pose('Open water',[0,5,0],0,-.018,28,9.4,2.8),
   pose('Diatom disc',[-1.45,5.5,6.4],-.01,-.041,40,2.93),
   pose('Silica shell',[2.68,4.2,5.4],0,-.04,48,2.22),
   pose('In the current',[-.33,2.35,5.4],-.33,-.15,42,2.84),
   pose('From below',[1.4,.48,1.5],-.18,-.6,17,9),
   pose('Looking down',[0,15,8],0,1.32,23,9.4)
 ],
 orbit:[
   pose('Observation deck',[3.76,2.25,-11],-.144,-.31,23,48,4),
   pose('Transfer tube',[8,1.69,6],1.57,.015,23,12),
   pose('Landing pad',[-4,1.13,2],-1.23,-.21,23,7.66),
   pose('Airlock',[.26,2,6],1.59,-.16,20,7.71),
   pose('Docked lander',[-11,2.7,-5],-.18,-.02,35,8.98),
   pose('Above the rails',[2,19,-11],0,.5,20,40)
 ]
}
export function frameAt(s,index){
 if(s.type!==6||s.ox||s.oz||!Number.isInteger(index))return false
 const v=viewpoints[s.field]?.[index]
 if(!v)return false
 const {target,yaw,pitch,lens,focus,stop}=v
 delete s.landing
 s.viewpoint=index
 Object.assign(s,{target:[...target],yaw,pitch,lens,focus,stop,optic:0,profile:undefined,blades:0})
 // Presets frame specific swimmers. Return them to their reference instant.
 if(s.field==='drop'){
   s.time=0
   if(!s.wildlife)s.wildlife=1
   if(s.seed&&s.seed!==6739&&(index===1||index===2)){
     // A different seed may reverse the layout or change the leading species.
     // Use the same two primary body ellipsoids that the renderer will trace.
     const cell=plankton(s,[]).filter(o=>o[10]>=140&&o[10]<=143)[index-1]
     if(cell){
       const radius=Math.max(cell[4],cell[5],cell[6])
       const standOff=radius*2.16
       s.target=[cell[0],cell[1],cell[2]-standOff]
       s.pitch=s.yaw=0
       // Solve the center ray against the oriented cell, including tilt.
       const surface=1/Math.hypot(cell[8]/cell[4],cell[7]*cell[14]/cell[5],cell[7]*cell[15]/cell[6])
       s.focus=standOff-surface
     }
   }
 }
 return true
}
