// A landmark, a furnished house and a hundred made things stand in a street that is
// already full. The buffers have room for twice what a street spends on itself, the
// kernel in C as much as the page says, and the card holds only what a scene needs.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {solidLimit,cityLimit,actorLimit,crowdLimit,sceneWords,treeWords,dynamicWords} from '../dist/budget.js'
import {attach,buildCity,cameraTree,moving,street,tree} from '../dist/streets.js'
import {engine,formats,pack} from '../dist/world.js'
const c=read('optics/street.h','utf8'),of=name=>+c.match(new RegExp('#define '+name+' (\\d+)'))[1]
assert.equal(of('SOLIDS'),solidLimit,'the kernel in C holds another number of solids')
assert.equal(of('MOVES'),actorLimit,'the kernel in C holds another number of moving parts')
assert(solidLimit-cityLimit>=24000&&actorLimit>=2*crowdLimit,'a full street leaves no room for what is made')
assert.equal(treeWords(solidLimit)+4+16*solidLimit<=sceneWords(solidLimit),true)
// A real street gives the camera. Around it stand as many solids as fit, still ones below
// moving ones, with the last of each right in front of the lens, a little apart. Both must
// be there at once: a kernel with less room writes the one over the other and says nothing.
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const s=street('tokyo','Shibuya','2026-06-14',12),city=buildCity(s)
assert((city.static.length-city.static[1])/16<=cityLimit)
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
e.upload(city.static,moving(s,city),read('dist/type.bin'));e.set(pack(s))
const looks=[[52,40],[76,40]]
function field(n,y,[a,b]){
 const ray=e.pick(a,b,128,80).ray,side=Math.ceil(Math.sqrt(n)),list=[]
 for(let i=0;i<n-1;i++)list.push([(i%side-side/2)*3,y,(Math.floor(i/side)-side/2)*3,1,.5,1,.5,1,0,.4,0,0,0,0,0,0])
 list.push([...s.target.map((v,i)=>v+2*ray[i]),1,.2,.2,.2,1,0,.4,0,0,0,0,0,0])
 return list
}
// A lens is held once by every worker. It starts small, and grows only for a fuller scene.
const size=()=>e.pixels.buffer.byteLength,before=size()
assert(before<=56*1024**2)
const n=solidLimit,full=tree(field(n,-90,looks[0])),packet=tree(field(actorLimit,-80,looks[1]),0,false,null,null,null,true)
assert.equal((full.length-full[1])/16,n);assert(full.length<=treeWords(n))
assert.equal((packet.length-packet[1])/16,actorLimit);assert(packet.length<=dynamicWords)
const order=cameraTree(full,s,formats[0],true,true)
assert(order.source.length+order.traversal.length<=sceneWords(n))
e.upload(order,packet);e.set(pack(s))
assert(size()>before,'the lens has the large rooms from the start')
assert.throws(()=>e.upload(new Float32Array(sceneWords(n)+1)),RangeError)
for(const [i,[a,b]] of looks.entries()){
 const hit=e.pick(a,b,128,80)
 assert(hit?.[1]>1.6&&hit[1]<2,`the last ${i?'moving part':'solid'} of a full scene is not in the picture: ${hit}`)
}
console.log(`${n} solids and ${actorLimit} moving parts fit, a street takes at most ${cityLimit}`)
