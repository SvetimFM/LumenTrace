// A public truck moves several tiles through an authored landscape and
// reverses. Check a live, streamed reference and a seek from either side.
import assert from 'node:assert/strict'
import {places} from '../dist/streets.js'
import {here} from '../dist/continuum.js'
import {edited,replayEdits} from '../dist/world-edits.js'
import {fieldDestination,advance,scheduled,takeMesh} from '../dist/stream.js'
import {object} from '../dist/world.js'
import {captureTrack,frameSampler} from '../dist/track.js'
import {resolveDistrict} from '../dist/stream.js'
const start=await fieldDestination('quay',8322,'2026-07-05',17)
const city=takeMesh(start),map=places.get(start.key)
const positions=[4,205,397,606,786,989,1182,-407,-199,130,4]
const op=object(4,1,70,.12,.1,'Gold')
op.entity=81
Object.assign(start,{target:[4,1.64,68],time:4,objects:[]})
const empty=structuredClone(start)
start.objects.push(op)
edited(empty,start)
const live=structuredClone(start)
const keys=[]
for(let i=1;i<=6;i++){
   live.target[0]=positions[i]-(live.ox||0)
   advance(live)
   await scheduled(live).ready
   assert(advance(live))
   const x=live.ox
   assert.equal(x,192*i)
   replayEdits(live,2)
   assert.equal(live.objects.length,0)
   replayEdits(live,8)
   assert.equal(live.objects[0].x+x,4,'seek moved an authored object after rebase')
   keys[i]=live.key
}
const gate={width:320,height:180}
const frames=positions.length
const plan={duration:frames-1,fps:1,speed:0,easing:'linear',
  keyframes:positions.map((x,at)=>({at,position:[x,1.64,68]}))}
const film={side:960,ground:{city,map}},signal=AbortSignal.timeout(60000)
const sample=frameSampler({room:{scene:start},base:start,film,signal,frames,fps:1,
    ...captureTrack(start,plan,frames,gate)})
const prior=new Map()
for(const i of [6,1,2,6,4,3,1,0,8,7,5,9,10,2,1,6]){
 const {scene:s,city:c,ground}=await sample(i)
 const x=positions[i]
 assert.equal(s.target[0]+(s.ox||0),x)
 assert(Math.abs(s.target[0])<196,'Offline film stayed on the original empty tile at '+x)
 if(keys[i])assert.equal(s.key,keys[i])
 assert.equal(s.objects[0].x+(s.ox||0),4)
 assert.equal(here(s).seed,here(start).seed)
 const fine=await resolveDistrict(s,c,signal,ground)
 assert.equal(fine.key,s.key)
 const id=[s.key,fine.view.key,fine.stats.footprints]
 assert(id[2]>0)
 if(prior.has(x))assert.deepEqual(id,prior.get(x))
 prior.set(x,id)
}
assert.equal(start.ox,0)
assert.equal(start.objects[0].x,4)
console.log('Six live edges, off-camera edit history, seven independent seeks and return to origin')
