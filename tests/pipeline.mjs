// Entering structure at a surface must not load a new parent query.
// Check the production selector for every binding layout. The separate
// opaque specimen has only the section buffer at and below 450 nm.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import * as gpu from '../dist/gpu.js'
import {sectionEntrance} from '../dist/matter-depth.js'
const source=read('dist/gpu.js','utf8')
assert(!source.includes("'probe-'"),'device recompiles its parent at the first local section')
assert(!source.includes('sphereQuery('),'An orbit must use the ground pipeline')
const queries=new Set()
for(const [world,type,file] of [
 [null,2,'studio'],[{},6,'viewfinder'],[{planet:{}},12,'viewfinder'],[{planet:{},detail:true},6,'habitat'],[{planet:{},window:'Seattle',detail:true},13,'rain-district'],[{detail:true},7,'habitat'],
 [{},8,'subject'],[{},13,'rain-glass'],[{window:true},13,'rain-district'],[{},11,'objective']
]){
 const p=new Float32Array(1408)
 p[1]=type;p[1324]=type===11?11:0;p[1327]=sectionEntrance
 for(const nm of [0,2*sectionEntrance,sectionEntrance,.9*sectionEntrance,650,451,450,1,.00000065,450,451,650,1e8]){
   p[1280]=nm/1e9
   const name=gpu.queryFor(world,p)
   assert.equal(name,nm&&nm<=450?'section':file)
   queries.add(name)
 }
}
assert.equal(queries.size,8)
const shader=read('dist/rays.wgsl','utf8')
assert.equal((shader.match(/fn nanoSurface\(/g)||[]).length,1)
assert.equal((shader.match(/fn probeResponse\(/g)||[]).length,1)
console.log('Seven optical binding layouts retain their pipelines through the entrance to microscopy')
