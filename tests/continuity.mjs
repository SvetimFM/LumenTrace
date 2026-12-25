// A view in motion, at rest and moving again is one picture. Drive the real
// controller with a device that records what every submission asks for.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,buildCity,street} from '../dist/streets.js'
import {Darkroom} from '../dist/darkroom.js'
import {RayBudget,shares} from '../dist/transport.js'
import {planFrame,plannable,exactSight,paintedSize} from '../dist/gpu.js'

// The list replaces a grid, so all of its tables must fit into the idle part
// of film (one vec4 per output pixel) and guide (one vec2u per pixel).
for(const [w,h,ow,oh] of [[172,115,1026,684],[338,226,2850,1900],[8,8,64,64],[33,17,90,71]]){
  const p=new Float32Array(1920);p[1033]=1
  const list=planFrame(p,'viewfinder',w,h,ow,oh)
  if(4*8*Math.ceil(w/8)*8*Math.max(1,Math.floor(w*h/(8*Math.ceil(w/8))/8))>ow*oh){assert.equal(list,null);continue}
  const n=list[0]*list[1],cells=Math.ceil(ow/8)*Math.ceil(oh/8)
  assert(list[0]%8===0&&list[1]%8===0&&n<=Math.max(64,1.1*w*h))
  assert.deepEqual([...p.subarray(1016,1018)],list)
  assert(5*n+ow*oh<=4*ow*oh,'Samples, differences and the pixel map exceed the film')
  assert(2*n+4*cells<=ow*oh,'Requests, pixels and cells exceed the guides')
}
const packet=new Float32Array(1920)
assert.equal(planFrame(packet,'viewfinder',100,60,1600,960),null,'Stills keep a regular film')
packet[1033]=1
for(const query of ['section','objective'])assert(!plannable(packet,query,1600,960))
assert.equal(planFrame(packet,'viewfinder',900,600,1600,960),null,'A dense frame has no idle storage')
assert.equal(packet[1016],0)
packet[1]=6
assert(exactSight(packet,'viewfinder')&&exactSight(packet,'habitat')&&!exactSight(packet,'studio'))
packet[47]=1;assert(!exactSight(packet,'viewfinder'),'A measured lens bends straight edges')

// The budget against a GPU with a fixed cost and a cost per ray.
function settle(budget,fixed,each,held=0,frames=90){
  const seen=[]
  for(let i=0;i<frames;i++){
    const rays=budget.pixels,noise=1+.05*Math.sin(i*2.4)
    budget.measure({rays,traceMs:rays*each*noise,frameMs:(fixed+rays*each)*noise},held)
    seen.push((fixed+rays*each))
  }
  return seen
}
const options={pixels:65536,min:16384,max:1.4e6,ms:13.3}
for(const [fixed,each] of [[4,76e-6],[4,450e-6],[6,30e-6]]){
  const b=new RayBudget(options),ms=settle(b,fixed,each),late=ms.slice(-30)
  assert(Math.max(...late)<14.9&&Math.min(...late)>11.5,`${fixed} + ${each}: ${late.slice(-3)}`)
  assert(Math.max(...late)-Math.min(...late)<1.8,'The budget keeps hunting')
}
let b=new RayBudget(options)
assert(settle(b,40,76e-6).at(-1)>40&&b.pixels>16384,'An expensive frame left no time for light')

