// Two histories of the same pool. The camera uses these same fixed
// steps. Changing the time here samples them, it never advances a
// separate steering model.
import {findScene,startingScene,intervene,frameTrout} from './live-scenes.js?v=a24778a34563'
import {edited,replayEdits} from './world-edits.js?v=a24778a34563'
import {shoalHistory} from './shoal.js?v=a24778a34563'
import {waterOffset} from './practical.js?v=a24778a34563'
import {snout} from './swim-pose.js?v=a24778a34563'
import {waterImpacts,impactPacket,packWater} from './water.js?v=a24778a34563'

const {sin,cos,hypot,min,max,abs}=Math
export const impactTime=.25,duration=8
export function readSchool(school){
 let count=0,cx=0,cz=0,ax=0,az=0,turn=0,hunter,nearest,closest=Infinity
 for(const member of school.values()){
   const {body,state:p}=member
   if(body.prey){hunter=member;continue}
   cx+=p[0];cz+=p[2];count++
   ax+=sin(p[6]);az+=cos(p[6])
 }
 cx/=count;cz/=count
 const mouth=snout(hunter.body,hunter.state),[x,y,z]=mouth
 for(const {body,state:p} of school.values())if(body.name===hunter.body.prey){
   const d=hypot(p[0]-x,p[1]-y,p[2]-z)
   if(d<closest){closest=d;nearest=p}
   const u=p[0]-cx,v=p[2]-cz
   turn+=(u*cos(p[6])-v*sin(p[6]))/(hypot(u,v)||1)
 }
 return {hunter,count,mouth,nearest,clear:closest,alignment:hypot(ax,az)/count,rotation:abs(turn)/count}
}

const side=2.56
function centreOf(s){
 const records=s.made.filter(r=>r.does?.shoal)
 return [0,2].map(i=>records.reduce((sum,r)=>sum+r.at[i],0)/records.length)
}
function place(s,centre,point){
 if(point&&(point.length!==2||!point.every((v,i)=>Number.isFinite(v)&&abs(v-centre[i])<=side/2+1e-9)))return false
 return intervene('shoal',s,null,{splash:point})
}

// Only the elapsed tick and a position can cross the link. Recreate
// the throw with the camera's ordinary tools, then allow both
// histories to be edited using the live Run A / Run B controls.
export function openChase(s,request,aspect){
 if(typeof request!=='string'||request.length>60||!/^\d{1,3}(?:,\d+(?:\.\d+)?,\d+(?:\.\d+)?)?$/.test(request))return
 const [tick,...point]=request.split(',').map(Number)
 if(tick>duration*24)return
 const start=s.time
 s.time=start+impactTime
 const before={...s}
 if(!place(s,centreOf(s),point.length?point:null)){s.time=start;return}
 edited(before,s)
 s.time=start+tick/24
 replayEdits(s,s.time)
 const pair={at:start,active:'B',other:{initial:structuredClone(s.journal.initial),events:[]}}
 const rest={target:s.target.slice(),yaw:s.yaw,pitch:s.pitch,focus:s.focus}
 Object.assign(s,frameTrout(s,aspect))
 return {pair,rest}
}

export async function chasePair(observe){
 const source=await startingScene(findScene('shoal'))
 const start=source.time
 const centre=centreOf(source)
 const water=new Float32Array(2360)
 packWater(source,water)
 const waves={amplitude:impactPacket(source),k:water[waterOffset+8],omega:water[waterOffset+9],group:water[waterOffset+10]}
 function run(s){
   const trial=observe?.(start)
   const sample=shoalHistory(s,start,start+duration,trial)
   const at=seconds=>sample(start+min(duration,max(0,seconds)))
   if(trial)at.signals=trial.signals
   return at
 }
 const calm=run(source)
 function splash(point){
   // The school name keys its history. Keep the two runs resident
   // at once without altering animal IDs, positions or random seeds.
   const s=structuredClone(source)
   for(const r of s.made)if(r.does?.shoal)r.does.shoal='comparison'
   s.time=start+impactTime
   if(!place(s,centre,point))return null
   const [x,z]=waterImpacts(s).at(-1)
   return {at:run(s),point:[x-(s.ox||0),z-(s.oz||0)]}
 }
 return {side,centre,calm,splash,waves}
}

