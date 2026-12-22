import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,pack,engine} from '../dist/world.js'
import {waterAt} from '../dist/water.js'
import {splashAt,waterReading} from '../dist/impacts.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {cameraPatch,describeCamera,pathFor,motionKeys} from '../dist/agent-camera.js'
import {addressHit,resolveSupport} from '../dist/surface-site.js'
import {selection,startDetail} from '../dist/inspection.js'
import {edited,replayEdits,districtEdits,installEdits} from '../dist/world-edits.js'
import {street,attach} from '../dist/streets.js'
import {waterOffset,waterWords} from '../dist/practical.js'
const base='https://example.test/lumen/'
const state=s=>pack(s).slice(waterOffset,waterOffset+waterWords)
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const s=Object.assign(generate(4,1558),{wind:0,time:.5})
e.set(pack(s))
const picked=e.pick(41,20,160,90,true)
assert.equal(picked[0],-1)
assert.equal(waterReading(s,null),null)
assert.equal(waterReading(s,picked).displacement,0)
const old=structuredClone(s)
splashAt(s,picked)
edited(old,s)
assert.equal(s.ripples.length,1)
const first={...s,time:.7}
const next=structuredClone(first)
splashAt(next,picked,.72)
edited(first,next)
assert.equal(next.ripples.length,2)
const revisit=structuredClone(next)
replayEdits(revisit,.6)
assert.deepEqual(revisit.ripples,first.ripples)
replayEdits(revisit,.27)
assert.deepEqual(state({...revisit,time:.27}),state({...old,time:.27}))
replayEdits(revisit,1.3)
assert.deepEqual(state(revisit),state(next))
const url=linkTo(next,base)
assert(url)
const from=restoreLink(generate(4,1558),new URL(url).hash)
assert.deepEqual(from.ripples,next.ripples)
assert.deepEqual(state(from),state(next))
const legacy=restoreLink(generate(4,1558),new URL(linkTo({...old,ripple:next.ripples[0].slice(0,3)},base)).hash)
assert.deepEqual(state(legacy),state(s))
assert(!linkTo({...next,privatePin:true},base))
const record=JSON.parse(atob(new URL(url).hash.slice(3).replaceAll('-','+').replaceAll('_','/')))
record[13]=Array(150).fill([0,0,8,1])
const clean=generate(4,1558)
assert.equal(restoreLink(clean,'#v='+btoa(JSON.stringify(record))),clean)
// Follow the sheet into detail and reopen on the same moving support.
e.set(pack(next))
const h=e.pick(41,20,160,90,true)
const site=addressHit(next,h)
assert(site.water)
startDetail(next,selection(h),undefined,{x:41,y:20,w:160,h:90})
const detail=linkTo(next,base)
assert(detail)
const close=restoreLink(generate(4,1558),new URL(detail).hash)
assert.equal(close.inspect.site.water,true)
assert.equal(close.inspect.site.id,next.inspect.site.id)
close.time+=.27
const [x,y,z]=resolveSupport(close,close.inspect.site)
assert(Math.abs(waterAt(close,x,z).height-y)<1e-8)
assert.equal(motionKeys.poolDepth.maximum,.62)
assert.equal(cameraPatch(old,{poolDepth:.17}).poolDepth,.17)
assert.throws(()=>cameraPatch(generate(0,8322),{poolDepth:.17}))
assert.throws(()=>splashAt(s,[1,1,0,0,0,0]))
attach('shore',{lat:48,lon:-122,green:[],buildings:[],roads:[],water:[['bay',[-3,2,3,2,3,4,-3,4]]]})
const c={...street('shore','Bay'),ox:192,oz:-384}
assert.equal(describeCamera(c).waves,1)
assert.equal(pathFor(c,false,{duration:2,keyframes:[{at:2,waves:0}]},3)(1).waves,.5)
splashAt(c,[-4,1,1.25,.004,2.5,4])
assert.deepEqual(c.ripples[0],[193.25,-381.5,c.time,1])
const shifted=installEdits({...c,ox:0,oz:0,ripples:[]},districtEdits(c))
assert.deepEqual(waterAt(shifted,193.25,-381.5,.31),waterAt(c,1.25,2.5,.31))
console.log('Timed impulses, camera tracks, saved detail, invalid data and shifted origins passed')
