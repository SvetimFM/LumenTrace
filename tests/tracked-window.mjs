// A tracked place keeps its direction of view, and a zoom or a pan only changes
// the window onto it. So a moving view may keep all that its last frames have
// seen, if it moves it along correctly at every scale (windowStep in
// dist/surface-frame.js, through() in the passes). Two witnesses that know
// nothing about that formula: points of space, projected in both cameras, and
// the exact address in nanometres that the packet gives a beam.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {History} from '../dist/temporal.js'
import {Shifts} from '../dist/sampling.js'
import {defocused,opening} from '../dist/iris.js'
import {frameBasis} from '../dist/stage.js'
import {setField,startDetail,selection,leaveDetail} from '../dist/inspection.js'
import {sectionPick} from '../dist/surface-frame.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine,filmScale,generate} from '../dist/world.js'
import {framedStudy} from './study-fixture.mjs'
import {placeAt} from './probe-fixture.mjs'
import {vec,formula,chart} from './window-fixture.mjs'
const W=1026,H=684,side=W,device={}
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')

const packet=({scene,city})=>sceneFrame(scene,{city,aspect:W/H,quick:true}).params
// One frame of the controller after another. Returns the packet of the last.
function frames(...places){
  const history=new History();let u,reuse
  places.forEach((place,i)=>{u=packet(place);reuse=history.write(u,place.scene,W,H,device,16*i,true)})
  return {u,reuse,last:packet(places.at(-2))}
}
function framing({scene:s}){
  const [f,r,t]=frameBasis(s),focus=s.focus
  const eye=s.target.map((v,i)=>v-s.distance*f[i])
  return {f,r,t,eye,scale:filmScale({...s,focus},W,H)}
}
const at=(c,x)=>{const d=x.map((v,i)=>v-c.eye[i]),dot=a=>a.reduce((n,v,i)=>n+v*d[i],0),z=dot(c.f);return {x:c.scale*dot(c.r)/z,y:-c.scale*dot(c.t)/z,z,far:Math.hypot(...d)}}
const step=(open,width,{zoom=1,x=0,y=0,turn=0})=>{
  // The city stays the same one: its people know the ground under them, which no clone does.
  const now=open(width),before={...now,scene:structuredClone(now.scene)}
  const d=before.scene.inspect
  d.panX=(d.panX||0)+x;d.panY=(d.panY||0)+y;d.base.yaw+=turn
  setField(before.scene,width*zoom)
  return [before,now]
}
const moves=[{zoom:1.02},{zoom:.97},{x:.03,y:-.02},{zoom:1.05,x:-.01,y:.04}]
const study=name=>metres=>({scene:framedStudy(lens,name,metres).scene,city:null})
const glass=(()=>{
  const s=generate(0,8322),f=sceneFrame(s,{aspect:16/9});lens.upload(f.geometry,f.dynamic,atlas);lens.set(f.params)
  assert([[320,200],[300,230],[360,230],[250,220],[400,220],[320,260]].some(([x,y])=>startDetail(s,selection(lens.pick(x,y,640,360)),undefined,{x,y,w:640,h:360})))
  return metres=>{const scene=structuredClone(s);setField(scene,metres);return {scene,city:null}}
})()
const places={shell:study('shell'),leaf:study('leaf'),studio:glass}
for(const name of ['bark','wing','gold'])places[name]=await placeAt(name,lens,atlas)

