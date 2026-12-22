import assert from 'node:assert/strict'
import {editStage,describeStage} from '../dist/agent-stage.js'
import {generate} from '../dist/world.js'
import {visitStore} from '../dist/world-edits.js'
import {here} from '../dist/continuum.js'
import {worldState,stateAt,observe} from '../dist/observation.js'
import {mountWindow} from '../dist/window-frame.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {waterfrontView} from './seattle.mjs'
import {linkTo,restoreLink} from '../dist/share.js'
import {beads,tracks} from '../dist/meniscus.js'
const view={width:640,height:360}
const {g,city}=waterfrontView({time:2.4})
const add=editStage(g,{action:'add',material:'Gold',glow:3,text:'R',depth:1.2},view)
const update=editStage({...add,time:3},{action:'update',id:0,glow:7},view)
const w=worldState(update)
assert.equal(stateAt(w,1).objects.length,0,'future edit leaked into an earlier frame')
assert.equal(stateAt(w,2.9).objects[0].glowPower,3)
assert.equal(stateAt(w,3).objects[0].glowPower,7)
assert.equal(stateAt(w,4).objects[0].entity,stateAt(w,2.9).objects[0].entity)
const gone=editStage({...update,time:4},{action:'remove',id:0},view)
const another=editStage({...gone,time:5},{action:'add',depth:2,material:'Light'},view)
assert.equal(another.objects.length,1)
assert.notEqual(another.objects[0].entity,update.objects[0].entity)
const restored=worldState(structuredClone(another))
assert.equal(stateAt(restored,4.5).objects.length,0)
assert.deepEqual(stateAt(restored,3).objects,update.objects)
assert.equal(stateAt(restored,5).objects[0].material,'Light')
const visits=visitStore(2)
visits.remember({scene:another,geo:city},here(g))
for(let k=0;k<50;k++){
 const scene=generate(0,1+k)
 visits.remember({scene},here(scene))
}
const reloaded=visits.get(here(g))
assert.equal(reloaded.geo,null)
assert.deepEqual(stateAt(worldState(reloaded.scene),3).objects,update.objects)
const pane=mountWindow({...generate(13,180),density:0},update,city)
assert.equal(observe(pane).frame.time,3)
assert.equal(sceneFrame(pane).params[38],3)
assert.equal(describeStage(pane,view).objects[0].glow,7)
const dim=editStage({...pane,time:3.1},{action:'update',id:0,glow:1},view)
assert.equal(dim.paneSite.objects[0].glowPower,1)
assert.equal(describeStage(stateAt(worldState(dim),3.01),view).objects[0].glow,7)
assert.equal(describeStage(stateAt(worldState(dim),4),view).objects[0].glow,1)
assert.equal(restoreLink(pane,new URL(linkTo(dim,'https://lumen.example')).hash).paneSite.objects[0].glowPower,1)
const a={...dim,time:24,density:.1},b=beads(a),early=beads({...a,time:23})
assert.notDeepEqual(b,early,'a still advancing clock froze all droplet motion')
assert.deepEqual(beads(a),b)
assert.deepEqual(tracks(b),tracks(beads(a)))
assert.equal(sceneFrame(a).params[38],24)
console.log('Editing, replay, persistent IDs, pane time, cross-frame propagation and link restore passed')
