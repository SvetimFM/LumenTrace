import assert from 'node:assert/strict'
import {FilmBudget,passes} from '../dist/transport.js'
import {Darkroom} from '../dist/darkroom.js'
import {readFileSync as read} from 'node:fs'
import {generate,engine} from '../dist/world.js'

const budget=new FilmBudget({min:8192,max:65536,pixels:32768,ms:40})
for(const [w,h] of [[1280,720],[320,780],[12000,1],[1,12000],[140,144],[1,1]]){
 const [x,y]=budget.grid(w,h)
 assert(x*y<=budget.pixels&&x>=1&&y>=1&&x<=w&&y<=h)
}
for(let i=0;i<10;i++)budget.record(budget.pixels,10000)
assert.equal(budget.pixels,8192)
for(let i=0;i<10;i++)budget.record(budget.pixels,1)
assert.equal(budget.pixels,65536)
assert.throws(()=>budget.grid(0,0))
assert.throws(()=>[...passes(8,0)])
for(const n of [1,2,4,7,17,4096]){
 let k=0
 const plan=[...passes(n,()=>1+(k++%16))]
 assert.equal(plan.filter(p=>p.first).length,1)
 assert.equal(plan.filter(p=>p.last).length,1)
 assert.deepEqual(plan.flatMap(p=>Array.from({length:p.count},(_,i)=>p.sample+i)),Array.from({length:n},(_,i)=>i))
}
// A delayed device completion must not start more work under a different
// instrument. Closing two overlapping views in either order resumes once.
globalThis.devicePixelRatio=1
const camera=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const room=new Darkroom({clientWidth:64,clientHeight:48,getContext:()=>({})},()=>{})
const emitted=[]
let finish
const gpu={canPresent:true,label:'test',async live(geo,dyn,p,w,h,s,i){
 emitted.push([s.seed,i])
 if(emitted.length===1)await new Promise(ok=>finish=ok)
}}
Object.assign(room,{camera,live:{hidden:true},gpu,detail:'native',still:2})
room.update(generate(0,111))
const orbit=room.cover(),slide=room.cover()
room.update(generate(0,222))
finish()
const flush=()=>new Promise(ok=>setImmediate(ok))
await flush()
orbit();orbit();await flush()
assert.deepEqual(emitted,[[111,-1]])
slide();slide();await flush()
assert.deepEqual(emitted,[[111,-1],[222,-1],[222,0],[222,1]])
assert(!room.busy)
// If the owner disappears during a pause, leave the visible film alone
// until resume. The new device must start at zero, with the same request.
room.refine({action:'start',samples:3,x:.74,y:.54})
room.refine({action:'pause'})
await flush()
assert.equal(room.refine().status,'paused')
const count=emitted.length
const held=room.goal
gpu.lost=true
room.redisplay()
const nextDevice=[]
room.gpu={...gpu,lost:false,async live(geo,dyn,p,w,h,s,i){nextDevice.push([s.seed,i])}}
room.redisplay()
await flush()
assert.equal(emitted.length,count)
assert.equal(room.goal,held)
assert.equal(room.refine().samples,1)
assert.deepEqual(nextDevice,[])
room.refine({action:'resume'})
await flush()
assert.deepEqual(nextDevice,[[222,-1],[222,0],[222,1],[222,2]])
assert.equal(room.refine().region.x,.74)
assert.equal(room.refine().status,'complete')
assert(!room.busy)
console.log('Adaptive film budgets, batch boundaries, hidden views and latest-pose recovery passed.')
