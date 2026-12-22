import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {saveFrame,cloth,buildDrape} from '../dist/drape.js'
import {touchSilk} from '../dist/nocturne.js'
import {advanceTo} from '../dist/clock.js'
import {worldState,stateAt} from '../dist/observation.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {plantedScene,leaveBed} from '../dist/light-field.js'
import {waterfrontView} from './seattle.mjs'
import {linkTo,restoreLink} from '../dist/share.js'

const proof=(a,b,name)=>{
 assert.equal(a.time,b.time,name+' changed the shutter time')
 const [x,y]=[a,b].map(s=>s.type===10?buildDrape(s).dynamic:s.blooms.points)
 assert.equal(x.length,y.length)
 const diff=x.findIndex((v,i)=>v!==y[i])
 assert.equal(diff,-1,name+' moved vertex component '+diff+' by '+(x[diff]-y[diff]))
 if(a.type===10){
   assert.deepEqual(cloth(a).prev,cloth(b).prev)
   assert.deepEqual(a.rings,b.rings)
 }else assert.deepEqual(a.blooms.prev,b.blooms.prev)
}
const save=s=>{
 const url=new URL(linkTo(s,'https://lumen.example/'))
 return restoreLink(generate(s.type,s.seed),url.hash)
}
for(const type of [10,7]){
 const s=generate(type,14032)
 s.shutter=1.3
 const t=s.time,view=worldState(s)
 assert.equal(s.time,t,'Opening the shutter advanced simulation time')
 const clean=stateAt(view,t+.26)
 advanceTo(s,t+.26)
 proof(s,clean,'cold and warm visit')
 if(type===10){
   const hand=touchSilk(s,900,500,495,300)
   assert.equal(hand.kind,'silk')
   hand.move(-12,70)
   advanceTo(s,t+.32)
   hand.move(42,-40)
   advanceTo(s,t+.46)
   hand.release()
   cloth(s).splash(s,.44,.1,1.3)
   cloth(s).burst(1.17)
   s.wind=1.26;s.pin=2
 }else{
   s.blooms.gust=.75
   const hand={i:2,goal:[-.26,.31,.1]}
   advanceTo(s,t+.32,{hand})
   hand.goal[1]=.47
   advanceTo(s,t+.46,{hand})
   s.wind=1.26
 }
 advanceTo(s,t+.67)
 const checkpoint=saveFrame(s)
 advanceTo(s,t+1.96)
 const scene=worldState(s)
 proof(clean,stateAt(scene,t+.26),'reverse past the gesture')
 proof(checkpoint,stateAt(scene,t+.67),'reverse across gust')
 proof(s,stateAt(scene,t+1.96),'saved pose')
 const linked=save(s)
 proof(s,linked,'reload')
 proof(checkpoint,stateAt(worldState(linked),t+.67),'replay after reload')
 const seek=stateAt(scene,t+.13)
 advanceTo(seek,s.time)
 proof(s,seek,'replay gestures')
 assert.equal(cameraPatch(s,{time:t+.67}).time,t+.67)
 const forward=worldState(checkpoint)
 // Probe in a different order. A checkpoint inside a long shutter must
 // retain the exact poses and velocities sampled before it.
 stateAt(forward,t+1.4)
 proof(s,stateAt(forward,s.time),'recent checkpoint')
 proof(s,stateAt(worldState(checkpoint),s.time),'direct')
}
const {g,city}=waterfrontView()
const patch=city.habitat.patches.find(p=>p.waterfront)
const study=plantedScene(g,patch)
study.blooms.gust=1.125
advanceTo(study,.427,{hand:{i:0,goal:[-.132,.051,.11]}})
advanceTo(study,.476)
leaveBed(g,study)
g.time=1.003
advanceTo(study,g.time)
proof(study,plantedScene(g,patch),'district after navigation')
g.time=.245
proof(stateAt(worldState(study),g.time),plantedScene(g,patch),'reverse from district')
console.log('Solver replay, live gesture, long shutter, backward seek, checkpoints, link and district passed')
