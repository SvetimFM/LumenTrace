// The way out of the globe and back: the words for the distance, the eye that leaves over a
// place and comes home over the same one, the numbers that go to the card, and the shaders.
// Run with a Dawn device (job -d) to compile the shaders as well.
import assert from 'node:assert/strict'
import * as B from '../dist/cosmos-bodies.js'
import * as S from '../dist/cosmos-scale.js'
import {arrange,sources,ringProfile,most,words,sunFace,pathPoints} from '../dist/cosmos-space.js'
import {pastEdge} from '../dist/earth-flight.js'
const {rad,au,lightYear,lightSpeed,dot,sub,add,size,unit,angle}=B
const show=process.env.SHOW?console.log:()=>{}

// 1. Words.
assert.equal(S.farWords(13500),'13,500 km')
assert.equal(S.farWords(384400),'384,000 km')
assert.equal(S.farWords(lightSpeed*60),'one light minute')
assert.equal(S.farWords(au),'8.3 light minutes')
assert.equal(S.farWords(4.5e9),'4.2 light hours')
assert.equal(S.farWords(lightYear),'one light year')
assert.equal(S.farWords(4.2465*lightYear),'4.2 light years')
assert.equal(S.farWords(26000*lightYear),'26 thousand light years')
assert.equal(S.farWords(2.5e6*lightYear),'2.5 million light years')
assert.equal(S.farWords(S.edge),'47 billion light years')
assert.equal(S.agoWords(au/lightSpeed/86400),'8.3 minutes ago')
assert.equal(S.count(12,'day'),'twelve days');assert.equal(S.count(13,'day'),'13 days')
assert.match(S.markWords(384400),/Moon/);assert.match(S.markWords(au*1.01),/Sun/);assert.match(S.markWords(S.edge),/oldest light/)
for(let i=1;i<S.marks.length;i++)assert(S.marks[i][0]>S.marks[i-1][0],'the marks are in order')
assert(Math.abs(S.ruler(13500))<1e-12&&Math.abs(S.ruler(S.edge)-1)<1e-12)
for(const far of [2e4,4e8,1e13,1e20])assert(Math.abs(S.fromRuler(S.ruler(far))/far-1)<1e-9)

// 2. The globe hands over: the same eye over the same place, north up.
const utc=Date.UTC(2026,7,12,17,46),days=B.daysOf(utc),now=B.where(days)
const globe={lat:40.42,lon:-3.7,utc}
const state=S.enter(globe,days),p=S.pose(state,days,now)
assert(Math.abs(size(sub(p.eye,now.earth))-19871)<1e-6)
const below=B.under('earth',p.eye,days,now.earth)
assert(Math.abs(below.lat-globe.lat)<1e-9&&Math.abs(below.lon-globe.lon)<1e-9,'over the place that the globe showed')
const there=B.stand('earth',globe.lat,globe.lon,days,now.earth)
assert(dot(p.forward,unit(sub(now.earth,p.eye)))>1-1e-12,'looks at the Earth')
assert(dot(p.right,there.east)>1-1e-9&&dot(p.up,there.north)>1-1e-9,'north is up, east is right')
assert.equal(pastEdge(-.01,0,true),true);assert.equal(pastEdge(-.01,0,false),false);assert.equal(pastEdge(-.01,.2,true),false);assert.equal(pastEdge(0,0,true),false)

// 3. Out to the first light and home again: the same paving stone, also when hours have passed
// and when one looked around out there.
let far={...state,range:1e21}
far=S.turned(far,40,10)
assert.equal(far.lat,state.lat);assert.equal(far.lon,state.lon)
const back={...far,range:S.globeEdge},later=days+.15,then=B.where(later),home=S.pose(back,later,then)
const again=B.under('earth',home.eye,later,then.earth)
assert(Math.abs(again.lat-globe.lat)<1e-9&&Math.abs(again.lon-globe.lon)<1e-9,'home over the same place')
// No jump on the way: each hundredth more distance turns the view by less than a degree.
let worst=0,roll=0,before=p
for(let range=S.globeEdge;range<S.edge;range*=1.01){
 const q=S.pose({...state,range},days,now)
 worst=Math.max(worst,angle(q.forward,before.forward)/rad);roll=Math.max(roll,angle(q.up,before.up)/rad)
 before=q
}
show('largest turn in one step',worst.toFixed(3),'of the horizon',roll.toFixed(3))
assert(worst<1&&roll<1.2,'the way out is smooth')
const [mid,out]=S.shares(1e21,6371);assert.equal(mid,1);assert.equal(out,1)
assert.deepEqual(S.shares(S.globeEdge,6371),[0,0])

// 4. Circling another body keeps the eye and the view.
const near={...state,range:5e5,yaw:3,pitch:-2},a=S.pose(near,days,now)
const held=S.hold(near,'moon',a.eye,a.forward,days,now),b=S.pose(held,days,now)
assert(size(sub(a.eye,b.eye))<1e-4,'the eye stays');assert(angle(a.forward,b.forward)<1e-9,'the view stays')
assert.equal(held.anchor,'moon')

