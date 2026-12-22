// "Land here" is one continuous flight. The orbital view and the walker
// evaluate a single curve, whatever the start, the ground and the pin.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ceiling,descent,touchdown,settling,flightPose,orbitProgress,orbitHeight,transition} from '../dist/earth-flight.js'

const step=1/60,eye=1.62
for(const from of [13500000,900000,12000,900,ceiling+1]){
 const curve=descent(from)
 assert(Math.abs(curve.height(0)/from-1)<1e-9)
 assert(Math.abs(curve.height(curve.duration)-eye)<1e-9)
 assert(curve.duration>4&&curve.duration<13.5,'duration '+curve.duration)
 // Altitude never rises. The rate of zoom starts and ends at rest and
 // changes by a small fraction of the cruise between two frames.
 let last=curve.left(0),speed=0
 for(let t=step;t<=curve.duration+step;t+=step){
   const left=curve.left(t),v=(last-left)/step
   assert(v>=-1e-9&&v<2.06,'zoom rate '+v)
   assert(Math.abs(v-speed)<.05,'jolt at '+t.toFixed(2)+': '+(v-speed))
   last=left;speed=v
 }
 // The street half takes over in mid flight without a step in height or
 // rate, also above a hill, a pier below datum or a roof terrace.
 let time=0
 while(curve.height(time)>ceiling)time+=step
 for(const rest of [eye,-3,48,120]){
   const height=curve.height(time),ground=touchdown({curve,time},height,rest)
   assert(Math.abs(ground(time)-height)<1e-6)
   assert(Math.abs(ground(curve.duration)-rest)<1e-6)
   const orbit=Math.log(curve.height(time)/curve.height(time+step))
   const street=Math.log(ground(time)/ground(time+step))
   assert(Math.abs(street-orbit)<.35*orbit+1e-3,'rate at the handoff '+[rest,orbit,street])
   for(let t=time,y=height;t<curve.duration;t+=step){const next=ground(t+step);assert(next<=y+1e-9);y=next}
 }
}
// A hop from the handoff itself, and a mountain above the ceiling.
assert.equal(touchdown({curve:descent(400),time:0},300,310)(1),310)
assert(orbitProgress(ceiling)===transition&&Math.abs(orbitHeight(transition)*1000-ceiling)<1e-6)

// The drift onto the composed view starts at rest, takes the short way
// round and is complete above the roofs.
const home={x:-160,y:1.62,z:-214,yaw:-3.1},place=settling({x:-150,y:350,z:-190,yaw:3.1},home)
assert(Math.hypot(place(348.38).x+150,place(348.38).z+190)<1e-6)
assert.equal(place(45),home)
let yaw=3.1
for(let h=348;h>45;h*=.98){const at=place(h);assert(Math.abs(at.yaw-yaw)<.02);yaw=at.yaw}

// Drive the shipping walker through the second half in a stub document.
const nodes={},frames=[],events={}
const node=()=>new Proxy({style:{},classList:{toggle(){},add(){},remove(){}},setAttribute(){},setPointerCapture(){}},{
 get:(o,k)=>k in o?o[k]:k==='firstElementChild'?(o[k]=node()):k==='querySelector'?()=>node():undefined,set:(o,k,v)=>(o[k]=v,true)})
