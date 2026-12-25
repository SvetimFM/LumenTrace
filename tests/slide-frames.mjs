// The slides under the microscope through the real controller and the real
// renderer. The GPU carves their relief itself (optics/relief.py), once for
// every change, and as fine as the screen. A zoom or a drag uses what the
// frames before have seen. By default on the null device, which only counts
// passes. DAWN_BACKEND=metal also draws: the moving picture against its
// exposure, and rows of a large photograph against the kernel.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {studio} from './frame-fixture.mjs'
import {slideAt} from './probe-fixture.mjs'
import {travelScale} from '../dist/specimen.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine,generate} from '../dist/world.js'
const backend=process.env.DAWN_BACKEND||'null',W=640,H=427,metal=backend!=='null'
const {room,tracer,frame,tick,ready,sent,shown,passes}=await studio({W,H,backend,still:metal?32:10})
let asked=0;const request=room.request;room.request=(...given)=>{asked++;return request(...given)}
const flag=bit=>!!(sent()[1019]&bit),has=(seen,part)=>seen.some(p=>p.startsWith(part)),at=(kind,width,more)=>slideAt(kind,width,{w:W,h:H,...more}).scene
const moved=(scene,...by)=>{const next=structuredClone(scene);travelScale(next.specimen,...by,W,H);return next}
// Until every pipeline is there the controller draws in simpler ways.
async function settle(scene){
  let seen;for(let i=0;i<3;i++)await ready(scene)
  for(let i=0;i<400;i++){seen=await frame(scene);await tick();if(seen.includes('persist / scan'))return seen}
  assert.fail('No picture is kept: '+seen.join(', '))
}
const inOrder=(seen,names)=>{let i=-1;for(const name of names){const j=seen.indexOf(name,i+1);assert(j>i,`${name} is missing in ${seen.join(', ')}`);i=j}}

