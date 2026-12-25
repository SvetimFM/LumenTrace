// Entering structure at a surface must not load a new parent query.
// Check the production selector for every binding layout. The separate
// opaque specimen has only the section buffer at and below 450 nm. From
// 22 um down an electron beam forms the whole picture, and there the probe
// needs neither the parent nor the drawings.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import * as gpu from '../dist/gpu.js'
import {sectionEntrance} from '../dist/matter-depth.js'
import {packProbe} from '../dist/probe.js'
import {drawing} from '../dist/transport.js'
const source=read('dist/gpu.js','utf8')
assert(!source.includes("'probe-'"),'device recompiles its parent at the first local section')
assert(!source.includes('sphereQuery('),'An orbit must use the ground pipeline')
// Both kernels ask the same question at run time before they draw. A pipeline
// that holds only the stub must never hear yes.
const shader=read('dist/rays.wgsl','utf8'),drawings=read('dist/drawing.wgsl','utf8')
const question=read('optics/sections.h','utf8').match(/hasProbe\(void\)\{[^]*?return ([^;]+);/)[1]
assert(shader.includes('if(segment==0&&'+question.replaceAll('in[','u[').replace(/([<>=])(\d+)/g,'$1$2.')+'){'),'the kernels disagree on when to draw')
const draws=Function('p','nm','return '+question.replaceAll('in[','p['))
const queries=new Set()
for(const [world,type,file] of [
 [null,2,'studio'],[{},6,'viewfinder'],[{planet:{}},12,'viewfinder'],[{planet:{},detail:true},6,'habitat'],[{planet:{},window:'Seattle',detail:true},13,'rain-district'],[{detail:true},7,'habitat'],
 [{},8,'subject'],[{},13,'rain-glass'],[{window:true},13,'rain-district'],[{},11,'objective']
]){
 const p=new Float32Array(1408)
 p[1]=type;p[1324]=type===11?11:0;p[1327]=sectionEntrance
 for(const beam of [0,1])for(const nm of [0,2*sectionEntrance,sectionEntrance,22001,21999,.9*sectionEntrance,650,451,450,1,.00000065,5e-10,450,451,650,1e8]){
   p[1280]=nm/1e9;p.fill(0,1372,1386)
   packProbe(p,{model:!beam})
   const name=gpu.queryFor(world,p)
   assert.equal(name,!nm?file:beam?nm<=22000?'probe':file:nm<=450?'section':file)
   if(draws(p,Math.fround(p[1280]*1e9)))assert(drawing(p),name+' has nothing to draw at '+nm+' nm')
   queries.add(name)
 }
}
assert.equal(queries.size,9)
// Only the Model switch pays for the drawings. The shared prefix of every
// other pipeline has their stub, and both spell each query once.
const drawn=gpu.withDrawing(shader,drawings)
for(const [name,plain] of [['nanoSurface',0],['probeResponse',1]]){
 const count=text=>text.split('fn '+name+'(').length-1
 assert.equal(count(shader),plain,name+' in the shared prefix')
 assert.equal(count(drawn),1,name+' with drawings')
}
assert(drawings.length>9000&&!drawn.includes('drawing stub'))
// What a substance is made of comes with a close-up, never with a street.
const levels=read('dist/micro.wgsl','utf8'),levelled=gpu.withLadder(shader,levels)
assert(!shader.includes('fn ladderRung(')&&!drawn.includes('fn ladderRung('),'every kernel pays for the ladders')
for(const name of ['ladderRung','ladderForm','groundNoise'])assert.equal(levelled.split('fn '+name+'(').length-1,1,name+' with a ladder')
assert.equal(gpu.partsOf(Object.assign(new Float32Array(1408),{1314:0})),'')
assert.equal(gpu.partsOf(Object.assign(new Float32Array(1408),{1314:1408})),'micro')
console.log('Seven optical binding layouts retain their pipelines through the entrance to microscopy')

// The driver copies a function into every place that calls it. Nothing in a kernel
// is as heavy as the walk through the city, so the places that start one decide how
// long a first visit waits: each costs about a twentieth of the whole. Ask for the sun
// and for the lamps in one place, whatever the ray has met.
function copies(code,entry){
 const body={}
 code=code.replace(/\/\/[^\n]*/g,'')
 for(const m of code.matchAll(/\bfn (\w+)\(/g)){
   const start=code.indexOf('{',m.index);let end=start+1
   for(let open=1;open;end++)open+=(code[end]==='{')-(code[end]==='}')
   body[m[1]]=code.slice(start,end)
 }
 const calls=name=>[...body[name].matchAll(/\b(\w+)\(/g)].map(m=>m[1]).filter(f=>f in body)
 const order=[],visit=name=>{if(!order.includes(name)){calls(name).forEach(visit);order.push(name)}}
 visit(entry)
 const count={[entry]:1}
 for(const name of order.reverse())for(const f of calls(name))count[f]=(count[f]||0)+count[name]
 return count
}
const kernel=name=>shader+read('dist/'+name+'.wgsl','utf8'),sight=read('dist/sight.wgsl','utf8')
// Clouds, far country, bark and wings ask one large function several times in a row.
// A loop with one call in it does the same sums from a single copy.
// Not around the depth of bark: Apple's compiler unrolls that loop in every place and runs
// out of memory (tests/dawn.mjs on a Mac), so there the four calls stay four.
const far={planetCover:5,planetCloud:5,cloudOpacity:4,landOctaves:8,sky:1,countryLook:2}
for(const [name,code,entry,most] of [
 // What the ray meets, the sun with the lamps, and in motion what a pane reflects.
 // The garden asks once more for its own lamps, and every drop on a window for
 // what it bends the light to.
 ['a street',kernel('viewfinder'),'main',{districtQuery:3,practicalLight:1,...far}],
 ['a garden',kernel('habitat'),'main',{districtQuery:4,practicalLight:1,subjectVisibility:2,skinThrough:0,throughDrop:0,...far,cutDepth:20,wingNoise:6}],
 ['a wet window',kernel('rain-district'),'main',{districtQuery:10,practicalLight:1}],
 ['the painter',sight,'paint',{leafQuery:2,sunThrough:1,lampGlow:1,landOctaves:6,cutDepth:10}],
 ['the globe',sight,'globe',{planetCloud:4,landOctaves:2}],
 ['the first surfaces',sight,'solid',{leafQuery:1}],
 ['water',shader,'waterRay',{hydroModes:1,hydroFinish:1}]
]){
 const count=copies(code,entry)
 for(const [f,n] of Object.entries(most))assert(!(count[f]>n),`${name} holds ${count[f]} copies of ${f}`)
 for(const f of ['frontAt','finishAt','bayRoom','shade','ownLook'])assert(!(count[f]>1),`${name} draws ${f} in ${count[f]} places`)
}
console.log('Every kernel asks the city for the sun and the lamps in one place')