// The part of a frame that is painted. shown: grows with the window only,
// painted: grows with the points. Readings arrive two frames late, as on a
// real queue. clock(ms): how fast the GPU runs when a frame takes that long.
function repaint(budget,shown,painted,each,{frames=400,clock=()=>1,held=0,noise=.05}={}){
  const seen=[],queue=[];let speed=1
  for(let i=0;i<frames;i++){
    const {pixels:rays,share}=budget,wobble=1+noise*Math.sin(i*2.4)
    const fixed=(shown+painted*share*share)*wobble/speed,trace=rays*each*wobble/speed
    seen.push({share,ms:fixed+trace,rays});queue.push({rays,traceMs:trace,frameMs:fixed+trace,share})
    speed+=.2*(clock(fixed+trace)-speed)
    if(queue.length>2)budget.measure(queue.shift(),held)
  }
  return seen
}
const changes=seen=>seen.filter((f,i)=>i&&f.share!==seen[i-1].share).length
const mean=seen=>seen.reduce((s,f)=>s+f.ms/seen.length,0)
// Midtown at night fills a 2850 x 1900 window on a laptop GPU.
for(const [name,shown,painted,each,low,high] of [
  ['A fast GPU paints every pixel',.8,3.6,20e-6,1,1],['A small window',1.8,7,170e-6,1,1],
  ['A large window',5,14,180e-6,.52,.73],['A heavy view',5.5,29,180e-6,.35,.53],['Nothing but paint',0,24,180e-6,.52,.73]]){
  for(const share of [1,.44]){
    const seen=repaint(new RayBudget({...options,share}),shown,painted,each),late=seen.slice(-150)
    assert.equal(changes(late),0,`${name}: the share keeps hunting`)
    assert(changes(seen)<=5,`${name}: ${changes(seen)} changes`)
    assert(late[0].share>=low-1e-6&&late[0].share<=high+1e-6,`${name}: ${late[0].share} from ${share}`)
    assert(mean(late)<15.9,`${name}: ${mean(late)} ms`)
  }
}
// What a frame has painted is a whole number of points. In a window of any size
// the budget has to know its own choice again, or it never paints less.
for(let w=300;w<3500;w+=1+w%7)for(const h of [Math.round(w/1.5),Math.round(w/2.33)]){
  const b=new RayBudget({...options,share:.85}),p=new Float32Array(1920);p[45]=36;p[46]=24
  for(let i=0;i<60;i++)b.measure({rays:b.pixels,traceMs:5,frameMs:5+36*b.share**2,share:paintedSize(p,b.share,w,h)[2]})
  assert(b.share<=shares[4],`${w}x${h}: a slow view still paints ${b.share}`)
}
// The first slow frames are few: 60 ms a frame must not last for seconds.
assert(repaint(new RayBudget(options),6,54,180e-6).findIndex(f=>f.ms<25)<20,'The view takes too long to become fluid')
// A GPU slows its clock until a light load fills most of the frame.
const governor=ms=>ms>15?1:Math.max(.45,ms/15)
for(const [shown,painted] of [[1,3],[2,6],[1.5,2]]){
  const seen=repaint(new RayBudget(options),shown,painted,60e-6,{clock:governor})
  assert.equal(seen.at(-1).share,1,'A resting clock was taken for a slow view')
}
// Waiting for the processor leaves time to paint more.
assert(repaint(new RayBudget({...options,share:.44}),5,14,180e-6,{held:40}).at(-1).share===1)
// What an older share cost says nothing about this one.
b=new RayBudget({...options,share:.52});for(let i=0;i<60;i++)b.measure({rays:16384,traceMs:3,frameMs:12,share:shares[4]})
const own=b.fixed;b.measure({rays:16384,traceMs:3,frameMs:60,share:1});assert.equal(b.fixed,own)
// Some views always paint every pixel. The rays still have to fit the time,
// and once the view does as it is told nothing of that time is left.
for(const [painted,least,most] of [[7,11.5,14.9],[40,44,47]]){
  const b=new RayBudget({...options,share:.52})
  const whole=repaint({get pixels(){return b.pixels},share:1,measure:(...a)=>b.measure(...a)},2,painted,180e-6).slice(-150)
  assert(b.share===shares[4]&&mean(whole)>least&&mean(whole)<most,`A view that paints every pixel takes ${mean(whole)} ms`)
  const told=repaint(b,2,painted,180e-6)
  assert(told.slice(0,10).every(f=>f.share>=shares[4]),'The cost of every pixel was taken for that of a few')
  assert(mean(told.slice(-150))<15.9&&changes(told.slice(-150))===0)
}
// Without a GPU clock: only frames that miss their tick are known.
function blind(budget,shown,painted,each,frames){
  const seen=[]
  for(let i=0;i<frames;i++){
    const ms=shown+painted*budget.share**2+budget.pixels*each,tick=16.67*Math.ceil(ms/16.67)
    seen.push({share:budget.share,ms});budget.record(budget.pixels,tick>16.7?tick:budget.ms)
  }
  return seen
}
let seen=blind(new RayBudget(options),5.5,29,180e-6,3000)
assert(seen.findIndex(f=>f.ms<16.67)<60&&changes(seen.slice(-2000))<=12&&seen.filter(f=>f.ms>16.67).length<120,'Without a clock')
assert.equal(blind(new RayBudget({...options,share:.44}),1,4,40e-6,3000).at(-1).share,1)
// Whatever is painted, the angle that a point covers fits the lens.
for(const share of shares){
  const p=new Float32Array(1920);p[45]=36;p[46]=24
  const [w,h,k]=paintedSize(p,share,2850,1900)
  assert(Math.abs(w-2850*share)<=.5&&Math.abs(h-1900*share)<=.5&&Math.abs(k*2850/w-1)<1e-6)
}
b=new RayBudget(options);settle(b,4,3000e-6);assert.equal(b.pixels,16384)
b=new RayBudget(options);settle(b,1,1e-6);assert.equal(b.pixels,1.4e6)
b=new RayBudget(options);const free=(settle(b,4,76e-6),b.pixels);settle(b,4,76e-6,40)
assert(b.pixels>2*free,'A frame that waits for the processor has time for more rays')
const kept=b.pixels
for(const bad of [{},{rays:0,traceMs:1,frameMs:2},{rays:9,traceMs:3,frameMs:2},{rays:9,traceMs:NaN,frameMs:2}])b.measure(bad)
assert.equal(b.pixels,kept)