for(const kind of [0,3,8])for(const [width,view] of [[kind===8?2e-3:1.6e-4],[1.6e-4,'model'],[4e-5],[5e-6],[1e-7]]){
  const light=width>2.2e-5||view==='model',beam=width<7e-5&&view!=='model',carved=width>5e-7,where=`slide ${kind} at ${width} m`
  let scene=at(kind,width,{view}),seen=await settle(scene)
  const kernel=[...carved?['relief']:[],...light?['objective / main']:[],...beam?['probe / beam']:[],'persist / scan','motion / fragment'];asked=0
  // One frame after the other: closer to a point, aside, and both.
  for(const by of [[.015,0,0,0,0],[.03,.2,-.1,0,0],[0,0,0,.01,.004],[-.02,-.1,.2,.02,-.01]]){
    scene=moved(scene,...by);seen=await frame(scene);inOrder(seen,kernel)
    assert(!has(seen,'iris /')&&!has(seen,'resolve /')&&!has(seen,'outline /'),`${where} is seen through the lens of a room: ${seen.join(', ')}`)
    assert(sent()[1039]===1&&sent()[1139]===1&&flag(64)&&flag(32),`${where} forgets its last frame after ${by}`)
  }
  // Light needs nothing from the processor but the packet.
  if(!beam)assert.equal(asked,0,`${where} waits for a table from the processor`)
  assert.deepEqual([room.rays.min,room.rays.max],[W*H>>4,W*H],where)
  if(carved){
    // The same slide in another light, or with another exposure, has the same
    // relief. A coarser grid of rays still sees the finest one.
    const lit=structuredClone(scene);lit.ev+=1;assert(!has(await frame(lit),'relief'),`${where} is carved again without need`)
    if(kind!==8&&light){lit.specimen.angle+=20;seen=await frame(lit);assert(!has(seen,'relief')&&sent()[1039]===0,`${where} under a turned lamp: ${seen.join(', ')}`);await frame(scene)}
    for(const share of [.5,1]){
      Object.assign(room.rays,Object.fromEntries(['min','max','pixels'].map(k=>[k,W*H*share**2|0])));await frame(moved(scene,.01,0,0,0,0));seen=await frame(scene)
      assert(Math.abs(sent()[1036]/W-share)<.03&&sent()[1148]===W&&sent()[1149]===H,`${where}: ${sent()[1036]} rays across a relief of ${sent()[1148]}`)
      assert(sent()[1039]===1&&flag(64),`${where}: another number of rays drops the memory`)
    }
  }
  // Its exposure at rest is the best start for the next frame.
  await frame(scene);seen=await frame(scene,false)
  const settled=seen.indexOf('persist / scan'),exposed=seen.indexOf('present')
  assert(settled>=0&&settled<exposed&&seen.includes('motion / carry'),`${where}: a still drops the moving picture, ${seen.join(', ')}`)
  seen=await frame(moved(scene,.004,0,0,0,0));assert(seen.includes('persist / take')&&seen.includes('persist / scan'),`${where}: the still is lost, ${seen.join(', ')}`)
  // Bubbles and cells move while time plays. Fibres and wings do not.
  scene=moved(scene,.002,0,0,0,0);await frame(scene)
  scene=structuredClone(scene);scene.time+=.03;await frame(scene)
  assert.equal(sent()[1039],+(kind!==3),`${where} while time plays`)
}
// Two slides share one table, and every other world gives its memory back.
{
  const kept=[];for(const kind of [1,2]){const seen=await settle(at(kind,1.6e-4));kept.push(tracer.memory().bufferBytes);assert(has(await frame(at(kind,1.5e-4)),'relief'))}
  const full=tracer.memory().bufferBytes,room_=generate(0,8322);assert(Math.abs(kept[0]-kept[1])<1e5)
  for(let i=0;i<3;i++)await ready(room_);await frame(room_);await frame(at(1,1.6e-4));const again=tracer.memory().bufferBytes
  await frame(room_);assert(tracer.memory().bufferBytes<again-8*(W+53)*(H+53)+1e5||full>=again,'A slide leaves its table behind')
}
// A photograph of 45 million points has a relief in several tables. Its rows
// are those of the same photograph from the processor. The first table ends
// below row 1700, and three of these bands share the second. Through a wide
// iris rays look so far aside that every band has its own. One processor core
// would take minutes for that.
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),error=[]
for(const [kind,width,tables] of [[0,1.6e-4,4],[8,1e-3,4],[4,3e-5,6]]){
  const w=8192,h=5461,rows=4,{geometry,dynamic,params}=sceneFrame(at(kind,width),{aspect:w/h,side:w})
  passes.length=0
  const film=await tracer.photo({params:params.slice()},geometry,dynamic),carved=()=>passes.filter(p=>p==='Lumen · relief').length
  try{
    const got=[],starts=[0,1900,1904,1908,4000,h-rows]
    // The null device runs every pass and exposes nothing.
    const blank=e=>{if(metal||e.message!=='Incomplete exposure')throw e;return []}
    for(const y of starts)got.push((await film.band(w,h,y,rows,1,()=>{},()=>{}).catch(blank)).slice())
    assert.equal(carved(),tables,`slide ${kind}: ${carved()} tables for ${starts.length} bands`)
    if(!metal||tables===starts.length)continue
    lens.upload(geometry,dynamic,read('dist/type.bin'));lens.set(params)
    for(const i of [0,2,5]){
      const ref=lens.batch(w,h,starts[i],1,0,1),off=ref.reduce((a,v,k)=>a+Math.abs(got[i][k]-v),0)/ref.reduce((a,v)=>a+v,0)
      error.push(off);assert(off<.002,`slide ${kind}, row ${starts[i]}: ${(100*off).toFixed(2)} % beside the processor`)
    }
  }finally{film.dispose()}
}
if(metal){
  console.log('Rows of a photograph of 45 million points:',(100*Math.max(...error)).toFixed(4),'% beside the processor')
  // What a zoom of .4 % a frame shows against the finished exposure: the mean
  // difference of 255 grey values. Seen through a lens as well it was 9 to 20.
  for(const [kind,width,most] of [[0,1.6e-4,5],[1,1.6e-4,8],[4,1.6e-4,4],[8,2e-3,6],[8,4e-5,11],[0,5e-6,12],[0,1e-7,9]]){
    await settle(at(kind,width*1.1));for(let i=0;i<40;i++){await frame(at(kind,width*1.1));await tick()}
    for(let i=24;i>=0;i--)await frame(at(kind,width*1.004**i))
    const moving=await shown();for(let i=0;i<2;i++)await frame(at(kind,width),false)
    const still=await shown();let apart=0
    for(let i=0;i<4*W*H;i++)if(i%4<3)apart+=Math.abs(moving[i]-still[i])/(3*W*H)
    console.log('slide',kind,String(width).padEnd(8),apart.toFixed(2),'of 255 between the zoom and its exposure')
    assert(apart<most,`slide ${kind} at ${width} m: a zoom shows another picture than the exposure`)
  }
}
console.log('The slides are carved on the GPU, once for every change, and remembered through every zoom and drag.')
process.exit(0)
