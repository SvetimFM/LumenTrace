// An agent asks for an elephant in a page where nobody has needed an animal yet. The kinds
// of things are loaded on demand, so nothing in this test may load them first.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street} from '../dist/streets.js'
attach('venice',JSON.parse(read(new URL('../dist/locations/venice.json',import.meta.url))))
let scene=street('venice','venice','2026-06-14',11);scene.time=0
globalThis.window=globalThis;globalThis.document??={}
const {installWebMCP}=await import('../dist/webmcp.js')
const host={ready:async()=>{},blocked:()=>"",earth:()=>null,scene:()=>scene,privateView:()=>false,size:()=>({width:960,height:640}),modify:f=>{scene=f(scene)??scene}}
installWebMCP(host)
const [x,,z]=scene.target
for(const [i,what] of ['elephant','humpback whale','cat'].entries()){
 const answer=await window.lumenMCP.callTool('lumen_edit',{action:'make',what,count:1,x:x+6*i,z:z+4})
 assert(answer.ok,what+': '+answer.error)
 assert.equal(scene.made.length,i+1);assert.match(scene.made.at(-1).what,/^animal:/,what+' became '+scene.made.at(-1).what)
}
const nobody=await window.lumenMCP.callTool('lumen_edit',{action:'make',what:'qwxzy',count:1})
assert(!nobody.ok&&scene.made.length===3,'something came of a word that means nothing')
console.log('animal-agent: ok',scene.made.map(r=>r.what).join(' '))
process.exit(0)
