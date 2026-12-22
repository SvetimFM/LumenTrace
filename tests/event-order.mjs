// Distinct editing APIs must land on one ordered timeline. A snapshot
// returned to another consumer must keep that timeline for future seeks.
import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {worldState,editWorld,stateAt,observe} from '../dist/observation.js'
import {advanceTo} from '../dist/clock.js'
import {edited} from '../dist/world-edits.js'
import {cloth,saveFrame} from '../dist/drape.js'
const original=generate(2,723)
original.time=0
const at1=edited(original,{...original,time:1,power:1.5})
const at3=edited(at1,{...structuredClone(at1),time:3,power:3})
const base=worldState(at3)
const early=editWorld(base,{time:.5,changes:{power:2.5}})
const middle=editWorld(early,{time:2,changes:{power:.25}})
const all=editWorld(middle,{time:2,changes:{power:1}})
const replay=worldState(observe(all,{time:1.25}).scene())
for(const [time,expected] of [[2.5,1],[.5,2.5],[3,3],[1.1,1.5],[0,original.power],[2,1]]){
 assert.equal(stateAt(all,time).power,expected,'event order at '+time)
 assert.equal(stateAt(replay,time).power,expected,'copy lost history at '+time)
}
assert.equal(stateAt(base,2.5).power,1.5)
assert.equal(stateAt(middle,2.5).power,.25)
assert.throws(()=>editWorld(base,{time:1,changes:{journal:{}}}))
for(const type of [7,10]){
 const moving=generate(type,927)
 moving.time=0
 advanceTo(moving,.18)
 const seed=worldState(moving)
 const time=.241
 const fresh=editWorld(seed,{time,changes:{wind:2.35}})
 advanceTo(moving,time)
 moving.wind=2.35
 advanceTo(moving,.63)
 const reload=worldState(observe(fresh,{time:.53}).scene())
 const seek=stateAt(fresh,1.44)
 const fromFuture=worldState(saveFrame(seek))
 const pose=s=>type===7?s.blooms.points:cloth(s).p
 for(const w of [fresh,reload,fromFuture]){
   assert.equal(stateAt(w,.2).wind,stateAt(seed,.2).wind)
   const s=stateAt(w,.63)
   assert.equal(s.wind,2.35)
   assert.deepEqual(pose(s),pose(moving))
 }
}
console.log('Editor, scheduled and copied checkpoints preserve one event order, including wind impulses.')
