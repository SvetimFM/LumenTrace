import {generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {selection,startDetail,setField} from '../dist/inspection.js'
export const targets={skin:[8,30,295,192,1],leaf:[9,34,191,200,0],shell:[9,35,343,240,4],head:[9,36,415,200,4],dew:[9,37,231,336,3]}
export function framedStudy(lens,subject,width=.00064){
 const [type,kind,x,y]=targets[subject],w=640,h=360
 const home=generate(type,8322)
 const scene=structuredClone(home)
 const {params,geometry,dynamic}=sceneFrame(scene,{aspect:w/h})
 lens.upload(geometry,dynamic);lens.set(params)
 const hit=lens.pick(x,y,w,h)
 if(hit[5]!==kind||!startDetail(scene,selection(hit),undefined,{x,y,w,h}))throw Error('Lost '+subject)
 setField(scene,width)
 return {scene,home}
}
