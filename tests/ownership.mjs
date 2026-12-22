// An environment owns data and queries. New worker, film, lens and
// presentation entry points require an explicit ownership review.
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
const dir=new URL('../dist/',import.meta.url)
const rules=[
 [/\b(?:followCell|wingLighting|wingProbe|wingRadiance|wingField|detailSlide|agentMicroscope)\s*\(/g,[]],
 [/\bexport function surface\(scene,hit\)/g,[]],
 [/\bmoving\([a-zA-Z]/g,['actor-frame','streets']],
 [/new Worker\(/g,['darkroom','stream','exposure']],
 [/new WebAssembly\.Instance\(/g,['lens-module']],
 [/\.(?:planetFilm|microFilm|microTrace|depthFilm|depthPrepare)\(/g,[]],
 [/\.(?:renderBatch|render)\(/g,['trace-worker','lens-module']],
 [/\.(?:batch)\(/g,['trace-worker','spot-meter']],
 [/\.photo\(/g,['exposure']],
 [/\.live\(/g,['darkroom']],
 [/new VideoEncoder\(/g,['agent-video']],
 [/\.band\(/g,['exposure']]
]
const failures=[]
// Camera altitude is a projection parameter. It cannot own a material,
// erase a mapped object or mix two separate scattering estimates.
for(const path of ['../optics/descent.h','../optics/planet-path.h','viewfinder.wgsl']){
 const source=readFileSync(new URL(path,dir),'utf8').split('// Spherical atmosphere').at(-1)
 if(/orbit\[15\]|orb\(15u\)|surveyRange\(|\bcoverage\s*=/.test(source))failures.push('camera-dependent survey '+path)
}
for(const path of ['linked.h','rain-glass.h','linked.wgsl','rain-district.wgsl']){
 const src=readFileSync(new URL('../optics/'+path,dir),'utf8')
 if(!src.includes('worldStepHit(')||src.includes('streetStepHit('))failures.push('missing parent medium '+path)
}
// Optional lattice registration used to silently fall back to an
// independently rotated model. Every fine section now has an address.
for(const path of ['../optics/sections.h','../optics/molecule.h','section.wgsl']){
 const source=readFileSync(new URL(path,dir),'utf8')
 if(/(?:in|u)\[1565\]/.test(source))failures.push('unregistered section '+path)
}
// Educational diagrams are controls and a measured sheet of light in
// the studio. A standalone diagram export would lose the whole scene.
for(const name of ['app.js','render.js','light-table.js']){
 const path=new URL(name,dir)
 if(name==='light-table.js'&&!readdirSync(dir).includes(name))continue
 const source=readFileSync(path,'utf8')
 if(/\.to(?:DataURL|Blob)\(|new Darkroom|requestAnimationFrame\(frame\)/.test(source))failures.push('lab bypass '+name)
}
if(!readFileSync(new URL('lab.html',dir),'utf8').includes('camera.js'))failures.push('lab lacks camera')
for(const name of ['lens','lens-scalar']){
 const file=readFileSync(new URL(name+'.wasm',dir))
 const symbols=WebAssembly.Module.exports(new WebAssembly.Module(file)).map(f=>f.name)
 for(const key of ['wingField','planetFilm','planetSite','microFilm','microTrace','depthFilm','depthPrepare','microscopic']){
   if(symbols.includes(key))failures.push(name+' exports '+key)
 }
}
for(const name of readdirSync(dir).filter(f=>f.endsWith('.js'))){
 const file=readFileSync(new URL(name,dir),'utf8')
 for(const [rule,owners] of rules)if(!owners.includes(name.slice(0,-3))){
   for(const match of file.matchAll(rule))failures.push(name+' '+match[0])
 }
}
assert.deepEqual(failures,[])
console.log('All production lens dispatch, worker and encoder owners accounted for')
