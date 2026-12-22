// Traffic has a map and a clock, never an observer. Checkpoints are
// integer times on a fixed lattice. A fractional shutter integrates the
// last short interval in a scratch state, so its history cannot reach
// the next frame. Reuse across chart detail changes is keyed by map.
import {resolveTraffic} from './traffic.js?v=2dd5bd0e76d4'
import {circulate} from './circulation.js?v=2dd5bd0e76d4'
import {replayEdits} from './world-edits.js?v=2dd5bd0e76d4'
import {geometryKey} from './stage.js?v=2dd5bd0e76d4'

const histories=new WeakMap()
const hz=8
const checkpointBytes=1024*1024
// Prop appearance and camera gestures are independent of collision history.
// Both frame reuse and the fixed-step solver must agree about the history,
// including obstacles removed before the current exposure.
const inputs=['objects','people','traffic','rain','walker']
function motionChanges(changes){
 const result={}
 let used=false
 for(const key of inputs)if(Object.hasOwn(changes,key)){
   result[key]=changes[key];used=true
 }
 return used?result:null
}
export function trafficState(s){
 const {key,seed,ox,oz,date,people,traffic,rain,walker,objects}=s
 const initial={key,seed,ox,oz,date,people,traffic,rain,walker,objects}
 let journal
 if(s.journal){
   const start=motionChanges(s.journal.initial)
   if(start){
     Object.assign(initial,start)
     const events=[]
     for(const event of s.journal.events){
       const changes=motionChanges(event.changes)
       if(changes)events.push({time:event.time,changes})
     }
     journal={initial:start,events}
   }
 }
 const id=JSON.stringify([key,seed,ox,oz,date,initial.people,initial.traffic,
   initial.rain,initial.walker,geometryKey(initial),journal])
 return {id,initial,journal}
}

// Preserve a coarse grid over the entire seekable interval and keep recent
// shutter ticks in the remaining slots. Doubling the spacing only discards
// existing samples. It never changes an integration step or its order.
function remember(history,tick,transit,last){
 const {ticks}=history
 const bytes=transit?.data.byteLength||0
 history.maxBytes=Math.max(bytes,history.maxBytes)
 const limit=Math.min(32,Math.floor(checkpointBytes/Math.max(1,history.maxBytes)))
 if(!limit){ticks.clear();return}
 while(history.spacing*Math.max(1,limit>>1)<last)history.spacing*=2
 const anchor=t=>t>0&&t%history.spacing===0
 if(tick!==last&&!anchor(tick)&&tick%hz)return
 ticks.set(tick,transit)
 while(ticks.size>limit){
   let victim=ticks.keys().next().value
   for(const t of ticks.keys())if(!anchor(t)&&t!==tick){victim=t;break}
   ticks.delete(victim)
 }
}
export function trafficWork(map){
 let bytes=0,steps=0,records=0
 for(const h of histories.get(map)?.values()??[]){
   steps+=h.steps
   for(const transit of h.ticks.values()){records++;bytes+=transit?.data.byteLength||0}
 }
 return {bytes,steps,records}
}
function line(map,key,city,archive){
 let charts=histories.get(map)
 if(!charts)histories.set(map,charts=new Map())
 let history=charts.get(key)
 if(!history){
   // Retain collision geometry, never the mesh or its camera traversal.
   const {routes,crosses,boundaries,water,left}=city
   const chart={routes,crosses,boundaries,water,left,static:boundaries?null:city.static}
   history={ticks:new Map(),spacing:1,maxBytes:0,...archive,steps:0,chart}
   charts.set(key,history)
   if(charts.size>4)charts.delete(charts.keys().next().value)
 }
 return history
}
// Cold links can start many seconds into the simulation. Advance the same
// solver in the district worker while the map is being built. Transfer
// only its lattice checkpoints. A warm chart or a new LOD needs no replay.
export function trafficJob(s,map){
 if(!(s.people||s.traffic)||!(s.time>=1)||!Number.isFinite(s.time))return
 const state=trafficState(s)
 if(histories.get(map)?.has(state.id))return
 return {state,time:Math.floor(s.time*hz)/hz,people:s.people,traffic:s.traffic}
}
export function prepareTraffic(job,city,sample){
 if(!city.routes?.length&&!city.crosses?.length)return
 population(job,city,sample,city,job.state)
 const {ticks,maxBytes,spacing}=histories.get(city).get(job.state.id)
 return {ticks,maxBytes,spacing}
}
export function acceptTraffic(map,job,city){
 if(city.checkpoints){
   const archive=city.checkpoints
   delete city.checkpoints
   // A pick or a more recent request may have populated this same key
   // in the meantime. Never replace its progress with an older timeline.
   line(map,job.state.id,city,archive)
 }
 return city
}

export function population(s,city,sample,map=city,state){
 if(!(s.people||s.traffic)||!city.routes.length&&!city.crosses.length)return []
 if(!Number.isFinite(s.time))throw RangeError('Invalid traffic time')
 const {id:key,initial,journal}=state??trafficState(s)
 const history=line(map,key,city)
 const {chart,ticks}=history
 const end=Math.max(0,s.time),last=Math.floor(end*hz)
 if(history.time===end)return history.poses
 let tick=-1,transit=null
 for(const [t,data] of ticks)if(t<=last&&t>tick){tick=t;transit=data}
 function solve(time){
   history.steps++
   const scene={...initial,time,transit,journal}
   if(journal)replayEdits(scene,time)
   const queue=[]
   const add=car=>(x,z,angle,seed,speed,route)=>queue.push({x,z,angle,seed,speed,car,route,id:queue.length})
   circulate(scene,chart,sample,add(false),add(true))
   const bodies=resolveTraffic(scene,chart,queue)
   transit=scene.transit
   return bodies
 }
 let poses
 while(tick<last){
   poses=solve(++tick/hz)
   remember(history,tick,transit,last)
 }
 if(!poses||tick/hz!==end)poses=solve(end)
 history.time=end;history.poses=poses
 return poses
}
