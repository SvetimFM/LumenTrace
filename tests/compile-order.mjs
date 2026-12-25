// A driver that has never seen the kernels needs minutes for them. So the page asks for
// one thing after the other: what paints, then the kernel of the view that somebody has,
// and what somebody may want later only when nothing else is on its way.
import assert from 'node:assert/strict'
import {studio} from './frame-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
const W=320,H=200
const {tracer,hold,asked,problems,tick,visit}=await studio({W,H,backend:'null'})
const gate=()=>{let open;const kept=new Promise(resolve=>open=resolve);return {kept,open}}
const count=name=>asked.filter(label=>label.includes(name)).length
const until=async(name,n=1)=>{for(let i=0;count(name)<n;i++){assert(i<4000,`${name} is never asked for`);await tick()}}
const calm=async()=>{for(let i=0;i<60;i++)await tick()}
const {home,city}=await visit('paris','Étoile',15,false)
const {geometry,params,dynamic}=sceneFrame(home,{city,aspect:W/H,quick:true})
const paint=gate(),street=gate(),planet=gate()
hold(/sight . paint/,paint.kept)
assert(tracer.compiling(geometry,params,dynamic));tracer.prewarm('habitat')
await until('sight / paint');await calm()
assert.equal(count('viewfinder / main'),0,'The kernel of the street shares the driver with its painter')
assert.equal(count('habitat / main'),0,'A guess shares the driver with the painter')
hold(/(viewfinder|habitat) . main/,street.kept);paint.open()
await until('viewfinder / main');await calm()
assert.equal(count('habitat / main'),0,'A guess shares the driver with the kernel of the street')
assert.equal(tracer.painting(geometry,params,dynamic),true)
// Where somebody goes meanwhile is no guess any more, and does not wait.
const {generate}=await import('../dist/world.js'),small=sceneFrame(generate(1,2919),{aspect:W/H,quick:true})
const own=tracer.compiling(small.geometry,small.params);assert(own)
await own;assert.equal(tracer.compiling(small.geometry,small.params),null,'Another place waits for the street')
assert.equal(count('habitat / main'),0)
hold(/habitat . main/,planet.kept);street.open()
await until('habitat / main');assert.equal(tracer.compiling(geometry,params,dynamic),null)
planet.open();await tracer.prewarm('habitat')
assert.deepEqual(problems,[])
console.log('First what paints, then the kernel of the place, then the guesses')
process.exit(0)
