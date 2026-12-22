import assert from 'node:assert/strict'
import {generate,object} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {observe,registerEnvironment,stateAt,worldState,editWorld} from '../dist/observation.js'
import {addressHit,resolveSite,identify,materialFor} from '../dist/surface-site.js'
import {universe,garden,bindWorld} from '../dist/continuum.js'
const base=generate(0,8322)
const original=structuredClone(base)
const a=observe(base,{aspect:1.5,side:256,samples:1})
const b=observe(base,{aspect:1.5,side:1920,samples:64})
assert.deepEqual(a.frame,b.frame)
assert.notDeepEqual(a.budget,b.budget)
assert.throws(()=>{a.frame.camera.eye[0]=1})
assert.throws(()=>registerEnvironment({type:80,render:()=>0}))
assert.throws(()=>registerEnvironment({type:81,film:()=>0}))
const world=worldState(base)
const next=editWorld(world,{time:2,changes:{wind:.42}})
assert.equal(stateAt(next,2).wind,.42)
assert.equal(stateAt(next,0).wind,base.wind)
assert.equal(stateAt(world,2).wind,base.wind)
assert.deepEqual(base,original)
base.lens=400
assert.equal(a.scene().lens,original.lens)
assert.deepEqual(sceneFrame(a).params,sceneFrame(original).params)
const s={...base,type:6,objects:[object(0,1,1,.5,0,'Gold'),object(2,1,1,.5,0,'Crystal')]}
identify(s)
const p=addressHit(s,[1,1,2,1,.5,18,0,0,-1,0])
s.objects.shift()
s.objects[0].x+=3
assert.deepEqual(resolveSite(s,p),[5,1,.5])
assert.equal(addressHit(s,[0,1,5,1,.5,18,0,0,-1,0]).entity,p.entity)
assert.equal(materialFor(s,[0,1,5,1,.5,18,0,0,-1,0]).material,2)
assert(materialFor(base,[-4,1,0,0,0,999,0,1,0,0]).fallback)
const hit=[-4,1,4,3,2,9,0,1,0,126]
const first=addressHit({...s,ox:192},hit)
hit[2]+=192
assert.deepEqual(addressHit(s,hit).id,first.id)
const w=garden(universe(8322))
const flower=bindWorld(generate(7,w.seed),w)
const wing=addressHit(flower,[-4,1,.01,.02,0,38,0,0,1,0,.52,-1.85])
const rest=resolveSite(flower,wing)
assert(Math.hypot(...rest.map((x,i)=>x-[.01,.02,0][i]))<1e-8)
assert.notDeepEqual(resolveSite({...flower,time:2.8},wing),rest)
assert.deepEqual(resolveSite(flower,wing),rest)
console.log('Immutable frame, time-indexed edits, identity, rebase and moving wing passed')
