// A slide under the microscope lies still, and a zoom or a drag only changes
// the window onto it. So a moving view keeps all that its last frames have
// seen, if it moves it along correctly (slideStep in dist/specimen.js). The
// witnesses are the two addresses in the packet: the place in the relief, from
// which a GPU carves its table, and the one in nanometres for a beam.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {History} from '../dist/temporal.js'
import {defocused} from '../dist/iris.js'
import {reliefInputs,relieved} from '../dist/gpu.js'
import {travelScale,selectSpecimen,specimenScene} from '../dist/specimen.js'
import {fieldOf} from '../dist/matter-depth.js'
import {readSlide} from '../dist/matter.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {vec,formula,chart} from './window-fixture.mjs'
const W=1026,H=684,device={},spots=[[0,0],[-.48,.3],[.4,-.31],[.2,.05]]

const slide=(kind,metres,more='')=>{
  const m=readSlide(`https://example.test/?slide=${kind}&seed=8322${more}`)
  travelScale(m,Math.log2(fieldOf(m,W,H)*1e-9/metres),0,0,0,0,W,H);return m
}
const frame=m=>{const s=specimenScene(m);return {s,...sceneFrame(s,{aspect:W/H,quick:true})}}
// One frame of the controller after another. Returns the packets of the last two.
function frames(...slides){
  const history=new History();let u,last,reuse
  slides.forEach((m,i)=>{const f=frame(m);last=u&&frame(slides[i-1]).params;u=f.params;reuse=history.write(u,f.s,W,H,device,16*i,true)})
  assert.equal(u[1139],+reuse,'A slide has no camera in space to go by');return {u,last,reuse}
}
// The place in the relief under a point of the film, y down, and how many of
// its units a film is wide. Three octaves repeat, the chart of a wing does not.
const places=(u,x,y)=>u[1359]===8?[{at:[u[1367]+u[1366]*(x*u[1364]+y*u[1365]),u[1368]+u[1366]*(y*u[1364]-x*u[1365])],wide:u[1366]}]:
  [0,5,10].map(k=>({at:[u[1344+k]+u[1346+k]*x,u[1345+k]+u[1346+k]*y],wide:u[1346+k],period:448}))
const between=(a,b)=>Math.hypot(...a.at.map((v,i)=>{const d=v-b.at[i];return a.period?d-a.period*Math.round(d/a.period):d}))/a.wide*W

let worst=0,least=0,checked=0,pinned=0
for(let kind=0;kind<9;kind++)for(const width of kind===8?[6e-3,4e-4,1e-4,2e-5,4e-6,7e-7]:[1.7e-4,6e-5,2e-5,4e-6,7e-7]){
  // As the page does it: closer to a point, a drag, and both, before and after
  // a place was picked. Without a pick the relief used to lie still below the
  // last slide until the drag had come a quarter of the film.
  for(const pick of [false,true])for(const [dz,u,v,dx,dy] of [[.03,0,0,0,0],[-.04,.2,-.1,0,0],[0,0,0,.01,-.02],[.05,-.3,.2,-.03,.01],[0,0,0,.2,.1]]){
    const before=slide(kind,width)
    if(pick&&!selectSpecimen(before,.1,-.05,W,H))continue
    const now=structuredClone(before);travelScale(now,dz,u,v,dx,dy,W,H);pinned+=!!now.pin
    const f=frames(before,now),where=`slide ${kind} at ${width} m after ${[dz,u,v,dx,dy]}${pick?', picked':''}`
    assert(f.reuse,where+' forgets its last frame')
    for(const [x,y] of spots){
      const q=formula(f.u)(vec(x,y),1),here=places(f.u,x,y),there=places(f.last,q.x,q.y);checked++
      here.forEach((a,k)=>{const off=between(a,there[k]);worst=Math.max(worst,off);assert(off<Math.max(.05,.6e-6/width),`${where}: the relief is ${off.toFixed(3)} px off`)})
      if(!f.u[1280])continue
      const a=chart(f.u,f.last,x,-y),b=chart(f.last,f.last,q.x,-q.y),off=Math.hypot(a[0]-b[0],a[1]-b[1])/(width*1e9)*W
      // Down to the last slide its address is that of the nearest molecule.
      const snapped=before.deep&&now.deep?0:5e-9/width*W
      least=Math.max(least,off-snapped);assert(off<.02+snapped,`${where}: the beam is ${off.toFixed(3)} px off`)
    }
    // An objective blurs its slide with every ray. A lens for a room must not
    // blur the finished picture once more.
    assert(!defocused(f.u,frame(now).geometry,null)&&!defocused(f.u,null,null),`${where} is seen through the lens of a camera`)
  }
}
// Nobody can check the last ten powers of ten from outside. But thirty small
// steps have to lead where one large step leads.
for(const kind of [0,3,8])for(const width of [1e-10,1e-14,1e-18]){
  const path=[slide(kind,width*4)]
  for(let i=0;i<30;i++){const next=structuredClone(path.at(-1));travelScale(next,2/30,.1,-.2,.002,-.003,W,H);path.push(next)}
  let q=vec(.31,-.22);for(let i=30;i>0;i--){const {u,reuse}=frames(path[i-1],path[i]);assert(reuse);q=formula(u)(q,1)}
  const {u}=frames(path[0],path[30]),once=formula(u)(vec(.31,-.22),1),off=Math.hypot(q.x-once.x,q.y-once.y)*W
  assert(Math.abs(u[1140]-.25)<1e-6&&off<.05,`slide ${kind} at ${width} m drifts by ${off} px`)
}

// What is not the same picture through another window starts anew.
{
  const base=slide(3,8e-5),kept=(change,m=base)=>{const next=structuredClone(m);change(next);return frames(m,next).reuse}
  assert(kept(m=>travelScale(m,.02,0,0,0,0,W,H)))
  for(const [what,change] of Object.entries({slide:m=>{m.mode=4},seed:m=>{m.seed++},lamp:m=>{m.angle+=5},view:m=>{m.view='model'},iris:m=>{m.na=.4},focus:m=>{m.offset=12}}))
    assert(!kept(change),`Another ${what} is not the same picture`)
  assert(!kept(m=>travelScale(m,-14,0,0,0,0,W,H),slide(3,1e-9)),'A dot in the middle is no picture of the whole slide')
  // Three slides live. The others do not mind how late it is.
  for(let kind=0;kind<9;kind++)assert.equal(kept(m=>{m.time=(m.time||0)+.1},slide(kind,8e-5)),![3,4,6].includes(kind),`slide ${kind} while time runs`)
}
// The table is carved again when one of its inputs changes. So every slot that
// the shader reads is one, but the rows that the renderer itself chooses.
const shader=read('dist/relief.wgsl','utf8').replace(/\/\/.*/g,''),slots=[...shader.matchAll(/\bu\[(\d+)\]/g)].map(m=>+m[1])
const loops=[...shader.matchAll(/\bu\[([^\]]*[a-z][^\]]*)\]/g)].map(m=>m[1])
assert(slots.length>12);assert(loops.every(index=>index.startsWith('1344+')),`Unknown slots: ${loops}`)
const forgotten=slots.filter(slot=>!reliefInputs.includes(slot)&&![1150,1151].includes(slot))
assert.deepEqual(forgotten,[],'The relief does not follow these slots')
assert(relieved(frame(slide(0,1e-4)).params)&&!relieved(frame(slide(0,1e-7)).params))
assert(pinned>100)
console.log(`${checked} points of nine slides keep their place in the last frame: within ${worst.toFixed(3)} px in the relief and ${least.toFixed(3)} px for a beam`)
