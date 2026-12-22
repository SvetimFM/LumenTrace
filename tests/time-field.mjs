import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {worldState,stateAt,editWorld,observe} from '../dist/observation.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {waterfrontView,sitePick} from './seattle.mjs'
import {selection,startDetail,setField} from '../dist/inspection.js'
import {resolveSite} from '../dist/surface-site.js'
import {saveFrame} from '../dist/drape.js'
for(const type of [7,10]){
 const start=saveFrame(generate(type,2417))
 const w=worldState(start)
 const t=start.time
 const pick=dt=>sceneFrame(observe(w,{time:t+dt})).dynamic
 const before=pick(0),middle=pick(.23),end=pick(.76)
 assert(before.some((x,i)=>x!==middle[i]),'solver stayed frozen for subject '+type)
 assert(middle.some((x,i)=>x!==end[i]))
 assert.deepEqual(pick(.23),middle)
 assert.deepEqual(pick(0),before)
 const changed=editWorld(w,{time:t+.1,changes:{wind:2.5}})
 assert.deepEqual(sceneFrame(observe(changed,{time:t})).dynamic,before)
 assert(sceneFrame(observe(changed,{time:t+.76})).dynamic.some((x,i)=>x!==end[i]))
}
const {g,city}=waterfrontView()
const hit=await sitePick(g,city,640,360,254,174)
startDetail(g,selection(hit),undefined,{x:254,y:174,w:640,h:360})
setField(g,.000022)
const w=worldState(g),s=stateAt(w,2.64)
assert.notDeepEqual(s.inspect.point,g.inspect.point)
assert.deepEqual(s.inspect.point,resolveSite(s,s.inspect.site))
assert.deepEqual(stateAt(w,0).inspect.point,g.inspect.point)
console.log('Simulations, edits, seeks and live tracked points agree')
