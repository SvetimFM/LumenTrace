// v27 published these stops in both the camera and the automation API.
// They lower to ordinary physical camera requests. No picture is part
// of the route. Subsample and reverse lookups may occur in any order.
import assert from 'node:assert/strict'
import {forestProbe,inspectFrame} from './inspection-fixture.mjs'
import {readFileSync as read} from 'node:fs'
import {engine,generate} from '../dist/world.js'
import {selection,startDetail} from '../dist/inspection.js'
import {readSlide} from '../dist/matter.js'
import {specimenScene,specimenInfo} from '../dist/specimen.js'
import {scaleStopsFor,checkScale,framePosition,scalePath} from '../dist/scale-path.js'
const gate={width:700,height:360},frameCount=71
const forest=await forestProbe(),lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const s=forest('Bark')
inspectFrame(lens,read('dist/type.bin'),s)
const x=355,y=130,chosen=selection(lens.pick(x,y,700,360,true))
assert.equal(chosen.name,'Bark')
assert(startDetail(s,chosen,undefined,{x,y,w:700,h:360}))
const source=structuredClone(s.inspect)
const stops=scaleStopsFor(s)
assert.deepEqual(scaleStopsFor(generate(4,1558)),'camera macro slide micro nano molecule atom nucleus proton quarks limit'.split(' '))
assert.equal(stops[0],'earth')
const field=(camera,i)=>camera(i).inspect.field
const forward=scalePath(s,{from:'camera',to:'limit'},gate,frameCount)
const backward=scalePath(s,{from:'limit',to:'camera'},gate,frameCount)
const both=scalePath(s,{from:'camera',to:'limit',roundTrip:true},gate,2*frameCount-1)
for(let i=0;i<frameCount-1;i+=.25){
 const f=forward(i)
 assert(Math.abs(field(backward,frameCount-1-i)/f.inspect.field-1)<1e-9)
 assert(Math.abs(field(both,2*frameCount-2-i)/f.inspect.field-1)<1e-9)
 assert.equal(f.inspect.site.id,source.site.id)
 assert.equal(f.inspect.base.u,source.base.u)
 assert.equal(f.inspect.base.v,source.base.v)
 assert(field(forward,i+.25)<f.inspect.field)
}
assert.equal(field(forward,frameCount-1),5e-19)
assert.equal(field(both,frameCount-1),5e-19)
assert.equal(field(forward,0),s.inspect.base.field)
assert.deepEqual(s.inspect,source)
for(const n of [12,13,60,61])for(let i=0;i<n;i++)
 assert.equal(framePosition(i,n,true),framePosition(n-1-i,n,true))
const loop=scalePath(s,{from:'earth',to:'limit',loop:true},gate,72)
assert.deepEqual(loop(0),loop(72))
assert.equal(loop(0).target[1],13500000)
assert.equal(field(loop,36),5e-19)
// Loops saved before the zoom went past the quarks keep their own end.
assert(Math.abs(field(scalePath(s,{from:'earth',to:'quarks',loop:true},gate,72),36)/6.5e-16-1)<1e-12)
for(const [from,to] of [['camera','camera'],['slide','bad']])
 assert.throws(()=>checkScale(s,{scale:{from,to}},gate,60))
assert.throws(()=>checkScale(s,{scale:{from:'macro',to:'slide'},keyframes:[]},gate,60))
const m=readSlide('https://example.org/drop.html?slide=6&seed=8322&scale=atom')
const state=specimenScene(m)
const take=scalePath(state,{from:'current',to:'limit'},gate,12)
const ar=gate.width/gate.height
for(const [i,w] of [[0,specimenInfo(m,ar).field],[11,5e-19]]){
 assert(Math.abs(specimenInfo(take(i).specimen,ar).field/w-1)<1e-9)
}
console.log('Published stops, lock, reverse, continuous orbital loop and current slide passed.')
