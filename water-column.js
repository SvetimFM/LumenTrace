// The same moving water for a point probe, a waterbird's breast or a
// floating rigid body. Radius averages the spectrum over its footprint.
// Depth attenuates the velocity beneath the surface. The spectral height
// still defines the air/water boundary.
import {waterAt,waterChart} from './water.js?v=a24778a34563'
import {surfaceFlow} from './eddies.js?v=a24778a34563'
import {returnsAt} from './spray.js?v=a24778a34563'
import {strokeFlow} from './stir.js?v=a24778a34563'

export function columnAt(s,x,z,radius=0,centreY){
 const w=waterAt(s,x,z,0,radius),depth=centreY==null?0:w.level-centreY
 const flow=s.field&&surfaceFlow(waterChart(s)?.current,x,z,s.time,depth,radius)
 const out={level:w.level,depth:w.depth,height:w.height+(flow?.height??0),
   dx:w.dx+(flow?.dx??0),dz:w.dz+(flow?.dz??0),vx:flow?.vx??0,vz:flow?.vz??0,vy:w.speed}
 if(s.ripples?.length){
   returnsAt(s,out,x,z,radius,depth)
   strokeFlow(s,out,x,z,depth,radius)
 }
 return out
}
