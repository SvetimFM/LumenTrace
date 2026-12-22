import {generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {selection,startDetail,setField} from '../dist/inspection.js'
import {saveFrame} from '../dist/drape.js'
import {worldState,stateAt} from '../dist/observation.js'
export function deformedSample(camera,atlas,name,dt=.1,width=.000128){
 const silk=name==='silk',drop=name==='drop'
 const s=saveFrame(generate(silk?10:13,14032))
 if(!silk)Object.assign(s,{sheet:0,dabs:drop?[[2,1,2.7,0]]:[],density:0,lightField:1})
 const w=640,h=360,x=silk?300:352,y=silk?220:168
 const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h})
 camera.upload(geometry,dynamic,atlas);camera.set(params)
 const hit=camera.pick(x,y,w,h)
 if(hit[5]!== (silk?38:drop?62:61))throw Error('Unregistered '+name+' ray')
 if(!startDetail(s,selection(hit),undefined,{x,y,w,h}))throw Error('No detail on '+name)
 const scene=stateAt(worldState(s),s.time+dt)
 setField(scene,width)
 return {scene}
}