globalThis.devicePixelRatio=1
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const home=street('tokyo','Shibuya','2026-06-14',20.5),city=buildCity(home)
assert(city)
const log=[];let kind='list'
const device={canPresent:true,liveCaustics:true,label:'test',
  plans:(world,p,w,h)=>plannable(p,'habitat',w,h)&&kind,
  async live(geo,dyn,p,w,h,s,first,last,tables,done,show,obsolete,rest){
    log.push({w,h,first,reuse:p[1039],on:p[1033],rest,exposure:p[1026],yaw:s.yaw,share:p[1106]})
    done?.(performance.now(),6,this.gauge)
  }}
const room=new Darkroom({getContext:()=>({}),clientWidth:1200,clientHeight:800},()=>{})
Object.assign(room,{live:{hidden:true},gpu:device,backend:'auto',detail:'detail',temporal:true,still:16,target:60})
const frame=async(s,quick=true)=>{
  log.length=0;room.update(s,quick)
  for(let i=0;i<200&&(room.busy||!i);i++)await new Promise(resolve=>setImmediate(resolve))
  assert(!room.busy);return log.slice()
}
const view=yaw=>({...home,yaw:home.yaw+yaw})
assert.equal((await frame(view(0)))[0].reuse,0)
const [moving]=await frame(view(.01))
assert.equal(moving.reuse,1);assert.equal(moving.rest,undefined)
assert(4*moving.w*moving.h<=1200*800,'A planned frame asks for more rays than it can store')
assert.match(room.frame,/1200×800 · \d+k rays/)

