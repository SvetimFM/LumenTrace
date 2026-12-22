import {attach,street,buildCity} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'
import {frameAt} from '../dist/viewpoints.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {startDetail,selection,setField} from '../dist/inspection.js'
export const samples={
 valve:[1,353,167,140],spicule:[0,514,238,145],chain:[0,408,60,149],
 flagellum:[0,364,304,149],grain:[0,532,280,148],alga:[0,324,302,144]
}
export function cellSample(lens,atlas,label,width=.00052,quick=false){
 const seed=6739,w=640,h=360,[index,x,y,theme]=samples[label]
 attach('drop',generateField('drop',seed))
 const home=frameField(street('drop','Living Drop','2026-06-14',10.8),'drop')
 home.seed=seed
 frameAt(home,index)
 const scene=structuredClone(home),city=buildCity(scene)
 const {geometry,dynamic,params}=sceneFrame(scene,{city,quick,aspect:w/h})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 const hit=lens.pick(x,y,w,h)
 if(hit[9]!==theme||!startDetail(scene,selection(hit),undefined,{x,y,w,h}))throw Error('Lost '+label+' '+hit[9])
 setField(scene,width)
 return {scene,city,home,x,y,w,h,theme,hit}
}
