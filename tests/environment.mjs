// An authored environment can supply data and deterministic motion.
// It has no film, backend, pixel density, callback or special camera.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {registerEnvironment,environment,observe,worldState} from '../dist/observation.js'
import {generate,engine,object} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {addressHit} from '../dist/surface-site.js'
import {here} from '../dist/continuum.js'
const type=174
const spec={
 type,initial:seed=>({...generate(2,seed),target:[0,1,0],yaw:0,pitch:0,lens:50,optic:0,focus:1.7,distance:2}),
 geometry:seed=>[object(0,1,0,.3,0,'Gold')],
 advance(s,time){s.objects[0].x=.02*Math.sin(time)},
 materials:{Gold:{mode:2,material:5}}
}
for(const key of ['render','camera','scheduler','live','film','worker','preview','capture','encode']){
 assert.throws(()=>registerEnvironment({...spec,[key]:()=>{}}))
}
assert.throws(()=>registerEnvironment({...spec,type:6}))
registerEnvironment(spec)
assert.throws(()=>registerEnvironment(spec))
for(let id=0;id<=13;id++){
 const setup=environment(id)
 assert.equal(setup.type,id)
 assert(Object.isFrozen(setup))
}
const s=generate(type,8322)
assert.equal(s.type,2)
assert.notDeepEqual(here(s).path,here(generate(2,8322)).path)
const world=worldState(s)
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
function pose(time,samples){
 const req=observe(world,{time,samples,aspect:1.5})
 const {geometry,dynamic,params}=sceneFrame(req)
 lens.upload(geometry,dynamic);lens.set(params)
 const hit=lens.pick(60,40,120,80),site=addressHit(req.scene(),hit)
 assert.equal(hit[0],0)
 assert.equal(site.material,5)
 const film=lens.batch(120,80,0,80,0,2)
 assert(film.some(x=>x>0))
 return {params,film,site}
}
const a=pose(.05,1),b=pose(1.05,4)
assert.notDeepEqual(a.film,b.film)
assert.equal(a.site.entity,b.site.entity)
assert.deepEqual(pose(.05,32),a)
console.log('All 14 built-ins and registered data use the production frame and lens')