// At rest: more rays for the same picture, then a still that takes over
// only when it is better. No bare first sample in between.
// However busy this computer was while it made the last two frames.
room.rays.pixels=moving.w*moving.h
const rest=await frame(view(.01),false),settling=rest.filter(f=>f.on),still=rest.filter(f=>!f.on)
assert(settling.length>=4&&settling.every(f=>f.reuse===1&&f.rest),'The moving picture was dropped at rest')
assert(settling[0].w*settling[0].h>1.5*moving.w*moving.h)
assert.deepEqual(still.map(f=>f.first),Array.from({length:16},(_,i)=>i),'A preview replaced the moving picture')
const covers=still.map(f=>f.rest.cover)
assert.equal(covers[0],1);assert.equal(covers[8],0);assert.equal(covers.at(-1),0)
assert(covers.every((c,i)=>!i||c<=covers[i-1]))

// The next move starts from the memory of the rested view.
await new Promise(resolve=>setTimeout(resolve,450))
assert.equal((await frame(view(.02)))[0].reuse,1,'Moving on after a pause started from nothing')
// The light in a street does not depend on the lens that looks at it.
for(const lens of [{focus:home.focus*1.5},{stop:home.stop*2},{lens:home.lens*1.1}]){
  await frame(view(0))
  assert.equal((await frame({...view(0),...lens}))[0].reuse,1,'The lens dropped the memory: '+Object.keys(lens))
}
// Another place or another hour does.
await frame(view(0))
assert.equal((await frame({...view(0),target:[home.target[0]+4,home.target[1],home.target[2]]}))[0].reuse,0)
await frame(view(0))
assert.equal((await frame({...view(0),alt:home.alt+.02}))[0].reuse,0)
await frame(view(0));await frame(view(0),false)
const fresh=await frame({...view(0),alt:home.alt+.04},false)
assert(fresh.every(f=>!f.on)&&fresh[0].first===-1,'A changed view needs its own first sample')
assert(fresh.slice(1).every(f=>!f.rest))

// With a GPU clock the number of rays follows the measured cost.
device.gauge=null;room.rays.pixels=65536
let at=0
const gpu=each=>{const {w,h}=log.at(-1)||moving;device.gauge={submitted:++at,rays:w*h,traceMs:w*h*each,frameMs:4+w*h*each,share:log.at(-1)?.share}}
for(const [each,test] of [[20e-6,(a,b)=>b>1.5*a],[900e-6,(a,b)=>b<.5*a]]){
  const before=(await frame(view(.01)))[0];let last=before
  for(let i=0;i<40;i++){gpu(each);[last]=await frame(view(.01+i*.0005))}
  assert(test(before.w*before.h,last.w*last.h),`${each}: ${before.w*before.h} → ${last.w*last.h}`)
}
// On a GPU that others use as well the light of a street can wait, the motion
// cannot. A small world shows its reflections by rays and needs more of them.
for(const [now,least] of [['grid',16384],['list',8192]]){
  kind=now;await frame(view(.01))
  for(let i=0;i<60;i++){gpu(3e-3);await frame(view(.01+i*.0005))}
  assert.equal(room.rays.pixels,least,`${kind}: ${room.rays.pixels} rays at least`)
}
room.rays.paint(1);room.rays.fixed=null;device.gauge=null
// And so does the number of painted points. 1200 x 800 start at every pixel.
assert.equal((await frame(view(0)))[0].share,1)
for(let i=0;i<30;i++){
  const {w,h,share}=log.at(-1);device.gauge={submitted:++at,rays:w*h,traceMs:2,frameMs:2+4+30*share**2,share}
  await frame(view(i*.0005))
}
const [slow]=await frame(view(.02));assert(slow.share<.65,'A slow view still paints '+slow.share)
const calm=(await frame(view(.02),false)).filter(f=>f.on)
assert(calm.every(f=>f.share===slow.share),'A still can only hand its light to a memory of the same size')
assert(calm.length>settling.length&&calm.length<=16,'Fewer points per frame need more frames to come to rest')
assert.equal((await frame(view(.021)))[0].share,slow.share,'The view was slow a moment ago')
room.detail='native'
assert.deepEqual([(await frame(view(0)))[0].w],[1200],'Native traces every pixel')
console.log('Planned lists, ray budget, painted share, rest, takeover by the still exposure and moving on passed.')
