import {cameraPatch} from '../dist/agent-camera.js'
import {fieldDestination,takeMesh} from '../dist/stream.js'
import {grove,seasonStop} from '../dist/journey.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {selection,startDetail,detailZoom,pickFrame} from '../dist/inspection.js'
import {nodeRoom} from './node-room.mjs'
export async function maple({width,height,seed=8322,pick,position,workers}){
 const {date,hour}=seasonStop('grove')
 const scene=grove(await fieldDestination('alpine',seed,date,hour))
 if(position)Object.assign(scene,cameraPatch(scene,position))
 const city=takeMesh(scene)
 const room=await nodeRoom(scene,width,height,workers)
 room.city=city
 const {params,geometry,dynamic}=sceneFrame(scene,{city,aspect:room.aspect})
 Object.assign(room,{packed:params,geometry,dynamic})
 if(pick){
   const gate=pickFrame(Array.isArray(pick)?{x:pick[0],y:pick[1]}:pick,{width,height})
   const hit=await room.pick(gate.x,gate.y,5000,true,gate)
   const chosen=selection(hit)
   if(chosen?.name!=='Bark')throw Error('Expected maple bark at '+pick+', got '+chosen?.name)
   startDetail(scene,chosen,undefined,gate)
   detailZoom(scene,0)
 }
 return room
}
