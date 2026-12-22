// Identical geographic start, projection and tracked surface for the
// Node tests, WebGPU performance runs and film packet comparisons.
import {universe as setupUniverse,pier as setupPier} from '../dist/continuum.js'
import {earthAgent} from '../dist/earth-agent.js'
import {geographic} from '../dist/geographic.js'


export async function setupTake(commands,timeout=240000){
 const [{arguments:where},{arguments:pose},{arguments:plan}]=commands
 const {width,height,duration,fps,keyframes,speed}=plan,aspect=width/height
 const count=Math.round(fps*duration),gate={width,height}
 const source={...setupUniverse(where.seed),...setupPier},state={...setupPier,progress:0,yaw:0}
 const settings={sensor:0,auto:true,iso:100,stop:8,ev:0,shutter:.004,wb:5400,film:0}
 const signal=AbortSignal.timeout(timeout)
 const origin=earthAgent({source,settings,state,signal,gate:()=>gate,exposure:{location:geographic(source,settings)},
    busy:()=>false,apply:p=>Object.assign(state,p)})
 await origin.set(pose)
 return {pose,plan,width,height,fps,keyframes,speed,aspect,count,gate,signal,origin,base:origin.snapshot()}
}