// 5. The path of a body is the ellipse it is on: it starts at the body and holds for a season.
const v=B.scaled(sub(B.where(days+.01).earth,B.where(days-.01).earth),50)
const ring=S.ellipseOf(now.earth,v,S.sunPull,pathPoints-1)
assert.equal(ring.length,pathPoints*3)
assert(size(sub([ring[0],ring[1],ring[2]],now.earth))<20,'the path begins at the body, as near as single floats can say')
const season=B.where(days+91).earth
let gap=1e30
for(let i=0;i<pathPoints;i++)gap=Math.min(gap,size(sub([ring[i*3],ring[i*3+1],ring[i*3+2]],season)))
show('the Earth after a season is off its path by km',gap.toFixed(0))
// The ellipse of this moment: the Moon tugs at the Earth and the planets at the Sun, so after a season it is off by a hundredth.
assert(gap<.012*au)

// 6. The quick almanac agrees with the slow one.
const quick=B.tracker()
let moonOff=0,planetOff=0
for(let i=0;i<60;i++){
 const d=-14000+i*533.137,slow=B.where(d),fast=quick(d)
 moonOff=Math.max(moonOff,size(sub(sub(slow.moon,slow.earth),sub(fast.moon,fast.earth))))
 for(const id of ['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'])planetOff=Math.max(planetOff,size(sub(slow[id],fast[id])))
 for(const id of ['io','titan','phobos'])assert(size(sub(sub(slow[id],slow[B.bodies[id].around]),sub(fast[id],fast[B.bodies[id].around])))<1e-6)
}
show('quick almanac: Moon off by km',moonOff.toFixed(3),'planets',planetOff.toFixed(2))
assert(moonOff<1&&planetOff<20)

// 7. What goes to the card.
const one=1e-3,view={width:1600,height:900,right:p.right,up:p.up,forward:p.forward,tan:[.69,.39],eye:p.eye,days,exposure:1,pixel:one*one,at:now,turn:id=>B.turnOf(id,days)}
const ready=arrange(view)
assert(ready.count<=most&&ready.data.length===most*words)
const at=id=>ready.list.findIndex(x=>x.id===id),row=id=>ready.data.subarray(at(id)*words,(at(id)+1)*words)
assert(at('earth')>=0,'the Earth is in the picture')
const e=row('earth')
assert(Math.abs(Math.hypot(e[0],e[1],e[2])-19871)<.01&&e[3]===6371&&e[11]===2)
for(const r of [[e[4],e[5],e[6]],[e[8],e[9],e[10]],[e[12],e[13],e[14]],[e[16],e[17],e[18]]])assert(Math.abs(size(r)-1)<1e-6)
// The Moon stands before the Sun that day: it is on the list of what can shade the Earth,
// also when it is not in the picture itself.
const caster=ready.list[e[32]]
assert.equal(caster?.id,'moon','the Moon can throw its shadow on the Earth')
assert(Math.abs(e[19]/B.daylight(size(now.earth))-1)<1e-6)
// A body smaller than a pixel is drawn larger and dimmer by as much: no light is lost or made.
const wide={...view,forward:unit(sub(now.jupiter,p.eye))},seen=arrange({...wide,right:unit(B.cross(wide.forward,[0,0,1])),up:[0,0,1]})
const j=seen.list.find(x=>x.id==='jupiter')
assert(j&&j.radius>71492&&Math.abs(j.dim*j.radius**2/71492**2-1)<1e-9)
assert(Math.abs(sunFace*Math.PI*(695700/au)**2-128000)<1e-6)
// The film: for the day side when the Earth fills the picture, for the stars when nothing does.
const frame=1600*900/(1.285*900)**2
const day=S.meter(ready.list.filter(x=>x.id==='earth'),now,p.eye,frame)
show('film for the Earth',day.toExponential(2))
assert(day>1e-5&&day<2e-4);assert.equal(S.meter([],now,p.eye,frame),S.night)
const strip=ringProfile(64)
assert(strip.length===256&&strip[3]>0&&strip[30*4+3]>strip[3],'the B ring stops more light than the C ring')

// 8. The shaders compile, when a card (or Dawn without one) is here.
let gpu=null
try{
 const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
 Object.assign(globalThis,globals)
 gpu=create(['backend='+(process.env.DAWN_BACKEND||'null')])
}catch{}
if(gpu){
 const d=await(await gpu.requestAdapter()).requestDevice()
 for(const [name,code] of Object.entries(sources)){
   d.pushErrorScope('validation')
   const module=d.createShaderModule({code})
   const info=await module.getCompilationInfo()
   const errors=info.messages.filter(m=>m.type==='error').map(m=>`${name}:${m.lineNum}:${m.linePos} ${m.message}`)
   const buffers=name==='path'?[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]}]:[]
   if(!errors.length)await d.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'corner',buffers},
     fragment:{module,entryPoint:'paint',targets:[{format:name==='film'?'bgra8unorm':'rgba16float'}]},primitive:{topology:name==='path'?'line-strip':'triangle-list'}}).catch(error=>errors.push(name+' '+error.message))
   const scope=await d.popErrorScope()
   assert(!errors.length&&!scope,errors.join('\n')+(scope?.message??''))
 }
 console.log('cosmos-space: ok, shaders compiled')
}else console.log('cosmos-space: ok (no Dawn here, shaders not compiled)')
