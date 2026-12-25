// The kernel that traces a street takes a minute to compile on a device that has
// never seen it. The view must not wait for that: it is painted until the first
// rays arrive, at rest as well as in motion, and then becomes an exposure.
import assert from 'node:assert/strict'
import {studio} from './frame-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
const W=640,H=400
const {room,tracer,hold,asked,passes,problems,frame,tick,visit,ready,shown}=await studio({W,H,backend:process.env.DAWN_BACKEND||'null'})
let arrive;hold(/(viewfinder|habitat) . main/,new Promise(resolve=>arrive=resolve))
const {home,city}=await visit('paris','Étoile',15,false),view=yaw=>({...home,yaw:home.yaw+yaw})
const {geometry,params}=sceneFrame(home,{city,aspect:W/H,quick:true})
const pending=tracer.compiling(geometry,params);assert(pending,'The kernel was ready before it was compiled')
// What paints is on its way to the compiler together with the kernel, not after it.
const first=name=>asked.findIndex(label=>label.includes(name))
for(let i=0;i<4000&&!(first('sight')>=0&&first('/ main')>=0);i++)await tick()
assert(first('/ main')>=0);for(const name of ['recall','motion','persist'])assert(first(name)>=0&&first(name)<first('/ main'),`${name} is not asked for before the kernel`)
assert(first('sight / paint')>=0,'The painter waits for the kernel')
const painter=tracer.painting(geometry,params);assert(painter)
assert.equal(await painter,true);assert.equal(tracer.painting(geometry,params),true)
assert(tracer.compiling(geometry,params)===pending,'The kernel is not on its way any more')

const traced=seen=>seen.some(name=>/^(viewfinder|habitat)/.test(name)),painted=seen=>seen.filter(name=>name==='plan / assume').length
const complete=seen=>['sight / world','sight / paint','plan / choose','plan / assume','plan / compare','recall / fragment','persist / fragment','motion / fragment']
  .reduce((at,name)=>{const next=seen.indexOf(name,at);assert(next>=at,`${name} is missing in ${[...new Set(seen)]}`);return next},0)
// The page opens at rest: a picture of several frames, and nothing else yet.
let seen=await frame(view(0),false)
complete(seen);assert(!traced(seen)&&painted(seen)>=5,`${painted(seen)} painted frames at rest`)
const state=()=>{const {status,samples,backend,fallback}=room.refine();return [status,samples,backend!=='WASM',fallback]}
assert.deepEqual(state(),['rendering',0,true,''],'A painted view passes for a finished exposure')
// Motion, frame by frame, from one memory.
for(let i=1;i<6;i++){
  seen=await frame(view(.002*i));complete(seen)
  assert(!traced(seen)&&painted(seen)===1&&room.packed[1019]&1024&&room.packed[1039]===1,'A painted frame starts from nothing')
  assert.equal(room.packed[1138],0,'Rays that nobody traced tell of the light')
}
const {pixels}=Object.assign(room.rays,{pixels:20000})
for(let i=0;i<20;i++)await frame(view(.02+.002*i))
assert.equal(room.rays.pixels,pixels,'Frames without rays say nothing about the time that a ray takes')
seen=await frame(view(.06),false);assert(!traced(seen)&&painted(seen)>=5)
const before=await shown()
// The kernel arrives while nobody touches the camera. The view goes on by itself.
passes.length=0;arrive()
for(const begin=performance.now();state()[0]!=='idle'||state()[1]<10;await tick()){
  assert(performance.now()-begin<300000,'The exposure never started');assert.deepEqual(problems,[]);assert(!room.reason,room.reason)
}
seen=passes.map(name=>String(name).replace('Lumen · ',''))
assert(traced(seen)&&seen.includes('present')&&!seen.includes('plan / assume'),'No exposure followed: '+[...new Set(seen)])
if(process.env.DAWN_BACKEND==='metal'){
  // It is the same picture, only better.
  const after=await shown();let sum=0;for(let i=0;i<before.length;i++)if(i%4<3)sum+=(before[i]-after[i])**2
  const db=10*Math.log10(255**2/(sum/(3*W*H)));console.log('The painted view and the exposure differ by',db.toFixed(1),'dB');assert(db>27)
}
// From here on every frame is traced, and what was assumed does not count.
seen=await frame(view(.061));assert(traced(seen)&&!painted(seen)&&!(room.packed[1019]&1024)&&room.packed[1039]===1&&room.packed[1138]===1)
assert.equal(tracer.compiling(geometry,params),null)
// Small worlds are lit by rays alone. They wait for their kernel.
const {generate}=await import('../dist/world.js'),small=generate(1,2919)
const packet=sceneFrame(small,{aspect:W/H,quick:true});assert.equal(tracer.painting(packet.geometry,packet.params),null)
console.log('A first visit is painted until its kernel is compiled, then exposed.')
process.exit(0)