let worst=0,least=0,checked=0,locks=0
for(const [name,open] of Object.entries(places)){
  // As long as light forms the picture, everything in it has a place in space.
  for(const width of [.012,.003,.0006,.0002])for(const move of moves){
    const pair=step(open,width,move),{u,reuse}=frames(...pair),[old,now]=pair.map(framing)
    assert(reuse&&u[1139]===1,`${name} at ${width} m forgets a frame after ${JSON.stringify(move)}`)
    const through=formula(u),D=pair[1].scene.inspect.distance
    for(const [x,y] of [[0,0],[-.48,.3],[.4,-.31],[.2,.05]])for(const depth of [0,-.35,-.02,.04,.9,20]){
      const z=D*(1+depth),k=width/D*z,point=now.eye.map((e,i)=>e+z*now.f[i]+k*(x*now.r[i]+y*now.t[i]))
      const there=at(old,point),here=at(now,point),q=through(vec(here.x/side,here.y/side),here.z)
      const off=Math.hypot(q.x*side-there.x,q.y*side-there.y)
      worst=Math.max(worst,off);checked++
      assert(off<.03,`${name} at ${width} m: ${off.toFixed(3)} px beside its place, ${depth} behind it`)
    }
    // The sky, however far the eye has come.
    const [a,b]=[now,old].map(c=>c.scale),far=through(vec(.3,-.2),0)
    assert(Math.abs(far.x-.3*b/a)<1e-4&&Math.abs(far.y+.2*b/a)<1e-4)
  }
  // Then a beam does, on a stage that turns the place towards it.
  for(const width of [4e-5,5e-6,3e-7,2e-8])for(const move of [...moves,{turn:.01},{turn:-.02,zoom:1.03,x:.02}]){
    const {u,reuse,last}=frames(...step(open,width,move))
    assert(reuse&&u[1139]===(move.turn?2:1),`${name} at ${width} m forgets a frame after ${JSON.stringify(move)}`)
    const through=formula(u)
    for(const [x,y] of [[0,0],[-.48,.3],[.4,-.31],[.2,.05]]){
      const q=through(vec(x,-y),u[1146]),here=chart(u,last,x,y),there=chart(last,last,q.x,-q.y)
      const off=Math.hypot(here[0]-there[0],here[1]-there[1])/(width*1e9)*side
      least=Math.max(least,off);checked++
      assert(off<.06,`${name} at ${width} m: ${off.toFixed(3)} px beside its address after ${JSON.stringify(move)}`)
    }
  }
  // Another atom takes the lock, and the picture stays where it is.
  for(const width of [6e-8,2e-8]){
    const before=open(width),now=structuredClone(before.scene),spot={x:.3*W,y:.7*H,w:W,h:H,core:true}
    assert(startDetail(now,selection(sectionPick(now,spot)),undefined,spot));setField(now,.99*width)
    if(!now.inspect.site.sample)continue
    locks++
    const {u,reuse,last}=frames(before,{scene:now,city:before.city});assert(reuse&&u[1139]===1,`${name} at ${width} m forgets a frame at a pick`)
    const q=formula(u)(vec(.2,-.1),u[1146]),here=chart(u,last,.2,.1),there=chart(last,last,q.x,-q.y)
    const off=Math.hypot(here[0]-there[0],here[1]-there[1])/(width*1e9)*side
    least=Math.max(least,off);assert(off<.15,`${name} at ${width} m: ${off.toFixed(3)} px beside its address after a pick`)
  }
  // Nobody can check the last 17 powers of ten from outside. But thirty small
  // steps have to lead where one large step leads.
  for(const width of [1e-10,1e-13,1e-18]){
    const path=Array.from({length:31},(_,i)=>step(open,width,{zoom:1.07**i,x:.002*i,y:-.003*i})[0]).reverse()
    let q=vec(.31,-.22);const history=new History(),steps=path.map((p,i)=>{const u=packet(p);history.write(u,p.scene,W,H,device,16*i,true);return u})
    for(const u of steps.slice(1).reverse()){assert.equal(u[1139],1);q=formula(u)(q,u[1146])}
    const {u}=frames(path[0],path.at(-1)),once=formula(u)(vec(.31,-.22),u[1146])
    assert(Math.hypot(q.x-once.x,q.y-once.y)*side<.05,`${name} at ${width} m drifts by ${Math.hypot(q.x-once.x,q.y-once.y)*side} px`)
    // There, a pinhole has no width that could blur anything.
    assert(!defocused(u,null,null)&&Math.max(...opening(u))*u[1061]<.001,`${name} at ${width} m is out of focus`)
  }
}

// The next points of a moving view go where the last ones have not been. For
// that, Shifts has to know how the picture moves, also where a step of half a
// pixel is far less than the place of the eye can tell.
for(const width of [3e-5,1e-16])for(const {zoom,x,y} of [{zoom:1,x:.5,y:0},{zoom:1.01,x:0,y:0},{zoom:.98,x:-2,y:1.5}]){
  const {u}=frames(...step(places.shell,width,{zoom,x:-x/W,y:y/W}));u[1106]=1;u[1112]=u[1061]*zoom
  const flow=new Shifts().flow(u,W,H)
  for(let j=0;j<12;j++){
    // A point of the surface, now and before. The packet says where the place is.
    const px=((j%4+.5)/4-.5)*W,py=((Math.floor(j/4)+.5)/3-.5)*H
    const [cx,cy]=[u[1281]*W,-u[1282]*W],was=[cx-x+(px-cx)/zoom,cy-y+(py-cy)/zoom]
    assert(Math.hypot(flow[2*j]-px+was[0],flow[2*j+1]-py+was[1])<.02,`At ${width} m the picture moves by ${px-was[0]}, ${py-was[1]} and not by ${flow.slice(2*j,2*j+2)}`)
  }
}

// What is not the same picture through another window starts anew.
{
  const {scene,city}=places.bark(.001),kept=change=>{const next=structuredClone(scene);change(next);setField(next,.00098);const {u,reuse}=frames({scene,city},{scene:next,city});return reuse&&u[1139]}
  assert.equal(kept(()=>{}),1)
  assert(!kept(s=>{s.inspect.site.address[0]++}),'Another place on the same bark')
  assert(!kept(s=>{s.sensor=1}),'Another sensor')
  assert(!kept(s=>{s.inspect.view='model'}),'A drawing of the same place')
  assert(!kept(s=>{s.inspect.site.material=11}),'Another material')
  assert(!kept(s=>{s.stop*=1.5}),'Another stop')
  const {u}=frames({scene,city},{scene:(()=>{const s=structuredClone(scene);leaveDetail(s);return s})(),city})
  assert(!u[1139],'The way out of a place is no window')
  // A place on something that moves has left the point in space where it was.
  const gone=structuredClone(scene);setField(gone,.00098);gone.inspect.support[0]+=.01
  assert(!frames({scene,city},{scene:gone,city}).u[1139],'A place that has moved')
}
assert(locks>=8,'Hardly any place takes a lock')
console.log(`${checked} points of ${Object.keys(places).length} places keep their place in the last frame: within ${worst.toFixed(3)} px in space and ${least.toFixed(3)} px on the surface`)
