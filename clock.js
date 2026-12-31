import {environment} from './environments.js?v=a24778a34563'
import {falls,follow} from './made.js?v=a24778a34563'
import {replayEdits} from './world-edits.js?v=a24778a34563'
// Seconds on the world clock are independent of redraws and encoding.
// The 90 Hz planting and 72 Hz silk solvers consume integer ticks. Retain
// their velocities at checkpoints and never integrate a negative interval.
import {advanceGarden} from './plant-motion.js?v=a24778a34563'
import {cloth,saveFrame} from './drape.js?v=a24778a34563'
import {refreshAnchor} from './inspection.js?v=a24778a34563'

export function advanceTo(s,time,{city,side=1440,hand,advance}={}){
 if(!Number.isFinite(time))throw RangeError('Invalid world time')
 const {family}=environment(s.type)??{}
 const rule=environment(s.setupId)?.advance??advance
 if(rule)rule(s,time)
 if(family==='cloth'&&(time!==s.time||s.forces&&!s.memory)){
   cloth(s).seek(time)
 }else if(family==='garden'&&(s.forces||hand||time!==s.time)){
   advanceGarden(s,time,hand)
 }
 if(s.orbitProjection&&time!==s.time){
   // A stationary survey still samples moving weather. pose[16] is
   // the phase of the periodic cloud field at the stored timestamp.
   const {pose}=s.orbitProjection
   const drift=t=>t*(.05+(pose[31]||0))*.0008%512
   pose[16]+=drift(time)-drift(pose[30])
   pose[30]=time
 }
 s.time=time
 replayEdits(s,time)
 // Write contact events on the world before the camera takes a private
 // observation of it. Otherwise a redraw can consume an entire bounce.
 if(city&&s.type===6&&s.made?.some(falls))follow(s,city)
 if(s.specimen)s.specimen.time=time
 refreshAnchor(s)
 return s
}
// Bounded, private keyframes. Replaying an earlier time starts from its
// nearest preceding checkpoint. Camera commands never enter this cache.
export function timeline(recipe,options={}){
 const saved=[]
 const checkpoint=s=>{
   const snapshot=saveFrame(s)
   snapshot.time=s.time
   saved.push({time:s.time,snapshot})
   if(saved.length>8)saved.shift()
 }
 return time=>{
   if(!Number.isFinite(time))throw RangeError('Invalid observation time')
   let before
   for(const q of saved)if(q.time<=time&&(!before||q.time>before.time))before=q
   const s=structuredClone(before?.snapshot??recipe)
   advanceTo(s,time,options)
   if((s.type===7||s.type===10||s.setupId||options.advance)&&time>recipe.time&&
      (!before||time-before.time>=.5))checkpoint(s)
   if(s.type===10&&(time!==recipe.time||!s.memory))s.memory=cloth(s).snapshot(s)
   return s
 }
}
export function setFrame(s,base,frame,city,side){
 const {at,...settings}=frame
 const time=base.time+at
 Object.assign(s,settings)
 return advanceTo(s,time,{city,side})
}
// One animation driver. Solvers may substep, while the viewfinder can skip
// presentations. Paused shutters and hidden tabs do not accumulate time.
export function runClock({scene,active,paused,rate,step,paint}){
 let then=performance.now(),seconds=scene.time,token,stopped=false
 // A hidden page may get no animation callbacks at all. Start a
 // new interval on return, even if the browser skipped every tick.
 const reset=()=>{then=null}
 function stop(){
   if(stopped)return
   stopped=true
   document.removeEventListener('visibilitychange',reset)
   cancelAnimationFrame(token)
 }
 function update(now){
   if(stopped||!active())return stop()
   const elapsed=Math.min(.5,Math.max(0,(now-(then??now))*.001))
   then=now
   if(!document.hidden&&!paused()){
     seconds+=elapsed*rate()
     step(seconds)
     // A step can stop playback or hand the camera to a new scene.
     if(stopped||!active())return stop()
     paint()
   }
   if(!stopped)token=requestAnimationFrame(update)
 }
 document.addEventListener('visibilitychange',reset)
 token=requestAnimationFrame(update)
 return stop
}
