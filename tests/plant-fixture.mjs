import {sceneFrame} from '../dist/scene-frame.js'
import {selection,startDetail,setField,refreshAnchor} from '../dist/inspection.js'
import {advanceGarden} from '../dist/plant-motion.js'
export const samples={petal:[127,56,1,6],pollen:[307,116,1,245],thorax:[327,200,-1,5],eye:[307,164,-1,15]}
export function plantSample(lens,atlas,{study,city,patch},name,time=0,width=340e-6){
 const s=structuredClone(study)
 const [x,y,group,part]=samples[name],w=640,h=360
 const frame=sceneFrame(s,{city,aspect:w/h})
 lens.upload(frame.geometry,frame.dynamic,atlas);lens.set(frame.params)
 const hit=lens.pick(x,y,w,h)
 const bed=lens.pixels[12]
 hit.patch=frame.geometry.patches[bed]
 if(bed>0)hit.parent=frame.geometry.patches[0]
 if(hit.patch.id!==patch.id||hit.part?.[0]!==group||hit.part[1]!==part)throw Error('Wrong '+name+' component')
 if(!startDetail(s,selection(hit),undefined,{x,y,w,h}))throw Error('No anchor')
 if(time)advanceGarden(s,time,undefined,patch)
 refreshAnchor(s)
 setField(s,width)
 return {scene:s,city}
}
