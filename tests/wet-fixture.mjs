import {sceneFrame} from '../dist/scene-frame.js'
import {startDetail,selection,setField} from '../dist/inspection.js'
// One mounted pane, one time-ordered series of public lamp edits. The
// third and fourth locations are outside the lens cone and seen in the
// drop. The final lamp sits behind the entrance pupil.
import {generate} from '../dist/world.js'
import {mountWindow} from '../dist/window-frame.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {editStage} from '../dist/agent-stage.js'
import {worldState,observe} from '../dist/observation.js'
import {gels} from '../dist/lighting.js'

export function wetSetup(){
 attach('wet-lab',{lat:47,lon:-122,green:[],buildings:[],roads:[],water:[]})
 const district=Object.assign(street('wet-lab','Emitter'),{
   target:[0,2,0],yaw:0,pitch:0,alt:-.46,weather:0,people:0,traffic:0,wildlife:0,
   rain:0,neon:0,time:0,seed:8322,fill:0,power:0,sunMode:6})
 const base=Object.assign(generate(13,13130),{lens:165,sheet:0,density:0,stop:22,
   focus:.209,tilt:0,dabs:[[0,0,3,0]],shutter:1/250,time:0})
 let pane=mountWindow(base,district,buildCity(district))
 const edits=[
   {action:'add',material:'Light',gel:gels[1],power:0,radius:.07,x:.026,y:2,z:2},
   {power:9},{x:.23},{x:-.23},{x:.066,z:-2},{power:0}]
 for(const [time,p] of edits.entries()){
   pane.time=time
   pane=editStage(pane,time?{action:'update',id:0,...p}:p,{width:960,height:600})
 }
 const world=worldState(pane)
 return (time,options={})=>observe(world,{time,aspect:1.6,...options})
}

export function throughFixture(camera,atlas,bead,fraction=.4){
 const s=wetSetup()(bead?2:1).scene()
 if(!bead)s.dabs=[]
 const w=320,h=180,y=h/2
 const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h})
 camera.upload(geometry,dynamic,atlas)
 camera.set(params)
 const matches=[]
 for(let x=.25;x<w;x+=.5){
   const hit=camera.pick(x,y,w,h)
   if(hit[0]===0&&hit.local?.[3]===-3)matches.push({hit,x})
 }
 const picked=matches[matches.length>>1]
 if(!picked)throw Error('No transmitted emitter at '+s.time)
 const {hit,x}=picked
 if(!startDetail(s,selection(hit),undefined,{x,y,w,h}))throw Error('Glass focus')
 setField(s,s.inspect.field*fraction)
 return {scene:s,gate:{x,y,w,h}}
}

// Move the entrance pupil across the same 2.4 mm sheet. The light is
// on the far side of the chosen interface and subtends the chief ray.
export function paneFixture(wet,where){
 const s=wet(4).scene()
 const front=where==='front'
 const z={front:-.21,rear:.21,glass:.001,liquid:-.00042,sheet:-.000044}[where]
 if(z===undefined)throw RangeError(where)
 delete s.paneSite.journal
 Object.assign(s.paneSite.objects[0],{x:0,z:front?2:-2,r:.18})
 return Object.assign(s,{target:[0,0,z],distance:0,pitch:0,yaw:front?0:Math.PI,
   focus:2.33,stop:64,lens:48,sheet:where==='sheet'?1:0,density:0,shutter:0,
   dabs:where==='liquid'?[[0,0,3,0]]:[]})
}