globalThis.document={getElementById:id=>nodes[id]??=node(),body:node(),hidden:false,addEventListener(){}}
globalThis.requestAnimationFrame=fn=>frames.push(fn)
globalThis.cancelAnimationFrame=()=>{frames.length=0}
globalThis.addEventListener=(type,fn)=>(events[type]??=[]).push(fn)
const {walker}=await import('../dist/walk.js')
const building=(x,z,roof)=>new Float32Array([1,4,0,0,x,roof/2,z,1,6,roof/2,6,1,0,0,0,0,0,0,0,0])
function arrive({rest=home,interrupt,floor=eye,view=rest,geometry=new Float32Array([0,4,0,0])}={}){
 const s={type:6,target:[-150,ceiling,-190],yaw:.4,pitch:.02,lens:31,focus:40,optic:0,profile:undefined,stop:5.6,blades:0}
 const landing={yaw:rest.yaw,pitch:.02,lens:31,focus:40,optic:0,stop:5.6,blades:0,target:[-150,floor,-190]}
 flightPose(s,ceiling,.4,13.6,landing)
 let landed=0,clock=0
 const walk=walker({current:()=>s,room:{geometry,city:{}},enabled:()=>true,
   start(){},frame(){},finish(){},tell(){},onEnter(){},onExit(){},landed(){landed++}})
 const curve=descent(13500000);let time=0
 while(curve.height(time)>ceiling)time+=step
 walk.land({curve,time,home:view})
 const track=[]
 globalThis.performance.now=()=>clock
 for(let i=0;i<1500&&frames.length;i++){
   clock+=1000/60;frames.shift()(clock);track.push(s.target[1])
   if(interrupt?.at===i)for(const fn of events[interrupt.type].slice(-1*(interrupt.type==='keydown'?1:1)))fn(interrupt.event)
 }
 return {s,track,landed,walk}
}
const now=performance.now
{
 const {s,track,landed,walk}=arrive()
 assert.equal(landed,1);assert(!walk.landing&&!s.landing)
 assert(track.every((y,i)=>!i||y<=track[i-1]+1e-9),'the walker climbed during a landing')
 assert(Math.abs(s.target[0]-home.x)<1e-9&&Math.abs(s.target[2]-home.z)<1e-9&&Math.abs(s.target[1]-home.y)<1e-6)
 assert(Math.abs(Math.sin(s.yaw-home.yaw))<1e-9)
 assert.deepEqual([s.lens,s.focus,s.pitch],[31,40,.02],'the composed optics return')
}
{ // A roof over the composed view leaves the pin itself as the place.
 const {s,landed}=arrive({geometry:building(home.x,home.z,35)})
 assert.equal(landed,1,'held up by a roof')
 assert.deepEqual([s.target[0],s.target[2]],[-150,-190]);assert(Math.abs(s.target[1]-eye)<1e-6)
}
{ // A custom pin on a building has no composed view and rests on the roof.
 const {s,landed}=arrive({view:null,floor:36.8,geometry:building(-150,-190,35)})
 assert.equal(landed,1);assert(Math.abs(s.target[1]-36.8)<1e-5);assert.equal(s.target[0],-150);assert(Math.abs(s.pitch-.02)<1e-9)
}
const event=(type,extra)=>({type,preventDefault(){},stopImmediatePropagation(){},target:{closest:()=>null},...extra})
{ // Escape or the wheel returns the controls at the current height.
 for(const [type,e] of [['keydown',{key:'Escape'}],['wheel',{}]]){
   const {s,landed,walk}=arrive({interrupt:{at:60,type,event:event(type,e)}})
   assert.equal(landed,0);assert(!walk.landing&&s.target[1]>5&&s.landing?.flight,type+' did not hold the flight')
 }
}
{ // Any other tool finds the camera standing on the ground.
 const button={closest:q=>q.startsWith('button')?{}:null}
 const {s,landed}=arrive({interrupt:{at:60,type:'pointerdown',event:event('pointerdown',{target:button})}})
 assert.equal(landed,1);assert(Math.abs(s.target[1]-home.y)<1e-6&&s.target[0]===home.x)
}
performance.now=now
// The orbital half: reduced motion keeps the cut, and input stops it.
const earth=readFileSync(new URL('../dist/earth.js',import.meta.url),'utf8')
assert(/still=matchMedia\('\(prefers-reduced-motion: reduce\)'\)/.test(earth)&&/if\(glide\|\|still\.matches/.test(earth))
console.log('Continuous descent, handoff, composed arrival, interruptions and reduced motion passed.')
